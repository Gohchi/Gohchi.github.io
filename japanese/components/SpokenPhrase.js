import { tokenize, alignFurigana, normalizeReading } from 'tools';

import { ruby } from 'data/kanji.js';
import { words } from 'data/words.js';

import { furiganaStore } from 'store';

// how many characters of the heard text may be skipped to find the next piece of the phrase
const SLACK = 4;

const PUNCTUATION = /[。、．，.,!?！？「」『』…・〜~\s]/;

// punctuation and spaces are ignored; katakana / hiragana and long vowels compare the same way as the practices
const normalize = text => normalizeReading(String(text ?? '').replace(/[。、．，.,!?！？「」『』…・〜~\s]/g, ''));

/**
 * Compares what the recognizer heard with a phrase.
 *
 *   matchSpeech('お父さんです。', 'おとうさんです')
 *   -> { segments: [{ surface, parts?, matched }, ...], matchedCount, total, complete }
 *
 * Words with furigana (お父さん) are one piece that matches by its written form or by its reading.
 * Everything else is compared character by character, so the user sees which kana were understood.
 * Pieces are searched in order, a little ahead of the last match, so a misheard piece doesn't spoil the rest.
 */
export const matchSpeech = (text, heard) => {
  const spoken = normalize(heard);

  const segments = [];
  tokenize(text, { ruby, words }).forEach(({ surface, entry }) => {
    if (entry) {
      const reading = entry.reading ?? entry.furigana;
      segments.push({
        surface,
        parts: alignFurigana(surface, reading, entry.parts),
        forms: [normalize(surface), normalize(reading)],
      });
      return;
    }
    for (const char of surface) {
      segments.push({ surface: char, forms: PUNCTUATION.test(char) ? [] : [normalize(char)] });
    }
  });

  let position = 0;
  segments.forEach(segment => {
    segment.matched = false;
    if (!segment.forms.length) return; // punctuation: nothing to say

    let best = -1;
    let bestLength = 0;
    for (const form of segment.forms) {
      if (!form) continue;
      const index = spoken.indexOf(form, position);
      if (index !== -1 && index - position <= SLACK && (best === -1 || index < best)) {
        best = index;
        bestLength = form.length;
      }
    }
    if (best !== -1) {
      segment.matched = true;
      position = best + bestLength;
    }
  });

  const checked = segments.filter(({ forms }) => forms.length);
  const matchedCount = checked.filter(({ matched }) => matched).length;

  return {
    segments: segments.map(({ surface, parts, matched }) => ({ surface, parts, matched })),
    matchedCount,
    total: checked.length,
    complete: checked.length > 0 && matchedCount === checked.length,
  };
};

// The phrase with the understood kana / kanji in the chopsticks color (see .spoken-seg in practice.css).
export default {
  props: {
    segments: { type: Array, default: () => [] },
  },
  data() {
    return { furiganaStore };
  },
  template: /*html*/`
    <span class="spoken-phrase">
      <span
        v-for="(segment, index) in segments" :key="index"
        class="spoken-seg"
        :class="{ matched: segment.matched }"
      >
        <template v-if="furiganaStore.showFurigana && segment.parts">
          <template v-for="(part, partIndex) in segment.parts" :key="partIndex">
            <ruby v-if="part.rt">{{ part.text }}<rp>(</rp><rt>{{ part.rt }}</rt><rp>)</rp></ruby>
            <template v-else>{{ part.text }}</template>
          </template>
        </template>
        <template v-else>{{ segment.surface }}</template>
      </span>
    </span>
  `,
};
