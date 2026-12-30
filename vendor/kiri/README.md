# Kiri:Moto-Engine (selbst gehostet)

In diesem Ordner liegt die gebündelte Slicing-Engine von [Kiri:Moto](https://github.com/GridSpace/grid-apps):

| Datei | Inhalt |
| --- | --- |
| `kiri-eng.js` | Engine, exportiert die Klasse `Engine` (ES-Modul) |
| `kiri-work.js` | Haupt-Worker, macht das eigentliche Slicing |
| `kiri-pool.js` | Hilfs-Worker für paralleles Rechnen |
| `LICENSE.md` | MIT-Lizenz von Kiri:Moto (muss mitgeliefert werden) |
| `VERSION.txt` | Version und Commit, aus dem gebaut wurde |

`js/slicer.js` lädt sie und übergibt die Worker-Pfade an `new Engine({ workURL, poolURL })`.

## Aktualisieren

```bash
./scripts/kiri-update.sh            # erwartet grid-apps unter ~/dev/grid-apps
```

Das Skript baut die Pakete im Produktionsmodus (minifiziert) und kopiert sie hierher. Danach testen und committen.

## Hinweise

- **WASM:** Kiri kann optional eine WASM-Beschleunigung laden (`/wasm/kiri-geo.wasm`, fester Pfad ab Domain-Wurzel). Die Engine aktiviert das standardmäßig nicht, und ohne WASM nutzt Kiri die JS-Variante. Erst bei Performance-Problemen anschauen.
- **Lizenz:** MIT. `LICENSE.md` und die Copyright-Hinweise in den Dateien nicht entfernen.
