// /emotions-practice: a face and "{person}は（　）です。". Built on views/VisualPractice.js.

import { createVisualPractice, pick } from 'views/VisualPractice.js';
import { EMOTIONS, EMOTION_PEOPLE } from 'data/emotions.js';

export default createVisualPractice({
  category: 'emotions',
  title: 'EMOTIONS PRACTICE',
  items: EMOTIONS,
  emptyText: 'No emotions in the selected pool.',
  buildScene(emotion) {
    return { emoji: emotion.emoji, person: pick(EMOTION_PEOPLE) };
  },
  buildSentence(emotion, { person }) {
    return [{ text: person.word, reading: person.reading }, { text: 'は' }, { blank: true }, { text: 'です。' }];
  },
  // 嬉しい / 楽しい can be the same face: the options never hold two of the same family
  similar: (a, b) => a.family === b.family,
});
