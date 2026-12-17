import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { app, dialog, shell } from 'electron';
import { formatSong, parseSong, SONG_EXTENSION } from '../shared/song-format';
import type { Presentation, SongCommand } from '../shared/types';
import { sampleLibrary } from './sample-library';

/** Characters that are not allowed in a song title, since it becomes a file name. */
const INVALID_TITLE = /[/\\:*?"<>|]|^\./u;
const ID_PREFIX = 'song:';

/** Folder holding the operator's song files (see shared/song-format.ts). */
export function songsFolder(): string {
  return path.join(app.getPath('documents'), 'OpenWorship', 'Songs');
}

function isSongFile(name: string): boolean {
  return path.extname(name).toLowerCase() === SONG_EXTENSION;
}

/** Reads every song file in the folder, sorted by title. Empty files are skipped. */
export async function loadSongs(folder: string): Promise<Presentation[]> {
  const entries = await readdir(folder);
  const names = entries.filter((name) => isSongFile(name)).toSorted((a, b) => a.localeCompare(b));
  const songs = await Promise.all(
    names.map(async (name): Promise<Presentation> => ({
      id: `${ID_PREFIX}${name}`,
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

/** File name of an existing song from its id, or null if the id is not a song file. */
function fileNameFromId(id: string | null): string | null {
  const name = id?.startsWith(ID_PREFIX) === true ? id.slice(ID_PREFIX.length) : '';
  return name !== '' && path.basename(name) === name && isSongFile(name) ? name : null;
}

/**
 * Writes a song to `<title>.ows`. When the title of an existing song changed,
 * the old file is removed; a new title may not overwrite another song.
 */
async function saveSong(previousId: string | null, rawTitle: string, text: string): Promise<void> {
  const title = rawTitle.trim();
  if (title === '' || INVALID_TITLE.test(title)) {
    throw new Error(
      String.raw`Song titles cannot be empty, start with "." or contain / \ : * ? " < > |`,
    );
  }
  const slides = parseSong(text);
  if (slides.length === 0) {
    throw new Error('A song needs at least one line of text.');
  }
  const folder = songsFolder();
  const name = `${title}${SONG_EXTENSION}`;
  const previousName = fileNameFromId(previousId);
  // Compare case-insensitively: on macOS and Windows "grace" and "Grace" are one file.
  const sameFile = previousName?.toLowerCase() === name.toLowerCase();
  try {
    await writeFile(path.join(folder, name), formatSong(slides), { flag: sameFile ? 'w' : 'wx' });
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
      throw new Error(`A song named "${title}" already exists.`, { cause: error });
    }
    throw error;
  }
  if (previousName !== null && !sameFile) {
    await rm(path.join(folder, previousName), { force: true });
  }
}

/** Asks the operator to confirm, then moves the song's file to the system trash. */
async function deleteSong(id: string): Promise<void> {
  const name = fileNameFromId(id);
  if (name === null) {
    return;
  }
  const title = path.basename(name, SONG_EXTENSION);
  const { response } = await dialog.showMessageBox({
    type: 'warning',
    message: `Delete "${title}"?`,
    detail: 'The song file is moved to the trash, so it can be restored from there.',
    buttons: ['Cancel', 'Delete'],
    defaultId: 0,
    cancelId: 0,
  });
  if (response === 1) {
    await shell.trashItem(path.join(songsFolder(), name));
  }
}

function showError(message: string, error: unknown): void {
  void dialog.showMessageBox({
    type: 'error',
    message,
    detail: error instanceof Error ? error.message : String(error),
  });
}

/** Runs a song command from the operator. Errors are shown to the operator. */
export async function runSongCommand(command: SongCommand): Promise<void> {
  try {
    if (command.type === 'openSongsFolder') {
      await shell.openPath(songsFolder());
    } else if (command.type === 'saveSong') {
      await saveSong(command.previousId, command.title, command.text);
    } else if (command.type === 'deleteSong') {
      await deleteSong(command.id);
    }
  } catch (error) {
    showError(`Could not ${command.type === 'deleteSong' ? 'delete' : 'save'} the song`, error);
  }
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
    showError(`Could not load songs from ${folder}`, error);
    return null;
  }
}
