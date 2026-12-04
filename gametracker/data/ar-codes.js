// Action Replay DS "write" codes: "TAAAAAAA VVVVVVVV"
//   T = 0: 32-bit write, 1: 16-bit write, 2: 8-bit write, at address 0x0AAAAAAA
// The data files keep each field as "TAAAAAAA <value or value prefix>"; a full 8-digit
// value is the field's default (usually its max), a shorter one is just padding.

const WIDTH = { 0: 8, 1: 4, 2: 2 }; // hex digits of the value

export const cleanHex = value => String(value ?? '').replace(/[^0-9a-f]/gi, '').toUpperCase();

export function parseField(name, raw) {
  const [address = '', value = ''] = raw.trim().split(/\s+/);
  const width = WIDTH[address[0]] ?? 8;
  return {
    name,
    address: address.toUpperCase(),
    width,
    bits: width * 4,
    max: 16 ** width - 1,
    defaultValue: value.length === 8 ? value.slice(8 - width).toUpperCase() : '',
  };
}

// { 'HP': '021D0FF8 05F5E0FF', … } -> [field, …]
export const parseFields = table => Object.entries(table).map(([name, raw]) => parseField(name, raw));

// one code line; value is hex, cut / padded to the field's width
export function code(field, value) {
  const hex = cleanHex(value).slice(-field.width).padStart(field.width, '0');
  return `${field.address} ${hex.padStart(8, '0')}`;
}

// codes + optional "; label" lines above each one
export const render = (lines, labels) => lines
  .map(({ label, line }) => (labels && label ? `; ${label}\n${line}` : line))
  .join('\n');

// start address + i * step, keeping the type digit
export function sweep({ start, count, step, value }) {
  const address = cleanHex(start).padStart(8, '0').slice(-8);
  const field = parseField('', address);
  const base = parseInt(address.slice(1), 16);
  const lines = [];
  for (let i = 0; i < count; i++) {
    const at = (base + i * step).toString(16).toUpperCase().padStart(7, '0').slice(-7);
    lines.push({ label: `+${(i * step).toString(16).toUpperCase()}`, line: code({ ...field, address: address[0] + at }, value) });
  }
  return lines;
}
