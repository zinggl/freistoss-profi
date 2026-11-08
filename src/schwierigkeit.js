// Die Schwierigkeitsstufen. Je schwerer, desto schneller der Ball, desto mehr Wind,
// desto schneller muss man wischen, desto ungenauer wird der Schuss,
// desto grösser die Mauer und desto besser der Torwart.
// Alle Zahlen kommen aus der Werkstatt.
import { wert } from './werkstatt/werte.js';

export const STUFEN = ['leicht', 'mittel', 'schwer', 'profi'];

export function aktuelleRegeln() {
  const name = wert('schwierigkeit');
  const n = Math.max(0, STUFEN.indexOf(name)); // leicht = 0, mittel = 1, schwer = 2, profi = 3

  // Torwart: ab welcher Stufe? Und wie viele Stufen darüber sind wir schon?
  const torwartAb = STUFEN.indexOf(wert('torwartAb')); // «nie» = -1
  const torwartDa = torwartAb >= 0 && n >= torwartAb;
  const besser = torwartDa ? n - torwartAb : 0; // jede Stufe darüber: besserer Torwart

  return {
    name: name[0].toUpperCase() + name.slice(1),
    nummer: n,
    tempo: 1 + (n * wert('tempoProStufe')) / 100,
    wind: Math.max(0, n - 1) * wert('windProStufe'), // Wind erst ab «schwer» – vorher fliegt der Ball genau zum Strich-Ende
    maxWischzeit: Math.max(0.2, wert('wischzeitLeicht') - n * wert('wischzeitProStufe')),
    streuung: wert('streuungLeicht') + n * wert('streuungProStufe'),
    mauerSpieler: Math.round(wert('mauerSpieler') + n * wert('mauerProStufe')),
    torwart: torwartDa
      ? {
          reaktion: wert('torwartReaktion') * Math.pow(0.8, besser),
          reichweite: wert('torwartReichweite') * Math.pow(1.12, besser),
          tempo: wert('torwartTempo') * Math.pow(1.15, besser),
        }
      : null,
  };
}
