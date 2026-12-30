// Baut das Formular aus der Konfiguration (forms.json) auf.

export function baueFormular(container, felder, onAenderung) {
  container.innerHTML = '';
  for (const feld of felder) {
    const zeile = document.createElement('label');
    zeile.className = 'feld';
    zeile.innerHTML = `<span>${feld.label}</span>`;

    let input;
    switch (feld.typ) {
      case 'auswahl':
        input = document.createElement('select');
        for (const opt of feld.optionen) {
          const o = document.createElement('option');
          o.value = String(opt.wert);
          o.textContent = opt.label;
          if (opt.wert === feld.standard) o.selected = true;
          input.appendChild(o);
        }
        break;
      case 'checkbox':
        input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = !!feld.standard;
        zeile.classList.add('feld-checkbox');
        break;
      case 'zahl':
        input = document.createElement('input');
        input.type = 'number';
        if (feld.min !== undefined) input.min = feld.min;
        if (feld.max !== undefined) input.max = feld.max;
        input.value = feld.standard ?? '';
        break;
      default: // text
        input = document.createElement('input');
        input.type = 'text';
        input.placeholder = feld.platzhalter || '';
        input.value = feld.standard ?? '';
    }

    input.name = feld.id;
    input.dataset.feld = feld.id;
    const preisrelevant = feld.preisrelevant !== false;
    input.addEventListener('change', () => onAenderung(preisrelevant));
    zeile.appendChild(input);
    container.appendChild(zeile);
  }
}

/** Liest alle Werte typgerecht aus (Zahlen bleiben Zahlen). */
export function leseWerte(container, felder) {
  const werte = {};
  for (const feld of felder) {
    const el = container.querySelector(`[data-feld="${feld.id}"]`);
    if (!el) continue;
    if (feld.typ === 'checkbox') werte[feld.id] = el.checked;
    else if (feld.typ === 'zahl') werte[feld.id] = Number(el.value);
    else if (feld.typ === 'auswahl') {
      const opt = feld.optionen.find((o) => String(o.wert) === el.value);
      werte[feld.id] = opt ? opt.wert : el.value;
    } else werte[feld.id] = el.value.trim();
  }
  return werte;
}

/** Übersetzt Formularwerte in Kiri-Prozess-Einstellungen (Feld-Attribut "kiri"). */
export function kiriProzess(felder, werte, basis = {}) {
  const process = { ...basis };
  for (const feld of felder) {
    if (feld.kiri && werte[feld.id] !== undefined) process[feld.kiri] = werte[feld.id];
  }
  return process;
}
