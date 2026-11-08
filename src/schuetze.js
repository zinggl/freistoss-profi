// Der Schütze: dein Spieler im Ländertrikot.
// Er steht schräg hinter dem Ball, läuft nach dem Countdown an und schiesst.
//
// Der Körper ist wie ein Skelett gebaut: Hüfte, Knie, Knöchel, Schulter, Ellbogen, Hand.
// Für jede Bewegung rechnen wir die Winkel der Beine aus (wie beim Zeichnen mit dem Geodreieck).
// Die 3D-Welt (welt3d/figur3d.js) setzt dann die Körperteile zwischen diese Gelenke.

const HUEFTE = 0.95; // Höhe der Hüfte (m)
const OBERSCHENKEL = 0.46;
const UNTERSCHENKEL = 0.46;
const SCHULTER = 1.47;
const ANLAUF_DAUER = 0.75; // Sekunden vom Start bis zum Schuss
const TREFFPUNKT = 0.93; // in diesem Moment trifft der Fuss den Ball

export class Schuetze {
  constructor() {
    this.zeit = 0;
  }

  aufstellen(ballOrt, spieler) {
    this.ball = { x: ballOrt.x, z: ballOrt.z };
    // Blickrichtung: vom Ball zum Tor
    const l = Math.hypot(ballOrt.x, ballOrt.z);
    this.vor = { x: -ballOrt.x / l, z: -ballOrt.z / l };
    this.rechts = { x: -this.vor.z, z: this.vor.x };
    this.spielerSetzen(spieler);
    this.zustand = 'steht';
    this.anlaufZeit = 0;
    this.beimSchuss = null;
  }

  spielerSetzen(spieler) {
    this.spieler = spieler;
    // Rechtsfüsser stehen links vom Ball, Linksfüsser rechts
    this.seite = spieler.linksfuss ? 1 : -1;
    this.start = this.punktNebenBall(-1.6, 1.15 * this.seite);
    this.schussOrt = this.punktNebenBall(-0.32, 0.26 * this.seite);
  }

  punktNebenBall(vorwaerts, seitlich) {
    return {
      x: this.ball.x + this.vor.x * vorwaerts + this.rechts.x * seitlich,
      z: this.ball.z + this.vor.z * vorwaerts + this.rechts.z * seitlich,
    };
  }

  // Los geht's! beimSchuss wird aufgerufen, wenn der Fuss den Ball trifft.
  anlaufen(beimSchuss) {
    this.zustand = 'anlauf';
    this.anlaufZeit = 0;
    this.beimSchuss = beimSchuss;
  }

  update(dt) {
    this.zeit += dt;
    if (this.zustand !== 'anlauf') return;
    this.anlaufZeit += dt / ANLAUF_DAUER;
    if (this.anlaufZeit >= TREFFPUNKT && this.beimSchuss) {
      const f = this.beimSchuss;
      this.beimSchuss = null;
      f();
    }
    if (this.anlaufZeit >= 1) {
      this.anlaufZeit = 1;
      this.zustand = 'nachSchuss';
    }
  }

  // ---------- Haltung berechnen ----------

  haltung() {
    const t = this.anlaufZeit;
    let ort = this.start;
    let lauf = null; // Laufschritt-Winkel
    let tritt = null; // 0 = Bein hinten, 1 = Bein ganz vorne
    let hops = 0;
    if (this.zustand === 'anlauf' && t < 0.62) {
      const a = t / 0.62;
      ort = mischen2(this.start, this.schussOrt, a * a * (3 - 2 * a));
      lauf = a * Math.PI * 4; // zwei Laufschritte
      hops = Math.abs(Math.sin(lauf)) * 0.05;
    } else if (this.zustand !== 'steht') {
      ort = this.schussOrt;
      tritt = this.zustand === 'nachSchuss' ? 1 : Math.min(1, (t - 0.62) / 0.38);
    }
    return { ort, lauf, tritt, hops };
  }

  // Welt-Punkt relativ zum Körper: seitlich (rechts +), hoch, vorwärts
  P(ort, seitlich, hoch, vorwaerts = 0) {
    return {
      x: ort.x + this.rechts.x * seitlich + this.vor.x * vorwaerts,
      y: hoch,
      z: ort.z + this.rechts.z * seitlich + this.vor.z * vorwaerts,
    };
  }

  bein(ort, seitlich, oberWinkel, kniebeuge, hoehe) {
    const kv = Math.sin(oberWinkel) * OBERSCHENKEL;
    const kh = hoehe - Math.cos(oberWinkel) * OBERSCHENKEL;
    const u = oberWinkel - kniebeuge;
    const fv = kv + Math.sin(u) * UNTERSCHENKEL;
    const fh = Math.max(0.08, kh - Math.cos(u) * UNTERSCHENKEL);
    return {
      huefte: this.P(ort, seitlich, hoehe),
      knie: this.P(ort, seitlich * 1.05, kh, kv),
      knoechel: this.P(ort, seitlich * 1.05, fh, fv),
      zehe: this.P(ort, seitlich * 1.05, Math.max(0.04, fh - 0.04), fv + 0.2),
    };
  }

  // Alle Gelenke für die 3D-Figur
  gelenke() {
    const { ort, lauf, tritt, hops } = this.haltung();
    const atmen = this.zustand === 'steht' ? Math.sin(this.zeit * 2) * 0.008 : 0;
    const hoehe = HUEFTE + hops;
    const kickSeite = -this.seite * 0.11; // das Schussbein ist das Bein beim Ball
    const lean = tritt !== null ? -0.06 : lauf !== null ? 0.1 : 0;

    let links;
    let rechts;
    if (tritt !== null) {
      // Schuss: Bein holt aus (hinten, Knie gebeugt) und schwingt nach vorne durch
      const o = tritt < 0.45 ? mix(-0.2, -0.75, tritt / 0.45) : mix(-0.75, 1.15, (tritt - 0.45) / 0.55);
      const k = tritt < 0.45 ? mix(0.6, 1.7, tritt / 0.45) : mix(1.7, 0.15, (tritt - 0.45) / 0.55);
      const schuss = this.bein(ort, kickSeite, o, k, hoehe);
      const stand = this.bein(ort, -kickSeite, 0.15, 0.25, hoehe);
      [links, rechts] = kickSeite < 0 ? [schuss, stand] : [stand, schuss];
    } else if (lauf !== null) {
      links = this.bein(ort, -0.11, Math.sin(lauf) * 0.6, 0.4 + Math.max(0, -Math.sin(lauf)) * 1.1, hoehe);
      rechts = this.bein(ort, 0.11, -Math.sin(lauf) * 0.6, 0.4 + Math.max(0, Math.sin(lauf)) * 1.1, hoehe);
    } else {
      links = this.bein(ort, -0.12, 0.04, 0.08, hoehe);
      rechts = this.bein(ort, 0.12, 0.04, 0.08, hoehe);
    }

    const sh = SCHULTER + hops + atmen;
    const j = {
      blick: { x: this.vor.x, y: 0, z: this.vor.z },
      huefteL: links.huefte,
      knieL: links.knie,
      knoechelL: links.knoechel,
      zeheL: links.zehe,
      huefteR: rechts.huefte,
      knieR: rechts.knie,
      knoechelR: rechts.knoechel,
      zeheR: rechts.zehe,
      schulterL: this.P(ort, -0.21, sh, lean),
      schulterR: this.P(ort, 0.21, sh, lean),
      nacken: this.P(ort, 0, sh + 0.1, lean * 1.1),
      kopf: this.P(ort, 0, sh + 0.24, lean * 1.25),
    };

    // Arme: zum Ausbalancieren beim Schuss weit raus, beim Laufen schwingen sie mit
    for (const [s, sg] of [
      ['L', -1],
      ['R', 1],
    ]) {
      if (tritt !== null) {
        const raus = sg === Math.sign(kickSeite) ? 0.25 : 0.55;
        j['ellbogen' + s] = this.P(ort, sg * (0.21 + raus * 0.6), SCHULTER - 0.15, lean);
        j['hand' + s] = this.P(ort, sg * (0.21 + raus * 1.1), SCHULTER - 0.22 + raus * 0.25, lean + 0.05);
      } else if (lauf !== null) {
        const schwung = Math.sin(lauf) * sg * 0.25;
        j['ellbogen' + s] = this.P(ort, sg * 0.28, SCHULTER - 0.27, lean - schwung);
        j['hand' + s] = this.P(ort, sg * 0.27, SCHULTER - 0.45, lean - schwung * 1.6 + 0.14);
      } else {
        j['ellbogen' + s] = this.P(ort, sg * 0.27, SCHULTER - 0.29, 0.02);
        j['hand' + s] = this.P(ort, sg * 0.29, SCHULTER - 0.56, 0.06);
      }
    }
    return j;
  }
}

function mix(a, b, t) {
  return a + (b - a) * t;
}
function mischen2(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
