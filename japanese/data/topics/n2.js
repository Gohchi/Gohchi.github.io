// JLPT N2 topics. See n5.js for the shape of a topic.
const standard = { type: 'standard', JLPT_level: 'N2' };

export const n2 = [
  {
    ...standard,
    id: 'monono',
    tags: ['grammar', 'contrast'],
    title: 'Although — ～ものの',
    subtitle: 'ものの means "although / even though". The second part is usually something unexpected or disappointing.',
    summary: 'A ものの B = A is true, but B (not what you’d expect). Written / formal.',
    content: [
      {
        heading: 'Basic use',
        text: 'Accepts the first fact, then says the result doesn’t follow from it.',
        pattern: 'Plain form + ものの · な-adj + な／である + ものの',
        example: '日本語を勉強しているものの、まだ上手に話せない。 (Although I study Japanese, I still can’t speak it well.) | 大学は卒業したものの、仕事が見つからない。 (I graduated from university, but I can’t find a job.)',
      },
      {
        heading: 'Plans that didn’t go further',
        text: 'Common with past tense for things that started but didn’t continue.',
        example: '新しい靴を買ったものの、まだ一度も履いていない。 (I bought new shoes, but I haven’t worn them even once.) | ジムに入会したものの、三回しか行っていない。 (I joined a gym, but I’ve only been three times.)',
      },
      {
        heading: 'ものの vs けど／のに',
        text: 'けど is neutral and spoken. のに adds strong frustration. ものの is more formal and calm, mostly written.',
        example: '約束したのに、来なかった！ (He promised, but he didn’t come!) | 約束したものの、行けなかった。 (Although I promised, I couldn’t go.)',
      },
    ],
  },
  {
    ...standard,
    id: 'ni-shite-wa',
    tags: ['grammar', 'contrast', 'evaluation'],
    title: 'For a… — ～にしては',
    subtitle: 'にしては says the result is different from what you’d expect for that person or situation.',
    summary: 'X にしては = considering it’s X, (surprisingly)…',
    content: [
      {
        heading: 'Unexpected for X',
        text: 'Used to evaluate something against a standard, with a sense of surprise.',
        pattern: 'Noun／plain form + にしては',
        example: '初めてにしては上手ですね。 (That’s good for a first time.) | 外国人にしては日本語がうまい。 (His Japanese is good for a foreigner.) | 十二月にしては暖かい。 (It’s warm for December.)',
      },
      {
        heading: 'With verbs',
        text: 'A verb clause can be the standard too.',
        example: '一年しか勉強していないにしては、よく話せる。 (For someone who’s studied only a year, she speaks well.) | 急いで作ったにしては、おいしい。 (It’s tasty for something made in a hurry.)',
      },
      {
        heading: 'にしては vs として',
        text: 'として = "as / in the role of" (no surprise). にしては = "for (an X)" with surprise.',
        example: '先生として働いています。 (I work as a teacher.) | 先生にしては字が汚い。 (His handwriting is messy for a teacher.)',
        notes: 'にしては is usually about one case; わりに is similar but more general and casual.',
      },
    ],
  },
  {
    ...standard,
    id: 'wake-ni-wa-ikanai',
    tags: ['grammar', 'obligation'],
    title: 'Can’t (in good conscience) — ～わけにはいかない',
    subtitle: 'わけにはいかない means you can’t do something because of social, moral or practical reasons — not ability.',
    summary: 'V わけにはいかない = I can’t (shouldn’t) do V. V-ない わけにはいかない = I have to.',
    content: [
      {
        heading: 'Can’t because of circumstances',
        text: 'The action is possible, but your duty, position or common sense says no.',
        pattern: 'V-dictionary + わけにはいかない',
        example: '明日は大事な会議があるから、休むわけにはいかない。 (There’s an important meeting tomorrow, so I can’t take the day off.) | 車で来たので、お酒を飲むわけにはいきません。 (I came by car, so I can’t drink.)',
      },
      {
        heading: 'Must — V-ない + わけにはいかない',
        text: 'With a negative verb it means "can’t not do it" → "have to".',
        example: '先生に頼まれたら、やらないわけにはいかない。 (If the teacher asks, I have to do it.) | 招待されたから、行かないわけにはいかない。 (I was invited, so I can’t not go.)',
      },
      {
        heading: 'Compare with potential form',
        text: '飲めない = I can’t drink (I am unable / not allowed). 飲むわけにはいかない = I shouldn’t drink (in this situation).',
        mistakes: [
          { wrong: '泳ぐわけにはいかない (meaning: I don’t know how to swim)', right: '泳げない', why: 'わけにはいかない is not about ability.' },
        ],
      },
    ],
  },
  {
    ...standard,
    id: 'ni-kagirazu',
    tags: ['grammar', 'scope'],
    title: 'Not only — ～に限らず',
    subtitle: 'に限らず means "not limited to X — also others".',
    summary: 'X に限らず Y も = not just X, Y as well.',
    content: [
      {
        heading: 'Basic use',
        text: 'Says that something applies more widely than the example given.',
        pattern: 'Noun + に限らず',
        example: 'この店は若者に限らず、お年寄りにも人気がある。 (This shop is popular not only with young people but also with the elderly.) | 日本に限らず、多くの国で少子化が進んでいる。 (Not just in Japan — birthrates are falling in many countries.)',
      },
      {
        heading: 'Commonly with も／でも',
        text: 'The wider group is often marked with も, or with 誰でも／いつでも.',
        example: '週末に限らず、平日も混んでいる。 (It’s crowded on weekdays as well as weekends.) | 学生に限らず、誰でも参加できます。 (Anyone can join, not only students.)',
      },
      {
        heading: 'Related: に限り／に限って',
        text: 'に限り = "only (limited to)". に限って = "of all (people/times)" — often a complaint.',
        example: '先着十名に限り無料です。 (Free for the first ten people only.) | 急いでいる時に限って、電車が遅れる。 (The train is late exactly when I’m in a hurry.)',
      },
    ],
  },
  {
    ...standard,
    id: 'wo-kikkake-ni',
    tags: ['grammar', 'cause'],
    title: 'Triggered by — ～をきっかけに',
    subtitle: 'をきっかけに names the event that started a change or a new action.',
    summary: 'X をきっかけに = with X as the trigger / starting point.',
    content: [
      {
        heading: 'Basic use',
        text: 'A specific event led to a new start.',
        pattern: 'Noun + をきっかけに(して)',
        example: 'アニメをきっかけに日本語を勉強し始めた。 (Anime got me started studying Japanese.) | 留学をきっかけに、料理をするようになった。 (Studying abroad was what got me cooking.)',
      },
      {
        heading: 'With a clause — のをきっかけに',
        text: 'For an event described by a verb, add の.',
        example: '結婚したのをきっかけに、タバコをやめた。 (I quit smoking when I got married.)',
      },
      {
        heading: 'Similar: を契機に',
        text: 'を契機に (けいきに) has the same meaning but is more formal, used in news and business.',
        example: '震災を契機に、防災への関心が高まった。 (The earthquake triggered growing interest in disaster prevention.)',
      },
    ],
  },
  {
    ...standard,
    id: 'rendaku',
    tags: ['vocabulary', 'phonology', 'pronunciation'],
    title: 'Rendaku — 連濁',
    subtitle: '連濁 (rendaku) is the voicing of the first consonant of the second word in a compound: か → が, さ → ざ, た → だ, は → ば.',
    summary: 'In compounds, the second part often voices: 本 + 棚 → ほんだな. It’s common but not predictable.',
    content: [
      {
        heading: 'What is rendaku?',
        text: 'When two words join into a compound, the first consonant of the second word often becomes voiced. It mostly happens with native Japanese words (和語).',
        example: '雨 + 傘 → あまがさ (umbrella for rain) | 青 + 空 → あおぞら (blue sky) | 本 + 棚 → ほんだな (bookcase)',
      },
      {
        heading: 'The usual changes',
        text: 'k → g, s/sh → z/j, t/ch → d/j, h/f → b. The second element starts with a kana from the か-, さ-, た- or は-row.',
        example: '手 + 紙 → てがみ (letter) | 人 + 人 → ひとびと (people) | 時 + 時 → ときどき (sometimes)',
      },
      {
        heading: 'は-row',
        text: 'は-row sounds voice to ば-row: ひ → び, ふ → ぶ, ほ → ぼ.',
        example: '花 + 火 → はなび (fireworks) | 手 + 袋 → てぶくろ (gloves) | 花 + びら → はなびら (petal)',
      },
      {
        heading: 'Lyman’s Law — when it doesn’t happen',
        text: 'If the second word already contains a voiced consonant, rendaku usually doesn’t happen.',
        example: '一人 + 旅 → ひとりたび (solo trip; 旅 already has び) | 大 + 風 → おおかぜ (strong wind; かぜ has ぜ)',
      },
      {
        heading: 'Exceptions',
        text: 'Rendaku is rare in Chinese-origin words (漢語) and loanwords, and many native compounds just don’t voice. Always check the dictionary for new words.',
        example: '平 + 仮名 → ひらがな (voiced) | 片 + 仮名 → かたかな (not voiced) | 電話 + 帳 → でんわちょう (phone book; Chinese-origin, not voiced)',
        notes: 'Exceptions go both ways: 会社 is Chinese-origin, yet it voices in 株式会社 (かぶしきがいしゃ).',
      },
    ],
    sources: [
      { title: 'Rendaku — Wikipedia', url: 'https://en.wikipedia.org/wiki/Rendaku' },
    ],
  },
];
