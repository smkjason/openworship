import type { PresentationState } from '../../shared/types';
import { byId } from '../shared/dom';
import { renderSlide } from '../shared/slide';

const stage = byId('stage', HTMLDivElement);

const label = byId('label', HTMLDivElement);
const outputNumber = new URLSearchParams(location.search).get('n') ?? '?';
label.textContent = `Output ${outputNumber}`;
document.title = `OpenWorship — Output ${outputNumber}`;

/** How long the output's number shows after it opens or moves to another display. */
const LABEL_MS = 4000;
let labelTimer: ReturnType<typeof setTimeout> | null = null;
/** Display the label was last shown for, as a string (null before the first render). */
let shownForDisplay: string | null = null;

/** Briefly shows the output's number so operators can tell outputs apart, then hides it. */
function identify(): void {
  label.classList.add('visible');
  if (labelTimer !== null) {
    clearTimeout(labelTimer);
  }
  labelTimer = setTimeout(() => {
    label.classList.remove('visible');
  }, LABEL_MS);
}

function render(state: PresentationState): void {
  renderSlide(stage, state.program);
  const output = state.outputs.find((o) => String(o.id) === outputNumber);
  const display = String(output?.displayId);
  if (display !== shownForDisplay) {
    shownForDisplay = display;
    identify();
  }
}

globalThis.openworship.onState(render);
render(await globalThis.openworship.getState());
