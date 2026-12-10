import type { PresentationState } from '../../shared/types';
import { byId } from '../shared/dom';
import { renderSlide } from '../shared/slide';

const stage = byId('stage', HTMLDivElement);

const outputNumber = new URLSearchParams(location.search).get('n') ?? '?';
byId('label', HTMLDivElement).textContent = `Output ${outputNumber}`;
document.title = `OpenWorship — Output ${outputNumber}`;

function render(state: PresentationState): void {
  renderSlide(stage, state.program);
}

globalThis.openworship.onState(render);
render(await globalThis.openworship.getState());
