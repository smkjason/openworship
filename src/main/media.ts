import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { app, net, protocol, shell } from 'electron';
import { BACKGROUND_SCHEME, isBackgroundFile } from '../shared/media';

/*
 * Background images and videos: files the operator drops into
 * Documents/OpenWorship/Backgrounds. Pages load them through the
 * `ow-media:` scheme, which serves only those files, so pages never get
 * file:// access to the rest of the disk.
 */

export function backgroundsFolder(): string {
  return path.join(app.getPath('documents'), 'OpenWorship', 'Backgrounds');
}

/** Must run before the app is ready (Electron requirement for custom schemes). */
export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: BACKGROUND_SCHEME, privileges: { secure: true, stream: true, standard: true } },
  ]);
}

/** Serves `ow-media://bg/<file name>` from the backgrounds folder, and nothing else. */
export function serveMedia(): void {
  protocol.handle(BACKGROUND_SCHEME, async (request) => {
    const { host, pathname } = new URL(request.url);
    const name = decodeURIComponent(pathname.slice(1));
    if (host !== 'bg' || path.basename(name) !== name || !isBackgroundFile(name)) {
      return new Response(null, { status: 404 });
    }
    const file = pathToFileURL(path.join(backgroundsFolder(), name)).toString();
    // Pass Range headers through so videos can seek and loop.
    const response = await net.fetch(file, {
      headers: request.headers,
      bypassCustomProtocolHandlers: true,
    });
    return response;
  });
}

/** Background file names, sorted; the folder is created if it is missing. */
export async function listBackgrounds(): Promise<string[]> {
  const folder = backgroundsFolder();
  try {
    await mkdir(folder, { recursive: true });
    const names = await readdir(folder);
    return names.filter((name) => isBackgroundFile(name)).toSorted((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

export async function openBackgroundsFolder(): Promise<void> {
  await mkdir(backgroundsFolder(), { recursive: true });
  await shell.openPath(backgroundsFolder());
}
