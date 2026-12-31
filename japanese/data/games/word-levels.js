// JLPT level of the games' kana words, for the level filter of Word Search.
//
// Words of the app's own lists keep their level from there. The rest are listed here by hand.
// Approximate: JLPT has no official vocabulary lists, and names of countries and cities aren't in any,
// so those go by how early they are usually taught.

import wordList, { words as wordDictionary } from 'data/words.js';
import verbs from 'data/verbs.js';
import adjectives from 'data/adjectives.js';
import { ANIMALS } from 'data/animals.js';
import { COLORS } from 'data/colors.js';
import { LOCATIONS } from 'data/locations.js';
import { EMOTIONS } from 'data/emotions.js';

export const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

// 'N5, N4' / 'All levels'
export const levelsText = levels => LEVELS.filter(level => levels.includes(level)).join(', ') || 'All levels';

const BY_HAND = {
  N5: `
    おにいさん おねえさん たべもの かいもの のみもの だいがく しゅくだい いしゃ ぎんこう まいにち ことし きょねん
    こんばん まいあさ りょうしん きょうだい なまえ びょうき じてんしゃ がいこく いりぐち でぐち どうぶつ ぎゅうにく
    やさい おちゃ てがみ じしょ でんき ほんや はなや いちばん はんぶん せんえん ひゃくえん ほんとう たいせつ
    りんご みかん ごはん おべんとう こうちゃ ちゅうごく かんこく
    きゅう じゅういち じゅうに じゅうご じゅうろく じゅうなな にじゅう さんじゅう よんじゅう ごじゅう ろくじゅう
    ななじゅう はちじゅう ひゃく にひゃく さんびゃく ごひゃく にせん さんぜん はっせん いちまん
    ひとつ ふたつ みっつ よっつ いつつ むっつ ななつ やっつ ここのつ
    めがね えんぴつ くつした さいふ ざっし えいがかん しょくどう いもうと おとうと おじさん おばさん
    おじいさん おばあさん あたま おなか
    カレー バター テーブル ベッド カップ ナイフ フォーク スプーン カバン シャツ ズボン スカート コート セーター
    ネクタイ メガネ ラジオ ギター ポスト デパート プール クラス パーティー ニュース アパート ボール トマト バナナ
    アメリカ イギリス フランス
  `,
  N4: `
    しけん てんいん ゆうびん だんせい じょせい じぶん きぶん じんじゃ きんじょ じしん たいふう はなび あんしん
    よなか えきまえ いちご ぶどう すいか たまねぎ きゅうり にんじん じゃがいも てんぷら うどん さしみ とうふ
    みそしる やきにく おんせん はさみ けしごむ かがみ ふとん むすこ むすめ せなか みずうみ はやし こおり たいよう
    サラダ スープ ステーキ チーズ ジャム レモン メロン オレンジ ワイン ソース ドーナツ クッキー ソファ グラス ハサミ
    メール ペット マンガ カード チケット スーパー コンビニ カフェ バイク スキー ゴルフ ダンス キャベツ イチゴ ハンバーグ
    ドイツ イタリア スペイン カナダ インド ロシア ブラジル ローマ ロンドン
  `,
  N3: `
    しゃいん どうろ しぜん あおぞら ゆうしょく きんぎょ さくらんぼ だいこん かぼちゃ さつまいも なっとう
    やきとり すきやき からあげ とんかつ だんご せんべい まくら ゆうえんち いとこ しんぞう ひたい かみなり もみじ
    ゆうやけ かざん ひまわり からす かえる
    パスタ コーラ ココア ランプ ベルト マスク タオル トラック ボート ホーム チーム ゴール クイズ デート ファン
    ロボット ドラム ウサギ カラス クジラ ニンジン キュウリ カボチャ レタス ピーマン ポテト ソーセージ プリン グリーン
    ブルー レッド ブラック ホワイト マンション オフィス バスケ バレー スケート マラソン ボクシング ボウリング
    メキシコ エジプト ベトナム
  `,
  N2: `
    やまかわ しゃどう だいしょう はくさい もやし しょうが にんにく しいたけ とうがらし たこやき すずめ とんぼ
    つばめ くちびる まゆげ まつげ てくび あしくび かかと さばく はだいろ ももいろ だいだい
    キウイ ソーダ パズル グレー イエロー ブラウン ゴールド シルバー ラグビー サーフィン スタジアム ゴリラ コアラ
    シマウマ カンガルー ハムスター チェリー マンゴー オムレツ コロッケ ペルー
  `,
  N1: `
    うてん いちじく ざくろ あんず きんかん すだち かりん かぼす ごぼう れんこん えだまめ たけのこ たぬき いのしし
    あいいろ こげちゃ ほっぺた おへそ つまさき
    パパイヤ ライチ ココナッツ アボカド ライム プラム グアバ ラズベリー ドリアン セロリ パセリ オクラ ズッキーニ
    アスパラ パプリカ ゴーヤ ケール チーター ラクダ ベージュ パープル
  `,
};

const byHand = new Map(LEVELS.flatMap(level => BY_HAND[level].trim().split(/\s+/).map(word => [word, level])));

let appLevels = null;

// word or reading -> level. Two words can share a reading: the easiest one counts.
function fromApp() {
  if (appLevels) return appLevels;
  appLevels = new Map();
  const add = (text, level) => {
    if (!text || !level) return;
    const known = appLevels.get(text);
    if (!known || LEVELS.indexOf(level) < LEVELS.indexOf(known)) appLevels.set(text, level);
  };
  const entries = [
    // the reading of a single kanji is often only a piece of a word
    ...wordList.filter(({ type, word }) => type !== 'kanji' || [...word].length > 1),
    ...Object.entries(wordDictionary).map(([word, entry]) => ({ word, reading: entry.reading, level: entry.JLPT_level })),
    ...[...verbs, ...adjectives].map(entry => ({ ...entry, word: entry.dictionary })),
    ...ANIMALS, ...COLORS, ...LOCATIONS, ...EMOTIONS,
  ];
  for (const { word, reading, level } of entries) {
    add(word, level);
    add(reading, level);
  }
  return appLevels;
}

// `level` is the one the word's own list gives, when it has it
export const levelOf = ({ word, level }) => level || byHand.get(word) || fromApp().get(word) || null;
