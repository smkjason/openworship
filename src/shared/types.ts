// Types shared between the main process, preload script and renderers.

export type SlideKind = 'lyrics' | 'verse';

export interface Slide {
  kind: SlideKind;
  /** Main body text. Line breaks are preserved on the output. */
  text: string;
  /** Optional caption, e.g. song title or Bible reference. */
  caption?: string;
}

export interface PresentationState {
  slides: Slide[];
  /** Index of the live slide. */
  index: number;
  /** When true, outputs show a black screen. */
  blank: boolean;
  /** Number of output windows currently open. */
  outputCount: number;
}

export type Command =
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'goto'; index: number }
  | { type: 'toggleBlank' }
  | { type: 'openOutput' };

/** API exposed to renderers on `window.openworship` by the preload script. */
export interface OpenWorshipAPI {
  send(command: Command): void;
  getState(): Promise<PresentationState>;
  onState(listener: (state: PresentationState) => void): void;
}

export const IPC = {
  command: 'ow:command',
  getState: 'ow:get-state',
  state: 'ow:state',
} as const;
