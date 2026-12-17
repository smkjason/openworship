# Bundled data

## kjv.json.gz

The King James Version (1769 text), which is in the public domain. It's used for the offline Bible lookup in `src/main/bible.ts`.

The file is gzipped JSON in this shape: `{ name, abbreviation, books: [{ name, chapters: string[][] }] }`. The books are in canonical order, chapters are lists of verse texts, and both are numbered from 1 by position.

I converted it from `formats/json/KJV.json` in [scrollmapper/bible_databases](https://github.com/scrollmapper/bible_databases) (MIT licensed). The conversion changed three things:

- Book names are in common English form, for example "1 Samuel" instead of "I Samuel" and "Revelation" instead of "Revelation of John".
- Square brackets around italic supplied words were removed.
- Whitespace was collapsed.
