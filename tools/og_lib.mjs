// Маленькі цеглинки для схем на картинках-превью. Поле схеми — 400 × 400.
// Кольори: 1 і 2 — пара кольорів лекції, s — світлий тон, m — середній, k — текст, l — сірі лінії, w — білий, g — перехід 1 → 2.
const COL = { 1: 'var(--tc)', 2: 'var(--tc2)', s: 'color-mix(in srgb, var(--tc) 13%, #fff)', m: 'color-mix(in srgb, var(--tc) 42%, #fff)', s2: 'color-mix(in srgb, var(--tc2) 15%, #fff)', m2: 'color-mix(in srgb, var(--tc2) 42%, #fff)', k: '#1d1d1f', l: '#c6c9d4', q: '#6e6e78', w: '#fff', g: 'url(#g)', n: 'none' }
const c = v => COL[v] ?? v
const st = o => `${o.st ? ` stroke="${c(o.st)}" stroke-width="${o.sw ?? 5}" stroke-linecap="round" stroke-linejoin="round"` : ''}${o.da ? ` stroke-dasharray="${o.da}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}`
export const R = (x, y, w, h, f = 's', o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 12}" fill="${c(f)}"${st(o)}/>`
export const O = (x, y, r, f = '1', o = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c(f)}"${st(o)}/>`
export const E = (x, y, rx, ry, f = '1', o = {}) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c(f)}"${st(o)}${o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ''}/>`
export const P = (d, s = '1', o = {}) => `<path d="${d}" fill="${c(o.f ?? 'n')}"${st({ st: s, ...o })}/>`
export const T = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s ?? 28}" font-weight="${o.b ?? 650}" fill="${c(o.f ?? 'k')}" text-anchor="${o.a ?? 'middle'}" dominant-baseline="central"${o.mono ? ' font-family="JetBrains Mono, DejaVu Sans Mono, monospace"' : ''}>${String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`
/** Стрілка: вістря рахуємо самі, щоб воно мало колір лінії. */
export const A = (x1, y1, x2, y2, s = 'q', o = {}) => {
  const a = Math.atan2(y2 - y1, x2 - x1), h = o.h ?? 14, p = d => `${(x2 - h * Math.cos(a + d)).toFixed(1)} ${(y2 - h * Math.sin(a + d)).toFixed(1)}`
  return P(`M${x1} ${y1}L${x2} ${y2}M${p(.6)}L${x2} ${y2}L${p(-.6)}`, s, { sw: 5, ...o })
}
/** Плашка з підписом. */
export const B = (x, y, w, h, t, o = {}) => R(x, y, w, h, o.f ?? 's', { r: o.r ?? 16, ...o }) + T(x + w / 2, y + h / 2 + 1, t, { s: o.s ?? 28, f: o.tf ?? 'k', mono: o.mono })
/** Рядки тексту: ширини смужок. */
export const Ls = (x, y, ws, o = {}) => ws.map((w, i) => R(x, y + i * (o.d ?? 26), w, o.h ?? 11, o.f ?? 'l', { r: 6 })).join('')
/** Апарат: квадрокоптер згори. */
export const D = (x, y, s = 1, f = '1', rot = 45) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M-22 0H22M0-22V22" stroke="${c(f)}" stroke-width="7" stroke-linecap="round"/>${[[-27, 0], [27, 0], [0, -27], [0, 27]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="11" fill="#fff" stroke="${c(f)}" stroke-width="5"/>`).join('')}<circle r="9" fill="${c(f)}"/></g>`
export const axes = (x = 40, y = 360, w = 330, h = 320) => P(`M${x} ${y - h}V${y}H${x + w}`, 'l', { sw: 5 })
export const pts = (a, f = '1', r = 10, o = {}) => a.map(([x, y]) => O(x, y, r, f, o)).join('')
/** Крива за функцією. */
export const F = (fn, x1, x2, s = '1', o = {}) => P(Array.from({ length: 61 }, (_, i) => { const x = x1 + (x2 - x1) * i / 60; return `${i ? 'L' : 'M'}${x.toFixed(1)} ${fn(x).toFixed(1)}` }).join(''), s, { sw: 7, ...o })
export const fig = src => ({ fig: src })
