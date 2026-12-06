// JLPT N4 topics. See n5.js for the shape of a topic.
const standard = { type: 'standard', JLPT_level: 'N4' };

export const n4 = [
  {
    ...standard,
    id: 'nominalizing-actions',
    tags: ['grammar', 'verbs', 'nominalization'],
    title: 'Nominalizing actions — こと・の',
    subtitle: 'こと and の turn a verb phrase into a noun, so it can be the subject or object of a sentence.',
    summary: 'V(dictionary) + こと／の = "doing V". Many set patterns are built on こと.',
    content: [
      {
        heading: 'V + こと／の — doing…',
        text: 'Put こと or の after the dictionary form to talk about the action as a thing.',
        pattern: 'V-dictionary + こと／の',
        example: '日本語を勉強することは楽しいです。 (Studying Japanese is fun.) | 走るのが好きです。 (I like running.) | 料理を作るのが上手です。 (I am good at cooking.)',
      },
      {
        heading: 'こと vs の',
        text: 'They often overlap. の is more casual and is required with perception verbs (見る, 聞こえる). こと is required before です／だ and in set patterns.',
        example: '子供が泣いているのが聞こえます。 (I can hear a child crying.) | 私の趣味は写真を撮ることです。 (My hobby is taking photos.)',
        mistakes: [
          { wrong: '趣味は本を読むのです。', right: '趣味は本を読むことです。', why: 'Before です, use こと.' },
        ],
      },
      {
        heading: '～ことができる — can do',
        text: 'A slightly formal way to say "can / be able to". Compare with the potential form.',
        pattern: 'V-dictionary + ことができる',
        example: '日本語を話すことができます。 (I can speak Japanese.) | ここでは写真を撮ることができません。 (You can’t take photos here.)',
      },
      {
        heading: '～たことがある — have done (experience)',
        text: 'The past form + ことがある talks about something you have experienced at least once.',
        pattern: 'V-た + ことがある',
        example: '富士山に登ったことがあります。 (I have climbed Mt. Fuji.) | 納豆を食べたことがありますか。 (Have you ever eaten natto?)',
      },
    ],
  },
  {
    ...standard,
    id: 'potential-form',
    tags: ['grammar', 'verbs', 'conjugation'],
    title: 'Can do — potential form',
    subtitle: 'The potential form says what you can or cannot do. It conjugates like an ichidan verb.',
    summary: 'Ichidan: る → られる. Godan: u → e + る. する → できる, 来る → こられる.',
    content: [
      {
        heading: 'Making the potential form',
        text: 'Ichidan verbs: drop る, add られる. Godan verbs: change the last u-sound to its e-sound and add る. Irregulars: する → できる, 来る → 来られる (こられる).',
        example: '食べる → 食べられる (can eat) | 書く → 書ける (can write) | 話す → 話せる (can speak) | 飲む → 飲める (can drink) | 泳ぐ → 泳げる (can swim)',
      },
      {
        heading: 'The object usually takes が',
        text: 'With the potential form, を often becomes が.',
        example: '漢字が読めます。 (I can read kanji.) | 刺身が食べられません。 (I can’t eat sashimi.) | ピアノが弾けますか。 (Can you play the piano?)',
      },
      {
        heading: 'ら抜き言葉 — dropped ら',
        text: 'In casual speech, ichidan potentials often lose ら: 食べれる, 見れる. It is very common but considered non-standard in writing.',
        example: '明日来れる？ (Can you come tomorrow?) | この映画、ネットで見れるよ。 (You can watch this movie online.)',
      },
      {
        heading: 'Seeing and hearing — 見える／聞こえる',
        text: '見える and 聞こえる mean that something is visible/audible on its own. 見られる／聞ける mean you have the chance or ability to see/hear.',
        example: '窓から富士山が見えます。 (You can see Mt. Fuji from the window.) | ここで映画が見られます。 (You can watch movies here.)',
      },
    ],
  },
  {
    ...standard,
    id: 'conditionals',
    tags: ['grammar', 'conditionals'],
    title: 'If / when — ～たら・～ば・～と',
    subtitle: 'Japanese has several conditionals. たら is the most flexible; ば and と have more specific uses.',
    summary: 'When in doubt use たら. と = always/automatically. ば = general condition, focus on the "if".',
    content: [
      {
        heading: '～たら — if / when (general use)',
        text: 'Past form + ら. Works for one-time conditions, and also "when X happens (then)". The result can be a request, a wish, or an intention.',
        pattern: 'V-た + ら · Adj-かった + ら · N + だったら',
        example: '雨が降ったら、家にいます。 (If it rains, I will stay home.) | 駅に着いたら、電話してください。 (When you arrive at the station, please call me.) | 安かったら買います。 (If it’s cheap, I’ll buy it.)',
      },
      {
        heading: '～と — whenever (natural result)',
        text: 'Dictionary form + と. The result happens automatically or always: directions, machines, nature, habits. You can’t use requests or intentions after と.',
        pattern: 'V-dictionary + と',
        example: 'このボタンを押すと、ドアが開きます。 (When you press this button, the door opens.) | 春になると、桜が咲きます。 (When spring comes, the cherry blossoms bloom.) | まっすぐ行くと、駅があります。 (If you go straight, there is the station.)',
        mistakes: [
          { wrong: '駅に着くと、電話してください。', right: '駅に着いたら、電話してください。', why: 'と cannot be followed by a request.' },
        ],
      },
      {
        heading: '～ば — if (focus on the condition)',
        text: 'Godan: u → e + ば (行けば). Ichidan: る → れば (食べれば). い-adj: い → ければ (安ければ). Common in advice and proverbs.',
        example: 'もっと勉強すれば、合格できます。 (If you study more, you can pass.) | 安ければ買います。 (If it’s cheap, I’ll buy it.) | どうすればいいですか。 (What should I do?)',
      },
      {
        heading: '～なら — if that’s the case',
        text: 'Responds to something the other person said: "if it’s about X / if you’re going to…".',
        example: '京都に行くなら、金閣寺を見てください。 (If you’re going to Kyoto, see Kinkaku-ji.) | 寿司なら、あの店がいいですよ。 (If it’s sushi you want, that shop is good.)',
      },
    ],
    sources: [
      { title: 'Tae Kim — Conditionals', url: 'https://guidetojapanese.org/learn/grammar/conditionals' },
    ],
  },
  {
    ...standard,
    id: 'te-shimau',
    tags: ['grammar', 'verbs', 'nuance'],
    title: 'Did it completely / by accident — ～てしまう',
    subtitle: '～てしまう means an action is completely finished, or that it happened and you regret it.',
    summary: 'V-て + しまう. Casual: ～ちゃう / ～じゃう.',
    content: [
      {
        heading: 'Completion',
        text: 'Shows that an action is done completely, all the way through.',
        pattern: 'V-て + しまう',
        example: '宿題を全部やってしまいました。 (I finished all my homework.) | 本を一日で読んでしまった。 (I read the whole book in one day.)',
      },
      {
        heading: 'Regret / accident',
        text: 'More often, it adds a feeling that something bad or unintended happened.',
        example: '財布をなくしてしまいました。 (I lost my wallet, unfortunately.) | 電車で寝てしまった。 (I accidentally fell asleep on the train.) | ケーキを全部食べてしまった… (I ended up eating the whole cake…)',
      },
      {
        heading: 'Casual — ちゃう／じゃう',
        text: 'てしまう → ちゃう, でしまう → じゃう. Past: ちゃった／じゃった.',
        example: '遅れちゃった！ (I ended up being late!) | 忘れちゃった。 (Oops, I forgot.) | 飲んじゃった。 (I drank it, oops.)',
      },
    ],
  },
  {
    ...standard,
    id: 'sou-appearance',
    tags: ['grammar', 'adjectives', 'nuance'],
    title: 'Looks like — ～そう',
    subtitle: '～そう says how something looks to you, based on what you see right now.',
    summary: 'Stem + そう = looks like / seems about to. Plain form + そうだ = I heard that.',
    content: [
      {
        heading: 'Adjectives — looks…',
        text: 'い-adj: drop い + そう. な-adj: stem + そう. Then it works like a な-adjective (そうな + noun).',
        pattern: 'おいし(い) + そう · 元気 + そう',
        example: 'このケーキはおいしそうです。 (This cake looks delicious.) | 元気そうですね。 (You look well.) | 高そうな時計 (an expensive-looking watch)',
      },
      {
        heading: 'Verbs — about to / likely to',
        text: 'With the ます-stem, そう means something looks like it will happen soon.',
        pattern: 'V-stem + そう',
        example: '雨が降りそうです。 (It looks like it’s going to rain.) | 泣きそうな顔 (a face about to cry) | 落ちそう！ (It’s about to fall!)',
      },
      {
        heading: 'Irregulars — いい and ない',
        text: 'いい → よさそう. ない → なさそう.',
        example: 'この店はよさそうですね。 (This shop looks good.) | 時間がなさそうです。 (It seems there isn’t enough time.)',
        mistakes: [
          { wrong: 'いそう', right: 'よさそう', why: 'いい conjugates from よい.' },
        ],
      },
      {
        heading: 'Don’t confuse with hearsay そうだ',
        text: 'Plain form + そうだ means "I heard that…". Compare: 降りそう (looks like rain) vs 降るそう (I heard it will rain).',
        example: '明日は雨が降るそうです。 (I heard it will rain tomorrow.) | 彼は来ないそうです。 (I heard he isn’t coming.)',
        notes: 'Don’t use そう for things whose quality is obvious at a glance: きれいそう sounds odd about a clearly beautiful flower.',
      },
    ],
  },
  {
    ...standard,
    id: 'giving-receiving',
    tags: ['grammar', 'verbs', 'politeness'],
    title: 'Giving & receiving — あげる・くれる・もらう',
    subtitle: 'Japanese chooses the verb depending on who gives to whom, from the speaker’s point of view.',
    summary: 'あげる = I/we give out. くれる = someone gives to me/us. もらう = I receive.',
    content: [
      {
        heading: 'あげる — give (outwards)',
        text: 'Used when the speaker (or someone close to them) gives to someone else.',
        pattern: 'Giver は Receiver に Thing を あげる',
        example: '私は友達にプレゼントをあげました。 (I gave my friend a present.) | 姉は彼氏にチョコをあげた。 (My sister gave her boyfriend chocolate.)',
      },
      {
        heading: 'くれる — give (to me / my group)',
        text: 'Used when someone gives to the speaker or the speaker’s family/group.',
        pattern: 'Giver は (私に) Thing を くれる',
        example: '友達が本をくれました。 (My friend gave me a book.) | 母が弟にお菓子をくれた。 (Mom gave my little brother snacks.)',
        mistakes: [
          { wrong: '友達は私にプレゼントをあげました。', right: '友達は私にプレゼントをくれました。', why: 'Giving towards me → くれる.' },
        ],
      },
      {
        heading: 'もらう — receive',
        text: 'Told from the receiver’s side. The giver takes に or から.',
        pattern: 'Receiver は Giver に／から Thing を もらう',
        example: '私は友達に本をもらいました。 (I received a book from my friend.) | 誕生日に何をもらった？ (What did you get for your birthday?)',
      },
      {
        heading: 'With て-form — doing favours',
        text: 'The same verbs attach to the て-form to show who does a favour for whom.',
        example: '友達が宿題を手伝ってくれました。 (My friend helped me with my homework.) | 先生に作文を直してもらいました。 (I had my teacher correct my essay.) | 妹に絵本を読んであげました。 (I read a picture book to my little sister.)',
        notes: 'Polite versions: さしあげる (give to a superior), くださる (a superior gives me), いただく (receive from a superior).',
      },
    ],
  },
  {
    ...standard,
    id: 'nagara',
    tags: ['grammar', 'verbs'],
    title: 'While doing — ～ながら',
    subtitle: '～ながら says that the same person does two things at the same time.',
    summary: 'V-stem + ながら + main action. The main action comes last.',
    content: [
      {
        heading: 'Two actions at once',
        text: 'Attach ながら to the ます-stem of the secondary action. The main action is the last verb.',
        pattern: 'V-stem + ながら, main verb',
        example: '音楽を聞きながら勉強します。 (I study while listening to music.) | 歩きながら電話しないでください。 (Please don’t talk on the phone while walking.) | コーヒーを飲みながら話しましょう。 (Let’s talk over coffee.)',
      },
      {
        heading: 'Same subject only',
        text: 'Both actions must be done by the same person. For different people, use 間 or ている間に.',
        example: '母が料理している間に、私は掃除しました。 (While my mom was cooking, I cleaned.)',
        mistakes: [
          { wrong: '母が料理しながら、私は掃除した。', right: '母が料理している間に、私は掃除した。', why: 'ながら needs one subject for both actions.' },
        ],
      },
      {
        heading: 'Over a period — working while studying',
        text: 'ながら can also describe two situations over a long period.',
        example: '働きながら大学に通っています。 (I go to university while working.)',
      },
    ],
  },
  {
    ...standard,
    id: 'honorifics',
    tags: ['grammar', 'keigo', 'politeness'],
    title: 'Keigo basics — 敬語',
    subtitle: '敬語 is polite speech. It has three layers: polite (丁寧語), respectful (尊敬語) and humble (謙譲語).',
    summary: 'Raise the other person (尊敬語) or lower yourself (謙譲語). です／ます is the base layer.',
    content: [
      {
        heading: '丁寧語 — polite language',
        text: 'The です／ます forms you learn first. Neutral politeness for strangers, coworkers and customers.',
        example: '学生です。 (I am a student.) | 明日行きます。 (I will go tomorrow.) | こちらがメニューでございます。 (Here is the menu — very polite.)',
      },
      {
        heading: '尊敬語 — respectful language',
        text: 'Used for the actions of someone above you (teacher, boss, customer). It raises them. Many verbs have special forms; others use お + stem + になる.',
        pattern: 'お + V-stem + になる',
        example: '先生がいらっしゃいます。 (The teacher is here / is coming.) | 社長は何を召し上がりますか。 (What will the president have to eat?) | 何時にお帰りになりますか。 (What time will you go home?)',
      },
      {
        heading: '謙譲語 — humble language',
        text: 'Used for your own actions towards someone above you. It lowers you. Pattern: お + stem + する.',
        pattern: 'お + V-stem + する',
        example: '田中と申します。 (My name is Tanaka.) | 明日、そちらに参ります。 (I will come to your place tomorrow.) | お荷物をお持ちします。 (I’ll carry your luggage.)',
      },
      {
        heading: 'Special verbs to learn first',
        text: 'Plain → respectful / humble: いる → いらっしゃる / おる · 行く・来る → いらっしゃる / 参る · 言う → おっしゃる / 申す · 食べる → 召し上がる / いただく · 見る → ご覧になる / 拝見する · する → なさる / いたす.',
        example: '先生がそうおっしゃいました。 (The teacher said so.) | 資料を拝見しました。 (I looked at the documents.)',
        mistakes: [
          { wrong: '私がいらっしゃいます。', right: '私が参ります。', why: 'Never use respectful forms for yourself.' },
        ],
      },
    ],
    sources: [
      { title: 'Tae Kim — Honorific and humble forms', url: 'https://guidetojapanese.org/learn/grammar/honorific' },
    ],
  },
];
