// Merkt sich, wie man über den Bildschirm wischt, und malt den Strich.
// Am Schluss sagt es: Wie lang war der Wisch, wie schnell, in welche Richtung, wie krumm?
import Phaser from 'phaser';

const BEWEGUNG_AB = 10; // ab so vielen Pixeln zählt es als Wischen

export class Wischen {
  constructor() {
    this.punkte = [];
  }

  start(x, y, zeit) {
    this.punkte = [{ x, y, zeit }];
    this.startZeit = null; // Zeit läuft erst, wenn der Finger sich bewegt
  }

  bewegen(x, y, zeit) {
    const letzter = this.punkte[this.punkte.length - 1];
    if (Math.hypot(x - letzter.x, y - letzter.y) < 3) return;
    if (this.startZeit === null && Math.hypot(x - this.punkte[0].x, y - this.punkte[0].y) > BEWEGUNG_AB) {
      this.startZeit = letzter.zeit;
    }
    this.punkte.push({ x, y, zeit });
  }

  // Ergebnis: { ok, grund, start, ende, laenge, dauer, biegung }
  auswerten(bildschirmHoehe, maxWischzeit) {
    const start = this.punkte[0];
    const ende = this.punkte[this.punkte.length - 1];
    const dx = ende.x - start.x;
    const dy = ende.y - start.y;
    const laenge = Math.hypot(dx, dy);

    if (this.punkte.length < 3 || laenge < bildschirmHoehe * 0.06) return { ok: false, grund: 'Wisch länger!' };
    if (dy > -laenge * 0.2) return { ok: false, grund: 'Wisch nach oben, Richtung Tor!' };

    const dauer = (ende.zeit - (this.startZeit ?? start.zeit)) / 1000;
    if (dauer > maxWischzeit) return { ok: false, grund: 'Zu langsam! Schneller wischen 💨' };

    // Wie krumm ist der Strich? + = Bogen nach rechts, − = Bogen nach links
    let biegung = 0;
    for (const p of this.punkte) {
      const abstand = (dx * (p.y - start.y) - dy * (p.x - start.x)) / laenge;
      if (Math.abs(abstand) > Math.abs(biegung)) biegung = abstand;
    }
    biegung = biegung / laenge; // im Verhältnis zur Länge: 0.2 = schön krumm

    return { ok: true, start, ende, laenge, dauer: Math.max(dauer, 0.05), biegung };
  }

  // duenn = während der Ball fliegt: schmaler Strich, damit man den Ball darauf sieht
  zeichne(g, farbeText, alpha = 0.9, duenn = false) {
    g.clear();
    if (this.punkte.length < 2) return;
    const farbe = Phaser.Display.Color.HexStringToColor(farbeText).color;
    // weicher heller Rand, dann der farbige Strich
    g.lineStyle(duenn ? 7 : 18, 0xffffff, alpha * 0.35);
    g.strokePoints(this.punkte, false);
    g.lineStyle(duenn ? 3 : 10, farbe, alpha);
    g.strokePoints(this.punkte, false);
    if (duenn) return;
    const letzter = this.punkte[this.punkte.length - 1];
    g.fillStyle(farbe, alpha);
    g.fillCircle(letzter.x, letzter.y, 9);
  }

  leeren(g) {
    this.punkte = [];
    g?.clear();
  }
}
