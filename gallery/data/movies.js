import oldboy from './oldboy.js';
import breakingBad from './breaking-bad.js';
import films from './films.js';
import uploads from './uploads.js';


export const movies = [
  ...breakingBad,
  {
    id: 'br2049_001',
    title: 'Neon Street',
    show: 'Blade Runner 2049',
    year: 2017,
    director: 'Denis Villeneuve',
    mood: ['melancholic'],
    visualTags: ['neon', 'rain', 'orange'],
    image:
      './images/br2049-neon-city.png',
  },
  {
    id: 'matrix001',
    title: 'Green Hallway',
    show: 'The Matrix',
    year: 1999,
    director: 'The Wachowskis',
    mood: ['mysterious'],
    visualTags: ['green', 'hallway', 'symmetry'],
    image:
      './images/matrix-hallway.png',
  },
  ...oldboy,
  ...films,
  ...uploads,
];

export const _movies = [
  {
    id: 'bb001',
    title: 'Walter Gustavo',
    show: 'Breaking Bad',
    year: 2008,
    director: 'Vince Gilligan',
    mood: ['tense', 'isolated'],
    visualTags: ['sunset', 'orange', 'desert'],
    image:
      './images/walter-gustavo.png',
  },
  {
    id: 'br2049_001',
    title: 'Neon Street',
    show: 'Blade Runner 2049',
    year: 2017,
    director: 'Denis Villeneuve',
    mood: ['melancholic'],
    visualTags: ['neon', 'rain', 'orange'],
    image:
      './images/br2049-neon-city.png',
  },
  {
    id: 'matrix001',
    title: 'Green Hallway',
    show: 'The Matrix',
    year: 1999,
    director: 'The Wachowskis',
    mood: ['mysterious'],
    visualTags: ['green', 'hallway', 'symmetry'],
    image:
      './images/matrix-hallway.png',
  },
  {
    id: 'oldboy001',
    title: 'Hammer Fight',
    show: 'Oldboy',
    year: 2003,
    director: 'Park Chan-wook',
    mood: ['intense', 'claustrophobic'],
    visualTags: ['hallway', 'single-take', 'muted-colors'],
    image:
      './images/oldboy-hammer-fight.png',
  }
];