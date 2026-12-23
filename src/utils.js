export const TAU = Math.PI * 2;

export const rand = (a, b, random = Math.random) => a + random() * (b - a);
export const randi = (a, b, random = Math.random) =>
  Math.floor(rand(a, b, random));
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const pick = (a, random = Math.random) =>
  a[Math.floor(random() * a.length)];
export const fmt = (n) => Math.round(n).toLocaleString("en-US");
export const pad2 = (n) => String(n).padStart(2, "0");
export const angDiff = (a, b) => ((a - b + Math.PI * 3) % TAU) - Math.PI;

export function shuffle(a, random = Math.random) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

const colorCache = {};
export function colA(hex, a) {
  let c = colorCache[hex];
  if (!c) {
    c = [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
    ];
    colorCache[hex] = c;
  }
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}
