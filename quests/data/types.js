// Quest types, in the order they are shown. To add one, add a line here (keep the ids stable:
// icon: a name from data/icons.js.
// they are stored in every quest).
export const TYPES = [
  { id: 'supermercado', label: 'Supermercado', icon: 'basket' },
  { id: 'farmacia', label: 'Farmacia', icon: 'potion' },
  { id: 'casa', label: 'Casa', icon: 'house' },
  { id: 'tramites', label: 'Trámites', icon: 'scroll' },
  { id: 'compras', label: 'Compras', icon: 'bag' },
  { id: 'salidas', label: 'Salidas', icon: 'map' },
  { id: 'negocio', label: 'Negocio', icon: 'case' },
  { id: 'otros', label: 'Otros', icon: 'star' },
];

const FALLBACK = TYPES[TYPES.length - 1];

export const DEFAULT_TYPE = TYPES[0].id;

export const typeOf = id => TYPES.find(type => type.id === id) || FALLBACK;
