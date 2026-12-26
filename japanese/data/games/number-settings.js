// Number settings of a game (rounds, time, players): preset pills + a custom value within [min, max].
//   row: { field, label, presets, min, max, step, fallback, unit, online }
// The limits of each game are the same as in the Firestore rules. Drawn by components/NumberSettings.js.

// a typed value -> a whole number within the limits (empty / invalid -> the default)
export function clampNumber({ min, max, fallback }, value) {
  const number = Math.round(Number(value));
  return Number.isFinite(number) && number > 0 ? Math.min(max, Math.max(min, number)) : fallback;
}
