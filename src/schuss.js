// Rechnet aus dem Wisch einen Schuss aus. Der Ball folgt GENAU dem blauen Strich!
//
//   Ziel:   Wo der Strich aufhört, dort geht der Ball über die Torlinie.
//           (Ist der Strich zu kurz und hört vor dem Tor auf, verlängern wir ihn:
//            Richtung vom Strich, Höhe je nach Länge.)
//   Bahn:   Für jeden Punkt vom Strich schauen wir, wo der Ball an dieser Stelle in der Luft
//           sein muss, damit er von der Kamera aus genau auf dem Strich liegt.
//           (Sehstrahl durch den Strich-Punkt ∩ Ebene quer zur Flugrichtung.)
//   Tempo:  Schusskraft × Schwierigkeit × Spieler.
//   Wind:   bläst den Ball trotzdem ein bisschen weg – je schwerer, desto mehr.
//
// Für jede Zeit t während dem Flug können wir sagen, wo der Ball ist: bahn.punkt(t).
import { BALL_RADIUS } from './ball.js';
import { wert } from './werkstatt/werte.js';
import { aktuellerSpieler } from './spieler.js';

const PROBEN = 60; // so fein wird die Grundbahn für den Vergleich mit dem Strich unterteilt

export function berechneSchuss({ wisch, punkte, kamera, ballPos, ballBildschirm, regeln, wind, bildschirmHoehe }) {
  const spieler = aktuellerSpieler();
  const { start, ende, laenge, dauer } = wisch;

  // ---------- 1. Ziel auf der Torlinie ----------
  let ziel = kamera.trefferAufEbene(ende.x, ende.y, 0);
  const strichReichtBisZumTor = ziel && ziel.y > 0.05 && ziel.y < 8;
  if (!strichReichtBisZumTor) {
    // Strich zu kurz: verlängern bis auf Höhe vom Tor, Höhe aus der Länge
    const torBild = kamera.projiziere({ x: 0, y: 1.2, z: 0 });
    const t = Math.max((torBild.y - ballBildschirm.y) / (ende.y - start.y), 0);
    const seitlich = ballBildschirm.x + (ende.x - start.x) * t - torBild.x;
    const zielX = torBild.x + seitlich * wert('zielEmpfindlichkeit');
    const treffer = kamera.trefferAufEbene(zielX, torBild.y, 0) ?? { x: 0 };
    ziel = { x: treffer.x, y: clamp(0.15 + (laenge / bildschirmHoehe - 0.08) * 3.2, 0.15, 3.8), z: 0 };
  }

  // Der Ball fliegt zuerst genau dem Strich nach – zum Ziel am Ende vom Strich.
  const strichZiel = { ...ziel };

  // Zielhilfe: Das Ziel wird ein Stück Richtung Tor gezogen – ganz knapp daneben wird so
  // noch ein Tor, und zu hohe oder zu weite Striche werden etwas gutmütiger.
  // (Wichtig: Die Ecken bleiben Ecken – wir ziehen nur ins Tor hinein, nicht in die Mitte.)
  // Diese Hilfe wirkt erst ganz am Schluss vom Flug, vorher folgt der Ball genau dem Strich.
  const hilfe = wert('zielHilfe');
  const imTorX = clamp(ziel.x, -3.25, 3.25);
  const imTorY = clamp(ziel.y, 0.25, 2.1);
  ziel.x += (imTorX - ziel.x) * hilfe;
  ziel.y += (imTorY - ziel.y) * Math.min(1, hilfe * 1.3); // zu hoch ist der häufigste Fehler
  // … und ein wenig Richtung Tormitte, damit es nicht so heikel ist
  ziel.x *= 1 - hilfe * 0.15;

  // Ein kleines bisschen Ungenauigkeit (je nach Stufe und Spieler)
  const streu = regeln.streuung * spieler.genauigkeit;
  ziel.x += (Math.random() * 2 - 1) * streu;
  ziel.y = Math.max(0.12, ziel.y + (Math.random() * 2 - 1) * streu * 0.5);
  const korrektur = { x: ziel.x - strichZiel.x, y: ziel.y - strichZiel.y };
  ziel = strichZiel; // die Grundbahn geht genau zum Strich-Ende

  // ---------- 2. Grundbahn: gerade Linie vom Ball zum Ziel ----------
  const wischTempo = laenge / dauer / bildschirmHoehe;
  const wischFaktor = clamp(0.9 + (wischTempo - 1) * 0.1, 0.9, 1.1);
  const tempo = wert('schusskraft') * regeln.tempo * wischFaktor * spieler.kraft;
  const dx = ziel.x - ballPos.x;
  const dz = ziel.z - ballPos.z;
  const weite = Math.hypot(dx, dz);
  const flugzeit = weite / tempo;
  const vor = { x: dx / weite, z: dz / weite }; // Flugrichtung (waagrecht)
  const rechts = { x: -vor.z, z: vor.x }; // quer dazu
  const grund = (u) => ({
    x: ballPos.x + dx * u,
    y: BALL_RADIUS + (ziel.y - BALL_RADIUS) * u,
    z: ballPos.z + dz * u,
  });

  // ---------- 3. Wo muss der Ball sein, damit er auf dem Strich liegt? ----------
  const proben = [];
  for (let i = 0; i <= PROBEN; i++) {
    const p = kamera.projiziere(grund(i / PROBEN));
    if (p) proben.push({ u: i / PROBEN, ...p });
  }
  const abweichungen = [{ u: 0, seite: 0, hoch: 0 }];
  for (const s of punkte) {
    // a) Wie weit ist dieser Strich-Punkt auf dem Weg zum Tor? (u von 0 bis 1)
    let best = null;
    for (let i = 0; i < proben.length - 1; i++) {
      const a = proben[i];
      const b = proben[i + 1];
      const vx = b.x - a.x;
      const vy = b.y - a.y;
      const t = clamp(((s.x - a.x) * vx + (s.y - a.y) * vy) / (vx * vx + vy * vy || 1), 0, 1);
      const abstand = Math.hypot(s.x - (a.x + vx * t), s.y - (a.y + vy * t));
      if (!best || abstand < best.abstand) best = { abstand, u: a.u + (b.u - a.u) * t };
    }
    if (!best || best.u <= 0.002 || best.u >= 0.998) continue;

    // b) Sehstrahl durch den Strich-Punkt trifft die Ebene quer zur Flugrichtung bei u
    const q = grund(best.u);
    const d = kamera.strahl(s.x, s.y);
    const c = kamera.pos;
    const nenner = d.x * vor.x + d.z * vor.z;
    if (Math.abs(nenner) < 1e-6) continue;
    const t = ((q.x - c.x) * vor.x + (q.z - c.z) * vor.z) / nenner;
    if (t <= 0) continue;
    const x = { x: c.x + d.x * t, y: c.y + d.y * t, z: c.z + d.z * t };
    abweichungen.push({
      u: best.u,
      seite: (x.x - q.x) * rechts.x + (x.z - q.z) * rechts.z,
      hoch: Math.max(BALL_RADIUS - q.y, x.y - q.y), // nie unter den Rasen
    });
  }
  abweichungen.push({ u: 1, seite: 0, hoch: 0 });
  abweichungen.sort((a, b) => a.u - b.u);
  const glatt = glaetten(abweichungen);
  const staerke = wert('kurve'); // 1 = genau wie der Strich
  const groessteKurve = Math.max(...glatt.map((a) => Math.abs(a.seite))) * staerke;

  // ---------- 4. Die fertige Bahn ----------
  const bahn = {
    dauer: flugzeit,
    punkt(t) {
      const u = Math.min(1, t / flugzeit);
      const p = grund(u);
      const a = interpolieren(glatt, u);
      const spaet = u * u * u; // Zielhilfe erst am Schluss
      return {
        x: p.x + rechts.x * a.seite * staerke + korrektur.x * spaet + 0.5 * wind * t * t, // Wind bläst seitlich
        y: p.y + a.hoch + korrektur.y * spaet,
        z: p.z + rechts.z * a.seite * staerke,
      };
    },
  };

  return { bahn, kurvenSchuss: groessteKurve >= 1 };
}

function glaetten(liste) {
  return liste.map((a, i) => {
    if (i === 0 || i === liste.length - 1) return a;
    const nachbarn = liste.slice(Math.max(0, i - 1), i + 2);
    return {
      u: a.u,
      seite: nachbarn.reduce((s, n) => s + n.seite, 0) / nachbarn.length,
      hoch: nachbarn.reduce((s, n) => s + n.hoch, 0) / nachbarn.length,
    };
  });
}

function interpolieren(liste, u) {
  for (let i = 0; i < liste.length - 1; i++) {
    const a = liste[i];
    const b = liste[i + 1];
    if (u <= b.u) {
      const t = (u - a.u) / (b.u - a.u || 1);
      return { seite: a.seite + (b.seite - a.seite) * t, hoch: a.hoch + (b.hoch - a.hoch) * t };
    }
  }
  return { seite: 0, hoch: 0 };
}

function clamp(w, min, max) {
  return Math.min(max, Math.max(min, w));
}
