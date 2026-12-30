// Liest Filamentlänge und geschätzte Druckzeit aus G-Code.
// Die Zeit ist eine Näherung (ohne Beschleunigung) – fürs Preisrechnen reicht das,
// ggf. mit einem Korrekturfaktor in der Konfiguration nachjustieren.

/**
 * @param {string} gcode
 * @returns {{filamentMm:number, zeitSek:number, schichten:number}}
 */
export function analysiereGcode(gcode) {
  let x = 0, y = 0, z = 0, e = 0, f = 1800; // f in mm/min
  let absolutXYZ = true, absolutE = true;
  let filament = 0, zeit = 0;
  const zWerte = new Set();

  for (const roh of gcode.split('\n')) {
    const zeile = roh.split(';')[0].trim();
    if (!zeile) continue;
    const teile = zeile.split(/\s+/);
    const cmd = teile[0].toUpperCase();
    const w = {};
    for (let i = 1; i < teile.length; i++) {
      const buchstabe = teile[i][0].toUpperCase();
      const zahl = parseFloat(teile[i].slice(1));
      if (!Number.isNaN(zahl)) w[buchstabe] = zahl;
    }

    switch (cmd) {
      case 'G90': absolutXYZ = true; absolutE = true; break;
      case 'G91': absolutXYZ = false; absolutE = false; break;
      case 'M82': absolutE = true; break;
      case 'M83': absolutE = false; break;
      case 'G92': if (w.E !== undefined) e = w.E; break;
      case 'G0':
      case 'G1': {
        if (w.F !== undefined) f = w.F;
        const nx = w.X === undefined ? x : (absolutXYZ ? w.X : x + w.X);
        const ny = w.Y === undefined ? y : (absolutXYZ ? w.Y : y + w.Y);
        const nz = w.Z === undefined ? z : (absolutXYZ ? w.Z : z + w.Z);
        let de = 0;
        if (w.E !== undefined) {
          const ne = absolutE ? w.E : e + w.E;
          de = ne - e;
          e = ne;
        }
        const weg = Math.hypot(nx - x, ny - y, nz - z);
        const strecke = weg > 0 ? weg : Math.abs(de); // reine Retracts brauchen auch Zeit
        if (f > 0) zeit += strecke / (f / 60);
        filament += de;
        if (de > 0) zWerte.add(nz.toFixed(3)); // Schichten = Höhen, auf denen extrudiert wird
        x = nx; y = ny; z = nz;
        break;
      }
      case 'G4': { // Pause
        if (w.S !== undefined) zeit += w.S;
        if (w.P !== undefined) zeit += w.P / 1000;
        break;
      }
    }
  }

  return { filamentMm: Math.max(0, filament), zeitSek: zeit, schichten: zWerte.size };
}
