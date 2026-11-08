// Merkt sich, in welcher Szene man ist. So landet man nach einem Neuladen
// (z. B. nach «Speichern» in der Werkstatt) wieder am gleichen Ort.
const SCHLUESSEL = 'aktuelle-szene';

export function szeneMerken(name) {
  try {
    sessionStorage.setItem(SCHLUESSEL, name);
  } catch {
    /* egal */
  }
}

export function gemerkteSzene() {
  try {
    return sessionStorage.getItem(SCHLUESSEL);
  } catch {
    return null;
  }
}
