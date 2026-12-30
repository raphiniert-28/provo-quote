// Geometrie-Analyse einer STL. Arbeitet nur mit dem Positions-Array
// nicht-indiziert, 9 Zahlen pro Dreieck

/**
 * @param {Float32Array|number[]} pos  x1,y1,z1, x2,y2,z2, x3,y3,z3, ... in mm
 * @returns {{volumenMm3:number, volumenCm3:number, dreiecke:number,
 *            masse:{x:number,y:number,z:number}, geschlossen:boolean}}
 */
export function analysiereGeometrie(pos) {
  const dreiecke = pos.length / 9;
  let vol = 0;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (let i = 0; i < pos.length; i += 9) {
    const ax = pos[i],     ay = pos[i + 1], az = pos[i + 2];
    const bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5];
    const cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];

    // Vorzeichenbehaftetes Tetraedervolumen: a · (b × c) / 6
    vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;

    minX = Math.min(minX, ax, bx, cx); maxX = Math.max(maxX, ax, bx, cx);
    minY = Math.min(minY, ay, by, cy); maxY = Math.max(maxY, ay, by, cy);
    minZ = Math.min(minZ, az, bz, cz); maxZ = Math.max(maxZ, az, bz, cz);
  }

  const volumenMm3 = Math.abs(vol);
  return {
    volumenMm3,
    volumenCm3: volumenMm3 / 1000,
    dreiecke,
    masse: { x: maxX - minX, y: maxY - minY, z: maxZ - minZ },
    geschlossen: istGeschlossen(pos),
  };
}

// Ein Mesh ist "wasserdicht", wenn jede Kante genau zwei Dreiecken gehört.
// Nur dann ist das berechnete Volumen verlässlich.
function istGeschlossen(pos) {
  const kanten = new Map();
  const key = (i) => `${pos[i].toFixed(4)},${pos[i + 1].toFixed(4)},${pos[i + 2].toFixed(4)}`;
  for (let i = 0; i < pos.length; i += 9) {
    const p = [key(i), key(i + 3), key(i + 6)];
    for (let k = 0; k < 3; k++) {
      const a = p[k], b = p[(k + 1) % 3];
      const kante = a < b ? a + '|' + b : b + '|' + a;
      kanten.set(kante, (kanten.get(kante) || 0) + 1);
    }
  }
  for (const n of kanten.values()) if (n !== 2) return false;
  return true;
}
