// /animals-practice: an animal in its place and "動物園に（　）がいます。". Built on views/VisualPractice.js.

import { createVisualPractice } from 'views/VisualPractice.js';
import { ANIMALS, ANIMAL_PLACES } from 'data/animals.js';

export default createVisualPractice({
  category: 'animals',
  title: 'ANIMALS PRACTICE',
  items: ANIMALS,
  emptyText: 'No animals in the selected pool.',
  buildScene(animal) {
    return { emoji: animal.emoji, place: ANIMAL_PLACES[animal.place || animal.group] };
  },
  buildSentence(animal, { place }) {
    return [{ text: place.word, reading: place.reading }, { text: 'に' }, { blank: true }, { text: 'がいます。' }];
  },
});
