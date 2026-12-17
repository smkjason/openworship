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

/** A screen connected to the computer. */
export interface DisplayInfo {
  id: number;
  label: string;
  width: number;
  height: number;
  primary: boolean;
}

export interface OutputInfo {
  /** Number shown in the output's title and corner label. */
  id: number;
  /** Display the output fills, or null when it is a regular window. */
  displayId: number | null;
}

/** How the outputs change from one slide to the next. */
export type Transition = 'cut' | 'fade';

export interface PresentationState {
  library: Presentation[];
  live: LivePosition | null;
  /** Content on the outputs, or null when cleared. */
  program: ProgramContent | null;
  transition: Transition;
  /** Output windows currently open. */
  outputs: OutputInfo[];
  displays: DisplayInfo[];
}

/** Commands that read or write the songs folder. */
export type SongCommand =
  | { type: 'reloadSongs' }
  | { type: 'openSongsFolder' }
  /** Creates a song (previousId null) or replaces an existing one. */
  | { type: 'saveSong'; previousId: string | null; title: string; text: string }
  /** Moves a song file to the system trash, after the operator confirms. */
  | { type: 'deleteSong'; id: string };

/** Commands that change the library: songs, or looking up a Bible passage. */
export type LibraryCommand = SongCommand | { type: 'lookupScripture'; query: string };

export type Command =
  | LibraryCommand
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'goto'; presentationId: string; slideIndex: number }
  | { type: 'clear' }
  | { type: 'setTransition'; transition: Transition }
  | { type: 'openOutput' }
  | { type: 'placeOutput'; outputId: number; displayId: number | null };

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
