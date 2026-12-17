import type { LivePosition, Presentation, ProgramContent, SetlistEdit } from '../shared/types';

function content(presentation: Presentation, slideIndex: number): ProgramContent | null {
  const slide = presentation.slides[slideIndex];
  if (!slide) {
    return null;
  }
  return presentation.kind === 'scripture'
    ? { kind: presentation.kind, text: slide.text, caption: slide.label }
    : { kind: presentation.kind, text: slide.text };
}

/** The slide after the live one, for stage monitors; null at the end or when nothing is live. */
export function nextSlide(
  library: Presentation[],
  live: LivePosition | null,
): ProgramContent | null {
  const presentation = library.find((p) => p.id === live?.presentationId);
  return presentation && live ? content(presentation, live.slideIndex + 1) : null;
}

/** What the outputs should show for the live slide, or null when cleared or missing. */
export function program(
  library: Presentation[],
  live: LivePosition | null,
  cleared: boolean,
): ProgramContent | null {
  if (!live || cleared) {
    return null;
  }
  const { presentationId, slideIndex } = live;
  const presentation = library.find((p) => p.id === presentationId);
  return presentation ? content(presentation, slideIndex) : null;
}

/**
 * The slide `delta` (1 or -1) away from the live one. Past the end of a
 * presentation that is in the setlist, moves on to the next item in the
 * setlist (or back to the last slide of the previous one).
 */
export function stepFrom(
  { library, setlist }: { library: Presentation[]; setlist: string[] },
  live: LivePosition,
  delta: 1 | -1,
): LivePosition | null {
  const find = (id: string | undefined): Presentation | undefined =>
    library.find((p) => p.id === id);
  const current = find(live.presentationId);
  const slideIndex = live.slideIndex + delta;
  if (current && slideIndex >= 0 && slideIndex < current.slides.length) {
    return { presentationId: current.id, slideIndex };
  }
  // Skip setlist entries whose presentation no longer exists.
  const items = setlist.filter((id) => find(id));
  const neighbour = find(items[items.indexOf(live.presentationId) + delta]);
  if (!items.includes(live.presentationId) || !neighbour || neighbour.slides.length === 0) {
    return null;
  }
  return {
    presentationId: neighbour.id,
    slideIndex: delta === 1 ? 0 : neighbour.slides.length - 1,
  };
}

/** Applies an operator's change to the setlist. Invalid positions change nothing. */
export function editSetlist(
  setlist: string[],
  edit: Exclude<SetlistEdit, { action: 'save' | 'open' }>,
): string[] {
  const inRange = (index: number): boolean => index >= 0 && index < setlist.length;
  if (edit.action === 'add') {
    return [...setlist, edit.id];
  }
  if (edit.action === 'remove') {
    return setlist.filter((_id, index) => index !== edit.index);
  }
  const moved = setlist[edit.from];
  if (moved === undefined || !inRange(edit.to)) {
    return setlist;
  }
  const without = setlist.filter((_id, index) => index !== edit.from);
  return [...without.slice(0, edit.to), moved, ...without.slice(edit.to)];
}
