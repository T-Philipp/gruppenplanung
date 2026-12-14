/** Dialog zum Hinzufügen und Bearbeiten einer Familie mit ihren Mitgliedern. */
import { $, dialog, el, input, option, select, toast } from './dom'
import { groupOptions } from './groups'
import { uid, validate, type Family, type Member, type Status } from './model'
import { pickPosition } from './mapview'
import { change, store } from './store'

const STATUS_OPTIONS: [Status, string][] = [
  ['', 'Bitte prüfen'],
  ['V', 'Verkündiger (V)'],
  ['K', 'Kind (K)'],
  ['I', 'Inaktiv (I)']
]

/** Stand der Familie beim Öffnen; null beim Hinzufügen. */
let original: Family | null = null
/** Marker-Versatz beim Übernehmen verwerfen. */
let resetPosition = false

function textInput(value: string, placeholder: string, label: string) {
  const field = el('input')
  field.value = value
  field.placeholder = placeholder
  field.setAttribute('aria-label', label)
  field.maxLength = 120
  return field
}

/** Eine Zeile pro Person: Vorname, Status, abweichender Nachname, Entfernen. */
function memberRow(
  m: Member = { id: uid(), firstName: '', lastName: '', status: '' }
) {
  const row = el('div', 'member')
  row.dataset.id = m.id
  const status = el('select')
  status.setAttribute('aria-label', 'Status')
  for (const [value, text] of STATUS_OPTIONS) status.append(option(value, text))
  status.value = m.status
  const remove = el('button', 'danger', '×')
  remove.type = 'button'
  remove.setAttribute('aria-label', 'Person entfernen')
  remove.onclick = () => {
    if ($('members').children.length > 1) row.remove()
    else toast('Eine Familie braucht mindestens eine Person.')
  }
  row.append(
    textInput(m.firstName, 'Vorname', 'Vorname'),
    status,
    textInput(
      m.lastName || '',
      'Abweichender Nachname (optional)',
      'Abweichender Nachname'
    ),
    remove
  )
  $('members').append(row)
}

function readMembers(): Member[] {
  return [...$('members').children].map((row) => {
    const [first, status, last] = row.children as unknown as [
      HTMLInputElement,
      HTMLSelectElement,
      HTMLInputElement
    ]
    return {
      id: (row as HTMLElement).dataset.id ?? uid(),
      firstName: first.value,
      lastName: last.value,
      status: status.value as Status
    }
  })
}

/** Öffnet den Editor; ohne Familie zum Hinzufügen einer neuen. */
export function edit(f?: Family) {
  original = f ? structuredClone(f) : null
  resetPosition = false
  $<HTMLFormElement>('familyForm').reset()
  input('familyId').value = f?.id || ''
  input('surname').value = f?.surname || ''
  input('address').value = f?.address || ''
  input('lat').value = String(f?.lat ?? '')
  input('lon').value = String(f?.lon ?? '')
  $<HTMLTextAreaElement>('note').value = f?.note || ''
  $('legacy').textContent = f?.legacyName
    ? `Importierter Titel: ${f.legacyName}. Bitte Namen und Status prüfen; beim Übernehmen wird dieser Hinweis entfernt.`
    : ''
  $('members').replaceChildren()
  if (f) f.members.forEach((m) => memberRow(m))
  else memberRow()
  groupOptions(select('assignment'), f?.group || '')
  $('delete').hidden = !f
  $('resetMarker').hidden = f?.mapLat == null || f.mapLat === ''
  $('editorTitle').textContent = f ? 'Familie bearbeiten' : 'Familie hinzufügen'
  dialog('editor').showModal()
}

/** Leert den Editor vollständig (z. B. nach Import oder „Planung leeren“). */
export function clearEditor() {
  original = null
  $<HTMLFormElement>('familyForm').reset()
  $('members').replaceChildren()
  $('legacy').textContent = ''
}

function submit(e: SubmitEvent) {
  e.preventDefault()
  try {
    const id = input('familyId').value || uid()
    const lat = input('lat').value.trim()
    const lon = input('lon').value.trim()
    const family = {
      ...original,
      id,
      surname: input('surname').value,
      group: select('assignment').value,
      address: input('address').value,
      lat,
      lon,
      note: $<HTMLTextAreaElement>('note').value,
      legacyName: '',
      members: readMembers()
    } as Record<string, unknown>
    // Neue Originalkoordinaten machen einen verschobenen Marker hinfällig.
    if (
      resetPosition ||
      lat !== String(original?.lat ?? '') ||
      lon !== String(original?.lon ?? '')
    ) {
      family.mapLat = ''
      family.mapLon = ''
    }
    const candidate = structuredClone(store.plan) as unknown as {
      families: Record<string, unknown>[]
    }
    const i = candidate.families.findIndex((x) => x.id === id)
    if (i < 0) candidate.families.push(family)
    else candidate.families[i] = family
    const checked = validate(candidate)
    change(() => (store.plan = checked))
    dialog('editor').close()
  } catch (error) {
    toast((error as Error).message)
  }
}

export function setupEditor() {
  $<HTMLFormElement>('familyForm').onsubmit = submit
  $('add').onclick = () => edit()
  $('addMember').onclick = () => memberRow()
  $('resetMarker').onclick = () => {
    resetPosition = true
    toast('Marker wird beim Übernehmen zurückgesetzt.')
  }
  $('delete').onclick = () => {
    if (!confirm('Diese Familie mit allen Mitgliedern löschen?')) return
    const id = input('familyId').value
    change(() => {
      store.plan.families = store.plan.families.filter((f) => f.id !== id)
    })
    dialog('editor').close()
  }
  $('placeMarker').onclick = () =>
    pickPosition(input('lat').value, input('lon').value, (lat, lon) => {
      input('lat').value = String(lat)
      input('lon').value = String(lon)
      resetPosition = true
    })
}
