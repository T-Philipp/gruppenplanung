import { describe, expect, it, vi } from 'vitest'
import { createMap, project, unproject, zoomAt } from './map'

describe('Projektion', () => {
  it('hin und zurück ergibt dieselben Koordinaten', () => {
    for (const [lat, lon] of [
      [0, 0],
      [48.1, 11.2],
      [-60, -100]
    ] as const) {
      const [rLat, rLon] = unproject(...project(lat, lon, 15), 15)
      expect(rLat).toBeCloseTo(lat, 8)
      expect(rLon).toBeCloseTo(lon, 8)
    }
  })

  it('Zoomen hält den Punkt unter dem Mauszeiger fest', () => {
    const center = project(48, 11, 12)
    const offset: [number, number] = [170, -95]
    const before = unproject(center[0] + offset[0], center[1] + offset[1], 12)
    const next = zoomAt(center, 12, 13, offset)
    const after = unproject(next[0] + offset[0], next[1] + offset[1], 13)
    before.forEach((n, i) => expect(after[i]).toBeCloseTo(n, 8))
    zoomAt(next, 13, 12, offset).forEach((n, i) =>
      expect(n).toBeCloseTo(center[i]!, 8)
    )
  })
})

/** Minimales Element-Double, damit die Karte ohne Browser läuft. */
class FakeElement {
  children: unknown[] = []
  style: Record<string, string> = {}
  dataset: Record<string, string> = {}
  listeners = new Map<string, (e: unknown) => void>()
  clientWidth = 800
  clientHeight = 600
  append(...items: unknown[]) {
    this.children.push(...items)
  }
  replaceChildren(...items: unknown[]) {
    this.children = items
  }
  setAttribute() {}
  addEventListener(k: string, fn: (e: unknown) => void) {
    this.listeners.set(k, fn)
  }
  removeEventListener(k: string) {
    this.listeners.delete(k)
  }
  getBoundingClientRect() {
    return { left: 0, top: 0 }
  }
  setPointerCapture() {}
  closest() {
    return null
  }
}

describe('Positionswahl', () => {
  it('Klick wählt Koordinaten, Verschieben nicht; Aufräumen entfernt Listener', () => {
    const nodes = Object.fromEntries(
      ['map', 'tiles', 'markers', 'layers', 'mapInfo'].map((k) => [
        k,
        new FakeElement()
      ])
    ) as Record<string, FakeElement>
    vi.stubGlobal('document', {
      getElementById: (id: string) => nodes[id],
      createElement: () => new FakeElement(),
      createTextNode: (t: string) => t
    })
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      }
    )
    vi.stubGlobal('requestAnimationFrame', () => 1)
    vi.stubGlobal('cancelAnimationFrame', () => {})
    try {
      const picks: number[][] = []
      const family = {
        id: 'test',
        surname: 'Test',
        members: [],
        group: '',
        address: '',
        note: '',
        legacyName: '',
        lat: 48,
        lon: 11,
        mapLat: '' as const,
        mapLon: '' as const
      }
      const map = createMap({
        state: { families: [family], groups: [], groupCount: 0 },
        colors: [],
        onMove: () => {},
        onPick: (...p) => picks.push(p)
      })
      const fire = (type: string, x: number, y: number) =>
        nodes.map!.listeners.get(type)!({
          target: nodes.map,
          button: 0,
          pointerId: 1,
          clientX: x,
          clientY: y
        })
      fire('pointerdown', 400, 300)
      fire('pointerup', 400, 300)
      expect(picks).toHaveLength(1)
      expect(picks[0]![0]).toBeCloseTo(48, 8)
      expect(picks[0]![1]).toBeCloseTo(11, 8)
      expect(family.lat).toBe(48)

      fire('pointerdown', 400, 300)
      fire('pointermove', 440, 300)
      fire('pointerup', 440, 300)
      expect(picks).toHaveLength(1)

      map.destroy()
      expect(nodes.map!.listeners.size).toBe(0)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
