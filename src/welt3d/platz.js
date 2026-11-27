// Der Rasen: ein grosses Bild (Textur), auf das wir gemähte Streifen, Grasstruktur
// und die weissen Linien malen – genau nach den echten Fussball-Massen.
import * as THREE from 'three';

const X_MIN = -42;
const X_MAX = 42;
const Z_MIN = -10;
const Z_MAX = 115; // ganzes Spielfeld bis hinter das andere Tor (Feld ist 105 m lang)
const PIXEL_PRO_METER = 20;

export function baueRasen(szene, farbe) {
  const breiteM = X_MAX - X_MIN;
  const tiefeM = Z_MAX - Z_MIN;
  const leinwand = document.createElement('canvas');
  leinwand.width = Math.round(breiteM * PIXEL_PRO_METER);
  leinwand.height = Math.round(tiefeM * PIXEL_PRO_METER);
  const textur = new THREE.CanvasTexture(leinwand);
  textur.colorSpace = THREE.SRGBColorSpace;
  textur.anisotropy = 8;

  const material = new THREE.MeshStandardMaterial({ map: textur, roughness: 0.92, metalness: 0 });
  const platz = new THREE.Mesh(new THREE.PlaneGeometry(breiteM, tiefeM), material);
  platz.rotation.x = -Math.PI / 2;
  platz.position.set((X_MIN + X_MAX) / 2, 0, (Z_MIN + Z_MAX) / 2);
  platz.receiveShadow = true;
  szene.add(platz);

  // Rasen ausserhalb (bis unter die Tribünen) und der Rest vom Feld hinter der Kamera
  const aussenMat = new THREE.MeshStandardMaterial({ color: 0x2f6b2a, roughness: 1 });
  const aussen = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), aussenMat);
  aussen.rotation.x = -Math.PI / 2;
  aussen.position.set(0, -0.02, 50);
  aussen.receiveShadow = true;
  szene.add(aussen);

  const malen = (farbeText) => {
    maleRasen(leinwand, farbeText);
    textur.needsUpdate = true;
    aussenMat.color.set(farbeText).multiplyScalar(0.55);
  };
  malen(farbe);
  return { farbe: malen };
}

function maleRasen(leinwand, farbeText) {
  const g = leinwand.getContext('2d');
  const S = PIXEL_PRO_METER;
  const px = (x) => (x - X_MIN) * S;
  const pz = (z) => (z - Z_MIN) * S;
  // Etwas satter und dunkler als die Werkstatt-Farbe, weil das Sonnenlicht aufhellt
  const grund = new THREE.Color(farbeText);
  const hsl = {};
  grund.getHSL(hsl);
  grund.setHSL(hsl.h, Math.min(1, hsl.s * 1.15), hsl.l * 0.72);
  const hex = (c) => '#' + c.getHexString();

  // Grundfarbe
  g.fillStyle = hex(grund.clone().multiplyScalar(0.8));
  g.fillRect(0, 0, leinwand.width, leinwand.height);

  // Spielfeld mit gemähten Streifen (alle 5.5 m) – hell und dunkel
  for (let z = 0, i = 0; z < Z_MAX; z += 5.5, i++) {
    g.fillStyle = hex(i % 2 === 0 ? grund.clone().multiplyScalar(0.92) : grund.clone().multiplyScalar(1.06));
    g.fillRect(px(-36), pz(z), 72 * S, 5.5 * S + 1);
  }
  // Ein wenig Schachbrett-Muster (auch längs gemäht)
  g.globalAlpha = 0.035;
  g.fillStyle = '#ffffff';
  for (let x = -34; x < 34; x += 11.3) g.fillRect(px(x), pz(-1), 5.65 * S, (Z_MAX + 1) * S);
  g.globalAlpha = 1;

  // Grasstruktur: viele feine Pünktchen (wie einzelne Halme)
  const bild = g.getImageData(0, 0, leinwand.width, leinwand.height);
  const d = bild.data;
  let saat = 12345;
  for (let i = 0; i < d.length; i += 4) {
    saat = (saat * 1103515245 + 12345) & 0x7fffffff;
    const r = ((saat >> 8) & 255) / 255;
    const f = 0.9 + r * 0.2;
    d[i] = Math.min(255, d[i] * f);
    d[i + 1] = Math.min(255, d[i + 1] * f);
    d[i + 2] = Math.min(255, d[i + 2] * f);
  }
  g.putImageData(bild, 0, 0);

  // Abgenutzter Rasen im Torraum
  const fleck = g.createRadialGradient(px(0), pz(1.5), 0, px(0), pz(1.5), 3.5 * S);
  fleck.addColorStop(0, 'rgba(120, 100, 60, 0.35)');
  fleck.addColorStop(1, 'rgba(120, 100, 60, 0)');
  g.fillStyle = fleck;
  g.fillRect(px(-5), pz(-2), 10 * S, 8 * S);
  const fleck2 = g.createRadialGradient(px(0), pz(103.5), 0, px(0), pz(103.5), 3.5 * S);
  fleck2.addColorStop(0, 'rgba(120, 100, 60, 0.3)');
  fleck2.addColorStop(1, 'rgba(120, 100, 60, 0)');
  g.fillStyle = fleck2;
  g.fillRect(px(-5), pz(99), 10 * S, 8 * S);

  // ---------- Weisse Linien (12 cm breit) ----------
  g.strokeStyle = 'rgba(250, 250, 250, 0.93)';
  g.lineWidth = 0.12 * S;
  const linie = (x1, z1, x2, z2) => {
    g.beginPath();
    g.moveTo(px(x1), pz(z1));
    g.lineTo(px(x2), pz(z2));
    g.stroke();
  };
  const bogen = (x, z, r, von, bis) => {
    g.beginPath();
    g.arc(px(x), pz(z), r * S, von, bis);
    g.stroke();
  };
  const LAENGE = 105;
  linie(-34, 0, -34, LAENGE); // Seitenlinien
  linie(34, 0, 34, LAENGE);
  linie(-34, LAENGE / 2, 34, LAENGE / 2); // Mittellinie
  bogen(0, LAENGE / 2, 9.15, 0, Math.PI * 2); // Mittelkreis
  // Beide Spielfeld-Hälften: r = +1 (unser Tor bei z = 0), r = -1 (anderes Tor bei z = 105)
  for (const [z0, r] of [
    [0, 1],
    [LAENGE, -1],
  ]) {
    const Z = (d) => z0 + r * d;
    linie(-34, z0, 34, z0); // Torlinie
    linie(-20.16, Z(0), -20.16, Z(16.5)); // Strafraum
    linie(-20.16, Z(16.5), 20.16, Z(16.5));
    linie(20.16, Z(16.5), 20.16, Z(0));
    linie(-9.16, Z(0), -9.16, Z(5.5)); // Torraum
    linie(-9.16, Z(5.5), 9.16, Z(5.5));
    linie(9.16, Z(5.5), 9.16, Z(0));
    const w = Math.acos(5.5 / 9.15); // Halbkreis vor dem Strafraum
    const mitte = r > 0 ? Math.PI / 2 : -Math.PI / 2;
    bogen(0, Z(11), 9.15, mitte - w, mitte + w);
    // Eckviertelkreise
    if (r > 0) {
      bogen(-34, z0, 1, 0, Math.PI / 2);
      bogen(34, z0, 1, Math.PI / 2, Math.PI);
    } else {
      bogen(-34, z0, 1, -Math.PI / 2, 0);
      bogen(34, z0, 1, Math.PI, Math.PI * 1.5);
    }
  }
  g.fillStyle = 'rgba(250, 250, 250, 0.93)';
  for (const [x, z] of [
    [0, 11],
    [0, 52.5],
    [0, 94],
  ]) {
    g.beginPath();
    g.arc(px(x), pz(z), 0.15 * S, 0, Math.PI * 2);
    g.fill();
  }
}
