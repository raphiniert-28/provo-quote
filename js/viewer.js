// 3D-Vorschau mit Three.js (per Import-Map aus index.html geladen).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function erstelleViewer(container) {
  const szene = new THREE.Scene();
  szene.background = new THREE.Color(0xf3f4f6);

  const kamera = new THREE.PerspectiveCamera(45, 1, 0.1, 10000);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  const steuerung = new OrbitControls(kamera, renderer.domElement);
  steuerung.enableDamping = true;

  szene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 2.5));
  const licht = new THREE.DirectionalLight(0xffffff, 1.5);
  licht.position.set(1, 2, 3);
  szene.add(licht);

  let mesh = null;
  let gitter = null;

  function groesseAnpassen() {
    const { clientWidth: b, clientHeight: h } = container;
    renderer.setSize(b, h);
    kamera.aspect = b / h || 1;
    kamera.updateProjectionMatrix();
  }
  new ResizeObserver(groesseAnpassen).observe(container);
  groesseAnpassen();

  (function schleife() {
    requestAnimationFrame(schleife);
    steuerung.update();
    renderer.render(szene, kamera);
  })();

  return {
    /** @param {THREE.BufferGeometry} geometrie */
    zeige(geometrie) {
      if (mesh) { szene.remove(mesh); mesh.geometry.dispose(); }
      if (gitter) szene.remove(gitter);

      const g = geometrie.clone();
      g.rotateX(-Math.PI / 2);            // STL: Z oben -> Three.js: Y oben
      g.computeBoundingBox();
      const box = g.boundingBox;
      const mitte = box.getCenter(new THREE.Vector3());
      g.translate(-mitte.x, -box.min.y, -mitte.z); // auf den "Druckbett"-Boden stellen
      g.computeVertexNormals();

      mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.1, roughness: 0.6 }));
      szene.add(mesh);

      const groesse = box.getSize(new THREE.Vector3());
      const max = Math.max(groesse.x, groesse.y, groesse.z);
      gitter = new THREE.GridHelper(max * 2, 20, 0x999999, 0xdddddd);
      szene.add(gitter);

      kamera.position.set(max * 1.4, max * 1.1, max * 1.4);
      steuerung.target.set(0, groesse.y / 2, 0);
      steuerung.update();
    },
  };
}
