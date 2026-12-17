import path from 'node:path';
import type { BrowserWindow } from 'electron';

/** Set by scripts/dev.mjs; when present, pages load from the Vite dev server. */
export const devServerUrl = process.env['VITE_DEV_SERVER_URL'] ?? '';
const rendererDir = path.join(__dirname, '..', 'renderer');

/** Loads a renderer page from the dev server or from the built files. */
export async function loadPage(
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
