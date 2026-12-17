import type { PresentationState, ProgramContent, Transition } from '../../shared/types';
import { byId } from '../shared/dom';
import { renderSlide } from '../shared/slide';
import { renderBackground } from './background';
import { renderMonitor } from './monitor';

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

/** Content currently on screen, to skip re-rendering for unrelated state changes. */
let shown = '';

/**
 * Puts new content on the output. Each slide is its own layer; with a fade
 * the new layer fades in over the old one, which is removed once covered.
 */
function show(content: ProgramContent | null, transition: Transition): void {
  const key = JSON.stringify(content);
  if (key === shown) {
    return;
  }
  shown = key;
  const layer = document.createElement('div');
  layer.className = 'slide-render layer';
  renderSlide(layer, content);
  const previous = [...stage.children];
  const removePrevious = (): void => {
    for (const old of previous) {
      old.remove();
    }
  };
  stage.append(layer);
  if (transition === 'cut' || previous.length === 0) {
    removePrevious();
    return;
  }
  layer.classList.add('fade-in');
  // Fade the old slide out too, so text never overlaps on a see-through background.
  for (const old of previous) {
    old.classList.add('fade-out');
  }
  layer.addEventListener('animationend', removePrevious, { once: true });
}

function render(state: PresentationState): void {
  const output = state.outputs.find((o) => String(o.id) === outputNumber);
  const stageView = output?.view === 'stage';
  stage.hidden = stageView;
  renderMonitor(stageView ? state : null);
  renderBackground(stageView ? null : state.background);
  show(state.program, state.transition);
  const display = String(output?.displayId);
  if (display !== shownForDisplay) {
    shownForDisplay = display;
    identify();
  }
}

globalThis.openworship.onState(render);
render(await globalThis.openworship.getState());
