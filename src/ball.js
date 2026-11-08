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
    this.torPunkt = null;
    this.gestoppt = false;
    this.gehalten = false; // vom Torwart gehalten
    this.mauerTreffer = false;
    this.hindernisse = []; // Mauer, Torwart …
    this.bahn = null;
  }

  // Der Ball fliegt genau einer Bahn nach (dem blauen Strich), bis er die Torlinie erreicht
  // oder an Mauer oder Torwart prallt. Danach übernimmt wieder die normale Physik.
  fuehren(bahn) {
    this.bahn = bahn;
    this.bahnZeit = 0;
    this.seitwaerts = { x: 0, z: 0 };
  }

  // Wo kommt der Ball bei z = ebeneZ an? (Für den Torwart)
  vorhersage(ebeneZ) {
    if (this.bahn) {
      let vorher = this.bahn.punkt(0);
      for (let i = 1; i <= 400; i++) {
        const p = this.bahn.punkt((i / 400) * this.bahn.dauer);
        if (p.z <= ebeneZ) return p;
        vorher = p;
      }
      return vorher;
    }
    const p = { ...this.pos };
    const v = { ...this.v };
    for (let i = 0; i < 1200 && p.z > ebeneZ; i++) {
      const dt = 0.005;
      v.x += this.seitwaerts.x * dt;
      v.z += this.seitwaerts.z * dt;
      v.y -= SCHWERKRAFT * dt;
      p.x += v.x * dt;
      p.y = Math.max(R, p.y + v.y * dt);
      p.z += v.z * dt;
    }
    return p;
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
    if (this.gestoppt && this.tempo < 0.6 && this.pos.y <= R + 0.05) return true;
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

    if (this.bahn) {
      // Geführter Flug entlang dem Strich
      this.bahnZeit += dt;
      if (this.bahnZeit < this.bahn.dauer) {
        const neu = this.bahn.punkt(this.bahnZeit);
        this.v = { x: (neu.x - this.pos.x) / dt, y: (neu.y - this.pos.y) / dt, z: (neu.z - this.pos.z) / dt };
        this.pos = neu;
      } else {
        this.bahn = null; // ab hier fliegt er frei weiter (mit dem letzten Tempo)
      }
    }

    // Freier Flug (wenn keine Bahn mehr): Schwerkraft, Wind/Effet, Boden
    if (!this.bahn) this.freierSchritt(dt, inDerLuft);

    // Mauer oder Torwart im Weg? (gleich unten)
    this.nachDemSchritt(dt, vorherZ);
  }

  freierSchritt(dt, inDerLuft) {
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

  }

  nachDemSchritt(dt, vorherZ) {
    // Mauer oder Torwart im Weg? Dann ist die Bahn vorbei, der Ball prallt ab.
    for (const h of this.hindernisse) h.pruefe(this);
    if (this.bahn && (this.mauerTreffer || this.gehalten)) this.bahn = null;

    // Kommt der Ball über die Torlinie?
    if (vorherZ > 0 && this.pos.z <= 0) this.ueberTorlinie();

    // Im Tor: das Netz fängt den Ball und hält ihn fest
    if (this.imTor) {
      const b = TOR.halbeBreite - R;
      if (this.pos.z < -TOR.tiefe + R) {
        this.pos.z = -TOR.tiefe + R;
        this.v.z = 0;
        this.v.x *= 0.2;
        this.seitwaerts = { x: 0, z: 0 };
        this.gestoppt = true;
      }
      if (this.pos.z > -R) {
        // nicht wieder aus dem Tor herausrollen
        this.pos.z = -R;
        this.v.z = -Math.abs(this.v.z) * 0.2;
      }
      if (Math.abs(this.pos.x) > b) {
        this.pos.x = Math.sign(this.pos.x) * b;
        this.v.x = 0;
        this.v.z *= 0.5;
        this.seitwaerts = { x: 0, z: 0 };
      }
      // Das Netzdach wird nach hinten tiefer
      const dach = TOR.hoehe + (TOR.hoehe * 0.75 - TOR.hoehe) * Math.min(1, -this.pos.z / TOR.tiefe) - R;
      if (this.pos.y > dach) {
        this.pos.y = dach;
        this.v.y = -Math.abs(this.v.y) * 0.1;
      }
      if (this.pos.y <= R + 0.001) {
        const netzBremse = Math.pow(0.05, dt); // im Netz bleibt der Ball schnell liegen
        this.v.x *= netzBremse;
        this.v.z *= netzBremse;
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
    // Im Tor? Merken, wo genau er reinging (für die Punkte)
    if (Math.abs(x) < b - R && y < h - R) {
      this.imTor = true;
      this.torPunkt = { x, y };
    }
  }

  zeichne(g, kamera, farbeText) {
    g.clear();
    // Schatten auf dem Rasen
    const schatten = kamera.projiziere({ x: this.pos.x, y: 0, z: this.pos.z });
    if (schatten) {
      // Weicher Schatten: je höher der Ball, desto blasser
      const s = R * schatten.massstab;
      const blass = Math.max(0.05, 0.3 - this.pos.y * 0.04);
      g.fillStyle(0x000000, blass * 0.5);
      g.fillEllipse(schatten.x, schatten.y, s * 3, s * 1.2);
      g.fillStyle(0x000000, blass);
      g.fillEllipse(schatten.x, schatten.y, s * 2, s * 0.7);
    }

    const p = kamera.projiziere(this.pos);
    if (!p) return;
    const r = Math.max(1.5, R * p.massstab);
    const farbe = Phaser.Display.Color.HexStringToColor(farbeText);
    g.fillStyle(farbe.clone().darken(30).color);
    g.fillCircle(p.x, p.y, r);
    // Licht kommt von oben links: hellere Kugel leicht verschoben
    g.fillStyle(farbe.color);
    g.fillCircle(p.x - r * 0.12, p.y - r * 0.12, r * 0.86);
    if (r < 4) return;
    // Muster, das sich mitdreht
    g.fillStyle(0x222222, 0.9);
    g.fillPoints(fuenfeck(p.x, p.y, r * 0.3, this.drehung), true);
    for (let i = 0; i < 5; i++) {
      const w = this.drehung + (i * 2 * Math.PI) / 5;
      g.fillPoints(fuenfeck(p.x + Math.cos(w) * r * 0.76, p.y + Math.sin(w) * r * 0.76, r * 0.16, w + Math.PI), true);
    }
    // Glanzpunkt
    g.fillStyle(0xffffff, 0.55);
    g.fillCircle(p.x - r * 0.38, p.y - r * 0.42, r * 0.2);
    g.lineStyle(Math.max(1, r * 0.06), 0x000000, 0.35);
    g.strokeCircle(p.x, p.y, r);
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
