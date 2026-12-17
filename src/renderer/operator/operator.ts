import type {
  OutputInfo,
  Presentation,
  PresentationState,
  ProgramContent,
} from '../../shared/types';
import { byId } from '../shared/dom';
import { groupColor, renderSlide } from '../shared/slide';
import { draftSong, initSongEditor, isEditing, openSongEditor } from './song-editor';

const api = globalThis.openworship;

const songsList = byId('songs', HTMLUListElement);
const scriptureList = byId('scripture', HTMLUListElement);
const title = byId('title', HTMLHeadingElement);
const editSongButton = byId('edit-song', HTMLButtonElement);
const slidesList = byId('slides', HTMLOListElement);
const liveRender = byId('live-render', HTMLDivElement);
const liveLabel = byId('live-label', HTMLDivElement);
const outputs = byId('outputs', HTMLSpanElement);
const outputList = byId('output-list', HTMLUListElement);
const transitionSelect = byId('transition', HTMLSelectElement);

let current: PresentationState | null = null;
/** Presentation shown in the slide grid (may differ from the live one). */
let selectedId: string | null = null;
/** Title of a song just saved, to select once the reloaded library arrives. */
let savedTitle: string | null = null;
/** Set while a lookup is pending: the first scripture passage when it was sent. */
let lookup: { from: string | null } | null = null;

function goNext(): void {
  // Nothing live yet: start the selected presentation.
  if (current?.live === null && selectedId !== null) {
    api.send({ type: 'goto', presentationId: selectedId, slideIndex: 0 });
  } else {
    api.send({ type: 'next' });
  }
}

function goPrev(): void {
  api.send({ type: 'prev' });
}

function clearOutputs(): void {
  api.send({ type: 'clear' });
}

function slideContent(presentation: Presentation, index: number): ProgramContent {
  const slide = presentation.slides[index];
  const text = slide?.text ?? '';
  return presentation.kind === 'scripture'
    ? { kind: presentation.kind, text, caption: slide?.label ?? '' }
    : { kind: presentation.kind, text };
}

function slideLabel(presentation: Presentation, index: number): HTMLDivElement {
  const label = document.createElement('div');
  const slideName = presentation.slides[index]?.label ?? '';
  label.className = 'slide-label';
  label.style.setProperty('--group', groupColor(slideName, presentation.kind));
  const number = document.createElement('span');
  number.className = 'number';
  number.textContent = String(index + 1);
  const name = document.createElement('span');
  name.textContent = slideName;
  label.append(number, name);
  return label;
}

function slideTile(
  state: PresentationState,
  presentation: Presentation,
  index: number,
): HTMLLIElement {
  const tile = document.createElement('li');
  tile.className = 'slide';
  tile.classList.toggle(
    'live',
    state.live?.presentationId === presentation.id && state.live.slideIndex === index,
  );
  tile.addEventListener('click', () => {
    api.send({ type: 'goto', presentationId: presentation.id, slideIndex: index });
  });

  const frame = document.createElement('div');
  frame.className = 'slide-frame';
  const preview = document.createElement('div');
  preview.className = 'slide-render';
  renderSlide(preview, slideContent(presentation, index));
  frame.append(preview);

  tile.append(frame, slideLabel(presentation, index));
  return tile;
}

function renderSlides(state: PresentationState): void {
  // While editing, the grid previews the draft song.
  const presentation = draftSong() ?? state.library.find((item) => item.id === selectedId);
  title.textContent = presentation?.title ?? '';
  editSongButton.hidden = isEditing() || presentation?.kind !== 'song';
  if (presentation === undefined) {
    slidesList.replaceChildren();
    return;
  }
  slidesList.replaceChildren(
    ...presentation.slides.map((_slide, index) => slideTile(state, presentation, index)),
  );
  slidesList.querySelector('.live')?.scrollIntoView({ block: 'nearest' });
}

function liveDescription(state: PresentationState): string {
  if (state.live === null) {
    return 'Nothing live';
  }
  const { presentationId, slideIndex } = state.live;
  const presentation = state.library.find((item) => item.id === presentationId);
  const slide = presentation?.slides[slideIndex];
  if (state.program === null || presentation === undefined || slide === undefined) {
    return 'Cleared';
  }
  return `${presentation.title} · ${slide.label}`;
}

function renderLive(state: PresentationState): void {
  renderSlide(liveRender, state.program);
  liveLabel.textContent = liveDescription(state);
  transitionSelect.value = state.transition;
  outputs.textContent = `${state.outputs.length} output${state.outputs.length === 1 ? '' : 's'}`;
}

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

  item.append(name, select);
  return item;
}

function renderOutputs(state: PresentationState): void {
  outputList.replaceChildren(...state.outputs.map((output) => outputItem(state, output)));
}

function renderAll(): void {
  if (current === null) {
    return;
  }
  const state = current;

  const libraryItem = (presentation: Presentation): HTMLLIElement => {
    const item = document.createElement('li');
    item.textContent = presentation.title;
    item.classList.toggle('selected', presentation.id === selectedId);
    item.classList.toggle('live', presentation.id === state.live?.presentationId);
    item.addEventListener('click', () => {
      selectedId = presentation.id;
      renderAll();
    });
    return item;
  };
  const ofKind = (kind: Presentation['kind']): HTMLLIElement[] =>
    state.library.filter((item) => item.kind === kind).map((item) => libraryItem(item));

  songsList.replaceChildren(...ofKind('song'));
  scriptureList.replaceChildren(...ofKind('scripture'));
  renderSlides(state);
  renderLive(state);
  renderOutputs(state);
}

function setState(state: PresentationState): void {
  const previousLiveId = current?.live?.presentationId;
  current = state;
  const saved = state.library.find((item) => item.kind === 'song' && item.title === savedTitle);
  if (saved !== undefined) {
    selectedId = saved.id;
    savedTitle = null;
  }
  const firstPassage = state.library.find((item) => item.kind === 'scripture')?.id ?? null;
  if (lookup !== null && firstPassage !== lookup.from) {
    selectedId = firstPassage;
    lookup = null;
  }
  // Follow the live presentation when it changes, or pick one if the selected
  // presentation is gone (e.g. its song was deleted).
  if (
    !state.library.some((item) => item.id === selectedId) ||
    (state.live !== null && state.live.presentationId !== previousLiveId)
  ) {
    selectedId = state.live?.presentationId ?? state.library[0]?.id ?? null;
  }
  renderAll();
}

const KEY_ACTIONS: Readonly<Record<string, () => void>> = {
  ArrowRight: goNext,
  ArrowDown: goNext,
  PageDown: goNext,
  ' ': goNext,
  ArrowLeft: goPrev,
  ArrowUp: goPrev,
  PageUp: goPrev,
  Escape: clearOutputs,
  b: clearOutputs,
  B: clearOutputs,
};

/** Keys typed into a text field or menu are not presenter shortcuts. */
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

document.addEventListener('keydown', (event) => {
  const action = KEY_ACTIONS[event.key];
  if (event.repeat || action === undefined || isTyping(event.target)) {
    return;
  }
  event.preventDefault();
  action();
});

byId('prev', HTMLButtonElement).addEventListener('click', goPrev);
byId('next', HTMLButtonElement).addEventListener('click', goNext);
byId('clear', HTMLButtonElement).addEventListener('click', clearOutputs);
byId('open-output', HTMLButtonElement).addEventListener('click', () => {
  api.send({ type: 'openOutput' });
});
byId('open-songs-folder', HTMLButtonElement).addEventListener('click', () => {
  api.send({ type: 'openSongsFolder' });
});
byId('reload-songs', HTMLButtonElement).addEventListener('click', () => {
  api.send({ type: 'reloadSongs' });
});
const scriptureQuery = byId('scripture-query', HTMLInputElement);
byId('scripture-lookup', HTMLFormElement).addEventListener('submit', (event) => {
  event.preventDefault();
  const query = scriptureQuery.value.trim();
  if (query !== '') {
    lookup = { from: current?.library.find((item) => item.kind === 'scripture')?.id ?? null };
    api.send({ type: 'lookupScripture', query });
    scriptureQuery.select();
  }
});
transitionSelect.addEventListener('change', () => {
  api.send({
    type: 'setTransition',
    transition: transitionSelect.value === 'cut' ? 'cut' : 'fade',
  });
});
byId('new-song', HTMLButtonElement).addEventListener('click', () => {
  openSongEditor(null);
});
editSongButton.addEventListener('click', () => {
  openSongEditor(current?.library.find((item) => item.id === selectedId) ?? null);
});
initSongEditor({
  save: (previousId, songTitle, text) => {
    savedTitle = songTitle;
    api.send({ type: 'saveSong', previousId, title: songTitle, text });
  },
  remove: (id) => {
    api.send({ type: 'deleteSong', id });
  },
  titleTaken: (previousId, songTitle) =>
    current?.library.some(
      (item) =>
        item.kind === 'song' &&
        item.id !== previousId &&
        item.title.toLowerCase() === songTitle.toLowerCase(),
    ) ?? false,
  changed: renderAll,
});

api.onState(setState);
setState(await api.getState());
