// Rechnet aus dem Wisch einen Schuss aus.
//
//   Richtung: Der Strich zeigt aufs Tor. Wir verlängern ihn bis zur Torlinie.
//   Höhe:     Langer Strich = hoher Schuss. Ein Strich bis zum Tor = Tormitte.
//   Tempo:    Schusskraft × Schwierigkeit × (ein bisschen) wie schnell man gewischt hat.
//   Kurve:    Ist der Strich deutlich krumm, fliegt der Ball einen Bogen.
//
// Dann rechnen wir rückwärts: Welche Geschwindigkeit braucht der Ball,
// damit er genau dort ankommt? (Wie in Mathe: Weg = Tempo × Zeit)
import { SCHWERKRAFT, BALL_RADIUS } from './ball.js';
import { wert } from './werkstatt/werte.js';
import { aktuellerSpieler } from './spieler.js';

const KURVE_AB = 0.04; // ein fast gerader Strich gibt keine Kurve (der Daumen wischt nie ganz gerade)
const KURVE_STAERKE = 5; // so viele Meter Bogen bei einem sehr krummen Strich

export function berechneSchuss({ wisch, kamera, ballPos, ballBildschirm, regeln, wind, bildschirmHoehe }) {
  const { start, ende, laenge, dauer, biegung } = wisch;
  const spieler = aktuellerSpieler(); // Messi, Ronaldo … schiessen verschieden

  // 1. Richtung: den Strich vom Ball aus verlängern, bis er auf Höhe der Torlinie ist.
  //    «Ziel-Empfindlichkeit» < 1 heisst: kleine Fingerbewegung = kleine Richtungsänderung.
  const torBild = kamera.projiziere({ x: 0, y: 1.2, z: 0 });
  const mitteBild = kamera.projiziere({ x: 0, y: 1.2, z: 0 });
  const richtungX = ende.x - start.x;
  const richtungY = ende.y - start.y;
  const t = Math.max((torBild.y - ballBildschirm.y) / richtungY, 0);
  const seitlich = ballBildschirm.x + richtungX * t - mitteBild.x;
  const zielX = mitteBild.x + seitlich * wert('zielEmpfindlichkeit');
  const treffer = kamera.trefferAufEbene(zielX, torBild.y, 0) ?? { x: 0 };

  // 2. Höhe: ein Strich, der ungefähr bis zum Tor reicht, trifft die Tormitte
  const anteil = laenge / bildschirmHoehe;
  let zielHoehe = clamp(0.15 + (anteil - 0.08) * 3.2, 0.15, 3.8);

  // 3. Ein bisschen Ungenauigkeit – «ziemlich exakt, aber nicht ganz genau»
  const streu = regeln.streuung * spieler.genauigkeit;
  const zielXGenau = treffer.x + (Math.random() * 2 - 1) * streu;
  zielHoehe = Math.max(0.12, zielHoehe + (Math.random() * 2 - 1) * streu * 0.5);

  // 4. Tempo
  const wischTempo = laenge / dauer / bildschirmHoehe; // Bildschirmhöhen pro Sekunde
  const wischFaktor = clamp(0.9 + (wischTempo - 1) * 0.1, 0.9, 1.1);
  const tempo = wert('schusskraft') * regeln.tempo * wischFaktor * spieler.kraft;

  // 5. Flugzeit bis zur Torlinie
  const dx = zielXGenau - ballPos.x;
  const dz = 0 - ballPos.z;
  const weite = Math.hypot(dx, dz);
  const zeit = weite / tempo;

  // 6. Kurve: Bogen zur Seite. Der Ball startet zur Bogen-Seite und kommt zurück.
  const rechtsX = -dz / weite; // «rechts» von der Flugrichtung
  const rechtsZ = dx / weite;
  const krumm = Math.abs(biegung) < KURVE_AB ? 0 : biegung - Math.sign(biegung) * KURVE_AB;
  const bogenMeter = wert('kurve') * spieler.kurve * clamp(krumm, -0.4, 0.4) * KURVE_STAERKE;
  const kurve = (8 * bogenMeter) / (zeit * zeit);
  const kurveX = -rechtsX * kurve;
  const kurveZ = -rechtsZ * kurve;

  // 7. Startgeschwindigkeit so, dass der Ball (ohne Wind) genau im Ziel ankommt
  const v = {
    x: (dx - 0.5 * kurveX * zeit * zeit) / zeit,
    z: (dz - 0.5 * kurveZ * zeit * zeit) / zeit,
    y: (zielHoehe - BALL_RADIUS + 0.5 * SCHWERKRAFT * zeit * zeit) / zeit,
  };

  // Wind wird nicht eingerechnet – den muss man selber ausgleichen!
  return { v, seitwaerts: { x: kurveX + wind, z: kurveZ }, kurvenSchuss: Math.abs(bogenMeter) >= 1 };
}

function clamp(w, min, max) {
  return Math.min(max, Math.max(min, w));
}
