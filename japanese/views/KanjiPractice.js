import MainHeader from 'components/MainHeader.js';
import SessionHistory from 'components/SessionHistory.js';
import WordCorner from 'components/WordCorner.js';
import PhraseToRuby from 'components/PhraseToRuby.js';
import FilterMenu, { loadSelection, saveSelection } from 'components/FilterMenu.js';
import KanjiPoolMenu from 'components/KanjiPoolMenu.js';
import InfoIcons from 'components/InfoIcons.js';
import KanaSpellInput from 'components/KanaSpellInput.js';

import template from 'templates/KanjiPractice.js';

import wordsData from 'data/words.js';
import { unlockContext, wordStatus } from 'data/progression.js';
import { feedbackMixin } from 'data/feedback.js';
import { showLocked } from 'data/show-locked.js';
import { shuffle, pickDistractors } from 'tools';
import {
  MAX_MEMORY,
  getEntry,
  getCategoryEntries,
  recordAnswer,
  getStats,
  resetProgress,
  weightedPick,
} from 'data/progress.js';

const HISTORY_LIMIT = 50;
const WORD_CORRECT_DELAY = 700; // ms before moving to the next word

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const LEVELS_KEY = 'kanji-practice-levels';
// Words the user turned off in the pool. Stored as "excluded" so new words are in the pool by default.
const EXCLUDED_KEY = 'kanji-practice-excluded';

// Progress is stored per mode, so "meaning" progress never mixes with reading progress
const CATEGORY_READING = 'words-kanji';
const CATEGORY_MEANING = 'words-kanji-meaning';

// /kanji-reading (spell the reading kana by kana) and /kanji-meaning (pick the meaning):
// the route passes `mode` = 'type' | 'choice'. Kanji open by #group and by the kana already answered.
export default {
  mixins: [feedbackMixin],
  props: { mode: { type: String, default: 'choice' } },
  components: {
    MainHeader,
    SessionHistory,
    WordCorner,
    PhraseToRuby,
    FilterMenu,
    KanjiPoolMenu,
    InfoIcons,
    KanaSpellInput,
  },
  data() {
    const ctx = unlockContext();
    // kanji without a translation yet are skipped everywhere (practice, pool, counters)
    const all = wordsData.filter(({ type, meaning }) => type === 'kanji' && meaning && meaning.trim());
    const status = Object.fromEntries(all.map(item => [item.word, wordStatus(item, ctx)]));

    return {
      inputMode: this.mode, // 'type' (reading) | 'choice' (pick the meaning)
      status, // word -> { locked, needs }
      lockedPref: showLocked, // Settings > Display
      MAX_MEMORY,
      sessionHistory: [],

      words: all, // every kanji word; `status` says which ones are open
      targetWord: null,
      wordOptions: [], // meanings shown in choice mode
      wrongOptions: [], // meanings already tried wrong for the current word
      spellRound: 0, // new value = the spelling input starts over
      wordStatus: "",
      wordStatusClass: "status",
      wordScore: 0,
      wordStreak: 0,
      wordRevealed: false, // answer was revealed, Enter / Skip goes to the next word
      wordLocked: false, // correct answer shown, waiting for the next word
      wordTimer: null,
      wordProgressVersion: 0, // bumped after each save so the memory bar/stats refresh
      levelOptions: LEVELS.map(level => ({ key: level, label: level })),
      selectedLevels: loadSelection(LEVELS_KEY, LEVELS).filter(l => LEVELS.includes(l)),
      excludedWords: loadSelection(EXCLUDED_KEY, []),
    }
  },
  computed: {
    category() {
      return this.inputMode === 'choice' ? CATEGORY_MEANING : CATEGORY_READING;
    },
    wordMemory() {
      this.wordProgressVersion; // reactive dependency, progress lives in localStorage
      return this.targetWord ? getEntry(this.category, this.targetWord.word).memory : 0;
    },
    wordStats() {
      this.wordProgressVersion;
      return getStats(this.category, this.filteredWords.map(({ word }) => word));
    },
    // Long words would overflow the card at the default size
    wordPromptStyle() {
      const length = this.targetWord ? [...this.targetWord.word].length : 0;
      const size = length > 7 ? 32 : length > 5 ? 40 : length > 3 ? 52 : 64;
      return { fontSize: size + 'px' };
    },
    // Words that pass the JLPT filter. With every level selected nothing is filtered,
    // so words without a level still show up.
    levelWords() {
      if (this.selectedLevels.length === LEVELS.length) return this.words;
      return this.words.filter(({ level }) => this.selectedLevels.includes(level));
    },
    openWords() {
      return this.words.filter(({ word }) => !this.status[word].locked);
    },
    lockedCount() {
      return this.words.length - this.openWords.length;
    },
    excludedSet() {
      return new Set(this.excludedWords);
    },
    // The practice pool: JLPT filter AND not turned off in the pool matrix
    filteredWords() {
      return this.levelWords.filter(({ word }) => !this.status[word].locked && !this.excludedSet.has(word));
    },
    // word -> memory for the current mode. One read of localStorage, not one per cell.
    memoryMap() {
      this.wordProgressVersion; // reactive dependency
      return Object.fromEntries(
        getCategoryEntries(this.category).map(([word, entry]) => [word, entry.memory])
      );
    },
    // What the pool matrix shows: every word of the selected JLPT levels
    poolItems() {
      return this.levelWords.map(({ word, reading, meaning, level, tags }) => ({
        word,
        reading,
        meaning,
        level,
        tags,
        locked: this.status[word].locked,
        needs: this.status[word].needs,
        memory: this.memoryMap[word] ?? 0,
      }));
    },
  },
  methods: {
    pushHistory(entry) {
      this.sessionHistory.unshift({ ...entry, id: Date.now() + '-' + Math.random() });
      if (this.sessionHistory.length > HISTORY_LIMIT) {
        this.sessionHistory.length = HISTORY_LIMIT;
      }
    },
    setInputMode(value) {
      this.inputMode = value;
      this.newWordTarget();
    },
    clearWordTimer() {
      clearTimeout(this.wordTimer);
      this.wordTimer = null;
    },
    buildMeaningOptions(target) {
      // wrong answers: the practice pool first, then the selected JLPT levels, then every kanji word
      const meanings = list => list.map(({ meaning }) => meaning);
      const distractors = pickDistractors(target.meaning, [
        meanings(this.filteredWords),
        meanings(this.openWords),
        meanings(this.words),
      ]);
      return shuffle([target.meaning, ...distractors]);
    },
    newWordTarget() {
      this.clearWordTimer();

      // avoid showing the same word twice in a row when there are other options
      const previous = this.targetWord?.word;
      const pool = this.filteredWords.length > 1
        ? this.filteredWords.filter(({ word }) => word !== previous)
        : this.filteredWords;

      const word = weightedPick(this.category, pool, item => item.word);

      this.spellRound++;
      this.wordOptions = [];
      this.wrongOptions = [];
      this.wordRevealed = false;
      this.wordLocked = false;

      if (!word) {
        this.targetWord = null;
        this.wordStatus = this.openWords.length
          ? 'No kanji words in the selected pool.'
          : 'No kanji open yet. Answer more hiragana and kanji will open here.';
        this.wordStatusClass = 'status bad';
        return;
      }

      this.targetWord = word;

      if (this.inputMode === 'choice') {
        this.wordOptions = this.buildMeaningOptions(word);
        this.wordStatus = 'Pick the meaning of this word';
      } else {
        this.wordStatus = 'Spell the reading in hiragana, kana by kana';
      }
      this.wordStatusClass = 'status';
      this.$nextTick(() => this.focusInput());
    },

    // --- type mode: the spelling input reports every wrong kana and the finished word ---
    onMistake(typed) {
      this.wordStatus = `Wrong: "${typed}"`;
      this.wordStatusClass = 'status bad';
      this.flash(false, 0);
    },
    // one answer per word: right when no kana needed a second try
    onSpelled({ mistakes }) {
      if (!this.targetWord || this.wordLocked || this.wordRevealed) return;

      const { word, reading, meaning } = this.targetWord;
      const correct = mistakes === 0;

      recordAnswer(CATEGORY_READING, word, correct);
      this.flash(correct, correct ? this.wordStreak + 1 : 0);
      this.wordProgressVersion++;

      this.pushHistory({
        type: 'word',
        prompt: word,
        detail: reading + ' | ' + meaning,
        chosen: correct ? reading : `${mistakes} wrong kana`,
        correctAnswer: reading,
        isCorrect: correct,
      });

      this.wordScore++;
      this.wordStreak = correct ? this.wordStreak + 1 : 0;
      this.wordStatus = `${correct ? 'Correct!' : 'Done.'} ${reading} = ${meaning}`;
      this.wordStatusClass = correct ? 'status ok' : 'status fair';
      this.wordLocked = true;
      this.wordTimer = setTimeout(() => this.newWordTarget(), WORD_CORRECT_DELAY * 2);
    },
    // the Check button
    checkWordAnswer() {
      if (this.$refs.wordInput) this.$refs.wordInput.submit();
    },

    chooseMeaning(option) {
      if (!this.targetWord || this.wordLocked || this.wordRevealed) return;
      if (this.wrongOptions.includes(option)) return;

      const { word, reading, meaning } = this.targetWord;
      const correct = option === meaning;

      recordAnswer(CATEGORY_MEANING, word, correct);
      this.flash(correct, correct ? this.wordStreak + 1 : 0);
      this.wordProgressVersion++;

      this.pushHistory({
        type: 'word',
        prompt: word,
        detail: reading,
        chosen: option,
        correctAnswer: meaning,
        isCorrect: correct,
      });

      if (correct) {
        this.wordScore++;
        this.wordStreak++;
        this.wordStatus = `Correct! ${meaning} (${reading})`;
        this.wordStatusClass = 'status ok';
        this.wordLocked = true;
        this.wordTimer = setTimeout(() => this.newWordTarget(), WORD_CORRECT_DELAY);
      } else {
        this.wordStreak = 0;
        this.wrongOptions.push(option);
        this.wordStatus = 'Not quite, try another one.';
        this.wordStatusClass = 'status bad';
      }
    },
    revealWordAnswer() {
      if (!this.targetWord || this.wordLocked) return;

      const { word, reading, meaning } = this.targetWord;
      const isChoice = this.inputMode === 'choice';

      // giving up counts as a miss, once per word
      if (!this.wordRevealed) {
        recordAnswer(this.category, word, false);
        this.wordProgressVersion++;
        this.wordStreak = 0;
        this.flash(false);
        this.pushHistory({
          type: 'word',
          prompt: word,
          detail: isChoice ? reading : meaning,
          chosen: '(revealed)',
          correctAnswer: isChoice ? meaning : reading,
          isCorrect: false,
        });
      }

      this.wordRevealed = true;
      if (!isChoice && this.$refs.wordInput) this.$refs.wordInput.reveal();
      this.wordStatus = isChoice
        ? `Answer: ${meaning} (${reading}). Press Skip for the next word.`
        : `Answer: ${reading} (${word}). Press Enter for the next word.`;
      this.wordStatusClass = 'status';
      this.focusInput();
    },
    resetWordScore() {
      this.wordScore = 0;
      this.wordStreak = 0;
      // only the current mode's progress is reset
      resetProgress(this.category);
      this.wordProgressVersion++;
      this.wordStatus = 'Score and memory reset.';
      this.wordStatusClass = 'status';
      this.$nextTick(() => this.focusInput());
    },
    focusInput() {
      this.$refs.wordInput && this.$refs.wordInput.focus();
    },
    onDocumentClick() {
      this.focusInput();
    },
    // After a filter change, pick a new word only if the current one left the pool
    // (or if there was none because the pool was empty).
    refreshTargetIfNeeded() {
      if (!this.targetWord || !this.filteredWords.includes(this.targetWord)) {
        this.newWordTarget();
      }
    },
    setLevels(levels) {
      this.selectedLevels = levels;
      saveSelection(LEVELS_KEY, levels);
      this.refreshTargetIfNeeded();
    },
    setExcluded(words) {
      this.excludedWords = words;
      saveSelection(EXCLUDED_KEY, words);
      this.refreshTargetIfNeeded();
    },
  },
  watch: {
    // /kanji-reading and /kanji-meaning use this same component
    mode(value) {
      this.setInputMode(value);
    },
  },
  mounted() {
    this.newWordTarget();
    document.addEventListener("click", this.onDocumentClick);
  },
  beforeUnmount() {
    this.clearWordTimer();
    document.removeEventListener("click", this.onDocumentClick);
  },
  template
}