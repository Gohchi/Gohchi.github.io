// /colors-practice: a color swatch (with something of that color when there is one) and
// "りんごの色は（　）です。" / "この色は（　）です。". Built on views/VisualPractice.js.

import { createVisualPractice, pick } from 'views/VisualPractice.js';
import { COLORS } from 'data/colors.js';

export default createVisualPractice({
  category: 'colors',
  title: 'COLORS PRACTICE',
  items: COLORS,
  emptyText: 'No colors in the selected pool.',
  buildScene(color) {
    const object = color.objects.length && Math.random() < 0.75 ? pick(color.objects) : null;
    return { swatch: color.hex, emoji: object?.emoji || '', object };
  },
  buildSentence(color, { object }) {
    const start = object
      ? [{ text: object.word, reading: object.reading }, { text: 'の' }, { text: '色', reading: 'いろ' }]
      : [{ text: 'この' }, { text: '色', reading: 'いろ' }];
    return [...start, { text: 'は' }, { blank: true }, { text: 'です。' }];
  },
  // 青 / 水色 / 紺 can look alike: the options never hold two of the same family
  similar: (a, b) => a.family === b.family,
});
