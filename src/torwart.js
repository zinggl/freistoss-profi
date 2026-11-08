// Der Torwart: steht auf der Torlinie, tänzelt hin und her.
// Nach dem Schuss rechnet er aus, wo der Ball hinfliegt, wartet seine Reaktionszeit ab
// und hechtet dann dorthin – aber nur so weit, wie er springen kann.
import Phaser from 'phaser';
import { wert } from './werkstatt/werte.js';
import { BALL_RADIUS, SCHWERKRAFT } from './ball.js';
import { TOR } from './welt/tor.js';
import { zeichneFigur } from './welt/figur.js';

const LINIE_Z = 0.45; // so weit vor der Torlinie steht er
const KOERPER = 0.28; // «Dicke» vom Körper (Radius)
const GROESSE = 1.9;
const ARME = 0.45; // Arme ausgestreckt über dem Kopf

export class Torwart {
  constructor(ballOrt, regeln) {
    this.regeln = regeln;
    // Er stellt sich etwas zur Seite vom Ball
    this.basisX = Phaser.Math.Clamp(ballOrt.x * 0.06, -1, 1);
    this.x = this.basisX;
    this.zeit = 0;
    this.schussZeit = null;
    this.hecht = 0; // 0 = steht, 1 = voll gehechtet
    this.ziel = null;
  }

  // Der Schuss ist unterwegs: Wohin fliegt der Ball? (Er rechnet kurz voraus.)
  schussErkannt(ball) {
    this.schussZeit = 0;
    const p = { ...ball.pos };
    const v = { ...ball.v };
    const s = ball.seitwaerts;
    for (let i = 0; i < 600 && p.z > LINIE_Z; i++) {
      const dt = 0.005;
      v.x += s.x * dt;
      v.z += s.z * dt;
      v.y -= SCHWERKRAFT * dt;
      p.x += v.x * dt;
      p.y = Math.max(BALL_RADIUS, p.y + v.y * dt);
      p.z += v.z * dt;
    }
    // Nur hechten, wenn der Ball überhaupt aufs Tor kommt
    const aufsTor = Math.abs(p.x) < TOR.halbeBreite + 0.5 && p.y < TOR.hoehe + 0.5;
    const weit = Phaser.Math.Clamp(p.x - this.x, -this.regeln.reichweite, this.regeln.reichweite);
    this.ziel = aufsTor ? { x: this.x + weit, y: Phaser.Math.Clamp(p.y, 0.25, 2.1) } : null;
    this.startX = this.x;
  }

  update(dt) {
    this.zeit += dt;
    if (this.schussZeit === null) {
      // Vor dem Schuss: leicht tänzeln
      this.x = this.basisX + Math.sin(this.zeit * 2.2) * 0.25;
      return;
    }
    this.schussZeit += dt;
    if (!this.ziel || this.schussZeit < this.regeln.reaktion) return;
    const dauer = 0.5 / this.regeln.tempo; // so lange dauert der Hechtsprung
    this.hecht = Math.min(1, (this.schussZeit - this.regeln.reaktion) / dauer);
  }

  // Wo ist der Körper gerade? Eine Linie von den Füssen bis zu den Händen.
  koerper() {
    if (!this.ziel || this.hecht === 0) {
      return { fuss: { x: this.x, y: 0 }, kopf: { x: this.x, y: GROESSE } };
    }
    const t = 1 - Math.pow(1 - this.hecht, 2); // schnell los, dann langsamer
    const dx = this.ziel.x - this.startX;
    const kleinerSprung = Math.abs(dx) < 0.6 && this.ziel.y > 0.6; // Ball kommt auf ihn zu: nur Hände hoch
    if (kleinerSprung) {
      const x = this.startX + dx * t;
      const hoch = Math.max(0, this.ziel.y - 1.6) * t;
      return { fuss: { x, y: hoch }, kopf: { x, y: GROESSE + hoch } };
    }
    // Hechtsprung: Körper kippt zur Seite, Hände Richtung Ball
    const mitteX = this.startX + (dx - Math.sign(dx) * 0.9) * t;
    const mitteY = 1.0 + (this.ziel.y - 1.0) * t * 0.85;
    const winkel = (Math.PI / 2) * (1 - t) + Math.atan2(this.ziel.y - mitteY, dx) * t;
    const rx = Math.cos(winkel);
    const ry = Math.sin(winkel);
    const halbe = GROESSE / 2;
    return {
      fuss: { x: mitteX - rx * halbe, y: Math.max(0, mitteY - ry * halbe) },
      kopf: { x: mitteX + rx * halbe, y: mitteY + ry * halbe },
    };
  }

  // Bei jedem kleinen Ball-Schritt: berührt der Ball den Torwart?
  pruefe(ball) {
    if (ball.gehalten || ball.imTor) return;
    const R = BALL_RADIUS;
    if (Math.abs(ball.pos.z - LINIE_Z) > KOERPER + R) return;
    const { fuss, kopf } = this.koerper();
    // Hände reichen etwas weiter als der Kopf
    const lx = kopf.x - fuss.x;
    const ly = kopf.y - fuss.y;
    const l = Math.hypot(lx, ly);
    const hand = { x: kopf.x + (lx / l) * ARME, y: kopf.y + (ly / l) * ARME };
    if (abstandZurLinie(ball.pos, fuss, hand) > KOERPER + R) return;

    // Gehalten! Ball prallt ins Feld zurück
    ball.gehalten = true;
    ball.pos.z = LINIE_Z + KOERPER + R;
    ball.v.z = Math.abs(ball.v.z) * 0.25 + 1;
    ball.v.x = ball.v.x * 0.2 + (ball.pos.x - this.x) * 1.5;
    ball.v.y = Math.abs(ball.v.y) * 0.3 + 1.5;
    ball.seitwaerts = { x: 0, z: 0 };
  }

  zeichne(g, kamera) {
    g.clear();
    const { fuss, kopf } = this.koerper();
    zeichneFigur(g, kamera, {
      fuss: { x: fuss.x, y: fuss.y, z: LINIE_Z },
      kopf: { x: kopf.x, y: kopf.y, z: LINIE_Z },
      trikot: wert('torwartFarbe'),
      hose: 0x222222,
      armeHoch: true,
      handschuhe: 0xf8f9fa,
    });
  }

  tiefe(kamera) {
    return kamera.inKamera({ x: this.x, y: 1, z: LINIE_Z }).z;
  }
}

function abstandZurLinie(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Phaser.Math.Clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}
