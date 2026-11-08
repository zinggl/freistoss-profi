// Der Spieler, den man sein will. Jeder schiesst anders:
//   kraft        > 1 = schnellerer Schuss
//   kurve        > 1 = mehr Effet
//   genauigkeit  < 1 = genauer (weniger Streuung)
// Die Profile stehen in config/spieler.json, die Ländertrikots in config/trikots.json.
// «Wie stark sich die Spieler unterscheiden» in der Werkstatt macht die Unterschiede
// grösser (2) oder schaltet sie ab (0).
import profile from './config/spieler.json';
import trikots from './config/trikots.json';
import { wert } from './werkstatt/werte.js';

export function aktuellerSpieler() {
  const name = wert('spieler');
  const p = profile[name] ?? Object.values(profile)[0];
  const staerke = wert('spielerUnterschied');
  const mischen = (w) => 1 + (w - 1) * staerke;
  return {
    name,
    nummer: p.nummer,
    spezial: p.spezial,
    land: p.land,
    rueckenName: p.rueckenName,
    haut: p.haut,
    haare: p.haare,
    trikot: trikots[p.land],
    linksfuss: p.fuss === 'links',
    kraft: Math.max(0.3, mischen(p.kraft)),
    kurve: Math.max(0, mischen(p.kurve)),
    genauigkeit: Math.max(0.1, mischen(p.genauigkeit)),
  };
}
