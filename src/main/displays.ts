import { screen } from 'electron';
import type { DisplayInfo } from '../shared/types';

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
