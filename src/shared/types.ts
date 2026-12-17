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
  /** "countdown" shows a timer counting down to endsAt instead of text. */
  kind: PresentationKind | 'countdown';
  text: string;
  /** Shown under scripture text (the reference); omitted for songs. */
  caption?: string;
  /** For a countdown: when it reaches 0:00, in ms since the epoch. */
  endsAt?: number;
}

/** A screen connected to the computer. */
export interface DisplayInfo {
  id: number;
  label: string;
  width: number;
  height: number;
  primary: boolean;
}

/** What an output shows: the slides for the audience, or a stage monitor for the band. */
export type OutputView = 'audience' | 'stage';

export interface OutputInfo {
  /** Number shown in the output's title and corner label. */
  id: number;
  /** Display the output fills, or null when it is a regular window. */
  displayId: number | null;
  view: OutputView;
}

/** How the outputs change from one slide to the next. */
export type Transition = 'cut' | 'fade';

export interface PresentationState {
  library: Presentation[];
  live: LivePosition | null;
  /** Presentation ids in service order; Next runs on from one into the next. */
  setlist: string[];
  /** Content on the outputs, or null when cleared. */
  program: ProgramContent | null;
  /** Slide after the live one (shown on stage monitors), or null at the end. */
  next: ProgramContent | null;
  transition: Transition;
  /** Background file shown behind slides on audience outputs, or null for black. */
  background: string | null;
  /** Files in the backgrounds folder. */
  backgrounds: string[];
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

/** Commands that open outputs or change where and what they show. */
export type OutputCommand =
  | { type: 'openOutput' }
  | { type: 'placeOutput'; outputId: number; displayId: number | null }
  | { type: 'setOutputView'; outputId: number; view: OutputView }
  | { type: 'setBackground'; name: string | null }
  | { type: 'openBackgroundsFolder' };

/** A change to the setlist: add a presentation at the end, remove or move an entry, save or open. */
export type SetlistEdit =
  | { action: 'add'; id: string }
  | { action: 'remove'; index: number }
  | { action: 'move'; from: number; to: number }
  /** Save the setlist to a file, or replace it with one opened from a file. */
  | { action: 'save' }
  | { action: 'open' };

export type Command =
  | LibraryCommand
  | OutputCommand
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'goto'; presentationId: string; slideIndex: number }
  | { type: 'clear' }
  /** Shows a countdown on the outputs instead of a slide; goto or clear ends it. */
  | { type: 'startCountdown'; seconds: number }
  | { type: 'setTransition'; transition: Transition }
  | { type: 'editSetlist'; edit: SetlistEdit };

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
