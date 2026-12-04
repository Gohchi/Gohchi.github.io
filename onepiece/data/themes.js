// The site themes (Profile → Theme). Visitors of my public pages see them in mine.
// The colors live in styles.css ([data-theme="<key>"] palettes); "manga" themes also share the
// manga look ([data-family="manga"]: ink frames, halftone, wanted posters).
// index.html repeats the keys and the families in its early inline script: keep them in sync.
// color: the browser bar (meta theme-color).
export const THEMES = [
  { key: 'dark', label: 'Dark', group: 'Basic', family: 'plain', color: '#0b1d3a' },
  { key: 'light', label: 'Light', group: 'Basic', family: 'plain', color: '#0b1d3a' },
  { key: 'op', label: 'One Piece', group: 'Basic', family: 'manga', color: '#d7141a' },

  { key: 'luffy', label: 'Luffy', group: 'Characters', family: 'manga', color: '#f6c02c' },
  { key: 'zoro', label: 'Zoro', group: 'Characters', family: 'manga', color: '#1f4d33' },
  { key: 'chopper', label: 'Chopper', group: 'Characters', family: 'manga', color: '#f490b6' },
  { key: 'roger', label: 'Gol D. Roger', group: 'Characters', family: 'manga', color: '#0b0b0d' },
  { key: 'whitebeard', label: 'Whitebeard', group: 'Characters', family: 'manga', color: '#1d2b5a' },

  { key: 'wano', label: 'Wano', group: 'Places', family: 'manga', color: '#a3141f' },
  { key: 'egghead', label: 'Egghead', group: 'Places', family: 'manga', color: '#29c5f6' },
  { key: 'elbaph', label: 'Elbaph', group: 'Places', family: 'manga', color: '#5b3a1e' },
];

export const THEME_KEYS = THEMES.map(theme => theme.key);

// [{ name, themes }] in the order above
export const THEME_GROUPS = THEMES.reduce((groups, theme) => {
  const group = groups.find(item => item.name === theme.group);
  if (group) group.themes.push(theme);
  else groups.push({ name: theme.group, themes: [theme] });
  return groups;
}, []);
