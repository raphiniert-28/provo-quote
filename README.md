# 3D-Druck-Preisrechner (Kiri:Moto)

Kunden laden eine STL-Datei hoch, wählen Optionen und sehen sofort einen Richtpreis. Das Slicing läuft mit [Kiri:Moto](https://docs.grid.space/kiri-moto/apis) direkt im Browser. Der Rechner wird als iframe in die Wix-Seite eingebettet, und die Anfrage landet über Velo im Wix-CMS.

## Aufbau

```
index.html            Seite mit Upload, Vorschau, Formular, Preis
css/style.css         Aussehen
config/forms.json     ALLE Formulare: Felder, Materialien, Preise, Kiri-Einstellungen
js/main.js            Ablauf: Config laden → Formular bauen → Upload → Slicing → Preis → Anfrage
js/form.js            Baut Formularfelder aus der Config, liest Werte, mappt sie auf Kiri
js/stl.js             Volumen, Maße, "ist das Modell geschlossen?"
js/slicer.js          Wrapper um die Kiri-Engine
js/gcode.js           Liest Filamentlänge und Druckzeit aus dem G-Code
js/pricing.js         Preisformel
js/viewer.js          3D-Vorschau (Three.js)
js/wix-bridge.js      postMessage zwischen iframe und Wix
vendor/kiri/          Gebündelte Kiri-Engine (3 Dateien + Lizenz)
scripts/kiri-update.sh  Baut und kopiert die Kiri-Engine aus grid-apps
wix/                  Code, der IN Wix eingefügt wird (Velo)
test/test.mjs         Tests für Volumen, G-Code und Preis
```

## Kiri:Moto einrichten (einmalig)

```bash
git clone https://github.com/GridSpace/grid-apps.git ~/dev/grid-apps
cd ~/dev/grid-apps && npm install && npm run setup
cd -   # zurück ins Repo
./scripts/kiri-update.sh
```

## Lokal starten

Wegen `fetch()` und ES-Modulen braucht es einen lokalen Webserver (Doppelklick auf `index.html` reicht nicht):

```bash
npx serve .            # oder: python3 -m http.server 8000
```

Dann im Browser öffnen:
- `http://localhost:3000/?form=fdm`
- `http://localhost:3000/?form=resin`

Tests der Rechenlogik (ohne Browser):

```bash
node test/test.mjs
```

## Ein Formular hinzufügen oder ändern

Nur `config/forms.json` bearbeiten, ein neuer Eintrag unter `formulare` reicht. Aufgerufen wird er mit `?form=<schlüssel>`.

| Schlüssel | Bedeutung |
| --- | --- |
| `slicer` | `"kiri"` = echtes Slicing, `"volumen"` = Schätzung aus dem Volumen |
| `kiri.mode` / `device` / `process` | Grundeinstellungen für Kiri (Druckbett, Wände, …) |
| `felder[]` | Formularfelder. Typen: `auswahl`, `checkbox`, `zahl`, `text` |
| `felder[].kiri` | Name der Kiri-Einstellung, in die der Feldwert geschrieben wird (z. B. `sliceHeight`) |
| `felder[].preisrelevant` | `false` = Änderung löst kein neues Slicing aus (z. B. Farbe) |
| `materialien` | Dichte (g/cm³) und Preis pro Gramm |
| `preis` | Stundensatz, Grundgebühr, Mindestpreis, Aufschlag, Filamentdurchmesser |

Jedes Formular braucht ein Feld mit der ID `material`.

**Preisformel:** `Gesamt = Grundgebühr + Stückzahl × (Gramm × €/g + Stunden × Stundensatz)`, dann Aufschlag und Mindestpreis. Bei `slicer: "kiri"` kommen Gramm und Stunden aus dem G-Code, sonst aus Volumen × Dichte.

## Offene Punkte / TODO

- [ ] **Kiri-Engine einspielen:** `./scripts/kiri-update.sh` ausführen (siehe `vendor/kiri/README.md`) und den ersten echten Slice im Browser testen.
- [ ] **Weitere Kiri-Einstellungen:** Alle Namen stehen in `grid-apps/src/kiri/app/conf/defaults.js` (Abschnitt `fdm`). Stützen: `sliceSupportType` = `"disabled"` / `"automatic"` / `"manual"`.
- [ ] **Profil des echten Druckers** in `kiri.device` / `kiri.process` eintragen (Düse, Filament, Geschwindigkeiten).
- [ ] **Druckzeit kalibrieren:** `gcode.js` rechnet ohne Beschleunigung, die echte Zeit ist länger. Mit ein paar echten Drucken vergleichen und ggf. einen Korrekturfaktor einbauen.
- [ ] **Wix testen:** Funktioniert `postMessage` mit dem HTML-Embed im Modus „Website-Adresse“? Wie groß darf die Base64-Datei für die Web-Methode sein? Nimmt `mediaManager.upload` STL an?
- [ ] **Die anderen Formulare** in `forms.json` anlegen (aktuell nur Beispiele `fdm` und `resin`).
- [ ] **Preise** mit den echten Tarifen füllen.
- [ ] Ladeanzeige / Fortschritt beim Slicing (Kiri `setListener`).
- [ ] Datenschutzhinweis zum Upload.

## Wichtig zur Sicherheit

Der Preis wird im Browser berechnet und kann vom Kunden manipuliert werden. Er wird deshalb nur als **Richtpreis** gespeichert. Der Anbieter bestätigt den verbindlichen Preis selbst.

## Lizenzen

- Kiri:Moto: MIT-Lizenz, Lizenzdatei unter `vendor/kiri/` mitliefern
- Three.js: MIT-Lizenz
