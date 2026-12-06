// JLPT N1 topics. See n5.js for the shape of a topic.
const standard = { type: 'standard', JLPT_level: 'N1' };

export const n1 = [
  {
    ...standard,
    id: 'nbakari-ni',
    tags: ['grammar', 'appearance', 'literary'],
    title: 'As if about to — ～んばかりに',
    subtitle: 'んばかりに describes a state so strong it looks like something is about to happen (but it doesn’t).',
    summary: 'V-ない stem + んばかりに = as if (they) were about to V.',
    content: [
      {
        heading: 'Forming it',
        text: 'Take the ない-form, drop ない, and add んばかり. する → せんばかり.',
        pattern: 'V-ない stem + んばかり(に／の／だ)',
        example: '言う → 言わんばかり (as if to say) | 泣く → 泣かんばかり (on the verge of tears) | 溢れる → 溢れんばかり (about to overflow)',
      },
      {
        heading: 'Usage',
        text: 'Mostly in written or literary Japanese to describe attitude or intensity.',
        example: '彼は「早く帰れ」と言わんばかりの顔をした。 (He made a face as if to say "go home already".) | 彼女は泣かんばかりに頼んだ。 (She begged, almost in tears.) | 溢れんばかりの笑顔 (a smile overflowing with joy)',
      },
      {
        heading: 'Compare: ～そう',
        text: '泣きそう = looks like (they) will cry (neutral observation). 泣かんばかり = so emotional it’s almost crying (literary, emphatic).',
      },
    ],
  },
  {
    ...standard,
    id: 'wo-monotomosezu',
    tags: ['grammar', 'contrast', 'literary'],
    title: 'In spite of — ～をものともせず',
    subtitle: 'をものともせず means "undeterred by", praising someone who overcomes difficulties.',
    summary: 'Hardship + をものともせず = not letting X stop them.',
    content: [
      {
        heading: 'Basic use',
        text: 'Describes someone else (not yourself) bravely overcoming an obstacle. Positive and admiring.',
        pattern: 'Noun + をものともせず(に)',
        example: '彼は怪我をものともせず、最後まで走り続けた。 (Undeterred by his injury, he kept running to the end.) | 選手たちは雨をものともせずに戦った。 (The players fought on, undaunted by the rain.)',
      },
      {
        heading: 'Not for yourself',
        text: 'Because it praises courage, it sounds boastful when used about yourself.',
        mistakes: [
          { wrong: '私は寒さをものともせず出かけた。', right: '私は寒さにもかかわらず出かけた。', why: 'Use a neutral "despite" for yourself.' },
        ],
      },
      {
        heading: 'Similar: にもかかわらず／をよそに',
        text: 'にもかかわらず = neutral "despite". をよそに = "ignoring (others’ worries)", often critical.',
        example: '親の心配をよそに、彼は一人で旅に出た。 (Ignoring his parents’ worries, he set off travelling alone.)',
      },
    ],
  },
  {
    ...standard,
    id: 'zu-ni-wa-okanai',
    tags: ['grammar', 'inevitability', 'literary'],
    title: 'Will definitely cause — ～ずにはおかない',
    subtitle: 'ずにはおかない means something will inevitably cause a reaction, or someone is determined to do something.',
    summary: 'X は Y ずにはおかない = X is bound to Y (emotions, effects).',
    content: [
      {
        heading: 'Inevitable effect',
        text: 'A work, event or situation can’t help but cause a feeling or reaction.',
        pattern: 'V-ない stem + ずにはおかない (する → せずにはおかない)',
        example: 'この映画は見る人を感動させずにはおかない。 (This movie is bound to move anyone who sees it.) | 彼の発言は議論を呼ばずにはおかないだろう。 (His remarks will inevitably stir debate.)',
      },
      {
        heading: 'Strong determination',
        text: 'With a person as subject, it means "I won’t let it go without doing…".',
        example: '今度こそ、真実を明らかにせずにはおかない。 (This time I will definitely bring the truth to light.)',
      },
      {
        heading: 'Compare: ずにはいられない',
        text: 'ずにはいられない = I can’t help doing (my own urge). ずにはおかない = it will make (others) feel / react.',
        example: '笑わずにはいられなかった。 (I couldn’t help laughing.)',
      },
    ],
  },
  {
    ...standard,
    id: 'tomo-naru-to',
    tags: ['grammar', 'expectation'],
    title: 'When it comes to being — ～ともなると',
    subtitle: 'ともなると says that once you reach a certain level, position or time, things naturally change.',
    summary: 'X ともなると = once (it’s at the level of) X, naturally…',
    content: [
      {
        heading: 'Basic use',
        text: 'X is a special or higher level; the second half is what is naturally expected at that level.',
        pattern: 'Noun + ともなると／ともなれば',
        example: '大学生ともなると、自分のことは自分でするべきだ。 (Once you’re a university student, you should take care of yourself.) | 社長ともなれば、責任も重い。 (When you’re a company president, the responsibility is heavy too.)',
      },
      {
        heading: 'Time and events',
        text: 'Also used with seasons, holidays and big events.',
        example: '年末ともなると、どこも混んでいる。 (When it gets to the end of the year, everywhere is crowded.) | 週末ともなると、この公園は家族連れでいっぱいだ。 (On weekends, this park fills up with families.)',
      },
      {
        heading: 'Compare: になると',
        text: 'になると is neutral ("when it becomes"). ともなると stresses that X is a notable level.',
      },
    ],
  },
  {
    ...standard,
    id: 'ni-katakunai',
    tags: ['grammar', 'literary', 'evaluation'],
    title: 'Easy to imagine — ～に難くない',
    subtitle: 'に難くない (にかたくない) means "it is not hard to…" — used with imagine, understand, guess.',
    summary: '想像に難くない = it is easy to imagine. Formal written style.',
    content: [
      {
        heading: 'Fixed combinations',
        text: 'It attaches to a small set of nouns/verbs: 想像 (imagine), 理解 (understand), 察する (guess), 予想 (predict).',
        pattern: 'Noun／V-dictionary + に難くない',
        example: '彼の苦労は想像に難くない。 (It isn’t hard to imagine his hardships.) | 彼女が怒った理由は理解に難くない。 (It isn’t hard to understand why she got angry.) | 家族の悲しみは察するに難くない。 (The family’s grief is easy to imagine.)',
      },
      {
        heading: 'Register',
        text: 'Very formal; appears in essays, news commentary and speeches. In conversation say 簡単に想像できる.',
        example: '簡単に想像できるよね。 (You can easily imagine it, right?)',
        mistakes: [
          { wrong: 'この問題は解くに難くない。', right: 'この問題は簡単に解ける。', why: 'に難くない only goes with imagine/understand/guess-type words.' },
        ],
      },
    ],
  },
];
