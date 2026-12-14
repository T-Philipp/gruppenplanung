/**
 * Kleine eigene Karte mit OpenStreetMap-Kacheln (Web Mercator): Verschieben,
 * Zoomen, Gruppen-Layer und verschiebbare Marker. Ohne externe Bibliothek.
 */
import {
  MAX_MAP_LAT,
  fullName,
  title,
  visibleGroups,
  type Family,
  type Plan
} from './model'

type Point = [number, number]

const TILE = 256
const MIN_ZOOM = 2
const MAX_ZOOM = 19
const clampLat = (lat: number) =>
  Math.max(-MAX_MAP_LAT, Math.min(MAX_MAP_LAT, lat))

/** Geokoordinaten → Pixel auf Zoomstufe z. */
export function project(lat: number, lon: number, z: number): Point {
  const size = TILE * 2 ** z
  const r = (clampLat(lat) * Math.PI) / 180
  return [
    ((lon + 180) / 360) * size,
    ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * size
  ]
}

/** Pixel auf Zoomstufe z → Geokoordinaten. */
export function unproject(x: number, y: number, z: number): Point {
  const size = TILE * 2 ** z
  return [
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI,
    (((((x / size) * 360) % 360) + 360) % 360) - 180
  ]
}

/** Neuer Mittelpunkt beim Zoomen, sodass der Punkt unter `offset` stehen bleibt. */
export function zoomAt(
  center: Point,
  z: number,
  next: number,
  offset: Point = [0, 0]
): Point {
  const scale = 2 ** (next - z)
  return [
    (center[0] + offset[0]) * scale - offset[0],
    (center[1] + offset[1]) * scale - offset[1]
  ]
}

type ElementKey = 'map' | 'tiles' | 'markers' | 'layers' | 'mapInfo'

export interface MapOptions {
  state: Pick<Plan, 'families' | 'groups' | 'groupCount'>
  colors: readonly string[]
  onMove: (id: string, lat: number, lon: number) => void
  onPick?: ((lat: number, lon: number) => void) | null
  /** Abweichende Element-IDs, z. B. für die Karte im Positionsdialog. */
  ids?: Partial<Record<ElementKey, string>>
}

export interface MapHandle {
  fit(): void
  zoom(delta: number, offset?: Point): void
  destroy(): void
}

interface Drag {
  x: number
  y: number
  center: Point
  marker: HTMLElement | null
  id: string | undefined
  px: number
  py: number
}

const ARROWS: Record<string, Point> = {
  ArrowLeft: [-2, 0],
  ArrowRight: [2, 0],
  ArrowUp: [0, -2],
  ArrowDown: [0, 2]
}

export function createMap({
  state,
  colors,
  onMove,
  onPick = null,
  ids = {}
}: MapOptions): MapHandle {
  const $ = (key: ElementKey) => {
    const node = document.getElementById(ids[key] || key)
    if (!node) throw Error(`#${ids[key] || key} fehlt`)
    return node
  }
  const map = $('map')
  const tiles = $('tiles')
  const markers = $('markers')
  let z = 5
  let center: Point = [0, 0]
  let drag: Drag | null = null
  let frame = 0

  const groups = visibleGroups(state)
  const visible = new Set(['', ...groups.map((g) => g.id)])
  const placed = state.families.filter((f) => f.lat !== '' && f.lon !== '')
  /** Angezeigte Position: verschobener Marker, sonst Originalkoordinaten. */
  const point = (f: Family): Point => [
    Number(f.mapLat !== '' && f.mapLat != null ? f.mapLat : f.lat),
    Number(f.mapLon !== '' && f.mapLon != null ? f.mapLon : f.lon)
  ]

  $('mapInfo').textContent =
    `${placed.length} Familien auf der Karte · ${state.families.length - placed.length} ohne Koordinaten · ★ Gruppenaufseher · ◆ Gehilfe. Marker per Pfeiltaste fein verschieben.`

  $('layers').replaceChildren()
  for (const g of [{ id: '' }, ...groups]) {
    const label = document.createElement('label')
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.checked = true
    input.onchange = () => {
      if (input.checked) visible.add(g.id)
      else visible.delete(g.id)
      draw()
    }
    label.style.color = g.id ? (colors[+g.id - 1] ?? '') : '#ddd'
    label.append(
      input,
      document.createTextNode(g.id ? `Gruppe ${g.id}` : 'Pool')
    )
    $('layers').append(label)
  }

  const bounds = () => ({ w: map.clientWidth, h: map.clientHeight })

  function fit() {
    const { w, h } = bounds()
    if (!placed.length) {
      z = 4
      center = project(50, 10, z)
      draw()
      return
    }
    const points = placed.map((f) => project(...point(f), 0))
    const xs = points.map((p) => p[0])
    const ys = points.map((p) => p[1])
    const minx = Math.min(...xs)
    const maxx = Math.max(...xs)
    const miny = Math.min(...ys)
    const maxy = Math.max(...ys)
    const scale = Math.min(
      (w - 100) / Math.max(maxx - minx, 0.001),
      (h - 100) / Math.max(maxy - miny, 0.001)
    )
    z = Math.max(2, Math.min(17, Math.floor(Math.log2(scale))))
    center = [((minx + maxx) / 2) * 2 ** z, ((miny + maxy) / 2) * 2 ** z]
    draw()
  }

  function drawTiles(left: number, top: number, w: number, h: number) {
    tiles.replaceChildren()
    const n = 2 ** z
    for (
      let x = Math.floor(left / TILE);
      x <= Math.floor((left + w) / TILE);
      x++
    )
      for (
        let y = Math.floor(top / TILE);
        y <= Math.floor((top + h) / TILE);
        y++
      ) {
        if (y < 0 || y >= n) continue
        const img = document.createElement('img')
        img.src = `https://tile.openstreetmap.org/${z}/${((x % n) + n) % n}/${y}.png`
        img.alt = ''
        img.draggable = false
        img.referrerPolicy = 'strict-origin-when-cross-origin'
        img.style.left = `${x * TILE - left}px`
        img.style.top = `${y * TILE - top}px`
        tiles.append(img)
      }
  }

  function drawMarkers(left: number, top: number) {
    markers.replaceChildren()
    for (const f of placed) {
      if (!visible.has(f.group)) continue
      const [x, y] = project(...point(f), z)
      const g = state.groups.find((g) => g.id === f.group)
      const leader = g && f.members.find((m) => m.id === g.overseerId)
      const helper = g && f.members.find((m) => m.id === g.assistantId)
      const b = document.createElement('button')
      b.className = 'marker'
      b.dataset.id = f.id
      b.style.background = f.group ? (colors[+f.group - 1] ?? '') : '#ccc'
      b.style.left = `${x - left}px`
      b.style.top = `${y - top}px`
      b.textContent = `${leader ? '★' : helper ? '◆' : ''}${f.group || 'P'}`
      b.title = `${title(f)}${leader ? ` · Gruppenaufseher: ${fullName(f, leader)}` : ''}${helper ? ` · Gehilfe: ${fullName(f, helper)}` : ''}`
      b.setAttribute('aria-label', b.title)
      b.onkeydown = (e) => {
        const delta = ARROWS[e.key]
        if (!delta) return
        e.preventDefault()
        onMove(f.id, ...unproject(x + delta[0], y + delta[1], z))
        draw()
        markers.querySelector<HTMLElement>(`[data-id="${f.id}"]`)?.focus()
      }
      markers.append(b)
    }
  }

  function draw() {
    const { w, h } = bounds()
    const left = center[0] - w / 2
    const top = center[1] - h / 2
    drawTiles(left, top, w, h)
    drawMarkers(left, top)
  }

  function zoom(d: number, offset: Point = [0, 0]) {
    if (drag) return
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z + d))
    if (next === z) return
    center = zoomAt(center, z, next, offset)
    z = next
    draw()
  }

  // Mausrad: Ereignisse 100 ms bündeln, dann eine Stufe zum Mauszeiger zoomen.
  let wheelTimer = 0
  let wheelDelta = 0
  let wheelOffset: Point = [0, 0]
  function wheel(e: WheelEvent) {
    e.preventDefault()
    if (drag || !e.deltaY) return
    const rect = map.getBoundingClientRect()
    wheelOffset = [
      e.clientX - rect.left - map.clientWidth / 2,
      e.clientY - rect.top - map.clientHeight / 2
    ]
    wheelDelta += e.deltaY
    if (!wheelTimer)
      wheelTimer = window.setTimeout(() => {
        wheelTimer = 0
        const direction = wheelDelta < 0 ? 1 : wheelDelta > 0 ? -1 : 0
        wheelDelta = 0
        if (direction) zoom(direction, wheelOffset)
      }, 100)
  }

  /** Bildschirmposition innerhalb der Karte → Geokoordinaten. */
  function toLatLon(px: number, py: number): Point {
    const { w, h } = bounds()
    const p = unproject(center[0] - w / 2 + px, center[1] - h / 2 + py, z)
    return [clampLat(p[0]), p[1]]
  }

  function down(e: PointerEvent) {
    const target = e.target as Element
    if (target.closest('.zoom,.attribution') || e.button !== 0) return
    const marker = target.closest<HTMLElement>('.marker')
    drag = {
      x: e.clientX,
      y: e.clientY,
      center: [...center],
      marker,
      id: marker?.dataset.id,
      px: marker ? parseFloat(marker.style.left) : 0,
      py: marker ? parseFloat(marker.style.top) : 0
    }
    map.setPointerCapture(e.pointerId)
  }

  function move(e: PointerEvent) {
    if (!drag) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (drag.marker) {
      drag.marker.style.left = `${drag.px + dx}px`
      drag.marker.style.top = `${drag.py + dy}px`
    } else {
      center = [drag.center[0] - dx, drag.center[1] - dy]
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    }
  }

  function up(e: PointerEvent) {
    if (!drag) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    // Kurzer Klick ohne Verschieben wählt im Positionsdialog den Ort.
    if (onPick && !drag.marker && Math.hypot(dx, dy) < 5) {
      const rect = map.getBoundingClientRect()
      onPick(...toLatLon(e.clientX - rect.left, e.clientY - rect.top))
    }
    if (drag.marker) {
      if (Math.abs(dx) + Math.abs(dy) > 3) {
        const f = placed.find((f) => f.id === drag?.id)
        if (f) onMove(f.id, ...toLatLon(drag.px + dx, drag.py + dy))
      } else $('mapInfo').textContent = drag.marker.title
    }
    drag = null
    draw()
  }

  const cancel = () => {
    drag = null
    draw()
  }

  map.addEventListener('wheel', wheel, { passive: false })
  map.addEventListener('pointerdown', down)
  map.addEventListener('pointermove', move)
  map.addEventListener('pointerup', up)
  map.addEventListener('pointercancel', cancel)
  const resize = new ResizeObserver(() => draw())
  resize.observe(map)
  fit()

  return {
    fit,
    zoom,
    destroy() {
      clearTimeout(wheelTimer)
      cancelAnimationFrame(frame)
      resize.disconnect()
      map.removeEventListener('wheel', wheel)
      map.removeEventListener('pointerdown', down)
      map.removeEventListener('pointermove', move)
      map.removeEventListener('pointerup', up)
      map.removeEventListener('pointercancel', cancel)
      tiles.replaceChildren()
      markers.replaceChildren()
      $('layers').replaceChildren()
      $('mapInfo').textContent = ''
    }
  }
}
