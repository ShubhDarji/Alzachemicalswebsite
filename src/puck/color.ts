/** Colours chosen in the editor. Only #rrggbb is ever written into a style attribute. */
export const HEX = /^#[0-9a-f]{6}$/i;
export const hex = (v: unknown): string | undefined => (typeof v === 'string' && HEX.test(v) ? v : undefined);

/** Brand palette first, then neutrals. Editors can still pick any custom colour. */
export const SWATCHES = [
  { name: 'Navy', value: '#2b2d7c' },
  { name: 'Dark navy', value: '#1e1f5c' },
  { name: 'Red', value: '#d62828' },
  { name: 'Light navy', value: '#ecedf8' },
  { name: 'Light red', value: '#fdecec' },
  { name: 'Soft grey', value: '#f6f7f9' },
  { name: 'Grey', value: '#55656d' },
  { name: 'Black', value: '#111827' },
  { name: 'White', value: '#ffffff' },
];
