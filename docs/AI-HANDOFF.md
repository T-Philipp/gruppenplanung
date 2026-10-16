# AI handoff — 2026-10-14

## Auftrag und feste Entscheidungen
Interne Familienplanung, allgemeine Beschriftungen, 4–8 Gruppen. Dark theme #121212, Cyan #86bfca als Hauptakzent, Gelb #ffcd5c für offene Angaben/Fokus. Zusätzliche unterscheidbare Farben sind für Karten-Layer und Gruppenmarkierungen nötig. Keine Werbetexte oder ortsbezogene Namen.

Familien bestehen aus einzeln pflegbaren Personen (Vorname, optional abweichender Nachname, V/K/I oder unbekannt). Familienüberschrift: Nachname, Initialen, Statusanzahlen. P zählt alle Mitglieder, V nur explizit V. Leitung wird mit stabilen Personen-IDs referenziert. Beim Verschieben/Löschen wird ungültige Leitung geleert; keine Person zugleich Aufseher und Gehilfe derselben Gruppe. Alle zugeordneten Personen sind auswählbar; keine nicht beauftragte Status-/Altersbeschränkung.

## Unverhandelbarer Datenschutz
Keine Server-Datenspeicherung, Cookies, localStorage, sessionStorage, IndexedDB, Analytics, Service Worker oder Auto-Save hinzufügen. Keine realen Namen/Adressen oder Importdateien ins Repo, in Fixtures, Logs, URLs, Screenshots oder Deployment aufnehmen. Jedes neue Laden startet leer. Speicherbutton erzeugt ausschließlich lokalen JSON-Download. Download-Erfolg kann der Browsercode nicht garantieren. Bei ungespeicherten Änderungen gibt es beforeunload-Warnung (browserabhängig).

Karte ist optional und benötigt ausdrücklichen Klick nach Datenschutzhinweis. OSM erhält IP und Tile-Koordinaten/Kartenausschnitt, keine Personen-/Gruppendaten. Externe Tiles bleiben nach normalen Browser-Cache-Regeln ggf. lokal gecacht. Kein Adress-Geocoding, kein Karten-Publishing. CSP blockiert connect-src vollständig; lediglich Bildquelle tile.openstreetmap.org freigegeben. Referrer-Policy strict-origin-when-cross-origin sendet die App-Origin (OSM erwartet Referer), keine Personendaten.

Die frühere separate Prototyp-Veröffentlichung hatte echte Ausgangsdaten. Diese neue GitHub-Historie wurde bewusst NICHT aus dem alten Sites-Repository importiert. Alte Deployment-Artefakte/History sind dadurch nicht gelöscht. Bei Bereinigung separat prüfen, keine Löschung ohne passenden Auftrag behaupten. Produktdateien dieses Repos enthalten keine echten Ausgangsdaten.

## Architektur / Dateien
Buildless HTML/CSS + Vanilla JavaScript ES modules, keine Paketabhängigkeiten, keine Backend-Funktionen.
- dist/index.html: semantische Oberfläche, Dialoge, Vorschau, Kartencontainer.
- dist/app.js: ausschließlich flüchtiger State, 30 Undo-Snapshots, CRUD, Import/Download, Drag-and-drop plus alternative Zuordnung per Select, Vorschau/Druck.
- dist/core.mjs: v2 Schema, Validierung, Migration, Zählung, Leitungsbereinigung.
- dist/legacy.mjs: v1 CSV/JSON-Lesekompatibilität. Enthält auch ungenutzte frühere Exporte; bei Aufräumen kompatiblen Parser erhalten.
- dist/map.mjs: kleine eigene Web-Mercator-Tile-Karte, Pointer-Pan, Zoom, Fit, Layer, Marker-Drag/Keyboard. Keine externe JS-Bibliothek.
- dist/style.css: responsive Dark UI, Print A4 zweispaltig hell.
- vercel.json: statisches dist, Header und CSP, kein Build/Install.
- tests/core.test.mjs: Node built-in test runner, synthetische Daten.
- tests/server.mjs: lokaler Server Port 4173, nur Entwicklungszwecke.

## Datenformat Version 2
Top level: version:2, groupCount:4..8, groups (immer 8), families.
Group: id String 1..8, overseerId, assistantId.
Family: id, surname, group (leer=Pool), address, note, legacyName, lat, lon, mapLat, mapLon, members.
Member: id, firstName, lastName (optional abweichender Nachname), status V/K/I/leer.
Koordinaten Zahlen oder leerer String; immer als Paar. Originalkoordinaten lat/lon bleiben bei Marker-Verschiebung erhalten, mapLat/mapLon überschreiben nur die Darstellung. Editieren von Originalkoordinaten oder Reset entfernt den Versatz.
IDs sind UUIDs; IDs der Familien und Personen müssen über die ganze Datei eindeutig sein. JSON-Import validiert und kopiert nur erlaubte Felder. Import ersetzt immer die Planung; vorher erscheint ein kurzer Hinweis statt Bestätigungsdialog. Undo bleibt verfügbar. Größenlimit 10 MB; max. 10.000 Familien, 999 Personen pro Familie.

Alte CSV benötigt Name und optional Anzahl, Adresse, Breitengrad, Längengrad, Notiz, Gruppe, Gruppenanzahl. UTF-8, Komma oder Semikolon, quoted multiline unterstützt. V1 unterstützt historisch 7/8 Gruppen. Namensaufteilung nutzt letzten Namensbestandteil als Familienname und Komma als Vornamen-Trennung; bei gemischten Familiennamen/mehrteiligen Nachnamen ist manuelle Prüfung erforderlich. Originaltitel bleibt zur Prüfung erhalten, Status bleibt unbekannt. Alte Freitext-Leitung wird nicht automatisch Personen zugeordnet. Keine automatische Klassifikation religiöser Aktivität.

## Kartenbetrieb
https://tile.openstreetmap.org/{z}/{x}/{y}.png. OSM-Attribution sichtbar, normale Browser-Cache-Header respektieren, nur sichtbare Tiles, keine Offline-/Bulk-Downloads. Policy geprüft am 14.10.2026: https://operations.osmfoundation.org/policies/tiles/ . Bei intensiverer Nutzung passenden Provider evaluieren. Tile-Provider ändern erfordert aktuell Code/CSP-Änderung. Kartenfehler dürfen niemals Datenverlust verursachen.
Marker eines Haushalts trägt Gruppenfarbe; ★ Aufseher, ◆ Gehilfe. Bei beiden gewinnt Stern, Titel zeigt beide. Auswahl/kurzer Klick zeigt Titel oberhalb. Marker hat fokussierbare Tastaturbewegung. Grenzen: keine Cluster, kein Pinch-Zoom, Mausrad- und +/- Zoom, Weltumbruch/Datumsgrenze nicht optimiert. Wohnort-Koordinaten jenseits Mercator-Grenze werden für Anzeige geklemmt.

## Tools / Herkunft
Implementiert mit Codex, Shell/Python-Dateierstellung, Node.js Tests und GitHub-Connector APIs für Tree/Commit/Ref. Vercel-Connector zur Prüfung des autorisierten Teams verwendet. Keine Zugangsdaten oder API-Keys im Projekt. Kein Framework/Buildsystem oder kostenpflichtiger Dienst erforderlich.

Zielrepo: T-Philipp/gruppenplanung (private). Zielteam Vercel: philipps-projects-4f54147e / team_dUyLrZSd9gozta1mkLqL4OJQ. Gewünschte Domain gruppenplanung.tavra.de, Nutzer meldete A -> 76.76.21.21. Vercel-MCP meldete 403 trotz expliziter Team-ID. Keine funktionierende CLI-Authentifizierung verfügbar. Nicht behaupten, Domain oder Deployment sei aktiv. Erst autorisierten Teamzugriff herstellen, Projekt verknüpfen, Deployment READY und Domain überprüfen.

## Prüfstatus / nächste Schritte
Nutzer hat vollständige Browser-Tests ausdrücklich auf später verschoben (Credits zuerst für Implementierung). Nur Daten-/Projektions-/Syntaxprüfungen ausgeführt. Kein visueller Screenshot geprüft, kein produktiver Browser-Smoke-Test durchgeführt. Alte Playwright-Installation war in vorheriger Umgebung wegen ungültiger Browserdownloads blockiert; hier keine Browserabhängigkeit installiert.

Nach Deployment mit ausschließlich synthetischen Testdaten:
1. Desktop 1440 px / mobile 390 px: Dark UI, Dialoge, Fokus, kein horizontaler Overflow.
2. Import CSV mit Umlauten/Quotes, leere/fehlerhafte Datei, v1/v2 JSON, Ersetzen/Anhängen/Abbrechen.
3. Mitglieder hinzufügen/bearbeiten/löschen, gemischte Nachnamen, unbekannter Status. Summen prüfen.
4. Drag zwischen Pool/Gruppen und Alternativselect, Undo, 8 -> 4 Gruppen, Leitungs-Reset, doppelte Leitung verhindern.
5. Download und Reimport roundtrip inklusive Versatz/Leitung. Reload startet leer; App besitzt keine persistenten Personendaten.
6. Vorschau ohne Pool/Verwaltung. A4 PDF 4–8 Gruppen und sehr lange Familienlisten, Seitenumbrüche/Lesbarkeit.
7. Karte: zunächst externe Tiles im Test abfangen/mock verwenden (OSM verbietet automatisiertes Bulk-Pan). Keine Requests vor Consent; erlaubte Requests enthalten keine Namen/Adressen. Farben/Layer, beide Leitungsrollen, mehrere Familien gleicher Position, Marker-Drag/Keyboard, Reset und Speichern.
8. CSP, Konsole, Netzwerk: keine Datenübertragung, kein Telemetrie-/Vercel-Analytics-Skript. Keine echten Nutzerdaten in Testaufzeichnungen.
9. Bei Bugfix wieder npm test + Syntaxcheck; Browserumfang nach konkretem Risiko begrenzen.

## Update 2026-10-16
JSON kann in jede Ansicht gezogen werden; Datei-Drag wird vom internen Familien-Drag getrennt. Vollständige Validierung vor Ersetzen, maximal eine Datei, 10 MB; fehlerhafte Dateien lassen die Planung bestehen. Gleichzeitige Importe: nur zuletzt gestarteter darf übernehmen. Import schließt Dialoge/Karte und setzt die Suche zurück. Datei-Auswahl unterstützt weiter CSV. Kein Anhängen mehr. Hinweis statt zusätzlicher Bestätigung, Undo verfügbar.
Gruppenübersicht, Gesamtzähler und Druckvorschau zeigen P | V | K. Mausrad-Zoom bündelt Ereignisse auf 100 ms und hält den Ort unter dem Mauszeiger fest, Zoomgrenzen 2–19; Listener/Timer werden beim Schließen entfernt.

## Installierbare Web-App (2026-10-16)
Manifest /manifest.webmanifest mit stabiler id /, start_url /, scope /, display standalone; #121212 Theme/Splash. Favicon SVG + ICO, PNG 192/512 (any maskable, Grafik innerhalb zentraler Safe-Zone), Apple Touch 180. Neun cyanfarbene Felder bilden das vorhandene Raster-Logo als fontunabhängige Grafik nach. pwa.js zeigt Installationsbutton nur bei beforeinstallprompt; appinstalled blendet ihn aus. Browser ohne Event verwenden ihr eigenes Menü. Bewusst kein Service Worker und keine neue Cache-/Speicherberechtigung: Installation benötigt keinen Offline-Modus. CSP connect-src bleibt none. Installation/OS-Icon-Darstellung noch nicht auf Geräten praktisch getestet.

## Update: Koordinaten-Picker und Dialoge (2026-10-16)
Eigener Installationsbutton und beforeinstallprompt-Unterdrückung entfernt; Browser übernimmt Installation. pwa.js bleibt als leerer Kompatibilitätspfad für zuvor geladene HTML-Versionen.
Familieneditor öffnet nach bestehender OSM-Zustimmung einen verschachtelten Karten-Dialog. createMap akzeptiert IDs und onPick. Picker arbeitet ausschließlich mit einem flüchtigen Positionsentwurf; weder Klick noch Abbrechen mutieren die Planung. Übernehmen füllt lat/lon und markiert bestehenden Kartenversatz zur Entfernung beim Familien-Speichern. Dialog-close zerstört Listener/Timer. Klick auf Backdrop (Beginn und Ende außerhalb) oder Escape schließt Dialoge. Keine Adresssuche/Geocodierung.

## Drucklayout A4 quer (2026-10-16)
Print-CSS in dist/print.css getrennt, ausschließlich media=print. A4 landscape mit 8 mm Rand, 4 Spalten und zwei Reihen für bis zu acht Gruppen. Helle Oberfläche unabhängig vom Bildschirm-Theme, dezente Gruppenfarbleisten und alternierende Zeilen, kompakte 7.8-pt-Listen. 86 mm Mindesthöhe je Reihe; keine Inhalte abschneiden oder verstecken. Sehr große Gruppen können weiterhin zusätzliche Seiten brauchen. Browser-Kopf-/Fußzeilen im Druckdialog deaktivieren, Skalierung 100 %, Hintergrundgrafiken für Farben aktivieren.
Validierung: WeasyPrint in temporärer Testumgebung, acht synthetische Gruppen mit 8–13 Familien, eine A4-Querformatseite (841.89 × 595.28 pt); PNG visuell auf Abstände, Farben und vollständige Listen geprüft. Kein Chrome-/Safari-Drucktest; deren Druckdialog-Einstellungen können das Ergebnis beeinflussen. Reale Personendaten nicht im Repo/Testfixture hinterlegt.
