// Das Stadion: Himmel, Tribüne mit zwei Rängen und Zuschauern, Werbebande,
// Rasen mit Mähmuster und weisse Linien. Alles in echten Fussball-Massen (Meter).
import Phaser from 'phaser';

const TRIBUENE_Z = -16; // hier beginnt die Tribüne hinter dem Tor
const BANDE_Z = -6;
const WEISS = 0xf8f9fa;
const LINIE = 0.12; // Linienbreite (m)
const BREITE = 95; // so weit geht das Stadion nach links und rechts

// Die zwei Ränge: von (unten, z) nach (oben, z)
const RAENGE = [
  { y1: 1.2, z1: TRIBUENE_Z, y2: 9, z2: TRIBUENE_Z - 12 },
  { y1: 11, z1: TRIBUENE_Z - 13, y2: 20, z2: TRIBUENE_Z - 25 },
];

// Zufall mit fester Saat: immer gleich, damit nichts flackert
function zufallMitSaat(saat) {
  return () => ((saat = (saat * 16807) % 2147483647) / 2147483647);
}

// Zuschauer einmal verteilen
const ZUSCHAUER = [];
{
  const zufall = zufallMitSaat(11);
  const shirts = [0xc92a2a, 0xe9ecef, 0x1864ab, 0xe8b100, 0x2b8a3e, 0x5f3dc4, 0xd9480f, 0x343a40, 0x868e96, 0xa61e4d];
  const haut = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
  for (const rang of RAENGE) {
    const reihen = Math.round((rang.y2 - rang.y1) / 0.85);
    for (let r = 0; r < reihen; r++) {
      const anteil = (r + 0.5) / reihen;
      const y = rang.y1 + (rang.y2 - rang.y1) * anteil;
      const z = rang.z1 + (rang.z2 - rang.z1) * anteil;
      // Fan-Block: in der Mitte fast alle in einer Farbe
      for (let x = -BREITE; x <= BREITE; x += 0.75) {
        if (zufall() < 0.12) continue; // leere Plätze
        const fanBlock = Math.abs(x) < 14 && rang === RAENGE[0];
        const shirt = fanBlock && zufall() < 0.8 ? 0xc92a2a : shirts[Math.floor(zufall() * shirts.length)];
        ZUSCHAUER.push({
          x: x + (zufall() - 0.5) * 0.3,
          y,
          z: z + 0.15,
          shirt,
          haut: haut[Math.floor(zufall() * haut.length)],
          groesse: 0.85 + zufall() * 0.3,
        });
      }
    }
  }
}

// Kleine Grasflecken für mehr Struktur
const GRAS = [];
{
  const zufall = zufallMitSaat(5);
  for (let i = 0; i < 2600; i++) {
    GRAS.push({ x: (zufall() * 2 - 1) * 45, z: zufall() * 45 - 2, hell: zufall() < 0.5, laenge: 0.15 + zufall() * 0.25 });
  }
}

export function zeichneStadion(g, kamera, breite, hoehe, rasenfarbe) {
  g.clear();
  const F = (x, y, z) => ({ x, y, z });

  // ---------- Himmel ----------
  const himmel = [0x2f74c0, 0x3d85c6, 0x4c95cf, 0x5fa4d6, 0x74b3dc, 0x8cc1e0, 0xa6cfe4];
  himmel.forEach((farbe, i) => {
    g.fillStyle(farbe);
    g.fillRect(0, (i * hoehe) / himmel.length, breite, hoehe / himmel.length + 1);
  });

  // ---------- Tribüne ----------
  // Rückwand und Dach (hinter allem)
  kamera.vieleck(g, [F(-BREITE, 0, -45), F(BREITE, 0, -45), F(BREITE, 26, -45), F(-BREITE, 26, -45)], 0x25282d);
  for (const rang of RAENGE) {
    // Schräge Sitzfläche
    kamera.vieleck(g, [F(-BREITE, rang.y1, rang.z1), F(BREITE, rang.y1, rang.z1), F(BREITE, rang.y2, rang.z2), F(-BREITE, rang.y2, rang.z2)], 0x3d4148);
    // Sitzreihen als feine Linien
    for (let a = 0; a <= 1.001; a += 0.085) {
      const y = rang.y1 + (rang.y2 - rang.y1) * a;
      const z = rang.z1 + (rang.z2 - rang.z1) * a;
      kamera.langeLinie(g, F(-BREITE, y, z), F(BREITE, y, z), 0x555a62, 0.06, 0.8, 8);
    }
  }
  // Vorderwand unterer Rang
  kamera.vieleck(g, [F(-BREITE, 0, TRIBUENE_Z), F(BREITE, 0, TRIBUENE_Z), F(BREITE, 1.2, TRIBUENE_Z), F(-BREITE, 1.2, TRIBUENE_Z)], 0x1f2226);
  // Zwischenwand mit Logen (zwischen den Rängen)
  {
    const u = RAENGE[0];
    const o = RAENGE[1];
    kamera.vieleck(g, [F(-BREITE, u.y2, u.z2), F(BREITE, u.y2, u.z2), F(BREITE, o.y1, o.z1), F(-BREITE, o.y1, o.z1)], 0x16181b);
    for (let x = -BREITE; x < BREITE; x += 4) {
      kamera.vieleck(g, [F(x + 0.4, u.y2 + 0.5, u.z2 - 0.2), F(x + 3.6, u.y2 + 0.5, u.z2 - 0.2), F(x + 3.6, o.y1 - 0.4, o.z1 + 0.1), F(x + 0.4, o.y1 - 0.4, o.z1 + 0.1)], 0x6c8ea3, 0.55);
    }
  }

  // Zuschauer (Körper + Kopf)
  for (const z of ZUSCHAUER) {
    const p = kamera.projiziere(z);
    if (!p || p.x < -20 || p.x > breite + 20) continue;
    const m = p.massstab * z.groesse;
    const w = Math.max(1, 0.45 * m);
    const h = Math.max(1, 0.5 * m);
    g.fillStyle(z.shirt);
    g.fillRect(p.x - w / 2, p.y - h, w, h);
    g.fillStyle(z.haut);
    const k = Math.max(1, 0.22 * m);
    g.fillRect(p.x - k / 2, p.y - h - k, k, k);
  }

  // Dach mit Schatten auf dem oberen Rang
  const o = RAENGE[1];
  kamera.vieleck(g, [F(-BREITE, o.y2 - 4, o.z2 + 4.5), F(BREITE, o.y2 - 4, o.z2 + 4.5), F(BREITE, o.y2, o.z2), F(-BREITE, o.y2, o.z2)], 0x000000, 0.35);
  kamera.vieleck(g, [F(-BREITE, 24, o.z2), F(BREITE, 24, o.z2), F(BREITE, 23, o.z1 + 4), F(-BREITE, 23, o.z1 + 4)], 0x2c2f34);
  kamera.langeLinie(g, F(-BREITE, 23, o.z1 + 4), F(BREITE, 23, o.z1 + 4), 0xadb5bd, 0.3, 1, 8);

  // ---------- Rasen ----------
  const grund = Phaser.Display.Color.HexStringToColor(rasenfarbe);
  const dunkel = grund.color;
  const hell = grund.clone().lighten(5).color;
  kamera.vieleck(g, [F(-BREITE, 0, TRIBUENE_Z), F(BREITE, 0, TRIBUENE_Z), F(BREITE, 0, 110), F(-BREITE, 0, 110)], dunkel);
  // Ausserhalb vom Spielfeld etwas dunkler
  const aussen = grund.clone().darken(8).color;
  kamera.vieleck(g, [F(-BREITE, 0, TRIBUENE_Z), F(BREITE, 0, TRIBUENE_Z), F(BREITE, 0, -2), F(-BREITE, 0, -2)], aussen);
  kamera.vieleck(g, [F(-BREITE, 0, -2), F(-36, 0, -2), F(-36, 0, 110), F(-BREITE, 0, 110)], aussen);
  kamera.vieleck(g, [F(36, 0, -2), F(BREITE, 0, -2), F(BREITE, 0, 110), F(36, 0, 110)], aussen);
  // Mähmuster: Streifen quer
  for (let z = 0; z < 105; z += 11) {
    kamera.vieleck(g, [F(-34, 0, z), F(34, 0, z), F(34, 0, z + 5.5), F(-34, 0, z + 5.5)], hell);
  }
  // … und ganz leicht auch längs (Schachbrett-Effekt)
  for (let x = -34; x < 34; x += 11.3) {
    kamera.vieleck(g, [F(x, 0, 0), F(x + 5.65, 0, 0), F(x + 5.65, 0, 105), F(x, 0, 105)], 0xffffff, 0.035);
  }
  // Grasstruktur: kleine helle und dunkle Halme
  for (const h of GRAS) {
    kamera.linie(g, F(h.x, 0, h.z), F(h.x, 0, h.z + h.laenge), h.hell ? 0xffffff : 0x000000, 0.03, 0.05, 1);
  }
  // Abgenutzter Rasen vor dem Tor
  kamera.vieleck(
    g,
    Array.from({ length: 14 }, (_, i) => {
      const w = (i / 14) * Math.PI * 2;
      return F(Math.cos(w) * 3.2, 0, 1.6 + Math.sin(w) * 1.4);
    }),
    0x8a7a4a,
    0.18,
  );

  // ---------- Werbebande ----------
  for (let x = -48; x < 48; x += 8) {
    const blau = Math.round((x + 48) / 8) % 2 === 0;
    kamera.vieleck(g, [F(x, 0, BANDE_Z), F(x + 8, 0, BANDE_Z), F(x + 8, 0.9, BANDE_Z), F(x, 0.9, BANDE_Z)], blau ? 0x1864ab : 0xf1f3f5);
    // Streifen auf der Bande (wie ein Logo)
    kamera.vieleck(
      g,
      [F(x + 1.5, 0.35, BANDE_Z + 0.01), F(x + 6.5, 0.35, BANDE_Z + 0.01), F(x + 6.5, 0.55, BANDE_Z + 0.01), F(x + 1.5, 0.55, BANDE_Z + 0.01)],
      blau ? 0xffffff : 0xe03131,
      0.9,
    );
  }
  // Schatten der Bande
  kamera.vieleck(g, [F(-48, 0, BANDE_Z), F(48, 0, BANDE_Z), F(48, 0, BANDE_Z + 0.6), F(-48, 0, BANDE_Z + 0.6)], 0x000000, 0.2);

  // ---------- Weisse Linien ----------
  const L = (a, b) => kamera.langeLinie(g, a, b, WEISS, LINIE, 0.85);
  const P = (x, z) => ({ x, y: 0, z });
  L(P(-34, 0), P(34, 0)); // Torlinie
  L(P(-34, 0), P(-34, 105)); // Seitenlinien
  L(P(34, 0), P(34, 105));
  // Strafraum (16.5 m tief, 40.32 m breit)
  L(P(-20.16, 0), P(-20.16, 16.5));
  L(P(-20.16, 16.5), P(20.16, 16.5));
  L(P(20.16, 16.5), P(20.16, 0));
  // Torraum (5.5 m tief, 18.32 m breit)
  L(P(-9.16, 0), P(-9.16, 5.5));
  L(P(-9.16, 5.5), P(9.16, 5.5));
  L(P(9.16, 5.5), P(9.16, 0));
  // Penaltypunkt
  kamera.vieleck(
    g,
    Array.from({ length: 10 }, (_, i) => P(Math.cos((i / 10) * Math.PI * 2) * 0.15, 11 + Math.sin((i / 10) * Math.PI * 2) * 0.15)),
    WEISS,
    0.85,
  );
  // Halbkreis vor dem Strafraum (Radius 9.15 m um den Penaltypunkt)
  const grenze = Math.acos(5.5 / 9.15);
  for (let i = 0; i < 16; i++) {
    const w1 = -grenze + (i / 16) * 2 * grenze;
    const w2 = -grenze + ((i + 1) / 16) * 2 * grenze;
    kamera.linie(g, P(Math.sin(w1) * 9.15, 11 + Math.cos(w1) * 9.15), P(Math.sin(w2) * 9.15, 11 + Math.cos(w2) * 9.15), WEISS, LINIE, 0.85);
  }
  // Eckfahnen-Viertelkreise
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const w1 = (i / 6) * (Math.PI / 2);
      const w2 = ((i + 1) / 6) * (Math.PI / 2);
      kamera.linie(g, P(s * (34 - Math.cos(w1)), Math.sin(w1)), P(s * (34 - Math.cos(w2)), Math.sin(w2)), WEISS, LINIE, 0.85);
    }
    // Eckfahne
    kamera.linie(g, F(s * 34, 0, 0), F(s * 34, 1.5, 0), 0xdddddd, 0.04, 1);
    kamera.vieleck(g, [F(s * 34, 1.5, 0), F(s * 34, 1.15, 0), F(s * 34 - s * 0.45, 1.32, 0)], 0xfab005);
  }
}
