import path from 'node:path';
import { app, BrowserWindow, ipcMain, screen } from 'electron';
import type { IpcMainEvent, IpcMainInvokeEvent } from 'electron';
import { IPC } from '../shared/types';
import type {
  Command,
  DisplayInfo,
  LivePosition,
  PresentationState,
  ProgramContent,
} from '../shared/types';
import { sampleLibrary } from './sample-library';
import { hardenSecurity } from './security';

/** Output windows opened at startup (e.g. projector + stream). */
const DEFAULT_OUTPUT_COUNT = 2;

/** Set by scripts/dev.mjs; when present, pages load from the Vite dev server. */
const devServerUrl = process.env['VITE_DEV_SERVER_URL'] ?? '';
const rendererDir = path.join(__dirname, '..', 'renderer');
const preload = path.join(__dirname, 'preload.js');

interface Output {
  win: BrowserWindow;
  /** Display the output fills, or null when it is a regular window. */
  displayId: number | null;
}

/** Open output windows by output number. */
const outputs = new Map<number, Output>();

const library = sampleLibrary;
let live: LivePosition | null = null;
let cleared = false;

function program(): ProgramContent | null {
  if (!live || cleared) {
    return null;
  }
  const { presentationId, slideIndex } = live;
  const presentation = library.find((p) => p.id === presentationId);
  const slide = presentation?.slides[slideIndex];
  if (!presentation || !slide) {
    return null;
  }
  return presentation.kind === 'scripture'
    ? { kind: presentation.kind, text: slide.text, caption: slide.label }
    : { kind: presentation.kind, text: slide.text };
}

function displays(): DisplayInfo[] {
  const primaryId = screen.getPrimaryDisplay().id;
  return screen.getAllDisplays().map((display, index) => ({
    id: display.id,
    label: display.label || `Display ${index + 1}`,
    width: display.size.width,
    height: display.size.height,
    primary: display.id === primaryId,
  }));
}

function snapshot(): PresentationState {
  return {
    library,
    live,
    program: program(),
    outputs: [...outputs].map(([id, { displayId }]) => ({ id, displayId })),
    displays: displays(),
  };
}

function broadcast(): void {
  const current = snapshot();
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send(IPC.state, current);
  }
}

function createWindow(options: Electron.BrowserWindowConstructorOptions): BrowserWindow {
  return new BrowserWindow({
    ...options,
    webPreferences: {
      preload,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      webviewTag: false,
    },
  });
}

/** Loads a renderer page from the dev server or from the built files. */
async function loadPage(
  win: BrowserWindow,
  page: 'operator' | 'output',
  query: Record<string, string> = {},
): Promise<void> {
  if (devServerUrl) {
    const url = new URL(`${page}/index.html`, devServerUrl);
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value);
    }
    await win.loadURL(url.toString());
  } else {
    await win.loadFile(path.join(rendererDir, page, 'index.html'), { query });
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

/** Where an output sits on the primary display when it is a regular window. */
function windowedBounds(n: number): Electron.Rectangle {
  const { workArea } = screen.getPrimaryDisplay();
  return { width: 960, height: 540, x: workArea.x + 40 * n, y: workArea.y + 40 * n };
}

/** Moves an output to fill a display, or back to a regular window (null). */
function placeOutput(outputId: number, displayId: number | null): void {
  const output = outputs.get(outputId);
  const display = screen.getAllDisplays().find((d) => d.id === displayId);
  if (!output || (displayId !== null && !display)) {
    return;
  }
  output.displayId = displayId;
  const { win } = output;
  const move = (): void => {
    if (display) {
      win.setBounds(display.bounds);
      win.setFullScreen(true);
    } else {
      win.setBounds(windowedBounds(outputId));
    }
  };
  // A fullscreen window cannot be moved until it has left fullscreen.
  if (win.isFullScreen()) {
    win.once('leave-full-screen', move);
    win.setFullScreen(false);
  } else {
    move();
  }
}

/** Outputs on a display that was unplugged fall back to regular windows. */
function handleDisplaysChanged(): void {
  const displayIds = new Set(screen.getAllDisplays().map((d) => d.id));
  for (const [id, { displayId }] of outputs) {
    if (displayId !== null && !displayIds.has(displayId)) {
      placeOutput(id, null);
    }
  }
  broadcast();
}

function createOutputWindow(): void {
  let n = 1;
  while (outputs.has(n)) {
    n += 1;
  }
  // Put each output on its own external display when available; otherwise
  // Open a regular window on the primary display.
  const primary = screen.getPrimaryDisplay();
  const external = screen.getAllDisplays().filter((d) => d.id !== primary.id);
  const display = external[n - 1];

  const win = createWindow({
    title: `OpenWorship — Output ${n}`,
    backgroundColor: '#000000',
    ...(display ? { ...display.bounds, fullscreen: true } : windowedBounds(n)),
  });
  win.setMenuBarVisibility(false);
  void loadPage(win, 'output', { n: String(n) });
  outputs.set(n, { win, displayId: display?.id ?? null });
  win.on('closed', () => {
    outputs.delete(n);
    broadcast();
  });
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
}

function handleCommand(command: Command): void {
  switch (command.type) {
    case 'next': {
      if (live) {
        goto(live.presentationId, live.slideIndex + 1);
      }
      break;
    }
    case 'prev': {
      if (live) {
        goto(live.presentationId, live.slideIndex - 1);
      }
      break;
    }
    case 'goto': {
      goto(command.presentationId, command.slideIndex);
      break;
    }
    case 'clear': {
      cleared = true;
      break;
    }
    case 'openOutput': {
      createOutputWindow();
      return;
    }
    case 'placeOutput': {
      placeOutput(command.outputId, command.displayId);
      break;
    }
    default: {
      const unknownCommand: never = command;
      throw new Error(`Unknown command: ${JSON.stringify(unknownCommand)}`);
    }
  }
  broadcast();
}

/** IPC payloads come from a renderer, so validate their shape. */
function isCommand(value: unknown): value is Command {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { type } = value as { type?: unknown };
  if (type === 'goto') {
    const { presentationId, slideIndex } = value as {
      presentationId?: unknown;
      slideIndex?: unknown;
    };
    return typeof presentationId === 'string' && typeof slideIndex === 'number';
  }
  if (type === 'placeOutput') {
    const { outputId, displayId } = value as { outputId?: unknown; displayId?: unknown };
    return typeof outputId === 'number' && (displayId === null || typeof displayId === 'number');
  }
  return type === 'next' || type === 'prev' || type === 'clear' || type === 'openOutput';
}

/** Only accept IPC from our own pages (built files or the dev server). */
function isTrustedSender(event: IpcMainEvent | IpcMainInvokeEvent): boolean {
  const url = event.senderFrame?.url ?? '';
  return devServerUrl ? url.startsWith(devServerUrl) : url.startsWith('file://');
}

async function start(): Promise<void> {
  await app.whenReady();
  hardenSecurity();
  ipcMain.on(IPC.command, (event, command: unknown) => {
    if (isTrustedSender(event) && isCommand(command)) {
      handleCommand(command);
    }
  });
  ipcMain.handle(IPC.getState, (event) => (isTrustedSender(event) ? snapshot() : null));

  screen.on('display-added', handleDisplaysChanged);
  screen.on('display-removed', handleDisplaysChanged);
  screen.on('display-metrics-changed', handleDisplaysChanged);

  createOperatorWindow();
  for (let i = 0; i < DEFAULT_OUTPUT_COUNT; i += 1) {
    createOutputWindow();
  }
}

app.enableSandbox();
void start();

app.on('window-all-closed', () => {
  app.quit();
});
