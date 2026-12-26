// Copyright (c) 2026 Janat Yasser. All rights reserved.
/*
 * Helpers for drawing the README's pictures as standalone SVG files: text as outlines (each letter stored once),
 * simple shapes, and a writer that adds a title and respects reduced motion. Used by draw.mjs.
 */
import fs from 'fs';
import * as fontkit from 'fontkit';

const HERE = new URL('.', import.meta.url).pathname;
const FONTS = {};

/** Load a font from @fontsource under a short key, for example font('b', 'gabarito', 700). */
export function font(key, pkg, weight, style = 'normal', subset = 'latin') {
  FONTS[key] = fontkit.openSync(
    `${HERE}node_modules/@fontsource/${pkg}/files/${pkg}-${subset}-${weight}-${style}.woff2`,
  );
}

export const n = (v) => String(+(+v).toFixed(2));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attrs = (o = {}) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => ` ${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${typeof v === 'number' ? n(v) : v}"`)
    .join('');

export const g = (body, o) => `<g${attrs(o)}>${Array.isArray(body) ? body.join('') : body}</g>`;
export const rect = (x, y, width, height, fill, o = {}) => `<rect${attrs({ x, y, width, height, fill, ...o })}/>`;
export const circle = (cx, cy, r, fill, o = {}) => `<circle${attrs({ cx, cy, r, fill, ...o })}/>`;
export const ellipse = (cx, cy, rx, ry, fill, o = {}) => `<ellipse${attrs({ cx, cy, rx, ry, fill, ...o })}/>`;
export const path = (d, fill, o = {}) => `<path${attrs({ d, fill, ...o })}/>`;
export const line = (d, stroke, width = 2, o = {}) =>
  `<path${attrs({ d, fill: 'none', stroke, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round', ...o })}/>`;
export const use = (id, x, y, o = {}) => `<use${attrs({ href: '#' + id, x, y, ...o })}/>`;

/** A repeatable random number generator, so a picture comes out the same every time. */
export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A smooth closed curve through points. */
export function smooth(p, closed = true) {
  const m = p.length;
  const at = (i) => (closed ? p[(i + m) % m] : p[Math.max(0, Math.min(m - 1, i))]);
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}

/** An arc drawn clockwise; angles in degrees from 12 o'clock. */
export function arc(cx, cy, r, from, to) {
  const at = (a) => `${n(cx + r * Math.sin((a * Math.PI) / 180))} ${n(cy - r * Math.cos((a * Math.PI) / 180))}`;
  return `M${at(from)}A${n(r)} ${n(r)} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to)}`;
}

/** Width of a line of text. `ls` is letter spacing, as a share of the size. */
export function width(str, size, key, ls = 0) {
  const f = FONTS[key];
  return (f.layout(str).advanceWidth / f.unitsPerEm) * size + ls * size * [...str].length;
}

/** Break text into lines no wider than `max`. */
export function wrap(str, size, key, max, ls = 0) {
  const lines = [''];
  for (const word of str.split(' ')) {
    const next = lines.at(-1) ? lines.at(-1) + ' ' + word : word;
    if (lines.at(-1) && width(next, size, key, ls) > max) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

/** One SVG file. Text drawn through it shares its letters. */
export class Picture {
  constructor(name, w, h, { bg, radius = 22, title }) {
    Object.assign(this, { name, w, h, bg, radius, title, letters: {}, css: '', extra: '' });
  }

  glyph(key, glyph) {
    const id = `${key}${glyph.id}`;
    this.letters[id] ??= glyph.path
      .scale(1, -1)
      .toSVG()
      .replace(/(\d+)\.(\d)\d+/g, '$1.$2');
    return id;
  }

  /** A line of text with its baseline at y. anchor: start, middle or end. */
  text(str, x, y, size, key, fill, { anchor = 'start', ls = 0, ...o } = {}) {
    const f = FONTS[key];
    const k = size / f.unitsPerEm;
    const run = f.layout(str);
    const total = width(str, size, key, ls) - ls * size;
    let at = x - (anchor === 'end' ? total : anchor === 'middle' ? total / 2 : 0);
    const out = [];
    run.glyphs.forEach((glyph, i) => {
      const p = run.positions[i];
      if (glyph.path.commands.length)
        out.push(
          `<use href="#${this.glyph(key, glyph)}" transform="translate(${n(at + p.xOffset * k)} ${n(y - p.yOffset * k)}) scale(${+k.toFixed(5)})"/>`,
        );
      at += p.xAdvance * k + ls * size;
    });
    return g(out, { fill, ...o });
  }

  /** Several lines, `lead` apart. */
  lines(list, x, y, size, key, fill, lead, o) {
    return list.map((s, i) => this.text(s, x, y + i * lead, size, key, fill, o)).join('');
  }

  /** Text along a circle, centred on an angle (degrees from 12 o'clock). */
  curve(str, cx, cy, r, mid, size, key, fill, { ls = 0, inside = false, ...o } = {}) {
    const f = FONTS[key];
    const k = size / f.unitsPerEm;
    const run = f.layout(str);
    const dir = inside ? -1 : 1;
    let a = (mid * Math.PI) / 180 - (dir * (width(str, size, key, ls) / r)) / 2;
    const out = [];
    run.glyphs.forEach((glyph, i) => {
      const w = run.positions[i].xAdvance * k;
      const t = a + (dir * w) / 2 / r;
      a += (dir * (w + ls * size)) / r;
      if (glyph.path.commands.length)
        out.push(
          `<use href="#${this.glyph(key, glyph)}" transform="translate(${n(cx + r * Math.sin(t))} ${n(cy - r * Math.cos(t))}) rotate(${n((t * 180) / Math.PI + (inside ? 180 : 0))}) translate(${n(-w / 2)} 0) scale(${+k.toFixed(5)})"/>`,
        );
    });
    return g(out, { fill, ...o });
  }

  save(body) {
    const letters = Object.entries(this.letters)
      .map(([id, d]) => `<path id="${id}" d="${d}"/>`)
      .join('');
    const clip = this.bg
      ? `<clipPath id="card"><rect width="${this.w}" height="${this.h}" rx="${this.radius}"/></clipPath>`
      : '';
    const css = this.css
      ? `<style>${this.css.replace(/\s*\n\s*/g, '')}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`
      : '';
    const inner = Array.isArray(body) ? body.join('') : body;
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(this.title)}">` +
      `<title>${esc(this.title)}</title>${css}<defs>${clip}${letters}${this.extra}</defs>` +
      (this.bg
        ? `<g clip-path="url(#card)"><rect width="${this.w}" height="${this.h}" fill="${this.bg}"/>${inner}</g>`
        : inner) +
      '</svg>\n';
    const dir = process.env.OUT || `${HERE}../pictures/`;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(`${dir}/${this.name}.svg`, svg);
    console.log(this.name.padEnd(18), (svg.length / 1024).toFixed(0) + ' KB');
  }
}
