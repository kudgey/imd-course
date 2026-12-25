import rel from './relations.json'

/** Плагін markdown-it: ставить <RelLinks> одразу після вступного абзацу лекції (перший абзац після заголовка h1). */
export function relLinks(md: any) {
  md.core.ruler.push('rel_links', (state: any) => {
    const n = /^lectures\/(\d\d)\.md$/.exec(state.env?.relativePath || '')?.[1]
    if (!n || !(n in rel)) return
    const t = state.tokens, h1 = t.findIndex((x: any) => x.type === 'heading_close' && x.tag === 'h1')
    const p = t.findIndex((x: any, i: number) => i > h1 && x.type === 'paragraph_close')
    if (h1 < 0 || p < 0) return
    const x = new state.Token('html_block', '', 0); x.content = `<RelLinks n="${n}" />\n`
    t.splice(p + 1, 0, x)
  })
}
