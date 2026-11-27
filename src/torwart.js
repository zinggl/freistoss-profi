// Der Torwart: steht auf der Torlinie, tänzelt hin und her.
// Nach dem Schuss rechnet er aus, wo der Ball hinfliegt, wartet seine Reaktionszeit ab
// und hechtet dann dorthin – aber nur so weit, wie er springen kann.
import Phaser from 'phaser';
import { wert } from './werkstatt/werte.js';
import { BALL_RADIUS } from './ball.js';
import { TOR } from './welt/tor.js';

const LINIE_Z = 0.45; // so weit vor der Torlinie steht er
const KOERPER = 0.28; // «Dicke» vom Körper (Radius)
const GROESSE = 1.9;
const ARME = 0.45; // Arme ausgestreckt über dem Kopf

export class Torwart {
  // manuell = true: DU steuerst den Torwart (Schieber + Springen-Knopf)
  constructor(ballOrt, regeln, { manuell = false } = {}) {
    this.regeln = regeln;
    this.manuell = manuell;
    this.zielX = 0;
    // Er stellt sich etwas zur Seite vom Ball
    this.basisX = Phaser.Math.Clamp(ballOrt.x * 0.06, -1, 1);
    this.x = this.basisX;
    this.zeit = 0;
    this.schussZeit = null;
    this.hecht = 0; // 0 = steht, 1 = voll gehechtet
    this.ziel = null;
    this.pose = null;
  }

  // Der Schuss ist unterwegs: Wohin fliegt der Ball? (Er rechnet kurz voraus.)
  schussErkannt(ball) {
    this.schussZeit = 0;
    const p = ball.vorhersage(LINIE_Z);
    // Nur hechten, wenn der Ball überhaupt aufs Tor kommt
    const aufsTor = Math.abs(p.x) < TOR.halbeBreite + 0.5 && p.y < TOR.hoehe + 0.5;
    const weit = Phaser.Math.Clamp(p.x - this.x, -this.regeln.reichweite, this.regeln.reichweite);
    this.ziel = aufsTor ? { x: this.x + weit, y: Phaser.Math.Clamp(p.y, 0.25, 2.1) } : null;
    this.startX = this.x;
  }

  update(dt) {
    this.zeit += dt;
    if (this.schussZeit === null) {
      if (this.manuell) {
        // Du steuerst: der Torwart läuft zu der Stelle, die der Schieber zeigt
        const tempo = 4.5 * this.regeln.tempo;
        const weg = this.zielX - this.x;
        this.x += Math.sign(weg) * Math.min(Math.abs(weg), tempo * dt);
      } else {
        // Vor dem Schuss: leicht tänzeln
        this.x = this.basisX + Math.sin(this.zeit * 2.2) * 0.25;
      }
      this.pose = null;
      return;
    }
    this.schussZeit += dt;
    if (!this.ziel || this.schussZeit < this.regeln.reaktion) return;
    const b = this.schussZeit - this.regeln.reaktion; // so lange bewegt er sich schon
    const D = 0.5 / this.regeln.tempo; // so lange dauert der Hechtsprung
    this.hecht = Math.min(1, b / D);
    this.pose = this.bewegung(b, D, dt);
    this.x = this.pose.fussX ?? this.pose.mx;
  }

  // Du drückst einen Knopf: richtung -1 / +1 = zur Seite, 0 = gerade (Schieber in der Mitte)
  //   art 'hoch' = HOCHSPRINGEN: fliegende Parade hoch (Mitte: senkrecht hochspringen)
  //   art 'tief' = HECHTEN: flach an den Boden (Mitte: nach unten abtauchen)
  springen(richtung, art = 'hoch') {
    if (this.schussZeit !== null) return; // springt schon
    this.startX = this.x;
    this.zurueckX = null;
    const hoehe = art === 'hoch' ? 1.95 : 0.35;
    if (richtung === 0) this.ziel = art === 'hoch' ? { x: this.x, y: 2.2 } : { x: this.x, y: 0.3, abtauchen: true };
    else this.ziel = { x: this.x + richtung * this.regeln.reichweite, y: hoehe };
    this.schussZeit = this.regeln.reaktion; // sofort los
  }

  // Der ganze Ablauf nach dem Schuss: Hechten → Fallen → Liegen → Aufstehen → zurück zur Mitte
  // Eine Pose ist: Körpermitte (mx, my) und Winkel w (π/2 = aufrecht, 0 = liegt nach rechts).
  bewegung(b, D, dt) {
    const halbe = GROESSE / 2;
    const dx = this.ziel.x - this.startX;
    const richtung = Math.sign(dx) || 1;
    const aufrecht = Math.PI / 2;

    // Abtauchen (HECHTEN in der Mitte): in die Knie und nach unten, dann wieder hoch
    if (this.ziel.abtauchen) {
      const gesamt = D + 0.5;
      const s = Math.min(1, b / gesamt);
      if (this.manuell && s >= 1) {
        this.schussZeit = null;
        return { mx: this.startX, my: halbe, w: aufrecht, fussX: this.startX };
      }
      const tief = Math.sin(s * Math.PI) * 0.45; // runter und wieder hoch
      return { mx: this.startX, my: halbe - tief, w: aufrecht };
    }

    // Ball kommt direkt auf ihn zu: hochspringen und wieder auf den Füssen landen
    if (Math.abs(dx) < 0.6 && this.ziel.y > 0.6) {
      const gesamt = D + 0.35;
      const s = Math.min(1, b / gesamt);
      if (this.manuell && s >= 1) {
        this.schussZeit = null;
        return { mx: this.startX + dx, my: halbe, w: aufrecht, fussX: this.startX + dx };
      }
      const hoch = 4 * s * (1 - s) * Math.max(0.15, this.ziel.y - 1.5); // Bogen hoch und wieder runter
      return { mx: this.startX + dx * Math.min(1, b / D), my: halbe + hoch, w: aufrecht };
    }

    // 1. Hechtsprung: Körper kippt zur Seite, Hände Richtung Ball
    const hechtPose = (t) => {
      const e = 1 - Math.pow(1 - t, 2);
      const mx = this.startX + (dx - richtung * 0.9) * e;
      const my = 1.0 + (this.ziel.y - 1.0) * e * 0.85;
      const w = aufrecht * (1 - e) + Math.atan2(this.ziel.y - my, dx) * e;
      return { mx, my, w };
    };
    if (b < D) return hechtPose(b / D);
    const ende = hechtPose(1);

    // 2. Fallen: die Schwerkraft zieht ihn runter, er landet seitlich auf dem Rasen
    const FALL = 0.32 + Math.max(0, ende.my - 1) * 0.15;
    const liegeW = richtung > 0 ? 0.07 : Math.PI - 0.07;
    const liegeY = 0.22;
    const liegeX = ende.mx + richtung * 0.3;
    if (b < D + FALL) {
      const f = (b - D) / FALL;
      return { mx: ende.mx + richtung * 0.3 * f, my: ende.my + (liegeY - ende.my) * f * f, w: ende.w + (liegeW - ende.w) * f };
    }

    // 3. Kurz liegen bleiben
    const LIEGEN = 0.7;
    const fussX = liegeX - Math.cos(liegeW) * halbe;
    if (b < D + FALL + LIEGEN) return { mx: liegeX, my: liegeY, w: liegeW };

    // 4. Aufstehen: um die Füsse herum wieder aufrichten
    const AUF = 0.8;
    const a = Math.min(1, (b - D - FALL - LIEGEN) / AUF);
    const weich = a * a * (3 - 2 * a);
    if (a < 1) {
      const w = liegeW + (aufrecht - liegeW) * weich;
      return { mx: fussX + Math.cos(w) * halbe, my: Math.max(liegeY, Math.sin(w) * halbe), w, fussX };
    }

    // 5. Wieder stehen. Gesteuert: wieder bereit für den nächsten Sprung.
    if (this.manuell) {
      this.schussZeit = null;
      this.x = fussX;
      return { mx: fussX, my: halbe, w: aufrecht, fussX };
    }
    // Sonst langsam zurück zur Tormitte gehen
    this.zurueckX = this.zurueckX ?? fussX;
    const schritt = Math.sign(this.basisX - this.zurueckX) * Math.min(Math.abs(this.basisX - this.zurueckX), 1.4 * dt);
    this.zurueckX += schritt;
    return { mx: this.zurueckX, my: halbe, w: aufrecht, fussX: this.zurueckX };
  }

  // Wo ist der Körper gerade? Eine Linie von den Füssen bis zu den Händen.
  koerper() {
    if (!this.pose) {
      return { fuss: { x: this.x, y: 0 }, kopf: { x: this.x, y: GROESSE } };
    }
    const { mx, my, w } = this.pose;
    const halbe = GROESSE / 2;
    const rx = Math.cos(w);
    const ry = Math.sin(w);
    return {
      fuss: { x: mx - rx * halbe, y: Math.max(0, my - ry * halbe) },
      kopf: { x: mx + rx * halbe, y: Math.max(0.15, my + ry * halbe) },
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

  // Für die 3D-Welt: Füsse und Kopf (beim Hechten liegt er schräg in der Luft)
  figur() {
    const { fuss, kopf } = this.koerper();
    return { fuss: { x: fuss.x, y: fuss.y, z: LINIE_Z }, kopf: { x: kopf.x, y: kopf.y, z: LINIE_Z } };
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
