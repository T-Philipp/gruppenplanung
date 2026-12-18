# Architektur und feste Entscheidungen

## Datenschutz (nicht verhandelbar)

- Keine Server-Datenspeicherung, keine Cookies, kein `localStorage`/`sessionStorage`/IndexedDB, keine Analytics, kein Service Worker, kein Auto-Save. `src/privacy.test.ts` prüft das.
- Keine echten Namen oder Adressen im Repository, in Tests, Logs, URLs oder Screenshots – nur erfundene Testdaten.
- Jedes Laden startet leer; aus dem Verlaufs-Cache wiederhergestellte Seiten werden neu geladen.
- „Speichern“ erzeugt ausschließlich einen lokalen JSON-Download. Bei ungespeicherten Änderungen warnt der Browser beim Schließen (browserabhängig).
- Die Karte lädt erst nach ausdrücklicher Zustimmung. OSM erhält IP-Adresse und Kachelkoordinaten, keine Personen- oder Gruppendaten. Keine Geocodierung, keine Karten-Konten.
- CSP: `connect-src 'none'`; als externe Bildquelle nur `tile.openstreetmap.org`; `style-src 'self'` ohne `'unsafe-inline'` (Stile per JS nur über `element.style`, nie als `style`-Attribut oder `<style>`). Referrer-Policy `strict-origin-when-cross-origin` (OSM erwartet einen Referer; er enthält nur die App-Adresse).
- Weitere Header in `vercel.json`: HSTS (zwei Jahre, `includeSubDomains`, kein `preload`), `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy` und `Cross-Origin-Resource-Policy` je `same-origin`, Permissions-Policy sperrt alle ungenutzten Geräte- und Browser-Funktionen.
- Alle Texte werden per `textContent` gesetzt, nie als HTML.

## Datenformat Version 2

```
Plan    { version: 2, groupCount: 4–8, groups: Group[8], families: Family[] }
Group   { id: "1"–"8", overseerId, assistantId }
Family  { id, surname, group ("" = Pool), address, note, legacyName,
          lat, lon, mapLat, mapLon, members: Member[] }
Member  { id, firstName, lastName (nur wenn abweichend), status: "V"|"K"|"I"|"" }
```

- IDs sind UUIDs und über die ganze Datei eindeutig. Leitung verweist auf Personen-IDs.
- Koordinaten sind Zahlen oder leer, immer als Paar. `mapLat`/`mapLon` speichern nur eine verschobene Markerposition; die Originalkoordinaten bleiben. Neue Originalkoordinaten oder „Marker zurücksetzen“ entfernen den Versatz.
- `legacyName` stammt aus früheren CSV-Importen und markiert Familien zur Prüfung; beim Übernehmen im Editor wird es geleert.
- Import validiert vollständig und übernimmt nur bekannte Felder. Grenzen: 10 MB, 10.000 Familien, 999 Personen pro Familie.
- Leitung wird nach jeder Änderung bereinigt: nur Mitglieder der Gruppe, nie dieselbe Person als Aufseher und Gehilfe. Familien aus entfallenen Gruppen kommen in den Pool.
- Das frühere Format Version 1 und der CSV-Import werden seit Version 3 nicht mehr gelesen.

## Karte

- Eigene Web-Mercator-Karte ohne Bibliothek (`src/map.ts`): Ziehen, Mausrad-Zoom zum Mauszeiger (gebündelt auf 100 ms, Stufen 2–19), Layer pro Gruppe, Marker per Maus oder Pfeiltasten verschiebbar.
- Kacheln: `https://tile.openstreetmap.org/{z}/{x}/{y}.png` mit sichtbarer Attribution, nur sichtbare Kacheln, kein Vorladen. Bei intensiverer Nutzung einen passenden Anbieter wählen; ein Wechsel erfordert Code- und CSP-Änderung.
- Grenzen: keine Cluster, kein Pinch-Zoom, Datumsgrenze nicht optimiert.

## Oberfläche

- Dunkles Design (#121212), Cyan #86bfca als Akzent, Gelb #ffcd5c für offene Angaben und Fokus, acht Gruppenfarben in `src/groups.ts`.
- Druck: eigenes `src/print.css`, A4 quer, 4×2-Gruppenraster, hell.
- Version 3 (Dezember 2026) ist eine Portierung nach TypeScript ohne sichtbare Änderung; per Screenshot-Vergleich aller Ansichten (Desktop und Handy) gegen Version 2 geprüft.
