// Shared view for the picture practices of the "Visual" menu group (colors, animals...).
// It works like /location-practice: a picture, a sentence with a blank, and the word to answer:
//   choice mode  pick it among 4 (written in kanji or in kana, switch in the header)
//   type mode    spell the reading kana by kana (the meaning is shown)
// Progress is kept per word in its own category (key = the word).
//
// createVisualPractice(config) returns the view component:
//   category      progress category and storage-key prefix ('colors' -> colors-practice-levels...)
//   title         header title
//   items         [{ word, reading, meaning, level, group, ... }]
//   emptyText     shown when the pool is empty
//   buildScene(item)        -> { emoji?, swatch?, place?: { emoji } }  what the picture shows
//   buildSentence(item, scene) -> [{ text, reading? } | { blank: true }]
//   similar(a, b)  optional: true when two words can fit the same picture (青 / 水色):
//                  the options never hold two similar words

import MainHeader from 'components/MainHeader.js';
import SessionHistory from 'components/SessionHistory.js';
import WordCorner from 'components/WordCorner.js';
import FilterMenu, { loadSelection, saveSelection } from 'components/FilterMenu.js';
import KanjiPoolMenu from 'components/KanjiPoolMenu.js';
import InfoIcons from 'components/InfoIcons.js';
import KanaSpellInput from 'components/KanaSpellInput.js';
import PhraseToRuby from 'components/PhraseToRuby.js';

import template from 'templates/VisualPractice.js';

import { feedbackMixin } from 'data/feedback.js';
import { shuffle, alignFurigana } from 'tools';
import {
  MAX_MEMORY,
  getEntry,
  getCategoryEntries,
  recordAnswer,
  getStats,
  resetProgress,
  weightedPick,
} from 'data/progress.js';

import { furiganaStore } from 'store';

const HISTORY_LIMIT = 50;
const CORRECT_DELAY = 1100; // ms before moving to the next picture
const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const KANJI = /[\u4e00-\u9faf\u3400-\u4dbf々]/;

export const pick = list => list[Math.floor(Math.random() * list.length)];

export function createVisualPractice(config) {
  const {
    category,
    title,
    items,
    emptyText = 'No words in the selected pool.',
    buildScene,
    buildSentence,
    similar = () => false,
  } = config;

  const key = name => `${category}-practice-${name}`;
  const LEVELS_KEY = key('levels');
  const INPUT_MODE_KEY = key('input-mode');
  const SCRIPT_KEY = key('script');
  const EXCLUDED_KEY = key('excluded'); // words turned off in the pool (new words are in by default)

  return {
    mixins: [feedbackMixin],
    components: {
      MainHeader,
      SessionHistory,
      WordCorner,
      FilterMenu,
      KanjiPoolMenu,
      InfoIcons,
      KanaSpellInput,
      PhraseToRuby,
    },
    data() {
      return {
        title,
        emptyText,
        inputMode: localStorage.getItem(INPUT_MODE_KEY) === 'type' ? 'type' : 'choice',
        script: localStorage.getItem(SCRIPT_KEY) === 'kana' ? 'kana' : 'kanji', // how the options are written
        MAX_MEMORY,
        sessionHistory: [],
        furiganaStore,

        levelOptions: LEVELS.map(level => ({ key: level, label: level })),
        selectedLevels: loadSelection(LEVELS_KEY, LEVELS).filter(l => LEVELS.includes(l)),
        excludedWords: loadSelection(EXCLUDED_KEY, []),

        target: null,
        scene: null,
        sentence: [],
        options: [],
        wrongOptions: [],
        spellRound: 0,
        status: '',
        statusClass: 'status',
        score: 0,
        streak: 0,
        revealed: false, // answer shown (counted as a miss)
        locked: false, // correct answer shown, waiting for the next picture
        timer: null,
        progressVersion: 0, // bumped after each save so the memory bar / stats / pool refresh
      };
    },
    computed: {
      levelItems() {
        if (this.selectedLevels.length === LEVELS.length) return items;
        return items.filter(({ level }) => this.selectedLevels.includes(level));
      },
      filteredItems() {
        const excluded = new Set(this.excludedWords);
        return this.levelItems.filter(({ word }) => !excluded.has(word));
      },
      memory() {
        this.progressVersion; // reactive dependency, progress lives in localStorage
        return this.target ? getEntry(category, this.target.word).memory : 0;
      },
      stats() {
        this.progressVersion;
        return getStats(category, this.filteredItems.map(({ word }) => word));
      },
      poolItems() {
        this.progressVersion;
        const entries = Object.fromEntries(getCategoryEntries(category));
        return this.levelItems.map(({ word, reading, meaning, level, group }) => ({
          word, reading, meaning, level, tags: [group], memory: entries[word]?.memory ?? 0,
        }));
      },
      promptText() {
        return this.sentence.map(token => (token.blank ? '（　）' : token.text)).join('');
      },
    },
    methods: {
      // [{ text, rt? }] for <ruby>: only words with kanji get furigana
      rubyParts(word, reading) {
        return KANJI.test(word) ? alignFurigana(word, reading) : [{ text: word }];
      },
      pushHistory(entry) {
        this.sessionHistory.unshift({ ...entry, id: Date.now() + '-' + Math.random() });
        if (this.sessionHistory.length > HISTORY_LIMIT) this.sessionHistory.length = HISTORY_LIMIT;
      },

      // --- settings ---
      setInputMode(value) {
        this.inputMode = value;
        localStorage.setItem(INPUT_MODE_KEY, value);
        this.newTarget();
      },
      toggleScript() {
        this.script = this.script === 'kanji' ? 'kana' : 'kanji';
        localStorage.setItem(SCRIPT_KEY, this.script);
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
      refreshTargetIfNeeded() {
        if (!this.target || !this.filteredItems.includes(this.target)) this.newTarget();
      },

      buildOptions(target) {
        const chosen = [target];
        for (const item of shuffle(items)) {
          if (chosen.length === 4) break;
          if (!chosen.some(other => other === item || similar(other, item))) chosen.push(item);
        }
        const wrong = chosen.slice(1);
        return shuffle([target, ...wrong]);
      },

      // --- flow ---
      clearTimer() {
        clearTimeout(this.timer);
        this.timer = null;
      },
      newTarget() {
        this.clearTimer();

        // avoid the same word twice in a row when there are other options
        const previous = this.target?.word;
        const pool = this.filteredItems.length > 1
          ? this.filteredItems.filter(({ word }) => word !== previous)
          : this.filteredItems;
        const item = weightedPick(category, pool, entry => entry.word);

        this.spellRound++;
        this.options = [];
        this.wrongOptions = [];
        this.revealed = false;
        this.locked = false;

        if (!item) {
          this.target = null;
          this.scene = null;
          this.sentence = [];
          this.status = emptyText;
          this.statusClass = 'status bad';
          return;
        }

        this.target = item;
        this.scene = buildScene(item);
        this.sentence = buildSentence(item, this.scene);
        this.options = this.inputMode === 'choice' ? this.buildOptions(item) : [];
        this.status = this.inputMode === 'choice' ? 'What is it? Pick the word.' : 'Spell the reading, kana by kana.';
        this.statusClass = 'status';
        this.$nextTick(() => this.focusInput());
      },
      // one place for both modes: records, animates, writes the history and schedules the next picture
      grade(correct, chosen, correctAnswer) {
        const { word, reading, meaning } = this.target;

        recordAnswer(category, word, correct);
        this.progressVersion++;
        this.flash(correct, correct ? this.streak + 1 : 0);
        this.pushHistory({ type: category, prompt: this.promptText, detail: meaning, chosen, correctAnswer, isCorrect: correct });

        if (correct) {
          this.score++;
          this.streak++;
          this.status = `Correct! ${word}${reading !== word ? ` (${reading})` : ''} = ${meaning}`;
          this.statusClass = 'status ok';
          this.locked = true;
        } else {
          this.streak = 0;
        }

        // choice mode: only a correct answer moves on; type mode: the word is finished, always move on
        if (correct || this.inputMode === 'type') {
          this.timer = setTimeout(() => this.newTarget(), CORRECT_DELAY);
        }
      },
      chooseOption(option) {
        if (!this.target || this.locked || this.revealed) return;
        if (this.wrongOptions.includes(option.word)) return;

        const correct = option.word === this.target.word;
        const shown = this.script === 'kana' ? option.reading : option.word;
        const answer = this.script === 'kana' ? this.target.reading : this.target.word;
        this.grade(correct, shown, answer);

        if (!correct) {
          this.wrongOptions.push(option.word);
          this.status = 'Not quite, try another one.';
          this.statusClass = 'status bad';
        }
      },
      onMistake(typed) {
        this.status = `Wrong: "${typed}"`;
        this.statusClass = 'status bad';
        this.flash(false, 0);
      },
      onSpelled({ mistakes }) {
        if (!this.target || this.locked || this.revealed) return;

        const { reading, meaning } = this.target;
        const correct = mistakes === 0;
        this.grade(correct, correct ? reading : `${mistakes} wrong kana`, reading);
        this.status = `${correct ? 'Correct!' : 'Done.'} ${reading} = ${meaning}`;
        this.statusClass = correct ? 'status ok' : 'status fair';
      },
      checkTyped() {
        if (this.$refs.wordInput) this.$refs.wordInput.submit();
      },
      reveal() {
        if (!this.target || this.locked) return;
        const { word, reading, meaning } = this.target;

        // giving up counts as a miss, once per picture
        if (!this.revealed) {
          recordAnswer(category, word, false);
          this.progressVersion++;
          this.streak = 0;
          this.flash(false);
          this.pushHistory({ type: category, prompt: this.promptText, detail: meaning, chosen: '(revealed)', correctAnswer: reading, isCorrect: false });
        }

        this.revealed = true;
        if (this.inputMode === 'type' && this.$refs.wordInput) this.$refs.wordInput.reveal();
        const shown = `${word}${reading !== word ? ` (${reading})` : ''} = ${meaning}`;
        this.status = this.inputMode === 'choice'
          ? `Answer: ${shown}. Press Skip for the next one.`
          : `Answer: ${shown}. Press Enter for the next one.`;
        this.statusClass = 'status';
        this.focusInput();
      },
      resetScore() {
        this.score = 0;
        this.streak = 0;
        resetProgress(category);
        this.progressVersion++;
        this.status = 'Score and memory reset.';
        this.statusClass = 'status';
        this.$nextTick(() => this.focusInput());
      },
      focusInput() {
        this.$refs.wordInput && this.$refs.wordInput.focus();
      },
      onDocumentClick() {
        if (this.inputMode === 'type') this.focusInput();
      },
    },
    mounted() {
      this.newTarget();
      document.addEventListener('click', this.onDocumentClick);
    },
    beforeUnmount() {
      this.clearTimer();
      document.removeEventListener('click', this.onDocumentClick);
    },
    template,
  };
}
