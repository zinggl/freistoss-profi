// Rechnet aus dem Wisch einen Schuss aus.
//
//   Richtung: Der Strich zeigt aufs Tor. Wir verlängern ihn bis zur Torlinie.
//   Höhe:     Langer Strich = hoher Schuss.
//   Tempo:    Schusskraft × Schwierigkeit × wie schnell man gewischt hat.
//   Kurve:    Ist der Strich krumm, fliegt der Ball einen Bogen.
//
// Dann rechnen wir rückwärts: Welche Geschwindigkeit braucht der Ball,
// damit er genau dort ankommt? (Wie in Mathe: Weg = Tempo × Zeit)
import { SCHWERKRAFT, BALL_RADIUS } from './ball.js';
import { wert } from './werkstatt/werte.js';

export function berechneSchuss({ wisch, kamera, ballPos, ballBildschirm, regeln, wind, bildschirmHoehe }) {
  const { start, ende, laenge, dauer, biegung } = wisch;

  // 1. Richtung: den Strich vom Ball aus verlängern, bis er auf Höhe der Torlinie ist
  const torBild = kamera.projiziere({ x: 0, y: 1.2, z: 0 });
  const richtungX = ende.x - start.x;
  const richtungY = ende.y - start.y;
  const t = (torBild.y - ballBildschirm.y) / richtungY;
  const zielX = ballBildschirm.x + richtungX * Math.max(t, 0);
  const treffer = kamera.trefferAufEbene(zielX, torBild.y, 0) ?? { x: 0 };

  // 2. Höhe: je länger der Strich, desto höher
  const anteil = laenge / bildschirmHoehe;
  let zielHoehe = clamp(0.2 + (anteil - 0.1) * 7, 0.15, 4.5);

  // 3. Ein bisschen Ungenauigkeit – «ziemlich exakt, aber nicht ganz genau»
  const streu = regeln.streuung;
  const zielXGenau = treffer.x + (Math.random() * 2 - 1) * streu;
  zielHoehe = Math.max(0.12, zielHoehe + (Math.random() * 2 - 1) * streu * 0.5);

  // 4. Tempo
  const wischTempo = laenge / dauer / bildschirmHoehe; // Bildschirmhöhen pro Sekunde
  const wischFaktor = clamp(0.8 + (wischTempo - 1) * 0.2, 0.8, 1.2);
  const tempo = wert('schusskraft') * regeln.tempo * wischFaktor;

  // 5. Flugzeit bis zur Torlinie
  const dx = zielXGenau - ballPos.x;
  const dz = 0 - ballPos.z;
  const weite = Math.hypot(dx, dz);
  const zeit = weite / tempo;

  // 6. Kurve: Bogen zur Seite. Der Ball startet zur Bogen-Seite und kommt zurück.
  const rechtsX = -dz / weite; // «rechts» von der Flugrichtung
  const rechtsZ = dx / weite;
  const bogenMeter = wert('kurve') * clamp(biegung, -0.5, 0.5) * 12;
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
  return { v, seitwaerts: { x: kurveX + wind, z: kurveZ } };
}

function clamp(w, min, max) {
  return Math.min(max, Math.max(min, w));
}
