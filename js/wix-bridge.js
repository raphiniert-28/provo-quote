// Kommunikation zwischen dem iframe (dieser Rechner) und der Wix-Seite (Velo).
// Gegenstück: wix/velo-seitencode.js

// TODO: Für den Live-Betrieb die echte Wix-Domain eintragen, z. B. 'https://www.druckerei.at'.
// Solange '*' steht, nimmt der Rechner Nachrichten von jeder Seite an.
const ERLAUBTE_HERKUNFT = '*';

const istImIframe = window.parent !== window;

export function sende(typ, daten) {
  if (!istImIframe) {
    console.info('[wix-bridge] Nicht in Wix eingebettet – Nachricht nur geloggt:', typ, daten);
    return false;
  }
  window.parent.postMessage({ quelle: 'preisrechner', typ, daten }, ERLAUBTE_HERKUNFT);
  return true;
}

export function empfange(handler) {
  window.addEventListener('message', (event) => {
    if (ERLAUBTE_HERKUNFT !== '*' && event.origin !== ERLAUBTE_HERKUNFT) return;
    if (event.data && typeof event.data === 'object') handler(event.data);
  });
}

export function zuBase64(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let s = '';
  const block = 0x8000;
  for (let i = 0; i < bytes.length; i += block) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + block));
  }
  return btoa(s);
}
