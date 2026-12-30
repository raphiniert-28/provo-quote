// In Wix einfügen: Seite mit dem Rechner öffnen → Dev Mode an → Seitencode.
// Das HTML-Embed (iframe) muss die ID "preisrechner" haben (Eigenschaften-Panel).
// Das HTML-Embed im Modus "Website-Adresse" auf z. B.
// https://<name>.pages.dev/?form=fdm zeigen lassen.

import { anfrageSpeichern } from 'backend/anfragen.web';

$w.onReady(() => {
  const rechner = $w('#preisrechner');

  rechner.onMessage(async (event) => {
    const msg = event.data;
    if (!msg || msg.quelle !== 'preisrechner') return;

    if (msg.typ === 'anfrage') {
      try {
        const ergebnis = await anfrageSpeichern(msg.daten.daten, msg.daten.datei);
        rechner.postMessage({ typ: 'anfrage-ok', daten: ergebnis });
      } catch (err) {
        console.error(err);
        rechner.postMessage({ typ: 'anfrage-fehler', daten: { meldung: String(err.message || err) } });
      }
    }
  });
});
