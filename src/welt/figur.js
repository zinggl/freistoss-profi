// Zeichnet einen Fussballer: Beine, Hose, Trikot, Arme, Kopf.
// Die Figur geht vom Fuss-Punkt zum Kopf-Punkt (in der Welt, in Metern).
// So kann der Torwart auch schräg in der Luft liegen, wenn er hechtet.
import Phaser from 'phaser';

const HAUT = 0xe0ac69;

export function zeichneFigur(g, kamera, { fuss, kopf, trikot, hose = 0xffffff, armeHoch = false, handschuhe = null }) {
  const f = kamera.projiziere(fuss);
  const k = kamera.projiziere(kopf);
  if (!f || !k) return;
  const m = (f.massstab + k.massstab) / 2; // Pixel pro Meter

  // Richtung Fuss → Kopf auf dem Bildschirm, und quer dazu
  const ax = k.x - f.x;
  const ay = k.y - f.y;
  const laenge = Math.hypot(ax, ay) || 1;
  const ux = ax / laenge;
  const uy = ay / laenge;
  const qx = -uy;
  const qy = ux;
  const P = (anteil, quer = 0) => ({ x: f.x + ax * anteil + qx * quer * m, y: f.y + ay * anteil + qy * quer * m });
  const dick = (meter) => Math.max(1, meter * m);
  const trikotFarbe = typeof trikot === 'string' ? Phaser.Display.Color.HexStringToColor(trikot).color : trikot;

  // Schatten auf dem Rasen (nur wenn nah am Boden)
  if (fuss.y < 0.6) {
    const s = kamera.projiziere({ x: fuss.x, y: 0, z: fuss.z });
    if (s) {
      g.fillStyle(0x000000, 0.25);
      g.fillEllipse(s.x, s.y, 0.7 * s.massstab, 0.18 * s.massstab);
    }
  }

  // Beine mit Stutzen
  for (const seite of [-0.09, 0.09]) {
    const a = P(0, seite);
    const b = P(0.47, seite);
    g.lineStyle(dick(0.14), 0x222222);
    g.lineBetween(a.x, a.y, P(0.25, seite).x, P(0.25, seite).y);
    g.lineStyle(dick(0.13), HAUT);
    g.lineBetween(P(0.25, seite).x, P(0.25, seite).y, b.x, b.y);
  }
  // Hose
  g.lineStyle(dick(0.36), hose);
  g.lineBetween(P(0.43).x, P(0.43).y, P(0.55).x, P(0.55).y);
  // Trikot
  g.lineStyle(dick(0.4), trikotFarbe);
  g.lineBetween(P(0.55).x, P(0.55).y, P(0.82).x, P(0.82).y);

  // Arme
  for (const seite of [-1, 1]) {
    const schulter = P(0.8, seite * 0.22);
    const hand = armeHoch ? P(1.12, seite * 0.32) : P(0.5, seite * 0.08); // Mauer: Hände vorne unten
    g.lineStyle(dick(0.11), trikotFarbe);
    g.lineBetween(schulter.x, schulter.y, (schulter.x + hand.x) / 2, (schulter.y + hand.y) / 2);
    g.lineStyle(dick(0.09), HAUT);
    g.lineBetween((schulter.x + hand.x) / 2, (schulter.y + hand.y) / 2, hand.x, hand.y);
    if (handschuhe) {
      g.fillStyle(handschuhe);
      g.fillCircle(hand.x, hand.y, dick(0.09));
    }
  }

  // Kopf mit Haaren
  const kopfMitte = P(0.92);
  g.fillStyle(HAUT);
  g.fillCircle(kopfMitte.x, kopfMitte.y, dick(0.11));
  g.fillStyle(0x3b2a1a);
  g.fillCircle(kopfMitte.x + ux * dick(0.04), kopfMitte.y + uy * dick(0.04), dick(0.09));
}
