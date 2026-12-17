import { app, screen } from 'electron';
import type { BrowserWindow } from 'electron';
import type { DisplayInfo, OutputInfo, OutputView } from '../shared/types';
import { loadPage } from './pages';
import { createWindow } from './security';

/** Screens connected to the computer, for the operator's output menus. */
export function displays(): DisplayInfo[] {
  const primaryId = screen.getPrimaryDisplay().id;
  return screen.getAllDisplays().map((display, index) => ({
    id: display.id,
    label: display.label || `Display ${index + 1}`,
    width: display.size.width,
    height: display.size.height,
    primary: display.id === primaryId,
  }));
}

/** Where an output sits on the primary display when it is a regular window. */
export function windowedBounds(n: number): Electron.Rectangle {
  const { workArea } = screen.getPrimaryDisplay();
  return { width: 960, height: 540, x: workArea.x + 40 * n, y: workArea.y + 40 * n };
}

interface Output {
  win: BrowserWindow;
  /** Display the output fills, or null when it is a regular window. */
  displayId: number | null;
  view: OutputView;
}

/** Open output windows by output number. */
const outputs = new Map<number, Output>();

export function outputInfos(): OutputInfo[] {
  return [...outputs].map(([id, { displayId, view }]) => ({ id, displayId, view }));
}

/** Moves an output to fill a display, or back to a regular window (null). */
export function placeOutput(outputId: number, displayId: number | null): void {
  const output = outputs.get(outputId);
  const display = screen.getAllDisplays().find((d) => d.id === displayId);
  if (!output || (displayId !== null && !display) || output.displayId === displayId) {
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

/** Switches an output between the audience view and the stage monitor view. */
export function setOutputView(outputId: number, view: OutputView): void {
  const output = outputs.get(outputId);
  if (output) {
    output.view = view;
  }
}

/** Outputs on a display that was unplugged fall back to regular windows. */
export function fallBackFromMissingDisplays(): void {
  const displayIds = new Set(screen.getAllDisplays().map((d) => d.id));
  for (const [id, { displayId }] of outputs) {
    if (displayId !== null && !displayIds.has(displayId)) {
      placeOutput(id, null);
    }
  }
}

export function openOperatorWindow(): void {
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

/** Opens the next output window; `onClosed` runs when it is closed. */
export function openOutputWindow(onClosed: () => void): void {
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
  outputs.set(n, { win, displayId: display?.id ?? null, view: 'audience' });
  win.on('closed', () => {
    outputs.delete(n);
    onClosed();
  });
}
