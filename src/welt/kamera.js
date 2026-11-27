// Die Kamera: Sie steht hinter dem Ball und schaut aufs Tor.
// Sie rechnet Punkte aus der 3D-Welt (in Metern) auf den Bildschirm um.
//
// So ist die Welt aufgebaut:
//   x = links/rechts (0 = Mitte vom Tor)
//   y = Höhe über dem Rasen
//   z = Abstand von der Torlinie (das Tor steht bei z = 0, das Feld liegt bei z > 0)

const ABSTAND = 6.6; // so weit steht die Kamera hinter dem Ball (m) – hinter dem Schützen
const HOEHE = 2.6; // Kamerahöhe (m) – etwas über dem Kopf vom Schützen
const ZIEL_Y = 1.0; // die Kamera schaut auf diese Höhe in der Tormitte
const BRENNWEITE = 1.2; // grösser = mehr Zoom
const MITTE_Y = 0.34; // wo auf dem Bildschirm (von oben) das Tor erscheint
const NAH = 0.25; // was näher ist, wird abgeschnitten

export class Kamera {
  ausrichten(ball, breite, hoehe) {
    // Die Kamera steht auf der Linie Tor → Ball, ein Stück hinter dem Ball
    const laenge = Math.hypot(ball.x, ball.z) || 1;
    const ux = ball.x / laenge;
    const uz = ball.z / laenge;
    this.pos = { x: ball.x + ux * ABSTAND, y: HOEHE, z: ball.z + uz * ABSTAND };

    this.vor = norm(minus({ x: 0, y: ZIEL_Y, z: 0 }, this.pos));
    this.rechts = norm(kreuz(this.vor, { x: 0, y: 1, z: 0 }));
    this.oben = kreuz(this.rechts, this.vor);

    this.f = hoehe * BRENNWEITE;
    this.cx = breite / 2;
    this.cy = hoehe * MITTE_Y;
  }

  // Torwart-Sicht: Die Kamera steht im Tor (vor dem Netz, hinter dem Torwart) und schaut aufs Feld,
  // zum Schützen. Vorne sieht man den eigenen Torwart von hinten, oben die Latte.
  torwartSicht(ball, breite, hoehe) {
    this.pos = { x: 0, y: 2.05, z: -1.75 };
    // fast geradeaus aufs Feld, nur ein wenig in Richtung Ball
    const ziel = { x: ball.x * 0.18, y: 0.75, z: 14 };
    this.vor = norm(minus(ziel, this.pos));
    this.rechts = norm(kreuz(this.vor, { x: 0, y: 1, z: 0 }));
    this.oben = kreuz(this.rechts, this.vor);
    this.f = hoehe * 0.72;
    this.cx = breite / 2;
    this.cy = hoehe * 0.4;
  }

  // Hinter dem Torwart: Kamera etwas erhöht hinter der Torlinie (Netz ist ausgeblendet),
  // folgt dem Torwart seitlich und schaut zum Schützen bzw. zum Ball.
  hinterTorwart(pos, ziel, breite, hoehe) {
    this.pos = { ...pos };
    this.vor = norm(minus(ziel, this.pos));
    this.rechts = norm(kreuz(this.vor, { x: 0, y: 1, z: 0 }));
    this.oben = kreuz(this.rechts, this.vor);
    this.f = hoehe * 0.95;
    this.cx = breite / 2;
    this.cy = hoehe * 0.42;
  }

  // Durch die Augen des Torwarts: Kamera im Kopf, Blick auf ein Ziel (Schütze oder Ball)
  torwartAugen(auge, ziel, breite, hoehe) {
    this.pos = { ...auge };
    this.vor = norm(minus(ziel, this.pos));
    this.rechts = norm(kreuz(this.vor, { x: 0, y: 1, z: 0 }));
    this.oben = kreuz(this.rechts, this.vor);
    this.f = hoehe * 1.0;
    this.cx = breite / 2;
    this.cy = hoehe * 0.46;
  }

  // Weltpunkt → Kamera-Koordinaten (z = Tiefe vor der Kamera)
  inKamera(p) {
    const d = minus(p, this.pos);
    return { x: punkt(d, this.rechts), y: punkt(d, this.oben), z: punkt(d, this.vor) };
  }

  aufBildschirm(k) {
    return { x: this.cx + (this.f * k.x) / k.z, y: this.cy - (this.f * k.y) / k.z, massstab: this.f / k.z };
  }

  // Weltpunkt → Bildschirm. null, wenn der Punkt hinter der Kamera liegt.
  projiziere(p) {
    const k = this.inKamera(p);
    return k.z < NAH ? null : this.aufBildschirm(k);
  }

  // Richtung vom Kamera-Auge durch einen Bildschirmpunkt (ein «Sehstrahl»)
  strahl(sx, sy) {
    const a = (sx - this.cx) / this.f;
    const b = -(sy - this.cy) / this.f;
    return norm({
      x: this.vor.x + this.rechts.x * a + this.oben.x * b,
      y: this.vor.y + this.rechts.y * a + this.oben.y * b,
      z: this.vor.z + this.rechts.z * a + this.oben.z * b,
    });
  }

  // Bildschirmpunkt → Punkt in der Welt auf der Ebene z = ebeneZ (z. B. Torlinie)
  trefferAufEbene(sx, sy, ebeneZ) {
    const a = (sx - this.cx) / this.f;
    const b = -(sy - this.cy) / this.f;
    const d = {
      x: this.vor.x + this.rechts.x * a + this.oben.x * b,
      y: this.vor.y + this.rechts.y * a + this.oben.y * b,
      z: this.vor.z + this.rechts.z * a + this.oben.z * b,
    };
    if (Math.abs(d.z) < 1e-6) return null;
    const t = (ebeneZ - this.pos.z) / d.z;
    if (t <= 0) return null;
    return { x: this.pos.x + d.x * t, y: this.pos.y + d.y * t, z: ebeneZ };
  }

  // Zeichnet eine Linie zwischen zwei Weltpunkten. breiteM = Dicke in Metern.
  linie(g, a, b, farbe, breiteM, alpha = 1, minPx = 1) {
    let ka = this.inKamera(a);
    let kb = this.inKamera(b);
    if (ka.z < NAH && kb.z < NAH) return;
    if (ka.z < NAH) ka = schnitt(ka, kb);
    else if (kb.z < NAH) kb = schnitt(kb, ka);
    const pa = this.aufBildschirm(ka);
    const pb = this.aufBildschirm(kb);
    const massstab = this.f / ((ka.z + kb.z) / 2);
    g.lineStyle(Math.max(minPx, breiteM * massstab), farbe, alpha);
    g.lineBetween(pa.x, pa.y, pb.x, pb.y);
  }

  // Lange Linien in Stücke teilen, damit die Dicke schön mit der Entfernung abnimmt
  langeLinie(g, a, b, farbe, breiteM, alpha = 1, stueckM = 3) {
    const laenge = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const n = Math.max(1, Math.ceil(laenge / stueckM));
    for (let i = 0; i < n; i++) {
      this.linie(g, mischen(a, b, i / n), mischen(a, b, (i + 1) / n), farbe, breiteM, alpha);
    }
  }

  // Zeichnet eine gefüllte Fläche (Liste von Weltpunkten)
  vieleck(g, punkte, farbe, alpha = 1) {
    const k = punkte.map((p) => this.inKamera(p));
    const sichtbar = [];
    for (let i = 0; i < k.length; i++) {
      const jetzt = k[i];
      const vorher = k[(i - 1 + k.length) % k.length];
      const jetztDrin = jetzt.z >= NAH;
      const vorherDrin = vorher.z >= NAH;
      if (jetztDrin) {
        if (!vorherDrin) sichtbar.push(schnitt(vorher, jetzt));
        sichtbar.push(jetzt);
      } else if (vorherDrin) {
        sichtbar.push(schnitt(jetzt, vorher));
      }
    }
    if (sichtbar.length < 3) return;
    g.fillStyle(farbe, alpha);
    g.fillPoints(sichtbar.map((p) => this.aufBildschirm(p)), true);
  }
}

// ---- kleine Rechenhelfer für Vektoren ----
function minus(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
function punkt(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
function kreuz(a, b) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}
function norm(a) {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
}
function mischen(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}
// Punkt auf der Linie aussen→innen, genau an der Abschneide-Grenze
function schnitt(aussen, innen) {
  const t = (NAH - aussen.z) / (innen.z - aussen.z);
  return mischen(aussen, innen, t);
}
