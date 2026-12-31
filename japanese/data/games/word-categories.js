// Kana words by category, for the games (Word Search).
//
// Each category lists its words as 'word meaning', one per line, for each script it has. Words are
// 3–5 kana, the size the word search uses, and a list needs at least 10 of them that don't contain each
// other (the hard board hides 10). A category without words for a script isn't offered in that mode.
// Verbs and adjectives come from the app's own lists.

import verbs from 'data/verbs.js';
import adjectives from 'data/adjectives.js';

const list = text => text.trim().split('\n').map(line => {
  const [word, ...meaning] = line.trim().split(' ');
  return { word, reading: word, meaning: meaning.join(' ') };
});

const fromReadings = entries => entries
  .filter(({ reading }) => /^[ぁ-ゖ]+$/.test(reading))
  .map(({ reading, meaning, level }) => ({ word: reading, reading, meaning, level }));

export const CATEGORIES = [
  {
    id: 'fruits', jp: 'くだもの', label: 'Fruits',
    hiragana: list(`
      りんご apple
      みかん mandarin
      いちご strawberry
      ぶどう grape
      すいか watermelon
      さくらんぼ cherry
      いちじく fig
      ざくろ pomegranate
      あんず apricot
      きんかん kumquat
      すだち sudachi (citrus)
      かりん quince
      かぼす kabosu (citrus)
    `),
    katakana: list(`
      バナナ banana
      メロン melon
      レモン lemon
      オレンジ orange
      キウイ kiwi
      マンゴー mango
      パパイヤ papaya
      ライチ lychee
      ココナッツ coconut
      チェリー cherry
      アボカド avocado
      ライム lime
      プラム plum
      グアバ guava
      ラズベリー raspberry
      ドリアン durian
    `),
  },
  {
    id: 'vegetables', jp: 'やさい', label: 'Vegetables',
    hiragana: list(`
      にんじん carrot
      たまねぎ onion
      きゅうり cucumber
      だいこん daikon radish
      はくさい Chinese cabbage
      ごぼう burdock root
      かぼちゃ pumpkin
      じゃがいも potato
      さつまいも sweet potato
      れんこん lotus root
      もやし bean sprouts
      しょうが ginger
      にんにく garlic
      えだまめ green soybeans
      たけのこ bamboo shoot
      しいたけ shiitake mushroom
      とうがらし chili pepper
    `),
    katakana: list(`
      トマト tomato
      キャベツ cabbage
      レタス lettuce
      ピーマン green pepper
      セロリ celery
      パセリ parsley
      オクラ okra
      ズッキーニ zucchini
      カボチャ pumpkin
      ニンジン carrot
      アスパラ asparagus
      パプリカ paprika, bell pepper
      ゴーヤ bitter melon
      ケール kale
      キュウリ cucumber
    `),
  },
  {
    id: 'food', jp: 'たべもの・のみもの', label: 'Food and drinks',
    hiragana: list(`
      おにぎり rice ball
      たまご egg
      てんぷら tempura
      うどん udon noodles
      なっとう natto
      みそしる miso soup
      とうふ tofu
      さしみ sashimi
      おべんとう boxed lunch
      やきとり grilled chicken skewers
      すきやき sukiyaki
      からあげ fried chicken
      たこやき octopus balls
      せんべい rice cracker
      だんご dumpling on a stick
      ごはん rice, meal
      とんかつ pork cutlet
      やきにく grilled meat
      おちゃ tea
      こうちゃ black tea
    `),
    katakana: list(`
      ラーメン ramen
      カレー curry
      パスタ pasta
      サラダ salad
      スープ soup
      ステーキ steak
      チーズ cheese
      ハンバーグ hamburger steak
      ケーキ cake
      クッキー cookie
      ドーナツ donut
      プリン custard pudding
      オムレツ omelette
      ポテト fries, potato
      ソーセージ sausage
      コロッケ croquette
      コーヒー coffee
      ジュース juice
      ミルク milk
      ビール beer
    `),
  },
  {
    id: 'animals', jp: 'どうぶつ', label: 'Animals',
    hiragana: list(`
      うさぎ rabbit
      ねずみ mouse
      きつね fox
      たぬき raccoon dog
      さかな fish
      くじら whale
      すずめ sparrow
      からす crow
      にわとり chicken
      かえる frog
      ひつじ sheep
      とんぼ dragonfly
      いのしし wild boar
      ふくろう owl
      つばめ swallow
      きんぎょ goldfish
    `),
    katakana: list(`
      ライオン lion
      パンダ panda
      ゴリラ gorilla
      コアラ koala
      ペンギン penguin
      イルカ dolphin
      キリン giraffe
      ウサギ rabbit
      カンガルー kangaroo
      ハムスター hamster
      シマウマ zebra
      チーター cheetah
      ラクダ camel
      クジラ whale
      カラス crow
    `),
  },
  {
    id: 'colors', jp: 'いろ', label: 'Colors',
    hiragana: list(`
      きいろ yellow
      ちゃいろ brown
      はいいろ grey
      みずいろ light blue
      きんいろ gold
      ぎんいろ silver
      むらさき purple
      みどり green
      ももいろ pink, peach
      あいいろ indigo
      だいだい orange
      こげちゃ dark brown
      はだいろ skin color, beige
    `),
    katakana: list(`
      ピンク pink
      オレンジ orange
      グレー grey
      ブルー blue
      レッド red
      グリーン green
      イエロー yellow
      ブラック black
      ホワイト white
      ブラウン brown
      ベージュ beige
      ゴールド gold
      シルバー silver
      パープル purple
    `),
  },
  {
    id: 'numbers', jp: 'かず', label: 'Numbers',
    hiragana: list(`
      きゅう 9
      じゅういち 11
      じゅうに 12
      じゅうご 15
      じゅうろく 16
      じゅうなな 17
      にじゅう 20
      さんじゅう 30
      よんじゅう 40
      ごじゅう 50
      ろくじゅう 60
      ななじゅう 70
      はちじゅう 80
      ひゃく 100
      にひゃく 200
      さんびゃく 300
      ごひゃく 500
      にせん 2,000
      さんぜん 3,000
      はっせん 8,000
      いちまん 10,000
      ひとつ one (thing)
      ふたつ two (things)
      みっつ three (things)
      よっつ four (things)
      いつつ five (things)
      むっつ six (things)
      ななつ seven (things)
      やっつ eight (things)
      ここのつ nine (things)
    `),
  },
  {
    id: 'things', jp: 'もの', label: 'Things',
    hiragana: list(`
      かばん bag
      つくえ desk
      とけい clock, watch
      めがね glasses
      はさみ scissors
      えんぴつ pencil
      けしごむ eraser
      てがみ letter
      じしょ dictionary
      ぼうし hat
      くつした socks
      さいふ wallet
      かがみ mirror
      ふとん futon
      まくら pillow
      でんわ telephone
      ざっし magazine
      しゃしん photo
    `),
    katakana: list(`
      テレビ television
      カメラ camera
      パソコン computer
      スマホ smartphone
      ノート notebook
      テーブル table
      ベッド bed
      ソファ sofa
      ランプ lamp
      カップ cup
      グラス glass
      ナイフ knife
      フォーク fork
      スプーン spoon
      ボール ball
      タオル towel
      ラジオ radio
      ギター guitar
    `),
  },
  {
    id: 'town', jp: 'まちのばしょ', label: 'Places in town',
    hiragana: list(`
      がっこう school
      びょういん hospital
      ぎんこう bank
      こうえん park
      としょかん library
      じんじゃ shrine
      くうこう airport
      ほんや bookstore
      はなや flower shop
      だいがく university
      えいがかん movie theater
      ゆうえんち amusement park
      しょくどう cafeteria
      おんせん hot spring
    `),
    katakana: list(`
      ホテル hotel
      レストラン restaurant
      カフェ cafe
      スーパー supermarket
      コンビニ convenience store
      デパート department store
      プール swimming pool
      トイレ toilet
      アパート apartment building
      マンション condominium
      スタジアム stadium
      オフィス office
    `),
  },
  {
    id: 'countries', jp: 'くに・まち', label: 'Countries and cities',
    hiragana: list(`
      にほん Japan
      ちゅうごく China
      かんこく South Korea
      とうきょう Tokyo
      おおさか Osaka
      きょうと Kyoto
      なごや Nagoya
      よこはま Yokohama
      さっぽろ Sapporo
      こうべ Kobe
      ふくおか Fukuoka
      ひろしま Hiroshima
      せんだい Sendai
      おきなわ Okinawa
      ながさき Nagasaki
    `),
    katakana: list(`
      アメリカ United States
      イギリス United Kingdom
      フランス France
      イタリア Italy
      ドイツ Germany
      スペイン Spain
      ブラジル Brazil
      メキシコ Mexico
      カナダ Canada
      ロシア Russia
      インド India
      ペルー Peru
      ベトナム Vietnam
      エジプト Egypt
      ローマ Rome
      ロンドン London
    `),
  },
  {
    id: 'family', jp: 'かぞく', label: 'Family',
    hiragana: list(`
      おかあさん mother
      おとうさん father
      おにいさん older brother
      おねえさん older sister
      いもうと younger sister
      おとうと younger brother
      りょうしん parents
      きょうだい siblings
      いとこ cousin
      むすこ son
      むすめ daughter
      おじさん uncle
      おばさん aunt
      おじいさん grandfather
      おばあさん grandmother
    `),
  },
  {
    id: 'body', jp: 'からだ', label: 'Body',
    hiragana: list(`
      あたま head
      くちびる lips
      せなか back
      おなか belly
      まゆげ eyebrow
      まつげ eyelash
      ひたい forehead
      ほっぺた cheek
      おへそ belly button
      しんぞう heart
      かかと heel
      てくび wrist
      あしくび ankle
      つまさき tiptoe
    `),
  },
  {
    id: 'time', jp: 'じかん', label: 'Days and time',
    hiragana: list(`
      きょう today
      あした tomorrow
      きのう yesterday
      まいにち every day
      げつようび Monday
      かようび Tuesday
      すいようび Wednesday
      もくようび Thursday
      きんようび Friday
      どようび Saturday
      にちようび Sunday
      しゅうまつ weekend
      ことし this year
      らいねん next year
      きょねん last year
      ごぜん morning, AM
    `),
  },
  {
    id: 'nature', jp: 'しぜん', label: 'Nature',
    hiragana: list(`
      さくら cherry blossom
      たいよう sun
      もみじ autumn leaves
      たいふう typhoon
      じしん earthquake
      あおぞら blue sky
      かみなり thunder
      ゆうやけ sunset
      みずうみ lake
      さばく desert
      はやし woods
      かざん volcano
      こおり ice
      ひまわり sunflower
    `),
  },
  {
    id: 'sports', jp: 'スポーツ', label: 'Sports',
    katakana: list(`
      サッカー soccer
      テニス tennis
      ゴルフ golf
      スキー skiing
      ラグビー rugby
      ダンス dance
      バレー volleyball
      バスケ basketball
      ボクシング boxing
      スケート skating
      サーフィン surfing
      マラソン marathon
      ボウリング bowling
    `),
  },
  { id: 'verbs', jp: 'どうし', label: 'Verbs', hiragana: fromReadings(verbs) },
  { id: 'adjectives', jp: 'けいようし', label: 'Adjectives', hiragana: fromReadings(adjectives) },
];

// the categories that have words in 'hiragana' / 'katakana'
export const categoriesFor = mode => CATEGORIES.filter(category => category[mode]);

// 'Fruits, Animals' / 'All words'
export const categoriesText = ids => CATEGORIES
  .filter(({ id }) => ids.includes(id)).map(({ label }) => label).join(', ') || 'All words';

// [{ word, reading, meaning }] of the chosen categories (ids); a word in two of them comes once
export function categoryWords(mode, ids) {
  const words = new Map();
  for (const category of categoriesFor(mode)) {
    if (!ids.includes(category.id)) continue;
    for (const entry of category[mode]) if (!words.has(entry.word)) words.set(entry.word, entry);
  }
  return [...words.values()];
}
