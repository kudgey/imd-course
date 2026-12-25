#!/usr/bin/env python3
"""Сторінки лабораторних labs/NN.md із тих самих .tex, з яких зібрано методички PDF.

  python3 tools/build_labs_html.py ТЕКА_З_TEX [--figs ТЕКА_З_РИСУНКАМИ]

Файл однаковий у чотирьох курсах (AI-агенти, машинне навчання, рої БПЛА, медичні зображення).
Сторінки labs/NN.md руками не правити: змінилася методичка — запустити скрипт ще раз.
Потрібен pandoc; для --figs ще pdftoppm (poppler) і Pillow.

Пише labs/NN.md і .vitepress/labs.json (назви для меню, кількість кроків і запитань).
Короткі назви робіт бере із заголовків labs.md, рисунки складає в public/figs/labs/.
"""
import argparse
import html
import json
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEP = 'QSEPQ'
# як звуться вузькі версії рисунків у Figure.vue цього курсу
MOBILE = 'msrc' if 'msrc' in (ROOT / '.vitepress/theme/components/Figure.vue').read_text() else 'mobile'
ROLE = {'A': 'a', 'B': 'b', 'C': 'c', 'разом': 'all'}


def group(s, i):
    """Вміст {...}, що починається в s[i], і позиція після дужки."""
    depth = 0
    for j in range(i, len(s)):
        if s[j - 1:j] == '\\' and s[j] in '{}':
            continue
        depth += {'{': 1, '}': -1}.get(s[j], 0)
        if depth == 0:
            return s[i + 1:j], j + 1
    raise ValueError('незакрита дужка: ' + s[i:i + 60])


def macro(s, name, n, fn):
    """Замінює \\name{..}×n на fn(аргументи)."""
    out, pos = '', 0
    for m in re.finditer(r'\\' + name + r'(?=\{)', s):
        if m.start() < pos:
            continue
        i, args = m.end(), []
        for _ in range(n):
            a, i = group(s, i)
            args.append(a)
        out, pos = out + s[pos:m.start()] + fn(*args), i
    return out + s[pos:]


def pandoc(parts, to='gfm+tex_math_dollars'):
    """Перетворює фрагменти LaTeX одним викликом pandoc."""
    if not parts:
        return []
    src = f'\n\n{SEP}\n\n'.join(parts)
    r = subprocess.run(['pandoc', '-f', 'latex', '-t', to, '--wrap=none', '--mathjax'],
                       input=src, capture_output=True, text=True, check=True)
    if r.stderr.strip():
        raise SystemExit('pandoc: ' + r.stderr)
    out = r.stdout.replace('’', "'") if "'" in src and '’' not in src else r.stdout
    out = re.split(rf'(?:<p>)?{SEP}(?:</p>)?', out)
    if len(out) != len(parts):
        raise SystemExit(f'pandoc: фрагментів {len(out)}, а мало бути {len(parts)}')
    out = [o.replace('\u2006', '\u202f') for o in out]                                # «14 500» не розривається
    out = [re.sub(r'^\$([^$\n]+)\$\.', r'$$\1.$$', o, flags=re.M) for o in out]      # речення з самої формули — виносна
    # \texttt у формулі MathJax міряє неправильно, \mathtt — правильно
    out = [re.sub(r'\$[^$\n]+\$', lambda m: m[0].replace(r'\texttt', r'\mathtt'), o) for o in out]
    return [re.sub(r'\s*\$\$(.+?)\$\$\s*', formula, o, flags=re.S).strip() for o in out]


def formula(m):
    """Виносна формула — окремим абзацом, її номер — поруч у картці: з \\tag MathJax не дає формулі стиснутися на телефоні."""
    body, _, n = m[1].partition(r'\tag{')
    if not n:
        return f'\n\n$$\n{body.strip()}\n$$\n\n'
    return f'\n\n<div class="lb-eq" data-n="({n.strip().rstrip("}")})">\n\n$$\n{body.strip()}\n$$\n\n</div>\n\n'


def plain(s):
    """Формули в тексті alt — звичайними символами."""
    def one(m):
        t = re.sub(r'\\hat\{(\w)\}', '\\1\u0302', m[1].replace('{,}', ','))
        for a, b in ((r'\varepsilon', 'ε'), (r'\gamma', 'γ'), (r'\sigma', 'σ'), (r'\mu', 'μ'), (r'\times', '×'), ('-', '−')):
            t = t.replace(a, b)
        t = re.sub(r'\\mathrm|[{}_]', '', t)
        if '\\' in t:
            raise SystemExit('plain(): невідома команда у підписі: ' + t)
        return t
    return re.sub(r'\\\((.*?)\\\)', one, s)


def items(body):
    """Пункти верхнього рівня списку (вкладених списків у методичках немає)."""
    if re.search(r'\\begin\{(itemize|enumerate)\}', body):
        raise SystemExit('вкладений список: ' + body[:80])
    return [p.strip() for p in re.split(r'\\item(?![a-zA-Z])', body)[1:]]


LIST = re.compile(r'\\begin\{(itemize|enumerate)\}(?:\[[^\n]*\])?(.*?)\\end\{\1\}', re.S)


class Lab:
    def __init__(self, path, n):
        s = path.read_text()
        s = re.sub(r'(?<!\\)%.*', '', s)
        self.n, self.figs = n, []
        t = group(s, s.index(r'\title{') + 6)[0]
        t = re.sub(r'\\\\', ' ', t).split('.', 1)[1]
        self.title = pandoc([t])[0]
        s = s[s.index(r'\begin{document}'):s.index(r'\end{document}')]
        self.tex = self.prepare(s)

    def prepare(self, s):
        s = s.replace('<<', '«').replace('>>', '»').replace(r'\noindent', '').replace(r'\raggedright', '')
        s = s.replace(r'\allowbreak', '')
        s = macro(s, 'dcm', 1, lambda a: r'\texttt{%s}' % a)
        s = macro(s, 'nolinkurl', 1, lambda a: a)
        s = macro(s, 'paragraph', 1, lambda a: r'\textbf{%s}' % a)
        # рисунки: \fig{файл}{ширина}{підпис}{мітка} і намальовані просто в тексті (tikz)
        ref = {}

        def figure(name, cap, label):
            self.figs.append((name, cap))
            ref[label] = str(len(self.figs))
            return f'\n\nQFIG{len(self.figs)}Q\n\n'

        s = self.place_figures(s, figure)
        # номери формул
        eq = 0

        def number(m):
            nonlocal eq
            eq += 1
            body = m.group(1)
            lab = re.search(r'\\label\{(.*?)\}', body)
            if lab:
                ref[lab[1]] = str(eq)
                body = body.replace(lab[0], '')
            return r'\[' + body.strip() + r' \tag{%d}\]' % eq
        s = re.sub(r'\\begin\{equation\}(.*?)\\end\{equation\}', number, s, flags=re.S)
        s = re.sub(r'\\begin\{equation\*\}(.*?)\\end\{equation\*\}', lambda m: r'\[' + m[1].strip() + r'\]', s, flags=re.S)
        s = re.sub(r'\\eqref\{(.*?)\}', lambda m: f'({ref[m[1]]})', s)
        return re.sub(r'\\ref\{(.*?)\}', lambda m: ref[m[1]], s)

    @staticmethod
    def place_figures(s, figure):
        out, pos = '', 0
        for m in re.finditer(r'\\fig(?=\{)|\\begin\{figure\}', s):
            if m.group(0) == r'\fig':
                i, a = m.end(), []
                for _ in range(4):
                    g, i = group(s, i)
                    a.append(g)
                rep = figure(a[0], a[2], a[3])
            else:
                i = s.index(r'\end{figure}', m.start()) + len(r'\end{figure}')
                b = s[m.start():i]
                rep = figure('', group(b, b.index(r'\caption{') + 8)[0], re.search(r'\\label\{(.*?)\}', b)[1])
            out, pos = out + s[pos:m.start()] + rep, i
        return out + s[pos:]

    def sections(self):
        p = re.split(r'\\section\*\{(.*?)\}', self.tex)
        return list(zip(p[1::2], p[2::2]))

    # ---- розділи ----
    def prose(self, tex):
        return pandoc([tex])[0]

    def split_list(self, tex):
        m = LIST.search(tex)
        return tex[:m.start()].strip(), items(m[2]), tex[m.end():].strip()

    def roles(self, tex):
        pre, its, post = self.split_list(tex)
        out = [self.prose(pre), '', '<div class="lb-roles">']
        for t in its:
            lead, rest = self.lead(t)
            m = re.match(r'Учасник\s+([ABC])\s*(?:---|—)\s*(.*)', lead, re.S)
            name = re.sub('</?p>', '', pandoc([m[2].rstrip('. ')], 'html')[0])
            out += [f'<div class="lb-role" data-r="{ROLE[m[1]]}">', f'<p class="lb-role__h"><span class="lb-r">{m[1]}</span><b>{name[0].upper() + name[1:]}</b></p>', '',
                    self.prose(rest), '', '</div>']
        return '\n'.join(out + ['</div>', '', self.prose(post)])

    @staticmethod
    def lead(t):
        """Жирний початок абзацу й решта."""
        t = t.strip()
        if not t.startswith(r'\textbf{'):
            return '', t
        a, i = group(t, 7)
        return a, t[i:].strip()

    def topics(self, tex):
        """Теорія: абзац чи пункт із жирним початком стає підрозділом."""
        tex = LIST.sub(lambda m: '\n\n' + '\n\n'.join('QITEMQ' + t for t in items(m[2])) + '\n\n', tex)
        out = []
        for par in re.split(r'\n\s*\n', tex):
            par = par.strip()
            if not par:
                continue
            item = par.startswith('QITEMQ')
            par = par.removeprefix('QITEMQ')
            a, rest = self.lead(par)
            if not a or rest.startswith('називають'):          # «Кроком симуляції називають…» — не заголовок
                out.append(('- ' if item else '') + self.prose(par))
                continue
            if rest[:1] in '.:' and rest:
                a, rest = a + rest[0], rest[1:].strip()
            whole = a[-1] in '.:?'          # «Назва. Текст» — назва йде в заголовок; «Назва робить…» — лишається й у реченні
            head = self.prose(a.rstrip('.:, '))
            if head.split()[0].islower():          # але nnU-Net лишається nnU-Net
                head = head[0].upper() + head[1:]
            out += ['### ' + head, self.prose(rest if whole else a + ' ' + rest)]
        return '\n\n'.join(out)

    def links(self, tex):
        _, its, _ = self.split_list(tex)
        rows = '\n'.join('- ' + re.sub(r'[;.]$', '', t) for t in pandoc(its))
        return '<div class="lb-links">\n\n' + rows + '\n\n</div>'

    def steps(self, tex):
        pre, its, post = self.split_list(tex)
        texts, roles = [], []
        for t in its:
            m = re.match(r'\\textbf\{\[(A|B|C|разом)\]\s*', t)
            roles.append(ROLE[m[1]] if m else '')
            if m:
                rest = t[m.end():]
                t = rest[1:].strip() if rest.startswith('}') else r'\textbf{' + rest
            texts.append(t)
        out = [self.prose(pre), ''] if pre else []
        out.append('<LabSteps' + (' roles' if any(roles) else '') + '>')
        for i, (t, r) in enumerate(zip(pandoc(texts), roles), 1):
            tag = f'<span class="lb-r">{r.upper() if r != "all" else "разом"}</span>' if r else ''
            out += [f'<li class="lb-step"' + (f' data-r="{r}"' if r else '') + '>', f'<div class="lb-step__m"><span class="lb-n">{i}</span>{tag}</div>', '<div class="lb-step__t">', '', t, '', '</div>', '</li>']
        out += ['</LabSteps>', '']
        if post:
            out.append(self.prose(post))
        self.count = len(its)
        return '\n'.join(out)

    def numbered(self, tex, cls):
        pre, its, post = self.split_list(tex)
        assert not post, post
        body = '\n'.join(f'{i}. {t}' for i, t in enumerate(pandoc(its), 1))
        return (self.prose(pre) + '\n\n' if pre else '') + f'<div class="{cls}">\n\n{body}\n\n</div>', len(its)

    def page(self, short):
        out, self.team, qs = [], False, 0
        for name, tex in self.sections():
            name = pandoc([name])[0]
            if name == 'Склад бригади і розподіл ролей':
                self.team = True
                body = self.roles(tex)
            elif name == 'Теоретичні відомості':
                m = re.search(r'Корисні посилання для ознайомлення:', tex)
                body = self.topics(tex[:m.start()] if m else tex)
                if m:
                    body += '\n\n## Корисні посилання\n\n' + self.links(tex[m.end():])
            elif name == 'Дані та корисні посилання':
                body = self.links(tex)
            elif name in ('Порядок виконання', 'Завдання'):
                body = self.steps(tex)
                steps = self.count
            elif name.startswith('Додаткові завдання'):
                body = self.steps(tex)
            elif name == 'Контрольні запитання':
                body, qs = self.numbered(tex, 'lb-q')
            elif name == 'Література':
                body = self.numbered(tex, 'lb-lit')[0]
            elif name in ('Мета', 'Середовище'):
                body = self.prose(tex.replace(r'\maketitle', ''))
            else:
                raise SystemExit(f'невідомий розділ «{name}»: додайте його в page()')
            out.append(f'## {name}\n\n{body}')
        md = '\n\n'.join(out)
        for i, (file, cap) in enumerate(self.figs, 1):
            text = re.sub('</?p>', '', pandoc([cap], 'html')[0])
            alt = html.escape(plain(html.unescape(re.sub('<[^>]+>', '', text))), quote=True)
            src = f'/figs/labs/{file or f"l{self.n}_tikz{i}"}.webp'
            small = src.replace('.webp', '-m.webp')          # вузька версія для телефона, якщо її намальовано (tools/lab_figs.py)
            if (ROOT / 'public' / small[1:]).exists():
                src += f'" {MOBILE}="{small}'
            cap = f'<b>Рис. {i}.</b> {text}'
            if r'\(' in text:          # формули у підписі: порожні рядки потрібні, щоб їх обробив markdown
                cap = f'\n\n**Рис. {i}.** {pandoc([self.figs[i - 1][1]])[0]}\n\n'
            md = md.replace(f'QFIG{i}Q', f'<Figure src="{src}" alt="{alt}">{cap}</Figure>')
        # «Л03» у тексті — посилання на лекцію, якщо вона є на сайті
        md = re.sub(r'(?<!\w)Л(\d\d)(?!\d)', lambda m: f'[{m[0]}](/lectures/{m[1]})' if (ROOT / f'lectures/{m[1]}.md').exists() else m[0], md)
        md = re.sub(r'\n{3,}', '\n\n', md)
        head = ['---', f'title: {json.dumps(f"Лабораторна робота {self.n}. {self.title}", ensure_ascii=False)}', 'outline: [2, 2]', 'prev: false', 'next: false', '---', '',
                '<!-- Згенеровано tools/build_labs_html.py з .tex методички — руками не правити. -->', '', f'# {self.title}', '', f'<LabHead :n="{self.n}" />', '']
        (ROOT / 'labs').mkdir(exist_ok=True)
        (ROOT / f'labs/{self.n:02}.md').write_text('\n'.join(head) + '\n' + md + f'\n\n<LabNav :n="{self.n}" />\n')
        return {'n': self.n, 'title': short, 'team': self.team, 'steps': steps, 'questions': qs}


def figures(lab, src):
    """Рисунки методички (PDF) у webp. Схеми, намальовані просто в .tex, скрипт не малює: їх вирізано з PDF вручну."""
    from PIL import Image, ImageChops, ImageOps
    out = ROOT / 'public/figs/labs'
    out.mkdir(parents=True, exist_ok=True)
    for i, (file, _) in enumerate(lab.figs, 1):
        if not file:
            name = out / f'l{lab.n}_tikz{i}.webp'
            print(f'  {name.name}: ' + ('на місці, перевірте, чи схема не змінилася' if name.exists() else 'НЕМАЄ, виріжте з PDF'))
            continue
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(['pdftoppm', '-png', '-singlefile', '-scale-to-x', '2000', '-scale-to-y', '-1', str(src / f'{file}.pdf'), d + '/p'], check=True)
            im = Image.open(d + '/p.png').convert('RGB')
        im = im.crop(ImageChops.difference(im, Image.new('RGB', im.size, 'white')).getbbox())
        if im.width > 1600:
            im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
        im = ImageOps.expand(im, 14, 'white')          # скруглений кут рамки не зрізає підписів
        im.save(out / f'{file}.webp', quality=86, method=6)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('tex', type=Path)
    ap.add_argument('--figs', type=Path, help='тека з рисунками *.pdf; без неї рисунки не перемальовуються')
    a = ap.parse_args()
    short = {int(n): t.strip() for n, t in re.findall(r'^## (?:Робота )?(\d) · (.+)$', (ROOT / 'labs.md').read_text(), re.M)}
    meta = []
    for n in sorted(short):
        tex = next(p for p in (a.tex / f'lab-{n:02}.tex', a.tex / f'lab{n:02}.tex') if p.exists())
        lab = Lab(tex, n)
        meta.append(lab.page(short[n]))
        if a.figs and lab.figs:
            figures(lab, a.figs)
        print(f'labs/{n:02}.md: кроків {meta[-1]["steps"]}, запитань {meta[-1]["questions"]}, рисунків {len(lab.figs)}')
    (ROOT / '.vitepress/labs.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
