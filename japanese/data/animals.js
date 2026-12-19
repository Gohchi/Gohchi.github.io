// Words for the animal practice (/animals-practice).
//
// The animal is shown as an emoji in a place (家, 牧場, 動物園, 海...) and the sentence is
// "{place}に（　）がいます。". `word` is how the name is usually written (犬, うさぎ, ライオン).
// `group` = where the animal lives, used as the pool facet and to pick the place.

const A = (emoji, word, reading, meaning, level, group, place = null) => ({
  emoji, word, reading, meaning, level, group, place,
});

export const ANIMAL_GROUPS = [
  { key: 'pets', label: 'Pets', short: 'Pets' },
  { key: 'farm', label: 'Farm', short: 'Farm' },
  { key: 'wild', label: 'Wild / zoo', short: 'Wild' },
  { key: 'sea', label: 'Water', short: 'Water' },
  { key: 'birds', label: 'Birds', short: 'Birds' },
  { key: 'bugs', label: 'Insects', short: 'Insects' },
];

// Where each group lives (the place drawn in the corner and named in the sentence)
export const ANIMAL_PLACES = {
  pets: { emoji: '🏠', word: '家', reading: 'いえ' },
  farm: { emoji: '🌾', word: '牧場', reading: 'ぼくじょう' },
  wild: { emoji: '🎪', word: '動物園', reading: 'どうぶつえん' },
  sea: { emoji: '🌊', word: '海', reading: 'うみ' },
  birds: { emoji: '🌳', word: '木', reading: 'き' },
  bugs: { emoji: '🌼', word: '庭', reading: 'にわ' },
  pond: { emoji: '🏞️', word: '池', reading: 'いけ' },
  forest: { emoji: '🌲', word: '森', reading: 'もり' },
};

export const ANIMALS = [
  A('🐶', '犬', 'いぬ', 'dog', 'N5', 'pets'),
  A('🐱', '猫', 'ねこ', 'cat', 'N5', 'pets'),
  A('🐰', 'うさぎ', 'うさぎ', 'rabbit', 'N4', 'pets'),
  A('🐭', 'ねずみ', 'ねずみ', 'mouse', 'N3', 'pets'),
  A('🐴', '馬', 'うま', 'horse', 'N4', 'farm'),
  A('🐮', '牛', 'うし', 'cow', 'N4', 'farm'),
  A('🐷', '豚', 'ぶた', 'pig', 'N4', 'farm'),
  A('🐑', '羊', 'ひつじ', 'sheep', 'N3', 'farm'),
  A('🐔', '鶏', 'にわとり', 'chicken', 'N3', 'farm'),
  A('🦁', 'ライオン', 'ライオン', 'lion', 'N4', 'wild'),
  A('🦒', 'キリン', 'キリン', 'giraffe', 'N4', 'wild'),
  A('🐼', 'パンダ', 'パンダ', 'panda', 'N4', 'wild'),
  A('🐘', '象', 'ぞう', 'elephant', 'N3', 'wild'),
  A('🐵', '猿', 'さる', 'monkey', 'N3', 'wild'),
  A('🐯', '虎', 'とら', 'tiger', 'N2', 'wild'),
  A('🐻', '熊', 'くま', 'bear', 'N3', 'wild', 'forest'),
  A('🦊', '狐', 'きつね', 'fox', 'N2', 'wild', 'forest'),
  A('🦌', '鹿', 'しか', 'deer', 'N2', 'wild', 'forest'),
  A('🐍', '蛇', 'へび', 'snake', 'N3', 'wild', 'forest'),
  A('🐟', '魚', 'さかな', 'fish', 'N5', 'sea'),
  A('🐬', 'イルカ', 'イルカ', 'dolphin', 'N3', 'sea'),
  A('🐳', '鯨', 'くじら', 'whale', 'N2', 'sea'),
  A('🐙', 'たこ', 'たこ', 'octopus', 'N3', 'sea'),
  A('🐢', '亀', 'かめ', 'turtle', 'N3', 'sea', 'pond'),
  A('🐸', 'かえる', 'かえる', 'frog', 'N3', 'sea', 'pond'),
  A('🐦', '鳥', 'とり', 'bird', 'N5', 'birds'),
  A('🐧', 'ペンギン', 'ペンギン', 'penguin', 'N4', 'birds', 'wild'),
  A('🦉', 'ふくろう', 'ふくろう', 'owl', 'N2', 'birds', 'forest'),
  A('🦋', '蝶', 'ちょう', 'butterfly', 'N3', 'bugs'),
  A('🐝', '蜂', 'はち', 'bee', 'N2', 'bugs'),
  A('🐜', '蟻', 'あり', 'ant', 'N2', 'bugs'),
  A('🐛', '虫', 'むし', 'bug, insect', 'N4', 'bugs'),
];
