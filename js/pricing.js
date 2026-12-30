// Preisberechnung. Bekommt entweder echte Slicing-Daten (Kiri) oder nur das Volumen.
// Ergebnis ist ein RICHTPREIS – der verbindliche Preis wird beim Anbieter bestätigt.

/**
 * @param {object} p
 * @param {object} p.formular     Eintrag aus forms.json
 * @param {object} p.werte        Formularwerte (material, stueckzahl, infill, ...)
 * @param {object} p.geometrie    Ergebnis von analysiereGeometrie()
 * @param {object} [p.slicing]    Ergebnis von analysiereGcode() – fehlt bei slicer:"volumen"
 */
export function berechnePreis({ formular, werte, geometrie, slicing }) {
  const cfg = formular.preis;
  const material = formular.materialien[werte.material];
  if (!material) throw new Error(`Material "${werte.material}" fehlt in der Konfiguration`);

  const stueck = Math.max(1, Number(werte.stueckzahl) || 1);
  let gramm, stunden, quelle;

  if (slicing) {
    // Filamentlänge -> Volumen -> Gewicht
    const r = cfg.filamentDurchmesser / 2;
    const volMm3 = Math.PI * r * r * slicing.filamentMm;
    gramm = (volMm3 / 1000) * material.dichte;
    stunden = slicing.zeitSek / 3600;
    quelle = 'slicing';
  } else {
    // Schätzung aus dem Volumen
    const fuell = cfg.fuellfaktor ?? 1;
    gramm = geometrie.volumenCm3 * material.dichte * fuell;
    stunden = gramm / (cfg.grammProStunde || 10);
    quelle = 'volumen';
  }

  const materialkosten = gramm * material.preisProGramm;
  const zeitkosten = stunden * cfg.stundensatz;
  const proStueck = materialkosten + zeitkosten;
  let gesamt = cfg.grundgebuehr + proStueck * stueck;
  gesamt *= 1 + (cfg.aufschlagProzent || 0) / 100;
  gesamt = Math.max(gesamt, cfg.mindestpreis || 0);

  return {
    quelle,
    grammProStueck: runde(gramm),
    stundenProStueck: runde(stunden),
    materialkosten: runde(materialkosten),
    zeitkosten: runde(zeitkosten),
    proStueck: runde(proStueck),
    stueck,
    gesamt: runde(gesamt),
  };
}

const runde = (n) => Math.round(n * 100) / 100;
