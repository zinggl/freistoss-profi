// Das Tor in 3D: runde weisse Pfosten, Latte, Stützen hinten und ein Netz mit Maschen.
import * as THREE from 'three';
import { TOR } from '../welt/tor.js';

export function baueTor(szene) {
  const { halbeBreite: b, hoehe: h, tiefe: t } = TOR;
  const hinten = h * 0.75;
  const weiss = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1 });
  const r = 0.06;

  const gestell = []; // Pfosten, Latte, Stützen – im Torwart-Modus ausgeblendet
  const stab = (a, c, radius, mat) => {
    const d = new THREE.Vector3().subVectors(c, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, d.length(), 16), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.castShadow = true;
    m.receiveShadow = true;
    szene.add(m);
    gestell.push(m);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  stab(V(-b, 0, 0), V(-b, h + r, 0), r, weiss);
  stab(V(b, 0, 0), V(b, h + r, 0), r, weiss);
  stab(V(-b - r, h, 0), V(b + r, h, 0), r, weiss);
  // Stützen hinten (dünn, grau)
  const grau = new THREE.MeshStandardMaterial({ color: 0xbfc5cc, roughness: 0.5, metalness: 0.4 });
  for (const s of [-b, b]) {
    stab(V(s, h, 0), V(s, hinten, -t), 0.025, grau);
    stab(V(s, hinten, -t), V(s, 0, -t), 0.025, grau);
    stab(V(s, 0, 0), V(s, 0, -t), 0.025, grau);
  }
  stab(V(-b, 0, -t), V(b, 0, -t), 0.025, grau);

  // Netz: Maschen-Textur, durchsichtig
  const netzTex = maschenTextur();
  const netz = (breite, hoeheM) => {
    const tex = netzTex.clone();
    tex.repeat.set(breite / 0.14, hoeheM / 0.14);
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false });
  };
  // Rückwand
  const rueckwand = flaeche(szene, [V(-b, 0, -t), V(b, 0, -t), V(b, hinten, -t), V(-b, hinten, -t)], netz(2 * b, hinten));
  // Dach (schräg)
  const dach = flaeche(szene, [V(-b, h, 0), V(b, h, 0), V(b, hinten, -t), V(-b, hinten, -t)], netz(2 * b, t));
  // Seiten
  const seiten = [-b, b].map((s) => flaeche(szene, [V(s, 0, 0), V(s, 0, -t), V(s, hinten, -t), V(s, h, 0)], netz(t, h)));
  // Im Torwart-Modus (Kamera hinter dem Tor) werden Netz und Torgestell ausgeblendet,
  // damit nichts den Schützen verdeckt. Für den Ball sind sie trotzdem da (Physik).
  return {
    innenSicht(an) {
      for (const n of [dach, rueckwand, ...seiten, ...gestell]) n.visible = !an;
    },
  };
}

function flaeche(szene, [a, b, c, d], material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((p) => [p.x, p.y, p.z]), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  szene.add(m);
  return m;
}

function maschenTextur() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(245, 245, 245, 1)';
  g.lineWidth = 5;
  // Rauten-Maschen
  g.beginPath();
  g.moveTo(0, 32);
  g.lineTo(32, 0);
  g.lineTo(64, 32);
  g.lineTo(32, 64);
  g.closePath();
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
