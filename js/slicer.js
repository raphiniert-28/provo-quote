// Wrapper um die Kiri:Moto-Engine (läuft im Browser des Kunden).
// Die drei Dateien in vendor/kiri/ kommen aus grid-apps/src/pack/ (siehe scripts/kiri-update.sh).
// Doku: https://docs.grid.space/kiri-moto/engine-apis

// Pfade relativ zu dieser Datei -> funktioniert lokal und unter /<repo>/ auf GitHub Pages
const ENGINE_URL = new URL('../vendor/kiri/kiri-eng.js', import.meta.url).href;
const WORK_URL = new URL('../vendor/kiri/kiri-work.js', import.meta.url).href;
const POOL_URL = new URL('../vendor/kiri/kiri-pool.js', import.meta.url).href;

let EngineKlasse = null;

async function ladeEngine() {
  if (!EngineKlasse) {
    const modul = await import(ENGINE_URL);
    EngineKlasse = modul.Engine;
    if (!EngineKlasse) throw new Error('Engine-Export in kiri-eng.js nicht gefunden');
  }
  return EngineKlasse;
}

/**
 * Slict ein STL und liefert den G-Code.
 * @param {ArrayBuffer} stl
 * @param {{mode:string, device:object, process:object}} einstellungen
 * @param {(msg:any)=>void} [onFortschritt]  bekommt z. B. {slice:{...}}, {prepare:{update}}, {export:{...}}
 * @returns {Promise<string>} G-Code
 */
export async function slice(stl, { mode = 'FDM', device = {}, process = {} }, onFortschritt) {
  const Engine = await ladeEngine();
  const engine = new Engine({ workURL: WORK_URL, poolURL: POOL_URL });
  if (onFortschritt) engine.setListener(onFortschritt);

  // Reihenfolge wie im offiziellen Beispiel (grid.space/kiri/engine.html):
  // setMode setzt Device/Process auf Standardwerte zurück -> deshalb zuerst.
  engine.setMode(mode);
  await engine.parse(stl);
  engine.setDevice(device);
  engine.setProcess(process);
  await engine.slice();
  await engine.prepare();
  return engine.export(); // String, Zeilen mit \r\n getrennt
}
