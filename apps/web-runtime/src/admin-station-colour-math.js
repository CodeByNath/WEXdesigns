/** Colour conversions for the Foundation picker. A colour is a `#rrggbb` string. */

/** Reads `#rgb` or `#rrggbb`, with or without `#`, in any case. @param {string} value @returns {string | null} */
export function parseHex(value) {
  const digits = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())?.[1];
  if (!digits) return null;
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits;
  return `#${full.toLowerCase()}`;
}

/** @param {string} hex @returns {[number, number, number]} Red, green and blue from 0 to 1. */
function channels(hex) {
  const at = (/** @type {number} */ start) => parseInt(hex.slice(start, start + 2), 16) / 255;
  return [at(1), at(3), at(5)];
}

/** @param {string} hex @returns {{ h: number, s: number, v: number }} Hue 0 to 360; saturation and brightness 0 to 1. */
export function hexToHsv(hex) {
  const [r, g, b] = channels(hex);
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  let sector = 0;
  if (range && max === r) sector = ((g - b) / range + 6) % 6;
  else if (range && max === g) sector = (b - r) / range + 2;
  else if (range) sector = (r - g) / range + 4;
  return { h: sector * 60, s: max ? range / max : 0, v: max };
}

/** @param {{ h: number, s: number, v: number }} colour @returns {string} */
export function hsvToHex({ h, s, v }) {
  const channel = (/** @type {number} */ offset) => {
    const k = (offset + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, '0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

/** Whether black or white text reads better on a colour (WCAG relative luminance). @param {string} hex @returns {'black' | 'white'} */
export function inkFor(hex) {
  const linear = (/** @type {number} */ value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = channels(hex);
  const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? 'black' : 'white';
}
