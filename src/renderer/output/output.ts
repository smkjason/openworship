import type { PresentationState } from '../../shared/types';

const stage = document.getElementById('stage') as HTMLDivElement;
const text = document.getElementById('text') as HTMLDivElement;
const caption = document.getElementById('caption') as HTMLDivElement;

const outputNumber = new URLSearchParams(location.search).get('n') ?? '?';
document.getElementById('label')!.textContent = `Output ${outputNumber}`;
document.title = `OpenWorship — Output ${outputNumber}`;

function render(state: PresentationState): void {
  const slide = state.slides[state.index];
  stage.classList.toggle('blank', state.blank || !slide);
  if (!slide) return;
  stage.dataset.kind = slide.kind;
  text.textContent = slide.text;
  caption.textContent = slide.caption ?? '';
}

window.openworship.onState(render);
window.openworship.getState().then(render);
