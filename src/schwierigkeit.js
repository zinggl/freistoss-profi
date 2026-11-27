// Die Schwierigkeitsstufen. Je schwerer, desto schneller der Ball, desto kürzer die Wischzeit,
// desto grösser die Mauer, desto mehr Wind und desto besser der Torwart.
// Alle Zahlen kommen aus der Werkstatt.
import { wert } from './werkstatt/werte.js';

export const STUFEN = ['anfänger', 'leicht', 'mittel', 'schwer', 'profi', 'champion', 'weltklasse', 'superstar', 'legende', 'unmöglich'];
const SCHWER = STUFEN.indexOf('schwer');

export function aktuelleRegeln() {
  const name = wert('schwierigkeit');
  const n = Math.max(0, STUFEN.indexOf(name)); // anfänger = 0 … unmöglich = 9

  // Torwart: ab welcher Stufe? Und wie viele Stufen darüber sind wir schon?
  const torwartAb = STUFEN.indexOf(wert('torwartAb')); // «nie» = -1
  const torwartDa = torwartAb >= 0 && n >= torwartAb;
  const besser = torwartDa ? n - torwartAb : 0; // jede Stufe darüber: besserer Torwart

  return {
    name: name[0].toUpperCase() + name.slice(1),
    nummer: n,
    tempo: 1 + (n * wert('tempoProStufe')) / 100,
    // Wind erst ab «schwer» – vorher fliegt der Ball (fast) genau zum Strich-Ende
    wind: Math.max(0, n - SCHWER + 1) * wert('windProStufe'),
    maxWischzeit: Math.max(0.35, wert('wischzeitAnfaenger') - n * wert('wischzeitProStufe')),
    mauerSpieler: Math.min(6, Math.round(wert('mauerSpieler') + n * wert('mauerProStufe'))),
    torwart: torwartDa
      ? {
          reaktion: wert('torwartReaktion') * Math.pow(0.85, besser),
          reichweite: wert('torwartReichweite') * Math.pow(1.08, besser),
          tempo: wert('torwartTempo') * Math.pow(1.12, besser),
        }
      : null,
  };
}
