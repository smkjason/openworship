import { backgroundUrl, isVideo } from '../../shared/media';
import { byId } from '../shared/dom';

/*
 * Background image or looping video behind the slides on audience outputs.
 * Slides are see-through while a background shows (see output.css).
 */

const container = byId('background', HTMLDivElement);
let shown: string | null = null;

/** Shows the named background file, or none (null). */
export function renderBackground(name: string | null): void {
  if (name === shown) {
    return;
  }
  shown = name;
  document.body.classList.toggle('has-background', name !== null);
  if (name === null) {
    container.replaceChildren();
    return;
  }
  if (isVideo(name)) {
    const video = document.createElement('video');
    Object.assign(video, { muted: true, loop: true, autoplay: true, playsInline: true });
    video.src = backgroundUrl(name);
    container.replaceChildren(video);
  } else {
    const image = document.createElement('img');
    image.alt = '';
    image.src = backgroundUrl(name);
    container.replaceChildren(image);
  }
}
