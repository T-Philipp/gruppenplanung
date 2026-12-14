/**
 * Datenmodell der Planung (Dateiformat Version 2): Typen, Validierung,
 * Zählungen und Bereinigung der Gruppenleitung.
 */

export type Status = '' | 'V' | 'K' | 'I'
/** Koordinate als Zahl oder leer; Koordinaten gibt es immer nur als Paar. */
export type Coord = number | ''

export interface Member {
  id: string
  firstName: string
  /** Nur gesetzt, wenn er vom Familiennamen abweicht. */
  lastName: string
  status: Status
}

export interface Family {
  id: string
  surname: string
  /** Gruppen-ID "1"–"8", leer = Familienpool. */
  group: string
  address: string
  note: string
  /** Ursprünglicher Titel aus einem alten Import; leer, sobald geprüft. */
  legacyName: string
  lat: Coord
  lon: Coord
  /** Verschobene Markerposition auf der Karte; Originalkoordinaten bleiben. */
  mapLat: Coord
  mapLon: Coord
  members: Member[]
}

export interface Group {
  id: string
  overseerId: string
  assistantId: string
}

export interface Plan {
  version: 2
  groupCount: number
  /** Immer 8 Einträge; sichtbar sind die ersten `groupCount`. */
  groups: Group[]
  families: Family[]
}

export type Counts = Record<'P' | 'V' | 'K' | 'I' | '?', number>

export const MIN_GROUPS = 4
export const MAX_GROUPS = 8
export const MAX_FAMILIES = 10_000
export const MAX_MEMBERS = 999
/** Grenze der Web-Mercator-Projektion. */
export const MAX_MAP_LAT = 85.05112878

export const uid = () => crypto.randomUUID()

export const empty = (): Plan => ({
  version: 2,
  groupCount: 7,
  groups: Array.from({ length: MAX_GROUPS }, (_, i) => ({
    id: String(i + 1),
    overseerId: '',
    assistantId: ''
  })),
  families: []
})

export const visibleGroups = (s: Pick<Plan, 'groups' | 'groupCount'>) =>
  s.groups.slice(0, s.groupCount)

export const fullName = (f: Family, m: Member) =>
  `${m.firstName} ${m.lastName || f.surname}`.trim()

export function counts(families: readonly Family[]): Counts {
  const c: Counts = { P: 0, V: 0, K: 0, I: 0, '?': 0 }
  for (const m of families.flatMap((f) => f.members)) {
    c.P++
    c[m.status || '?']++
  }
  return c
}

/** z. B. „Beispiel A, B, ? (2 V, 1 ?)“ */
export function title(f: Family): string {
  const c = counts([f])
  const initials = f.members
    .map((m) => (m.firstName ? Array.from(m.firstName)[0] : '?'))
    .join(', ')
  const statuses = (['V', 'K', 'I', '?'] as const)
    .filter((k) => c[k])
    .map((k) => `${c[k]} ${k}`)
    .join(', ')
  return `${f.surname} ${initials} (${statuses})`
}

/**
 * Hält die Planung stimmig: Familien aus entfallenen Gruppen kommen in den
 * Pool, und die Leitung muss aus Mitgliedern der Gruppe bestehen und darf
 * nicht doppelt besetzt sein.
 */
export function reconcile<T extends Plan>(s: T): T {
  for (const f of s.families) if (+f.group > s.groupCount) f.group = ''
  for (const g of s.groups) {
    const ids = s.families
      .filter((f) => f.group === g.id)
      .flatMap((f) => f.members.map((m) => m.id))
    if (!ids.includes(g.overseerId)) g.overseerId = ''
    if (!ids.includes(g.assistantId)) g.assistantId = ''
    if (g.assistantId === g.overseerId) g.assistantId = ''
  }
  return s
}

function coord(v: unknown, max: number): Coord {
  if (v === '' || v == null) return ''
  const n = Number(String(v).replace(',', '.'))
  if (!Number.isFinite(n) || Math.abs(n) > max)
    throw Error('Ungültige Koordinaten.')
  return n
}

const STATUSES: readonly unknown[] = ['V', 'K', 'I', '']
type Loose = Record<string, unknown>
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null
const text = (v: unknown) => String(v || '')

/**
 * Prüft eine Planung (z. B. aus einer importierten Datei) vollständig und
 * gibt eine bereinigte Kopie mit ausschließlich bekannten Feldern zurück.
 */
export function validate(input: unknown): Plan {
  const s = input as Loose
  if (
    !isObject(s) ||
    s.version !== 2 ||
    !Number.isInteger(s.groupCount) ||
    (s.groupCount as number) < MIN_GROUPS ||
    (s.groupCount as number) > MAX_GROUPS ||
    !Array.isArray(s.families) ||
    s.families.length > MAX_FAMILIES ||
    !Array.isArray(s.groups) ||
    s.groups.length !== MAX_GROUPS
  )
    throw Error('Ungültige Planungsdatei.')
  const groupCount = s.groupCount as number
  const allowedGroups = [
    '',
    ...Array.from({ length: groupCount }, (_, i) => String(i + 1))
  ]

  const seen = new Set<string>()
  const id = (v: unknown) => {
    if (typeof v !== 'string' || !v || seen.has(v))
      throw Error('Doppelte oder fehlende Kennung.')
    seen.add(v)
    return v
  }

  const out: Plan = {
    version: 2,
    groupCount,
    groups: (s.groups as unknown[]).map((raw, i) => {
      const g = (isObject(raw) ? raw : {}) as Loose
      return {
        id: String(i + 1),
        overseerId: text(g.overseerId),
        assistantId: text(g.assistantId)
      }
    }),
    families: (s.families as unknown[]).map((raw) => {
      const f = (isObject(raw) ? raw : {}) as Loose
      if (
        typeof f.surname !== 'string' ||
        !f.surname.trim() ||
        !Array.isArray(f.members) ||
        !f.members.length ||
        f.members.length > MAX_MEMBERS ||
        !allowedGroups.includes(f.group as string)
      )
        throw Error('Ungültige Familie oder Gruppe.')
      const family: Family = {
        id: id(f.id),
        surname: f.surname.trim(),
        group: f.group as string,
        address: text(f.address),
        note: text(f.note),
        legacyName: text(f.legacyName),
        lat: coord(f.lat, 90),
        lon: coord(f.lon, 180),
        mapLat: coord(f.mapLat, MAX_MAP_LAT),
        mapLon: coord(f.mapLon, 180),
        members: (f.members as unknown[]).map((rawMember) => {
          const m = (isObject(rawMember) ? rawMember : {}) as Loose
          if (!STATUSES.includes(m.status))
            throw Error('Ungültiger Personenstatus.')
          return {
            id: id(m.id),
            firstName: text(m.firstName).trim(),
            lastName: text(m.lastName).trim(),
            status: m.status as Status
          }
        })
      }
      if (
        (family.lat === '') !== (family.lon === '') ||
        (family.mapLat === '') !== (family.mapLon === '')
      )
        throw Error('Bitte beide Koordinaten angeben.')
      return family
    })
  }
  return reconcile(out)
}

/** Liest eine gespeicherte Planungsdatei. */
export function parsePlan(data: unknown): Plan {
  if (isObject(data) && data.version !== 2)
    throw Error('Unbekanntes Dateiformat.')
  return validate(data)
}
