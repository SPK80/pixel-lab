/* Утилиты: математика, цвета, base64. */

export const clamp = (v: number, a: number, b: number): number =>
  Math.min(b, Math.max(a, v));

export const hexRgb = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16)
];

export const rgbHex = (r: number, g: number, b: number): string =>
  '#' +
  [r, g, b]
    .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
    .join('');

export function hexRgba(h: string): [number, number, number, number] {
  const [r, g, b] = hexRgb(h);
  return [r, g, b, 255];
}

export function darken(h: string, f: number): string {
  const [r, g, b] = hexRgb(h);
  return rgbHex(r * f, g * f, b * f);
}

export function b64(bytes: Uint8ClampedArray): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode.apply(
      null,
      bytes.subarray(i, i + 0x8000) as unknown as number[]
    );
  }
  return btoa(s);
}

export function unb64(str: string): Uint8ClampedArray<ArrayBuffer> {
  const s = atob(str);
  const a = new Uint8ClampedArray(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a;
}

export const util = { clamp, hexRgb, rgbHex, hexRgba, darken, b64, unb64 };
