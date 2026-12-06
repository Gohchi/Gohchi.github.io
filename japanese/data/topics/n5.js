// JLPT N5 topics.
// Shape of a "standard" topic (all fields except id/title/content are optional):
// {
//   id, title: 'English — 日本語', subtitle, summary, JLPT_level, tags: [category, ...subjects],
//   content: [{ heading, text, pattern, example: 'jp (en) | jp (en)', notes,
//               mistakes: [{ wrong, right, why }] }],
//   sources: [{ title, url }],
// }
const standard = { type: 'standard', JLPT_level: 'N5' };

export const n5 = [
  // ---------------------------------------------------------------- particles
  {
    ...standard,
    id: 'wa-vs-ga',
    tags: ['grammar', 'particles'],
    title: 'は vs が',
    subtitle: 'は marks the topic (what we are talking about). が marks the subject (who or what does it), often new or important information.',
    summary: 'は = "as for X…" (context, contrast). が = "X is the one that…" (new info, focus).',
    content: [
      {
        heading: 'は — topic marker',
        text: 'は (read わ) sets the topic of the sentence: "as for X, …". The rest of the sentence says something about it. Use it for things both people already know about.',
        pattern: 'Topic + は + comment',
        example: '私は学生です。 (I am a student.) | 今日は暑いです。 (It is hot today.) | 日本語は面白いです。 (Japanese is interesting.)',
      },
      {
        heading: 'が — subject marker',
        text: 'が points at the subject and puts the focus on it. It is used when the subject is new information, or when it answers "who / what?".',
        pattern: 'Subject + が + predicate',
        example: '誰が来ましたか。 (Who came?) | 田中さんが来ました。 (Tanaka came.) | あ、雨が降っています。 (Oh, it is raining.)',
      },
      {
        heading: 'Question words always take が',
        text: 'Question words (誰, 何, どれ, どこ) cannot be the topic, because they are unknown. They take が, and so does the answer.',
        example: 'どれがいいですか。 (Which one is good?) | これがいいです。 (This one is good.)',
        mistakes: [
          { wrong: '誰は来ましたか。', right: '誰が来ましたか。', why: 'An unknown thing cannot be the topic.' },
        ],
      },
      {
        heading: 'Contrast with は',
        text: 'は can also contrast two things: "X is…, but Y is…". In negative sentences は often appears for this reason.',
        example: '肉は食べますが、魚は食べません。 (I eat meat, but I don’t eat fish.) | お酒は飲みません。 (Alcohol, I don’t drink.)',
      },
      {
        heading: 'Fixed patterns with が',
        text: 'Some predicates express likes, skills, wants and possession, and the thing liked/wanted/had takes が: 好き, 嫌い, 上手, 下手, 分かる, ある, いる, ほしい.',
        pattern: 'Person は + thing が + 好き／分かる／ある',
        example: '私は猫が好きです。 (I like cats.) | 姉は料理が上手です。 (My older sister is good at cooking.) | 日本語が分かりますか。 (Do you understand Japanese?)',
        notes: 'Both particles can appear in one sentence: は gives the topic (the person), が marks the object of liking.',
      },
    ],
    sources: [
      { title: 'Tae Kim — The topic and identifier particles', url: 'https://guidetojapanese.org/learn/grammar/particlesintro' },
    ],
  },
  {
    ...standard,
    id: 'basic-particles',
    tags: ['grammar', 'particles'],
    title: 'Core particles — を・に・で・へ',
    subtitle: 'The four particles that tell you what is affected, where something goes or exists, and where or how an action happens.',
    summary: 'を = object · に = destination / time / existence spot · で = place of action / means · へ = direction.',
    content: [
      {
        heading: 'を — direct object',
        text: 'を (read お) marks the thing an action is done to. It also marks a place you move through or leave.',
        pattern: 'Object + を + verb',
        example: 'パンを食べます。 (I eat bread.) | 本を読みます。 (I read a book.) | 公園を散歩します。 (I take a walk through the park.)',
      },
      {
        heading: 'に — target point',
        text: 'に marks a point: the destination of movement, a specific time (with numbers / days), where something exists, or the person who receives something.',
        example: '学校に行きます。 (I go to school.) | 七時に起きます。 (I get up at seven.) | 部屋に猫がいます。 (There is a cat in the room.) | 友達に手紙を書きます。 (I write a letter to a friend.)',
        notes: 'Relative time words like 今日, 明日, 毎日 do NOT take に: 明日行きます, not 明日に行きます.',
      },
      {
        heading: 'で — place of action / means',
        text: 'で marks where an action takes place, and the tool, method or language used to do it.',
        example: '図書館で勉強します。 (I study at the library.) | バスで行きます。 (I go by bus.) | 日本語で話します。 (I speak in Japanese.) | 箸で食べます。 (I eat with chopsticks.)',
      },
      {
        heading: 'に vs で for places',
        text: 'Both translate as "at / in". に is for where something IS (いる, ある, 住む). で is for where something HAPPENS (an action).',
        example: '東京に住んでいます。 (I live in Tokyo.) | 東京で働いています。 (I work in Tokyo.)',
        mistakes: [
          { wrong: '図書館に勉強します。', right: '図書館で勉強します。', why: 'Studying is an action, so the place takes で.' },
          { wrong: '公園で猫がいます。', right: '公園に猫がいます。', why: 'いる/ある show existence, so the place takes に.' },
        ],
      },
      {
        heading: 'へ — direction',
        text: 'へ (read え) marks the direction of movement: "towards". With movement verbs it is almost interchangeable with に; へ focuses on the direction, に on the arrival point.',
        example: '日本へ行きます。 (I go to Japan.) | 家へ帰ります。 (I go home.)',
      },
    ],
    sources: [
      { title: 'Tae Kim — Particles used with verbs', url: 'https://guidetojapanese.org/learn/grammar/verbparticles' },
    ],
  },
  {
    ...standard,
    id: 'also-too',
    tags: ['grammar', 'particles'],
    title: 'Also / Too — も',
    subtitle: 'も means "also / too". It replaces は, が and を, and adds emphasis after numbers.',
    summary: 'X も = "X too". After an amount: "as many / as much as…".',
    content: [
      {
        heading: 'も — also / too',
        text: 'も replaces は, が or を when the same thing applies to one more person or thing. Other particles (に, で, へ) stay and も is added after them.',
        pattern: 'Noun + も (replaces は／が／を) · Noun + に／で + も',
        example: '私は学生です。田中さんも学生です。 (I am a student. Tanaka is a student too.) | コーヒーも飲みます。 (I drink coffee too.) | 京都にも行きました。 (I went to Kyoto too.)',
        mistakes: [
          { wrong: '田中さんはも学生です。', right: '田中さんも学生です。', why: 'も replaces は, it does not stack on top of it.' },
        ],
      },
      {
        heading: 'Both / neither — X も Y も',
        text: 'Repeating も means "both X and Y" in positive sentences and "neither X nor Y" in negative ones.',
        example: '犬も猫も好きです。 (I like both dogs and cats.) | 肉も魚も食べません。 (I eat neither meat nor fish.)',
      },
      {
        heading: 'Question word + も + negative',
        text: 'With a question word and a negative verb, も means "nothing / nobody / nowhere".',
        example: '何も食べませんでした。 (I didn’t eat anything.) | 誰もいません。 (There is nobody.) | どこにも行きません。 (I am not going anywhere.)',
      },
      {
        heading: 'Amount + も — as many as',
        text: 'After a number or amount, も emphasizes that it feels like a lot.',
        example: '三時間も待ちました。 (I waited for as long as three hours.) | ケーキを五つも食べました。 (I ate a whole five pieces of cake.)',
      },
    ],
  },
  {
    ...standard,
    id: 'from-to',
    tags: ['grammar', 'particles', 'time'],
    title: 'From... to... — から・まで',
    subtitle: 'から marks a starting point and まで an end point, for time, places or ranges.',
    summary: 'A から B まで = from A to/until B.',
    content: [
      {
        heading: 'から — from',
        text: 'から marks where or when something starts.',
        pattern: 'Time／Place + から',
        example: '九時から働きます。 (I work from 9 o’clock.) | 駅から歩きます。 (I walk from the station.)',
      },
      {
        heading: 'まで — until / up to',
        text: 'まで marks where or when something ends.',
        pattern: 'Time／Place + まで',
        example: '五時まで働きます。 (I work until 5 o’clock.) | 駅まで歩きます。 (I walk as far as the station.)',
      },
      {
        heading: '～から～まで — from... to...',
        text: 'Combine both for a full range.',
        example: '九時から五時まで働きます。 (I work from 9 to 5.) | 東京から大阪まで新幹線で行きます。 (I go from Tokyo to Osaka by shinkansen.) | 月曜日から金曜日まで学校があります。 (I have school from Monday to Friday.)',
      },
      {
        heading: 'までに — by (deadline)',
        text: 'まで = the action continues until that point. までに = the action happens at some point before that deadline.',
        example: '五時まで待ちます。 (I will wait until five.) | 五時までに来てください。 (Please come by five.)',
        mistakes: [
          { wrong: '金曜日まで宿題を出します。', right: '金曜日までに宿題を出します。', why: 'Handing in is a one-time action with a deadline → までに.' },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- verbs
  {
    ...standard,
    id: 'te-form',
    tags: ['grammar', 'verbs', 'conjugation'],
    title: 'て-form & ～てください',
    subtitle: 'The て-form links actions together and builds many patterns. ～てください is the polite way to ask someone to do something.',
    summary: 'V-て + ください = "please do V". V-て, V-て… = "do A, and then B".',
    content: [
      {
        heading: 'Making the て-form',
        text: 'Ichidan (る-verbs): drop る, add て. Godan verbs change by their last kana: う・つ・る → って · む・ぶ・ぬ → んで · く → いて · ぐ → いで · す → して. Irregular: する → して, 来る → きて, 行く → いって.',
        example: '食べる → 食べて (eat) | 買う → 買って (buy) | 飲む → 飲んで (drink) | 書く → 書いて (write) | 話す → 話して (speak) | 行く → 行って (go)',
        notes: '行く is the one exception in its group: 行いて is wrong.',
      },
      {
        heading: '～てください — please do…',
        text: 'Add ください to the て-form to make a polite request.',
        pattern: 'V-て + ください',
        example: 'ちょっと待ってください。 (Please wait a moment.) | ここに名前を書いてください。 (Please write your name here.) | ゆっくり話してください。 (Please speak slowly.)',
      },
      {
        heading: 'Linking actions — and then',
        text: 'Several て-forms in a row describe actions in order. The tense comes from the last verb only.',
        example: '朝起きて、顔を洗って、ご飯を食べます。 (I get up, wash my face, and eat breakfast.) | 家に帰って、寝ました。 (I went home and slept.)',
      },
      {
        heading: '～ています — ongoing action / state',
        text: 'て-form + いる shows an action in progress, a habit, or a resulting state.',
        pattern: 'V-て + います',
        example: '今、本を読んでいます。 (I am reading a book now.) | 東京に住んでいます。 (I live in Tokyo.) | 結婚しています。 (I am married.)',
      },
    ],
    sources: [
      { title: 'Tae Kim — Using the te-form', url: 'https://guidetojapanese.org/learn/grammar/teform' },
    ],
  },
  {
    ...standard,
    id: 'tai-want',
    tags: ['grammar', 'verbs', 'desire'],
    title: 'Want to do — ～たい',
    subtitle: '～たい attaches to the verb stem to say what you want to do. It conjugates like an い-adjective.',
    summary: 'V-stem + たい = want to V. For things (nouns), use ほしい.',
    content: [
      {
        heading: 'Forming ～たい',
        text: 'Take the ます-stem (the part before ます) and add たい.',
        pattern: 'V-stem + たい',
        example: '食べます → 食べたい (want to eat) | 行きます → 行きたい (want to go) | 日本に行きたいです。 (I want to go to Japan.)',
      },
      {
        heading: 'Conjugates like an い-adjective',
        text: 'たい → たくない (don’t want) · たかった (wanted) · たくなかった (didn’t want).',
        example: '今日は何もしたくないです。 (I don’t want to do anything today.) | 子供の時、先生になりたかったです。 (As a kid, I wanted to be a teacher.)',
      },
      {
        heading: 'The object can take が or を',
        text: 'With たい the object may take が instead of を, which puts a bit more focus on the thing wanted.',
        example: '水が飲みたい。 (I want to drink water.) | 水を飲みたい。 (I want to drink water.)',
      },
      {
        heading: 'Wanting things — ほしい',
        text: 'たい is for actions. For wanting a thing, use Noun + が + ほしい.',
        example: '新しいパソコンがほしいです。 (I want a new computer.)',
        mistakes: [
          { wrong: '車がたいです。', right: '車がほしいです。', why: 'たい attaches to verbs only.' },
        ],
      },
      {
        heading: 'Other people’s wishes',
        text: '～たい describes your own feelings. For a third person, Japanese uses ～たがっている or adds そうです／と言っています.',
        example: '弟はゲームをしたがっています。 (My younger brother wants to play games.)',
        notes: 'Asking a superior "～たいですか" can sound too direct; use ～ませんか or いかがですか instead.',
      },
    ],
  },
  {
    ...standard,
    id: 'invitations',
    tags: ['grammar', 'verbs', 'conversation'],
    title: 'Let’s / Shall we — ～ましょう・～ませんか',
    subtitle: 'Polite ways to suggest, invite and offer using the ます-stem.',
    summary: '～ませんか = soft invitation. ～ましょう = "let’s". ～ましょうか = "shall I / shall we?"',
    content: [
      {
        heading: '～ませんか — won’t you…?',
        text: 'A negative question is the most polite way to invite someone; it leaves room to say no.',
        pattern: 'V-stem + ませんか',
        example: '一緒に映画を見ませんか。 (Would you like to watch a movie together?) | コーヒーを飲みませんか。 (How about some coffee?)',
      },
      {
        heading: '～ましょう — let’s…',
        text: 'Used to suggest doing something together, or to accept an invitation.',
        pattern: 'V-stem + ましょう',
        example: 'ええ、見ましょう。 (Yes, let’s watch it.) | 始めましょう。 (Let’s begin.)',
      },
      {
        heading: '～ましょうか — shall I / shall we?',
        text: 'Offers help or asks for agreement.',
        example: '窓を開けましょうか。 (Shall I open the window?) | どこで会いましょうか。 (Where shall we meet?)',
      },
      {
        heading: 'Casual versions',
        text: 'Among friends: ～ない？ for invitations, volitional form (～よう／～おう) for "let’s".',
        example: '一緒に行かない？ (Wanna go together?) | 行こう！ (Let’s go!) | 食べよう。 (Let’s eat.)',
      },
    ],
  },
  {
    ...standard,
    id: 'existence',
    tags: ['grammar', 'verbs'],
    title: 'Existence — います・あります',
    subtitle: 'Both mean "there is / to be (somewhere)". いる is for living things, ある for everything else.',
    summary: 'People & animals → います. Objects, plants, places, events → あります.',
    content: [
      {
        heading: 'います — living things',
        text: 'Use いる for people and animals — things that move on their own.',
        example: '猫がいます。 (There is a cat.) | 教室に先生がいます。 (The teacher is in the classroom.)',
      },
      {
        heading: 'あります — non-living things',
        text: 'Use ある for objects, plants, buildings and also events and plans.',
        example: '机の上に本があります。 (There is a book on the desk.) | 明日テストがあります。 (I have a test tomorrow.) | 時間がありません。 (I don’t have time.)',
        notes: 'Plants use ある even though they are alive: 庭に木があります。',
      },
      {
        heading: 'Place に Thing が います／あります',
        text: 'To say what exists in a place, the place takes に and the thing takes が.',
        pattern: 'Place + に + Thing + が + います／あります',
        example: '部屋に猫がいます。 (There is a cat in the room.) | 駅の近くに銀行があります。 (There is a bank near the station.)',
      },
      {
        heading: 'Thing は Place に います／あります',
        text: 'To say where a known thing is, make it the topic with は.',
        pattern: 'Thing + は + Place + に + います／あります',
        example: '猫はどこにいますか。 (Where is the cat?) | 猫は部屋にいます。 (The cat is in the room.)',
      },
      {
        heading: 'Having — いる／ある',
        text: 'These verbs also express having family members (いる) or things (ある).',
        example: '兄弟がいますか。 (Do you have siblings?) | 車があります。 (I have a car.)',
        mistakes: [
          { wrong: '友達があります。', right: '友達がいます。', why: 'Friends are people → いる.' },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- adjectives / adverbs
  {
    ...standard,
    id: 'adjective-types',
    tags: ['grammar', 'adjectives', 'conjugation'],
    title: 'い-adjectives vs な-adjectives',
    subtitle: 'Japanese has two kinds of adjectives, and they conjugate differently.',
    summary: 'い-adj conjugate themselves (高い → 高くない). な-adj work like nouns (静か → 静かじゃない).',
    content: [
      {
        heading: 'Before a noun',
        text: 'い-adjectives attach directly. な-adjectives need な.',
        example: '高い山 (a tall mountain) | 静かな町 (a quiet town) | きれいな花 (a pretty flower)',
      },
      {
        heading: 'Negative and past',
        text: 'い-adj: drop い → くない / かった / くなかった. な-adj: add じゃない / だった / じゃなかった (or ではありません etc.).',
        example: '高い → 高くない → 高かった → 高くなかった (expensive) | 静か → 静かじゃない → 静かだった → 静かじゃなかった (quiet)',
      },
      {
        heading: 'Traps: きれい, 嫌い, 有名',
        text: 'Some な-adjectives end in い, so they look like い-adjectives. They still take な and じゃない.',
        example: 'きれいな部屋 (a clean room) | 嫌いな食べ物 (a food I dislike) | 有名な人 (a famous person)',
        mistakes: [
          { wrong: 'きれくない', right: 'きれいじゃない', why: 'きれい is a な-adjective.' },
        ],
      },
      {
        heading: 'Linking adjectives — くて / で',
        text: 'To say "A and B": い-adj → くて, な-adj → で.',
        example: 'この店は安くておいしいです。 (This shop is cheap and tasty.) | 彼は親切で面白い人です。 (He is a kind and funny person.)',
      },
      {
        heading: 'Irregular いい',
        text: 'いい (good) conjugates from its older form よい: よくない, よかった, よくて.',
        example: 'このカメラはよくないです。 (This camera is not good.) | 昨日は天気がよかったです。 (The weather was good yesterday.)',
        notes: 'Practice both types in the Adjectives section of the app.',
      },
    ],
  },
  {
    ...standard,
    id: 'good',
    tags: ['grammar', 'adjectives'],
    title: 'Good — いい',
    subtitle: 'いい means "good / fine / OK". It is the most common adjective and the only irregular one.',
    summary: 'Dictionary form いい, but every conjugation uses よ-: よくない, よかった, よくて.',
    content: [
      {
        heading: 'いい — good',
        text: 'いい describes people, things, situations and the weather.',
        example: 'この本はいいです。 (This book is good.) | いい人ですね。 (He/She is a nice person.) | 今日はいい天気です。 (The weather is nice today.)',
      },
      {
        heading: 'Conjugation — よ-',
        text: 'All forms come from よい: よくない (not good), よかった (was good), よくなかった (wasn’t good), よくて (good and…).',
        example: 'これはよくないです。 (This is not good.) | 旅行はよかったです。 (The trip was good.)',
        mistakes: [
          { wrong: 'いくない／いかった', right: 'よくない／よかった', why: 'いい conjugates from よい.' },
        ],
      },
      {
        heading: 'Permission and "it’s fine"',
        text: '～てもいい asks or gives permission. いいです alone can mean "no thanks" depending on tone.',
        example: '写真を撮ってもいいですか。 (May I take a photo?) | 袋はいいです。 (I don’t need a bag, thanks.)',
      },
      {
        heading: 'Compounds — かっこいい',
        text: 'Words that end in いい follow the same rule.',
        example: 'かっこいい → かっこよくない (cool → not cool) | 頭がいい → 頭がよかった (smart → was smart)',
      },
    ],
  },
  {
    ...standard,
    id: 'adverbs',
    tags: ['grammar', 'adverbs', 'vocabulary'],
    title: 'Adverbs — 副詞',
    subtitle: '副詞 (ふくし) describe how, how much, how often or when something happens. They do not conjugate.',
    summary: 'Adverbs usually go right before the verb or adjective they describe. Some need a negative verb.',
    content: [
      {
        heading: '副詞とは',
        text: 'An adverb adds detail to a verb, adjective, or another adverb. Japanese adverbs do not conjugate and usually come before what they modify.',
        example: '彼はゆっくり歩きます。 (He walks slowly.) | もっと食べてください。 (Please eat more.)',
      },
      {
        heading: '程度 — Degree',
        text: 'Degree adverbs show how much or how strong something is.',
        example: 'とても暑いです。 (It is very hot.) | 少し寒いです。 (It is a little cold.) | ちょっと高いですね。 (It is a bit expensive.)',
      },
      {
        heading: '頻度 — Frequency',
        text: 'From most to least often: いつも → よく → 時々 → たまに → あまり～ない → 全然～ない.',
        example: 'いつもバスで学校へ行きます。 (I always go to school by bus.) | よく映画を見ます。 (I often watch movies.) | 時々料理をします。 (I sometimes cook.)',
      },
      {
        heading: '時間 — Time',
        text: 'Time adverbs show when or at what stage something happens.',
        example: 'もう食べました。 (I have already eaten.) | まだ食べていません。 (I haven’t eaten yet.) | すぐ行きます。 (I’m going right away.)',
        notes: 'まだ + negative ～ていません = "not yet". まだ + positive = "still": まだ寝ています (still sleeping).',
      },
      {
        heading: '様態 — Manner',
        text: 'Manner adverbs describe how an action is done. い-adjectives become adverbs with く, な-adjectives with に.',
        pattern: '早い → 早く · 静か → 静かに',
        example: '早く起きました。 (I got up early.) | 静かにドアを閉めます。 (I close the door quietly.) | きれいに書いてください。 (Please write neatly.)',
      },
      {
        heading: 'Adverbs that need a negative',
        text: 'あまり and 全然 are used with negative forms: "not much", "not at all".',
        example: 'あまり食べません。 (I don’t eat much.) | 全然分かりません。 (I don’t understand at all.)',
        mistakes: [
          { wrong: 'あまり好きです。', right: 'あまり好きじゃないです。', why: 'あまり needs a negative.' },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- demonstratives / conversation
  {
    ...standard,
    id: 'kosoado',
    tags: ['grammar', 'demonstratives'],
    title: 'KOSOADO — こそあど',
    subtitle: 'こ (near me), そ (near you), あ (far from both), ど (which?) — the system behind "this / that / that over there / which".',
    summary: 'こ = near speaker · そ = near listener · あ = away from both · ど = question.',
    content: [
      {
        heading: 'これ・それ・あれ・どれ — things',
        text: 'Pronouns: they stand alone, without a noun after them.',
        example: 'これをください。 (Please give me this.) | それは高いですね。 (That is expensive.) | あれは何ですか。 (What is that over there?) | どれが好きですか。 (Which one do you like?)',
      },
      {
        heading: 'この・その・あの・どの + noun',
        text: 'The の forms must be followed by a noun.',
        pattern: 'この／その／あの／どの + Noun',
        example: 'この本は面白いです。 (This book is interesting.) | あの人は誰ですか。 (Who is that person?) | どの電車に乗りますか。 (Which train do you take?)',
        mistakes: [
          { wrong: 'このは私の本です。', right: 'これは私の本です。', why: 'この needs a noun after it.' },
        ],
      },
      {
        heading: 'ここ・そこ・あそこ・どこ — places',
        text: 'Words for "here, there, over there, where". Note that あそこ is irregular.',
        example: 'ここは駅です。 (This is the station.) | そこに座ってください。 (Please sit there.) | あそこにレストランがあります。 (There is a restaurant over there.) | トイレはどこですか。 (Where is the toilet?)',
      },
      {
        heading: 'こちら・そちら・あちら・どちら — polite',
        text: 'Polite words for directions, places and people. どちら is also "which (of two)?".',
        example: 'こちらへどうぞ。 (This way, please.) | こちらは田中さんです。 (This is Mr. Tanaka.) | お国はどちらですか。 (Which country are you from?)',
      },
      {
        heading: 'こっち・そっち・あっち・どっち — casual',
        text: 'Casual spoken versions of the polite set.',
        example: 'こっちに来て。 (Come over here.) | どっちがいい？ (Which one is better?)',
      },
      {
        heading: 'そ- for things just mentioned',
        text: 'In conversation, そ- words refer to something the other person just said, or that only one person knows. あ- words refer to something both people know.',
        example: 'A: 昨日、新しいカフェに行きました。 (Yesterday I went to a new café.) | B: そのカフェはどこですか。 (Where is that café?)',
      },
    ],
  },
  {
    ...standard,
    id: 'grab-attention',
    tags: ['grammar', 'conversation'],
    title: 'Grab someone’s attention',
    subtitle: 'Expressions to call someone, fill a pause, or start talking. The right one depends on how close you are.',
    summary: 'Polite: すみません / あの. Casual: ねえ / あのさ. Starting something: さあ.',
    content: [
      {
        heading: 'すみません — excuse me',
        text: 'The safe way to get a stranger’s or a waiter’s attention.',
        example: 'すみません、駅はどこですか。 (Excuse me, where is the station?) | すみません！注文お願いします。 (Excuse me! I’d like to order.)',
      },
      {
        heading: 'あの / あのう / あのね / あのさ',
        text: 'あの(う) is a soft "um…" before asking something; it sounds hesitant and polite. あのね and あのさ are casual, used with friends and family.',
        example: 'あの、ちょっといいですか。 (Um, do you have a moment?) | あのさ、さっきの話なんだけど… (Hey, about what we were talking about earlier…)',
      },
      {
        heading: 'ねえ / ねぇ / ねー',
        text: 'Casual "hey". Friendly, impatient or whiny depending on tone. Don’t use it with superiors.',
        example: 'ねえ、今何してる？ (Hey, what are you doing right now?) | ねえねえ、聞いて！ (Hey hey, listen!)',
      },
      {
        heading: 'さあ',
        text: 'Used to get people moving: "come on", "alright". Said alone with a falling tone, it can also mean "hmm, I wonder / no idea".',
        example: 'さあ、始めましょう。 (Alright, let’s begin.) | さあ、どうでしょう。 (Hmm, who knows.)',
      },
      {
        heading: 'ちょっと',
        text: 'Said alone with a sharp tone, ちょっと means "hey, wait!" — often a complaint.',
        example: 'ちょっと、待ってよ。 (Hey, wait a second.) | ちょっと！何してるの？ (Hey! What are you doing?)',
      },
      {
        heading: 'ていうか — I mean / actually',
        text: 'Colloquial: corrects or redirects what was just said. Very casual.',
        example: 'ていうか、行きたくない。 (I mean, I don’t really want to go.)',
        notes: 'This is closer to N3-level casual speech; you will hear it a lot in anime and dramas.',
      },
    ],
  },

  // ---------------------------------------------------------------- time
  {
    ...standard,
    id: 'time',
    tags: ['grammar', 'time', 'vocabulary'],
    title: 'Time — 時間',
    subtitle: 'Words to say when something happens, and when to use に with them.',
    summary: 'Clock times and dates take に. Relative words (今日, 明日, 毎日…) don’t.',
    content: [
      {
        heading: 'Relative time words',
        text: 'These are relative to now. They do not take に.',
        example: '今、勉強しています。 (I am studying now.) | 今日は暑いです。 (It is hot today.) | 明日、学校へ行きます。 (I will go to school tomorrow.) | 昨日、映画を見ました。 (I watched a movie yesterday.)',
      },
      {
        heading: 'The 先・今・来 pattern',
        text: 'Last / this / next works the same for week, month and year: 先週・今週・来週 · 先月・今月・来月. Year is the odd one: 去年・今年・来年.',
        example: '来週、日本に行きます。 (I am going to Japan next week.) | 去年、結婚しました。 (I got married last year.)',
      },
      {
        heading: '～時・～分 — hours and minutes',
        text: '時 (じ) follows the hour, 分 (ふん/ぷん) the minutes. 半 means half past.',
        example: '三時です。 (It is three o’clock.) | 七時半に起きます。 (I get up at 7:30.) | 十時十五分です。 (It is 10:15.)',
        notes: 'Watch the irregular ones: 四時 (よじ), 七時 (しちじ), 九時 (くじ); 一分 (いっぷん), 三分 (さんぷん), 十分 (じゅっぷん).',
      },
      {
        heading: 'Time + に',
        text: 'Specific times, dates and days of the week take に.',
        pattern: 'Clock time／date／weekday + に',
        example: '三時に行きます。 (I will go at three.) | 月曜日に会いましょう。 (Let’s meet on Monday.)',
        mistakes: [
          { wrong: '明日に行きます。', right: '明日行きます。', why: '明日 is a relative time word.' },
        ],
      },
      {
        heading: 'Asking the time',
        text: 'Use 何時 (なんじ) for "what time".',
        example: '今、何時ですか。 (What time is it now?) | 何時に寝ますか。 (What time do you go to bed?)',
      },
    ],
  },
  {
    ...standard,
    id: 'am-pm',
    tags: ['grammar', 'time'],
    title: 'AM and PM — 午前・午後',
    subtitle: '午前 (before noon) and 午後 (after noon) go BEFORE the hour, unlike English.',
    summary: '午前 + time = AM, 午後 + time = PM.',
    content: [
      {
        heading: '午前 — AM',
        text: '午前 (ごぜん) means "before noon" and goes before the hour.',
        example: '午前八時に学校へ行きます。 (I go to school at 8 AM.) | 午前中は忙しいです。 (I am busy all morning.)',
      },
      {
        heading: '午後 — PM',
        text: '午後 (ごご) means "after noon". It also means "the afternoon" on its own.',
        example: '午後三時に帰ります。 (I will go home at 3 PM.) | 午後は暇です。 (I am free in the afternoon.)',
      },
      {
        heading: 'More parts of the day',
        text: '朝 (morning) · 昼 (noon / daytime) · 夕方 (early evening) · 夜 (night). 朝 and 夜 can replace 午前／午後 in casual speech.',
        example: '朝七時に起きます。 (I get up at 7 in the morning.) | 夜十一時に寝ます。 (I go to bed at 11 at night.)',
      },
      {
        heading: '24-hour clock',
        text: 'Timetables and schedules often use the 24-hour clock, without 午前／午後.',
        example: '電車は十八時に出ます。 (The train leaves at 18:00.)',
      },
    ],
  },
  {
    ...standard,
    id: 'duration',
    tags: ['grammar', 'time'],
    title: 'Duration — ～間',
    subtitle: 'The suffix 間 (かん) turns a time word into a length of time: "for…".',
    summary: 'Number + time unit + 間 = for that long. No particle needed.',
    content: [
      {
        heading: '～間 — for (a period of time)',
        text: 'Add 間 to a number of hours, days, weeks or years to say how long something lasts. It usually comes right before the verb, without a particle.',
        pattern: 'Number + 時間／日間／週間／年間',
        example: '二日間、日本にいました。 (I was in Japan for two days.) | 一年間、日本語を勉強しました。 (I studied Japanese for one year.)',
      },
      {
        heading: 'Hours — 時間',
        text: '時 is a clock time, 時間 is a duration.',
        example: '三時に寝ました。 (I went to bed at three.) | 三時間寝ました。 (I slept for three hours.)',
        mistakes: [
          { wrong: '二時に勉強しました (meaning: for two hours)', right: '二時間勉強しました。', why: '時 = o’clock, 時間 = hours.' },
        ],
      },
      {
        heading: 'Minutes and months',
        text: 'Minutes (分) and months (か月) usually express duration without 間, though 間 can be added.',
        example: '十分待ちました。 (I waited ten minutes.) | 三か月、日本にいました。 (I was in Japan for three months.)',
        notes: '三月 (さんがつ) = March; 三か月 (さんかげつ) = three months.',
      },
      {
        heading: 'Asking how long',
        text: 'どのくらい or 何時間／何日 ask for a duration.',
        example: 'どのくらいかかりますか。 (How long does it take?) | 毎日何時間寝ますか。 (How many hours do you sleep every day?)',
      },
    ],
  },
  {
    ...standard,
    id: 'ago',
    tags: ['grammar', 'time'],
    title: 'Ago — ～前',
    subtitle: 'After a length of time, 前 means "ago". After a noun with の, it means "before".',
    summary: 'Duration + 前 = …ago (no の). Noun + の前 = before N.',
    content: [
      {
        heading: 'Duration + 前 — ago',
        text: 'When 前 directly follows a length of time, it means "ago". No の is used.',
        pattern: 'Duration + 前',
        example: '十年前、日本に行きました。 (I went to Japan ten years ago.) | 三日前に映画を見ました。 (I watched a movie three days ago.) | 二時間前に帰りました。 (I went home two hours ago.)',
      },
      {
        heading: 'Duration + 後 — later',
        text: 'The opposite: 後 (ご) after a duration means "… later / in …".',
        example: '一時間後に出かけます。 (I will go out in an hour.) | 三年後、また会いましょう。 (Let’s meet again in three years.)',
      },
      {
        heading: 'Compare with の前',
        text: 'With a noun + の, 前 means "before" (time) or "in front of" (place).',
        example: '食事の前に手を洗います。 (I wash my hands before eating.) | 駅の前で待っています。 (I am waiting in front of the station.)',
        mistakes: [
          { wrong: '三年の前に', right: '三年前に', why: 'With a duration, 前 attaches directly.' },
        ],
      },
    ],
  },
  {
    ...standard,
    id: 'location',
    tags: ['grammar', 'particles', 'location'],
    title: 'Location — 場所',
    subtitle: 'Position words go after "Noun + の": 机の上 (on the desk), 駅の前 (in front of the station).',
    summary: 'Noun + の + position word + に／で.',
    content: [
      {
        heading: 'The pattern',
        text: 'The reference noun comes first, then の, then the position word. Add に for existence and で for actions.',
        pattern: 'Noun + の + 上／下／前／後ろ／中… + に／で',
        example: '机の上に本があります。 (There is a book on the desk.) | 駅の前で待ちます。 (I will wait in front of the station.)',
      },
      {
        heading: '上・下 — on / under',
        text: '上 (うえ) = on, above. 下 (した) = under, below.',
        example: 'テーブルの上にりんごがあります。 (There is an apple on the table.) | 椅子の下に猫がいます。 (There is a cat under the chair.)',
      },
      {
        heading: '前・後ろ — in front / behind',
        text: '前 (まえ) = in front of. 後ろ (うしろ) = behind.',
        example: '学校の前にコンビニがあります。 (There is a convenience store in front of the school.) | ドアの後ろに傘があります。 (There is an umbrella behind the door.)',
        notes: '後 read あと means "after" (time): 学校の後で (after school). For places, use 後ろ (うしろ).',
      },
      {
        heading: '中・外 — inside / outside',
        text: '中 (なか) = inside. 外 (そと) = outside.',
        example: '箱の中に猫がいます。 (There is a cat inside the box.) | 外で遊びましょう。 (Let’s play outside.)',
      },
      {
        heading: '右・左・隣・近く・間',
        text: '右 (みぎ) right · 左 (ひだり) left · 隣 (となり) right next to · 近く (ちかく) near · 間 (あいだ) between.',
        example: '銀行の隣に郵便局があります。 (There is a post office next to the bank.) | 駅の近くに住んでいます。 (I live near the station.) | 銀行と花屋の間にカフェがあります。 (There is a café between the bank and the flower shop.)',
        notes: 'Practice these in the Location section of the app.',
      },
    ],
  },

  // ---------------------------------------------------------------- people / kanji
  {
    ...standard,
    id: 'family-terms',
    tags: ['vocabulary', 'family', 'politeness'],
    title: 'Family — 家族',
    subtitle: 'Japanese uses different words for your own family (humble) and for someone else’s family (polite).',
    summary: 'Talking about my mother → 母. Your mother, or calling my own mother → お母さん.',
    content: [
      {
        heading: 'My family vs your family',
        text: 'When talking to others about your own family, use the plain words. For someone else’s family, use the polite words with お～さん.',
        example: '母は先生です。 (My mother is a teacher.) | お母さんはお元気ですか。 (How is your mother?)',
        mistakes: [
          { wrong: '私のお母さんは先生です。 (to a stranger)', right: '私の母は先生です。', why: 'Your own family is humble → 母.' },
        ],
      },
      {
        heading: 'Parents',
        text: 'Mine → yours: 父 → お父さん (father) · 母 → お母さん (mother) · 両親 → ご両親 (parents).',
        example: '父は会社員です。 (My father is an office worker.) | ご両親はどちらにお住まいですか。 (Where do your parents live?)',
      },
      {
        heading: 'Siblings',
        text: 'Mine → yours: 兄 → お兄さん (older brother) · 姉 → お姉さん (older sister) · 弟 → 弟さん (younger brother) · 妹 → 妹さん (younger sister).',
        example: '兄が二人います。 (I have two older brothers.) | 妹さんは何歳ですか。 (How old is your younger sister?)',
      },
      {
        heading: 'Calling your own family',
        text: 'When talking TO your family members, use the polite forms (お母さん, お兄ちゃん…). Younger siblings are called by name.',
        example: 'お母さん、ご飯まだ？ (Mom, isn’t dinner ready yet?) | お兄ちゃん、待って！ (Big bro, wait!)',
      },
    ],
  },
  {
    ...standard,
    id: 'kanji-basics',
    tags: ['kanji', 'writing'],
    title: 'Writing basics — 表記',
    subtitle: 'Small marks and symbols you will meet constantly when reading Japanese.',
    summary: 'っ doubles the next consonant, ー lengthens a vowel, 々 repeats a kanji, 〜 marks a range.',
    content: [
      {
        heading: 'Radical — 部首',
        text: 'A radical (部首, ぶしゅ) is a component shared by many kanji, and often hints at the meaning. Dictionaries sort kanji by radical.',
        example: '氵 (water): 海 (sea) 泳 (swim) 洗 (wash) | 木 (tree): 林 (grove) 森 (forest) 机 (desk)',
      },
      {
        heading: 'Repetition mark — 々',
        text: '々 repeats the kanji right before it. Its reading often gets voiced (rendaku).',
        example: '時々 (ときどき, sometimes) | 人々 (ひとびと, people) | 色々 (いろいろ, various)',
      },
      {
        heading: 'っ / ッ — small tsu (sokuon)',
        text: 'The small っ is a short pause that doubles the next consonant. It has no sound of its own.',
        example: 'きって (stamp) vs きて (come) | ネット (net) | もっと (more)',
      },
      {
        heading: 'ー — long vowel mark',
        text: 'ー lengthens the previous vowel. It is mostly used in katakana; hiragana words write the vowel instead (おかあさん).',
        example: 'スーパー (supermarket) | コーヒー (coffee) | ビール (beer) vs ビル (building)',
      },
      {
        heading: '〜 — wave dash',
        text: '〜 marks a range ("from... to...") or "around". In grammar explanations it stands for "something goes here".',
        example: '3〜4人 (three to four people) | 10時〜11時 (from 10 to 11) | 〜てください (V-te + kudasai)',
      },
      {
        heading: '〇 and 〆',
        text: '〇 is a zero in kanji numbers and also the "correct / OK" mark (まる); ✕ (ばつ) means wrong. 〆 is a shorthand for 締め (しめ, closing): it appears on envelope flaps and in 〆切 (deadline).',
        example: '二〇二六年 (the year 2026) | 〆切は金曜日です。 (The deadline is Friday.)',
      },
      {
        heading: 'Dash — ダッシュ',
        text: 'The long dash ―― adds a pause or dramatic break, like an em dash.',
        example: '私は――忘れない。 (I will — never forget.)',
      },
    ],
    sources: [
      { title: 'Japanese typographic symbols', url: 'https://en.wikipedia.org/wiki/List_of_Japanese_typographic_symbols' },
      { title: 'Unicode Japanese symbols', url: 'https://unicodes.jessetane.com/' },
      { title: 'Free Japanese fonts', url: 'https://www.freejapanesefont.com/category/calligraphy-2/' },
    ],
  },
];
