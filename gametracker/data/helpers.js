// Small helpers to write game data files compactly.
//
// A game:    { id, title, subtitle, platform, year, color, sections: [...] }
// A section: { id, title, type, intro?, sources?, items? }
//   type 'checklist': items = [{ id, name, how, effect?, tags?, alt?, quest?, when? }]   progress: { [itemId]: true }
//   type 'tiers':     items = [{ id, name, tiers: [names], sprite? }] progress: { [itemId]: unlockedCount }
//   type 'tool':      component = name of a component in components/tools/
// sources: [{ label, url }] where the requirements come from (community guides).

export const slug = value => String(value)
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// item('Archer', 'Level 3+ Bow mastery.', { tags: ['Postgame'], alt: 'Another guide says…' })
export const item = (name, how, extra = {}) => ({ id: extra.id || slug(name), name, how, ...extra });

export const source = (label, url) => ({ label, url });
