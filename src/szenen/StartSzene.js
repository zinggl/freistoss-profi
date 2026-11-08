// Der Startbildschirm: Rasen, Logo mit Titel und «Tippen zum Starten».
// Geheimtipp: 3 Sekunden aufs Logo drücken öffnet die Werkstatt.
import Phaser from 'phaser';
import { wert, beiAenderung } from '../werkstatt/werte.js';
import { werkstattWiederOeffnenFallsNoetig } from '../werkstatt/werkstatt.js';
import { zeichneRasen } from '../rasen.js';
import { langDrueckenFuerWerkstatt } from '../langDruecken.js';
import { szeneMerken, gemerkteSzene } from './szeneMerken.js';

let ersterStart = true;

export class StartSzene extends Phaser.Scene {
  constructor() {
    super('Start');
  }

  create() {
    // Nach einem Neuladen wieder dorthin, wo man war
    if (ersterStart) {
      ersterStart = false;
      if (gemerkteSzene() === 'Spiel') {
        this.scene.start('Spiel');
        return;
      }
    }
    szeneMerken('Start');

    this.rasen = this.add.graphics();
    this.logo = this.baueLogo();
    this.hinweis = this.add
      .text(0, 0, 'Tippen zum Starten', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '40px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setShadow(0, 3, 'rgba(0,0,0,0.35)', 6);

    // «Tippen zum Starten» pulsiert leicht
    this.tweens.add({ targets: this.hinweis, alpha: 0.4, duration: 900, yoyo: true, repeat: -1 });

    this.anordnen();
    this.scale.on('resize', this.anordnen, this);

    // Rasen neu malen, wenn die Farbe in der Werkstatt geändert wird
    const aufhoeren = beiAenderung((schluessel) => {
      if (schluessel === 'rasenfarbe') this.maleRasen();
    });
    this.events.once('shutdown', () => {
      aufhoeren();
      this.scale.off('resize', this.anordnen, this);
    });

    langDrueckenFuerWerkstatt(this, this.logoFlaeche, this.ring, { radius: 60 });

    // Irgendwo tippen (nicht aufs Logo) startet das Spiel
    this.input.on('pointerup', (zeiger, getroffen) => {
      if (getroffen.includes(this.logoFlaeche)) return;
      if (document.querySelector('.werkstatt')) return;
      this.scene.start('Spiel');
    });

    werkstattWiederOeffnenFallsNoetig();
  }

  baueLogo() {
    const logo = this.add.container(0, 0);
    // Ein einfacher Fussball als Logo
    const ball = this.add.graphics();
    ball.fillStyle(0xffffff).fillCircle(0, 0, 46);
    ball.lineStyle(4, 0x222222).strokeCircle(0, 0, 46);
    ball.fillStyle(0x222222).fillPoints(fuenfeck(0, 0, 16), true);
    for (let i = 0; i < 5; i++) {
      const w = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      ball.fillPoints(fuenfeck(Math.cos(w) * 38, Math.sin(w) * 38, 9, w + Math.PI), true);
    }
    ball.setPosition(0, -70);

    const titel = this.add
      .text(0, 40, 'Freistoss-Profi', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '84px',
        fontStyle: '900',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setShadow(0, 5, 'rgba(0,0,0,0.4)', 10);

    // Der Ring zeigt an, wie lange man schon drückt
    this.ring = this.add.graphics();
    this.ring.setPosition(0, -70);

    logo.add([this.ring, ball, titel]);

    // Unsichtbare Fläche über dem Logo, die auf Drücken reagiert
    this.logoFlaeche = this.add.zone(0, -10, 620, 260).setInteractive();
    logo.add(this.logoFlaeche);
    return logo;
  }

  anordnen() {
    const { width, height } = this.scale;
    this.maleRasen();
    this.logo.setPosition(width / 2, height * 0.42);
    this.hinweis.setPosition(width / 2, height * 0.8);
  }

  maleRasen() {
    const { width, height } = this.scale;
    zeichneRasen(this.rasen, width, height, wert('rasenfarbe'));
  }
}

// Punkte für ein Fünfeck (für das Ballmuster)
function fuenfeck(x, y, r, drehung = -Math.PI / 2) {
  const punkte = [];
  for (let i = 0; i < 5; i++) {
    const w = drehung + (i * 2 * Math.PI) / 5;
    punkte.push(new Phaser.Math.Vector2(x + Math.cos(w) * r, y + Math.sin(w) * r));
  }
  return punkte;
}
