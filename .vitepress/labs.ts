// Меню сайту: на сторінках лабораторних першою стоїть група з п'ятьма роботами, на решті сторінок меню звичайне.
// Файл однаковий у чотирьох курсах. Назви — з labs.json (tools/build_labs_html.py).
import labs from './labs.json'

type Group = { text: string; collapsed?: boolean; items: any[] }

export const labsMenu = (menu: Group[]) => ({
  '/labs': [
    menu[0],
    { text: 'Лабораторні', items: labs.map(l => ({ text: `${l.n} · ${l.title}`, link: `/labs/0${l.n}` })) },
    ...menu.slice(1),
  ],
  '/': menu,
})
