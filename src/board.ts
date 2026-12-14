/** Planungsansicht: Zähler, Familienpool, Gruppen mit Leitung und Drag-and-drop. */
import { $, el, input, option, select } from './dom'
import { edit } from './editor'
import { familiesIn, groupColor, groupMembers, groupOptions } from './groups'
import {
  counts,
  fullName,
  title,
  visibleGroups,
  type Family,
  type Group
} from './model'
import { renderPreview } from './preview'
import { change, store } from './store'

const LEADERS = [
  ['overseerId', 'Gruppenaufseher'],
  ['assistantId', 'Gehilfe']
] as const

function move(id: string, group: string) {
  change(() => {
    const f = store.plan.families.find((f) => f.id === id)
    if (f) f.group = group
  })
}

function card(f: Family) {
  const node = el('article', 'family')
  node.draggable = true
  node.dataset.id = f.id
  node.addEventListener('dragstart', (e) => {
    e.dataTransfer?.setData('text/plain', f.id)
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
  })
  const heading = el('button', 'family-title', title(f))
  heading.onclick = () => edit(f)
  node.append(heading)
  if (f.members.some((m) => !m.status || !m.firstName) || f.legacyName)
    node.append(el('span', 'review', 'Angaben prüfen'))
  if (f.address) node.append(el('p', 'address', f.address))
  const assign = el('select', 'assign')
  assign.setAttribute('aria-label', `${title(f)} zuordnen`)
  groupOptions(assign, f.group)
  assign.onchange = () => move(f.id, assign.value)
  node.append(assign)
  return node
}

/** Macht eine Fläche zum Ablageziel für Familienkarten. */
function dropzone(node: HTMLElement) {
  node.ondragover = (e) => {
    e.preventDefault()
    node.classList.add('over')
  }
  node.ondragleave = () => node.classList.remove('over')
  node.ondrop = (e) => {
    e.preventDefault()
    node.classList.remove('over')
    move(e.dataTransfer?.getData('text/plain') ?? '', node.dataset.group ?? '')
  }
}

function leaderSelect(
  g: Group,
  key: (typeof LEADERS)[number][0],
  label: string
) {
  const other = key === 'overseerId' ? 'assistantId' : 'overseerId'
  const wrapper = el('label', 'leader', label)
  const choice = el('select')
  choice.append(option('', 'Nicht besetzt'))
  for (const m of groupMembers(g))
    if (m.id !== g[other]) choice.append(option(m.id, m.name))
  choice.value = g[key]
  choice.onchange = () => change(() => (g[key] = choice.value))
  wrapper.append(choice)
  return wrapper
}

function groupSection(g: Group, matches: (f: Family) => boolean) {
  const families = familiesIn(g.id)
  const c = counts(families)
  const section = el('section', 'group')
  section.style.setProperty('--group', groupColor(g.id))
  section.append(
    el('h2', '', `Gruppe ${g.id}`),
    el('p', 'counter', `${c.P} P | ${c.V} V | ${c.K} K`)
  )
  for (const [key, label] of LEADERS)
    section.append(leaderSelect(g, key, label))
  const zone = el('div', 'dropzone')
  zone.dataset.group = g.id
  zone.append(...families.filter(matches).map(card))
  if (!zone.children.length)
    zone.append(el('p', 'empty', 'Familien hierher ziehen'))
  dropzone(zone)
  section.append(zone)
  return section
}

export function renderBoard() {
  const { plan } = store
  const c = counts(plan.families)
  $('totals').textContent =
    `${plan.families.length} Familien · ${c.P} P | ${c.V} V | ${c.K} K${c['?'] ? ` · ${c['?']} Status offen` : ''}`
  select('groupCount').value = String(plan.groupCount)
  $<HTMLButtonElement>('undo').disabled = !store.history.length

  const query = input('search').value.toLocaleLowerCase()
  const matches = (f: Family) =>
    `${title(f)} ${f.address} ${f.members.map((m) => fullName(f, m)).join(' ')}`
      .toLocaleLowerCase()
      .includes(query)

  const pool = $('pool')
  pool.replaceChildren(
    ...plan.families.filter((f) => !f.group && matches(f)).map(card)
  )
  if (!pool.children.length)
    pool.append(
      el(
        'p',
        'empty',
        plan.families.length
          ? 'Keine passenden Familien im Pool.'
          : 'Mit JSON starten oder eine Familie hinzufügen.'
      )
    )
  dropzone(pool)

  $('groups').replaceChildren(
    ...visibleGroups(plan).map((g) => groupSection(g, matches))
  )
  if (!$('presentation').hidden) renderPreview()
}
