/** Druckvorschau: nur Gruppen, Leitung und Familien. */
import { $, el } from './dom'
import { familiesIn, groupColor, leaderName } from './groups'
import { counts, title, visibleGroups } from './model'
import { store } from './store'

export function renderPreview() {
  const target = $('printGroups')
  target.replaceChildren()
  for (const g of visibleGroups(store.plan)) {
    const families = familiesIn(g.id)
    const c = counts(families)
    const section = el('section', 'group printgroup')
    section.style.setProperty('--group', groupColor(g.id))
    section.append(
      el('h2', '', `Gruppe ${g.id}`),
      el('p', 'counter', `${c.P} P | ${c.V} V | ${c.K} K`),
      el('p', '', `Gruppenaufseher: ${leaderName(g, 'overseerId')}`),
      el('p', '', `Gehilfe: ${leaderName(g, 'assistantId')}`)
    )
    const list = el('ul')
    for (const f of families) list.append(el('li', '', title(f)))
    section.append(list)
    target.append(section)
  }
}
