import type { OpenWorshipAPI } from '../shared/types';

declare global {
  /** Exposed by src/main/preload.ts. */
  var openworship: OpenWorshipAPI;
}
