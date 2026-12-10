import { movies } from './movies.js';

// The catalog: every scene, plus helpers to search, filter and relate them.

// ./images/name.png|jpg -> ./images/thumbs/name.jpg (made by make-thumbs.ps1 or the Upload tab)
const thumbOf = image => image.replace(/\/([^/]+)\.(png|jpe?g)$/i, '/thumbs/$1.jpg');

export const scenes = movies.map(scene => ({
  mood: [],
  visualTags: [],
  extraTags: [],
  movieTags: [],
  thumb: thumbOf(scene.image), // small JPEG for grids and lists; image: full PNG
  ...scene,
}));

export const byId = Object.fromEntries(scenes.map(scene => [scene.id, scene]));

export const getScene = id => byId[id] || null;

// Scenes that share the director, mood or visual language, best first.
export function relatedTo(scene, list = scenes) {
  if (!scene) return [];
  return list
    .filter(other => other.id !== scene.id)
    .map(other => {
      let score = 0;
      if (other.show === scene.show) score += 4;
      if (other.director === scene.director) score += 5;
      score += other.mood.filter(m => scene.mood.includes(m)).length * 3;
      score += other.visualTags.filter(v => scene.visualTags.includes(v)).length * 2;
      return { ...other, score };
    })
    .sort((a, b) => b.score - a.score);
}

const unique = values => [...new Set(values)].sort((a, b) => a.localeCompare(b));

// Values for the filter chips.
export function facets(list = scenes) {
  return {
    show: unique(list.map(s => s.show)),
    mood: unique(list.flatMap(s => s.mood)),
    tag: unique(list.flatMap(s => s.visualTags)),
  };
}

// filters: { query, show, mood, tag }. Chips must all match; every word of the query
// must match some field.
export function filterScenes(list, { query = '', show = '', mood = '', tag = '' } = {}) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return list.filter(scene => {
    if (show && scene.show !== show) return false;
    if (mood && !scene.mood.includes(mood)) return false;
    if (tag && !scene.visualTags.includes(tag)) return false;
    if (!words.length) return true;
    const haystack = [
      scene.title, scene.show, scene.director || '', String(scene.year || ''),
      ...scene.mood, ...scene.visualTags, ...scene.extraTags, ...scene.movieTags,
    ].join(' ').toLowerCase();
    return words.every(word => haystack.includes(word));
  });
}

// "bb001:2,oldboy001:1" <-> { bb001: 2, oldboy001: 1 }. Old share links use this format.
export function parseSelection(text) {
  const selection = {};
  String(text || '').replace(/^#?\/?/, '').split(',').forEach(part => {
    const [id, qty] = part.split(':').map(s => s && s.trim());
    const n = Number(qty);
    if (id && byId[id] && Number.isInteger(n) && n > 0) selection[id] = Math.min(n, 99);
  });
  return selection;
}

export const formatSelection = selection =>
  Object.entries(selection)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => `${id}:${qty}`)
    .join(',');
