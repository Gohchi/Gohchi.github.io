// Extra words for ことばブロック (Kotoba Blocks), on top of the app's lists (data/words.js, verbs, adjectives).
// [word, reading, meaning]. 2–5 characters each, everyday vocabulary.

export const KATAKANA_WORDS = [
  // food and drinks
  ['パン', 'ぱん', 'bread'], ['ピザ', 'ぴざ', 'pizza'], ['パスタ', 'ぱすた', 'pasta'], ['カレー', 'かれー', 'curry'],
  ['サラダ', 'さらだ', 'salad'], ['スープ', 'すーぷ', 'soup'], ['ステーキ', 'すてーき', 'steak'], ['ハム', 'はむ', 'ham'],
  ['チーズ', 'ちーず', 'cheese'], ['バター', 'ばたー', 'butter'], ['ジャム', 'じゃむ', 'jam'], ['トマト', 'とまと', 'tomato'],
  ['レモン', 'れもん', 'lemon'], ['メロン', 'めろん', 'melon'], ['バナナ', 'ばなな', 'banana'], ['イチゴ', 'いちご', 'strawberry'],
  ['キウイ', 'きうい', 'kiwi'], ['オレンジ', 'おれんじ', 'orange'], ['ワイン', 'わいん', 'wine'], ['コーラ', 'こーら', 'cola'],
  ['ソーダ', 'そーだ', 'soda'], ['ココア', 'ここあ', 'cocoa'], ['ドーナツ', 'どーなつ', 'donut'], ['クッキー', 'くっきー', 'cookie'],
  ['ガム', 'がむ', 'chewing gum'], ['アメ', 'あめ', 'candy'], ['ソース', 'そーす', 'sauce'], ['スシ', 'すし', 'sushi'],
  // things
  ['ペン', 'ぺん', 'pen'], ['ノート', 'のーと', 'notebook'], ['テーブル', 'てーぶる', 'table'], ['ベッド', 'べっど', 'bed'],
  ['ソファ', 'そふぁ', 'sofa'], ['ランプ', 'らんぷ', 'lamp'], ['カップ', 'かっぷ', 'cup'], ['グラス', 'ぐらす', 'glass'],
  ['ナイフ', 'ないふ', 'knife'], ['フォーク', 'ふぉーく', 'fork'], ['スプーン', 'すぷーん', 'spoon'], ['ボール', 'ぼーる', 'ball'],
  ['カバン', 'かばん', 'bag'], ['シャツ', 'しゃつ', 'shirt'], ['ズボン', 'ずぼん', 'trousers'], ['スカート', 'すかーと', 'skirt'],
  ['コート', 'こーと', 'coat'], ['セーター', 'せーたー', 'sweater'], ['ネクタイ', 'ねくたい', 'necktie'], ['ベルト', 'べると', 'belt'],
  ['メガネ', 'めがね', 'glasses'], ['マスク', 'ますく', 'mask'], ['タオル', 'たおる', 'towel'], ['ハサミ', 'はさみ', 'scissors'],
  ['ラジオ', 'らじお', 'radio'], ['ゲーム', 'げーむ', 'game'], ['カメラ', 'かめら', 'camera'], ['テレビ', 'てれび', 'TV'],
  ['メール', 'めーる', 'email'], ['ペット', 'ぺっと', 'pet'], ['ギター', 'ぎたー', 'guitar'], ['ドラム', 'どらむ', 'drum'],
  ['ピアノ', 'ぴあの', 'piano'], ['マンガ', 'まんが', 'manga'], ['アニメ', 'あにめ', 'anime'], ['カード', 'かーど', 'card'],
  ['チケット', 'ちけっと', 'ticket'], ['ポスト', 'ぽすと', 'mailbox'], ['キー', 'きー', 'key'], ['ロボット', 'ろぼっと', 'robot'],
  // places and transport
  ['ホテル', 'ほてる', 'hotel'], ['デパート', 'でぱーと', 'department store'], ['スーパー', 'すーぱー', 'supermarket'],
  ['コンビニ', 'こんびに', 'convenience store'], ['カフェ', 'かふぇ', 'cafe'], ['プール', 'ぷーる', 'swimming pool'],
  ['ビル', 'びる', 'building'], ['トイレ', 'といれ', 'toilet'], ['ドア', 'どあ', 'door'], ['エレベーター', 'えれべーたー', 'elevator'],
  ['バス', 'ばす', 'bus'], ['タクシー', 'たくしー', 'taxi'], ['トラック', 'とらっく', 'truck'], ['ボート', 'ぼーと', 'boat'],
  ['バイク', 'ばいく', 'motorbike'], ['ヘリ', 'へり', 'helicopter'], ['ホーム', 'ほーむ', 'platform'], ['クラス', 'くらす', 'class'],
  ['パリ', 'ぱり', 'Paris'], ['ローマ', 'ろーま', 'Rome'], ['ペルー', 'ぺるー', 'Peru'], ['ドイツ', 'どいつ', 'Germany'],
  ['タイ', 'たい', 'Thailand'], ['インド', 'いんど', 'India'], ['ロシア', 'ろしあ', 'Russia'], ['カナダ', 'かなだ', 'Canada'],
  ['ブラジル', 'ぶらじる', 'Brazil'], ['メキシコ', 'めきしこ', 'Mexico'], ['スペイン', 'すぺいん', 'Spain'], ['チリ', 'ちり', 'Chile'],
  // sports, hobbies, people
  ['テニス', 'てにす', 'tennis'], ['ゴルフ', 'ごるふ', 'golf'], ['スキー', 'すきー', 'skiing'], ['ダンス', 'だんす', 'dance'],
  ['サッカー', 'さっかー', 'soccer'], ['ラグビー', 'らぐびー', 'rugby'], ['ヨガ', 'よが', 'yoga'], ['ジム', 'じむ', 'gym'],
  ['チーム', 'ちーむ', 'team'], ['ゴール', 'ごーる', 'goal'], ['クイズ', 'くいず', 'quiz'], ['パズル', 'ぱずる', 'puzzle'],
  ['パーティー', 'ぱーてぃー', 'party'], ['デート', 'でーと', 'date'], ['ニュース', 'にゅーす', 'news'], ['メモ', 'めも', 'memo'],
  ['ママ', 'まま', 'mom'], ['パパ', 'ぱぱ', 'dad'], ['プロ', 'ぷろ', 'professional'], ['ファン', 'ふぁん', 'fan'],
  ['ライオン', 'らいおん', 'lion'], ['パンダ', 'ぱんだ', 'panda'], ['ゴリラ', 'ごりら', 'gorilla'], ['コアラ', 'こあら', 'koala'],
  ['ペンギン', 'ぺんぎん', 'penguin'], ['イルカ', 'いるか', 'dolphin'], ['ウサギ', 'うさぎ', 'rabbit'], ['キリン', 'きりん', 'giraffe'],
  ['ピンク', 'ぴんく', 'pink'], ['グレー', 'ぐれー', 'grey'], ['ブルー', 'ぶるー', 'blue'], ['レッド', 'れっど', 'red'],
];

export const KANJI_WORDS = [
  // school and work
  ['学校', 'がっこう', 'school'], ['先生', 'せんせい', 'teacher'], ['学生', 'がくせい', 'student'], ['大学', 'だいがく', 'university'],
  ['教室', 'きょうしつ', 'classroom'], ['宿題', 'しゅくだい', 'homework'], ['勉強', 'べんきょう', 'study'], ['試験', 'しけん', 'exam'],
  ['会社', 'かいしゃ', 'company'], ['社員', 'しゃいん', 'employee'], ['仕事', 'しごと', 'work'], ['会議', 'かいぎ', 'meeting'],
  ['医者', 'いしゃ', 'doctor'], ['店員', 'てんいん', 'shop clerk'], ['銀行', 'ぎんこう', 'bank'], ['郵便', 'ゆうびん', 'mail'],
  // time
  ['今日', 'きょう', 'today'], ['明日', 'あした', 'tomorrow'], ['昨日', 'きのう', 'yesterday'], ['毎日', 'まいにち', 'every day'],
  ['今年', 'ことし', 'this year'], ['来年', 'らいねん', 'next year'], ['去年', 'きょねん', 'last year'], ['毎週', 'まいしゅう', 'every week'],
  ['午前', 'ごぜん', 'morning, AM'], ['午後', 'ごご', 'afternoon, PM'], ['時間', 'じかん', 'time'], ['時計', 'とけい', 'clock'],
  ['週末', 'しゅうまつ', 'weekend'], ['夜中', 'よなか', 'middle of the night'], ['今晩', 'こんばん', 'tonight'], ['毎朝', 'まいあさ', 'every morning'],
  // people and body
  ['家族', 'かぞく', 'family'], ['友達', 'ともだち', 'friend'], ['両親', 'りょうしん', 'parents'], ['兄弟', 'きょうだい', 'siblings'],
  ['子供', 'こども', 'child'], ['大人', 'おとな', 'adult'], ['男性', 'だんせい', 'man'], ['女性', 'じょせい', 'woman'],
  ['名前', 'なまえ', 'name'], ['自分', 'じぶん', 'oneself'], ['一人', 'ひとり', 'one person, alone'], ['二人', 'ふたり', 'two people'],
  ['元気', 'げんき', 'healthy, well'], ['病気', 'びょうき', 'illness'], ['気分', 'きぶん', 'mood'], ['大切', 'たいせつ', 'important'],
  // places and transport
  ['電車', 'でんしゃ', 'train'], ['自転車', 'じてんしゃ', 'bicycle'], ['駅前', 'えきまえ', 'in front of the station'], ['空港', 'くうこう', 'airport'],
  ['病院', 'びょういん', 'hospital'], ['図書館', 'としょかん', 'library'], ['公園', 'こうえん', 'park'], ['神社', 'じんじゃ', 'shrine'],
  ['日本', 'にほん', 'Japan'], ['東京', 'とうきょう', 'Tokyo'], ['京都', 'きょうと', 'Kyoto'], ['大阪', 'おおさか', 'Osaka'],
  ['中国', 'ちゅうごく', 'China'], ['韓国', 'かんこく', 'Korea'], ['外国', 'がいこく', 'foreign country'], ['旅行', 'りょこう', 'trip'],
  ['道路', 'どうろ', 'road'], ['入口', 'いりぐち', 'entrance'], ['出口', 'でぐち', 'exit'], ['近所', 'きんじょ', 'neighborhood'],
  // nature and weather
  ['天気', 'てんき', 'weather'], ['雨天', 'うてん', 'rainy weather'], ['青空', 'あおぞら', 'blue sky'], ['火山', 'かざん', 'volcano'],
  ['山川', 'やまかわ', 'mountains and rivers'], ['花火', 'はなび', 'fireworks'], ['金魚', 'きんぎょ', 'goldfish'], ['動物', 'どうぶつ', 'animal'],
  ['自然', 'しぜん', 'nature'], ['地震', 'じしん', 'earthquake'], ['台風', 'たいふう', 'typhoon'], ['温泉', 'おんせん', 'hot spring'],
  // food and things
  ['料理', 'りょうり', 'cooking, dish'], ['牛肉', 'ぎゅうにく', 'beef'], ['牛乳', 'ぎゅうにゅう', 'milk'], ['野菜', 'やさい', 'vegetable'],
  ['果物', 'くだもの', 'fruit'], ['朝食', 'ちょうしょく', 'breakfast'], ['夕食', 'ゆうしょく', 'dinner'], ['お茶', 'おちゃ', 'tea'],
  ['電話', 'でんわ', 'telephone'], ['映画', 'えいが', 'movie'], ['音楽', 'おんがく', 'music'], ['写真', 'しゃしん', 'photo'],
  ['新聞', 'しんぶん', 'newspaper'], ['手紙', 'てがみ', 'letter'], ['辞書', 'じしょ', 'dictionary'], ['漢字', 'かんじ', 'kanji'],
  ['日本語', 'にほんご', 'Japanese'], ['英語', 'えいご', 'English'], ['言葉', 'ことば', 'word'], ['意味', 'いみ', 'meaning'],
  ['電気', 'でんき', 'electricity'], ['車道', 'しゃどう', 'roadway'], ['本屋', 'ほんや', 'bookstore'], ['花屋', 'はなや', 'flower shop'],
  // numbers and money
  ['一番', 'いちばん', 'number one, best'], ['半分', 'はんぶん', 'half'], ['千円', 'せんえん', '1000 yen'], ['百円', 'ひゃくえん', '100 yen'],
  ['大小', 'だいしょう', 'large and small'], ['上手', 'じょうず', 'skillful'], ['下手', 'へた', 'unskillful'], ['有名', 'ゆうめい', 'famous'],
  ['安心', 'あんしん', 'relief'], ['心配', 'しんぱい', 'worry'], ['大丈夫', 'だいじょうぶ', 'all right'], ['本当', 'ほんとう', 'truth'],
];
