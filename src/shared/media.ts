/** URL scheme that serves files from the backgrounds folder (see main/media.ts). */
export const BACKGROUND_SCHEME = 'ow-media';

const IMAGE = /\.(?:jpe?g|png|webp|gif|avif)$/iu;
const VIDEO = /\.(?:mp4|webm|mov|m4v)$/iu;

export function isBackgroundFile(name: string): boolean {
  return IMAGE.test(name) || VIDEO.test(name);
}

export function isVideo(name: string): boolean {
  return VIDEO.test(name);
}

/** URL a page uses to load a background file. */
export function backgroundUrl(name: string): string {
  return `${BACKGROUND_SCHEME}://bg/${encodeURIComponent(name)}`;
}
