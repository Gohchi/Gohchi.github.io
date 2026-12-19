// Words for the color practice (/colors-practice).
//
// Each color is shown as a swatch (`hex`). When it has `objects`, one of them is drawn next to the
// swatch and the sentence is "{object}の色は（　）です。"; otherwise it is "この色は（　）です。".
//
// `family` = colors that can look alike (青 / 水色 / 紺). Wrong options in choice mode never share
// the answer's family, so the picture always has one clear answer.
// `group` = how the word is built, used as the pool facet (Settings / Pool menu).

const C = (word, reading, meaning, level, group, family, hex, objects = []) => ({
  word, reading, meaning, level, group, family, hex, objects,
});

// an object that is that color: shown as an emoji, named in the sentence
const O = (emoji, word, reading) => ({ emoji, word, reading });

export const COLOR_GROUPS = [
  { key: 'basic', label: 'Basic (赤い, 青い…)', short: 'Basic' },
  { key: 'iro', label: 'With 色 (黄色, 茶色…)', short: '色' },
  { key: 'other', label: 'Other kanji (緑, 紫…)', short: 'Kanji' },
  { key: 'katakana', label: 'Katakana (ピンク…)', short: 'Katakana' },
];

export const COLORS = [
  C('赤', 'あか', 'red', 'N5', 'basic', 'red', '#d7263d', [O('🍎', 'りんご', 'りんご'), O('🍓', 'いちご', 'いちご'), O('🍅', 'トマト', 'とまと')]),
  C('青', 'あお', 'blue', 'N5', 'basic', 'blue', '#1f5fd1', [O('🫐', 'ブルーベリー', 'ぶるーべりー')]),
  C('白', 'しろ', 'white', 'N5', 'basic', 'white', '#ffffff', [O('☁️', '雲', 'くも'), O('🥚', '卵', 'たまご'), O('🍚', 'ご飯', 'ごはん')]),
  C('黒', 'くろ', 'black', 'N5', 'basic', 'black', '#111111', [O('🎱', 'ボール', 'ぼーる')]),
  C('黄色', 'きいろ', 'yellow', 'N5', 'iro', 'yellow', '#ffd60a', [O('🍋', 'レモン', 'れもん'), O('🍌', 'バナナ', 'ばなな')]),
  C('茶色', 'ちゃいろ', 'brown', 'N5', 'iro', 'brown', '#7b4a24', [O('🌰', '栗', 'くり'), O('🍫', 'チョコ', 'ちょこ')]),
  C('緑', 'みどり', 'green', 'N4', 'other', 'green', '#2a9d3f', [O('🥦', 'ブロッコリー', 'ぶろっこりー'), O('🥒', 'きゅうり', 'きゅうり')]),
  C('紫', 'むらさき', 'purple', 'N3', 'other', 'purple', '#7b2cbf', [O('🍇', 'ぶどう', 'ぶどう'), O('🍆', 'なす', 'なす')]),
  C('灰色', 'はいいろ', 'grey', 'N3', 'iro', 'grey', '#8d8d8d', [O('🐘', '象', 'ぞう')]),
  C('水色', 'みずいろ', 'light blue', 'N3', 'iro', 'blue', '#7cc6f2'),
  C('金色', 'きんいろ', 'gold', 'N3', 'iro', 'yellow', '#c9a227', [O('🥇', 'メダル', 'めだる')]),
  C('銀色', 'ぎんいろ', 'silver', 'N3', 'iro', 'grey', '#c0c4c8', [O('🥈', 'メダル', 'めだる')]),
  C('紺', 'こん', 'navy blue', 'N2', 'other', 'blue', '#1b2a5c'),
  C('ピンク', 'ピンク', 'pink', 'N4', 'katakana', 'pink', '#ff7eb6', [O('🌸', '桜', 'さくら')]),
  C('オレンジ', 'オレンジ', 'orange', 'N4', 'katakana', 'orange', '#f77f00', [O('🍊', 'みかん', 'みかん'), O('🥕', '人参', 'にんじん')]),
];
