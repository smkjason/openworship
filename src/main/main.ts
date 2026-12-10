import { app, BrowserWindow, ipcMain, screen } from 'electron';
import path from 'node:path';
import { IPC, type Command, type PresentationState } from '../shared/types';
import { sampleSlides } from './sampleSlides';

/** Output windows opened at startup (e.g. projector + stream). */
const DEFAULT_OUTPUT_COUNT = 2;

const rendererDir = path.join(__dirname, '..', 'renderer');
const preload = path.join(__dirname, 'preload.js');

let operatorWindow: BrowserWindow | null = null;
const outputWindows = new Set<BrowserWindow>();

const state: Omit<PresentationState, 'outputCount'> = {
  slides: sampleSlides,
  index: 0,
  blank: false,
};

function snapshot(): PresentationState {
  return { ...state, outputCount: outputWindows.size };
}

function broadcast(): void {
  const current = snapshot();
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send(IPC.state, current);
  }
}

function webPreferences(): Electron.WebPreferences {
  return { preload, contextIsolation: true, sandbox: true, nodeIntegration: false };
}

function createOperatorWindow(): void {
  operatorWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    title: 'OpenWorship — Operator',
    backgroundColor: '#14161a',
    webPreferences: webPreferences(),
  });
  operatorWindow.loadFile(path.join(rendererDir, 'operator', 'index.html'));
  // Closing the operator window quits the app, including all outputs.
  operatorWindow.on('closed', () => {
    operatorWindow = null;
    app.quit();
  });
}

function createOutputWindow(): void {
  const n = outputWindows.size + 1;
  // Put each output on its own external display when available; otherwise
  // open a regular window on the primary display.
  const primary = screen.getPrimaryDisplay();
  const external = screen.getAllDisplays().filter((d) => d.id !== primary.id);
  const display = external[n - 1];

  const win = new BrowserWindow({
    title: `OpenWorship — Output ${n}`,
    backgroundColor: '#000000',
    ...(display
      ? { ...display.bounds, fullscreen: true, frame: false }
      : { width: 960, height: 540, x: primary.workArea.x + 40 * n, y: primary.workArea.y + 40 * n }),
    webPreferences: webPreferences(),
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(rendererDir, 'output', 'index.html'), { query: { n: String(n) } });
  outputWindows.add(win);
  win.on('closed', () => {
    outputWindows.delete(win);
    broadcast();
  });
  broadcast();
}

function handleCommand(command: Command): void {
  const last = state.slides.length - 1;
  switch (command.type) {
    case 'next':
      state.index = Math.min(state.index + 1, last);
      break;
    case 'prev':
      state.index = Math.max(state.index - 1, 0);
      break;
    case 'goto':
      if (Number.isInteger(command.index) && command.index >= 0 && command.index <= last) {
        state.index = command.index;
      }
      break;
    case 'toggleBlank':
      state.blank = !state.blank;
      break;
    case 'openOutput':
      createOutputWindow();
      return;
  }
  broadcast();
}

app.whenReady().then(() => {
  ipcMain.on(IPC.command, (_event, command: Command) => handleCommand(command));
  ipcMain.handle(IPC.getState, () => snapshot());

  createOperatorWindow();
  for (let i = 0; i < DEFAULT_OUTPUT_COUNT; i++) createOutputWindow();
});

app.on('window-all-closed', () => app.quit());
