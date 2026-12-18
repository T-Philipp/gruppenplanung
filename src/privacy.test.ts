/**
 * Datenschutz als Test: Die App speichert nichts im Browser, sendet keine
 * Daten und hat keinen Service Worker. Siehe docs/ARCHITEKTUR.md.
 */
import { describe, expect, it } from 'vitest'
import manifest from '../public/manifest.webmanifest?raw'
import vercel from '../vercel.json'

const sources = Object.values(
  import.meta.glob<string>(['./*.ts', '!./*.test.ts'], {
    query: '?raw',
    import: 'default',
    eager: true
  })
).join('\n')
const icons = import.meta.glob<string>('../public/icons/*.png', {
  query: '?inline',
  import: 'default',
  eager: true
})
/** Bytes einer als data:-URL eingebundenen Datei. */
const bytes = (dataUrl: string) =>
  Uint8Array.from(atob(dataUrl.split(',')[1] ?? ''), (c) => c.charCodeAt(0))
const uint32 = (b: Uint8Array, at: number) =>
  new DataView(b.buffer).getUint32(at)

describe('Datenschutz', () => {
  it('keine Speicherung, keine Telemetrie, keine ausgehenden Datenanfragen', () => {
    expect(sources).toContain('createMap')
    expect(sources).not.toMatch(
      /localStorage|sessionStorage|indexedDB|serviceWorker|sendBeacon|fetch\(|XMLHttpRequest|WebSocket|document\.cookie/
    )
    expect(sources).not.toMatch(/innerHTML|insertAdjacentHTML|outerHTML/)
  })

  it('CSP blockiert Verbindungen und erlaubt nur OSM-Kacheln als externe Bilder', () => {
    const csp =
      vercel.headers
        .flatMap((h) => h.headers)
        .find((h) => h.key === 'Content-Security-Policy')?.value ?? ''
    expect(csp).toContain("connect-src 'none'")
    expect(csp).toContain("img-src 'self' https://tile.openstreetmap.org")
    expect(csp).toContain("script-src 'self'")
    // Stile nur aus eigenen Dateien und per CSSOM (element.style), nie inline.
    expect(csp).toContain("style-src 'self';")
    expect(csp).not.toContain("'unsafe-inline'")
  })
})

describe('Installierbare Web-App', () => {
  it('Manifest mit passenden PNG-Größen, eigenem Fenster und Startadresse', () => {
    const m = JSON.parse(manifest)
    expect(m.id).toBe('/')
    expect(m.start_url).toBe('/')
    expect(m.scope).toBe('/')
    expect(m.display).toBe('standalone')
    expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual([
      '192x192',
      '512x512'
    ])
    for (const i of m.icons as { src: string; sizes: string }[]) {
      const png = bytes(icons[`../public${i.src}`] ?? '')
      const n = Number(i.sizes.split('x')[0])
      expect(String.fromCharCode(...png.subarray(1, 4))).toBe('PNG')
      expect(uint32(png, 16)).toBe(n)
      expect(uint32(png, 20)).toBe(n)
    }
  })
})
