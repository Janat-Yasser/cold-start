// Copyright (c) 2026 Janat Yasser. All rights reserved.
/*
 * Draws the pictures of the README (docs/pictures/*.svg), each for wide screens and for phones.
 *
 *     cd docs/draw && npm install && node draw.mjs
 *
 * Numbers come from outputs/aggregated_results.csv, read when this runs. data/containers.json is outputs/timelines.json
 * (seed 1) averaged over 200-second steps.
 */
import fs from 'fs';
import { Picture, font, g, rect, circle, ellipse, path, line, width, random, n } from './kit.mjs';

font('b', 'josefin-sans', 700);
font('s', 'josefin-sans', 600);

const HERE = new URL('.', import.meta.url).pathname;
const CONTAINERS = JSON.parse(fs.readFileSync(HERE + 'data/containers.json'));
const [head, ...rows] = fs
  .readFileSync(process.env.CSV || HERE + '../../outputs/aggregated_results.csv', 'utf8')
  .trim()
  .split('\n')
  .map((r) => r.split(','));
const RESULT = Object.fromEntries(
  rows.map((r) => [r[0], Object.fromEntries(head.slice(1).map((k, i) => [k.replace('_mean', ''), +r[i + 1]]))]),
);

const NIGHT = '#14224a',
  DEEP = '#0d1836',
  HOUSE = '#2b4180',
  SNOW = '#eef4fc',
  SHADE = '#c9d8ee',
  WARM = '#ffc24b',
  EMBER = '#ff7d3b',
  ICE = '#9bd7f2',
  RED = '#e6473c',
  DARK = '#1b2c5c';
const COATS = [RED, '#2fa39a', '#f0a830', '#8c6bd6', '#e9708f', '#4a90d9', '#d9d2c3'];

/** Snow falling for ever: every flake is drawn twice, one height apart. */
function snow(p, w, h, count, seed) {
  const r = random(seed),
    out = [];
  [
    [26, 1.3],
    [18, 2],
    [12, 3],
  ].forEach(([secs, size], k) => {
    let s = '';
    for (let i = 0; i < count; i++) {
      const x = r() * w,
        y = r() * h,
        q = size * (0.7 + r() * 0.6);
      s += circle(x, y, q, SNOW) + circle(x, y - h, q, SNOW);
    }
    out.push(g(s, { class: 'snow', style: `animation-duration:${secs}s`, opacity: [0.45, 0.6, 0.85][k] }));
  });
  p.css += `.snow{animation:snow linear infinite}@keyframes snow{to{transform:translateY(${h}px)}}`;
  return out.join('');
}

/** A guest in a coat; (x, y) is where they stand. */
function guest(x, y, s, i, o = {}) {
  const coat = COATS[i % COATS.length],
    hat = COATS[(i + 3) % COATS.length],
    skin = ['#f2c6a0', '#c68b63', '#8a5a3c', '#f7d7bb'][i % 4];
  const body =
    rect(-7, -9, 5.5, 10, DEEP, { rx: 2 }) +
    rect(1.5, -9, 5.5, 10, DEEP, { rx: 2 }) +
    path('M-12.5 -6C-12 -20 -11 -31 -7 -34H7C11 -31 12 -20 12.5 -6Z', coat) +
    line('M-11 -22C-5 -15 5 -15 11 -22', DEEP, 1.6, { opacity: 0.35 }) +
    circle(0, -41, 8, skin) +
    rect(-8.5, -36, 17, 5.5, hat, { rx: 2.7 }) +
    path('M-8.6 -42.5C-8.6 -53 8.6 -53 8.6 -42.5Z', hat) +
    rect(-9.6, -44.5, 19.2, 4.4, SNOW, { rx: 2.2 }) +
    circle(0, -52.4, 3, SNOW);
  return g(g(body, o), { transform: `translate(${n(x)} ${n(y)}) scale(${n(s)})` });
}

/** The inn: every window is a container. Lights 0..on-1 are always lit, the rest take turns. */
function inn(p, x, y, w, h, cols, rowsN, always, cls) {
  const out = [],
    eave = w * 0.085,
    roofH = h * 0.36,
    wallTop = y + roofH;
  out.push(
    rect(x + w * 0.72, y + h * 0.02, w * 0.075, roofH * 0.7, DARK),
    rect(x + w * 0.705, y - h * 0.005, w * 0.105, h * 0.03, SNOW, { rx: h * 0.012 }),
  );
  out.push(rect(x, wallTop - 4, w, h - roofH + 4, HOUSE));
  out.push(
    path(`M${n(x - eave)} ${n(wallTop + 6)}L${n(x + w / 2)} ${n(y)}L${n(x + w + eave)} ${n(wallTop + 6)}Z`, DARK),
  );
  const sx = (f) => x + w / 2 + f * (w / 2 + eave),
    sy = (f) => y + Math.abs(f) * (roofH + 6);
  const edge = [];
  for (let i = 0; i <= 14; i++) {
    const f = -1 + i / 7;
    edge.push([sx(f * 0.985), sy(f * 0.985) + (i % 2 ? h * 0.075 : h * 0.045)]);
  }
  let d = `M${n(sx(-1.02))} ${n(sy(-1.02) - 2)}L${n(sx(0))} ${n(sy(0) - h * 0.035)}L${n(sx(1.02))} ${n(sy(1.02) - 2)}`;
  for (let i = edge.length - 1; i > 0; i--) {
    const [a, b] = [edge[i], edge[i - 1]];
    d += `${i === edge.length - 1 ? 'L' + n(a[0]) + ' ' + n(a[1]) : ''}Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + (i % 2 ? h * 0.03 : -h * 0.012))} ${n(b[0])} ${n(b[1])}`;
  }
  out.push(path(d + 'Z', SNOW));
  const doorW = w * 0.13,
    doorH = h * 0.2,
    gx = w / (cols + 0.6),
    top = wallTop + h * 0.045,
    gy = (h - roofH - h * 0.05) / rowsN,
    ww = gx * 0.6,
    wh = gy * 0.62;
  let k = 0;
  for (let r = 0; r < rowsN; r++)
    for (let c = 0; c < cols; c++) {
      const wx = x + gx * (c + 0.3) + (gx - ww) / 2,
        wy = top + r * gy,
        mid = Math.abs(wx + ww / 2 - x - w / 2) < doorW * 0.8;
      if (r === rowsN - 1 && mid) continue;
      out.push(
        rect(wx, wy, ww, wh, DEEP, { rx: 2 }),
        rect(wx, wy, ww, wh, WARM, {
          rx: 2,
          class: k < always ? null : cls,
          style: k < always ? null : `animation-delay:${n((((k * 7) % 23) / 23) * 1.8)}s`,
          opacity: k < always ? null : 0,
        }),
      );
      out.push(
        line(`M${n(wx + ww / 2)} ${n(wy)}v${n(wh)}M${n(wx)} ${n(wy + wh / 2)}h${n(ww)}`, HOUSE, Math.max(1.4, w / 230)),
        rect(wx - 2, wy + wh, ww + 4, 3.4, SNOW, { rx: 1.7 }),
      );
      k++;
    }
  out.push(
    path(
      `M${n(x + w / 2 - doorW / 2)} ${n(y + h)}v${n(-doorH * 0.72)}a${n(doorW / 2)} ${n(doorW / 2)} 0 0 1 ${n(doorW)} 0v${n(doorH * 0.72)}Z`,
      EMBER,
    ),
    circle(x + w / 2 + doorW * 0.26, y + h - doorH * 0.36, doorW * 0.05, DEEP),
  );
  return out.join('');
}

// ---------- the first guests wait in the snow ----------

function hero(phone) {
  const [w, h] = phone ? [640, 1060] : [880, 480];
  const p = new Picture(phone ? 'hero-phone' : 'hero', w, h, {
    bg: NIGHT,
    radius: phone ? 28 : 22,
    title:
      'The first guests wait in the snow. A queue of guests stands outside an inn at night while only three of its windows are lit. One by one the other rooms light up and the guests go in. Every window is a container, every guest is a request.',
  });
  const lit =
    '.win{animation:win 15s linear infinite}@keyframes win{0%,34%{opacity:0}36%,80%{opacity:1}83%,100%{opacity:0}}';
  p.css =
    lit +
    '.in{animation:in 15s ease-in infinite}@keyframes in{0%,38%{transform:none;opacity:1}44%{transform:translateX(26px);opacity:0}86%{transform:translateX(-30px);opacity:0}93%,100%{transform:none;opacity:1}}.shiver{animation:shiver .16s linear infinite alternate}@keyframes shiver{to{transform:translateX(.7px)}}';
  const body = [];
  if (!phone) {
    body.push(
      snow(p, w, h, 26, 4),
      path(`M0 404C180 372 320 420 520 398S800 392 880 402V480H0Z`, SHADE),
      inn(p, 508, 96, 306, 306, 7, 4, 3, 'win'),
      path('M0 418C170 392 330 432 560 412S820 408 880 416V480H0Z', SNOW),
    );
    for (let i = 0; i < 11; i++)
      body.push(
        g(
          guest(616 - i * 39 + ((i * 5) % 3) * 3, 426 + ((i * 7) % 4) * 4, 0.98, i, {
            class: 'shiver',
            style: `animation-delay:${-(i * 0.05).toFixed(2)}s`,
          }),
          { class: 'in', style: `animation-delay:${(i * 0.22).toFixed(2)}s` },
        ),
      );
    body.push(p.lines(['THE FIRST GUESTS', 'WAIT IN THE SNOW.'], 40, 92, 49, 'b', SNOW, 52));
    body.push(
      p.lines(
        [
          'A sleeping serverless app keeps its first',
          'requests waiting while a container starts.',
          'What does it cost to keep the lights on?',
        ],
        41,
        186,
        21,
        's',
        SHADE,
        30,
      ),
    );
    body.push(p.text('Every window is a container, every guest a request.', 41, 464, 15.5, 's', '#5a6d99'));
  } else {
    body.push(
      snow(p, w, h, 30, 4),
      path('M0 880C140 850 300 900 420 872S600 868 640 880V1060H0Z', SHADE),
      inn(p, 146, 400, 440, 470, 7, 4, 3, 'win'),
      path('M0 900C150 868 320 912 460 886S610 886 640 896V1060H0Z', SNOW),
    );
    for (let i = 0; i < 9; i++)
      body.push(
        g(
          guest(352 - i * 38, 916 + ((i * 7) % 4) * 6, 1.36, i, {
            class: 'shiver',
            style: `animation-delay:${-(i * 0.05).toFixed(2)}s`,
          }),
          { class: 'in', style: `animation-delay:${(i * 0.25).toFixed(2)}s` },
        ),
      );
    body.push(p.lines(['THE FIRST', 'GUESTS WAIT', 'IN THE SNOW.'], 44, 108, 74, 'b', SNOW, 76));
    body.push(
      p.lines(
        ['A sleeping serverless app keeps its first', 'requests waiting while a container starts.'],
        45,
        320,
        27,
        's',
        SHADE,
        38,
      ),
    );
    body.push(p.lines(['Every window is a container,', 'every guest a request.'], 45, 1000, 24, 's', '#5a6d99', 32));
  }
  p.save(body);
}

// ---------- four hours, three ways to run the inn ----------

const WAYS = [
  { id: 'reactive', name: 'Light a room when someone knocks', code: 'reactive', k: 'reactive' },
  { id: 'keep_warm_20', name: 'Keep 20 rooms warm all night', code: 'keep-warm, N = 20', k: 'keep_warm_20' },
  { id: 'predictive', name: 'Watch the road and get ready', code: 'predictive', k: 'predictive' },
];
/** The largest size, up to `size`, at which every line fits. */
const fit = (list, size, key, max) => Math.min(size, ...list.map((s) => (size * max) / width(s, size, key)));
const pct = (v) => (v * 100).toFixed(1) + '%';

function nights(phone) {
  const [w, h] = phone ? [640, 1250] : [880, 668];
  const v = (id, key) => RESULT[id][key];
  const p = new Picture(phone ? 'night-phone' : 'night', w, h, {
    bg: NIGHT,
    radius: phone ? 28 : 22,
    title:
      'The same four hours, run three ways. Each skyline shows how many containers were alive over time. Lighting a room when someone knocks costs ' +
      v('reactive', 'container_hours').toFixed(0) +
      ' container-hours and ' +
      pct(v('reactive', 'onset_cold_start_rate')) +
      ' of guests wait when a rush starts. Keeping 20 rooms warm: ' +
      v('keep_warm_20', 'container_hours').toFixed(0) +
      ' and ' +
      pct(v('keep_warm_20', 'onset_cold_start_rate')) +
      '. Watching the road: ' +
      v('predictive', 'container_hours').toFixed(0) +
      ' and ' +
      pct(v('predictive', 'onset_cold_start_rate')) +
      '.',
  });
  const body = [],
    m = phone ? 44 : 40;
  const cw = phone ? 7.6 : 7.3,
    W = 72 * cw,
    y0 = phone ? 240 : 168,
    gap = phone ? 316 : 164,
    count = 5; // one window: five containers
  p.extra = `<g id="lit"><rect width="${cw}" height="${cw}" fill="${HOUSE}"/><rect x="1.3" y="1.3" width="${n(cw - 2.5)}" height="${n(cw - 2.5)}" rx=".8" fill="${WARM}"/></g>`;
  body.push(
    phone
      ? p.lines(
          ['THE BILL IS', 'EVERY LIT WINDOW.'],
          m,
          104,
          fit(['EVERY LIT WINDOW.'], 60, 'b', w - 2 * m),
          'b',
          SNOW,
          58,
        )
      : p.text('THE BILL IS EVERY LIT WINDOW.', m, 80, 45, 'b', SNOW),
  );
  if (!phone)
    body.push(
      p.text(
        'The same four hours, with five rushes of guests, run three ways. One window is five containers.',
        m + 1,
        112,
        17.5,
        's',
        SHADE,
      ),
    );
  WAYS.forEach((way, i) => {
    const top = y0 + i * gap,
      base = top + (phone ? 208 : 128),
      c = CONTAINERS[way.k];
    body.push(
      p.text(way.name, m, top, phone ? 30 : 20, 's', SNOW),
      p.text(
        way.code,
        m + (phone ? 0 : width(way.name, 20, 's') + 14),
        phone ? top + 30 : top,
        phone ? 22 : 15.5,
        's',
        '#7f93c4',
      ),
    );
    const lit = [],
      cell = phone ? cw : cw * 0.8; // a shade flatter on wide screens, so the tallest tower fits
    c.forEach((q, k) => {
      for (let f = 0; f < Math.max(1, Math.round(q / count)); f++)
        lit.push(
          `<use href="#lit" transform="translate(${n(m + k * cw)} ${n(base - (f + 1) * cell)}) scale(1 ${n(cell / cw)})"/>`,
        );
    });
    body.push(g(lit), rect(m - 6, base, W + 12, 4, SNOW, { rx: 2 }));
    const sx = phone ? m : m + W + 40,
      r = RESULT[way.id];
    if (phone) {
      const y = base + 48,
        a = r.container_hours.toFixed(0),
        b = pct(r.onset_cold_start_rate);
      body.push(
        p.text(a, m, y, 40, 'b', WARM),
        p.text('container-hours', m + width(a, 40, 'b') + 10, y, 23, 's', SHADE),
        p.text(b, m + 280, y, 40, 'b', ICE),
        p.text('wait', m + 280 + width(b, 40, 'b') + 10, y, 23, 's', SHADE),
      );
    } else {
      body.push(
        p.text(r.container_hours.toFixed(0), sx, base - 62, 42, 'b', WARM),
        p.text('container-hours', sx + width(r.container_hours.toFixed(0), 42, 'b') + 10, base - 62, 17, 's', SHADE),
      );
      body.push(
        p.text(pct(r.onset_cold_start_rate), sx, base - 16, 42, 'b', ICE),
        p.lines(
          ['wait when a', 'rush starts'],
          sx + width(pct(r.onset_cold_start_rate), 42, 'b') + 10,
          base - 33,
          16,
          's',
          SHADE,
          18,
        ),
      );
    }
  });
  if (phone)
    body.push(
      p.lines(
        ['"Wait" is the share of guests in the first ten', 'seconds of a rush who find no warm room.'],
        m,
        h - 58,
        23,
        's',
        '#7f93c4',
        30,
      ),
    );
  // the clock runs across all three skylines together
  p.css = `.now{animation:now 14s linear infinite}@keyframes now{0%,20%{transform:none;opacity:0}23%{opacity:.8;transform:none}85%{opacity:.8;transform:translateX(${n(W)}px)}88%,100%{opacity:0;transform:translateX(${n(W)}px)}}`;
  const tall = phone ? 160 : 112;
  body.push(
    g(
      WAYS.map((_, i) => rect(m - 1, y0 + i * gap + (phone ? 208 : 128) - tall, 2.4, tall, RED, { rx: 1.2 })),
      { class: 'now', opacity: 0 },
    ),
  );
  p.save(body);
}

// ---------- a crowd you can see coming ----------

function icicles(phone) {
  const [w, h] = phone ? [640, 1290] : [880, 540];
  const ramp = (id) => RESULT[id].ramp_transition_cold_start_rate,
    sudden = (id) => RESULT[id].peak_sudden_cold_start_rate;
  const p = new Picture(phone ? 'crowd-phone' : 'crowd', w, h, {
    bg: SNOW,
    radius: phone ? 28 : 22,
    title: `You can only prepare for a crowd you can see coming. Icicles show the share of guests who wait. When a crowd builds up over 30 to 45 seconds: ${pct(ramp('reactive'))} if rooms are lit on a knock, ${pct(ramp('predictive'))} if someone watches the road, ${pct(ramp('keep_warm_20'))} with 20 rooms kept warm. When a crowd appears from nowhere: ${pct(sudden('reactive'))}, ${pct(sudden('predictive'))} and ${pct(sudden('keep_warm_20'))}.`,
  });
  p.css =
    '.drip{animation:drip 9s ease-in-out infinite}@keyframes drip{0%,44%{transform:none}54%,58%{transform:scaleY(.04)}76%,100%{transform:none}}';
  const body = [],
    m = phone ? 44 : 40;
  body.push(
    phone
      ? p.lines(
          ['YOU CAN ONLY', 'PREPARE FOR A CROWD', 'YOU CAN SEE COMING.'],
          m,
          96,
          fit(['PREPARE FOR A CROWD', 'YOU CAN SEE COMING.'], 60, 'b', w - 2 * m),
          'b',
          NIGHT,
          54,
        )
      : p.lines(['YOU CAN ONLY PREPARE FOR', 'A CROWD YOU CAN SEE COMING.'], m, 78, 41, 'b', NIGHT, 44),
  );
  const half = phone ? w - 2 * m : (w - 2 * m - 40) / 2,
    unit = phone ? 2050 : 1420;
  const block = (x, y, title, f, crowd, delay) => {
    const out = [],
      roof = y + (phone ? 150 : 96),
      fs = phone ? 27 : 19;
    out.push(p.text(title, x, y, phone ? 31 : 22, 'b', NIGHT));
    crowd.forEach(([dx, dy], i) =>
      out.push(guest(x + 14 + dx * (phone ? 1.42 : 1), roof - 14 + dy, phone ? 1.05 : 0.78, i + delay)),
    );
    out.push(
      rect(x - 6, roof - 13, half + 12, 14, SHADE, { rx: 7 }),
      rect(x, roof, half, phone ? 46 : 34, HOUSE, { rx: 3 }),
    );
    ['On a knock', 'Watching', '20 warm'].forEach((label, i) => {
      const id = ['reactive', 'predictive', 'keep_warm_20'][i],
        v = f(id),
        cx = x + half * (0.17 + i * 0.33),
        L = v * unit,
        top = roof + (phone ? 46 : 34),
        b = phone ? 27 : 19;
      out.push(p.text(label, cx, roof + (phone ? 32 : 23), fs * 0.92, 's', SNOW, { anchor: 'middle' }));
      out.push(
        g(
          [
            path(
              `M${n(cx - b)} ${n(top)}Q${n(cx - b * 0.72)} ${n(top + L * 0.35)} ${n(cx - b * 0.3)} ${n(top + L * 0.72)}T${n(cx)} ${n(top + L)}Q${n(cx + b * 0.2)} ${n(top + L * 0.8)} ${n(cx + b * 0.42)} ${n(top + L * 0.6)}T${n(cx + b)} ${n(top)}Z`,
              i === 1 ? '#5fb9e6' : ICE,
            ),
            path(
              `M${n(cx - b * 0.55)} ${n(top)}Q${n(cx - b * 0.35)} ${n(top + L * 0.35)} ${n(cx - b * 0.1)} ${n(top + L * 0.62)}Q${n(cx - b * 0.05)} ${n(top + L * 0.3)} ${n(cx - b * 0.1)} ${n(top)}Z`,
              SNOW,
              { opacity: 0.55 },
            ),
          ],
          {
            class: 'drip',
            style: `transform-origin:0 ${n(top)}px;animation-delay:${(i * 0.15 + delay * 0.05).toFixed(2)}s`,
          },
        ),
      );
      out.push(p.text(pct(v), cx, top + L + (phone ? 38 : 28), phone ? 33 : 24, 'b', NIGHT, { anchor: 'middle' }));
    });
    return out.join('');
  };
  const building = [
    [2, 0],
    [58, 0],
    [104, 0],
    [140, 0],
    [172, 0],
    [200, 0],
    [225, 0],
    [248, 0],
    [269, 0],
    [289, 0],
    [308, 0],
    [326, 0],
    [343, 0],
  ];
  const flash = [[2, 0], ...Array.from({ length: 15 }, (_, i) => [186 + i * 11.6, 0])];
  if (phone)
    body.push(
      block(m, 300, 'It builds up over 30 to 45 seconds', ramp, building, 0),
      block(m, 716, 'It appears from nowhere', sudden, flash, 2),
      p.lines(
        ['Share of guests who find no warm room, during the', 'build-up or in the first 15 seconds of a sudden rush.'],
        m,
        h - 60,
        23,
        's',
        '#5a6d99',
        30,
      ),
    );
  else
    body.push(
      block(m, 172, 'It builds up over 30 to 45 seconds', ramp, building, 0),
      block(m + half + 40, 172, 'It appears from nowhere', sudden, flash, 2),
      p.text(
        'Share of guests who find no warm room, during the build-up or in the first 15 seconds of a sudden rush.',
        m,
        h - 26,
        15.5,
        's',
        '#5a6d99',
      ),
    );
  p.save(body);
}

for (const phone of [false, true]) {
  hero(phone);
  nights(phone);
  icicles(phone);
}
