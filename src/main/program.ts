import type { LivePosition, Presentation, ProgramContent } from '../shared/types';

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
  const slide = presentation?.slides[slideIndex];
  if (!presentation || !slide) {
    return null;
  }
  return presentation.kind === 'scripture'
    ? { kind: presentation.kind, text: slide.text, caption: slide.label }
    : { kind: presentation.kind, text: slide.text };
}
