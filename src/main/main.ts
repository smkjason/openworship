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
import { nextSlide, program } from './program';
import {
  lookupScripture,
  passageReferences,
  restorePassages,
  scripturePassages,
} from './scripture';
import { devServerUrl, loadPage } from './pages';
import { createWindow, hardenSecurity, isTrustedSender } from './security';
import { isCommand } from './commands';
import {
  displays,
  fallBackFromMissingDisplays,
  openOutputWindow,
  outputInfos,
  placeOutput,
  setOutputView,
} from './outputs';
import { loadSession, saveSession } from './session';
import type { SavedSession } from './session';
import { loadSongLibrary, runSongCommand } from './song-files';

/** Output windows opened at startup (e.g. projector + stream). */
const DEFAULT_OUTPUT_COUNT = 2;

let songs: Presentation[] = [];
let library: Presentation[] = [];
let live: LivePosition | null = null;
let cleared = false;
/** When the running countdown ends, or null when slides are showing. */
let countdownEndsAt: number | null = null;
let transition: Transition = 'fade';

function snapshot(): PresentationState {
  return {
    library,
    live,
    program:
      countdownEndsAt !== null && !cleared
        ? { kind: 'countdown', text: '', endsAt: countdownEndsAt }
        : program(library, live, cleared),
    next: nextSlide(library, live),
    transition,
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

function createOperatorWindow(): void {
  const win = createWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'OpenWorship — Operator',
    backgroundColor: '#1b1c1f',
  });
  void loadPage(win, 'operator');
  // Closing the operator window quits the app, including all outputs.
  win.on('closed', () => {
    app.quit();
  });
}

/** Saves the live slide and output placements, for restoreSession after a crash. */
function remember(): void {
  void saveSession({
    live,
    transition,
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

/** Moves the live slide forward (1) or back (-1) within its presentation. */
function step(delta: number): void {
  if (live) {
    goto(live.presentationId, live.slideIndex + delta);
  }
}

/** Clears the outputs, or replaces the slide on them with a countdown. */
function clearOrCountDown(command: Extract<Command, { type: 'clear' | 'startCountdown' }>): void {
  cleared = command.type === 'clear';
  countdownEndsAt = command.type === 'clear' ? null : Date.now() + command.seconds * 1000;
}

function setTransition(next: Transition): void {
  transition = next;
  remember();
}

/** Opens an output, or changes where an output is shown or what it shows. */
function handleOutputCommand(command: OutputCommand): void {
  if (command.type === 'openOutput') {
    openOutputWindow(broadcast);
  } else if (command.type === 'placeOutput') {
    placeOutput(command.outputId, command.displayId);
  } else {
    setOutputView(command.outputId, command.view);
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
    case 'setTransition': {
      setTransition(command.transition);
      break;
    }
    case 'openOutput':
    case 'placeOutput':
    case 'setOutputView': {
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
  ({ transition } = saved);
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
  ipcMain.on(IPC.command, (event, command: unknown) => {
    if (isTrustedSender(event, devServerUrl) && isCommand(command)) {
      handleCommand(command);
    }
  });
  ipcMain.handle(IPC.getState, (event) =>
    isTrustedSender(event, devServerUrl) ? snapshot() : null,
  );

  screen.on('display-added', handleDisplaysChanged);
  screen.on('display-removed', handleDisplaysChanged);
  screen.on('display-metrics-changed', handleDisplaysChanged);

  const saved = await loadSession();
  await restorePassages(saved.passages);
  await updateLibrary();
  createOperatorWindow();
  for (let i = 0; i < Math.max(DEFAULT_OUTPUT_COUNT, saved.outputs.length); i += 1) {
    openOutputWindow(broadcast);
  }
  restoreSession(saved);
}

app.enableSandbox();
void start();

app.on('window-all-closed', () => {
  app.quit();
});
