// Columns (categories) of Tutti Frutti. The host picks which ones a session uses.
//   id: stable key (saved in Firestore sessions), jp: label in Japanese, en: label in English
export const ALL_COLUMNS = [
  { id: 'name', jp: 'なまえ', en: 'Name' },
  { id: 'food', jp: 'たべもの', en: 'Foods' },
  { id: 'thing', jp: 'もの', en: 'Things' },
  { id: 'place', jp: 'くに・まち', en: 'Countries or cities' },
  { id: 'color', jp: 'いろ', en: 'Colors' },
  { id: 'verb', jp: 'どうし', en: 'Verbs' },
  { id: 'animal', jp: 'どうぶつ', en: 'Animals' },
  { id: 'fruit-veg', jp: 'くだもの・やさい', en: 'Fruit or vegetables' },
  { id: 'drink', jp: 'のみもの', en: 'Drinks' },
  { id: 'body', jp: 'からだ', en: 'Body parts' },
  { id: 'job', jp: 'しごと', en: 'Jobs' },
  { id: 'sport', jp: 'スポーツ', en: 'Sports' },
  { id: 'clothes', jp: 'ふく', en: 'Clothes' },
  { id: 'transport', jp: 'のりもの', en: 'Transport' },
  { id: 'school', jp: 'がっこうのもの', en: 'School things' },
  { id: 'nature', jp: 'しぜん', en: 'Nature' },
  { id: 'weather', jp: 'てんき', en: 'Weather' },
  { id: 'adjective', jp: 'けいようし', en: 'Adjectives' },
  { id: 'town', jp: 'まちのばしょ', en: 'Places in town' },
  { id: 'family', jp: 'かぞく', en: 'Family' },
  { id: 'house', jp: 'いえのもの', en: 'Things at home' },
  { id: 'hobby', jp: 'しゅみ', en: 'Hobbies' },
  { id: 'anime', jp: 'アニメ・まんが', en: 'Anime or manga' },
  { id: 'famous', jp: 'ゆうめいじん', en: 'Famous people' },
  { id: 'brand', jp: 'ブランド', en: 'Brands' },
  { id: 'feeling', jp: 'きもち', en: 'Feelings' },
];

export const DEFAULT_COLUMNS = ['name', 'food', 'thing', 'place', 'color', 'verb'];

export const MAX_COLUMNS = 12;

const BY_ID = Object.fromEntries(ALL_COLUMNS.map(column => [column.id, column]));
export const columnOf = id => BY_ID[id] || { id, jp: id, en: id };
