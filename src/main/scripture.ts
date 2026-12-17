import { dialog } from 'electron';
import type { Presentation } from '../shared/types';
import { lookupPassage } from './bible';

/** Passages shown before the operator has looked any up. */
const DEFAULT_PASSAGES = ['John 3:16-17', 'Psalm 23:1-3'];
/** Most recent lookups kept in the Scripture list. */
const MAX_PASSAGES = 30;

/** Looked-up passages, most recent first. */
let passages: Presentation[] = [];

export function scripturePassages(): Presentation[] {
  return passages;
}

/** References of the listed passages, saved with the session (see session.ts). */
export function passageReferences(): string[] {
  return passages.map((passage) => passage.id.replace(/^scripture:/u, ''));
}

function addPassage(passage: Presentation): void {
  passages = [passage, ...passages.filter((p) => p.id !== passage.id)].slice(0, MAX_PASSAGES);
}

/**
 * Looks up a passage the operator typed and puts it first in the list.
 * Shows a message if there is no such passage.
 */
export async function lookupScripture(query: string): Promise<void> {
  try {
    const passage = await lookupPassage(query);
    if (passage) {
      addPassage(passage);
      return;
    }
    void dialog.showMessageBox({
      type: 'info',
      message: `"${query}" isn't a Bible reference.`,
      detail: 'Try a reference such as John 3:16, Psalm 23 or 1 Cor 13:4-7.',
    });
  } catch (error) {
    void dialog.showMessageBox({
      type: 'error',
      message: 'Could not open the Bible text',
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}

/** Looks up passages that aren't listed yet (e.g. from an opened setlist) and lists them. */
export async function addPassages(references: string[]): Promise<void> {
  const listed = new Set(passageReferences());
  const found = await Promise.all(
    references
      .filter((reference) => !listed.has(reference))
      .map(async (reference) => {
        const passage = await lookupPassage(reference);
        return passage;
      }),
  );
  for (const passage of found) {
    if (passage) {
      addPassage(passage);
    }
  }
}

/** Restores the saved list of passages, or the defaults on first run. */
export async function restorePassages(references: string[] | null): Promise<void> {
  const wanted = references ?? DEFAULT_PASSAGES;
  try {
    const found = await Promise.all(
      wanted.map(async (reference) => {
        const passage = await lookupPassage(reference);
        return passage;
      }),
    );
    passages = found.filter((passage) => passage !== null);
  } catch {
    passages = [];
  }
}
