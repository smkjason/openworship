import type { PresentationState } from '../../shared/types';

const api = window.openworship;

const list = document.getElementById('slides') as HTMLOListElement;
const status = document.getElementById('status') as HTMLSpanElement;
const blankButton = document.getElementById('blank') as HTMLButtonElement;

document.getElementById('prev')!.addEventListener('click', () => api.send({ type: 'prev' }));
document.getElementById('next')!.addEventListener('click', () => api.send({ type: 'next' }));
blankButton.addEventListener('click', () => api.send({ type: 'toggleBlank' }));
document.getElementById('open-output')!.addEventListener('click', () => api.send({ type: 'openOutput' }));

document.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowDown':
    case 'PageDown':
    case ' ':
      api.send({ type: 'next' });
      break;
    case 'ArrowLeft':
    case 'ArrowUp':
    case 'PageUp':
      api.send({ type: 'prev' });
      break;
    case 'b':
    case 'B':
      api.send({ type: 'toggleBlank' });
      break;
    default:
      return;
  }
  event.preventDefault();
});

function render(state: PresentationState): void {
  list.replaceChildren(
    ...state.slides.map((slide, index) => {
      const item = document.createElement('li');
      item.className = `slide ${slide.kind}`;
      item.classList.toggle('live', index === state.index);
      item.addEventListener('click', () => api.send({ type: 'goto', index }));

      const caption = document.createElement('div');
      caption.className = 'caption';
      caption.textContent = slide.caption ?? '';
      const text = document.createElement('div');
      text.className = 'text';
      text.textContent = slide.text;

      item.append(caption, text);
      return item;
    }),
  );
  list.querySelector('.live')?.scrollIntoView({ block: 'nearest' });

  blankButton.classList.toggle('active', state.blank);
  status.textContent =
    `Slide ${state.index + 1} / ${state.slides.length} · ` +
    `${state.outputCount} output${state.outputCount === 1 ? '' : 's'}` +
    (state.blank ? ' · BLANK' : '');
}

api.onState(render);
api.getState().then(render);
