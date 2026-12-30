// Schnelltests für die reine Logik (ohne Browser): node test/test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analysiereGeometrie } from '../js/stl.js';
import { analysiereGcode } from '../js/gcode.js';
import { berechnePreis } from '../js/pricing.js';

// Würfel 20 × 20 × 20 mm als 12 Dreiecke (nach außen orientiert)
function wuerfel(a) {
  const v = [[0,0,0],[a,0,0],[a,a,0],[0,a,0],[0,0,a],[a,0,a],[a,a,a],[0,a,a]];
  const f = [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
  return f.flatMap((t) => t.flatMap((i) => v[i]));
}

const geo = analysiereGeometrie(wuerfel(20));
assert.equal(Math.round(geo.volumenMm3), 8000);
assert.ok(Math.abs(geo.volumenCm3 - 8) < 1e-9);
assert.equal(geo.dreiecke, 12);
assert.equal(geo.geschlossen, true);
assert.deepEqual(geo.masse, { x: 20, y: 20, z: 20 });

const offen = analysiereGeometrie(wuerfel(20).slice(0, 9 * 11)); // ein Dreieck fehlt
assert.equal(offen.geschlossen, false);
console.log('✓ STL-Volumen und Geschlossenheit');

const gcode = `
G90
M82
G92 E0
G1 Z0.2 F600
G1 X10 Y0 E5 F1200 ; 10 mm in 0,5 s
G1 X10 Y10 E10
G1 E9 F2400 ; Retract
G1 Z0.4
G1 E10
G1 X0 Y10 E15
G4 S2
M83
G1 X0 Y0 E2
`;
const gc = analysiereGcode(gcode);
assert.equal(gc.filamentMm, 17);
assert.equal(gc.schichten, 2);
assert.ok(gc.zeitSek > 3 && gc.zeitSek < 4, `zeit ${gc.zeitSek}`);
console.log('✓ G-Code: Filament, Schichten, Zeit');

const config = JSON.parse(readFileSync(new URL('../config/forms.json', import.meta.url)));
const fdm = config.formulare.fdm;
const p1 = berechnePreis({
  formular: fdm,
  werte: { material: 'PLA', stueckzahl: 2 },
  geometrie: geo,
  slicing: { filamentMm: 30000, zeitSek: 5 * 3600 },
});
// 30 m Filament 1,75 mm ≈ 72,16 cm³ ≈ 89,48 g PLA
assert.ok(Math.abs(p1.grammProStueck - 89.48) < 0.01, `gramm ${p1.grammProStueck}`);
assert.equal(p1.quelle, 'slicing');
// 5 € Grundgebühr + 2 × (89,476 g × 0,06 € + 5 h × 1,50 €)
assert.equal(p1.gesamt, 30.74);

const resin = config.formulare.resin;
const p2 = berechnePreis({ formular: resin, werte: { material: 'Standard', stueckzahl: 1 }, geometrie: geo });
assert.equal(p2.quelle, 'volumen');
assert.equal(p2.gesamt, 15); // Mindestpreis greift
console.log('✓ Preisberechnung (Slicing + Volumen + Mindestpreis)');

// Jedes Formular: Materialien vorhanden, Standardwerte gültig
for (const [id, f] of Object.entries(config.formulare)) {
  const mat = f.felder.find((x) => x.id === 'material');
  assert.ok(mat, `${id}: Feld "material" fehlt`);
  for (const o of mat.optionen) assert.ok(f.materialien[o.wert], `${id}: Material ${o.wert} ohne Preis`);
  assert.ok(f.preis, `${id}: preis fehlt`);
  if (f.slicer === 'kiri') assert.ok(f.kiri?.mode, `${id}: kiri.mode fehlt`);
}
console.log('✓ Konfiguration konsistent');
console.log('\nAlle Tests bestanden.');
