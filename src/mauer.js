// Die Mauer: Gegenspieler stehen 9.15 m vor dem Ball und decken die nahe Torecke ab.
// Beim Schuss springen sie hoch. Trifft der Ball einen Spieler, prallt er ab.
import { wert } from './werkstatt/werte.js';
import { BALL_RADIUS } from './ball.js';

const ABSTAND = 9.15; // so weit muss die Mauer weg sein (Fussballregel)
const SPIELER_BREITE = 0.5;
const SPIELER_DICKE = 0.3;
const GROESSE = 1.82;
const SPRUNG_DAUER = 0.6; // Sekunden in der Luft

export class Mauer {
  constructor(ballOrt, anzahl) {
    this.anzahl = Math.max(0, anzahl);
    // Die Mauer zielt auf einen Punkt etwas Richtung naher Pfosten
    const ziel = { x: Math.sign(ballOrt.x) * Math.min(2.4, Math.abs(ballOrt.x) * 0.15 + 1), z: 0 };
    if (Math.abs(ballOrt.x) < 2) ziel.x = 0;
    const dx = ziel.x - ballOrt.x;
    const dz = ziel.z - ballOrt.z;
    const l = Math.hypot(dx, dz);
    this.n = { x: dx / l, z: dz / l }; // Richtung vom Ball zur Mauer
    this.u = { x: -this.n.z, z: this.n.x }; // quer zur Mauer
    this.mitte = { x: ballOrt.x + this.n.x * ABSTAND, z: ballOrt.z + this.n.z * ABSTAND };
    this.sprung = 0;
    this.sprungZeit = null;
    // Positionen der Spieler entlang der Mauer
    this.spieler = Array.from({ length: this.anzahl }, (_, i) => (i - (this.anzahl - 1) / 2) * (SPIELER_BREITE + 0.05));
  }

  springen() {
    this.sprungZeit = 0;
  }

  update(dt) {
    if (this.sprungZeit === null) return;
    this.sprungZeit += dt;
    const t = this.sprungZeit / SPRUNG_DAUER;
    // Hoch und wieder runter (wie ein Bogen)
    this.sprung = t < 1 ? wert('mauerSprung') * 4 * t * (1 - t) : 0;
  }

  // Wird bei jedem kleinen Ball-Schritt aufgerufen. Trifft der Ball? Dann abprallen.
  pruefe(ball) {
    if (this.anzahl === 0) return;
    const R = BALL_RADIUS;
    const px = ball.pos.x - this.mitte.x;
    const pz = ball.pos.z - this.mitte.z;
    const quer = px * this.u.x + pz * this.u.z;
    const tief = px * this.n.x + pz * this.n.z; // < 0: Ball ist noch vor der Mauer
    if (Math.abs(tief) > SPIELER_DICKE / 2 + R) return;
    const unten = this.sprung;
    const oben = this.sprung + GROESSE;
    if (ball.pos.y > oben + R || ball.pos.y < unten - R) return;

    for (const s of this.spieler) {
      if (Math.abs(quer - s) > SPIELER_BREITE / 2 + R) continue;
      // Getroffen! Ball zurück vor die Mauer schieben und abprallen lassen
      const seite = tief < 0 ? -1 : 1;
      const zurueck = seite * (SPIELER_DICKE / 2 + R) - tief;
      ball.pos.x += this.n.x * zurueck;
      ball.pos.z += this.n.z * zurueck;
      const vn = ball.v.x * this.n.x + ball.v.z * this.n.z;
      const vq = ball.v.x * this.u.x + ball.v.z * this.u.z;
      const neuN = -vn * 0.35;
      const neuQ = vq * 0.6 + (quer - s) * 3;
      ball.v.x = this.n.x * neuN + this.u.x * neuQ;
      ball.v.z = this.n.z * neuN + this.u.z * neuQ;
      ball.v.y *= 0.5;
      ball.seitwaerts = { x: 0, z: 0 };
      ball.mauerTreffer = true;
      return;
    }
  }

  // Trifft ein Sehstrahl (von c in Richtung d) die Mauer? Dann: Punkt vorne an der Mauer.
  strahlTreffer(c, d) {
    if (this.anzahl === 0) return null;
    const nenner = d.x * this.n.x + d.z * this.n.z;
    if (Math.abs(nenner) < 1e-6) return null;
    const t = ((this.mitte.x - c.x) * this.n.x + (this.mitte.z - c.z) * this.n.z) / nenner;
    if (t <= 0) return null;
    const p = { x: c.x + d.x * t, y: c.y + d.y * t, z: c.z + d.z * t };
    const quer = (p.x - this.mitte.x) * this.u.x + (p.z - this.mitte.z) * this.u.z;
    const getroffen = this.spieler.some((s) => Math.abs(quer - s) < SPIELER_BREITE / 2 + 0.05);
    if (!getroffen || p.y < 0 || p.y > GROESSE + 0.1) return null;
    // ein Stück vor die Mauer (dort trifft der Ball auf)
    return { x: p.x - this.n.x * 0.3, y: Math.max(BALL_RADIUS, p.y), z: p.z - this.n.z * 0.3 };
  }

  // Für die 3D-Welt: wo steht Spieler s (Füsse und Kopf)?
  figur(s) {
    const x = this.mitte.x + this.u.x * s;
    const z = this.mitte.z + this.u.z * s;
    return { fuss: { x, y: this.sprung, z }, kopf: { x, y: this.sprung + GROESSE, z } };
  }

  // Die Mauer schaut zum Ball
  blick() {
    return { x: -this.n.x, y: 0, z: -this.n.z };
  }

  tiefe(kamera, s = 0) {
    return kamera.inKamera({ x: this.mitte.x + this.u.x * s, y: 1, z: this.mitte.z + this.u.z * s }).z;
  }
}
