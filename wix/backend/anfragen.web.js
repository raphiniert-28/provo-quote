// In Wix einfügen: Dev Mode → Backend → neue Datei "anfragen.web.js".
// Voraussetzung: CMS-Sammlung "Anfragen" mit den Feldern unten anlegen.
// Benachrichtigung an den Anbieter: Wix Automations → "Neues Element in Sammlung Anfragen" → E-Mail.
//
// TODO:
// - Größenlimit von Web-Methoden prüfen (große STL als Base64 kann zu groß sein).
// - Prüfen, ob mediaManager.upload STL-Dateien als "document" annimmt.

import { Permissions, webMethod } from 'wix-web-module';
import { mediaManager } from 'wix-media-backend';
import wixData from 'wix-data';

const MAX_BYTES = 50 * 1024 * 1024;

export const anfrageSpeichern = webMethod(Permissions.Anyone, async (daten, datei) => {
  if (!datei?.base64 || !datei?.name) throw new Error('Keine Datei übergeben');
  if (!daten?.kontakt?.email) throw new Error('E-Mail fehlt');

  const buffer = Buffer.from(datei.base64, 'base64');
  if (buffer.length > MAX_BYTES) throw new Error('Datei zu groß');

  const sichererName = datei.name.replace(/[^\w.\-]/g, '_');
  const upload = await mediaManager.upload('/Druckanfragen', buffer, sichererName, {
    mediaOptions: { mimeType: 'application/octet-stream', mediaType: 'document' },
    metadataOptions: { isPrivate: true, isVisitorUpload: true },
  });

  // Wichtig: Der Preis kommt vom Browser des Kunden und kann manipuliert sein.
  // Er wird nur als Richtpreis gespeichert – der Anbieter bestätigt den echten Preis.
  const eintrag = await wixData.insert(
    'Anfragen',
    {
      title: `${daten.kontakt.name || 'Unbekannt'} – ${daten.formular}`,
      name: daten.kontakt.name,
      email: daten.kontakt.email,
      nachricht: daten.kontakt.nachricht,
      formular: daten.formular,
      optionen: JSON.stringify(daten.optionen),
      volumenCm3: daten.geometrie?.volumenCm3,
      richtpreis: daten.richtpreis?.gesamt,
      details: JSON.stringify({ geometrie: daten.geometrie, slicing: daten.slicing, preis: daten.richtpreis }),
      datei: upload.fileUrl,
    },
    { suppressAuth: true }
  );

  return { id: eintrag._id };
});
