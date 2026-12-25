// Картинки-превью 1200 × 630 для посилань (Telegram, Viber тощо): public/og/<ключ>.jpg.
// Запуск: node tools/og_images.mjs [ключ …]. Схеми — tools/og_art.mjs, описи — .vitepress/og.json.
// Файл однаковий у чотирьох курсах. Браузер: змінна CHROME або звичайний Chrome. Шрифт — Inter, якщо він установлений.
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(process.env.ROOT ?? '.')
const read = f => readFileSync(join(root, f), 'utf8')
const og = JSON.parse(read('.vitepress/og.json'))
const { art } = await import(pathToFileURL(join(root, 'tools/og_art.mjs')))
const nn = d => existsSync(join(root, d)) ? readdirSync(join(root, d)).filter(f => /^\d\d\.md$/.test(f)).sort() : []
const title = f => JSON.parse(/^title:\s*(".*")\s*$/m.exec(read(f))[1]).replace(/^(?:(?:Лекція|Модуль) \d+ · |Лабораторна робота \d+\. )/, '')

const pages = [
  { key: 'home', t: og.title, eye: og.level, cls: 'home' },
  { key: 'labs', t: 'Лабораторні роботи', eye: og.site, cls: 'labs' },
  ...nn('lectures').map(f => ({ key: f.slice(0, 2), t: title('lectures/' + f), eye: `${og.unit} ${f.slice(0, 2)}`, cls: f.slice(0, 2) })),
  ...nn('labs').map(f => ({ key: 'lab-' + f.slice(1, 2), t: title('labs/' + f), eye: `Лабораторна ${+f.slice(0, 2)}`, cls: 'labs' })),
]
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const icon = 'data:image/svg+xml;base64,' + Buffer.from(read('public/favicon.svg')).toString('base64')
const look = read('.vitepress/theme/look.css')

function html(p) {
  const i = p.t.indexOf(': '), main = i > 0 ? p.t.slice(0, i) : p.t, sub = i > 0 ? p.t[i + 2].toUpperCase() + p.t.slice(i + 3) : ''
  const a = art[p.key]
  if (!a) throw new Error(`немає схеми для «${p.key}» у tools/og_art.mjs`)
  const pic = a.fig ? `<img src="data:image/${a.fig.split('.').pop()};base64,${readFileSync(join(root, 'public', a.fig)).toString('base64')}">`
    : `<svg viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="var(--tc)"/><stop offset="1" stop-color="var(--tc2)"/></linearGradient></defs>${a}</svg>`
  return `<!doctype html><html lang="uk"><meta charset="utf-8"><style>${look}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:Inter,-apple-system,'Segoe UI',sans-serif;color:#1d1d1f;background:
 radial-gradient(52% 78% at 8% 0%,color-mix(in srgb,var(--tc) 34%,transparent),transparent 74%),
 radial-gradient(56% 84% at 96% 100%,color-mix(in srgb,var(--tc2) 34%,transparent),transparent 74%),
 radial-gradient(40% 60% at 70% 0%,color-mix(in srgb,var(--tc2) 16%,transparent),transparent 72%),#f5f5f7}
.l{position:absolute;left:56px;top:52px;bottom:52px;width:610px;display:flex;flex-direction:column}
.c{display:flex;align-items:center;gap:16px;font-size:27px;font-weight:600;letter-spacing:-.01em}.c img{width:56px;height:56px}
.m{flex:1;display:flex;flex-direction:column;justify-content:center;min-height:0}
.e{font-size:31px;font-weight:680;color:var(--tct);margin-bottom:12px}
h1{font-size:76px;line-height:1.05;letter-spacing:-.034em;font-weight:760;text-wrap:balance}
.s{margin-top:18px;font-size:32px;line-height:1.28;font-weight:520;color:#50505a;letter-spacing:-.012em;text-wrap:balance}
.f{font-size:23px;font-weight:520;color:#5c5c66}
.r{position:absolute;right:52px;top:80px;width:470px;height:470px;border-radius:44px;background:linear-gradient(165deg,rgba(255,255,255,.94),rgba(255,255,255,.8));box-shadow:inset 0 0 0 1.5px #fff,0 4px 10px rgba(30,30,70,.05),0 24px 60px rgba(30,30,70,.15);display:grid;place-items:center;overflow:hidden}
.r svg{width:420px;height:420px}.r img{width:430px;height:430px;object-fit:contain}
svg text{font-family:Inter,-apple-system,sans-serif}
</style><body class="t-${p.cls}"><div class="l"><div class="c"><img src="${icon}">${esc(p.eye === og.site || p.key === 'home' ? 'КПІ ім. Ігоря Сікорського' : og.site)}</div>
<div class="m"><div class="e">${esc(p.eye)}</div><h1>${esc(main).replace(/\b(AI|LLM)-/g, '$1\u2011').replace(/([a-z])-(?=[a-z])/gi, '$1\u2011')}</h1>${sub ? `<div class="s">${esc(sub)}</div>` : ''}</div>
<div class="f">${esc(p.key === 'home' || p.key === 'labs' ? og.host : 'КПІ ім. Ігоря Сікорського')}</div></div><div class="r">${pic}</div>
<script>{const m=document.querySelector('.m'),h=document.querySelector('h1');let s=76;const bad=()=>[...m.children].reduce((a,e)=>a+e.offsetHeight,30)>m.clientHeight||h.scrollWidth>h.clientWidth||h.offsetHeight>s*1.05*4.2;while(bad()&&s>40)h.style.fontSize=--s+'px'}</script>`
}

const only = process.argv.slice(2), out = join(root, 'public/og')
mkdirSync(out, { recursive: true })
let browser, page
try {
  const { default: pp } = await import('puppeteer-core')
  browser = await pp.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--no-sandbox'] })
  page = await browser.newPage(); await page.setViewport({ width: 1200, height: 630 })
  for (const p of pages) {
    if (only.length && !only.includes(p.key)) continue
    await page.setContent(html(p)); await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: join(out, p.key + '.jpg'), type: 'jpeg', quality: 88 })
    console.log(p.key, await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontSize))
  }
} finally { await browser?.close() }
