// Lange aufs Logo drücken öffnet die Werkstatt. Ein gelber Ring zeigt, wie lange noch.
// Kurz tippen kann etwas anderes machen (z. B. zurück zum Start).
import { werkstattOeffnen } from './werkstatt/werkstatt.js';

const DRUECKEN_MS = 3000;
const KURZ_MS = 500;

export function langDrueckenFuerWerkstatt(szene, flaeche, ring, { radius = 60, beiKurz } = {}) {
  let start = null;

  const stopp = (kurzErlaubt) => {
    const war = start;
    start = null;
    ring.clear();
    if (kurzErlaubt && war !== null && szene.time.now - war < KURZ_MS) beiKurz?.();
  };

  flaeche.on('pointerdown', () => (start = szene.time.now));
  flaeche.on('pointerup', () => stopp(true));
  flaeche.on('pointerout', () => stopp(false));
  szene.input.on('pointerup', (zeiger, getroffen) => {
    if (!getroffen.includes(flaeche)) stopp(false);
  });

  const zeichnen = () => {
    if (start === null) return;
    const anteil = Math.min((szene.time.now - start) / DRUECKEN_MS, 1);
    ring.clear();
    ring.lineStyle(8, 0xffd43b);
    ring.beginPath();
    ring.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + anteil * Math.PI * 2);
    ring.strokePath();
    if (anteil >= 1) {
      stopp(false);
      try {
        navigator.vibrate?.(50);
      } catch {
        /* nicht alle Geräte können vibrieren */
      }
      werkstattOeffnen();
    }
  };
  szene.events.on('update', zeichnen);
  szene.events.once('shutdown', () => szene.events.off('update', zeichnen));

  // Gibt zurück, ob gerade gedrückt wird
  return () => start !== null;
}
