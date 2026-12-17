import type { PresentationState } from '../../shared/types';
import { formatRemaining } from '../../shared/countdown';
import { byId } from '../shared/dom';

/*
 * Stage monitor view: what the worship leader and band see on a confidence
 * screen. Shows the live slide, the next slide and the time, and says so
 * when the audience screens are cleared.
 */

const monitor = byId('monitor', HTMLDivElement);
const status = byId('monitor-status', HTMLSpanElement);
const now = byId('monitor-now', HTMLDivElement);
const next = byId('monitor-next', HTMLDivElement);
const clock = byId('clock', HTMLSpanElement);

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
let clockTimer: ReturnType<typeof setInterval> | null = null;
/** End of the countdown on the outputs, or null when none is running. */
let countdownEndsAt: number | null = null;

function tick(): void {
  clock.textContent = timeFormat.format(new Date());
  if (countdownEndsAt !== null) {
    now.textContent = formatRemaining(countdownEndsAt, Date.now());
  }
}

/** The live slide and its presentation, even while the audience screens are cleared. */
function liveSlide(state: PresentationState): { label: string; text: string } | null {
  const presentation = state.library.find((p) => p.id === state.live?.presentationId);
  const slide = presentation?.slides[state.live?.slideIndex ?? -1];
  return presentation && slide
    ? { label: `${presentation.title} · ${slide.label}`, text: slide.text }
    : null;
}

/** Shows the stage monitor for the given state, or hides it (null). */
export function renderMonitor(state: PresentationState | null): void {
  monitor.hidden = state === null;
  if (state === null) {
    if (clockTimer !== null) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
    return;
  }
  clockTimer ??= setInterval(tick, 250);
  const live = liveSlide(state);
  const cleared = state.program === null;
  status.textContent = live ? `${cleared ? 'Cleared · ' : ''}${live.label}` : 'Nothing live';
  monitor.classList.toggle('cleared', cleared);
  now.textContent = live?.text ?? '';
  next.textContent = state.next?.text ?? (live ? 'End' : '');
  countdownEndsAt = state.program?.endsAt ?? null;
  if (countdownEndsAt !== null) {
    status.textContent = 'Countdown';
  }
  tick();
}
