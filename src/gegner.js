// Der Computer-Gegner: Er schiesst den Freistoss, wenn du im Tor stehst.
// Wer schiesst, hängt von der Stufe ab: unten Amateure, oben die grössten Stars.
// Jeder Star schiesst mit seinen eigenen Stärken (Kraft, Kurve, Genauigkeit aus spieler.json).
import { wert } from './werkstatt/werte.js';
import { Ball, SCHWERKRAFT, BALL_RADIUS } from './ball.js';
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
  ['Messi'], // Unmöglich: immer Messi!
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
      kraft: 0.9,
      kurve: 0.6,
      genauigkeit: 1.0,
    };
  }
  // Nicht gegen dich selbst – ausser bei «Unmöglich», da kommt immer Messi
  const auswahl = stars.length === 1 ? stars : stars.filter((n) => n !== ichName);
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
// Er rechnet vorher durch, ob der Ball in der Mauer landen würde. Wenn ja, schiesst er
// mit mehr Bogen (langsamer und höher) über die Mauer – oder probiert eine andere Ecke.
// Nur ab und zu (etwa jeder 12. Schuss) bleibt einer in der Mauer hängen, wie im echten Fussball.
export function gegnerSchuss(ballPos, regeln, wind, gegner, mauer = null) {
  const n = regeln.nummer; // 0 = Anfänger … 9 = Unmöglich
  // Je leichter die Stufe, desto einfacher die Schüsse:
  //   Anfänger: selten ins Eck, sonst nah beim Torwart, langsam, fast gerade
  //   Unmöglich: fast immer ins Eck, scharf, viel Kurve
  const zielWahl = () => {
    const seite = Math.random() < 0.5 ? -1 : 1;
    const insEck = Math.random() < Math.min(0.92, 0.1 + n * 0.09);
    const breite = 0.7 + n * 0.17; // so weit neben die Mitte zielt er, wenn nicht ins Eck
    const ziel = {
      x: insEck ? seite * (2.3 + Math.random() * 1.0) : (Math.random() * 2 - 1) * breite,
      y: insEck ? (Math.random() < 0.5 ? 0.3 + Math.random() * 0.4 : 1.6 + Math.random() * 0.5) : 0.6 + Math.random() * (0.6 + n * 0.08),
    };
    // Manchmal daneben – genaue Stars seltener, Amateure öfter
    if (Math.random() < Math.max(0.03, 0.12 - n * 0.01) * gegner.genauigkeit) {
      if (Math.random() < 0.5) ziel.x = seite * (4 + Math.random() * 1.5);
      else ziel.y = 2.7 + Math.random() * 0.8;
    }
    return ziel;
  };
  const bogen = (Math.random() * 2 - 1) * Math.min(2.5, 0.05 + n * 0.27) * gegner.kurve;
  const stufenTempo = 0.95 + n * 0.05; // Anfänger 0.95 … Unmöglich 1.4
  const grundTempo = wert('gegnerKraft') * stufenTempo * gegner.kraft; // m/s (waagrecht)

  let ziel = zielWahl();
  let schuss = schussBerechnen(ballPos, ziel, grundTempo, bogen, wind);
  const mauerErlaubt = Math.random() < 0.08; // selten darf er in die Mauer schiessen
  if (mauer && mauer.anzahl > 0 && !mauerErlaubt) {
    for (let versuch = 0; versuch < 8 && trifftMauer(ballPos, schuss, mauer); versuch++) {
      if (versuch > 0) ziel = zielWahl(); // anderes Ziel probieren
      // So schnell darf der Ball höchstens sein, damit er bei der Mauer hoch genug ist (Mathe: Wurfparabel)
      const tempo = Math.min(grundTempo, hoechstesTempoUeberMauer(ballPos, ziel));
      schuss = schussBerechnen(ballPos, ziel, tempo, bogen, wind);
    }
  }
  return schuss;
}

// Wurfparabel: Bei der Mauer (9.15 m weit) muss der Ball über 2.4 m hoch sein.
// Je langsamer der Schuss, desto höher der Bogen. Daraus rechnen wir das höchste Tempo aus.
function hoechstesTempoUeberMauer(ballPos, ziel) {
  const weite = Math.hypot(ziel.x - ballPos.x, ballPos.z);
  const f = Math.min(0.9, 9.15 / weite); // so weit (Anteil) ist die Mauer auf dem Weg zum Tor
  const hoehe = 2.4;
  const y0 = BALL_RADIUS;
  const noetig = hoehe - y0 - f * (ziel.y - y0);
  if (noetig <= 0) return Infinity;
  const zeitMin = Math.sqrt((2 * noetig) / (SCHWERKRAFT * f * (1 - f)));
  return (weite / zeitMin) * 0.97;
}

function schussBerechnen(ballPos, ziel, tempo, bogen, wind) {
  const dx = ziel.x - ballPos.x;
  const dz = -ballPos.z;
  const weite = Math.hypot(dx, dz);
  const zeit = weite / tempo;
  const rx = -dz / weite;
  const rz = dx / weite;
  const kurve = (8 * bogen) / (zeit * zeit);
  // Der Computer rechnet den Wind mit ein (wie ein Profi): seitliche Beschleunigung = Kurve + Wind
  const kx = -rx * kurve + wind;
  const kz = -rz * kurve;
  return {
    v: {
      x: (dx - 0.5 * kx * zeit * zeit) / zeit,
      z: (dz - 0.5 * kz * zeit * zeit) / zeit,
      y: (ziel.y - BALL_RADIUS + 0.5 * SCHWERKRAFT * zeit * zeit) / zeit,
    },
    seitwaerts: { x: kx, z: kz },
  };
}

// Probeflug: Würde dieser Schuss die Mauer treffen? (Auch wenn die Mauer hochspringt.)
function trifftMauer(ballPos, schuss, mauer) {
  const vorher = mauer.sprung;
  let getroffen = false;
  for (const sprung of [0, wert('mauerSprung')]) {
    mauer.sprung = sprung;
    const probe = new Ball();
    probe.hinlegen({ x: ballPos.x, z: ballPos.z });
    probe.hindernisse = [mauer];
    probe.schiessen(schuss.v, schuss.seitwaerts);
    for (let i = 0; i < 240 && probe.pos.z > 0.5 && !probe.mauerTreffer; i++) probe.update(1 / 60);
    if (probe.mauerTreffer) getroffen = true;
  }
  mauer.sprung = vorher;
  return getroffen;
}
