// Der Ball: wo er ist, wie schnell er fliegt und wie er gezeichnet wird.
// Physik: Schwerkraft zieht nach unten, Wind und Effet schieben zur Seite,
// der Rasen bremst, Pfosten und Latte lassen ihn abprallen.
import Phaser from 'phaser';
import { TOR } from './welt/tor.js';

export const BALL_RADIUS = 0.11; // ein echter Fussball hat 22 cm Durchmesser
export const SCHWERKRAFT = 9.81;
const R = BALL_RADIUS;

export class Ball {
  hinlegen(ort) {
    this.pos = { x: ort.x, y: R, z: ort.z };
    this.v = { x: 0, y: 0, z: 0 };
    this.seitwaerts = { x: 0, z: 0 }; // Effet + Wind (m/s²)
    this.drehung = 0;
    this.imTor = false;
    this.gestoppt = false;
  }

  schiessen(geschwindigkeit, seitwaerts) {
    this.v = { ...geschwindigkeit };
    this.seitwaerts = { ...seitwaerts };
  }

  get tempo() {
    return Math.hypot(this.v.x, this.v.y, this.v.z);
  }

  get liegtAufDemBoden() {
    return this.pos.y <= R + 0.001 && Math.abs(this.v.y) < 0.01;
  }

  // Ist der Ball fertig (liegt still oder ist weit weg)?
  get fertig() {
    if (this.liegtAufDemBoden && this.tempo < 0.4) return true;
    if (this.gestoppt && this.tempo < 0.6) return true;
    return this.pos.z < -15 || this.pos.z > 70 || Math.abs(this.pos.x) > 60;
  }

  update(dt) {
    // In kleinen Schritten rechnen, damit der schnelle Ball keinen Pfosten «überspringt»
    const schritte = 6;
    for (let i = 0; i < schritte; i++) this.schritt(dt / schritte);
  }

  schritt(dt) {
    const vorherZ = this.pos.z;
    const inDerLuft = this.pos.y > R + 0.001;

    if (inDerLuft) {
      this.v.x += this.seitwaerts.x * dt;
      this.v.z += this.seitwaerts.z * dt;
    }
    this.v.y -= SCHWERKRAFT * dt;

    this.pos.x += this.v.x * dt;
    this.pos.y += this.v.y * dt;
    this.pos.z += this.v.z * dt;

    // Boden: abprallen, dann rollen
    if (this.pos.y < R) {
      this.pos.y = R;
      if (this.v.y < -1) this.v.y = -this.v.y * 0.45;
      else this.v.y = 0;
      this.seitwaerts = { x: 0, z: 0 }; // nach dem Aufprall keine Kurve mehr
      const bremse = Math.pow(0.6, dt); // der Rasen bremst
      this.v.x *= bremse;
      this.v.z *= bremse;
    }

    // Kommt der Ball über die Torlinie?
    if (vorherZ > 0 && this.pos.z <= 0) this.ueberTorlinie();

    // Im Tor: das Netz fängt den Ball
    if (this.imTor) {
      const b = TOR.halbeBreite - R;
      if (this.pos.z < -TOR.tiefe + R) {
        this.pos.z = -TOR.tiefe + R;
        this.v.z = -this.v.z * 0.1;
        this.v.x *= 0.3;
        this.gestoppt = true;
      }
      if (Math.abs(this.pos.x) > b) {
        this.pos.x = Math.sign(this.pos.x) * b;
        this.v.x = -this.v.x * 0.1;
        this.v.z *= 0.5;
      }
      if (this.pos.y > TOR.hoehe - R) {
        this.pos.y = TOR.hoehe - R;
        this.v.y = -Math.abs(this.v.y) * 0.1;
      }
    }

    this.drehung += this.tempo * dt * 2;
  }

  ueberTorlinie() {
    const { halbeBreite: b, hoehe: h, pfosten } = TOR;
    const treffAbstand = R + pfosten / 2;
    const x = this.pos.x;
    const y = this.pos.y;

    // Pfosten getroffen?
    for (const seite of [-b, b]) {
      if (Math.abs(x - seite) < treffAbstand && y < h + R) {
        this.pos.z = 0.02;
        this.v.z = -this.v.z * 0.6;
        this.v.x += Math.sign(x - seite || 1) * 2;
        this.seitwaerts = { x: 0, z: 0 };
        return;
      }
    }
    // Latte getroffen?
    if (Math.abs(x) < b && Math.abs(y - h) < treffAbstand) {
      this.pos.z = 0.02;
      this.v.z = -this.v.z * 0.5;
      this.v.y = (y > h ? 1 : -1) * Math.abs(this.v.y) * 0.6;
      this.seitwaerts = { x: 0, z: 0 };
      return;
    }
    // Im Tor?
    if (Math.abs(x) < b - R && y < h - R) this.imTor = true;
  }

  zeichne(g, kamera, farbeText) {
    g.clear();
    // Schatten auf dem Rasen
    const schatten = kamera.projiziere({ x: this.pos.x, y: 0, z: this.pos.z });
    if (schatten) {
      const s = R * schatten.massstab;
      g.fillStyle(0x000000, 0.25);
      g.fillEllipse(schatten.x, schatten.y, s * 2.4, s * 0.9);
    }

    const p = kamera.projiziere(this.pos);
    if (!p) return;
    const r = Math.max(1.5, R * p.massstab);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(farbeText).color);
    g.fillCircle(p.x, p.y, r);
    if (r < 4) return;
    g.lineStyle(Math.max(1, r * 0.08), 0x333333);
    g.strokeCircle(p.x, p.y, r);
    // Muster, das sich mitdreht
    g.fillStyle(0x222222);
    g.fillPoints(fuenfeck(p.x, p.y, r * 0.32, this.drehung), true);
    for (let i = 0; i < 5; i++) {
      const w = this.drehung + (i * 2 * Math.PI) / 5;
      g.fillPoints(fuenfeck(p.x + Math.cos(w) * r * 0.78, p.y + Math.sin(w) * r * 0.78, r * 0.17, w + Math.PI), true);
    }
  }

  // Wo ist der Ball auf dem Bildschirm (und wie gross)?
  aufBildschirm(kamera) {
    const p = kamera.projiziere(this.pos);
    return p ? { x: p.x, y: p.y, radius: R * p.massstab } : null;
  }
}

function fuenfeck(x, y, r, drehung) {
  const punkte = [];
  for (let i = 0; i < 5; i++) {
    const w = drehung - Math.PI / 2 + (i * 2 * Math.PI) / 5;
    punkte.push({ x: x + Math.cos(w) * r, y: y + Math.sin(w) * r });
  }
  return punkte;
}
