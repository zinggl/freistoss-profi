// Der Startbildschirm: Rasen, Logo mit Titel und «Tippen zum Starten».
// Geheimtipp: 3 Sekunden aufs Logo drücken öffnet die Werkstatt.
import Phaser from 'phaser';
import { wert, setzeWert, beiAenderung } from '../werkstatt/werte.js';
import { werkstattWiederOeffnenFallsNoetig } from '../werkstatt/werkstatt.js';
import { zeichneRasen } from '../rasen.js';
import { langDrueckenFuerWerkstatt } from '../langDruecken.js';
import { szeneMerken, gemerkteSzene } from './szeneMerken.js';
import { STUFEN } from '../schwierigkeit.js';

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
      .text(0, 0, 'Was willst du spielen?', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '34px',
        fontStyle: '700',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setShadow(0, 3, 'rgba(0,0,0,0.35)', 6);

    // Drei Knöpfe: nur schiessen, nur Torwart, beides abwechselnd
    this.knoepfe = [
      this.baueKnopf('⚽', 'Schiessen', 'nur schiessen'),
      this.baueKnopf('🧤', 'Torwart', 'nur Torwart'),
      this.baueKnopf('⚽🧤', 'Beides', 'abwechselnd'),
    ];
    this.stufenWahl = this.baueStufenWahl();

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


    werkstattWiederOeffnenFallsNoetig();
  }

  // Schwierigkeit schnell wählen: ◀ Stufe ▶
  baueStufenWahl() {
    const c = this.add.container(0, 0);
    const schrift = { fontFamily: 'system-ui, -apple-system, sans-serif', fontStyle: '800', color: '#ffffff' };
    const hg = this.add.graphics();
    hg.fillStyle(0x000000, 0.45).fillRoundedRect(-300, -38, 600, 76, 38);
    const name = this.add.text(0, 0, '', { ...schrift, fontSize: '32px' }).setOrigin(0.5);
    const zeigen = () => {
      const n = Math.max(0, STUFEN.indexOf(wert('schwierigkeit')));
      const s = STUFEN[n];
      name.setText(`Stufe ${n + 1}/${STUFEN.length}: ${s[0].toUpperCase() + s.slice(1)}`);
    };
    const pfeil = (zeichen, x, schritt) => {
      const t = this.add.text(x, 0, zeichen, { ...schrift, fontSize: '40px', color: '#ffd43b' }).setOrigin(0.5);
      const z = this.add.zone(x, 0, 90, 80).setInteractive();
      z.on('pointerup', () => {
        const n = Math.max(0, STUFEN.indexOf(wert('schwierigkeit')));
        const neu = Math.min(STUFEN.length - 1, Math.max(0, n + schritt));
        setzeWert('schwierigkeit', STUFEN[neu]); // wird gemerkt
        zeigen();
        this.tweens.add({ targets: t, scale: 1.3, duration: 90, yoyo: true });
      });
      return [t, z];
    };
    c.add([hg, name, ...pfeil('◀', -255, -1), ...pfeil('▶', 255, 1)]);
    zeigen();
    return c;
  }

  // Ein grosser Knopf: Symbol oben, Name unten. Tippen = diesen Modus spielen.
  baueKnopf(symbol, name, modus) {
    const k = this.add.container(0, 0);
    const aktiv = wert('spielModus') === modus;
    const hg = this.add.graphics();
    hg.fillStyle(aktiv ? 0xffd43b : 0x000000, aktiv ? 1 : 0.45).fillRoundedRect(-120, -80, 240, 160, 26);
    hg.lineStyle(5, 0xffffff, 0.9).strokeRoundedRect(-120, -80, 240, 160, 26);
    const s = this.add.text(0, -24, symbol, { fontSize: '58px' }).setOrigin(0.5);
    const t = this.add
      .text(0, 46, name, { fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: '32px', fontStyle: '800', color: aktiv ? '#1a1a1a' : '#ffffff' })
      .setOrigin(0.5);
    const flaeche = this.add.zone(0, 0, 240, 160).setInteractive();
    k.add([hg, s, t, flaeche]);
    flaeche.on('pointerdown', () => this.tweens.add({ targets: k, scale: 0.92, duration: 80, yoyo: true }));
    flaeche.on('pointerup', () => {
      if (document.querySelector('.werkstatt')) return;
      setzeWert('spielModus', modus); // wird gemerkt
      this.scene.start('Spiel');
    });
    return k;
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
    this.logo.setPosition(width / 2, height * 0.25);
    this.hinweis.setPosition(width / 2, height * 0.47);
    this.knoepfe.forEach((k, i) => k.setPosition(width / 2 + (i - 1) * 280, height * 0.65));
    this.stufenWahl.setPosition(width / 2, height * 0.89);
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
