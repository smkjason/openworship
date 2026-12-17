import { app, BrowserWindow, ipcMain, screen } from 'electron';
import { IPC } from '../shared/types';
import type {
  Command,
  LibraryCommand,
  OutputCommand,
  LivePosition,
  Presentation,
  PresentationState,
  Transition,
} from '../shared/types';
import { editSetlist, nextSlide, program, stepFrom } from './program';
import {
  lookupScripture,
  passageReferences,
  restorePassages,
  scripturePassages,
} from './scripture';
import { hardenSecurity, isTrustedSender, onCommand } from './security';
import {
  openOperatorWindow,
  displays,
  fallBackFromMissingDisplays,
  openOutputWindow,
  outputInfos,
  placeOutput,
  setOutputView,
} from './windows';
import { listBackgrounds, openBackgroundsFolder, registerMediaScheme, serveMedia } from './media';
import { loadSession, saveSession } from './session';
import type { SavedSession } from './session';
import { reportMissing, runSetlistFile } from './setlist-files';
import { loadSongLibrary, runSongCommand } from './song-files';

/** Output windows opened at startup (e.g. projector + stream). */
const DEFAULT_OUTPUT_COUNT = 2;

let songs: Presentation[] = [];
let library: Presentation[] = [];
let live: LivePosition | null = null;
/** Presentation ids in service order. */
let setlist: string[] = [];
let cleared = false;
/** When the running countdown ends, or null when slides are showing. */
let countdownEndsAt: number | null = null;
let transition: Transition = 'fade';
let background: string | null = null;
let backgrounds: string[] = [];

function snapshot(): PresentationState {
  return {
    library,
    // Entries whose song was deleted or renamed drop out.
    setlist: setlist.filter((id) => library.some((p) => p.id === id)),
    live,
    program:
      countdownEndsAt !== null && !cleared
        ? { kind: 'countdown', text: '', endsAt: countdownEndsAt }
        : program(library, live, cleared),
    next: nextSlide(library, live),
    transition,
    // A saved background whose file was removed shows as black.
    background: background !== null && backgrounds.includes(background) ? background : null,
    backgrounds,
    outputs: outputInfos(),
    displays: displays(),
  };
}

function broadcast(): void {
  const current = snapshot();
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send(IPC.state, current);
  }
}

/** Saves the live slide and output placements, for restoreSession after a crash. */
function remember(): void {
  void saveSession({
    live,
    setlist,
    transition,
    background,
    outputs: snapshot().outputs,
    passages: passageReferences(),
  });
}

/**
 * Runs a library command, if any, then rebuilds the library. Songs are
 * reloaded from their folder unless only scripture changed; if the folder
 * cannot be read the songs already loaded are kept.
 */
async function updateLibrary(command?: LibraryCommand): Promise<void> {
  if (command?.type === 'lookupScripture') {
    await lookupScripture(command.query);
  } else {
    if (command) {
      await runSongCommand(command);
    }
    songs = (await loadSongLibrary()) ?? songs;
  }
  library = [...songs, ...scripturePassages()];
  remember();
  broadcast();
}

/** Outputs on a display that was unplugged fall back to regular windows. */
function handleDisplaysChanged(): void {
  fallBackFromMissingDisplays();
  broadcast();
}

function goto(presentationId: string, slideIndex: number): void {
  const presentation = library.find((p) => p.id === presentationId);
  if (!presentation || !Number.isInteger(slideIndex)) {
    return;
  }
  if (slideIndex < 0 || slideIndex >= presentation.slides.length) {
    return;
  }
  live = { presentationId, slideIndex };
  cleared = false;
  countdownEndsAt = null;
  remember();
}

/** Moves the live slide forward (1) or back (-1), running on through the setlist. */
function step(delta: 1 | -1): void {
  const target = live && stepFrom({ library, setlist }, live, delta);
  if (target) {
    goto(target.presentationId, target.slideIndex);
  }
}

/** Clears the outputs, or replaces the slide on them with a countdown. */
function clearOrCountDown(command: Extract<Command, { type: 'clear' | 'startCountdown' }>): void {
  cleared = command.type === 'clear';
  countdownEndsAt = command.type === 'clear' ? null : Date.now() + command.seconds * 1000;
}

/** Saves the setlist to a file, or replaces it with one from a file. */
async function setlistFile(action: 'save' | 'open'): Promise<void> {
  const opened = await runSetlistFile(action, snapshot().setlist);
  if (opened) {
    setlist = opened;
    await updateLibrary();
    reportMissing(opened, library);
  }
}

/** Changes the transition or the setlist, and remembers it for the next launch. */
function changeSetting(command: Extract<Command, { type: 'setTransition' | 'editSetlist' }>): void {
  if (command.type === 'setTransition') {
    ({ transition } = command);
  } else if (command.edit.action === 'save' || command.edit.action === 'open') {
    void setlistFile(command.edit.action);
  } else {
    setlist = editSetlist(snapshot().setlist, command.edit);
  }
  remember();
}

/** Re-reads the backgrounds folder, e.g. after files were added in the file manager. */
async function refreshBackgrounds(): Promise<void> {
  const found = await listBackgrounds();
  if (found.join('\n') !== backgrounds.join('\n')) {
    backgrounds = found;
    broadcast();
  }
}

/** Opens an output, or changes where an output is shown or what it shows. */
function handleOutputCommand(command: OutputCommand): void {
  if (command.type === 'openOutput') {
    openOutputWindow(broadcast);
  } else if (command.type === 'placeOutput') {
    placeOutput(command.outputId, command.displayId);
  } else if (command.type === 'setOutputView') {
    setOutputView(command.outputId, command.view);
  } else if (command.type === 'setBackground') {
    ({ name: background } = command);
  } else {
    void openBackgroundsFolder();
  }
  remember();
}

function handleCommand(command: Command): void {
  switch (command.type) {
    case 'next': {
      step(1);
      break;
    }
    case 'prev': {
      step(-1);
      break;
    }
    case 'goto': {
      goto(command.presentationId, command.slideIndex);
      break;
    }
    case 'clear':
    case 'startCountdown': {
      clearOrCountDown(command);
      break;
    }
    case 'setTransition':
    case 'editSetlist': {
      changeSetting(command);
      break;
    }
    case 'openOutput':
    case 'placeOutput':
    case 'setOutputView':
    case 'setBackground':
    case 'openBackgroundsFolder': {
      handleOutputCommand(command);
      break;
    }
    case 'reloadSongs':
    case 'openSongsFolder':
    case 'saveSong':
    case 'deleteSong':
    case 'lookupScripture': {
      void updateLibrary(command);
      return;
    }
    default: {
      const unknownCommand: never = command;
      throw new Error(`Unknown command: ${JSON.stringify(unknownCommand)}`);
    }
  }
  broadcast();
}

/**
 * Picks up where the last run left off: outputs on the same displays and the
 * same slide selected, but cleared so nothing appears until the operator says.
 */
function restoreSession(saved: SavedSession): void {
  const { live: savedLive, outputs: savedOutputs } = saved;
  ({ transition, background, setlist } = saved);
  for (const { id, displayId, view } of savedOutputs) {
    placeOutput(id, displayId);
    setOutputView(id, view);
  }
  if (savedLive) {
    goto(savedLive.presentationId, savedLive.slideIndex);
    cleared = true;
  }
  broadcast();
}

async function start(): Promise<void> {
  await app.whenReady();
  hardenSecurity();
  serveMedia();
  // Pick up background files added in the file manager when the app is used again.
  app.on('browser-window-focus', () => {
    void refreshBackgrounds();
  });
  onCommand(handleCommand);
  ipcMain.handle(IPC.getState, (event) => (isTrustedSender(event) ? snapshot() : null));

  screen.on('display-added', handleDisplaysChanged);
  screen.on('display-removed', handleDisplaysChanged);
  screen.on('display-metrics-changed', handleDisplaysChanged);

  const saved = await loadSession();
  await restorePassages(saved.passages);
  await updateLibrary();
  backgrounds = await listBackgrounds();
  openOperatorWindow();
  for (let i = 0; i < Math.max(DEFAULT_OUTPUT_COUNT, saved.outputs.length); i += 1) {
    openOutputWindow(broadcast);
  }
  restoreSession(saved);
}

app.enableSandbox();
registerMediaScheme();
void start();

app.on('window-all-closed', () => {
  app.quit();
});
