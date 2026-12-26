import DefaultTheme from 'vitepress/theme'
import { useData, type Theme } from 'vitepress'
import { defineAsyncComponent, defineComponent, h } from 'vue'
import './style.css'
import './figures.css'
import './look.css'
import './design.css'
import './common.css'      // спільний вигляд чотирьох курсів
import './labs.css'        // сторінки лабораторних, теж спільні

import Figure from './components/Figure.vue'
import RunOutput from './components/RunOutput.vue'
import CodeFold from './components/CodeFold.vue'
import PresButton from './components/PresButton.vue'
import LabHead from './components/LabHead.vue'
import LabLinks from './components/LabLinks.vue'
import LabNav from './components/LabNav.vue'
import LabRel from './components/LabRel.vue'
import LabSteps from './components/LabSteps.vue'
import PanelToggle from './components/PanelToggle.vue'
import CourseHome from './components/CourseHome.vue'
import RelLinks from './components/RelLinks.vue'
import Materials from './components/Materials.vue'
import Cards from './components/Cards.vue'
import Steps from './components/Steps.vue'
import Compare from './components/Compare.vue'
import Timeline from './components/Timeline.vue'
import Resources from './components/Resources.vue'
import Flow from './components/Flow.vue'
import StepFigure from './components/StepFigure.vue'
import FigDefs from './components/FigDefs.vue'
import Deck from './deck/Deck.vue'
import Slide from './deck/Slide.vue'

// Віджети лекцій (*Lab.vue) реєструються автоматично за іменем файлу: новий віджет не
// потребує правки цього файла. Реєстрація асинхронна — кожен віджет (код і імпортовані
// JSON-дані) іде окремим фрагментом і вантажиться лише на сторінці, де він стоїть.
// З eager: true усі віджети всіх лекцій потрапляли в спільний бандл кожної сторінки.
const labs = import.meta.glob('./components/*Lab.vue') as Record<string, () => Promise<{ default: any }>>

// Повноекранний показ лекції — окрема сторінка /slides/NN зі своїм макетом (layout: deck).
const Layout = defineComponent({
  setup() {
    const { frontmatter } = useData()
    return () => frontmatter.value.layout === 'deck'
      ? h(Deck)
      : h(DefaultTheme.Layout, null, {
          'layout-top': () => [h('div', { class: 'aura', 'aria-hidden': 'true' }), h(FigDefs)],
          'nav-bar-content-before': () => h(PanelToggle, { side: 'left' }),
          'nav-bar-content-after': () => h(PanelToggle, { side: 'right' }),
          'doc-before': () => h(PresButton),
        })
  },
})

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    // Друк — завжди світлою темою: на папері темні блоки схем і бліді літери не читаються. Після друку тема повертається.
    if (typeof window !== 'undefined') {
      const root = document.documentElement; let dark = false
      addEventListener('beforeprint', () => { dark = root.classList.contains('dark') && !!document.querySelector('.nd'); if (dark) root.classList.remove('dark') })
      addEventListener('afterprint', () => { if (dark) root.classList.add('dark') })
    }
    app.component('Figure', Figure)
    app.component('LabHead', LabHead)
    app.component('LabLinks', LabLinks)
    app.component('LabNav', LabNav)
    app.component('LabRel', LabRel)
    app.component('LabSteps', LabSteps)
    app.component('StepFigure', StepFigure)
    app.component('Slide', Slide)
    app.component('RunOutput', RunOutput)
    app.component('CodeFold', CodeFold)
    app.component('CourseHome', CourseHome)
    app.component('RelLinks', RelLinks)
    app.component('Materials', Materials)
    app.component('Cards', Cards)
    app.component('Steps', Steps)
    app.component('Compare', Compare)
    app.component('Timeline', Timeline)
    app.component('Resources', Resources)
    app.component('Flow', Flow)
    for (const [path, load] of Object.entries(labs)) {
      app.component(path.split('/').pop()!.replace('.vue', ''), defineAsyncComponent(load))
    }
  },
} satisfies Theme
