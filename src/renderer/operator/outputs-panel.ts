import type { OutputInfo, PresentationState } from '../../shared/types';

const api = globalThis.openworship;

/** One row per output with a menu for choosing the display it fills. */
function outputItem(state: PresentationState, output: OutputInfo): HTMLLIElement {
  const item = document.createElement('li');
  const name = document.createElement('span');
  name.textContent = `Output ${output.id}`;

  const select = document.createElement('select');
  select.title = `Display for output ${output.id}`;
  select.append(new Option('Window', ''));
  for (const display of state.displays) {
    const suffix = display.primary ? ', primary' : '';
    const label = `${display.label} (${display.width}×${display.height}${suffix})`;
    select.append(new Option(label, String(display.id)));
  }
  select.value = output.displayId === null ? '' : String(output.displayId);
  select.addEventListener('change', () => {
    const displayId = select.value === '' ? null : Number(select.value);
    api.send({ type: 'placeOutput', outputId: output.id, displayId });
  });

  const view = document.createElement('select');
  view.title = `What output ${output.id} shows`;
  view.append(new Option('Audience', 'audience'), new Option('Stage', 'stage'));
  view.value = output.view;
  view.addEventListener('change', () => {
    api.send({
      type: 'setOutputView',
      outputId: output.id,
      view: view.value === 'stage' ? 'stage' : 'audience',
    });
  });

  item.append(name, select, view);
  return item;
}

/** Fills the Outputs list in the Live panel. */
export function renderOutputs(outputList: HTMLUListElement, state: PresentationState): void {
  outputList.replaceChildren(...state.outputs.map((output) => outputItem(state, output)));
}
