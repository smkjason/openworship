import type { PresentationState, SetlistEdit } from '../../shared/types';
import { byId } from '../shared/dom';

/*
 * The setlist: songs and readings in service order. Presenting runs on from
 * the last slide of one item into the first slide of the next.
 */

const api = globalThis.openworship;

function edit(change: SetlistEdit): void {
  api.send({ type: 'editSetlist', edit: change });
}

function iconButton(label: string, title: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'item-action';
  button.textContent = label;
  button.title = title;
  button.addEventListener('click', (event) => {
    // Don't also select the row the button sits in.
    event.stopPropagation();
    onClick();
  });
  return button;
}

byId('open-setlist', HTMLButtonElement).addEventListener('click', () => {
  edit({ action: 'open' });
});
byId('save-setlist', HTMLButtonElement).addEventListener('click', () => {
  edit({ action: 'save' });
});

/** "+" button for a library row, adding that presentation to the end of the setlist. */
export function addToSetlistButton(id: string): HTMLButtonElement {
  return iconButton('+', 'Add to setlist', () => {
    edit({ action: 'add', id });
  });
}

interface SetlistView {
  list: HTMLOListElement;
  state: PresentationState;
  selectedId: string | null;
  select: (id: string) => void;
}

/** Fills the setlist with one row per entry, each with move up/down and remove buttons. */
export function renderSetlist({ list, state, selectedId, select }: SetlistView): void {
  const { setlist } = state;
  list.replaceChildren(
    ...setlist.map((id, index) => {
      const item = document.createElement('li');
      const title = document.createElement('span');
      title.className = 'item-title';
      title.textContent = state.library.find((p) => p.id === id)?.title ?? id;
      item.classList.toggle('selected', id === selectedId);
      item.classList.toggle('live', id === state.live?.presentationId);
      item.addEventListener('click', () => {
        select(id);
      });
      const up = iconButton('↑', 'Move up', () => {
        edit({ action: 'move', from: index, to: index - 1 });
      });
      const down = iconButton('↓', 'Move down', () => {
        edit({ action: 'move', from: index, to: index + 1 });
      });
      up.disabled = index === 0;
      down.disabled = index === setlist.length - 1;
      const remove = iconButton('×', 'Remove from setlist', () => {
        edit({ action: 'remove', index });
      });
      item.append(title, up, down, remove);
      return item;
    }),
  );
  list.dataset['empty'] = String(setlist.length === 0);
}
