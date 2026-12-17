import { formatSong, parseSong } from '../../shared/song-format';
import type { Presentation } from '../../shared/types';
import { byId } from '../shared/dom';

/*
 * Edits a whole song as text, like a lyrics "reflow" view: a blank line starts
 * a new slide and a "[Label]" line names a group. While editing, the slide
 * grid shows a live preview of the draft (see draftSong).
 */

const form = byId('song-editor', HTMLFormElement);
const titleInput = byId('song-title', HTMLInputElement);
const textInput = byId('song-text', HTMLTextAreaElement);
const deleteButton = byId('delete-song', HTMLButtonElement);

/** Id of the song being edited, or null for a new song. */
let previousId: string | null = null;
let onChange: () => void = () => {
  // Replaced by initSongEditor.
};

export function isEditing(): boolean {
  return form.hidden === false;
}

/** The song as currently typed, for the slide grid to preview; null when not editing. */
export function draftSong(): Presentation | null {
  if (!isEditing()) {
    return null;
  }
  return {
    id: 'draft',
    title: titleInput.value,
    kind: 'song',
    slides: parseSong(textInput.value),
  };
}

/** Opens the editor on an existing song, or on an empty new song (null). */
export function openSongEditor(song: Presentation | null): void {
  previousId = song?.id ?? null;
  titleInput.value = song?.title ?? '';
  textInput.value = song === null ? '' : formatSong(song.slides);
  deleteButton.hidden = song === null;
  form.hidden = false;
  (song === null ? titleInput : textInput).focus();
  onChange();
}

function close(): void {
  form.hidden = true;
  onChange();
}

/** Callbacks from the operator page. */
export interface SongEditorHooks {
  /** Saves the edited song (previousId null for a new song). */
  save: (previousId: string | null, title: string, text: string) => void;
  /** Deletes an existing song (main asks the operator to confirm). */
  remove: (id: string) => void;
  /** Whether another song (not previousId) already has this title. */
  titleTaken: (previousId: string | null, title: string) => boolean;
  /** Called whenever the draft or the editor's visibility changes. */
  changed: () => void;
}

export function initSongEditor({ save, remove, titleTaken, changed }: SongEditorHooks): void {
  onChange = changed;
  titleInput.addEventListener('input', () => {
    titleInput.setCustomValidity('');
    changed();
  });
  textInput.addEventListener('input', changed);
  byId('cancel-edit', HTMLButtonElement).addEventListener('click', close);
  deleteButton.addEventListener('click', () => {
    if (previousId !== null) {
      remove(previousId);
      close();
    }
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    // Keep the editor open so nothing typed is lost.
    if (titleTaken(previousId, title)) {
      titleInput.setCustomValidity('A song with this title already exists.');
      titleInput.reportValidity();
      return;
    }
    save(previousId, title, textInput.value);
    close();
  });
}
