// Tutti Frutti: one field per column for the current letter, with live feedback.
// In the kana modes romaji typing becomes kana (Settings > Typing), katakana mode writes katakana.
//
//   <TuttiAnswerGrid :columns="['name', 'food']" :letter="'か'" mode="hiragana"
//                    :answers="answers" @answer="(colId, word) => ..." :disabled="locked" />

import { columnOf } from 'data/games/tutti-columns.js';
import { checkAnswer, REASON_TEXT, MAX_ANSWER, fixLongVowel } from 'data/games/tutti.js';
import { romajiInput, romajiToKana } from 'data/romaji-input.js';
import { toKatakana } from 'data/kana-romaji.js';

export default {
  props: {
    columns: { type: Array, required: true },
    letter: { type: String, required: true },
    mode: { type: String, required: true },
    answers: { type: Object, default: () => ({}) },
    disabled: Boolean,
  },
  emits: ['answer'], // (colId, word): the parent merges it, so quick edits in two fields never overwrite each other
  data() {
    return {
      MAX_ANSWER,
    };
  },
  computed: {
    rows() {
      return this.columns.map(id => {
        const word = this.answers[id] || '';
        const check = checkAnswer(word, this.letter, this.mode);
        return {
          ...columnOf(id),
          word,
          state: !word.trim() ? '' : check.ok ? 'ok' : 'bad',
          reason: check.ok || !word.trim() ? '' : REASON_TEXT[check.reason],
        };
      });
    },
    placeholder() {
      if (this.mode === 'kanji') return `a word with ${this.letter}`;
      return `${this.letter}...`;
    },
  },
  methods: {
    onInput(id, event) {
      const typed = event.target.value;
      let text = typed;
      if (this.mode !== 'kanji' && romajiInput.on && /[a-z]/i.test(text)) {
        text = romajiToKana(text.toLowerCase());
        if (this.mode === 'katakana') text = toKatakana(text);
      }
      // "-" (or any dash) is the long vowel mark: レ + - = レー, also after the kana is already there
      text = fixLongVowel(text);
      if (text !== typed) event.target.value = text;
      this.$emit('answer', id, text.slice(0, MAX_ANSWER));
    },
    onBlur(id, event) {
      // a lone n at the end is ん once the person leaves the field
      if (this.mode === 'kanji' || !romajiInput.on || !/n$/i.test(event.target.value)) return;
      let text = romajiToKana(event.target.value.toLowerCase(), { final: true });
      if (this.mode === 'katakana') text = toKatakana(text);
      this.$emit('answer', id, text);
    },
    focusNext(index) {
      const inputs = this.$el.querySelectorAll('input');
      inputs[index + 1]?.focus();
    },
  },
  template: /*html*/`
    <ol class="tutti-grid">
      <li v-for="(row, index) in rows" :key="row.id" class="tutti-field" :class="row.state">
        <label :for="'tutti-' + row.id">
          <span class="tutti-col-jp" lang="ja">{{ row.jp }}</span>
          <span class="tutti-col-en">{{ row.en }}</span>
        </label>
        <div class="tutti-input-wrap">
          <input
            :id="'tutti-' + row.id"
            type="text"
            lang="ja"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            :maxlength="MAX_ANSWER"
            :placeholder="placeholder"
            :value="row.word"
            :disabled="disabled"
            :aria-invalid="row.state === 'bad'"
            :aria-describedby="row.reason ? 'tutti-why-' + row.id : undefined"
            @input="onInput(row.id, $event)"
            @blur="onBlur(row.id, $event)"
            @keydown.enter.prevent="focusNext(index)"
          />
          <span class="tutti-mark" aria-hidden="true">{{ row.state === 'ok' ? '✓' : row.state === 'bad' ? '✗' : '' }}</span>
        </div>
        <small v-if="row.reason" :id="'tutti-why-' + row.id" class="tutti-why">{{ row.reason }}</small>
      </li>
    </ol>
  `,
};
