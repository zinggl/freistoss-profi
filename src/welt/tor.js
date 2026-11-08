// Das Tor: zwei Pfosten, eine Latte und ein Netz. Echte Masse: 7.32 m breit, 2.44 m hoch.
export const TOR = {
  halbeBreite: 3.66,
  hoehe: 2.44,
  tiefe: 2.0, // so tief ist das Netz
  pfosten: 0.12, // Dicke der Pfosten
};

const WEISS = 0xffffff;

// Netz: liegt hinter dem Ball, wird zuerst gezeichnet
export function zeichneNetz(g, kamera) {
  const { halbeBreite: b, hoehe: h, tiefe: t } = TOR;
  const hinten = h * 0.75; // hinten ist das Netz etwas tiefer
  const F = (x, y, z) => ({ x, y, z });

  // Leicht weisse Netzflächen
  kamera.vieleck(g, [F(-b, 0, -t), F(b, 0, -t), F(b, hinten, -t), F(-b, hinten, -t)], WEISS, 0.12);
  kamera.vieleck(g, [F(-b, h, 0), F(b, h, 0), F(b, hinten, -t), F(-b, hinten, -t)], WEISS, 0.08);
  kamera.vieleck(g, [F(-b, 0, 0), F(-b, h, 0), F(-b, hinten, -t), F(-b, 0, -t)], WEISS, 0.08);
  kamera.vieleck(g, [F(b, 0, 0), F(b, h, 0), F(b, hinten, -t), F(b, 0, -t)], WEISS, 0.08);

  // Netzmaschen
  const masche = 0.02;
  for (let x = -b; x <= b + 0.01; x += 0.5) {
    kamera.linie(g, F(x, 0, -t), F(x, hinten, -t), WEISS, masche, 0.4);
    kamera.linie(g, F(x, hinten, -t), F(x, h, 0), WEISS, masche, 0.4);
  }
  for (let y = 0; y <= hinten + 0.01; y += 0.4) {
    kamera.linie(g, F(-b, y, -t), F(b, y, -t), WEISS, masche, 0.4);
  }
  for (const seite of [-b, b]) {
    for (let z = 0; z >= -t; z -= 0.5) {
      const oben = h + ((hinten - h) * -z) / t;
      kamera.linie(g, F(seite, 0, z), F(seite, oben, z), WEISS, masche, 0.4);
    }
  }
}

// Pfosten und Latte: vorne. Mit Schatten auf dem Rasen und etwas Schattierung.
export function zeichnePfosten(g, kamera) {
  const { halbeBreite: b, hoehe: h, pfosten: d } = TOR;
  // Schatten der Latte auf dem Rasen (Sonne von oben links)
  kamera.vieleck(
    g,
    [
      { x: -b + 0.8, y: 0, z: -1.3 },
      { x: b + 0.8, y: 0, z: -1.3 },
      { x: b + 0.8, y: 0, z: -1.6 },
      { x: -b + 0.8, y: 0, z: -1.6 },
    ],
    0x000000,
    0.12,
  );
  for (const x of [-b, b]) {
    kamera.linie(g, { x, y: 0, z: 0 }, { x, y: h, z: 0 }, 0xced4da, d, 1, 2);
    kamera.linie(g, { x: x - d * 0.15, y: 0, z: 0 }, { x: x - d * 0.15, y: h, z: 0 }, WEISS, d * 0.65, 1, 1);
  }
  kamera.langeLinie(g, { x: -b, y: h, z: 0 }, { x: b, y: h, z: 0 }, 0xced4da, d, 1, 1);
  kamera.langeLinie(g, { x: -b, y: h + d * 0.15, z: 0 }, { x: b, y: h + d * 0.15, z: 0 }, WEISS, d * 0.65, 1, 1);
}
