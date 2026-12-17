import type { Presentation } from '../shared/types';

// Public-domain hymns that seed the songs folder on first run.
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
];
