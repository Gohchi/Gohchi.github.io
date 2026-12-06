// JLPT N3 topics. See n5.js for the shape of a topic.
const standard = { type: 'standard', JLPT_level: 'N3' };

export const n3 = [
  {
    ...standard,
    id: 'you-ni-suru',
    tags: ['grammar', 'verbs', 'change'],
    title: 'Make an effort / come to — ～ようにする・～ようになる',
    subtitle: 'ようにする is about effort to make something a habit. ようになる is about a change that happened over time.',
    summary: 'ようにする = I try to (make sure). ようになる = I came to / now I can.',
    content: [
      {
        heading: '～ようにする — try to, make sure to',
        text: 'Shows a conscious effort to do (or not do) something regularly.',
        pattern: 'V-dictionary／V-ない + ようにする',
        example: '毎日野菜を食べるようにしています。 (I make a point of eating vegetables every day.) | 夜遅くまで起きないようにします。 (I’ll try not to stay up late.) | 忘れないようにしてください。 (Please make sure not to forget.)',
      },
      {
        heading: '～ようになる — come to, start to',
        text: 'Describes a gradual change in ability or habit. With the potential form it means "became able to".',
        pattern: 'V-dictionary／potential + ようになる',
        example: '日本語が話せるようになりました。 (I’ve become able to speak Japanese.) | 最近、朝ご飯を食べるようになった。 (Recently I’ve started eating breakfast.) | 子供が一人で寝るようになった。 (My child started sleeping alone.)',
      },
      {
        heading: '～ように — so that',
        text: 'On its own, ように gives a purpose that is not directly controlled (with potential or negative verbs).',
        example: '聞こえるように大きい声で話します。 (I speak loudly so that people can hear.) | 風邪をひかないように気をつけて。 (Be careful not to catch a cold.)',
        mistakes: [
          { wrong: '日本語が話せるために勉強します。', right: '日本語が話せるように勉強します。', why: 'Potential verbs (not willful) take ように, not ために.' },
        ],
      },
    ],
  },
  {
    ...standard,
    id: 'wake',
    tags: ['grammar', 'nuance', 'reasoning'],
    title: 'That’s why / it’s not that — ～わけ',
    subtitle: 'わけ means "reason / conclusion". It is used to explain, conclude, or deny something logically.',
    summary: 'わけだ = no wonder / that means. わけではない = it’s not that. わけがない = no way.',
    content: [
      {
        heading: '～わけだ — that explains it / that means',
        text: 'A natural conclusion from facts you just learned.',
        pattern: 'Plain form + わけだ',
        example: '十年日本に住んでいたの？日本語が上手なわけだ。 (You lived in Japan for ten years? No wonder your Japanese is good.) | 一日三時間なら、一週間で二十一時間勉強するわけですね。 (Three hours a day means twenty-one hours a week.)',
      },
      {
        heading: '～わけではない — it’s not that…',
        text: 'Denies part of an assumption. Softer than a plain negative.',
        example: '肉が嫌いなわけではないけど、あまり食べません。 (It’s not that I dislike meat, but I don’t eat it much.) | 全部分かるわけではありません。 (It’s not like I understand everything.)',
      },
      {
        heading: '～わけがない — there’s no way',
        text: 'Strong denial: something is impossible.',
        example: 'そんなことがあるわけがない。 (There’s no way that could happen.) | 彼が嘘をつくわけがない。 (There’s no way he would lie.)',
      },
      {
        heading: '～わけにはいかない — can’t (for social reasons)',
        text: 'You physically could, but you shouldn’t because of duty or circumstances. See the N2 topic for details.',
        example: '明日は試験だから、休むわけにはいかない。 (I have an exam tomorrow, so I can’t skip.)',
      },
    ],
  },
  {
    ...standard,
    id: 'hazu',
    tags: ['grammar', 'nuance', 'reasoning'],
    title: 'Should be / supposed to — ～はず',
    subtitle: 'はず expresses a strong expectation based on facts or logic.',
    summary: 'はずだ = it should be (I’m fairly sure). はずがない = it can’t be.',
    content: [
      {
        heading: '～はずだ — should be, expected',
        text: 'Used when you have a good reason to expect something.',
        pattern: 'Plain form + はずだ · Noun + のはず · な-adj + なはず',
        example: '彼は来るはずです。 (He should be coming — he said he would.) | 荷物は明日届くはずだ。 (The package should arrive tomorrow.) | 今日は休みのはずです。 (Today is supposed to be a holiday.)',
      },
      {
        heading: '～はずがない — can’t be',
        text: 'Strong logical denial: it’s impossible based on what you know.',
        example: 'あんなに勉強したんだから、落ちるはずがない。 (He studied so much, there’s no way he failed.) | 鍵がないはずがない。 (The key can’t be missing.)',
      },
      {
        heading: '～はずだった — was supposed to (but didn’t)',
        text: 'Shows the expectation was not met.',
        example: '三時に着くはずだったのに、電車が遅れた。 (I was supposed to arrive at three, but the train was late.)',
      },
      {
        heading: 'はず vs べき',
        text: 'はず is about expectation (what is likely). べき is about obligation (what is right to do).',
        example: 'もう着いているはずだ。 (He should have arrived by now.) | 約束は守るべきだ。 (You should keep your promises.)',
      },
    ],
  },
  {
    ...standard,
    id: 'bakari',
    tags: ['grammar', 'nuance'],
    title: 'Only / nothing but / just did — ～ばかり',
    subtitle: 'ばかり has three main uses: "nothing but", "just finished", and "about (amount)".',
    summary: 'N + ばかり = only N (complaint). V-たばかり = just did. V-てばかり = doing nothing but.',
    content: [
      {
        heading: 'Noun + ばかり — nothing but',
        text: 'Often has a negative tone: too much of one thing.',
        example: '弟はゲームばかりしています。 (My brother does nothing but play games.) | 甘いものばかり食べないで。 (Don’t eat only sweets.)',
      },
      {
        heading: '～てばかりいる — always doing',
        text: 'Someone is constantly doing one thing (and should stop).',
        pattern: 'V-て + ばかりいる',
        example: '彼は寝てばかりいる。 (He does nothing but sleep.) | 文句を言ってばかりいないで、手伝って。 (Stop complaining all the time and help.)',
      },
      {
        heading: '～たばかり — have just done',
        text: 'The action happened recently, from the speaker’s feeling.',
        pattern: 'V-た + ばかり',
        example: '日本に来たばかりです。 (I just came to Japan.) | さっき食べたばかりだから、お腹がいっぱい。 (I just ate, so I’m full.)',
        notes: 'たばかり is subjective: 三か月前に来たばかり is fine if it still feels recent. たところ is about the exact moment just after.',
      },
    ],
  },
  {
    ...standard,
    id: 'koto-ni-suru',
    tags: ['grammar', 'verbs', 'decisions'],
    title: 'Decide / it’s been decided — ～ことにする・～ことになる',
    subtitle: 'ことにする = I decided. ことになる = it was decided (by others / circumstances).',
    summary: 'する = my choice. なる = it turned out / was arranged.',
    content: [
      {
        heading: '～ことにする — decide to',
        text: 'A decision made by the speaker.',
        pattern: 'V-dictionary／V-ない + ことにする',
        example: '来年、日本に留学することにしました。 (I decided to study abroad in Japan next year.) | お酒を飲まないことにした。 (I decided not to drink.)',
      },
      {
        heading: '～ことになる — it has been decided',
        text: 'A decision made by others or by the situation. Often used humbly even for your own decisions.',
        example: '来月、大阪に転勤することになりました。 (It’s been decided I’ll transfer to Osaka next month.) | 会議は中止することになった。 (The meeting ended up being cancelled.)',
      },
      {
        heading: '～ことにしている／～ことになっている — habit / rule',
        text: 'ことにしている = a personal rule. ことになっている = an official rule or arrangement.',
        example: '毎朝走ることにしています。 (I make it a rule to run every morning.) | ここでタバコを吸ってはいけないことになっています。 (Smoking here is not allowed by the rules.)',
      },
    ],
  },
  {
    ...standard,
    id: 'passive-causative',
    tags: ['grammar', 'verbs', 'conjugation'],
    title: 'Passive & causative — ～れる・～せる',
    subtitle: 'The passive says something is done to someone. The causative says someone makes or lets someone do something.',
    summary: 'Passive: 書かれる. Causative: 書かせる. Causative-passive: 書かされる (be made to).',
    content: [
      {
        heading: 'Passive — be done',
        text: 'Godan: a-sound + れる (書く → 書かれる). Ichidan: る → られる. する → される, 来る → 来られる. The doer takes に.',
        pattern: 'Receiver は Doer に V-passive',
        example: '先生に褒められました。 (I was praised by the teacher.) | この本は多くの人に読まれています。 (This book is read by many people.)',
      },
      {
        heading: 'Suffering passive',
        text: 'Japanese also uses the passive when something annoying happens to you, even with intransitive verbs.',
        example: '雨に降られました。 (I got rained on.) | 電車で足を踏まれた。 (Someone stepped on my foot on the train.) | 隣の人にタバコを吸われた。 (The person next to me smoked, which bothered me.)',
      },
      {
        heading: 'Causative — make / let',
        text: 'Godan: a-sound + せる (行く → 行かせる). Ichidan: る → させる. する → させる, 来る → 来させる.',
        pattern: 'Causer は Person に／を V-causative',
        example: '母は弟に野菜を食べさせました。 (Mom made my brother eat vegetables.) | 子供を公園で遊ばせます。 (I let the kids play in the park.)',
      },
      {
        heading: '～させてください — please let me',
        text: 'Causative + て + ください asks for permission politely.',
        example: '少し考えさせてください。 (Please let me think about it a little.) | 私に払わせてください。 (Please let me pay.)',
      },
      {
        heading: 'Causative-passive — be made to',
        text: 'Combine both: something you were forced to do. Godan often shortens せられる → される.',
        example: '子供の時、ピアノを習わされました。 (As a kid, I was made to learn piano.) | 一時間も待たされた。 (I was made to wait a whole hour.)',
      },
    ],
  },
  {
    ...standard,
    id: 'tokorode',
    tags: ['grammar', 'conversation'],
    title: 'By the way — ところで',
    subtitle: 'ところで starts a new, unrelated topic. Not to be confused with ちなみに, which adds detail to the current one.',
    summary: 'ところで = change of subject. ちなみに = related extra info. ～たところで = even if.',
    content: [
      {
        heading: 'Changing the topic',
        text: 'Placed at the start of a sentence to switch to a different subject, often after small talk.',
        example: 'ところで、明日の会議は何時からですか。 (By the way, what time does tomorrow’s meeting start?) | ところで、最近どう？ (By the way, how have you been lately?)',
      },
      {
        heading: 'ちなみに — related addition',
        text: 'ちなみに adds a related fact to the same topic: "incidentally, for reference".',
        example: 'このケーキは手作りです。ちなみに、砂糖は使っていません。 (This cake is homemade. By the way, there’s no sugar in it.)',
        mistakes: [
          { wrong: 'この店はおいしい。ところで、値段も安い。', right: 'この店はおいしい。ちなみに、値段も安い。', why: 'Price is still about the same shop → ちなみに.' },
        ],
      },
      {
        heading: 'Other topic changers',
        text: 'それより (more importantly), それはそうと (anyway), さて (well then — to move on).',
        example: 'それより、宿題終わった？ (More importantly, did you finish your homework?) | さて、始めましょうか。 (Well then, shall we start?)',
      },
      {
        heading: '～たところで — even if (it won’t help)',
        text: 'A different grammar point with the same word: V-た + ところで means "even if you do it, the result won’t change". Usually N2 level.',
        pattern: 'V-た + ところで + negative result',
        example: '今さら謝ったところで、もう遅い。 (Even if you apologize now, it’s too late.) | 急いだところで、間に合わない。 (Even if we hurry, we won’t make it.)',
      },
    ],
  },
  {
    ...standard,
    id: 'nanka-nante-nado',
    tags: ['grammar', 'nuance'],
    title: 'Things like... — なんか・なんて・など',
    subtitle: 'All three can list examples ("things like…"). なんか and なんて are casual and often add emotion.',
    summary: 'など = neutral/formal "etc.". なんか = casual, can belittle. なんて = surprise or disdain.',
    content: [
      {
        heading: 'など — and so on (neutral)',
        text: 'Lists examples and implies there are more. Common in writing and polite speech.',
        pattern: 'N や N + など',
        example: '本や雑誌などを読みます。 (I read books, magazines and so on.) | 京都や奈良などに行きました。 (I went to places like Kyoto and Nara.)',
      },
      {
        heading: 'なんか — like / such as (casual)',
        text: 'Casual version of など. It can soften a suggestion, or belittle something.',
        example: 'コーヒーなんかどう？ (How about something like coffee?) | 私なんか、まだまだです。 (Someone like me still has a long way to go.) | 宿題なんかやりたくない。 (I don’t want to do stupid homework.)',
      },
      {
        heading: 'なんか — filler',
        text: 'At the start of a sentence, なんか is a filler like "kind of / somehow".',
        example: 'なんか、疲れた。 (I’m kind of tired.) | なんか変だね。 (Something feels off.)',
      },
      {
        heading: 'なんて — surprise or dismissal',
        text: 'After a clause, なんて shows surprise, disbelief or disdain. After a noun, it belittles (like なんか).',
        example: '彼がそんなことを言うなんて信じられない。 (I can’t believe he would say such a thing.) | 一人で行くなんて危ないよ。 (Going alone? That’s dangerous!) | 試験なんて簡単だよ。 (Exams? They’re easy.)',
      },
    ],
  },
  {
    ...standard,
    id: 'kai-vs-kaime',
    tags: ['grammar', 'counters', 'nuance'],
    title: '回 vs 回目',
    subtitle: '回 counts how many times. 回目 gives the position: the first, second, third time.',
    summary: '三回 = three times (total). 三回目 = the third time (in order).',
    content: [
      {
        heading: '回 — number of times',
        text: '回 (かい) counts occurrences. It answers "how many times?" (何回).',
        example: '日本に三回行きました。 (I’ve been to Japan three times.) | 一日に二回歯を磨きます。 (I brush my teeth twice a day.)',
      },
      {
        heading: '回目 — the Nth time',
        text: '目 makes an ordinal number. 回目 answers "which time?".',
        example: '今回が三回目の日本です。 (This is my third time in Japan.) | 二回目のデートで告白された。 (I was confessed to on our second date.)',
      },
      {
        heading: '目 works with other counters',
        text: 'The same 目 makes ordinals with many counters: 番目 (Nth in a row), 人目 (Nth person), 日目 (day N), 年目 (year N).',
        example: '前から三番目の席 (the third seat from the front) | 入社二年目です。 (It’s my second year at the company.)',
        mistakes: [
          { wrong: 'これは三回の挑戦です。 (meaning: third attempt)', right: 'これは三回目の挑戦です。', why: 'For "the third", add 目.' },
        ],
      },
    ],
    sources: [
      { title: 'hinative', url: 'https://hinative.com/questions/19985295#featured_answer_46769428' },
    ],
  },
  {
    ...standard,
    id: 'hitoshii-vs-onaji',
    tags: ['grammar', 'nuance', 'vocabulary'],
    title: '等しい vs 同じ vs 同様',
    subtitle: 'All three translate as "same", but they differ in precision and register.',
    summary: '同じ = exactly the same (everyday). 等しい = equal in amount (formal/math). 同様 = similar, likewise.',
    content: [
      {
        heading: '同じ — the same',
        text: 'Everyday word for "the same / identical". Before a noun it takes no な: 同じ本, not 同じな本.',
        example: '私たちは同じ学校に通っています。 (We go to the same school.) | 同じ質問をしないでください。 (Please don’t ask the same question.)',
        mistakes: [
          { wrong: '同じな服', right: '同じ服', why: '同じ attaches directly to nouns.' },
        ],
      },
      {
        heading: '等しい — equal',
        text: 'Formal; equality in quantity, value or rights. Common in math, law and news.',
        example: '二つの辺の長さは等しい。 (The two sides are equal in length.) | 法の下では全員が等しい。 (Everyone is equal under the law.)',
      },
      {
        heading: '同様 — likewise, similar',
        text: 'Used in formal writing: "in the same way / similar to".',
        example: '去年と同様に、今年も開催します。 (As last year, it will be held this year too.) | 他の店も同様だ。 (The other shops are the same.)',
      },
    ],
    sources: [
      { title: 'hinative', url: 'https://hinative.com/questions/25933058#answer-58675440' },
    ],
  },
  {
    ...standard,
    id: 'sake-vs-shake',
    tags: ['vocabulary', 'nuance'],
    title: 'さけ vs しゃけ',
    subtitle: 'Both are readings of 鮭 (salmon). さけ is standard; しゃけ is colloquial.',
    summary: 'Both are fine. さけ in writing/standard speech, しゃけ in everyday food talk.',
    content: [
      {
        heading: 'Standard vs colloquial',
        text: 'さけ is the dictionary reading. しゃけ is common in speech, especially for salmon as food (onigiri, bento).',
        example: '鮭のおにぎりをください。 (A salmon onigiri, please.) | 川で鮭を見ました。 (I saw salmon in the river.)',
      },
      {
        heading: 'Why しゃけ?',
        text: 'One popular explanation is avoiding confusion with 酒 (さけ, alcohol), which has the same sound. The origin is debated; some say しゃけ came from an older pronunciation or dialects.',
        example: 'さけ (酒) を飲む。 (to drink sake) | しゃけ (鮭) を食べる。 (to eat salmon)',
      },
    ],
    sources: [
      { title: 'stackexchange', url: 'https://japanese.stackexchange.com/questions/1217/whats-the-difference-between-%e3%81%95%e3%81%91-sake-and-%e3%81%97%e3%82%83%e3%81%91-shake' },
    ],
  },
];
