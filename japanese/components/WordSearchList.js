// The words to find, next to the word search board.
//
//   <WordSearchList :words="[{ word, meaning, found, by, color }]" clue="kana" :reveal="false" />
//
// clue: what a word shows until it is found ('kana' | 'meaning'). reveal: show everything (the round is over).
// by / color: who found it, in online games.

import { ringClass } from 'data/games/wordsearch.js';

export default {
  props: {
    words: { type: Array, required: true },
    clue: { type: String, required: true },
    reveal: { type: Boolean, default: false },
  },
  methods: { ringClass },
  template: /*html*/`
    <ul class="ws-words" aria-label="Words to find">
      <li v-for="item in words" :key="item.word" :class="{ found: item.found, missed: reveal && !item.found }">
        <span v-if="item.found" aria-label="Found">✓</span>
        <strong v-if="clue === 'kana' || item.found || reveal" lang="ja">{{ item.word }}</strong>
        <span v-if="clue === 'meaning' || item.found || reveal">{{ item.meaning }}</span>
        <span v-if="item.by" class="ws-by"><i class="ws-dot" :class="ringClass(item.color)"></i>{{ item.by }}</span>
      </li>
    </ul>
  `,
};
