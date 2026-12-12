import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { app, dialog, shell } from 'electron';
import { sampleLibrary } from './sample-library';
import type { Presentation, Slide } from '../shared/types';

/*
 * Songs are plain-text files, one per song, so they can be written in any
 * editor and backed up or shared like any other file:
 *
 *   Amazing Grace.txt      (the file name is the title)
 *   ----------------------
 *   [Verse 1]
 *   Amazing grace! How sweet the sound
 *   That saved a wretch like me!
 *
 *   [Chorus]
 *   ...
 *
 * A blank line starts a new slide. A "[Label]" line names the slides that
 * follow it until the next label.
 */

const SONG_EXTENSION = '.txt';
const LABEL_LINE = /^\[(?<label>.+)\]$/u;
const DEFAULT_LABEL = 'Slide';

/** Splits a song file's text into slides. */
export function parseSong(text: string): Slide[] {
  const slides: Slide[] = [];
  let label = DEFAULT_LABEL;
  let lines: string[] = [];
  const flush = (): void => {
    if (lines.length > 0) {
      slides.push({ label, text: lines.join('\n') });
      lines = [];
    }
  };
  for (const rawLine of text.replaceAll('\r\n', '\n').split('\n')) {
    const line = rawLine.trim();
    const match = LABEL_LINE.exec(line);
    if (match?.groups?.['label'] !== undefined) {
      flush();
      label = match.groups['label'].trim();
    } else if (line === '') {
      flush();
    } else {
      lines.push(line);
    }
  }
  flush();
  return slides;
}

/** Turns slides back into song file text (the inverse of parseSong). */
export function formatSong(slides: Slide[]): string {
  return `${slides.map((slide) => `[${slide.label}]\n${slide.text}`).join('\n\n')}\n`;
}

/** Reads every song file in the folder, sorted by title. Empty files are skipped. */
export async function loadSongs(folder: string): Promise<Presentation[]> {
  const entries = await readdir(folder);
  const names = entries
    .filter((name) => path.extname(name).toLowerCase() === SONG_EXTENSION)
    .toSorted((a, b) => a.localeCompare(b));
  const songs = await Promise.all(
    names.map(async (name): Promise<Presentation> => ({
      id: `song:${name}`,
      title: path.basename(name, path.extname(name)),
      kind: 'song',
      slides: parseSong(await readFile(path.join(folder, name), 'utf8')),
    })),
  );
  return songs.filter((song) => song.slides.length > 0);
}

/** Creates the songs folder, seeded with the given songs, if it does not exist yet. */
export async function ensureSongsFolder(folder: string, seed: Presentation[]): Promise<void> {
  const created = await mkdir(folder, { recursive: true });
  if (created === undefined) {
    return;
  }
  await Promise.all(
    seed.map(async (song) => {
      await writeFile(path.join(folder, `${song.title}${SONG_EXTENSION}`), formatSong(song.slides));
    }),
  );
}

/** Folder holding the operator's song files. */
export function songsFolder(): string {
  return path.join(app.getPath('documents'), 'OpenWorship', 'Songs');
}

/** Opens the songs folder in the system file manager. */
export async function openSongsFolder(): Promise<void> {
  await shell.openPath(songsFolder());
}

/**
 * Loads the songs folder, creating it with the sample songs on first run.
 * Shows an error and returns null if the folder cannot be read.
 */
export async function loadSongLibrary(): Promise<Presentation[] | null> {
  const folder = songsFolder();
  try {
    await ensureSongsFolder(
      folder,
      sampleLibrary.filter((p) => p.kind === 'song'),
    );
    return await loadSongs(folder);
  } catch (error) {
    void dialog.showMessageBox({
      type: 'error',
      message: `Could not load songs from ${folder}`,
      detail: String(error),
    });
    return null;
  }
}
