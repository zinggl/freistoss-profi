// Das Stadion: Himmel, Tribüne mit Zuschauern, Werbebande, Rasen und weisse Linien.
// Alles in echten Fussball-Massen (Meter).
import Phaser from 'phaser';

const TRIBUENE_Z = -16; // Tribüne hinter dem Tor
const BANDE_Z = -6;
const WEISS = 0xffffff;
const LINIE = 0.12; // Linienbreite (m)

// Zuschauer einmal zufällig verteilen (immer gleich, damit nichts flackert)
const ZUSCHAUER = [];
{
  const farben = [0xe03131, 0xf8f9fa, 0x1971c2, 0xfcc419, 0x2f9e44, 0x862e9c, 0xf76707, 0x212529];
  let saat = 7;
  const zufall = () => ((saat = (saat * 16807) % 2147483647) / 2147483647);
  for (let reihe = 0; reihe < 12; reihe++) {
    for (let x = -88; x <= 88; x += 1.6) {
      if (zufall() < 0.2) continue; // ein paar leere Plätze
      ZUSCHAUER.push({ x: x + zufall() * 0.6, y: 1.6 + reihe * 1.05, farbe: farben[Math.floor(zufall() * farben.length)] });
    }
  }
}

export function zeichneStadion(g, kamera, breite, hoehe, rasenfarbe) {
  g.clear();

  // Himmel: von oben dunkelblau nach unten hellblau
  const himmel = [0x4dabf7, 0x63b5f8, 0x74c0fc, 0x8ccbfc, 0xa5d8ff];
  himmel.forEach((farbe, i) => {
    g.fillStyle(farbe);
    g.fillRect(0, (i * hoehe) / himmel.length, breite, hoehe / himmel.length + 1);
  });

  // Tribüne (eine grosse schräge Wand hinter dem Tor)
  kamera.vieleck(
    g,
    [
      { x: -90, y: 0, z: TRIBUENE_Z },
      { x: 90, y: 0, z: TRIBUENE_Z },
      { x: 90, y: 14, z: TRIBUENE_Z - 10 },
      { x: -90, y: 14, z: TRIBUENE_Z - 10 },
    ],
    0x495057,
  );
  // Zuschauer
  for (const z of ZUSCHAUER) {
    const tiefe = TRIBUENE_Z - (z.y / 14) * 10;
    const p = kamera.projiziere({ x: z.x, y: z.y, z: tiefe + 0.1 });
    if (!p) continue;
    const s = Math.max(1, 0.55 * p.massstab);
    g.fillStyle(z.farbe);
    g.fillRect(p.x - s / 2, p.y - s, s, s * 1.3);
  }
  // Dach
  kamera.vieleck(
    g,
    [
      { x: -90, y: 14, z: TRIBUENE_Z - 10 },
      { x: 90, y: 14, z: TRIBUENE_Z - 10 },
      { x: 90, y: 16, z: TRIBUENE_Z - 10 },
      { x: -90, y: 16, z: TRIBUENE_Z - 10 },
    ],
    0x343a40,
  );

  // Rasen
  const grund = Phaser.Display.Color.HexStringToColor(rasenfarbe);
  const dunkel = grund.color;
  const hell = grund.clone().lighten(6).color;
  kamera.vieleck(
    g,
    [
      { x: -90, y: 0, z: TRIBUENE_Z },
      { x: 90, y: 0, z: TRIBUENE_Z },
      { x: 90, y: 0, z: 100 },
      { x: -90, y: 0, z: 100 },
    ],
    dunkel,
  );
  // Gemähte Streifen (alle 5.5 m)
  for (let z = 0; z < 100; z += 11) {
    kamera.vieleck(
      g,
      [
        { x: -90, y: 0, z },
        { x: 90, y: 0, z },
        { x: 90, y: 0, z: z + 5.5 },
        { x: -90, y: 0, z: z + 5.5 },
      ],
      hell,
    );
  }

  // Werbebande hinter dem Tor
  for (let x = -42; x < 42; x += 6) {
    const farbe = Math.round((x + 42) / 6) % 2 === 0 ? 0x1864ab : 0xf8f9fa;
    kamera.vieleck(
      g,
      [
        { x, y: 0, z: BANDE_Z },
        { x: x + 6, y: 0, z: BANDE_Z },
        { x: x + 6, y: 0.9, z: BANDE_Z },
        { x, y: 0.9, z: BANDE_Z },
      ],
      farbe,
    );
  }

  // Weisse Linien
  const L = (a, b) => kamera.langeLinie(g, a, b, WEISS, LINIE, 0.9);
  const P = (x, z) => ({ x, y: 0, z });
  L(P(-34, 0), P(34, 0)); // Torlinie
  // Strafraum (16.5 m tief, 40.32 m breit)
  L(P(-20.16, 0), P(-20.16, 16.5));
  L(P(-20.16, 16.5), P(20.16, 16.5));
  L(P(20.16, 16.5), P(20.16, 0));
  // Torraum (5.5 m tief, 18.32 m breit)
  L(P(-9.16, 0), P(-9.16, 5.5));
  L(P(-9.16, 5.5), P(9.16, 5.5));
  L(P(9.16, 5.5), P(9.16, 0));
  // Penaltypunkt
  const punkt = [];
  for (let i = 0; i < 10; i++) {
    const w = (i / 10) * Math.PI * 2;
    punkt.push(P(Math.cos(w) * 0.15, 11 + Math.sin(w) * 0.15));
  }
  kamera.vieleck(g, punkt, WEISS, 0.9);
  // Halbkreis vor dem Strafraum (Radius 9.15 m um den Penaltypunkt)
  const grenze = Math.acos(5.5 / 9.15);
  for (let i = 0; i < 12; i++) {
    const w1 = -grenze + (i / 12) * 2 * grenze;
    const w2 = -grenze + ((i + 1) / 12) * 2 * grenze;
    kamera.linie(g, P(Math.sin(w1) * 9.15, 11 + Math.cos(w1) * 9.15), P(Math.sin(w2) * 9.15, 11 + Math.cos(w2) * 9.15), WEISS, LINIE, 0.9);
  }
}
