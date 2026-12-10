import { app, session } from 'electron';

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
