# Gruppenplanung

Private Gruppenplanung als statische Web-App unter [gruppenplanung.tavra.de](https://gruppenplanung.tavra.de/). Keine Datenbank, keine Anmeldung, keine automatische Speicherung: Personen und Planung existieren nur im Arbeitsspeicher des Tabs.

## Nutzung

- **Importieren:** gespeicherte JSON-Planung auswählen oder direkt ins Fenster ziehen. Der Import ersetzt die aktuelle Planung; fehlerhafte Dateien verändern nichts, „Rückgängig“ stellt den vorherigen Stand wieder her.
- **Familien:** Familienname, einzelne Personen mit Vorname, optional abweichendem Nachnamen und Status Verkündiger (V), Kind (K), Inaktiv (I). Unbekannte Angaben bleiben als „?“ markiert.
- **Gruppen:** 4 bis 8 Gruppen mit Zählern Personen (P), Verkündiger (V), Kinder (K). Familien per Drag-and-drop oder Auswahlfeld zuordnen; Gruppenaufseher und Gehilfe aus den Mitgliedern wählen.
- **Speichern** lädt die vollständige Planung als JSON-Datei herunter. Diese beim nächsten Besuch wieder importieren.
- **Vorschau** zeigt nur Gruppen, Leitung und Familien; **Drucken / PDF** druckt A4 quer (im Druckdialog: Skalierung 100 %, keine Kopf-/Fußzeilen, Hintergrundgrafiken an).
- **Auf Maps anzeigen** öffnet nach Zustimmung eine Karte mit farbigen Gruppen-Layern. Marker lassen sich ziehen oder mit den Pfeiltasten verschieben; das ändert nur die Markerposition, nicht die Originalkoordinaten. ★ Gruppenaufseher, ◆ Gehilfe. Im Familieneditor setzt „Auf Karte platzieren“ die Koordinaten per Klick.

Die Karte lädt Kacheln von OpenStreetMap. Dabei sind IP-Adresse und Kartenausschnitt extern sichtbar – Namen, Adressen und Gruppen werden nicht übertragen. Ohne Öffnen der Karte gibt es keine externen Anfragen.

Als App installierbar über das Browsermenü (iPhone/iPad: Safari → Teilen → Zum Home-Bildschirm). Bewusst ohne Offline-Modus.

## Entwicklung

Vite + TypeScript (strict), ohne Framework und ohne Laufzeit-Abhängigkeiten.

```sh
npm install
npm run dev     # Entwicklungsserver auf http://localhost:4173
npm run check   # Typprüfung, Tests und Produktions-Build
npm run format  # Prettier
```

| Datei                 | Inhalt                                                         |
| --------------------- | -------------------------------------------------------------- |
| `src/model.ts`        | Datenmodell v2, Validierung, Zählung, Leitungsbereinigung      |
| `src/store.ts`        | Flüchtiger Zustand und Rückgängig (30 Schritte)                |
| `src/board.ts`        | Planungsansicht: Pool, Gruppen, Drag-and-drop                  |
| `src/editor.ts`       | Familieneditor                                                 |
| `src/files.ts`        | Import und JSON-Download                                       |
| `src/preview.ts`      | Vorschau und Druck                                             |
| `src/map.ts`          | Eigene kleine OSM-Karte (Projektion, Zoom, Marker)             |
| `src/mapview.ts`      | Kartenansicht, Zustimmung, Positionsdialog                     |
| `src/main.ts`         | Verdrahtung, Dialoge, Tastatur                                 |
| `src/privacy.test.ts` | Prüft, dass nichts gespeichert oder gesendet wird, und die CSP |

Deployment: Vercel baut bei jedem Push auf `main`. Sicherheits-Header und CSP stehen in `vercel.json`.

Feste Entscheidungen zu Datenschutz, Datenformat und Karte: [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md).
