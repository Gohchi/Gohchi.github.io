// What to do next, per JLPT level. Shown at the end of every topic (components/TopicRecommendations.js).
//
//   practice:  sections of this app ({ to: route path, title, text }) — locked ones show a 🔒 automatically
//   resources: outside links ({ href, title, text })

export const recommendations = {
  N5: {
    practice: [
      { to: '/hiragana-practice', title: 'Hiragana', text: 'Read every N5 example without furigana help.' },
      { to: '/katakana-practice', title: 'Katakana', text: 'Loanwords show up everywhere, even at N5.' },
      { to: '/common-phrases', title: 'Common Phrases', text: 'Everyday phrases that use the grammar you just read.' },
      { to: '/verbs-practice', title: 'Verb Practice', text: 'ます／て／ない／た forms until they are automatic.' },
      { to: '/adjectives-practice', title: 'Adjective Practice', text: 'い vs な adjectives, meanings and readings.' },
      { to: '/location-practice', title: 'Location Practice', text: '上, 下, 隣, 後ろ, 中 with pictures.' },
    ],
    resources: [
      { href: 'https://guidetojapanese.org/learn/grammar', title: 'Tae Kim’s Guide', text: 'Free, clear grammar guide from the very beginning.' },
      { href: 'https://sakubi.neocities.org/', title: 'Sakubi', text: 'A fast, no-nonsense primer of the basics.' },
      { href: 'https://watanoc.com/', title: 'Watanoc', text: 'Short, easy articles for beginners, with furigana.' },
      { href: 'https://tadoku.org/japanese/en/free-books-en/', title: 'Tadoku free readers', text: 'Free graded readers, levels 0–1.' },
    ],
  },
  N4: {
    practice: [
      { to: '/verbs-practice', title: 'Verb Practice', text: 'Potential, conditional and て-forms build on solid conjugation.' },
      { to: '/kanji-meaning', title: 'Kanji meaning', text: 'Around 300 kanji by the end of N4.' },
      { to: '/adjectives-practice', title: 'Adjective Practice', text: 'Needed for ～そう and ～すぎる patterns.' },
      { to: '/common-phrases', title: 'Common Phrases', text: 'Review phrases at your level.' },
    ],
    resources: [
      { href: 'https://guidetojapanese.org/learn/grammar', title: 'Tae Kim’s Guide', text: 'Essential grammar chapters cover most of N4.' },
      { href: 'https://www3.nhk.or.jp/news/easy/', title: 'NHK News Web Easy', text: 'Real news in simple Japanese, with furigana and audio.' },
      { href: 'https://tadoku.org/japanese/en/free-books-en/', title: 'Tadoku free readers', text: 'Free graded readers, levels 1–2.' },
      { href: 'https://bunpro.jp/', title: 'Bunpro', text: 'Grammar SRS organised by JLPT level.' },
    ],
  },
  N3: {
    practice: [
      { to: '/kanji-reading', title: 'Kanji reading', text: 'Type the reading — N3 vocabulary depends on it.' },
      { to: '/kanji-meaning', title: 'Kanji meaning', text: 'Keep recognition ahead of what you read.' },
      { to: '/verbs-practice', title: 'Verb Practice', text: 'Passive and causative start from the basic forms.' },
      { to: '/translations', title: 'Translations', text: 'Read real texts side by side with a translation.' },
    ],
    resources: [
      { href: 'https://www3.nhk.or.jp/news/easy/', title: 'NHK News Web Easy', text: 'Daily reading practice at about this level.' },
      { href: 'https://www.satorireader.com/', title: 'Satori Reader', text: 'Graded stories with explanations for every sentence.' },
      { href: 'https://bunpro.jp/', title: 'Bunpro', text: 'Grammar SRS organised by JLPT level.' },
      { href: 'https://jisho.org/', title: 'Jisho', text: 'Dictionary with example sentences and JLPT tags.' },
    ],
  },
  N2: {
    practice: [
      { to: '/kanji-reading', title: 'Kanji reading', text: 'Most N2 words are kanji compounds.' },
      { to: '/translations', title: 'Translations', text: 'Practice with native texts.' },
      { to: '/speech-practice', title: 'Speech Practice', text: 'Check your pronunciation out loud.' },
    ],
    resources: [
      { href: 'https://www3.nhk.or.jp/news/', title: 'NHK News Web', text: 'Regular news, no furigana: the real thing.' },
      { href: 'https://www.imabi.org/', title: 'IMABI', text: 'In-depth grammar reference, beginner to advanced.' },
      { href: 'https://www.jlpt.jp/e/', title: 'JLPT official site', text: 'Sample questions and level descriptions.' },
    ],
  },
  N1: {
    practice: [
      { to: '/kanji-reading', title: 'Kanji reading', text: 'Rare readings and formal vocabulary.' },
      { to: '/translations', title: 'Translations', text: 'Novels and games in the original.' },
      { to: '/print-practice', title: 'Print Practice', text: 'Handwriting keeps similar kanji apart.' },
    ],
    resources: [
      { href: 'https://www.aozora.gr.jp/', title: 'Aozora Bunko', text: 'Free classic literature — full of N1 grammar.' },
      { href: 'https://www.imabi.org/', title: 'IMABI', text: 'Advanced and literary grammar explained in depth.' },
      { href: 'https://www.jlpt.jp/e/', title: 'JLPT official site', text: 'Sample questions and level descriptions.' },
    ],
  },
};
