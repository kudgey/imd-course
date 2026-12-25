// Превью посилань у месенджерах (Telegram, Viber тощо): опис і картинка кожної сторінки.
// Описи — og.json, картинки — public/og/<ключ>.jpg (tools/og_images.mjs). Файл однаковий у чотирьох курсах.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { HeadConfig, PageData } from 'vitepress'
import og from './og.json'

const texts: Record<string, string> = og.pages

/** Ключ сторінки в og.json: home, labs, 07 (лекція та її презентація), lab-2. */
const ogKey = (path: string) => /^(?:lectures|slides)\/(\d\d)\.md$/.exec(path)?.[1]
  ?? (path === 'index.md' ? 'home' : path === 'labs.md' ? 'labs' : /^labs\/0(\d)\.md$/.exec(path)?.[1].replace(/^/, 'lab-'))

/** Опис сторінки. Викликати з transformPageData: VitePress сам запише його в <meta name="description">. */
export const ogText = (page: PageData) => texts[ogKey(page.relativePath) ?? ''] ?? page.description

/** Теги превью. Викликати з transformHead. */
export function ogHead(page: PageData): HeadConfig[] {
  const key = ogKey(page.relativePath)
  if (!key) return []
  if (!texts[key]) console.warn(`og.json: немає опису для ${page.relativePath}`)
  const site = `https://${og.host}`, url = `${site}/${page.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')}`
  const name = page.title.replace(/^(Лабораторна робота \d+)\. /, '$1 · ')
  const title = key === 'home' ? og.title : page.relativePath.startsWith('lectures/') && !name.startsWith(og.unit) ? `${og.unit} ${key} · ${name}` : name
  const tags: Record<string, string> = { 'og:type': key === 'home' ? 'website' : 'article', 'og:locale': 'uk_UA', 'og:site_name': og.site, 'og:title': title, 'og:description': ogText(page), 'og:url': url }
  if (existsSync(fileURLToPath(new URL(`../public/og/${key}.jpg`, import.meta.url))))
    Object.assign(tags, { 'og:image': `${site}/og/${key}.jpg`, 'og:image:type': 'image/jpeg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': title })
  else console.warn(`немає картинки public/og/${key}.jpg`)
  return [...Object.entries(tags).map(([property, content]): HeadConfig => ['meta', { property, content }]), ['meta', { name: 'twitter:card', content: 'summary_large_image' }]]
}
