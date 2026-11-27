// Der Computer-Gegner: Er schiesst den Freistoss, wenn du im Tor stehst.
// Wer schiesst, hängt von der Stufe ab: unten Amateure, oben die grössten Stars.
// Jeder Star schiesst mit seinen eigenen Stärken (Kraft, Kurve, Genauigkeit aus spieler.json).
import { wert } from './werkstatt/werte.js';
import { SCHWERKRAFT, BALL_RADIUS } from './ball.js';
import profile from './config/spieler.json';
import trikots from './config/trikots.json';

const HAUT = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];

// Welche Stars schiessen auf welcher Stufe? (Stufe 0 = Anfänger … 9 = Unmöglich)
const STARS_PRO_STUFE = [
  null, // Anfänger: Amateur
  null, // Leicht: Amateur
  ['Olise', 'Lautaro Martínez'], // Mittel
  ['Lamine Yamal', 'Lautaro Martínez', 'Olise'], // Schwer
  ['Ronaldinho', 'Maradona', 'Lamine Yamal'], // Profi
  ['Pelé', 'Maradona', 'Ronaldinho'], // Champion
  ['Messi', 'Ronaldo', 'Pelé'], // Weltklasse
  ['Messi', 'Ronaldo'], // Superstar
  ['Messi', 'Ronaldo'], // Legende
  ['Messi', 'Ronaldo'], // Unmöglich
];

// Der Gegner-Spieler für diese Stufe (nie der gleiche wie du, wenn es eine Auswahl gibt)
export function gegnerSpieler(regeln, ichName) {
  const stars = STARS_PRO_STUFE[Math.min(regeln.nummer, STARS_PRO_STUFE.length - 1)];
  if (!stars) {
    // Amateur im Gegner-Trikot, schiesst etwas schwächer und ungenauer
    const farbe = wert('mauerFarbe');
    return {
      name: 'Amateur',
      linksfuss: Math.random() < 0.3,
      rueckenName: 'AMATEUR',
      nummer: [7, 9, 11, 14][Math.floor(Math.random() * 4)],
      haut: HAUT[Math.floor(Math.random() * HAUT.length)],
      haare: '#3b2a1a',
      frisur: Math.random() < 0.5 ? 'kurz' : 'scheitel',
      trikot: { trikot: farbe, streifen: null, hose: '#ffffff', stutzen: farbe, schuhe: '#111111', schrift: '#ffffff' },
      kraft: 0.85,
      kurve: 0.6,
      genauigkeit: 1.4,
    };
  }
  const auswahl = stars.filter((n) => n !== ichName);
  const name = (auswahl.length ? auswahl : stars)[Math.floor(Math.random() * (auswahl.length || stars.length))];
  const p = profile[name];
  return {
    name,
    linksfuss: p.fuss === 'links',
    rueckenName: p.rueckenName,
    nummer: p.nummer,
    haut: p.haut,
    haare: p.haare,
    frisur: 'kurz',
    trikot: trikots[p.land],
    kraft: p.kraft,
    kurve: p.kurve,
    genauigkeit: p.genauigkeit,
  };
}

// Wohin und wie schiesst der Computer?
export function gegnerSchuss(ballPos, regeln, wind, gegner) {
  const n = regeln.nummer; // 0 = Anfänger … 9 = Unmöglich
  const seite = Math.random() < 0.5 ? -1 : 1;
  const insEck = Math.random() < Math.min(0.92, 0.25 + n * 0.07);
  const ziel = {
    x: insEck ? seite * (2.3 + Math.random() * 1.0) : (Math.random() * 2 - 1) * 2.2,
    y: insEck ? (Math.random() < 0.5 ? 0.3 + Math.random() * 0.4 : 1.6 + Math.random() * 0.5) : 0.4 + Math.random() * 1.4,
  };
  // Manchmal daneben – genaue Stars seltener, Amateure öfter
  if (Math.random() < Math.max(0.03, 0.2 - n * 0.02) * gegner.genauigkeit) {
    if (Math.random() < 0.5) ziel.x = seite * (4 + Math.random() * 1.5);
    else ziel.y = 2.7 + Math.random() * 0.8;
  }

  const tempo = wert('schusskraft') * regeln.tempo * wert('gegnerKraft') * gegner.kraft;
  const dx = ziel.x - ballPos.x;
  const dz = -ballPos.z;
  const weite = Math.hypot(dx, dz);
  const zeit = weite / tempo;

  // Kurve: Bogen zur Seite (je höher die Stufe und je mehr Effet der Star hat, desto mehr)
  const bogen = (Math.random() * 2 - 1) * Math.min(2.5, 0.3 + n * 0.25) * gegner.kurve;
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
