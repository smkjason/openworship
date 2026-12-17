import type { Command } from '../shared/types';

/** IPC payloads come from a renderer, so validate their shape. */
export function isCommand(value: unknown): value is Command {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { type } = value as { type?: unknown };
  if (type === 'goto') {
    const { presentationId, slideIndex } = value as {
      presentationId?: unknown;
      slideIndex?: unknown;
    };
    return typeof presentationId === 'string' && typeof slideIndex === 'number';
  }
  if (type === 'placeOutput') {
    const { outputId, displayId } = value as { outputId?: unknown; displayId?: unknown };
    return typeof outputId === 'number' && (displayId === null || typeof displayId === 'number');
  }
  if (type === 'deleteSong') {
    return typeof (value as { id?: unknown }).id === 'string';
  }
  if (type === 'setTransition') {
    const { transition } = value as { transition?: unknown };
    return transition === 'cut' || transition === 'fade';
  }
  if (type === 'saveSong') {
    const { previousId, title, text } = value as {
      previousId?: unknown;
      title?: unknown;
      text?: unknown;
    };
    return (
      (previousId === null || typeof previousId === 'string') &&
      typeof title === 'string' &&
      typeof text === 'string'
    );
  }
  return (
    type === 'next' ||
    type === 'prev' ||
    type === 'clear' ||
    type === 'openOutput' ||
    type === 'reloadSongs' ||
    type === 'openSongsFolder'
  );
}
