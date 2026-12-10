// Types shared between the main process, preload script and renderers.

export type PresentationKind = 'song' | 'scripture';

export interface Slide {
  /** Group label shown under the thumbnail, e.g. "Verse 1", "Chorus" or "John 3:16". */
  label: string;
  /** Body text. Line breaks are preserved on the output. */
  text: string;
}

export interface Presentation {
  id: string;
  title: string;
  kind: PresentationKind;
  slides: Slide[];
}

export interface LivePosition {
  presentationId: string;
  slideIndex: number;
}

/** What the outputs should render right now. */
export interface ProgramContent {
  kind: PresentationKind;
  text: string;
  /** Shown under scripture text (the reference); omitted for songs. */
  caption?: string;
}

export interface PresentationState {
  library: Presentation[];
  live: LivePosition | null;
  /** Content on the outputs, or null when cleared. */
  program: ProgramContent | null;
  /** Number of output windows currently open. */
  outputCount: number;
}

export type Command =
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'goto'; presentationId: string; slideIndex: number }
  | { type: 'clear' }
  | { type: 'openOutput' };

/** API exposed to renderers on `window.openworship` by the preload script. */
export interface OpenWorshipAPI {
  send: (command: Command) => void;
  getState: () => Promise<PresentationState>;
  onState: (listener: (state: PresentationState) => void) => void;
}

export const IPC = {
  command: 'ow:command',
  getState: 'ow:get-state',
  state: 'ow:state',
} as const;
