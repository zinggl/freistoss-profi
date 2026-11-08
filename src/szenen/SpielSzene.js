// Platzhalter fürs Spielfeld. Hier kommt in Modul 1 der Ball dazu.
import Phaser from 'phaser';
import { wert } from '../werkstatt/werte.js';
import { zeichneRasen } from '../rasen.js';

export class SpielSzene extends Phaser.Scene {
  constructor() {
    super('Spiel');
  }

  create() {
    const { width, height } = this.scale;
    zeichneRasen(this.add.graphics(), width, height, wert('rasenfarbe'));

    this.add
      .text(width / 2, height / 2, '⚽ Hier kommt Modul 1: Ball wischen', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '44px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 + 80, 'Tippen = zurück', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '28px',
        color: '#ffffffaa',
      })
      .setOrigin(0.5);

    this.input.once('pointerup', () => this.scene.start('Start'));
  }
}
