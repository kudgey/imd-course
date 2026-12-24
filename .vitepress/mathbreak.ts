// Перенос довгих формул на телефоні. MathJax віддає формулу одним малюнком, тож рядок її не ламає: вона
// обрізалася справа, а крапка після неї йшла на новий рядок. Тут малюнок ріжемо на шматки перед знаками
// верхнього рівня (=, ≈, +, −, ·). Шматки стоять впритул, на широкому екрані вигляд той самий; переносити
// їх можна лише там, де CSS показує <wbr>, тобто на вузькому екрані (theme/design.css, клас brk). Числа й позначення не міняються.
const REL = new Set(['3D', '2248', '2264', '2265', '3C', '3E', '21D2', '2192', '223C'])
const BIN = new Set(['2B', '2212', '22C5', 'D7'])
const OPEN = new Set(['28', '5B', '7B', '2C', '3B'])
const MIN = 16   // ex: коротші формули лишаються цілими

/** Прямі нащадки: [початок, кінець] у рядку. */
function children(s: string): [number, number][] {
  const out: [number, number][] = []; let depth = 0, from = 0
  for (const m of s.matchAll(/<(\/?)[\w-]+[^>]*?(\/?)>/g)) {
    if (m[1]) { if (--depth === 0) out.push([from, m.index! + m[0].length]) }
    else { if (depth === 0) from = m.index!; if (m[2]) { if (depth === 0) out.push([from, m.index! + m[0].length]) } else depth++ }
  }
  return out
}

export function breakable(html: string): string {
  const m = html.match(/^([\s\S]*?<mjx-container [^>]*?class=")([^"]*)("[^>]*>)(<svg [^>]*>)(<g [^>]*><g data-mml-node="math"[^>]*>)([\s\S]*)(<\/g><\/g><\/svg>)([\s\S]*)$/)
  if (!m) return html
  const [, pre, cls, rest, svg, open, body, close, tail] = m
  const w = svg.match(/ width="([\d.]+)ex"/), vb = svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/)
  if (!w || !vb || +w[1] < MIN || body.includes('<svg')) return html
  const kids = children(body), cuts: [number, number][] = []   // [номер нащадка, x]
  const code = (i: number) => { const s = body.slice(...kids[i]); return /^<g data-mml-node="mo"/.test(s) ? s.match(/data-c="(\w+)"/)?.[1] ?? '' : null }
  for (let i = 1; i < kids.length - 1; i++) {
    const c = code(i), p = code(i - 1); if (c === null || !(REL.has(c) || BIN.has(c))) continue
    if (BIN.has(c) && p !== null && (REL.has(p) || BIN.has(p) || OPEN.has(p))) continue   // знак числа, а не дія
    const x = body.slice(...kids[i]).match(/^<g [^>]*transform="translate\(([-\d.]+),/); if (x) cuts.push([i, +x[1]])
  }
  if (!cuts.length) return html
  const x0 = +vb[1], W = +vb[3], k = +w[1] / W, marks = [[0, x0], ...cuts, [kids.length, x0 + W]]
  const parts = marks.slice(0, -1).map(([i, a], n) => {
    const [j, b] = marks[n + 1]
    return svg.replace(w[0], ` width="${((b - a) * k).toFixed(3)}ex"`).replace(vb[0], `viewBox="${a} ${vb[2]} ${+(b - a).toFixed(1)} ${vb[4]}"`)
      + open + body.slice(kids[i][0], kids[j - 1][1]) + close
  })
  return pre + cls + ' brk' + rest + parts.join('<wbr>') + tail
}

/** Плагін markdown-it: лише для звичайних сторінок; екрани показу (slides/) лишаються як були. */
export function mathBreak(md: any) {
  for (const type of ['math_inline', 'math_block']) {
    const was = md.renderer.rules[type]; if (!was) continue
    md.renderer.rules[type] = (tokens: any[], i: number, o: any, env: any, self: any) => {
      const html = was(tokens, i, o, env, self)
      if (/^slides\//.test(env?.relativePath || '')) return html
      const out = breakable(html), next = tokens[i + 1]
      const mark = type === 'math_inline' && next?.type === 'text' ? next.content.match(/^[.,;:!?)»…]+/)?.[0] : ''
      if (!mark) return out
      next.content = next.content.slice(mark.length)                                    // крапка не відривається від формули
      return `<span class="nb">${out}${mark}</span>`
    }
  }
}
