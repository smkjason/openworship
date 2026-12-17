import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import type { Presentation } from '../shared/types';

/*
 * Offline Bible lookup. The text ships with the app as data/kjv.json.gz
 * (public-domain KJV, see data/README.md): books in canonical order, each a
 * list of chapters, each a list of verse texts.
 */

interface BibleBook {
  name: string;
  chapters: string[][];
}

interface Bible {
  abbreviation: string;
  books: BibleBook[];
}

/** A passage within one book, chapter:verse to chapter:verse inclusive. */
interface Passage {
  book: BibleBook;
  from: { chapter: number; verse: number };
  to: { chapter: number; verse: number };
}

const bibleFile = path.join(__dirname, '..', 'data', 'kjv.json.gz');
let bible: Promise<Bible> | null = null;

function isBible(value: unknown): value is Bible {
  return (
    typeof value === 'object' &&
    value !== null &&
    'abbreviation' in value &&
    typeof value.abbreviation === 'string' &&
    'books' in value &&
    Array.isArray(value.books)
  );
}

async function readBible(): Promise<Bible> {
  const json = await promisify(gunzip)(await readFile(bibleFile));
  const data: unknown = JSON.parse(json.toString('utf8'));
  if (!isBible(data)) {
    throw new TypeError(`${bibleFile} is not a Bible text file`);
  }
  return data;
}

/** Loads the Bible once; later calls share the same copy. */
async function loadBible(): Promise<Bible> {
  bible ??= readBible();
  const loaded = await bible;
  return loaded;
}

/** Common short names that are not a prefix of the book's full name. */
const ALIASES: Readonly<Record<string, string>> = {
  jn: 'john',
  jhn: 'john',
  mt: 'matthew',
  mk: 'mark',
  mrk: 'mark',
  lk: 'luke',
  ps: 'psalms',
  psalm: 'psalms',
  pss: 'psalms',
  sos: 'songofsolomon',
  songofsongs: 'songofsolomon',
  canticles: 'songofsolomon',
  phm: 'philemon',
  jas: 'james',
  revelations: 'revelation',
};

const normalize = (name: string): string => name.toLowerCase().replaceAll(/[^a-z0-9]/gu, '');

function findBook(books: BibleBook[], query: string): BibleBook | undefined {
  const key = normalize(query);
  const wanted = ALIASES[key] ?? key;
  return (
    books.find((book) => normalize(book.name) === wanted) ??
    books.find((book) => normalize(book.name).startsWith(wanted))
  );
}

/**
 * Accepts "John 3:16", "john 3:16-18", "Ps 23", "1 Cor 13:4–7" and
 * "Gen 1:26-2:3". Returns null when the reference is not in the Bible.
 */
const REFERENCE =
  /^(?<book>\d?\s*[a-z][a-z .]*?)\s*(?<c1>\d+)(?::(?<v1>\d+))?(?:\s*[-–—]\s*(?:(?<c2>\d+):)?(?<v2>\d+))?$/iu;

/** Numbers in a reference, undefined where the reference leaves them out. */
interface RawRange {
  c1: number;
  v1?: number;
  c2?: number;
  v2?: number;
}

/**
 * Fills in a reference's missing numbers: "Ps 23" is the whole chapter,
 * "Ps 23-24" two whole chapters, and in one-chapter books such as Jude
 * "Jude 3-5" means verses 3 to 5.
 */
function resolveRange(book: BibleBook, raw: RawRange): Passage {
  const lastVerse = (chapter: number): number => book.chapters[chapter - 1]?.length ?? 0;
  const { c1, v1, c2, v2 } = raw;
  if (v1 !== undefined) {
    const to = { chapter: c2 ?? c1, verse: v2 ?? v1 };
    return { book, from: { chapter: c1, verse: v1 }, to };
  }
  if (book.chapters.length === 1 && (c1 > 1 || v2 !== undefined)) {
    return { book, from: { chapter: 1, verse: c1 }, to: { chapter: 1, verse: v2 ?? c1 } };
  }
  const lastChapter = v2 ?? c1;
  return {
    book,
    from: { chapter: c1, verse: 1 },
    to: { chapter: lastChapter, verse: lastVerse(lastChapter) },
  };
}

function isValid({ book, from, to }: Passage): boolean {
  const lastVerse = (chapter: number): number => book.chapters[chapter - 1]?.length ?? 0;
  return (
    from.verse >= 1 &&
    from.verse <= lastVerse(from.chapter) &&
    to.verse >= 1 &&
    to.verse <= lastVerse(to.chapter) &&
    (to.chapter > from.chapter || (to.chapter === from.chapter && to.verse >= from.verse))
  );
}

function parseReference(books: BibleBook[], query: string): Passage | null {
  const groups = REFERENCE.exec(query.trim())?.groups;
  const book = groups?.['book'] === undefined ? undefined : findBook(books, groups['book']);
  if (!groups || !book) {
    return null;
  }
  const number = (name: string): number | undefined =>
    groups[name] === undefined ? undefined : Number(groups[name]);
  const raw: RawRange = { c1: Number(groups['c1']) };
  for (const key of ['v1', 'c2', 'v2'] as const) {
    const value = number(key);
    if (value !== undefined) {
      raw[key] = value;
    }
  }
  const passage = resolveRange(book, raw);
  return isValid(passage) ? passage : null;
}

/** Name used in references: "Psalm 23", not "Psalms 23". */
const referenceName = (book: BibleBook): string => (book.name === 'Psalms' ? 'Psalm' : book.name);

/** "John 3:16–18", "Psalm 23:1–6" or "Genesis 1:26–2:3". */
function title({ book, from, to }: Passage): string {
  const start = `${referenceName(book)} ${from.chapter}:${from.verse}`;
  if (from.chapter !== to.chapter) {
    return `${start}–${to.chapter}:${to.verse}`;
  }
  return from.verse === to.verse ? start : `${start}–${to.verse}`;
}

/** One slide per verse, labelled with its reference. */
function slides({ book, from, to }: Passage): Presentation['slides'] {
  const result: Presentation['slides'] = [];
  const { chapters } = book;
  const { chapter: firstChapter } = from;
  for (let chapter = firstChapter; chapter <= to.chapter; chapter += 1) {
    const verses = chapters.at(chapter - 1) ?? [];
    const first = chapter === from.chapter ? from.verse : 1;
    const last = chapter === to.chapter ? to.verse : verses.length;
    for (let verse = first; verse <= last; verse += 1) {
      result.push({
        label: `${referenceName(book)} ${chapter}:${verse}`,
        text: verses[verse - 1] ?? '',
      });
    }
  }
  return result;
}

/** Looks up a passage by reference, or returns null if there is no such passage. */
export async function lookupPassage(query: string): Promise<Presentation | null> {
  const { abbreviation, books } = await loadBible();
  const passage = parseReference(books, query);
  if (!passage) {
    return null;
  }
  const reference = title(passage);
  return {
    id: `scripture:${reference}`,
    title: `${reference} (${abbreviation})`,
    kind: 'scripture',
    slides: slides(passage),
  };
}
