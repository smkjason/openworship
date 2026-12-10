import { contextBridge, ipcRenderer } from 'electron';
import type { Command, OpenWorshipAPI, PresentationState } from '../shared/types';

// Keep in sync with IPC in src/shared/types.ts. Sandboxed preloads can only
// require 'electron', so constants are duplicated here instead of imported.
const IPC = {
  command: 'ow:command',
  getState: 'ow:get-state',
  state: 'ow:state',
} as const;

const api: OpenWorshipAPI = {
  send: (command: Command) => ipcRenderer.send(IPC.command, command),
  getState: () => ipcRenderer.invoke(IPC.getState),
  onState: (listener) => {
    ipcRenderer.on(IPC.state, (_event, state: PresentationState) => listener(state));
  },
};

contextBridge.exposeInMainWorld('openworship', api);
