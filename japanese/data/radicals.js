// Kanji built from their parts (/kanji-radicals).
//
// A "part" is what you see in the kanji: a radical or a simple kanji (休 = 亻 + 木, 語 = 言 + 五 + 口).
// Not limited to the 214 official radicals: the point is to learn to read a kanji as its pieces.
//
//   RADICALS     every part used: { name (Japanese name, hiragana), meaning }
//   LAYOUTS      where the parts sit: one rectangle per part { x, y, w, h } (fractions of the kanji box),
//                in the order the parts are listed. `frame: true` = an enclosing part (囗, 門, 辶, 广):
//                drawn behind, the inner part sits on top of it.
//   KANJI_PARTS  kanji -> { layout, parts }. Reading, meaning and JLPT level come from data/kanji.js
//                and data/kanji-translations.js.
//   LOOK_ALIKE   parts that look similar, used as wrong options first.

import { ruby } from 'data/kanji.js';
import { meaningOf } from 'data/kanji-translations.js';

export const RADICALS = {
  '一': { name: 'いち', meaning: 'one' },
  '十': { name: 'じゅう', meaning: 'ten' },
  '八': { name: 'はち', meaning: 'eight' },
  '五': { name: 'ご', meaning: 'five' },
  '人': { name: 'ひと', meaning: 'person' },
  '亻': { name: 'にんべん', meaning: 'person' },
  '彳': { name: 'ぎょうにんべん', meaning: 'step, going' },
  '儿': { name: 'ひとあし', meaning: 'legs' },
  '女': { name: 'おんな', meaning: 'woman' },
  '子': { name: 'こ', meaning: 'child' },
  '口': { name: 'くち', meaning: 'mouth' },
  '囗': { name: 'くにがまえ', meaning: 'enclosure' },
  '日': { name: 'ひ', meaning: 'sun, day' },
  '月': { name: 'つき', meaning: 'moon' },
  '目': { name: 'め', meaning: 'eye' },
  '白': { name: 'しろ', meaning: 'white' },
  '田': { name: 'た', meaning: 'rice field' },
  '木': { name: 'き', meaning: 'tree' },
  '本': { name: 'ほん', meaning: 'origin, book' },
  '未': { name: 'み', meaning: 'not yet' },
  '禾': { name: 'のぎへん', meaning: 'grain' },
  '火': { name: 'ひ', meaning: 'fire' },
  '土': { name: 'つち', meaning: 'earth' },
  '工': { name: 'こう', meaning: 'craft' },
  '玉': { name: 'たま', meaning: 'jewel' },
  '力': { name: 'ちから', meaning: 'power' },
  '刀': { name: 'かたな', meaning: 'sword' },
  '夕': { name: 'ゆう', meaning: 'evening' },
  '卜': { name: 'ぼく', meaning: 'divination' },
  '大': { name: 'だい', meaning: 'big' },
  '心': { name: 'こころ', meaning: 'heart' },
  '立': { name: 'たつ', meaning: 'stand' },
  '寸': { name: 'すん', meaning: 'measure, inch' },
  '丁': { name: 'ちょう', meaning: 'block, nail' },
  '几': { name: 'つくえ', meaning: 'table' },
  '耳': { name: 'みみ', meaning: 'ear' },
  '貝': { name: 'かい', meaning: 'shell, money' },
  '馬': { name: 'うま', meaning: 'horse' },
  '言': { name: 'ごんべん', meaning: 'say, words' },
  '舌': { name: 'した', meaning: 'tongue' },
  '売': { name: 'うる', meaning: 'sell' },
  '氵': { name: 'さんずい', meaning: 'water' },
  '礻': { name: 'しめすへん', meaning: 'altar, god' },
  '牜': { name: 'うしへん', meaning: 'cow' },
  '飠': { name: 'しょくへん', meaning: 'eat' },
  '⻊': { name: 'あしへん', meaning: 'foot' },
  '艹': { name: 'くさかんむり', meaning: 'grass' },
  '⺮': { name: 'たけかんむり', meaning: 'bamboo' },
  '宀': { name: 'うかんむり', meaning: 'roof' },
  '穴': { name: 'あなかんむり', meaning: 'hole' },
  '罒': { name: 'あみがしら', meaning: 'net' },
  '雨': { name: 'あめかんむり', meaning: 'rain' },
  '辶': { name: 'しんにょう', meaning: 'road, walk' },
  '广': { name: 'まだれ', meaning: 'building, shelter' },
  '門': { name: 'もんがまえ', meaning: 'gate' },
  '攵': { name: 'ぼくづくり', meaning: 'strike, action' },
  '欠': { name: 'あくび', meaning: 'yawn, lack' },
  '斤': { name: 'おの', meaning: 'axe' },
  '厶': { name: 'む', meaning: 'private' },
  '交': { name: 'こう', meaning: 'mix' },
  '寺': { name: 'てら', meaning: 'temple' },
  '化': { name: 'か', meaning: 'change' },
  '坐': { name: 'ざ', meaning: 'sit' },
  '电': { name: 'でん', meaning: 'lightning' },
  '占': { name: 'うらなう', meaning: 'fortune-telling' },
  '亲': { name: 'しん', meaning: 'parent (old form)' },
  '首': { name: 'くび', meaning: 'neck, head' },
  '可': { name: 'か', meaning: 'can, possible' },
  '周': { name: 'しゅう', meaning: 'around' },
  '早': { name: 'はや', meaning: 'early' },
  '云': { name: 'うん', meaning: 'say (old form)' },
  '勿': { name: 'ぶつ', meaning: 'must not' },
  '台': { name: 'だい', meaning: 'stand, base' },
  '甬': { name: 'よう', meaning: 'pass through' },
  '者': { name: 'もの', meaning: 'someone' },
  '乍': { name: 'さく', meaning: 'suddenly' },
  '先': { name: 'さき', meaning: 'ahead, previous' },
  '乎': { name: 'こ', meaning: 'call out' },
  '亡': { name: 'ぼう', meaning: 'die, lose' },
  '孝': { name: 'こう', meaning: 'filial piety' },
  '尹': { name: 'いん', meaning: 'govern' },
  '豕': { name: 'いのこ', meaning: 'pig' },
  '毎': { name: 'まい', meaning: 'every' },
  '幺': { name: 'よう', meaning: 'short thread' },
  '夂': { name: 'ふゆがしら', meaning: 'go slowly' },
  '尺': { name: 'しゃく', meaning: 'measure (foot)' },
  '亍': { name: 'てき', meaning: 'step' },
  '聿': { name: 'ふでづくり', meaning: 'brush' },
};

// thin side parts (へん) get the narrower left column
const L = 0.42;

export const LAYOUTS = {
  // left | right (休 明)
  'lr': { label: 'Left + right', rects: [{ x: 0, y: 0, w: L, h: 1 }, { x: L, y: 0, w: 1 - L, h: 1 }] },
  // top / bottom (男 字)
  'tb': { label: 'Top + bottom', rects: [{ x: 0, y: 0, w: 1, h: 0.45 }, { x: 0, y: 0.45, w: 1, h: 0.55 }] },
  // left | (top / bottom) (語 後)
  'l-tb': { label: 'Left + right (2 rows)', rects: [{ x: 0, y: 0, w: L, h: 1 }, { x: L, y: 0, w: 1 - L, h: 0.5 }, { x: L, y: 0.5, w: 1 - L, h: 0.5 }] },
  // (top / bottom) | right (新)
  'tb-r': { label: 'Left (2 rows) + right', rects: [{ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 1 }] },
  // top / (left | right) (森 箱)
  't-lr': { label: 'Top + bottom (2 columns)', rects: [{ x: 0, y: 0, w: 1, h: 0.45 }, { x: 0, y: 0.45, w: 0.5, h: 0.55 }, { x: 0.5, y: 0.45, w: 0.5, h: 0.55 }] },
  // 囗 all around (国)
  'encl': { label: 'Enclosure', rects: [{ x: 0, y: 0, w: 1, h: 1, frame: true }, { x: 0.25, y: 0.25, w: 0.5, h: 0.5 }] },
  // 广 top-left (店 座)
  'encl-tl': { label: 'Enclosure (top-left)', rects: [{ x: 0, y: 0, w: 1, h: 1, frame: true }, { x: 0.32, y: 0.3, w: 0.68, h: 0.7 }] },
  // 辶 bottom-left (近 道)
  'encl-bl': { label: 'Enclosure (bottom-left)', rects: [{ x: 0, y: 0, w: 1, h: 1, frame: true }, { x: 0.32, y: 0, w: 0.68, h: 0.72 }] },
  // 門 over the top (間 聞)
  'encl-top': { label: 'Enclosure (gate)', rects: [{ x: 0, y: 0, w: 1, h: 1, frame: true }, { x: 0.27, y: 0.38, w: 0.46, h: 0.56 }] },
};

const K = (layout, ...parts) => ({ layout, parts });

export const KANJI_PARTS = {
  // left + right
  '休': K('lr', '亻', '木'),
  '体': K('lr', '亻', '本'),
  '何': K('lr', '亻', '可'),
  '作': K('lr', '亻', '乍'),
  '行': K('lr', '彳', '亍'),
  '待': K('lr', '彳', '寺'),
  '明': K('lr', '日', '月'),
  '時': K('lr', '日', '寺'),
  '林': K('lr', '木', '木'),
  '校': K('lr', '木', '交'),
  '村': K('lr', '木', '寸'),
  '机': K('lr', '木', '几'),
  '好': K('lr', '女', '子'),
  '妹': K('lr', '女', '未'),
  '始': K('lr', '女', '台'),
  '話': K('lr', '言', '舌'),
  '読': K('lr', '言', '売'),
  '町': K('lr', '田', '丁'),
  '社': K('lr', '礻', '土'),
  '物': K('lr', '牜', '勿'),
  '洗': K('lr', '氵', '先'),
  '海': K('lr', '氵', '毎'),
  '呼': K('lr', '口', '乎'),
  '外': K('lr', '夕', '卜'),
  '私': K('lr', '禾', '厶'),
  '秋': K('lr', '禾', '火'),
  '教': K('lr', '孝', '攵'),
  '飲': K('lr', '飠', '欠'),
  '駅': K('lr', '馬', '尺'),
  '踊': K('lr', '⻊', '甬'),

  // top + bottom
  '男': K('tb', '田', '力'),
  '思': K('tb', '田', '心'),
  '忘': K('tb', '亡', '心'),
  '字': K('tb', '宀', '子'),
  '安': K('tb', '宀', '女'),
  '家': K('tb', '宀', '豕'),
  '空': K('tb', '穴', '工'),
  '花': K('tb', '艹', '化'),
  '草': K('tb', '艹', '早'),
  '早': K('tb', '日', '十'),
  '音': K('tb', '立', '日'),
  '暑': K('tb', '日', '者'),
  '百': K('tb', '一', '白'),
  '天': K('tb', '一', '大'),
  '古': K('tb', '十', '口'),
  '名': K('tb', '夕', '口'),
  '分': K('tb', '八', '刀'),
  '会': K('tb', '人', '云'),
  '君': K('tb', '尹', '口'),
  '見': K('tb', '目', '儿'),
  '買': K('tb', '罒', '貝'),
  '電': K('tb', '雨', '电'),
  '書': K('tb', '聿', '日'),

  // three parts
  '語': K('l-tb', '言', '五', '口'),
  '後': K('l-tb', '彳', '幺', '夂'),
  '新': K('tb-r', '立', '木', '斤'),
  '森': K('t-lr', '木', '木', '木'),
  '箱': K('t-lr', '⺮', '木', '目'),

  // enclosures
  '国': K('encl', '囗', '玉'),
  '店': K('encl-tl', '广', '占'),
  '座': K('encl-tl', '广', '坐'),
  '近': K('encl-bl', '辶', '斤'),
  '道': K('encl-bl', '辶', '首'),
  '週': K('encl-bl', '辶', '周'),
  '間': K('encl-top', '門', '日'),
  '聞': K('encl-top', '門', '耳'),
};

// Parts that are easy to mix up: offered as wrong options first
export const LOOK_ALIKE = [
  ['亻', '彳', '人'],
  ['日', '目', '白', '月', '田'],
  ['木', '禾', '本', '未'],
  ['口', '囗'],
  ['艹', '⺮'],
  ['宀', '穴'],
  ['言', '舌', '売'],
  ['女', '子'],
  ['土', '工', '玉', '王'],
  ['八', '儿', '人'],
  ['力', '刀'],
  ['寸', '丁'],
  ['貝', '見', '目'],
  ['辶', '广', '門', '囗'],
  ['氵', '礻', '牜', '飠', '⻊'],
  ['攵', '欠'],
];

// ---------------------------------------------------------------------------
// Every kanji with parts, with what the app knows about it (practice view + Settings pool)
// ---------------------------------------------------------------------------

export const RADICAL_ITEMS = Object.entries(KANJI_PARTS).map(([kanji, { layout, parts }]) => ({
  word: kanji,
  reading: ruby[kanji]?.reading || '',
  meaning: meaningOf(kanji).slice(0, 2).join(', '),
  level: ruby[kanji]?.JLPT_level || 'N5',
  layout,
  parts,
}));

// pool facets: one per layout
export const LAYOUT_GROUPS = Object.entries(LAYOUTS).map(([key, { label }]) => ({ key, label, short: label }));
