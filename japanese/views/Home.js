import MainHeader from 'components/MainHeader.js';
import PhraseToRuby from 'components/PhraseToRuby.js';
import LinkCard from 'components/LinkCard.js';
import template from 'templates/Home.js';

import { getSnapshot, isRouteUnlocked } from 'data/progression.js';

// Cards of the "What's in here" grid. Locked sections show a 🔒 and what they need (components/LinkCard.js).
const SECTIONS = [
  { to: '/roadmap', title: 'Roadmap', text: 'Not sure where to start? A suggested order through everything below, starting with dropping romaji.' },
  { to: '/progress', title: 'Progress', text: 'Your streak, when you started, and how every kana, word, verb and adjective is going, all in one place.' },
  { to: '/hiragana-practice', title: 'Hiragana Practice', text: 'Drill hiragana characters and hiragana words, with typing and multiple-choice modes.' },
  { to: '/hiragana-keyboard', title: 'Kana Keyboard', text: 'Quick drills to practice recognizing and typing hiragana and katakana.' },
  { to: '/katakana-practice', title: 'Katakana Practice', text: 'Same drills as hiragana, for katakana characters and loanwords.' },
  { to: '/topics', title: 'Topics', text: 'Grammar and vocabulary explained by JLPT level, with examples, common mistakes and what to study next.' },
  { to: '/common-phrases', title: 'Common Phrases', text: 'A running list of everyday phrases I\'ve picked up, with furigana and translations.' },
  { to: '/kanji-meaning', title: 'Kanji Practice', text: 'Write the reading in hiragana or the word itself in kanji, by JLPT-adjacent vocabulary.' },
  { to: '/kanji-radicals', title: 'Kanji Radicals', text: 'Build a kanji from its parts: put 亻 and 木 in place to make 休, or 言, 五 and 口 to make 語.' },
  { to: '/verbs-practice', title: 'Verb Practice', text: 'Conjugation practice for godan, ichidan and irregular verbs, by JLPT level.' },
  { to: '/adjectives-practice', title: 'Adjective Practice', text: 'Multiple-choice meanings and hiragana typing drills for い and な adjectives, by JLPT level.' },
  { to: '/location-practice', title: 'Location Practice', text: 'See where an icon is and pick (or type) the word: 上, 下, 隣, 後ろ, 中...' },
  { to: '/colors-practice', title: 'Colors Practice', text: 'See a color (and something that color) and pick or type its name: 赤, 青, 黄色, 緑...' },
  { to: '/animals-practice', title: 'Animals Practice', text: 'See an animal where it lives and pick or type its name: 犬, 猫, 馬, ライオン...' },
  { to: '/emotions-practice', title: 'Emotions Practice', text: 'See a face and pick or type how they feel: 嬉しい, 悲しい, 怖い, 眠い...' },
  { to: '/speech-practice', title: 'Speech Practice', text: 'Say a word out loud and check your pronunciation with your browser\'s speech recognition. A small test for now.' },
  { to: '/translations', title: 'Translations', text: 'Fan translations of books and stories I\'m reading, alongside the original text.' },
  { to: '/games', title: 'Games', text: 'Play with what you know: Tutti Frutti alone or online with friends, falling Kotoba Blocks, or a kana word search, alone or online.' },
  { to: '/print-practice', title: 'Print Practice', text: 'Printable handwriting worksheets for kana and kanji.' },
  { to: '/settings', title: 'Settings', text: 'Edit every practice pool in one place: search, filter by JLPT level or memory, include or exclude words in bulk.' },
  { to: '/donate', title: 'Donate ♥', text: 'Found this useful? Here\'s how you can help me keep it going. I\'d be so grateful.' },
];

export default {
  components: {
    MainHeader,
    PhraseToRuby,
    LinkCard,
  },
  data() {
    return {
      sections: SECTIONS,
      snapshot: getSnapshot(),
    };
  },
  computed: {
    hasLocked() {
      return this.sections.some(({ to }) => !isRouteUnlocked(to, this.snapshot));
    },
  },
  template,
}
