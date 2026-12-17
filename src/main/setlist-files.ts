import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { app, dialog } from 'electron';
import { SONG_EXTENSION } from '../shared/song-format';
import type { Presentation } from '../shared/types';
import { addPassages } from './scripture';

/*
 * Saved setlists, so a service can be planned ahead and opened on the day.
 * A `.owsl` file is plain UTF-8 text with one entry per line, e.g.
 * "song:Amazing Grace.ows" or "scripture:John 3:16-17". The ".ows" may be
 * left off when writing a setlist by hand.
 */

const EXTENSION = 'owsl';
const FILTERS = [{ name: 'OpenWorship setlist', extensions: [EXTENSION] }];
/** Limits on what is read back from a file, which may have been edited by hand. */
const MAX_ENTRIES = 200;
const MAX_ENTRY_LENGTH = 200;
const SCRIPTURE_PREFIX = 'scripture:';
const SONG_PREFIX = 'song:';

/** Song ids are file names, so add the extension if it was left off. */
function songId(entry: string): string {
  return entry.startsWith(SONG_PREFIX) && !entry.endsWith(SONG_EXTENSION)
    ? `${entry}${SONG_EXTENSION}`
    : entry;
}

export function setlistsFolder(): string {
  return path.join(app.getPath('documents'), 'OpenWorship', 'Setlists');
}

/** Asks where to save the setlist (default: today's date) and writes it. */
export async function saveSetlist(setlist: string[]): Promise<void> {
  const folder = setlistsFolder();
  await mkdir(folder, { recursive: true });
  const today = new Date().toLocaleDateString('en-CA');
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Save setlist',
    defaultPath: path.join(folder, `${today}.${EXTENSION}`),
    filters: FILTERS,
  });
  if (canceled || filePath === '') {
    return;
  }
  await writeFile(filePath, `${setlist.join('\n')}\n`, 'utf8');
}

/**
 * Asks for a setlist file and reads its entries, looking up its Bible
 * passages so they are in the library. Returns null if nothing was opened.
 */
export async function openSetlist(): Promise<string[] | null> {
  const folder = setlistsFolder();
  await mkdir(folder, { recursive: true });
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: 'Open setlist',
    defaultPath: folder,
    filters: FILTERS,
    properties: ['openFile'],
  });
  const [filePath] = filePaths;
  if (canceled || filePath === undefined) {
    return null;
  }
  const text = await readFile(filePath, 'utf8');
  const entries = text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line !== '' && line.length <= MAX_ENTRY_LENGTH)
    .slice(0, MAX_ENTRIES)
    .map((entry) => songId(entry));
  await addPassages(
    entries
      .filter((entry) => entry.startsWith(SCRIPTURE_PREFIX))
      .map((entry) => entry.slice(SCRIPTURE_PREFIX.length)),
  );
  return entries;
}

/** Tells the operator which entries of an opened setlist aren't in the library. */
export function reportMissing(entries: string[], library: Presentation[]): void {
  const missing = entries.filter((id) => !library.some((p) => p.id === id));
  if (missing.length === 0) {
    return;
  }
  void dialog.showMessageBox({
    type: 'warning',
    message: `${missing.length} item${missing.length === 1 ? '' : 's'} in this setlist could not be found`,
    detail: `${missing.map((id) => id.replace(/^[a-z]+:/u, '').replace(SONG_EXTENSION, '')).join('\n')}\n\nAdd or rename the songs, then open the setlist again.`,
  });
}

/** Runs the operator's Save or Open setlist button. File errors are shown in a dialog. */
export async function runSetlistFile(
  action: 'save' | 'open',
  setlist: string[],
): Promise<string[] | null> {
  try {
    if (action === 'save') {
      await saveSetlist(setlist);
      return null;
    }
    const opened = await openSetlist();
    return opened;
  } catch (error) {
    void dialog.showMessageBox({
      type: 'error',
      message: action === 'save' ? 'Could not save the setlist' : 'Could not open the setlist',
      detail: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
