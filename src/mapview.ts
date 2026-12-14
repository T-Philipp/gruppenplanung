/**
 * Kartenansicht und Positionsdialog. Kartenkacheln werden erst nach
 * ausdrücklicher Zustimmung geladen (einmal pro Tab).
 */
import { $, dialog, view } from './dom'
import { GROUP_COLORS } from './groups'
import { MAX_MAP_LAT } from './model'
import { createMap, type MapHandle } from './map'
import { change, store } from './store'

let allowed = false
let pending: (() => void) | null = null
let overview: MapHandle | null = null
let picker: MapHandle | null = null
let selected: [number, number] | null = null
let onApply: ((lat: number, lon: number) => void) | null = null

/** Führt `open` aus – beim ersten Mal erst nach dem Datenschutzhinweis. */
function withConsent(open: () => void) {
  if (allowed) return open()
  pending = open
  dialog('mapConsent').showModal()
}

export function closeOverview() {
  overview?.destroy()
  overview = null
}

function openOverview() {
  dialog('mapConsent').close()
  view('map')
  closeOverview()
  overview = createMap({
    state: store.plan,
    colors: GROUP_COLORS,
    onMove: (id, lat, lon) =>
      change(() => {
        const f = store.plan.families.find((f) => f.id === id)
        if (!f) return
        f.mapLat = lat
        f.mapLon = lon
      })
  })
}

/** Gültige Koordinaten aus den Formularfeldern, sonst null. */
function parseFields(
  latText: string,
  lonText: string
): [number, number] | null {
  const lat = Number(latText.replace(',', '.'))
  const lon = Number(lonText.replace(',', '.'))
  const ok =
    latText.trim() !== '' &&
    lonText.trim() !== '' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= MAX_MAP_LAT &&
    Math.abs(lon) <= 180
  return ok ? [lat, lon] : null
}

function openPicker(latText: string, lonText: string) {
  const start = parseFields(latText, lonText)
  const fallback = store.plan.families.find((f) => f.lat !== '' && f.lon !== '')
  // Nur ein Entwurf für die Anzeige – die Planung wird hier nicht verändert.
  const draft = {
    id: 'position-draft',
    surname: 'Position',
    members: [],
    group: '',
    address: '',
    note: '',
    legacyName: '',
    lat: start ? start[0] : (fallback?.lat ?? 50),
    lon: start ? start[1] : (fallback?.lon ?? 10),
    mapLat: '' as const,
    mapLon: '' as const
  }
  selected = null
  $<HTMLButtonElement>('applyPosition').disabled = true
  dialog('positionDialog').showModal()
  const choose = (lat: number, lon: number) => {
    selected = [Number(lat.toFixed(7)), Number(lon.toFixed(7))]
    draft.lat = selected[0]
    draft.lon = selected[1]
    $('pickerInfo').textContent =
      `Breitengrad: ${draft.lat} · Längengrad: ${draft.lon}`
    $<HTMLButtonElement>('applyPosition').disabled = false
  }
  picker = createMap({
    state: { families: [draft], groups: [], groupCount: 0 },
    colors: GROUP_COLORS,
    ids: {
      map: 'pickerMap',
      tiles: 'pickerTiles',
      markers: 'pickerMarkers',
      layers: 'pickerLayers',
      mapInfo: 'pickerInfo'
    },
    onPick: choose,
    onMove: (_id, lat, lon) => choose(lat, lon)
  })
  if (!start && !fallback) picker.zoom(-12)
  $('pickerInfo').textContent =
    'Gewünschte Position anklicken oder den Marker verschieben.'
}

/**
 * Öffnet den Positionsdialog für den Familieneditor. `apply` erhält die
 * gewählten Koordinaten erst bei „Koordinaten übernehmen“.
 */
export function pickPosition(
  latText: string,
  lonText: string,
  apply: (lat: number, lon: number) => void
) {
  onApply = apply
  withConsent(() => openPicker(latText, lonText))
}

export function setupMap() {
  $('maps').onclick = () => withConsent(openOverview)
  $('allowMap').onclick = () => {
    allowed = true
    dialog('mapConsent').close()
    pending?.()
    pending = null
  }
  $('mapBack').onclick = () => {
    closeOverview()
    view('work')
  }
  $('fit').onclick = () => overview?.fit()
  $('zoomIn').onclick = () => overview?.zoom(1)
  $('zoomOut').onclick = () => overview?.zoom(-1)
  $('pickerZoomIn').onclick = () => picker?.zoom(1)
  $('pickerZoomOut').onclick = () => picker?.zoom(-1)
  $('applyPosition').onclick = () => {
    if (!selected) return
    onApply?.(...selected)
    dialog('positionDialog').close()
  }
  dialog('positionDialog').addEventListener('close', () => {
    picker?.destroy()
    picker = null
    selected = null
  })
}
