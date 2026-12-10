import type { OpenWorshipAPI } from '../shared/types';

declare global {
  interface Window {
    openworship: OpenWorshipAPI;
  }
}
