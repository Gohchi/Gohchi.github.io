// Quest types, in the order they are shown. To add one, add a line here (keep the ids stable:
// they are stored in every quest).
export const TYPES = [
  { id: 'supermercado', label: 'Supermercado', icon: '🛒' },
  { id: 'farmacia', label: 'Farmacia', icon: '💊' },
  { id: 'casa', label: 'Casa', icon: '🏠' },
  { id: 'tramites', label: 'Trámites', icon: '📜' },
  { id: 'compras', label: 'Compras', icon: '🛍️' },
  { id: 'salidas', label: 'Salidas', icon: '🗺️' },
  { id: 'negocio', label: 'Negocio', icon: '💼' },
  { id: 'otros', label: 'Otros', icon: '⚔️' },
];

const FALLBACK = TYPES[TYPES.length - 1];

export const DEFAULT_TYPE = TYPES[0].id;

export const typeOf = id => TYPES.find(type => type.id === id) || FALLBACK;
