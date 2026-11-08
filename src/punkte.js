// Punkte für ein Tor – so wie Matteo es erfunden hat:
//   10 Punkte = schönes Tor: Lattenkreuz, unten ins Eck, Kurven-Tor oder Weitschuss
//    5 Punkte = normales Tor: nicht in der Mitte
//    1 Punkt  = ganz simples Tor: mitten aufs Tor
import { TOR } from './welt/tor.js';
import { wert } from './werkstatt/werte.js';

export function bewerteTor({ x, y }, { kurvenSchuss, entfernung }) {
  const eck = wert('eckGroesse');
  const imEck = Math.abs(x) > TOR.halbeBreite - eck;
  const schoen = wert('punkteSchoen');

  if (imEck && y > TOR.hoehe - eck * 0.8) return { punkte: schoen, text: 'LATTENKREUZ! 🎯' };
  if (imEck && y < eck * 0.6) return { punkte: schoen, text: 'Unten ins Eck! 🎯' };
  if (kurvenSchuss) return { punkte: schoen, text: 'Was für eine Kurve! 🌀' };
  if (entfernung >= wert('weitschussAb')) return { punkte: schoen, text: 'Weitschuss-Hammer! 💥' };

  const mitte = Math.abs(x) < 1.5 && y < 1.6;
  if (mitte) return { punkte: wert('punkteEinfach'), text: 'Tor!' };
  return { punkte: wert('punkteNormal'), text: 'Schönes Tor!' };
}
