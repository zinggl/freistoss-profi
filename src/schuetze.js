// Der Schütze: dein Spieler im Ländertrikot, von hinten gesehen.
// Er steht schräg hinter dem Ball, läuft nach dem Countdown an und schiesst.
//
// Der Körper ist wie ein Skelett gebaut: Hüfte, Knie, Knöchel, Schulter, Ellbogen, Hand.
// Für jede Bewegung rechnen wir die Winkel der Beine aus (wie beim Zeichnen mit dem Geodreieck).
import Phaser from 'phaser';

const HUEFTE = 0.95; // Höhe der Hüfte (m)
const OBERSCHENKEL = 0.46;
const UNTERSCHENKEL = 0.46;
const SCHULTER = 1.47;
const ANLAUF_DAUER = 0.75; // Sekunden vom Start bis zum Schuss
const TREFFPUNKT = 0.93; // in diesem Moment trifft der Fuss den Ball

const farbe = (text) => Phaser.Display.Color.HexStringToColor(text).color;

export class Schuetze {
  constructor(szene) {
    this.g = szene.add.graphics();
    const schrift = { fontFamily: 'system-ui, -apple-system, sans-serif', fontStyle: '800', fontSize: '64px', color: '#ffffff' };
    this.nameText = szene.add.text(0, 0, '', schrift).setOrigin(0.5);
    this.nummerText = szene.add.text(0, 0, '', { ...schrift, fontSize: '128px' }).setOrigin(0.5);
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
    const kit = spieler.trikot;
    this.nameText.setText(spieler.rueckenName).setColor(kit.schrift);
    this.nummerText.setText(String(spieler.nummer)).setColor(kit.schrift);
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
    if (this.zustand === 'anlauf') {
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
  }

  // ---------- Haltung berechnen ----------

  haltung() {
    const t = this.anlaufZeit;
    let ort = this.start;
    let lauf = null; // Laufschritt-Winkel
    let tritt = null; // 0 = Bein hinten, 1 = Bein ganz vorne
    let hops = 0;

    if (this.zustand === 'steht') {
      lauf = null;
    } else if (this.zustand === 'anlauf' && t < 0.62) {
      const a = t / 0.62;
      const weich = a * a * (3 - 2 * a);
      ort = mischen2(this.start, this.schussOrt, weich);
      lauf = a * Math.PI * 4; // zwei Laufschritte
      hops = Math.abs(Math.sin(lauf)) * 0.05;
    } else {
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
    const huefte = this.P(ort, seitlich, hoehe);
    const knie = this.P(ort, seitlich, hoehe - Math.cos(oberWinkel) * OBERSCHENKEL, Math.sin(oberWinkel) * OBERSCHENKEL);
    const u = oberWinkel - kniebeuge;
    const kv = Math.sin(oberWinkel) * OBERSCHENKEL;
    const kh = hoehe - Math.cos(oberWinkel) * OBERSCHENKEL;
    const kn = { v: kv + Math.sin(u) * UNTERSCHENKEL, h: Math.max(0.07, kh - Math.cos(u) * UNTERSCHENKEL) };
    const knoechel = this.P(ort, seitlich, kn.h, kn.v);
    const zehe = this.P(ort, seitlich, Math.max(0.03, kn.h - 0.04), kn.v + 0.22);
    return { huefte, knie, knoechel, zehe };
  }

  // ---------- Zeichnen ----------

  zeichne(kamera) {
    const g = this.g;
    g.clear();
    if (!this.spieler) return;
    const { ort, lauf, tritt, hops } = this.haltung();
    const kit = this.spieler.trikot;
    const trikot = farbe(kit.trikot);
    const haut = farbe(this.spieler.haut);
    const atmen = this.zustand === 'steht' ? Math.sin(this.zeit * 2) * 0.008 : 0;
    const hoehe = HUEFTE + hops;
    const kickSeite = -this.seite * 0.12; // das Schussbein ist das Bein beim Ball

    // Beinwinkel
    let links;
    let rechts;
    const standbein = { o: 0.15, k: 0.25 };
    if (tritt !== null) {
      // Schuss: Bein holt aus (hinten, Knie gebeugt) und schwingt nach vorne durch
      const o = tritt < 0.45 ? Phaser.Math.Linear(-0.2, -0.75, tritt / 0.45) : Phaser.Math.Linear(-0.75, 1.15, (tritt - 0.45) / 0.55);
      const k = tritt < 0.45 ? Phaser.Math.Linear(0.6, 1.7, tritt / 0.45) : Phaser.Math.Linear(1.7, 0.15, (tritt - 0.45) / 0.55);
      const schuss = this.bein(ort, kickSeite, o, k, hoehe);
      const stand = this.bein(ort, -kickSeite, standbein.o, standbein.k, hoehe);
      [links, rechts] = kickSeite < 0 ? [schuss, stand] : [stand, schuss];
    } else if (lauf !== null) {
      links = this.bein(ort, -0.12, Math.sin(lauf) * 0.6, 0.4 + Math.max(0, -Math.sin(lauf)) * 1.1, hoehe);
      rechts = this.bein(ort, 0.12, -Math.sin(lauf) * 0.6, 0.4 + Math.max(0, Math.sin(lauf)) * 1.1, hoehe);
    } else {
      links = this.bein(ort, -0.13, 0.04, 0.08, hoehe);
      rechts = this.bein(ort, 0.13, 0.04, 0.08, hoehe);
    }

    // Schatten auf dem Rasen (Sonne von links oben)
    const schatten = kamera.projiziere(this.P(ort, 0.25, 0, -0.2));
    if (schatten) {
      g.fillStyle(0x000000, 0.25);
      g.fillEllipse(schatten.x, schatten.y, 0.7 * schatten.massstab, 0.22 * schatten.massstab);
    }

    // Beine: Haut, Stutzen, Schuhe
    for (const b of [links, rechts]) {
      this.glied(g, kamera, b.huefte, b.knie, 0.15, haut);
      this.glied(g, kamera, mischen3(b.knie, b.knoechel, 0.15), b.knoechel, 0.12, farbe(kit.stutzen));
      this.glied(g, kamera, b.knoechel, b.zehe, 0.11, farbe(kit.schuhe));
    }
    // Hose
    const lean = tritt !== null ? -0.05 : lauf !== null ? 0.08 : 0;
    const hL = this.P(ort, -0.19, hoehe + 0.02);
    const hR = this.P(ort, 0.19, hoehe + 0.02);
    const hoseL = mischen3(links.huefte, links.knie, 0.42);
    const hoseR = mischen3(rechts.huefte, rechts.knie, 0.42);
    this.flaeche(g, kamera, [hL, hR, verschieben(hoseR, 0.1, this.rechts), verschieben(hoseL, -0.1, this.rechts)], farbe(kit.hose));

    // Oberkörper
    const sL = this.P(ort, -0.23, SCHULTER + hops + atmen, lean);
    const sR = this.P(ort, 0.23, SCHULTER + hops + atmen, lean);
    const tL = this.P(ort, -0.18, hoehe + 0.02);
    const tR = this.P(ort, 0.18, hoehe + 0.02);
    this.flaeche(g, kamera, [sL, sR, tR, tL], trikot);
    if (kit.streifen) {
      // Argentinien: hellblaue Streifen
      for (let i = 1; i < 5; i += 2) {
        this.flaeche(g, kamera, [mischen3(sL, sR, i / 5), mischen3(sL, sR, (i + 1) / 5), mischen3(tL, tR, (i + 1) / 5), mischen3(tL, tR, i / 5)], farbe(kit.streifen));
      }
    }
    // Schattenseite für etwas 3D
    this.flaeche(g, kamera, [mischen3(sL, sR, 0.72), sR, tR, mischen3(tL, tR, 0.72)], 0x000000, 0.13);

    // Arme: zum Ausbalancieren beim Schuss weit raus
    for (const s of [-1, 1]) {
      const schulter = s < 0 ? sL : sR;
      let ellbogen;
      let hand;
      if (tritt !== null) {
        const raus = s === Math.sign(kickSeite) ? 0.25 : 0.55;
        ellbogen = this.P(ort, s * (0.23 + raus * 0.6), SCHULTER - 0.15, lean);
        hand = this.P(ort, s * (0.23 + raus * 1.1), SCHULTER - 0.2 + raus * 0.2, lean + 0.05);
      } else if (lauf !== null) {
        const schwung = Math.sin(lauf) * s * 0.25;
        ellbogen = this.P(ort, s * 0.3, SCHULTER - 0.27, lean - schwung);
        hand = this.P(ort, s * 0.3, SCHULTER - 0.45, lean - schwung * 1.6 + 0.12);
      } else {
        ellbogen = this.P(ort, s * 0.3, SCHULTER - 0.29, 0.02);
        hand = this.P(ort, s * 0.32, SCHULTER - 0.56, 0.06);
      }
      this.glied(g, kamera, schulter, mischen3(schulter, ellbogen, 0.55), 0.13, trikot);
      this.glied(g, kamera, mischen3(schulter, ellbogen, 0.55), ellbogen, 0.1, haut);
      this.glied(g, kamera, ellbogen, hand, 0.09, haut);
    }

    // Hals und Kopf (von hinten: vor allem Haare)
    const nacken = this.P(ort, 0, SCHULTER + 0.06 + hops + atmen, lean);
    const kopf = this.P(ort, 0, SCHULTER + 0.2 + hops + atmen, lean * 1.2);
    this.glied(g, kamera, mischen3(sL, sR, 0.5), nacken, 0.11, haut);
    const k = kamera.projiziere(kopf);
    if (k) {
      const r = 0.115 * k.massstab;
      g.fillStyle(haut);
      g.fillCircle(k.x - r * 0.95, k.y + r * 0.1, r * 0.22); // Ohren
      g.fillCircle(k.x + r * 0.95, k.y + r * 0.1, r * 0.22);
      g.fillCircle(k.x, k.y, r);
      g.fillStyle(farbe(this.spieler.haare));
      g.fillEllipse(k.x, k.y - r * 0.15, r * 2.05, r * 1.75);
    }

    // Name und Nummer auf dem Rücken
    this.rueckenText(kamera, this.nameText, mischen3(mischen3(sL, sR, 0.5), mischen3(tL, tR, 0.5), 0.16), 0.075);
    this.rueckenText(kamera, this.nummerText, mischen3(mischen3(sL, sR, 0.5), mischen3(tL, tR, 0.5), 0.47), 0.22);
  }

  rueckenText(kamera, text, punkt, hoeheM) {
    const p = kamera.projiziere(punkt);
    if (!p) return text.setVisible(false);
    text.setVisible(true).setPosition(p.x, p.y);
    const gewuenscht = hoeheM * p.massstab;
    text.setScale(gewuenscht / text.height);
    // lange Namen etwas schmaler, damit sie aufs Trikot passen
    const maxBreite = 0.4 * p.massstab;
    if (text.displayWidth > maxBreite) text.setScale(text.scaleY * (maxBreite / text.displayWidth), text.scaleY);
  }

  glied(g, kamera, a, b, dickeM, farbeWert) {
    const pa = kamera.projiziere(a);
    const pb = kamera.projiziere(b);
    if (!pa || !pb) return;
    const d = Math.max(1, dickeM * (pa.massstab + pb.massstab) * 0.5);
    g.lineStyle(d, farbeWert);
    g.lineBetween(pa.x, pa.y, pb.x, pb.y);
    g.fillStyle(farbeWert);
    g.fillCircle(pa.x, pa.y, d / 2);
    g.fillCircle(pb.x, pb.y, d / 2);
  }

  flaeche(g, kamera, punkte, farbeWert, alpha = 1) {
    const p = punkte.map((q) => kamera.projiziere(q));
    if (p.some((q) => !q)) return;
    g.fillStyle(farbeWert, alpha);
    g.fillPoints(p, true);
  }

  tiefe(kamera) {
    const { ort } = this.haltung();
    return kamera.inKamera({ x: ort.x, y: 1, z: ort.z }).z;
  }

  setDepth(d) {
    this.g.setDepth(d);
    this.nameText.setDepth(d + 0.0001);
    this.nummerText.setDepth(d + 0.0001);
  }
}

function mischen2(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
function mischen3(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}
function verschieben(p, m, richtung) {
  return { x: p.x + richtung.x * m, y: p.y, z: p.z + richtung.z * m };
}
