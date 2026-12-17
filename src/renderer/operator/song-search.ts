import type { Presentation } from '../../shared/types';
import { byId } from '../shared/dom';

const input = byId('song-search', HTMLInputElement);

/** Lowercase, drop accents and punctuation, so "Its" finds "It's" and "Senor" finds "Señor". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll(/[’']/gu, '')
    .replaceAll(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** True when every word typed in the song search appears in the song's title or lyrics. */
export function matchesSongSearch(song: Presentation): boolean {
  const query = fold(input.value);
  if (query === '') {
    return true;
  }
  const words = fold([song.title, ...song.slides.map((slide) => slide.text)].join(' '));
  return query.split(' ').every((word) => words.includes(word));
}

/** Calls `onChange` as the operator types; Esc clears the search. */
export function initSongSearch(onChange: () => void): void {
  input.addEventListener('input', onChange);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && input.value !== '') {
      input.value = '';
      onChange();
    }
  });
}
