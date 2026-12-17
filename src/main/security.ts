import path from 'node:path';
import { app, BrowserWindow, ipcMain, session } from 'electron';
import type { IpcMainEvent, IpcMainInvokeEvent } from 'electron';
import { IPC } from '../shared/types';
import type { Command } from '../shared/types';
import { isCommand } from './commands';
import { devServerUrl } from './pages';

const preload = path.join(__dirname, 'preload.js');

/** Electron security checklist: https://www.electronjs.org/docs/latest/tutorial/security */
export function hardenSecurity(): void {
  // Deny every permission request (camera, notifications, etc.).
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => {
    callback(false);
  });
  session.defaultSession.setPermissionCheckHandler(() => false);

  app.on('web-contents-created', (_event, contents) => {
    // No popups, no navigating away from our pages, no <webview>.
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-navigate', (event) => {
      event.preventDefault();
    });
    contents.on('will-attach-webview', (event) => {
      event.preventDefault();
    });
  });
}

/** Creates a window with the hardened web preferences every page must use. */
export function createWindow(options: Electron.BrowserWindowConstructorOptions): BrowserWindow {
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

/** Only accept IPC from our own pages (built files or the dev server). */
export function isTrustedSender(event: IpcMainEvent | IpcMainInvokeEvent): boolean {
  const url = event.senderFrame?.url ?? '';
  return devServerUrl ? url.startsWith(devServerUrl) : url.startsWith('file://');
}

/** Calls `handle` with each valid command sent by one of the app's own pages. */
export function onCommand(handle: (command: Command) => void): void {
  ipcMain.on(IPC.command, (event, command: unknown) => {
    if (isTrustedSender(event) && isCommand(command)) {
      handle(command);
    }
  });
}
