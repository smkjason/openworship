import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from '../shared/types';
import type { Command, OpenWorshipAPI, PresentationState } from '../shared/types';

function isPresentationState(value: unknown): value is PresentationState {
  return (
    typeof value === 'object' &&
    value !== null &&
    'library' in value &&
    Array.isArray(value.library)
  );
}

const api: OpenWorshipAPI = {
  send: (command: Command) => {
    ipcRenderer.send(IPC.command, command);
  },
  getState: async () => {
    const state: unknown = await ipcRenderer.invoke(IPC.getState);
    if (!isPresentationState(state)) {
      throw new TypeError('Invalid state from main process');
    }
    return state;
  },
  onState: (listener) => {
    ipcRenderer.on(IPC.state, (_event, state: unknown) => {
      if (isPresentationState(state)) {
        listener(state);
      }
    });
  },
};

contextBridge.exposeInMainWorld('openworship', api);
