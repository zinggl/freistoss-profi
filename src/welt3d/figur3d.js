// Ein Fussballer in 3D, gebaut aus Körperteilen (Zylinder und Kugeln), die zwischen
// den Gelenken sitzen: Hüfte, Knie, Knöchel, Zehen, Schultern, Ellbogen, Hände, Hals, Kopf.
// Wer die Gelenke bewegt (z. B. beim Anlauf), bewegt die ganze Figur.
import * as THREE from 'three';

const ZYL = new THREE.CylinderGeometry(1, 1, 1, 14);
const KUGEL = new THREE.SphereGeometry(1, 18, 14);
const KASTEN = new THREE.BoxGeometry(1, 1, 1);
const TORSO = new THREE.CylinderGeometry(1, 0.86, 1, 24, 1, false);
const HOSE = new THREE.CylinderGeometry(1, 1.08, 1, 20, 1, false);
const HAARE = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
const OBEN = new THREE.Vector3(0, 1, 0);

export class Figur3D {
  constructor(szene) {
    this.szene = szene;
    this.gruppe = new THREE.Group();
    szene.add(this.gruppe);
    const mat = (farbe, rauh = 0.75) => new THREE.MeshStandardMaterial({ color: farbe, roughness: rauh });
    this.m = {
      haut: mat(0xe0ac69, 0.6),
      trikot: mat(0xffffff, 0.7),
      aermel: mat(0xffffff, 0.7),
      hose: mat(0x111111),
      stutzen: mat(0xffffff),
      schuhe: mat(0x111111, 0.4),
      haare: mat(0x2a1d12, 0.9),
      haende: mat(0xe0ac69, 0.6),
    };
    const teil = (geo, m) => {
      const t = new THREE.Mesh(geo, m);
      t.castShadow = true;
      t.receiveShadow = true;
      this.gruppe.add(t);
      return t;
    };
    this.t = {};
    for (const s of ['L', 'R']) {
      this.t['oberschenkel' + s] = teil(ZYL, this.m.haut);
      this.t['knie' + s] = teil(KUGEL, this.m.haut);
      this.t['wade' + s] = teil(ZYL, this.m.stutzen);
      this.t['schuh' + s] = teil(KASTEN, this.m.schuhe);
      this.t['oberarm' + s] = teil(ZYL, this.m.aermel);
      this.t['schulterKugel' + s] = teil(KUGEL, this.m.aermel);
      this.t['ellbogen' + s] = teil(KUGEL, this.m.haut);
      this.t['unterarm' + s] = teil(ZYL, this.m.haut);
      this.t['hand' + s] = teil(KUGEL, this.m.haende);
    }
    this.t.hose = teil(HOSE, this.m.hose);
    this.t.torso = teil(TORSO, this.m.trikot);
    this.t.hals = teil(ZYL, this.m.haut);
    this.t.kopf = teil(KUGEL, this.m.haut);
    this.t.haare = teil(HAARE, this.m.haare);
  }

  // Farben und Trikot (mit Name und Nummer auf dem Rücken)
  aussehen({ trikot, streifen = null, hose, stutzen, schuhe = '#111111', schrift = '#ffffff', name = '', nummer = '', haut = '#e0ac69', haare = '#2a1d12', handschuhe = null }) {
    const tex = trikotTextur({ trikot, streifen, schrift, name, nummer });
    this.m.trikot.map?.dispose();
    this.m.trikot.map = tex;
    this.m.trikot.color.set(0xffffff);
    this.m.trikot.needsUpdate = true;
    this.m.aermel.color.set(trikot);
    this.m.hose.color.set(hose);
    this.m.stutzen.color.set(stutzen);
    this.m.schuhe.color.set(schuhe);
    this.m.haut.color.set(haut);
    this.m.haare.color.set(haare);
    this.m.haende.color.set(handschuhe ?? haut);
    this.handGroesse = handschuhe ? 0.075 : 0.05;
    this.trikotFarbe = trikot;
    this.aussehenDaten = { trikot, streifen, schrift, name, nummer };
  }

  // Trikotfarbe live ändern (aus der Werkstatt)
  farbe(neu) {
    if (neu === this.trikotFarbe) return;
    this.aussehen({ ...this.aussehenDaten, trikot: neu, hose: '#' + this.m.hose.color.getHexString(), stutzen: neu, schuhe: '#' + this.m.schuhe.color.getHexString(), haut: '#' + this.m.haut.color.getHexString(), haare: '#' + this.m.haare.color.getHexString(), handschuhe: this.handGroesse > 0.06 ? '#' + this.m.haende.color.getHexString() : null });
  }

  setze(j) {
    const V = (p) => new THREE.Vector3(p.x, p.y, p.z);
    const t = this.t;
    const blick = V(j.blick);
    for (const s of ['L', 'R']) {
      const huefte = V(j['huefte' + s]);
      const knie = V(j['knie' + s]);
      const knoechel = V(j['knoechel' + s]);
      const zehe = V(j['zehe' + s]);
      zwischen(t['oberschenkel' + s], huefte, knie, 0.078);
      kugel(t['knie' + s], knie, 0.07);
      zwischen(t['wade' + s], knie, knoechel, 0.066);
      schuh(t['schuh' + s], knoechel, zehe);
      const schulter = V(j['schulter' + s]);
      const ellbogen = V(j['ellbogen' + s]);
      const hand = V(j['hand' + s]);
      kugel(t['schulterKugel' + s], schulter, 0.075);
      zwischen(t['oberarm' + s], schulter, schulter.clone().lerp(ellbogen, 0.8), 0.068);
      kugel(t['ellbogen' + s], ellbogen, 0.05);
      zwischen(t['unterarm' + s], schulter.clone().lerp(ellbogen, 0.75), hand, 0.048);
      kugel(t['hand' + s], hand, this.handGroesse ?? 0.05);
    }
    const hueftMitte = V(j.huefteL).add(V(j.huefteR)).multiplyScalar(0.5);
    const schulterMitte = V(j.schulterL).add(V(j.schulterR)).multiplyScalar(0.5);
    const achse = new THREE.Vector3().subVectors(schulterMitte, hueftMitte);
    const laenge = achse.length();
    achse.normalize();
    // Oberkörper: unten etwas schmaler, Rücken mit Name und Nummer
    ausrichten(t.torso, hueftMitte.clone().addScaledVector(achse, laenge * 0.5 + 0.02), achse, blick, [0.21, laenge + 0.1, 0.13]);
    // Hose: von der Hüfte ein Stück nach unten
    ausrichten(t.hose, hueftMitte.clone().addScaledVector(achse, -0.1), achse, blick, [0.2, 0.3, 0.135]);
    const nacken = V(j.nacken);
    const kopf = V(j.kopf);
    zwischen(t.hals, schulterMitte, nacken, 0.055);
    kugel(t.kopf, kopf, 0.112);
    // Haare: Kappe oben auf dem Kopf, leicht nach hinten
    const kopfAchse = new THREE.Vector3().subVectors(kopf, nacken).normalize();
    t.haare.position.copy(kopf).addScaledVector(kopfAchse, 0.012).addScaledVector(blick, -0.012);
    t.haare.scale.setScalar(0.12);
    t.haare.quaternion.setFromUnitVectors(OBEN, kopfAchse);
  }

  entfernen() {
    this.szene.remove(this.gruppe);
    this.m.trikot.map?.dispose();
    Object.values(this.m).forEach((m) => m.dispose());
  }
}

// Gelenke für eine Figur, die einfach dasteht (Mauer) oder hechtet (Torwart):
// Der Körper geht vom Fuss-Punkt zum Kopf-Punkt, «blick» ist die Richtung, in die sie schaut.
export function gelenkeAusAchse(fuss, kopf, blickRoh, { armeHoch = false, haendeVorne = false } = {}) {
  const f = new THREE.Vector3(fuss.x, fuss.y, fuss.z);
  const a = new THREE.Vector3(kopf.x - fuss.x, kopf.y - fuss.y, kopf.z - fuss.z).normalize();
  let blick = new THREE.Vector3(blickRoh.x, blickRoh.y ?? 0, blickRoh.z);
  blick.addScaledVector(a, -blick.dot(a)).normalize();
  if (blick.lengthSq() < 0.01) blick = new THREE.Vector3(0, 0, 1);
  const r = new THREE.Vector3().crossVectors(blick, a).normalize(); // «rechts» der Figur (ihre rechte Hand)
  const P = (hoch, seite, vor = 0) => f.clone().addScaledVector(a, hoch).addScaledVector(r, seite).addScaledVector(blick, vor);
  const j = { blick };
  for (const [s, sg] of [
    ['L', -1],
    ['R', 1],
  ]) {
    j['huefte' + s] = P(0.95, sg * 0.11);
    j['knie' + s] = P(0.52, sg * 0.12, 0.03);
    j['knoechel' + s] = P(0.09, sg * 0.12);
    j['zehe' + s] = P(0.05, sg * 0.13, 0.2);
    j['schulter' + s] = P(1.45, sg * 0.21);
    if (armeHoch) {
      j['ellbogen' + s] = P(1.62, sg * 0.42, 0.08);
      j['hand' + s] = P(1.85, sg * 0.55, 0.12);
    } else if (haendeVorne) {
      j['ellbogen' + s] = P(1.2, sg * 0.24, 0.08);
      j['hand' + s] = P(0.92, sg * 0.05, 0.16);
    } else {
      j['ellbogen' + s] = P(1.17, sg * 0.27);
      j['hand' + s] = P(0.9, sg * 0.29, 0.05);
    }
  }
  j.nacken = P(1.56, 0);
  j.kopf = P(1.7, 0);
  return j;
}

// ---------- Helfer zum Platzieren ----------

function zwischen(mesh, a, b, radius) {
  const d = new THREE.Vector3().subVectors(b, a);
  const l = d.length() || 0.001;
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.scale.set(radius, l, radius);
  mesh.quaternion.setFromUnitVectors(OBEN, d.divideScalar(l));
}

function kugel(mesh, p, r) {
  mesh.position.copy(p);
  mesh.scale.setScalar(r);
}

function ausrichten(mesh, mitte, achse, blick, [sx, sy, sz]) {
  const z = blick.clone().addScaledVector(achse, -blick.dot(achse)).normalize();
  const x = new THREE.Vector3().crossVectors(achse, z).normalize();
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, achse, z));
  mesh.position.copy(mitte);
  mesh.scale.set(sx, sy, sz);
}

function schuh(mesh, knoechel, zehe) {
  const d = new THREE.Vector3().subVectors(zehe, knoechel);
  const l = d.length() + 0.08;
  const z = d.clone().normalize();
  const x = new THREE.Vector3().crossVectors(OBEN, z).normalize();
  if (x.lengthSq() < 0.01) x.set(1, 0, 0);
  const y = new THREE.Vector3().crossVectors(z, x);
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  mesh.position.copy(knoechel).addScaledVector(d, 0.45).add(new THREE.Vector3(0, -0.03, 0));
  mesh.scale.set(0.1, 0.085, l);
}

// Trikot-Textur: rund um den Oberkörper. Vorne (Mitte = Rand der Textur) kleine Nummer,
// hinten (Mitte der Textur) Name und grosse Nummer.
function trikotTextur({ trikot, streifen, schrift, name, nummer }) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = trikot;
  g.fillRect(0, 0, 1024, 512);
  if (streifen) {
    g.fillStyle = streifen;
    for (let i = 0; i < 14; i += 2) g.fillRect((i * 1024) / 14 + 1024 / 28, 0, 1024 / 14, 512);
  }
  // Kragen und Ärmelsaum
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.fillRect(0, 0, 1024, 18);
  g.fillStyle = schrift;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (name) {
    g.font = '800 62px system-ui, -apple-system, sans-serif';
    const breite = g.measureText(name).width;
    const passt = Math.min(1, 300 / breite);
    g.save();
    g.translate(512, 105);
    g.scale(passt, 1);
    g.fillText(name, 0, 0);
    g.restore();
  }
  if (nummer !== '') {
    g.font = '900 250px system-ui, -apple-system, sans-serif';
    g.fillText(String(nummer), 512, name ? 290 : 250);
    // kleine Nummer vorne (vorne liegt auf beiden Rändern der Textur)
    g.font = '900 90px system-ui, -apple-system, sans-serif';
    g.fillText(String(nummer), 1024 - 70, 150);
    g.fillText(String(nummer), 70, 150);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
