// Hier startet das Spiel.
import Phaser from 'phaser';
import './stil.css';
import { StartSzene } from './szenen/StartSzene.js';
import { SpielSzene } from './szenen/SpielSzene.js';

const spiel = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'spiel',
  transparent: true, // die 3D-Welt liegt dahinter
  scale: {
    // EXPAND: Das Spiel füllt den ganzen Bildschirm, egal ob iPad oder iPhone
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1200,
    height: 800,
  },
  physics: {
    default: 'matter',
    matter: { gravity: { y: 0 }, debug: false },
  },
  scene: [StartSzene, SpielSzene],
});

// Nur zum Testen am Mac: das Spiel in der Konsole erreichbar machen
if (import.meta.env.DEV) window.spiel = spiel;
