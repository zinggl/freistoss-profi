// Malt die Platzhalter-Icons (grüner Rasen mit weissem Ball) als PNG.
// Aufruf: npm run icons
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

function png(groesse) {
  const breite = groesse;
  const roh = Buffer.alloc((breite * 4 + 1) * groesse);
  const mitte = groesse / 2;
  const radius = groesse * 0.3;

  for (let y = 0; y < groesse; y++) {
    roh[y * (breite * 4 + 1)] = 0; // Filter: keiner
    for (let x = 0; x < breite; x++) {
      // Rasenstreifen
      const streifen = Math.floor((x / groesse) * 6) % 2;
      let [r, g, b] = streifen ? [52, 168, 76] : [47, 158, 68];
      const dx = x + 0.5 - mitte;
      const dy = y + 0.5 - mitte;
      const d = Math.hypot(dx, dy);
      if (d < radius) {
        [r, g, b] = [255, 255, 255];
        // schwarzes Fünfeck in der Mitte (grob als Kreis), Rand dunkel
        if (d < radius * 0.32) [r, g, b] = [34, 34, 34];
        if (d > radius * 0.93) [r, g, b] = [34, 34, 34];
      }
      const i = y * (breite * 4 + 1) + 1 + x * 4;
      roh[i] = r;
      roh[i + 1] = g;
      roh[i + 2] = b;
      roh[i + 3] = 255;
    }
  }

  const kopf = Buffer.alloc(13);
  kopf.writeUInt32BE(breite, 0);
  kopf.writeUInt32BE(groesse, 4);
  kopf[8] = 8; // Bits pro Farbe
  kopf[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    stueck('IHDR', kopf),
    stueck('IDAT', deflateSync(roh)),
    stueck('IEND', Buffer.alloc(0)),
  ]);
}

function stueck(typ, daten) {
  const laenge = Buffer.alloc(4);
  laenge.writeUInt32BE(daten.length);
  const typUndDaten = Buffer.concat([Buffer.from(typ), daten]);
  const pruef = Buffer.alloc(4);
  pruef.writeUInt32BE(crc32(typUndDaten));
  return Buffer.concat([laenge, typUndDaten, pruef]);
}

function crc32(buf) {
  let c = ~0;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

writeFileSync('public/icon-192.png', png(192));
writeFileSync('public/icon-512.png', png(512));
writeFileSync('public/apple-touch-icon.png', png(180));
console.log('Icons gemalt ✅');
