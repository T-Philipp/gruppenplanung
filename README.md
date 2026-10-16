# Gruppenplanung

Private, allgemeine Gruppenplanung als statische Web-App. Keine Beispieldaten mit echten Personen, keine Datenbank, keine Anmeldung, keine automatische Speicherung. Personen und Planung existieren nur im Arbeitsspeicher des Tabs.

## Nutzung
- CSV oder eine gespeicherte JSON-Planung importieren; JSON auch direkt ins Fenster ziehen. Ein kurzer Hinweis informiert über das Ersetzen der aktuellen Planung. Fehlerhafte Dateien verändern nichts, „Rückgängig“ stellt die vorherige Planung wieder her.
- Familienname, einzelne Vornamen und Status Verkündiger (V), Kind (K), Inaktiv (I) bearbeiten. Unbekannte Angaben bleiben als „?“ markiert.
- Gruppen zeigen Personen (P), Verkündiger (V) und Kinder (K). 4 bis 8 Gruppen wählen. Familien per Drag-and-drop oder Auswahlfeld zuordnen.
- Gruppenaufseher und Gehilfe aus den zugeordneten Mitgliedern wählen.
- **Speichern** lädt eine vollständige JSON-Datei herunter. Diese beim nächsten Besuch wieder importieren. CSV ist ein älteres Importformat, kein zweites Speicherformat.
- **Vorschau** zeigt nur Gruppen, Leitung und Familien; **Drucken / PDF** öffnet den Druckdialog.
- **Auf Maps anzeigen** öffnet nach Zustimmung eine optionale Karte mit farbigen Gruppen-Layern. Koordinaten müssen vorhanden sein. Mit dem Mausrad zum Mauszeiger zoomen. Marker lassen sich ziehen oder fokussiert mit Pfeiltasten bewegen. Das verändert nur die gespeicherte Markerposition, nicht die Originalkoordinaten. ★ steht für Gruppenaufseher, ◆ für Gehilfen. Bei beiden Rollen in einer Familie zeigt der Marker ★; die Beschriftung enthält beide.

Die Karte lädt OpenStreetMap-Kacheln. IP-Adresse und Kartenausschnitt werden dabei extern sichtbar; Familiennamen, Adressen und Gruppendaten werden nicht übertragen. Ohne Öffnen der Karte gibt es keine Kartenanfragen. Keine Geocodierung, keine Kartenkonten, keine Erstellung externer Karten.

## Lokal starten
Node.js 22 oder neuer, keine Installation von Abhängigkeiten nötig:

```sh
npm test
npm start
```

Anschließend http://localhost:4173 öffnen.

## Vercel
Repository `T-Philipp/gruppenplanung`, Branch `main`; Framework **Other**, Output Directory **dist**, Install- und Build-Befehl leer. Konfiguration steht in `vercel.json`. Keine Umgebungsvariablen oder Datenbank nötig. Gewünschte Domain: `gruppenplanung.tavra.de`. Der A-Record allein ersetzt nicht das Hinzufügen der Domain zum Vercel-Projekt.

## Prüfstatus
Zehn automatisierte Tests für Datenmodell, Migration, Datenschutz-Codepfade und Kartenprojektion; zusätzlich JavaScript-Syntaxprüfung. Visuelle Browser-, Touch-, Drag-and-drop-, Druck- und Live-Deployment-Tests wurden auf ausdrücklichen Wunsch am 14.10.2026 verschoben. **Noch nicht visuell abgenommen.**

Siehe [AI-HANDOFF.md](docs/AI-HANDOFF.md) für Architektur, Entscheidungen, Grenzen und die nächste Prüfrunde.

## Als App installieren
Manifest, Favicon, PNG-App-Icons (192/512), maskable Safe-Zone und Apple-Touch-Icon (180) sind enthalten. Unterstützende Browser bieten Installation im Browsermenü an; es gibt keinen zusätzlichen Installationsbutton in der Oberfläche. Auf iPhone/iPad: Safari → Teilen → Zum Home-Bildschirm. Die App startet im eigenen Fenster und benötigt weiterhin eine Internetverbindung zum Laden. Kein Service Worker/Offline-Cache: Importierte Planungsdaten bleiben ausschließlich im Arbeitsspeicher. Vor dem Schließen lokal speichern.

Im Familieneditor öffnet „Auf Karte platzieren“ eine Karte. Klick oder Marker-Verschieben wählt die Position, „Koordinaten übernehmen“ füllt die Formularfelder. Erst „Übernehmen“ speichert die Familie im Tab; „Speichern“ exportiert die Planung. Dialoge schließen mit Escape oder einem Klick außerhalb. Abbrechen übernimmt keine Koordinaten.

Der PDF-Druck verwendet A4 quer mit einem hellen 4×2-Gruppenraster und dezenten Farben. Im Druckdialog A4, Skalierung 100 %, keine Kopf-/Fußzeilen und für volle Farbdarstellung Hintergrundgrafiken wählen. Außergewöhnlich große Gruppen können mehr als eine Seite benötigen.
