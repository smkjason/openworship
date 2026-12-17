import type { LivePosition, Presentation, ProgramContent } from '../shared/types';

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
