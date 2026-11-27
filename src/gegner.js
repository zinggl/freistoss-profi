// Der Computer-Gegner: Er schiesst den Freistoss, wenn du im Tor stehst.
// Je höher die Stufe, desto öfter zielt er in die Ecken, desto härter schiesst er
// und desto mehr Kurve gibt er dem Ball. Manchmal schiesst er auch daneben.
import { wert } from './werkstatt/werte.js';
import { SCHWERKRAFT, BALL_RADIUS } from './ball.js';

const HAUT = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];

// Der Gegner-Spieler (für Figur und Anlauf)
export function gegnerSpieler() {
  const farbe = wert('mauerFarbe');
  return {
    name: 'Gegner',
    linksfuss: Math.random() < 0.3,
    rueckenName: 'GEGNER',
    nummer: [7, 9, 10, 11][Math.floor(Math.random() * 4)],
    haut: HAUT[Math.floor(Math.random() * HAUT.length)],
    haare: '#1b1b1b',
    frisur: Math.random() < 0.5 ? 'kurz' : 'scheitel',
    trikot: { trikot: farbe, streifen: null, hose: '#ffffff', stutzen: farbe, schuhe: '#111111', schrift: '#ffffff' },
  };
}

// Wohin und wie schiesst der Computer?
export function gegnerSchuss(ballPos, regeln, wind) {
  const n = regeln.nummer; // 0 = Anfänger … 9 = Unmöglich
  const seite = Math.random() < 0.5 ? -1 : 1;
  const insEck = Math.random() < Math.min(0.9, 0.25 + n * 0.07);
  const ziel = {
    x: insEck ? seite * (2.3 + Math.random() * 1.0) : (Math.random() * 2 - 1) * 2.2,
    y: insEck ? (Math.random() < 0.5 ? 0.3 + Math.random() * 0.4 : 1.6 + Math.random() * 0.5) : 0.4 + Math.random() * 1.4,
  };
  // Manchmal daneben (bei leichten Stufen öfter)
  if (Math.random() < Math.max(0.04, 0.2 - n * 0.02)) {
    if (Math.random() < 0.5) ziel.x = seite * (4 + Math.random() * 1.5);
    else ziel.y = 2.7 + Math.random() * 0.8;
  }

  const tempo = wert('schusskraft') * regeln.tempo * wert('gegnerKraft');
  const dx = ziel.x - ballPos.x;
  const dz = -ballPos.z;
  const weite = Math.hypot(dx, dz);
  const zeit = weite / tempo;

  // Kurve: Bogen zur Seite (je höher die Stufe, desto mehr)
  const bogen = (Math.random() * 2 - 1) * Math.min(2.5, 0.3 + n * 0.25);
  const rx = -dz / weite;
  const rz = dx / weite;
  const kurve = (8 * bogen) / (zeit * zeit);
  const kx = -rx * kurve;
  const kz = -rz * kurve;

  return {
    v: {
      x: (dx - 0.5 * kx * zeit * zeit) / zeit,
      z: (dz - 0.5 * kz * zeit * zeit) / zeit,
      y: (ziel.y - BALL_RADIUS + 0.5 * SCHWERKRAFT * zeit * zeit) / zeit,
    },
    seitwaerts: { x: kx + wind, z: kz },
  };
}
