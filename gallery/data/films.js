// Films and series with one or two scenes each. Shows with many scenes get their own
// file (breaking-bad.js, oldboy.js).
// Scene ids are used in share links and orders: never change or reuse one.

const film = (meta, scenes) => scenes.map(scene => ({ ...meta, ...scene }));

export default [
  ...film({ show: 'American Psycho', year: 2000, director: 'Mary Harron', movieTags: ['thriller', 'satire', 'horror'] }, [
    {
      id: 'psycho001', title: 'Back Seat',
      mood: ['cold', 'unsettling'], visualTags: ['night', 'car', 'suits'], extraTags: ['two-characters'],
      image: './images/american-psycho.png',
    },
  ]),
  ...film({ show: 'Barbie', year: 2023, director: 'Greta Gerwig', movieTags: ['comedy', 'fantasy'] }, [
    {
      id: 'barbie001', title: 'Escorted',
      mood: ['playful', 'fashionable'], visualTags: ['pink', 'car', 'suits', 'symmetry'], extraTags: ['three-characters'],
      image: './images/barbie.png',
    },
  ]),
  ...film({ show: 'Crimson Peak', year: 2015, director: 'Guillermo del Toro', movieTags: ['horror', 'gothic', 'romance'] }, [
    {
      id: 'crimson001', title: 'Thomas Sharpe',
      mood: ['romantic', 'mysterious'], visualTags: ['close-up', 'green', 'period-costume'], extraTags: ['single-characters'],
      image: './images/crimson-peak.png',
    },
  ]),
  ...film({ show: 'Donnie Darko', year: 2001, director: 'Richard Kelly', movieTags: ['sci-fi', 'drama', 'cult-classic'] }, [
    {
      id: 'darko001', title: 'The Countdown',
      mood: ['mysterious', 'unsettling'], visualTags: ['handwriting', 'close-up', 'dark'], extraTags: ['no-faces'],
      image: './images/donnie-darko2.png',
    },
  ]),
  ...film({ show: 'Dune: Part Two', year: 2024, director: 'Denis Villeneuve', movieTags: ['sci-fi', 'epic'] }, [
    {
      id: 'dune001', title: 'Reverend Mother',
      mood: ['mysterious', 'ominous'], visualTags: ['veil', 'tattoos', 'dark', 'muted-colors'], extraTags: ['single-characters'],
      image: './images/dune123.png',
    },
    {
      id: 'dune002', title: 'Feyd-Rautha',
      mood: ['menacing', 'intense'], visualTags: ['close-up', 'pale', 'dark'], extraTags: ['single-characters'],
      image: './images/rautha.png',
    },
  ]),
  ...film({ show: 'Emma.', year: 2020, director: 'Autumn de Wilde', movieTags: ['romance', 'comedy', 'period'] }, [
    {
      id: 'emma001', title: 'By Candlelight',
      mood: ['romantic', 'calm'], visualTags: ['candles', 'warm', 'period-costume'], extraTags: ['single-characters'],
      image: './images/emma.png',
    },
  ]),
  ...film({ show: 'Euphoria', year: 2019, director: 'Sam Levinson', movieTags: ['drama', 'series'] }, [
    {
      id: 'euphoria001', title: 'Nate',
      mood: ['menacing', 'moody'], visualTags: ['golden', 'close-up', 'warm'], extraTags: ['single-characters'],
      image: './images/euphoria.png',
    },
  ]),
  ...film({ show: 'Fight Club', year: 1999, director: 'David Fincher', movieTags: ['drama', 'thriller', 'cult-classic'] }, [
    {
      id: 'fightclub001', title: 'Meeting Tyler',
      mood: ['playful', 'mysterious'], visualTags: ['airplane', 'interior', 'green'], extraTags: ['two-characters'],
      image: './images/fight-club.png',
    },
  ]),
  ...film({ show: "Howl's Moving Castle", year: 2004, director: 'Hayao Miyazaki', movieTags: ['animation', 'fantasy', 'romance'] }, [
    {
      id: 'howl001', title: 'Howl',
      mood: ['melancholic', 'dreamy'], visualTags: ['anime', 'floral', 'warm'], extraTags: ['single-characters'],
      image: './images/howl.png',
    },
  ]),
  ...film({ show: 'Interstellar', year: 2014, director: 'Christopher Nolan', movieTags: ['sci-fi', 'drama', 'epic'] }, [
    {
      id: 'interstellar001', title: 'Cooper in the Tesseract',
      mood: ['intense', 'isolated'], visualTags: ['spacesuit', 'dark', 'symmetry'], extraTags: ['single-characters'],
      image: './images/interstellar.png',
    },
  ]),
  ...film({ show: 'Joji', year: null, director: '', movieTags: ['music-video'] }, [
    {
      id: 'joji001', title: 'Cracked Ground',
      mood: ['melancholic', 'isolated'], visualTags: ['cracked-earth', 'suits', 'muted-colors'], extraTags: ['single-characters'],
      image: './images/joji.png',
    },
  ]),
  ...film({ show: 'Joker', year: 2019, director: 'Todd Phillips', movieTags: ['drama', 'thriller', 'crime'] }, [
    {
      id: 'joker001', title: 'Clown in the Alley',
      mood: ['melancholic', 'isolated'], visualTags: ['street', 'yellow', 'muted-colors'], extraTags: ['single-characters'],
      image: './images/joker.png',
    },
  ]),
  ...film({ show: 'Kill Bill: Vol. 1', year: 2003, director: 'Quentin Tarantino', movieTags: ['action', 'crime', 'cult-classic'] }, [
    {
      id: 'killbill001', title: 'Gogo Yubari',
      mood: ['menacing', 'playful'], visualTags: ['school-uniform', 'chain', 'close-up'], extraTags: ['single-characters'],
      image: './images/kill-bill1.png',
    },
  ]),
  ...film({ show: 'La La Land', year: 2016, director: 'Damien Chazelle', movieTags: ['musical', 'romance', 'drama'] }, [
    {
      id: 'lalaland001', title: 'Dancing in the Lights',
      mood: ['romantic', 'dreamy'], visualTags: ['blue', 'night', 'painted-set'], extraTags: ['two-characters'],
      image: './images/lalaland.png',
    },
  ]),
  ...film({ show: 'Léon: The Professional', year: 1994, director: 'Luc Besson', movieTags: ['action', 'crime', 'drama'] }, [
    {
      id: 'leon001', title: 'Léon',
      mood: ['calm', 'melancholic'], visualTags: ['close-up', 'warm', 'interior'], extraTags: ['single-characters'],
      image: './images/leon.png',
    },
    {
      id: 'leon002', title: 'Mathilda on the Train',
      mood: ['melancholic', 'isolated'], visualTags: ['window', 'city', 'red'], extraTags: ['single-characters'],
      image: './images/leon2.png',
    },
  ]),
  ...film({ show: 'Lost in Translation', year: 2003, director: 'Sofia Coppola', movieTags: ['drama', 'romance'] }, [
    {
      id: 'lost001', title: 'Charlotte at Night',
      mood: ['melancholic', 'calm'], visualTags: ['night', 'smoke', 'close-up'], extraTags: ['two-characters'],
      image: './images/lost-in-translation.png',
    },
  ]),
  ...film({ show: 'Melancholia', year: 2011, director: 'Lars von Trier', movieTags: ['drama', 'sci-fi'] }, [
    {
      id: 'melancholia001', title: 'The Bride',
      mood: ['melancholic', 'isolated'], visualTags: ['veil', 'golden', 'dark'], extraTags: ['single-characters'],
      image: './images/melancholia.png',
    },
  ]),
  ...film({ show: 'No Country for Old Men', year: 2007, director: 'Joel & Ethan Coen', movieTags: ['thriller', 'crime', 'western'] }, [
    {
      id: 'nocountry001', title: 'Chigurh Waits',
      mood: ['menacing', 'tense'], visualTags: ['curtains', 'warm', 'interior'], extraTags: ['single-characters'],
      image: './images/javier.png',
    },
  ]),
  ...film({ show: 'Pearl', year: 2022, director: 'Ti West', movieTags: ['horror', 'drama'] }, [
    {
      id: 'pearl001', title: 'At the Door',
      mood: ['unsettling', 'tense'], visualTags: ['interior', 'period-costume', 'teal'], extraTags: ['two-characters'],
      image: './images/pearl.png',
    },
  ]),
  ...film({ show: 'Pride & Prejudice', year: 2005, director: 'Joe Wright', movieTags: ['romance', 'drama', 'period'] }, [
    {
      id: 'pride001', title: 'Elizabeth in the Field',
      mood: ['romantic', 'calm'], visualTags: ['golden-hour', 'green', 'close-up'], extraTags: ['single-characters'],
      image: './images/pride-n-prejudice.png',
    },
  ]),
  ...film({ show: 'Pulp Fiction', year: 1994, director: 'Quentin Tarantino', movieTags: ['crime', 'drama', 'cult-classic'] }, [
    {
      id: 'pulp001', title: 'Mia Wallace',
      mood: ['fashionable', 'playful'], visualTags: ['diner', 'neon', 'close-up'], extraTags: ['single-characters'],
      image: './images/mia-wallace.png',
    },
    {
      id: 'pulp002', title: 'Breakfast at the Diner',
      mood: ['playful', 'tense'], visualTags: ['diner', 'daylight', 'interior'], extraTags: ['two-characters'],
      image: './images/pulp-fiction23.png',
    },
  ]),
  ...film({ show: 'Split', year: 2016, director: 'M. Night Shyamalan', movieTags: ['thriller', 'horror'] }, [
    {
      id: 'split001', title: 'Kevin',
      mood: ['unsettling', 'intense'], visualTags: ['close-up', 'green', 'interior'], extraTags: ['single-characters'],
      image: './images/split.png',
    },
  ]),
  ...film({ show: 'Taxi Driver', year: 1976, director: 'Martin Scorsese', movieTags: ['drama', 'crime', 'cult-classic'] }, [
    {
      id: 'taxi001', title: 'Mohawk',
      mood: ['intense', 'isolated'], visualTags: ['street', 'daylight', 'sunglasses'], extraTags: ['single-characters'],
      image: './images/taxi-driver.png',
    },
    {
      id: 'taxi002', title: 'Finger Gun',
      mood: ['intense', 'unsettling'], visualTags: ['close-up', 'blood', 'dark'], extraTags: ['single-characters'],
      image: './images/taxi-driver1.png',
    },
  ]),
  ...film({ show: 'The Dark Knight', year: 2008, director: 'Christopher Nolan', movieTags: ['action', 'crime', 'thriller'] }, [
    {
      id: 'tdk001', title: 'Interrogation',
      mood: ['menacing', 'intense'], visualTags: ['close-up', 'makeup', 'dark'], extraTags: ['single-characters'],
      image: './images/the-dark-knight.png',
    },
  ]),
  ...film({ show: 'The Lighthouse', year: 2019, director: 'Robert Eggers', movieTags: ['horror', 'drama'] }, [
    {
      id: 'lighthouse001', title: 'Winslow',
      mood: ['claustrophobic', 'isolated'], visualTags: ['black-and-white', 'close-up', 'interior'], extraTags: ['single-characters'],
      image: './images/the-lighthouse.png',
    },
  ]),
  ...film({ show: 'The Phoenician Scheme', year: 2025, director: 'Wes Anderson', movieTags: ['comedy', 'adventure'] }, [
    {
      id: 'phoenician001', title: 'Liesl on the Train',
      mood: ['playful', 'fashionable'], visualTags: ['symmetry', 'train', 'warm'], extraTags: ['three-characters'],
      image: './images/the-phoenician-scheme.png',
    },
  ]),
  ...film({ show: 'The Shining', year: 1980, director: 'Stanley Kubrick', movieTags: ['horror', 'cult-classic'] }, [
    {
      id: 'shining001', title: 'The Red Bathroom',
      mood: ['unsettling', 'mysterious'], visualTags: ['red', 'symmetry', 'interior'], extraTags: ['two-characters'],
      image: './images/the-shining.png',
    },
  ]),
  ...film({ show: 'The VVitch', year: 2015, director: 'Robert Eggers', movieTags: ['horror', 'period'] }, [
    {
      id: 'witch001', title: 'Thomasin in the Woods',
      mood: ['ominous', 'isolated'], visualTags: ['forest', 'muted-colors', 'period-costume'], extraTags: ['single-characters'],
      image: './images/the-vvitch.png',
    },
  ]),
  ...film({ show: 'Wednesday', year: 2022, director: 'Tim Burton', movieTags: ['comedy', 'mystery', 'series'] }, [
    {
      id: 'wednesday001', title: 'Wednesday and Thing',
      mood: ['mysterious', 'playful'], visualTags: ['forest', 'braids', 'dark'], extraTags: ['single-characters'],
      image: './images/wednesday.png',
    },
  ]),
];
