// A list of words found in a game: word (with furigana when the reading differs), meaning, and how many times.
//
//   <FoundWords :items="[{ word, reading, meaning, times }]" />

export default {
  props: {
    items: { type: Array, required: true },
  },
  template: /*html*/`
    <ul class="kb-found">
      <li v-for="item in items" :key="item.word">
        <ruby v-if="item.reading && item.reading !== item.word" lang="ja">{{ item.word }}<rt>{{ item.reading }}</rt></ruby>
        <strong v-else lang="ja">{{ item.word }}</strong>
        <span class="xp-caption">{{ item.meaning }}<template v-if="item.times > 1"> · ×{{ item.times }}</template></span>
      </li>
    </ul>
  `,
};
