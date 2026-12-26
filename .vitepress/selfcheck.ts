// Запитання «Перевірте себе» в кінці лекцій і посилання «лекція ↔ лабораторна».
// Файл однаковий у чотирьох курсах; дані — у selfcheck.md та lablinks.json поруч.
// Сторінки lectures/ і labs/ генеруються, тому блоки додаємо під час збирання, а не в самих файлах.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import lablinks from './lablinks.json'

type QA = { q: string; a: string }

/** selfcheck.md: «## 01» — лекція, рядок «? …» — запитання, рядки під ним — відповідь. */
const bank: Record<string, QA[]> = {}
const file = fileURLToPath(new URL('./selfcheck.md', import.meta.url))
for (const part of readFileSync(file, 'utf8').split(/^## (?=\d\d$)/m).slice(1)) {
  bank[part.slice(0, 2)] = part.slice(2).split(/^\? /m).slice(1).map(x => {
    const [q, ...a] = x.trim().split('\n')
    return { q, a: a.join('\n').trim() }
  })
}

const block = (n: string, level: string) => [
  `${level} Перевірте себе`, '',
  'Спершу дайте відповідь самі, потім відкрийте нашу.', '',
  ...bank[n].flatMap(({ q, a }, i) => [`::: details ${i + 1}. ${q}`, a, ':::', '']),
  ...(Object.values(lablinks).some(l => l.includes(n)) ? [`<LabRel lecture="${n}" />`, ''] : []),
]

/** Рядок, перед яким стає блок: перший заголовок після останнього «Висновки» чи «Підсумок». */
function place(lines: string[]) {
  let fence = '', end = -1, at = -1, level = '##'
  lines.forEach((line, i) => {
    const f = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (f) { if (!fence) fence = f; else if (f.startsWith(fence)) fence = ''; return }
    const h = fence ? null : /^(#{2,3}) (.*)/.exec(line)
    if (!h) return
    if (/^(\d[\d.]* )?(Висновки|Підсумок)(?![а-яіїєґ])/.test(h[2])) { end = i; at = -1; level = h[1] }
    else if (end >= 0 && at < 0) at = i
  })
  return { at, level }
}

export function selfcheck(md: any) {
  md.core.ruler.before('normalize', 'selfcheck', (state: any) => {
    const [, dir, n] = /^(lectures|labs)\/(\d\d)\.md$/.exec(state.env?.relativePath ?? '') ?? []
    if (dir === 'labs') {
      state.src = state.src.replace(/^<LabHead :n="(\d)" \/>$/m, `$&\n\n<LabRel :lab="$1" />`)
    } else if (dir && bank[n]) {
      const lines = state.src.split(/\r?\n/), { at, level } = place(lines)
      if (at < 0) throw new Error(`selfcheck: у lectures/${n}.md немає місця після висновків`)
      lines.splice(at, 0, ...block(n, level))
      state.src = lines.join('\n')
    }
  })
}
