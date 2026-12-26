import { defineConfig } from 'vitepress'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import course from './course.json'
import { math } from './math'
import { mathBreak } from './mathbreak'
import { lookKey } from './look'
import { labsMenu } from './labs'
import { selfcheck } from './selfcheck'
import { ogHead, ogText } from './og'
import { relLinks } from './rellinks'

// GitHub Pages у підкаталозі вимагає base='/<репозиторій>/'.
// Задається змінною оточення, тому той самий код працює і на власному домені.
// Той самий base потрібен і для тегів у <head>: вони не проходять через withBase.
const base = process.env.BASE ?? '/'

// Лекція потрапляє в сайдбар посиланням лише тоді, коли її сторінка існує:
// інакше живий сайт віддасть 404 на клік. Решта назв — просто текст.
const root = fileURLToPath(new URL('..', import.meta.url))
const published = course.blocks
  .flatMap(b => b.lectures.map(l => l.n))
  .filter(n => existsSync(`${root}lectures/${n}.md`))

// Лекції, для яких є повноекранний показ (slides/NN.md): на їхніх сторінках стоїть кнопка «Презентація».
const slides = published.filter(n => existsSync(`${root}slides/${n}.md`))

// Екран показу (/slides/NN) — завжди 1280 × 720 і лише масштабується. Мобільні правила віджетів і схем
// дивляться на ширину телефона й перебудовували б його, тож усередині показу (html.dk-on) вони не діють.
// :where() не додає ваги селектору, тому на звичайних сторінках нічого не змінюється.
const deckKeepsLayout = {
  postcssPlugin: 'deck-keeps-layout',
  Once(css: any) {
    const file = css.source?.input.file || ''
    if (!file.includes('/theme/') || file.includes('node_modules') || file.includes('/deck/')) return
    css.walkAtRules('media', (at: any) => {
      if (!/max-width:\s*[1-7]?\d\dpx/.test(at.params)) return
      at.walkRules((r: any) => {
        r.selectors = r.selectors.map((s: string) => /^(html|:root|\.dark)\b/.test(s) ? s : `:where(html:not(.dk-on)) ${s}`)
      })
    })
  },
}

export default defineConfig({
  vite: { css: { postcss: { plugins: [deckKeepsLayout] } } },
  title: course.short,
  description: `Курс для 4 року бакалаврату «${course.title}». КПІ ім. Ігоря Сікорського.`,
  lang: 'uk-UA',
  base,
  cleanUrls: true,
  // Клас сторінки: nd — новий вигляд, t-NN — кольори лекції (theme/look.css). Для показу клас ставить Deck.vue.
  transformHead: ({ pageData }) => ogHead(pageData),
  transformPageData(page) {
    page.description = ogText(page)
    if (page.frontmatter.layout !== 'deck') page.frontmatter.pageClass = `nd t-${lookKey(page.relativePath)}`
    // Нижні картки ведуть лише від лекції до лекції: перед першою і на сторінці лабораторних їх немає.
    if (page.relativePath === 'lectures/01.md' || page.relativePath === 'labs.md') page.frontmatter.prev = false
    if (page.relativePath === 'labs.md') page.frontmatter.next = false
  },
  srcExclude: ['README.md'],
  // .ipynb і .py лежать у public/ як файли для завантаження (шаблон звіту, скрипт для студентів);
  // VitePress шукає таку сторінку й вважає посилання мертвим. Наявність файла перевіряє
  // tools/check_links.py.
  ignoreDeadLinks: [/\.ipynb$/, /\.py$/],
  // Без попереднього завантаження сторінок за посиланнями: сайдбар показує всі лекції, і
  // VitePress тягнув JS-фрагменти кожної видимої лекції (≈ 0,1 МБ на лекцію) — на телефоні це
  // зайвий трафік, що росте з кожною новою лекцією (гейт ваги ≤ 3 МБ у tools/audit.mjs).
  router: { prefetchLinks: false },
  markdown: {
    math,
    config: md => { mathBreak(md); relLinks(md); selfcheck(md) },
    lineNumbers: true,
    theme: { light: 'github-light', dark: 'github-dark' },
    image: { lazyLoading: true }
  },
  head: [
    // Згорнуті бічні меню (PanelToggle.vue): клас ставимо до першого малювання сторінки.
    ['script', {}, `try{for(const c of ['uk-noleft','uk-noright'])localStorage.getItem(c)&&document.documentElement.classList.add(c)}catch{}`],
    ['link', { rel: 'icon', href: base + 'favicon.ico', sizes: '32x32' }],
    ['link', { rel: 'icon', type: 'image/svg+xml', href: base + 'favicon.svg' }],
    ['link', { rel: 'apple-touch-icon', href: base + 'apple-touch-icon.png' }],
    ['meta', { name: 'theme-color', content: '#f5f5f7' }],
  ],
  themeConfig: {
    published,
    slides,
    outline: { level: [2, 2], label: 'На цій сторінці' },
    nav: [
      ...(published.length ? [{ text: 'Лекції', link: `/lectures/${published[0]}`, activeMatch: '^/lectures/' }] : []),
      { text: 'Лабораторні', link: '/labs', activeMatch: '^/labs' }
    ],
    sidebar: labsMenu([
      { text: 'Курс', items: [
        { text: 'Огляд і структура', link: '/' },
        { text: 'Лабораторні роботи', link: '/labs' }
      ]},
      ...course.blocks.map(b => ({
        text: `Розділ ${b.code} · ${b.short}`,
        collapsed: false,
        items: b.lectures.map(l => ({
          text: `${l.n} · ${l.t}`,
          ...(published.includes(l.n) ? { link: `/lectures/${l.n}` } : {})
        }))
      })),
    ]),
    docFooter: { prev: 'Попередня лекція', next: 'Наступна лекція' },
    darkModeSwitchLabel: 'Тема',
    lightModeSwitchTitle: 'Світла тема',
    darkModeSwitchTitle: 'Темна тема',
    sidebarMenuLabel: 'Розділи',
    returnToTopLabel: 'Догори',
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Пошук', buttonAriaLabel: 'Пошук' },
          modal: {
            noResultsText: 'Нічого не знайдено',
            resetButtonTitle: 'Очистити',
            footer: { selectText: 'вибрати', navigateText: 'навігація', closeText: 'закрити' }
          }
        }
      }
    },
    footer: {
      message: 'Матеріали курсу. Схеми із зовнішніх джерел належать їхнім авторам — посилання під кожною ілюстрацією.',
      copyright: 'КПІ ім. Ігоря Сікорського · 2026/2027'
    }
  }
})
