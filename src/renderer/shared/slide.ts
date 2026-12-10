import type { PresentationKind, ProgramContent } from '../../shared/types';

/**
 * Renders slide content into a `.slide-render` element. Used by the output
 * window and by the operator's thumbnails so both always look the same.
 */
export function renderSlide(target: HTMLElement, content: ProgramContent | null): void {
  target.classList.toggle('empty', content === null);
  if (content === null) {
    target.replaceChildren();
    return;
  }
  target.dataset['kind'] = content.kind;

  const text = document.createElement('div');
  text.className = 'slide-text';
  text.textContent = content.text;
  target.replaceChildren(text);

  if (content.caption !== undefined && content.caption !== '') {
    const caption = document.createElement('div');
    caption.className = 'slide-caption';
    caption.textContent = content.caption;
    target.append(caption);
  }
}

const GROUP_COLORS: readonly (readonly [RegExp, string])[] = [
  [/^verse/iu, '#3b82f6'],
  [/^pre-?chorus/iu, '#14b8a6'],
  [/^chorus/iu, '#ec4899'],
  [/^bridge/iu, '#8b5cf6'],
  [/^(?:tag|ending|outro)/iu, '#f97316'],
  [/^intro/iu, '#22c55e'],
];

/** Color for a slide's group label strip. */
export function groupColor(label: string, kind: PresentationKind): string {
  if (kind === 'scripture') {
    return '#d4a72c';
  }
  return GROUP_COLORS.find(([pattern]) => pattern.test(label))?.[1] ?? '#6b7280';
}
