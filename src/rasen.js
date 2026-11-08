// Malt den Rasen mit hellen und dunklen Streifen, wie frisch gemäht.
import Phaser from 'phaser';

const STREIFEN = 10; // so viele Streifen über die ganze Breite

export function zeichneRasen(grafik, breite, hoehe, farbeText) {
  const grundfarbe = Phaser.Display.Color.HexStringToColor(farbeText);
  const hell = grundfarbe.clone().lighten(6).color;
  const dunkel = grundfarbe.color;
  const streifenBreite = breite / STREIFEN;

  grafik.clear();
  for (let i = 0; i < STREIFEN; i++) {
    grafik.fillStyle(i % 2 === 0 ? dunkel : hell);
    grafik.fillRect(Math.floor(i * streifenBreite), 0, Math.ceil(streifenBreite) + 1, hoehe);
  }
  document.body.style.backgroundColor = farbeText;
}
