// Der Spielstand: Punkte und Weltpokale bleiben gespeichert – auch wenn die Seite neu lädt,
// man zum Startbildschirm geht oder die App schliesst. (Gespeichert im Gerät, localStorage.)
const SCHLUESSEL = 'spielstand';

export function spielstandLaden() {
  try {
    const s = JSON.parse(localStorage.getItem(SCHLUESSEL));
    if (s && Number.isFinite(s.punkte)) return { punkte: s.punkte, pokale: s.pokale ?? 0, naechsterPokal: s.naechsterPokal ?? null };
  } catch {
    /* nichts gespeichert */
  }
  return { punkte: 0, pokale: 0, naechsterPokal: null };
}

export function spielstandSpeichern({ punkte, pokale, naechsterPokal }) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify({ punkte, pokale, naechsterPokal }));
  } catch {
    /* privater Modus: dann halt nicht */
  }
}
