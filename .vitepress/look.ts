// Клас t-<ключ> задає пару кольорів сторінки --tc, --tc2 і колір тексту --tct з контрастом ≥ 4,5:1
// (theme/look.css, tools/gen_look.py). Ключ — номер лекції, «home» чи «labs».
// Значків у лекцій немає (рішення користувача 24.12.2026): значок лише там, де без нього втрачається зміст, — на кнопках.
export const lookKey = (path: string) => /^(?:lectures|slides)\/(\d\d)\.md$/.exec(path)?.[1] ?? (path === 'labs.md' || path.startsWith('labs/') ? 'labs' : 'home')
