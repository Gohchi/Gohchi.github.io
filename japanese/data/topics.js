// All topics, grouped by JLPT level (one file per level in data/topics/).
// To add a topic, add an object to the matching level file — `id` becomes its URL
// (/topics/<id>) and the key used to remember it as read, so never rename an existing one.
// The first tag of a topic is its category: grammar, vocabulary, kanji or resource.
import { n5 } from './topics/n5.js';
import { n4 } from './topics/n4.js';
import { n3 } from './topics/n3.js';
import { n2 } from './topics/n2.js';
import { n1 } from './topics/n1.js';
import { lists } from './topics/lists.js';
import { resources } from './topics/resources.js';

export const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

export const topics = [
  ...n5,
  ...lists.filter(topic => topic.JLPT_level === 'N5'),
  ...n4,
  ...n3,
  ...lists.filter(topic => topic.JLPT_level !== 'N5'),
  ...n2,
  ...n1,
  ...resources,
];

// JLPT level of a topic ('' for topics without one, e.g. some resources)
export function levelOf(topic) {
  return topic?.JLPT_level || '';
}
