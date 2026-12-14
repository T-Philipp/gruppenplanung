import { describe, expect, it } from 'vitest'
import {
  counts,
  empty,
  parsePlan,
  reconcile,
  title,
  uid,
  validate,
  type Family,
  type Plan
} from './model'

// Ausschließlich erfundene Testdaten.
const family = (): Family => ({
  id: uid(),
  surname: 'Beispiel',
  group: '1',
  address: '',
  note: '',
  legacyName: '',
  lat: 0,
  lon: 0,
  mapLat: '',
  mapLon: '',
  members: (['V', 'V', 'K', 'I'] as const).map((status, i) => ({
    id: uid(),
    firstName: ['Anna', 'Ben', 'Clara', 'David'][i] ?? '',
    lastName: '',
    status
  }))
})

const planWith = (...families: Family[]): Plan => ({ ...empty(), families })

describe('Planungsdatei', () => {
  it('4–8 Gruppen und vollständiger JSON-Roundtrip', () => {
    for (let n = 4; n <= 8; n++) {
      const s = planWith(family())
      s.groupCount = n
      const clean = validate(s)
      expect(validate(JSON.parse(JSON.stringify(clean)))).toEqual(clean)
    }
    expect(() => validate({ ...empty(), groupCount: 3 })).toThrow()
  })

  it('nur Version 2 wird gelesen', () => {
    expect(() => parsePlan({ ...empty(), version: 1 })).toThrow(
      'Unbekanntes Dateiformat.'
    )
    expect(() => parsePlan(null)).toThrow('Ungültige Planungsdatei.')
    expect(parsePlan(planWith(family())).families).toHaveLength(1)
  })

  it('unbekannte Felder werden verworfen', () => {
    const s = planWith({ ...family(), extra: 'x' } as Family)
    expect(validate(s).families[0]).not.toHaveProperty('extra')
  })

  it('ungültige Koordinaten, halbe Paare, Status und doppelte IDs werden abgelehnt', () => {
    const mutations: ((f: Family) => void)[] = [
      (f) => (f.lat = 91),
      (f) => (f.lon = ''),
      (f) => ((f.members[0] as { status: string }).status = 'X'),
      (f) => (f.members[1]!.id = f.members[0]!.id)
    ]
    for (const mutate of mutations) {
      const f = family()
      mutate(f)
      expect(() => validate(planWith(f))).toThrow()
    }
  })

  it('verschobener Marker behält die Originalkoordinaten', () => {
    const f = validate(planWith({ ...family(), mapLat: 10, mapLon: 20 }))
      .families[0]
    expect(f?.lat).toBe(0)
    expect(f?.mapLat).toBe(10)
  })

  it('Koordinaten mit Dezimalkomma werden gelesen', () => {
    const f = { ...family(), lat: '48,1', lon: '11,2' } as unknown as Family
    expect(validate(planWith(f)).families[0]?.lat).toBe(48.1)
  })
})

describe('Zählung und Titel', () => {
  it('zählt Personen und Status, Titel mit Initialen', () => {
    const f = family()
    expect(counts([f])).toEqual({ P: 4, V: 2, K: 1, I: 1, '?': 0 })
    expect(title(f)).toBe('Beispiel A, B, C, D (2 V, 1 K, 1 I)')
  })
})

describe('Gruppenleitung', () => {
  it('Umzug leert ungültige Leitung, entfallene Gruppen gehen in den Pool', () => {
    const f = family()
    const s = planWith(f)
    s.groups[0]!.overseerId = f.members[0]!.id
    f.group = '2'
    reconcile(s)
    expect(s.groups[0]!.overseerId).toBe('')
    f.group = '7'
    s.groupCount = 4
    reconcile(s)
    expect(f.group).toBe('')
  })

  it('Aufseher und Gehilfe müssen verschiedene Personen sein', () => {
    const f = family()
    const s = planWith(f)
    s.groups[0]!.overseerId = f.members[0]!.id
    s.groups[0]!.assistantId = f.members[0]!.id
    reconcile(s)
    expect(s.groups[0]!.assistantId).toBe('')
  })
})
