import { isBackgroundFile } from '../shared/media';
import type { Command } from '../shared/types';

type Fields = Partial<Record<string, unknown>>;

const isString = (value: unknown): value is string => typeof value === 'string';

const isIndex = (value: unknown): boolean => Number.isInteger(value) && Number(value) >= 0;

function isSetlistEdit(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { action, id, index, from, to } = value as Fields;
  return (
    (action === 'add' && isString(id)) ||
    (action === 'remove' && isIndex(index)) ||
    (action === 'move' && isIndex(from) && isIndex(to)) ||
    action === 'save' ||
    action === 'open'
  );
}

/** Payload checks for commands that carry data, by command type. */
const VALIDATORS: Readonly<Record<string, (fields: Fields) => boolean>> = {
  goto: ({ presentationId, slideIndex }) =>
    isString(presentationId) && typeof slideIndex === 'number',
  placeOutput: ({ outputId, displayId }) =>
    typeof outputId === 'number' && (displayId === null || typeof displayId === 'number'),
  startCountdown: ({ seconds }) =>
    Number.isInteger(seconds) && Number(seconds) > 0 && Number(seconds) <= 24 * 3600,
  setBackground: ({ name }) => name === null || (isString(name) && isBackgroundFile(name)),
  editSetlist: ({ edit }) => isSetlistEdit(edit),
  setOutputView: ({ outputId, view }) =>
    typeof outputId === 'number' && (view === 'audience' || view === 'stage'),
  lookupScripture: ({ query }) => isString(query) && query.length <= 100,
  deleteSong: ({ id }) => isString(id),
  setTransition: ({ transition }) => transition === 'cut' || transition === 'fade',
  saveSong: ({ previousId, title, text }) =>
    (previousId === null || isString(previousId)) && isString(title) && isString(text),
};

/** Commands without data. */
const SIMPLE = new Set([
  'next',
  'prev',
  'clear',
  'openOutput',
  'reloadSongs',
  'openSongsFolder',
  'openBackgroundsFolder',
]);

/** IPC payloads come from a renderer, so validate their shape. */
export function isCommand(value: unknown): value is Command {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const fields = value as Fields;
  const { type } = fields;
  if (!isString(type)) {
    return false;
  }
  const validate = Object.hasOwn(VALIDATORS, type) ? VALIDATORS[type] : undefined;
  return validate ? validate(fields) : SIMPLE.has(type);
}
