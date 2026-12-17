import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { app } from 'electron';
import type { LivePosition, OutputInfo, Transition } from '../shared/types';

/**
 * What the operator was doing, saved on every slide change so that after a
 * crash or restart the app comes back with the same outputs on the same
 * displays and the same song and slide selected.
 */
export interface SavedSession {
  live: LivePosition | null;
  setlist: string[];
  transition: Transition;
  /** Background file name, or null for black. */
  background: string | null;
  outputs: OutputInfo[];
  /** References in the Scripture list, or null before the first save. */
  passages: string[] | null;
}

function sessionFile(): string {
  return path.join(app.getPath('userData'), 'session.json');
}

function isLivePosition(value: unknown): value is LivePosition {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { presentationId, slideIndex } = value as Partial<Record<keyof LivePosition, unknown>>;
  return typeof presentationId === 'string' && Number.isInteger(slideIndex);
}

function isOutputInfo(value: unknown): value is OutputInfo {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { id, displayId } = value as Partial<Record<keyof OutputInfo, unknown>>;
  return Number.isInteger(id) && (displayId === null || typeof displayId === 'number');
}

/** Sessions saved before output views existed have no view: treat those as audience. */
function withView(output: OutputInfo): OutputInfo {
  return { ...output, view: output.view === 'stage' ? 'stage' : 'audience' };
}

/** The strings in a saved list, or null if it is not a list. */
function strings(value: unknown): string[] | null {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : null;
}

/** Reads the saved session; a missing or unreadable file gives an empty session. */
export async function loadSession(): Promise<SavedSession> {
  try {
    const data: unknown = JSON.parse(await readFile(sessionFile(), 'utf8'));
    const { live, setlist, transition, background, outputs, passages } = (data ?? {}) as Partial<
      Record<keyof SavedSession, unknown>
    >;
    return {
      live: isLivePosition(live) ? live : null,
      setlist: strings(setlist) ?? [],
      transition: transition === 'cut' ? 'cut' : 'fade',
      background: typeof background === 'string' ? background : null,
      outputs: Array.isArray(outputs)
        ? outputs.filter((o) => isOutputInfo(o)).map((o) => withView(o))
        : [],
      passages: strings(passages),
    };
  } catch {
    return {
      live: null,
      setlist: [],
      transition: 'fade',
      background: null,
      outputs: [],
      passages: null,
    };
  }
}

let lastSaved = '';
/** Newest session waiting to be written, if a write is in progress. */
let queued: string | null = null;
let writing = false;

/** Writes queued sessions one at a time, so writes never overlap. */
async function flush(): Promise<void> {
  if (queued === null) {
    writing = false;
    return;
  }
  const json = queued;
  queued = null;
  try {
    // Write a temporary file and rename it, so a crash mid-write never
    // leaves a broken file.
    const file = sessionFile();
    await writeFile(`${file}.tmp`, json);
    await rename(`${file}.tmp`, file);
    lastSaved = json;
  } catch {
    // Saving must never interrupt presenting; the next change tries again.
  }
  await flush();
}

/** Saves the session in the background. Unchanged sessions are not rewritten. */
export async function saveSession(session: SavedSession): Promise<void> {
  const json = JSON.stringify(session);
  if (json === lastSaved) {
    return;
  }
  queued = json;
  if (!writing) {
    writing = true;
    await flush();
  }
}
