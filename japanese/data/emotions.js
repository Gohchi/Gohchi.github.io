// Words for the emotions practice (/emotions-practice).
//
// A face shows how someone feels and the sentence is "{person}は（　）です。".
// The words are い-adjectives and な-adjectives, so the same sentence fits all of them.
//
// `family` = feelings one face could show (嬉しい / 楽しい): wrong options in choice mode never share
// the answer's family. `group` = the pool facet (Settings / Pool menu).

const E = (emoji, word, reading, meaning, level, group, family = word) => ({
  emoji, word, reading, meaning, level, group, family,
});

export const EMOTION_GROUPS = [
  { key: 'happy', label: 'Happy', short: 'Happy' },
  { key: 'sad', label: 'Sad / worried', short: 'Sad' },
  { key: 'fear', label: 'Scared / embarrassed', short: 'Fear' },
  { key: 'body', label: 'How the body feels', short: 'Body' },
];

export const EMOTIONS = [
  E('😄', '嬉しい', 'うれしい', 'happy, glad', 'N4', 'happy', 'happy'),
  E('😆', '楽しい', 'たのしい', 'fun, enjoyable', 'N5', 'happy', 'happy'),
  E('😂', '面白い', 'おもしろい', 'funny, interesting', 'N5', 'happy', 'happy'),
  E('😁', '元気', 'げんき', 'energetic, well', 'N5', 'happy', 'happy'),
  E('🙂', '大丈夫', 'だいじょうぶ', 'all right, OK', 'N4', 'happy', 'happy'),
  E('😢', '悲しい', 'かなしい', 'sad', 'N4', 'sad', 'sad'),
  E('😔', '寂しい', 'さびしい', 'lonely', 'N4', 'sad', 'sad'),
  E('😟', '心配', 'しんぱい', 'worried', 'N4', 'sad', 'sad'),
  E('😨', '怖い', 'こわい', 'scared', 'N4', 'fear'),
  E('😳', '恥ずかしい', 'はずかしい', 'embarrassed', 'N4', 'fear'),
  E('😪', '眠い', 'ねむい', 'sleepy', 'N4', 'body', 'tired'),
  E('😑', '退屈', 'たいくつ', 'bored', 'N3', 'body', 'tired'),
  E('🤕', '痛い', 'いたい', 'it hurts, painful', 'N5', 'body'),
  E('🥵', '暑い', 'あつい', 'hot', 'N5', 'body'),
  E('🥶', '寒い', 'さむい', 'cold', 'N5', 'body'),
  E('😖', 'うるさい', 'うるさい', 'noisy, annoying', 'N4', 'body'),
];

// Who feels it, at the start of the sentence
export const EMOTION_PEOPLE = [
  { word: '私', reading: 'わたし' },
  { word: '彼', reading: 'かれ' },
  { word: '彼女', reading: 'かのじょ' },
  { word: '子供', reading: 'こども' },
  { word: '先生', reading: 'せんせい' },
  { word: '友達', reading: 'ともだち' },
];
