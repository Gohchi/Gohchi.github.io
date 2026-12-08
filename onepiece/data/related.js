// "Related cards" (like Master Duel): other versions, the same character, the cards a card
// names in its text, the cards that name it, and its traits. Built from every set we ship
// (data/db/, cached by data/optcg-api.js), so it works offline once loaded.
import { getSources, getSourceCards } from 'data/optcg-api.js';
import { fromApi } from 'data/cards.js';

const byId = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true });
const squash = text => String(text ?? '').replace(/\s+/g, ' ').trim();

// "Roronoa Zoro (001) (Parallel)" -> "roronoa zoro" (how card text names it: [Roronoa Zoro])
export const nameKey = name => squash(String(name ?? '').replace(/(\s*\([^()]*\))+\s*$/, '')).toLowerCase();

// [Uta] and "Straw Hat Crew" in card text
function references(text) {
  const refs = new Set();
  for (const [, bracket, quoted] of String(text ?? '').matchAll(/\[([^\][]+)\]|"([^"]+)"/g)) {
    refs.add(squash(bracket || quoted));
  }
  return refs;
}

// sub_types: "Straw Hat Crew Supernovas", "Heart Pirates / The Seven Warlords of the Sea"
const parts = subTypes => String(subTypes ?? '').split('/').map(squash).filter(Boolean);
const hasWords = (part, words) => (' ' + part + ' ').includes(' ' + words + ' ');

// every set and starter deck, one copy of each card id (shared by Manage "All sets")
let allCards = null;
export function loadAllCards() {
  if (!allCards) {
    allCards = (async () => {
      const sources = await getSources();
      const results = await Promise.allSettled(sources.map(item => getSourceCards(item.id)));
      const cards = new Map();
      for (const result of results) {
        if (result.status !== 'fulfilled') continue;
        for (const raw of result.value) {
          const card = fromApi(raw);
          if (!cards.has(card.id)) cards.set(card.id, card);
        }
      }
      if (!cards.size) throw new Error('No cards');
      const failed = results.filter(result => result.status !== 'fulfilled').length;
      if (failed) allCards = null; // some sets missing: try them again next time
      return { cards: [...cards.values()], failed };
    })();
    allCards.catch(() => { allCards = null; }); // try again next time
  }
  return allCards;
}

const push = (map, key, value) => {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
};

export function buildIndex(cards) {
  const byCode = new Map();
  const byName = new Map();
  for (const card of cards) {
    push(byCode, card.code, card);
    push(byName, nameKey(card.name), card);
  }

  // --- the trait dictionary ---
  const allParts = [...new Set(cards.flatMap(card => parts(card.subTypes)))];
  const known = new Set();
  // named in card text ("Straw Hat Crew", [Land of Wano]), if some card really has it
  const refsOf = new Map(cards.map(card => [card.id, references(card.text)]));
  for (const refs of refsOf.values()) {
    for (const ref of refs) {
      if (!/[A-Za-z]{2}/.test(ref) || byName.has(ref.toLowerCase())) continue; // "1000", names
      if (allParts.some(part => hasWords(part, ref))) known.add(ref);
    }
  }
  // a whole sub_types value that starts or ends a longer one: "Navy" ("Navy SWORD")
  const derived = new Set();
  for (const part of allParts) {
    if (known.has(part)) continue;
    if (allParts.some(other => other !== part && (other.startsWith(part + ' ') || other.endsWith(' ' + part)))) derived.add(part);
  }
  // ...unless it's two of them: "Straw Hat Crew Supernovas" -> "Straw Hat Crew" + "Supernovas"
  // (the traits named in card text are never split)
  const isTrait = words => known.has(words) || derived.has(words);
  for (const part of [...derived]) {
    const words = part.split(' ');
    for (let i = 1; i < words.length; i++) {
      if (isTrait(words.slice(0, i).join(' ')) && isTrait(words.slice(i).join(' '))) {
        derived.delete(part);
        break;
      }
    }
  }
  for (const trait of derived) known.add(trait);
  const traitCache = new Map();
  // greedy longest match; words that match nothing stay together as one trait
  const splitTraits = subTypes => {
    const key = String(subTypes ?? '');
    if (traitCache.has(key)) return traitCache.get(key);
    const out = [];
    for (const part of parts(key)) {
      if (known.has(part)) { out.push(part); continue; }
      const words = part.split(' ');
      let rest = [];
      for (let i = 0; i < words.length;) {
        let j = words.length;
        while (j > i && !known.has(words.slice(i, j).join(' '))) j--;
        if (j > i) {
          if (rest.length) out.push(rest.join(' '));
          rest = [];
          out.push(words.slice(i, j).join(' '));
          i = j;
        } else {
          rest.push(words[i++]);
        }
      }
      if (rest.length) out.push(rest.join(' '));
    }
    // the source data has a few junk values ("NULL", "?", "1000")
    const traits = [...new Set(out)].filter(trait => /[A-Za-z]{2}/.test(trait) && trait !== 'NULL');
    traitCache.set(key, traits);
    return traits;
  };

  const byTrait = new Map();
  for (const card of cards) for (const trait of splitTraits(card.subTypes)) push(byTrait, trait.toLowerCase(), card);

  // reverse index: name / trait (lower case) -> the cards whose text mentions it
  const mentions = new Map();
  const named = new Map(); // card id -> { names: [nameKey], traits: [trait] }
  for (const card of cards) {
    const names = [];
    const traits = [];
    for (const ref of refsOf.get(card.id)) {
      const key = ref.toLowerCase();
      if (byName.has(key)) names.push(key);
      else if (byTrait.has(key)) traits.push(displayTrait(key));
      else continue;
      push(mentions, key, card);
    }
    named.set(card.id, { names, traits });
  }
  // a trait as cards spell it ("Straw Hat Crew")
  function displayTrait(key) {
    const card = byTrait.get(key)[0];
    return splitTraits(card.subTypes).find(trait => trait.toLowerCase() === key) || key;
  }

  const byCardId = new Map(cards.map(card => [card.id, card]));
  return { cards, byCardId, byCode, byName, byTrait, mentions, named, splitTraits, displayTrait };
}

// one card per code (the first printing), sorted; without the card itself
function unique(cards, skip) {
  const seen = new Set([skip.code]);
  const out = [];
  for (const card of [...cards].sort(byId)) {
    if (seen.has(card.code)) continue;
    seen.add(card.code);
    out.push(card);
  }
  return out;
}

export function relatedTo(card, index) {
  const key = nameKey(card.name);
  const versions = (index.byCode.get(card.code) || []).filter(other => other.id !== card.id).sort(byId);
  const sameName = unique(index.byName.get(key) || [], card);
  const own = index.named.get(card.id) || { names: [], traits: [] };
  const mentioned = unique(own.names.filter(name => name !== key).flatMap(name => index.byName.get(name) || []), card);
  const namedBy = unique((index.mentions.get(key) || []).filter(other => nameKey(other.name) !== key), card);
  // one spelling per trait ("FILM" and "Film" are the same)
  const traits = [...new Set(index.splitTraits(card.subTypes).map(trait => index.displayTrait(trait.toLowerCase())))];
  return { versions, sameName, mentioned, mentionedTraits: own.traits, namedBy, traits };
}

// a trait chip: the cards that have it, and the ones that mention it
export function traitCards(trait, index) {
  const key = trait.toLowerCase();
  const none = { code: null };
  return {
    has: unique(index.byTrait.get(key) || [], none),
    mentionedBy: unique(index.mentions.get(key) || [], none),
  };
}

// the index above, built once per page load (card dialogs, the trait filter)
let indexPromise = null;
export function loadIndex() {
  if (!indexPromise) {
    indexPromise = loadAllCards().then(({ cards }) => buildIndex(cards));
    indexPromise.catch(() => { indexPromise = null; });
  }
  return indexPromise;
}

// a card's traits, from the catalog when the card doesn't carry them (saved collection /
// sale cards only keep name, code, set…): the exact printing, else the same code
export const traitsOf = (card, index) => {
  const subTypes = card.subTypes ?? (index.byCardId.get(card.id) || index.byCode.get(card.code)?.[0])?.subTypes;
  return index.splitTraits(subTypes);
};
