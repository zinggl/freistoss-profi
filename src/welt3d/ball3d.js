// Der Ball in 3D: eine Kugel mit dem klassischen Fussball-Muster (12 schwarze Fünfecke),
// die sich beim Rollen und Fliegen dreht.
import * as THREE from 'three';
import { BALL_RADIUS } from '../ball.js';

export class Ball3D {
  constructor(szene) {
    this.material = new THREE.MeshStandardMaterial({ map: musterTextur(), roughness: 0.45, metalness: 0 });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS, 32, 20), this.material);
    this.mesh.castShadow = true;
    szene.add(this.mesh);
    this.letzte = null;
  }

  zuruecksetzen() {
    this.letzte = null;
  }

  setze(pos, farbe) {
    const neu = new THREE.Vector3(pos.x, pos.y, pos.z);
    if (this.letzte) {
      // Drehen: Achse quer zur Bewegung, Winkel = Weg / Radius (wie ein Rad)
      const weg = new THREE.Vector3().subVectors(neu, this.letzte);
      const l = weg.length();
      if (l > 1e-5) {
        const achse = new THREE.Vector3(0, 1, 0).cross(weg).normalize();
        if (achse.lengthSq() > 0) this.mesh.rotateOnWorldAxis(achse, l / BALL_RADIUS);
      }
    }
    this.letzte = neu;
    this.mesh.position.copy(neu);
    this.material.color.set(farbe);
  }
}

// Malt die Kugel-Oberfläche: Für jeden Bildpunkt prüfen wir, ob er nahe bei einer der
// 12 Ecken eines Ikosaeders liegt – dort ist ein schwarzes Fünfeck.
function musterTextur() {
  const B = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = B;
  c.height = H;
  const g = c.getContext('2d');
  const bild = g.createImageData(B, H);
  const phi = (1 + Math.sqrt(5)) / 2;
  const ecken = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
  const p = new THREE.Vector3();
  for (let j = 0; j < H; j++) {
    const theta = (j / H) * Math.PI;
    for (let i = 0; i < B; i++) {
      const fi = (i / B) * Math.PI * 2;
      p.set(-Math.cos(fi) * Math.sin(theta), Math.cos(theta), Math.sin(fi) * Math.sin(theta));
      let erste = -2;
      let zweite = -2;
      for (const e of ecken) {
        const d = p.dot(e);
        if (d > erste) {
          zweite = erste;
          erste = d;
        } else if (d > zweite) zweite = d;
      }
      const winkel = Math.acos(Math.min(1, erste));
      let w = 245;
      if (winkel < 0.36) w = 22; // Fünfeck
      else if (erste - zweite < 0.012 || Math.abs(winkel - 0.36) < 0.012) w = 175; // Nähte
      const k = (j * B + i) * 4;
      bild.data[k] = bild.data[k + 1] = bild.data[k + 2] = w;
      bild.data[k + 3] = 255;
    }
  }
  g.putImageData(bild, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
