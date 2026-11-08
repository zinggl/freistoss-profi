// Die Schwierigkeitsstufen. Je schwerer, desto schneller der Ball, desto mehr Wind,
// desto schneller muss man wischen und desto ungenauer wird der Schuss.
// Alle Zahlen kommen aus der Werkstatt.
import { wert } from './werkstatt/werte.js';

export const STUFEN = ['leicht', 'mittel', 'schwer', 'profi'];

export function aktuelleRegeln() {
  const name = wert('schwierigkeit');
  const n = Math.max(0, STUFEN.indexOf(name)); // leicht = 0, mittel = 1, schwer = 2, profi = 3
  return {
    name: name[0].toUpperCase() + name.slice(1),
    tempo: 1 + (n * wert('tempoProStufe')) / 100,
    wind: n * wert('windProStufe'),
    maxWischzeit: Math.max(0.2, wert('wischzeitLeicht') - n * wert('wischzeitProStufe')),
    streuung: wert('streuungLeicht') + n * wert('streuungProStufe'),
  };
}
