// Einstiegspunkt: lädt die Konfiguration, baut das Formular, verarbeitet Upload, Slicing und Preis.
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { analysiereGeometrie } from './stl.js';
import { analysiereGcode } from './gcode.js';
import { berechnePreis } from './pricing.js';
import { slice } from './slicer.js';
import { erstelleViewer } from './viewer.js';
import { baueFormular, leseWerte, kiriProzess } from './form.js';
import { sende, empfange, zuBase64 } from './wix-bridge.js';

const MAX_DATEI_MB = 50;
const $ = (id) => document.getElementById(id);

const zustand = {
  formular: null,
  formularId: null,
  datei: null,       // File
  stlBuffer: null,   // ArrayBuffer
  geometrie: null,   // Ergebnis analysiereGeometrie
  slicing: null,     // Ergebnis analysiereGcode
  preis: null,
  sliceNr: 0,        // verhindert, dass ein altes Ergebnis ein neueres überschreibt
};

async function start() {
  const res = await fetch('config/forms.json');
  const config = await res.json();
  const id = new URLSearchParams(location.search).get('form') || config.standardFormular;
  const formular = config.formulare[id];
  if (!formular) {
    zeigeFehler(`Unbekanntes Formular "${id}". Verfügbar: ${Object.keys(config.formulare).join(', ')}`);
    return;
  }
  zustand.formular = formular;
  zustand.formularId = id;

  $('titel').textContent = formular.titel;
  $('beschreibung').textContent = formular.beschreibung || '';
  baueFormular($('optionen'), formular.felder, (preisrelevant) => {
    if (preisrelevant) neuBerechnen(true);
  });

  const viewer = erstelleViewer($('vorschau'));
  const loader = new STLLoader();

  $('datei').addEventListener('change', async (e) => {
    const datei = e.target.files[0];
    if (!datei) return;
    if (!datei.name.toLowerCase().endsWith('.stl')) return zeigeFehler('Bitte eine STL-Datei wählen.');
    if (datei.size > MAX_DATEI_MB * 1024 * 1024) return zeigeFehler(`Datei ist größer als ${MAX_DATEI_MB} MB.`);

    zeigeFehler('');
    zustand.datei = datei;
    zustand.stlBuffer = await datei.arrayBuffer();

    const geo = loader.parse(zustand.stlBuffer);
    const pos = geo.index ? geo.toNonIndexed().attributes.position.array : geo.attributes.position.array;
    zustand.geometrie = analysiereGeometrie(pos);
    viewer.zeige(geo);
    zeigeModellInfo();
    neuBerechnen(true);
  });

  $('anfrage').addEventListener('submit', sendeAnfrage);

  empfange((msg) => {
    if (msg.typ === 'anfrage-ok') zeigeStatus('Danke! Ihre Anfrage wurde gesendet.');
    if (msg.typ === 'anfrage-fehler') zeigeFehler('Senden fehlgeschlagen: ' + (msg.daten?.meldung || 'unbekannt'));
  });
}

async function neuBerechnen(neuSlicen) {
  const { formular, geometrie, stlBuffer } = zustand;
  if (!geometrie) return;
  const werte = leseWerte($('optionen'), formular.felder);

  try {
    if (formular.slicer === 'kiri' && neuSlicen) {
      const nr = ++zustand.sliceNr;
      zeigeStatus('Modell wird gesliced …');
      $('preis').classList.add('laedt');
      const gcode = await slice(stlBuffer, {
        mode: formular.kiri.mode,
        device: formular.kiri.device,
        process: kiriProzess(formular.felder, werte, formular.kiri.process),
      });
      if (nr !== zustand.sliceNr) return; // inzwischen neuer Auftrag
      zustand.slicing = analysiereGcode(gcode);
      if (localStorage.debugKiri) console.log('[kiri]', { werte, slicing: zustand.slicing, gcodeZeilen: gcode.split('\n').length });
      if (zustand.slicing.filamentMm <= 0) {
        zustand.preis = null;
        throw new Error('Das Modell konnte nicht gesliced werden. Bitte Datei prüfen oder Anfrage ohne Preis senden.');
      }
      zeigeStatus('');
    }
    zustand.preis = berechnePreis({
      formular,
      werte,
      geometrie,
      slicing: formular.slicer === 'kiri' ? zustand.slicing : null,
    });
    zeigePreis();
  } catch (err) {
    console.error(err);
    zeigeFehler('Berechnung fehlgeschlagen: ' + err.message);
  } finally {
    $('preis').classList.remove('laedt');
  }
}

async function sendeAnfrage(e) {
  e.preventDefault();
  if (!zustand.datei || !zustand.preis) return zeigeFehler('Bitte zuerst eine Datei hochladen.');

  const kontakt = Object.fromEntries(new FormData($('anfrage')));
  const daten = {
    formular: zustand.formularId,
    kontakt,
    optionen: leseWerte($('optionen'), zustand.formular.felder),
    geometrie: zustand.geometrie,
    slicing: zustand.slicing,
    richtpreis: zustand.preis,
  };
  const datei = { name: zustand.datei.name, base64: zuBase64(zustand.stlBuffer) };

  zeigeStatus('Anfrage wird gesendet …');
  if (!sende('anfrage', { daten, datei })) {
    zeigeStatus('Testmodus: Nicht in Wix eingebettet, Anfrage nur in der Konsole.');
    console.log('Anfrage', daten);
  }
}

// ---- Anzeige ----

function zeigeModellInfo() {
  const g = zustand.geometrie;
  const m = g.masse;
  $('modell-info').innerHTML = `
    <div>Maße: ${m.x.toFixed(1)} × ${m.y.toFixed(1)} × ${m.z.toFixed(1)} mm</div>
    <div>Volumen: ${g.volumenCm3.toFixed(2)} cm³</div>
    ${zeigeGeschlossenWarnung(g) ? '<div class="warnung">Modell ist nicht geschlossen – der geschätzte Preis kann ungenau sein.</div>' : ''}`;
}

// Nur relevant, wenn der Preis aus dem Volumen geschätzt wird.
// Bei Kiri-Slicing kommt der Preis aus dem G-Code, das Volumen spielt keine Rolle.
function zeigeGeschlossenWarnung(g) {
  return !g.geschlossen && zustand.formular.slicer !== 'kiri';
}

function zeigePreis() {
  const p = zustand.preis;
  const eur = (n) => n.toLocaleString('de-AT', { style: 'currency', currency: 'EUR' });
  $('preis').innerHTML = `
    <div class="preis-gesamt">${eur(p.gesamt)}</div>
    <div class="preis-detail">
      ${p.stueck} × ${eur(p.proStueck)} · ca. ${p.grammProStueck} g · ca. ${p.stundenProStueck} h pro Stück
      <br>${p.quelle === 'slicing' ? 'berechnet aus Slicing' : 'geschätzt aus dem Volumen'} · Richtpreis inkl. Grundgebühr
    </div>`;
}

function zeigeStatus(text) { $('status').textContent = text; }
function zeigeFehler(text) { $('fehler').textContent = text; }

start();
