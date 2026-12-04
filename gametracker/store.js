import { reactive, watch } from 'vue';

import { GAMES, trackable, sectionTotal } from 'data/games.js';

// Progress, saved in this browser:
//   { [gameId]: { [sectionId]: { [itemId]: true | unlockedTiers } } }
const STORAGE_KEY = 'gametracker-progress-v1';

// The old Disgaea 3 tracker saved { [classId]: unlockedTiers } under "D3-classes"
// (and before that under "classes"). Bring it over once.
function migrateLegacy(progress) {
  try {
    const legacy = localStorage.getItem('D3-classes') ?? localStorage.getItem('classes');
    if (!legacy) return progress;
    const parsed = JSON.parse(legacy);
    const tiers = GAMES.find(game => game.id === 'disgaea-3').sections.find(section => section.id === 'tiers');
    const ids = new Set(tiers.items.map(item => item.id));
    const current = progress['disgaea-3']?.tiers || {};
    const migrated = Object.fromEntries(Object.entries(parsed)
      .filter(([id, value]) => ids.has(id) && Number.isInteger(value) && value > 0)
      .map(([id, value]) => [id, Math.max(value, current[id] || 0)]));
    if (Object.keys(migrated).length) {
      progress['disgaea-3'] = { ...progress['disgaea-3'], tiers: { ...current, ...migrated } };
    }
    localStorage.removeItem('D3-classes');
    localStorage.removeItem('classes');
  } catch (error) {
    console.warn('[gametracker] could not migrate the old Disgaea 3 data', error);
  }
  return progress;
}

function load() {
  let progress = {};
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === 'object') progress = saved;
  } catch { /* corrupted: start over */ }
  return migrateLegacy(progress);
}

export const progressStore = reactive({
  data: load(),

  section(gameId, sectionId) {
    return this.data[gameId]?.[sectionId] || {};
  },
  value(gameId, sectionId, itemId) {
    return this.section(gameId, sectionId)[itemId];
  },
  set(gameId, sectionId, itemId, value) {
    const game = (this.data[gameId] ||= {});
    const section = (game[sectionId] ||= {});
    if (!value) delete section[itemId];
    else section[itemId] = value;
  },
  toggle(gameId, sectionId, itemId) {
    this.set(gameId, sectionId, itemId, !this.value(gameId, sectionId, itemId));
  },
  // tiers: tap tier i -> i + 1 unlocked; tap the last unlocked one again -> one less
  setTier(gameId, sectionId, itemId, index) {
    const current = this.value(gameId, sectionId, itemId) || 0;
    this.set(gameId, sectionId, itemId, current === index + 1 ? index : index + 1);
  },

  // { done, total }
  sectionStats(gameId, section) {
    const saved = this.section(gameId, section.id);
    const done = section.type === 'tiers'
      ? section.items.reduce((sum, item) => sum + Math.min(saved[item.id] || 0, item.tiers.length), 0)
      : section.items.filter(item => saved[item.id]).length;
    return { done, total: sectionTotal(section) };
  },
  gameStats(game) {
    return trackable(game).reduce((sum, section) => {
      const s = this.sectionStats(game.id, section);
      return { done: sum.done + s.done, total: sum.total + s.total };
    }, { done: 0, total: 0 });
  },

  resetGame(gameId) {
    delete this.data[gameId];
  },

  exportJson() {
    return JSON.stringify({ app: 'gametracker', version: 1, savedAt: new Date().toISOString(), progress: this.data }, null, 2);
  },
  importJson(text) {
    const parsed = JSON.parse(text);
    const progress = parsed?.progress ?? parsed;
    if (!progress || typeof progress !== 'object' || Array.isArray(progress)) throw new Error('Not a Game Tracker backup');
    this.data = progress;
  },
});

function save(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('[gametracker] could not save progress', error);
  }
}

// right away too: the legacy migration above already removed the old keys
save(progressStore.data);
watch(() => progressStore.data, save, { deep: true });
