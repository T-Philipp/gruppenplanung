/** Gemeinsame Helfer rund um Gruppen für Planung, Vorschau, Editor und Karte. */
import { option } from './dom'
import { fullName, visibleGroups, type Group } from './model'
import { store } from './store'

/** Gruppenfarben 1–8 (Akzente, Kartenmarker, Druck). */
export const GROUP_COLORS = [
  '#86bfca',
  '#ffcd5c',
  '#c2a9db',
  '#9bc79e',
  '#e2a58d',
  '#9daee0',
  '#d6b6b9',
  '#babf8f'
] as const

export const groupColor = (id: string) => GROUP_COLORS[+id - 1] ?? ''

export const familiesIn = (groupId: string) =>
  store.plan.families.filter((f) => f.group === groupId)

/** Alle Personen der Gruppe – Kandidaten für Aufseher und Gehilfe. */
export function groupMembers(g: Group) {
  return familiesIn(g.id).flatMap((f) =>
    f.members.map((m) => ({ id: m.id, name: fullName(f, m) }))
  )
}

export function leaderName(g: Group, key: 'overseerId' | 'assistantId') {
  return groupMembers(g).find((m) => m.id === g[key])?.name || 'Nicht besetzt'
}

/** Füllt ein Auswahlfeld mit „Familienpool“ und den sichtbaren Gruppen. */
export function groupOptions(target: HTMLSelectElement, current: string) {
  target.replaceChildren(option('', 'Familienpool'))
  for (const g of visibleGroups(store.plan))
    target.append(option(g.id, `Gruppe ${g.id}`))
  target.value = current
}
