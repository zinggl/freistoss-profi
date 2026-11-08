// Alle Spielwerte aus der Werkstatt.
// Die Datei werkstatt.json beschreibt jeden Wert: Name, Typ und aktueller Wert.
// Das Spiel liest Werte mit wert('rasenfarbe') und hört mit beiAenderung() auf Änderungen.
//
// Wichtig: Was man in der Werkstatt ändert, merkt sich das Gerät (localStorage),
// auch ohne «Speichern». Sonst springt z. B. die Stufe nach jedem Neuladen zurück.
// «Speichern» schreibt die Werte in werkstatt.json, «Zurücksetzen» vergisst die Änderungen.
import standard from '../config/werkstatt.json';

const SPEICHER = 'werkstatt-aenderungen';

// Eine Kopie, damit wir die Werte im Spiel ändern können
const einstellungen = structuredClone(standard);
const zuhoerer = new Set();
let aenderungen = laden();

// Gemerkte Änderungen von diesem Gerät übernehmen (nur wenn sie noch passen)
for (const [schluessel, w] of Object.entries(aenderungen)) {
  if (passt(einstellungen[schluessel], w)) einstellungen[schluessel].wert = w;
  else delete aenderungen[schluessel];
}

export function alleEinstellungen() {
  return einstellungen;
}

export function wert(schluessel) {
  return einstellungen[schluessel]?.wert;
}

export function setzeWert(schluessel, neuerWert) {
  if (!einstellungen[schluessel]) return;
  einstellungen[schluessel].wert = neuerWert;
  if (neuerWert === standard[schluessel].wert) delete aenderungen[schluessel];
  else aenderungen[schluessel] = neuerWert;
  merken();
  zuhoerer.forEach((f) => f(schluessel, neuerWert));
}

// Zurück zu den Werten, die in werkstatt.json stehen
export function zuruecksetzen() {
  for (const schluessel of Object.keys(standard)) {
    setzeWert(schluessel, standard[schluessel].wert);
  }
  aenderungen = {};
  merken();
}

// Nach «Speichern»: Die Werte stehen jetzt in der Datei, das Gerät muss sie nicht mehr extra merken
export function aenderungenGespeichert() {
  aenderungen = {};
  merken();
}

// Gibt eine Funktion zurück, die das Zuhören wieder beendet
export function beiAenderung(funktion) {
  zuhoerer.add(funktion);
  return () => zuhoerer.delete(funktion);
}

function passt(e, w) {
  if (!e) return false;
  if (e.typ === 'farbe') return typeof w === 'string' && /^#[0-9a-f]{6}$/i.test(w);
  if (e.typ === 'zahl') return typeof w === 'number' && Number.isFinite(w);
  if (e.typ === 'schalter') return typeof w === 'boolean';
  if (e.typ === 'auswahl') return e.optionen.includes(w);
  return false;
}

function laden() {
  try {
    return JSON.parse(localStorage.getItem(SPEICHER)) || {};
  } catch {
    return {};
  }
}

function merken() {
  try {
    localStorage.setItem(SPEICHER, JSON.stringify(aenderungen));
  } catch {
    /* privater Modus: dann halt nicht */
  }
}
