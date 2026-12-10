import type { Presentation } from '../shared/types';

// Public-domain placeholder content until a song/Bible library exists.
export const sampleLibrary: Presentation[] = [
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    kind: 'song',
    slides: [
      {
        label: 'Verse 1',
        text: 'Amazing grace! How sweet the sound\nThat saved a wretch like me!\nI once was lost, but now am found;\nWas blind, but now I see.',
      },
      {
        label: 'Verse 2',
        text: "'Twas grace that taught my heart to fear,\nAnd grace my fears relieved;\nHow precious did that grace appear\nThe hour I first believed.",
      },
      {
        label: 'Verse 3',
        text: "Through many dangers, toils and snares,\nI have already come;\n'Tis grace hath brought me safe thus far,\nAnd grace will lead me home.",
      },
    ],
  },
  {
    id: 'holy-holy-holy',
    title: 'Holy, Holy, Holy',
    kind: 'song',
    slides: [
      {
        label: 'Verse 1',
        text: 'Holy, holy, holy! Lord God Almighty!\nEarly in the morning our song shall rise to Thee;',
      },
      {
        label: 'Chorus',
        text: 'Holy, holy, holy, merciful and mighty!\nGod in three Persons, blessed Trinity!',
      },
    ],
  },
  {
    id: 'doxology',
    title: 'Doxology',
    kind: 'song',
    slides: [
      {
        label: 'Verse',
        text: 'Praise God, from whom all blessings flow;\nPraise Him, all creatures here below;\nPraise Him above, ye heavenly host;\nPraise Father, Son, and Holy Ghost.',
      },
    ],
  },
  {
    id: 'john-3-16-17',
    title: 'John 3:16–17 (KJV)',
    kind: 'scripture',
    slides: [
      {
        label: 'John 3:16',
        text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
      },
      {
        label: 'John 3:17',
        text: 'For God sent not his Son into the world to condemn the world; but that the world through him might be saved.',
      },
    ],
  },
  {
    id: 'psalm-23-1-3',
    title: 'Psalm 23:1–3 (KJV)',
    kind: 'scripture',
    slides: [
      { label: 'Psalm 23:1', text: 'The LORD is my shepherd; I shall not want.' },
      {
        label: 'Psalm 23:2',
        text: 'He maketh me to lie down in green pastures: he leadeth me beside the still waters.',
      },
      {
        label: 'Psalm 23:3',
        text: "He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake.",
      },
    ],
  },
];
