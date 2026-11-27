// Das Spielfeld: Freistoss aus Spielersicht.
// Ablauf (du schiesst):  bereit → wischt → wartet (Countdown) → anlauf → fliegt → vorbei
// Ablauf (du hältst):     gegnerWartet → anlauf → fliegt → vorbei   (Torwart mit Schieber + SPRINGEN)
// Danach wird abgewechselt, wenn der Torwart-Modus in der Werkstatt eingeschaltet ist.
import Phaser from 'phaser';
import { wert, beiAenderung } from '../werkstatt/werte.js';
import { werkstattWiederOeffnenFallsNoetig } from '../werkstatt/werkstatt.js';
import { Kamera } from '../welt/kamera.js';
import { holeWelt3d } from '../welt3d/welt3d.js';
import { Ball } from '../ball.js';
import { Wischen } from '../wischen.js';
import { berechneSchuss } from '../schuss.js';
import { aktuelleRegeln } from '../schwierigkeit.js';
import { langDrueckenFuerWerkstatt } from '../langDruecken.js';
import { szeneMerken } from './szeneMerken.js';
import { bewerteTor } from '../punkte.js';
import { Mauer } from '../mauer.js';
import { Torwart } from '../torwart.js';
import { aktuellerSpieler } from '../spieler.js';
import { Schuetze } from '../schuetze.js';
import { spielstandLaden, spielstandSpeichern } from '../spielstand.js';
import { gegnerSpieler, gegnerSchuss } from '../gegner.js';

const SCHRIFT = 'system-ui, -apple-system, sans-serif';

export class SpielSzene extends Phaser.Scene {
  constructor() {
    super('Spiel');
  }

  create() {
    szeneMerken('Spiel');
    this.kamera = new Kamera();
    this.ball = new Ball();
    this.wischen = new Wischen();

    // Die echte 3D-Welt liegt hinter dem (durchsichtigen) Phaser-Bild.
    // Phaser zeigt nur noch Strich, Countdown, Punkte und Texte.
    this.welt3d = holeWelt3d();
    this.welt3d.zeigen(true);
    this.schuetze = new Schuetze(); // dein Spieler im Ländertrikot (oder der Computer-Gegner)
    // Spielmodus aus der Werkstatt: abwechselnd, nur schiessen oder nur Torwart
    this.modus = wert('spielModus') === 'nur Torwart' ? 'halten' : 'schiessen';
    this.schieberWert = 0;
    this.input.addPointer(2); // Schieber und SPRINGEN gleichzeitig drücken
    this.strich = this.add.graphics().setDepth(4);
    this.countdown = this.add.graphics().setDepth(4);

    this.hudBauen();
    this.eingabeEinrichten();

    // Farbe vom Rasen geändert? Stadion neu malen.
    const aufhoeren = beiAenderung((schluessel) => {
      if (schluessel === 'rasenfarbe') this.welt3d.rasenfarbe(wert('rasenfarbe'));
      if (schluessel === 'schwierigkeit' || schluessel === 'spieler') this.hudAktualisieren();
      if (schluessel === 'spieler' && this.zustand === 'bereit') {
        this.schuetze.spielerSetzen(aktuellerSpieler());
        this.welt3dAufstellen();
      }
      if (schluessel === 'mauerSpieler' || schluessel === 'mauerProStufe') this.welt3dAufstellen();
    });
    this.scale.on('resize', this.groesseGeaendert, this);
    this.events.once('shutdown', () => {
      this.welt3d.zeigen(false);
      aufhoeren();
      this.scale.off('resize', this.groesseGeaendert, this);
    });

    this.ersterSchuss = true;
    // Punkte und Pokale vom letzten Mal weiterführen
    const stand = spielstandLaden();
    this.punkte = stand.punkte;
    this.pokale = stand.pokale;
    this.naechsterPokal = stand.naechsterPokal ?? (Math.floor(this.punkte / wert('punkteFuerPokal')) + 1) * wert('punkteFuerPokal');
    this.punkteAnzeigen();
    this.neuerFreistoss();
    werkstattWiederOeffnenFallsNoetig();
  }

  // ---------- Freistoss ----------

  neuerFreistoss() {
    this.ort = zufallsOrt();
    this.ball.hinlegen(this.ort);
    this.regeln = aktuelleRegeln();
    // Wind: zufällige Richtung, zufällige Stärke (bis zum Maximum der Stufe)
    this.wind = this.regeln.wind * (0.5 + Math.random() * 0.5) * (Math.random() < 0.5 ? -1 : 1);
    this.torGezaehlt = false;
    this.ereignisGemeldet = false;
    this.mauer = new Mauer(this.ort, this.regeln.mauerSpieler);
    if (this.modus === 'halten') {
      // Du bist im Tor, der Computer schiesst
      this.torwart = new Torwart(this.ort, { reaktion: 0, reichweite: wert('meinTorwartReichweite'), tempo: wert('meinTorwartTempo') }, { manuell: true });
      this.gegner = gegnerSpieler(this.regeln, aktuellerSpieler().name); // je nach Stufe ein Amateur oder ein Star
      this.blickZiel = null;
      this.schuetze.aufstellen(this.ort, this.gegner);
      this.zustand = 'gegnerWartet';
      this.warteRest = 2.8;
      this.schieberSetzenWert(0);
    } else {
      // Du schiesst; Torwart je nach Stufe
      this.torwart = this.regeln.torwart ? new Torwart(this.ort, this.regeln.torwart) : null;
      this.schuetze.aufstellen(this.ort, aktuellerSpieler());
      this.zustand = 'bereit';
    }
    this.ball.hindernisse = [this.mauer, this.torwart].filter(Boolean);
    this.wischen.leeren(this.strich);
    this.strich.setDepth(4); // beim Wischen liegt der Strich zuoberst
    this.countdown.clear();
    this.steuerungZeigen(this.modus === 'halten');
    this.weltNeuMalen();
    this.hudAktualisieren();
    // Meldungen im Torwart-Modus etwas tiefer, damit sie den Schützen nicht verdecken
    this.meldung.setY(this.scale.height * (this.modus === 'halten' ? 0.74 : 0.55));
    if (this.modus === 'halten') this.melden('🧤 Du bist im Tor!\nSchieber = links/rechts · ⬆️ hoch · ⬇️ flach');
  }

  // Nächste Runde: abwechselnd schiessen und halten
  naechsteRunde() {
    const spielModus = wert('spielModus');
    if (spielModus === 'nur schiessen') this.modus = 'schiessen';
    else if (spielModus === 'nur Torwart') this.modus = 'halten';
    else this.modus = this.modus === 'schiessen' ? 'halten' : 'schiessen';
    this.neuerFreistoss();
  }

  weltNeuMalen() {
    const { width, height } = this.scale;
    if (this.modus === 'halten') this.torwartKamera(1);
    else this.kamera.ausrichten(this.ort, width, height);
    this.welt3d.kameraSync(this.kamera, width, height);
    this.welt3d.torwartSicht(this.modus === 'halten', false);
    this.welt3dAufstellen();
  }

  welt3dAufstellen() {
    const ich = aktuellerSpieler();
    if (this.modus === 'halten') {
      // Gegner schiesst, die Mauer ist DEIN Team (im Ländertrikot), du bist der Torwart
      this.welt3d.freistossAufbauen({ mauer: this.mauer, torwart: this.torwart, spieler: this.gegner, mauerKit: { ...ich.trikot }, torwartName: ich.rueckenName });
    } else {
      this.welt3d.freistossAufbauen({ mauer: this.mauer, torwart: this.torwart, spieler: ich });
    }
  }

  groesseGeaendert() {
    this.weltNeuMalen();
    this.hudAnordnen();
  }

  abschiessen() {
    const { height } = this.scale;
    const schuss = berechneSchuss({
      wisch: this.wisch,
      punkte: this.wischen.punkte,
      kamera: this.kamera,
      ballPos: this.ball.pos,
      regeln: this.regeln,
      wind: this.wind,
      bildschirmHoehe: height,
      bildschirmBreite: this.scale.width,
      mauer: this.mauer,
    });
    this.ball.fuehren(schuss.bahn);
    this.kurvenSchuss = schuss.kurvenSchuss;
    this.mauer.springen();
    this.torwart?.schussErkannt(this.ball);
    this.zustand = 'fliegt';
    this.flugZeit = 0;
    this.countdown.clear();
    // Der Strich bleibt stehen, damit man sieht, wie der Ball ihm folgt –
    // aber hinter dem Ball und etwas durchsichtig, sonst verdeckt er ihn.
    this.strich.setDepth(2.95);
    this.wischen.zeichne(this.strich, wert('strichfarbe'), 0.7, true);
  }

  vorbei() {
    this.zustand = 'vorbei';
    // Jetzt verblasst der Strich
    this.tweens.addCounter({
      from: 0.7,
      to: 0,
      duration: 500,
      onUpdate: (t) => this.wischen.zeichne(this.strich, wert('strichfarbe'), t.getValue(), true),
    });
    // Nach einem Tor bleibt der Ball länger im Netz liegen
    this.time.delayedCall(this.torGezaehlt ? 2600 : 1000, () => {
      // kurz abblenden, dann neuer Ort
      this.tweens.add({
        targets: this.blende,
        alpha: 1,
        duration: 200,
        yoyo: true,
        onYoyo: () => (this.pokalFaellig ? this.feierStarten() : this.naechsteRunde()),
      });
    });
  }

  // ---------- Eingabe ----------

  eingabeEinrichten() {
    this.input.on('pointerdown', (zeiger, getroffen) => {
      if (this.zustand === 'feier') {
        if (this.feierZeit > 3 && !document.querySelector('.werkstatt')) this.feierBeenden();
        return;
      }
      if (this.zustand !== 'bereit' || getroffen.length > 0 || document.querySelector('.werkstatt')) return;
      const b = this.ball.aufBildschirm(this.kamera);
      if (!b) return;
      // Man muss beim Ball anfangen zu wischen
      const fangRadius = Math.max(80, b.radius * 3);
      if (Math.hypot(zeiger.x - b.x, zeiger.y - b.y) > fangRadius) {
        this.melden('Fang beim Ball an zu wischen ⚽');
        return;
      }
      this.zustand = 'wischt';
      this.wischen.start(zeiger.x, zeiger.y, this.time.now);
    });

    this.input.on('pointermove', (zeiger) => {
      if (this.zustand !== 'wischt') return;
      this.wischen.bewegen(zeiger.x, zeiger.y, this.time.now);
      this.wischen.zeichne(this.strich, wert('strichfarbe'));
    });

    const loslassen = (zeiger) => {
      if (this.zustand !== 'wischt') return;
      this.wischen.bewegen(zeiger.x, zeiger.y, this.time.now);
      const wisch = this.wischen.auswerten(this.scale.height, this.regeln.maxWischzeit);
      if (!wisch.ok) {
        this.melden(wisch.grund);
        this.wischen.leeren(this.strich);
        this.zustand = 'bereit';
        return;
      }
      this.wisch = wisch;
      this.wischen.zeichne(this.strich, wert('strichfarbe'));
      this.zustand = 'wartet';
      this.warteGesamt = wert('wartezeit');
      this.warteRest = this.warteGesamt;
      if (this.ersterSchuss) {
        this.ersterSchuss = false;
        this.tweens.add({ targets: this.hinweis, alpha: 0, duration: 400 });
      }
    };
    this.input.on('pointerup', loslassen);
    this.input.on('pointerupoutside', loslassen);
  }

  // ---------- Jede Bildschirm-Aktualisierung ----------

  update(zeit, delta) {
    const dt = Math.min(delta / 1000, 0.05);

    if (this.zustand === 'feier') {
      this.feierZeit += dt;
      if (this.feierZeit > 3 && !this.weiterText.visible) {
        this.weiterText.setVisible(true).setAlpha(0);
        this.tweens.add({ targets: this.weiterText, alpha: 1, duration: 500 });
      }
      this.welt3d.feierUpdate(dt);
      this.welt3d.render();
      return;
    }

    if (this.modus === 'halten' && this.torwart) this.torwart.zielX = this.schieberWert * 3.3 * this.seitenVorzeichen();
    this.mauer.update(dt);
    this.schuetze.update(dt);
    this.torwart?.update(dt);

    if (this.zustand === 'gegnerWartet') {
      this.warteRest -= dt;
      if (this.warteRest <= 0) {
        this.zustand = 'anlauf';
        this.schuetze.anlaufen(() => this.gegnerSchiesst());
      }
    } else if (this.zustand === 'wartet') {
      this.warteRest -= dt;
      this.countdownZeichnen();
      if (this.warteRest <= 0) {
        // Anlauf! Der Ball fliegt, wenn der Fuss ihn trifft.
        this.zustand = 'anlauf';
        this.countdown.clear();
        this.schuetze.anlaufen(() => this.abschiessen());
      }
    } else if (this.zustand === 'fliegt') {
      this.ball.update(dt);
      this.flugZeit += dt;
      if (this.modus === 'halten') {
        this.torwartRundePruefen();
      } else {
        if (this.ball.imTor && !this.torGezaehlt) this.torJubel();
        if (!this.ereignisGemeldet && this.ball.gehalten) {
          this.ereignisGemeldet = true;
          this.melden('Gehalten! 🧤 Der Torwart war schneller.');
        } else if (!this.ereignisGemeldet && this.ball.mauerTreffer) {
          this.ereignisGemeldet = true;
          this.melden('In die Mauer! 🧱');
        }
      }
      if (this.ball.fertig || this.flugZeit > 6) {
        if (this.modus === 'halten' && !this.ereignisGemeldet) this.melden('Daneben! Glück gehabt 😅');
        this.vorbei();
      }
    } else if (this.zustand === 'vorbei') {
      this.ball.update(dt);
    }

    // Torwart-Modus: Kamera folgt jedes Bild den Augen vom Torwart
    if (this.modus === 'halten' && this.torwart) {
      this.torwartKamera(Math.min(1, dt * 5));
      this.welt3d.kameraSync(this.kamera, this.scale.width, this.scale.height);
    }

    // 3D-Welt: alles an seinen Platz und zeichnen (Vorne/Hinten macht die 3D-Grafik selbst)
    this.welt3d.aktualisieren({ ball: this.ball, mauer: this.mauer, torwart: this.torwart, schuetze: this.schuetze }, dt);
    this.welt3d.render();
  }

  // ---------- Du bist im Tor ----------

  gegnerSchiesst() {
    const schuss = gegnerSchuss(this.ball.pos, this.regeln, this.wind, this.gegner, this.mauer);
    this.ball.schiessen(schuss.v, schuss.seitwaerts);
    this.mauer.springen();
    this.zustand = 'fliegt';
    this.flugZeit = 0;
  }

  torwartRundePruefen() {
    if (this.ereignisGemeldet) return;
    if (this.ball.gehalten) {
      // Parade! Punkte für dich
      this.ereignisGemeldet = true;
      const p = wert('punkteParade');
      this.punkte += p;
      this.punkteAnzeigen();
      if (this.punkte >= this.naechsterPokal) this.pokalFaellig = true;
      this.speichern();
      this.welt3d.anzeigetafel(this.punkte, 'PARADE!');
      this.welt3d.jubelKurz();
      this.tweens.add({ targets: this.punkteText, scale: 1.4, duration: 150, yoyo: true });
      this.grossAnzeigen(`🧤 PARADE!\n+${p} ${p === 1 ? 'Punkt' : 'Punkte'}`);
    } else if (this.ball.imTor) {
      this.ereignisGemeldet = true;
      this.torGezaehlt = true;
      this.grossAnzeigen('Gegentor 😬\nDen hältst du nächstes Mal!');
    } else if (this.ball.mauerTreffer) {
      this.ereignisGemeldet = true;
      this.melden('Deine Mauer hält! 🧱');
    }
  }

  // Kamera hinter dem Torwart, wie über seine Schulter: Sie steht auf der Linie Schütze → Torwart,
  // ein Stück hinter und über ihm. So ist der Torwart in der Mitte und der Schütze genau dahinter.
  // Vor dem Schuss schaut sie zum Schützen, danach zum Ball.
  torwartKamera(weich) {
    const { width, height } = this.scale;
    const tw = { x: this.torwart.x, z: 0.45 };
    let ziel;
    if (this.zustand === 'gegnerWartet' || this.zustand === 'anlauf') {
      const { ort } = this.schuetze.haltung();
      ziel = { x: (ort.x + this.ball.pos.x) / 2, y: 0.8, z: (ort.z + this.ball.pos.z) / 2 };
    } else {
      ziel = { x: this.ball.pos.x, y: Math.min(this.ball.pos.y, 3), z: Math.max(this.ball.pos.z, 2) };
    }
    if (!this.blickZiel || weich >= 1) this.blickZiel = { ...ziel };
    else for (const k of ['x', 'y', 'z']) this.blickZiel[k] += (ziel[k] - this.blickZiel[k]) * weich;

    // Richtung vom Torwart zum Ziel (waagrecht), Kamera dahinter
    const dx = this.blickZiel.x - tw.x;
    const dz = this.blickZiel.z - tw.z;
    const l = Math.hypot(dx, dz) || 1;
    const pos = { x: tw.x - (dx / l) * 3.6, y: 2.6, z: tw.z - (dz / l) * 3.6 };
    const blick = { x: tw.x + (dx / l) * 14, y: 0.9, z: tw.z + (dz / l) * 14 };
    this.kamera.hinterTorwart(pos, blick, width, height);
  }

  // Bildschirm-Rechts ist in der Welt links oder rechts? (Die Kamera schaut vom Tor aufs Feld.)
  seitenVorzeichen() {
    return Math.sign(this.kamera.rechts.x) || -1;
  }

  schieberSetzen(zeigerX) {
    this.schieberSetzenWert((zeigerX - this.schieber.x) / 170);
  }

  schieberSetzenWert(w) {
    this.schieberWert = Math.max(-1, Math.min(1, w));
    if (this.knauf) this.knauf.x = this.schieberWert * 170;
  }

  // art = 'hoch' (fliegende Parade) oder 'tief' (Hechten an den Boden)
  torwartSpringen(art) {
    if (this.modus !== 'halten' || !this.torwart) return;
    const v = this.schieberWert;
    const richtung = Math.abs(v) < 0.15 ? 0 : Math.sign(v) * this.seitenVorzeichen();
    this.torwart.springen(richtung, art);
    const knopf = art === 'hoch' ? this.hochKnopf : this.hechtKnopf;
    this.tweens.add({ targets: knopf, scale: 0.85, duration: 80, yoyo: true });
  }

  steuerungZeigen(an) {
    this.schieber?.setVisible(an);
    this.hochKnopf?.setVisible(an);
    this.hechtKnopf?.setVisible(an);
  }

  grossAnzeigen(text) {
    this.torText.setText(text);
    this.tweens.killTweensOf(this.torText);
    this.torText.setAlpha(1).setScale(0.3);
    this.tweens.add({ targets: this.torText, scale: 1, duration: 450, ease: 'Back.Out' });
    this.tweens.add({ targets: this.torText, alpha: 0, delay: 2200, duration: 400 });
  }

  torJubel() {
    this.torGezaehlt = true;
    const ergebnis = bewerteTor(this.ball.torPunkt, {
      kurvenSchuss: this.kurvenSchuss,
      entfernung: Math.hypot(this.ort.x, this.ort.z),
    });
    this.punkte += ergebnis.punkte;
    this.punkteAnzeigen();
    if (this.punkte >= this.naechsterPokal) this.pokalFaellig = true;
    this.speichern();
    this.welt3d.anzeigetafel(this.punkte, ergebnis.punkte >= 10 ? 'TRAUMTOR!' : 'TOOOR!');
    this.welt3d.jubelKurz();
    this.tweens.add({ targets: this.punkteText, scale: 1.4, duration: 150, yoyo: true });

    this.torText.setText(`⚽ ${ergebnis.text}\n+${ergebnis.punkte} ${ergebnis.punkte === 1 ? 'Punkt' : 'Punkte'}`);
    this.tweens.killTweensOf(this.torText);
    this.torText.setAlpha(1).setScale(0.3);
    this.tweens.add({ targets: this.torText, scale: 1, duration: 450, ease: 'Back.Out' });
    this.tweens.add({ targets: this.torText, alpha: 0, delay: 2200, duration: 400 });
  }

  speichern() {
    spielstandSpeichern({ punkte: this.punkte, pokale: this.pokale, naechsterPokal: this.naechsterPokal });
  }

  punkteAnzeigen() {
    const pokale = this.pokale > 0 ? `  🏆 ${this.pokale}` : '';
    this.punkteText.setText(`⭐ ${this.punkte} ${this.punkte === 1 ? 'Punkt' : 'Punkte'}${pokale}`);
  }

  // ---------- Siegesfeier: Weltpokal! ----------

  feierStarten() {
    this.zustand = 'feier';
    this.feierZeit = 0;
    this.pokale++;
    this.steuerungZeigen(false);
    this.wischen.leeren(this.strich);
    this.countdown.clear();
    for (const t of [this.hinweis, this.windText, this.stufeText, this.entfernungText, this.spielerText, this.torText]) t.setVisible(false);
    this.feierText.setText(`🏆 WELTMEISTER! 🏆\n${this.punkte} Punkte`).setVisible(true).setScale(0.3).setAlpha(1);
    this.tweens.add({ targets: this.feierText, scale: 1, duration: 700, ease: 'Back.Out' });
    this.punkteAnzeigen();
    this.welt3d.feierStarten();
  }

  feierBeenden() {
    this.pokalFaellig = false;
    this.naechsterPokal += wert('punkteFuerPokal');
    this.speichern();
    this.feierText.setVisible(false);
    this.weiterText.setVisible(false);
    for (const t of [this.hinweis, this.windText, this.stufeText, this.entfernungText, this.spielerText, this.torText]) t.setVisible(true);
    this.hinweis.setAlpha(0);
    this.welt3d.feierBeenden(this.punkte);
    this.naechsteRunde();
  }

  countdownZeichnen() {
    const b = this.ball.aufBildschirm(this.kamera);
    if (!b) return;
    const anteil = this.warteGesamt > 0 ? Math.max(0, this.warteRest / this.warteGesamt) : 0;
    const r = b.radius + 16;
    this.countdown.clear();
    this.countdown.lineStyle(7, 0xffffff, 0.35);
    this.countdown.strokeCircle(b.x, b.y, r);
    this.countdown.lineStyle(7, 0xffd43b, 1);
    this.countdown.beginPath();
    this.countdown.arc(b.x, b.y, r, -Math.PI / 2, -Math.PI / 2 + anteil * Math.PI * 2);
    this.countdown.strokePath();
  }

  // ---------- Anzeigen (HUD) ----------

  hudBauen() {
    const textStil = (groesse) => ({ fontFamily: SCHRIFT, fontSize: `${groesse}px`, color: '#ffffff', fontStyle: '700' });

    // Logo oben links: kurz tippen = zurück, 3 s drücken = Werkstatt
    this.logo = this.add.container(0, 0).setDepth(10);
    const ball = this.add.graphics();
    ball.fillStyle(0x000000, 0.25).fillCircle(0, 0, 30);
    ball.fillStyle(0xffffff).fillCircle(0, 0, 22);
    ball.fillStyle(0x222222).fillCircle(0, 0, 8);
    const ring = this.add.graphics();
    const flaeche = this.add.zone(0, 0, 80, 80).setInteractive();
    this.logo.add([ball, ring, flaeche]);
    langDrueckenFuerWerkstatt(this, flaeche, ring, { radius: 32, beiKurz: () => this.scene.start('Start') });

    this.punkteText = this.add
      .text(0, 0, '⭐ 0 Punkte', {
        ...textStil(30),
        color: '#ffd43b',
        backgroundColor: 'rgba(0,0,0,0.55)',
        padding: { x: 14, y: 8 },
      })
      .setOrigin(0, 0.5)
      .setDepth(10)
      .setShadow(0, 2, 'rgba(0,0,0,0.6)', 4);
    this.torText = this.add
      .text(0, 0, '', { ...textStil(72), color: '#ffd43b', align: 'center', stroke: '#1a1a1a', strokeThickness: 8 })
      .setOrigin(0.5)
      .setDepth(12)
      .setAlpha(0)
      .setShadow(0, 6, 'rgba(0,0,0,0.5)', 12);
    this.stufeText = this.add.text(0, 0, '', textStil(24)).setOrigin(1, 0).setDepth(10).setShadow(0, 2, 'rgba(0,0,0,0.5)', 4);
    this.entfernungText = this.add.text(0, 0, '', textStil(24)).setOrigin(1, 0).setDepth(10).setShadow(0, 2, 'rgba(0,0,0,0.5)', 4);
    this.spielerText = this.add
      .text(0, 0, '', { ...textStil(24), backgroundColor: 'rgba(0,0,0,0.45)', padding: { x: 12, y: 6 } })
      .setOrigin(0, 0)
      .setDepth(10);
    this.windText = this.add.text(0, 0, '', textStil(26)).setOrigin(0.5, 0).setDepth(10).setShadow(0, 2, 'rgba(0,0,0,0.5)', 4);
    this.hinweis = this.add
      .text(0, 0, 'Wisch über den Ball Richtung Tor!', textStil(30))
      .setOrigin(0.5, 1)
      .setDepth(10)
      .setShadow(0, 2, 'rgba(0,0,0,0.6)', 6);
    this.meldung = this.add
      .text(0, 0, '', { ...textStil(38), backgroundColor: 'rgba(0,0,0,0.45)', padding: { x: 18, y: 10 }, align: 'center' })
      .setOrigin(0.5)
      .setDepth(11)
      .setAlpha(0);

    this.feierText = this.add
      .text(0, 0, '', { ...textStil(60), color: '#ffd43b', align: 'center', stroke: '#1a1a1a', strokeThickness: 8 })
      .setOrigin(0.5)
      .setDepth(13)
      .setVisible(false)
      .setShadow(0, 6, 'rgba(0,0,0,0.5)', 14);
    this.weiterText = this.add
      .text(0, 0, 'Tippen zum Weiterspielen', { ...textStil(30), backgroundColor: 'rgba(0,0,0,0.5)', padding: { x: 16, y: 8 } })
      .setOrigin(0.5)
      .setDepth(13)
      .setVisible(false);
    // Torwart-Steuerung: Schieber (links/rechts) und SPRINGEN-Knopf
    this.schieber = this.add.container(0, 0).setDepth(14).setVisible(false);
    const bahn = this.add.graphics();
    bahn.fillStyle(0x000000, 0.45).fillRoundedRect(-205, -34, 410, 68, 34);
    bahn.fillStyle(0xffffff, 0.55).fillRoundedRect(-170, -5, 340, 10, 5);
    const pfeile = this.add.text(0, -52, '◀  links · rechts  ▶', { ...textStil(20) }).setOrigin(0.5).setAlpha(0.85);
    this.knauf = this.add.circle(0, 0, 30, 0xffd43b).setStrokeStyle(4, 0xffffff);
    const schieberFlaeche = this.add.zone(0, 0, 440, 110).setInteractive();
    this.schieber.add([bahn, pfeile, this.knauf, schieberFlaeche]);
    schieberFlaeche.on('pointerdown', (z) => {
      this.schieberZeiger = z.id;
      this.schieberSetzen(z.x);
    });
    this.input.on('pointermove', (z) => {
      if (z.id === this.schieberZeiger && z.isDown) this.schieberSetzen(z.x);
    });
    this.input.on('pointerup', (z) => {
      if (z.id === this.schieberZeiger) this.schieberZeiger = null;
    });

    // Zwei Knöpfe: HOCHSPRINGEN (fliegende Parade) und HECHTEN (flach an den Boden)
    const knopfBauen = (text, symbol, farbe, art) => {
      const k = this.add.container(0, 0).setDepth(14).setVisible(false);
      const kreis = this.add.circle(0, 0, 62, farbe).setStrokeStyle(6, 0xffffff);
      const zeichen = this.add.text(0, -16, symbol, { fontSize: '34px' }).setOrigin(0.5);
      const beschriftung = this.add.text(0, 26, text, { ...textStil(text.length > 8 ? 14 : 19) }).setOrigin(0.5);
      const flaeche = this.add.zone(0, 0, 140, 140).setInteractive();
      k.add([kreis, zeichen, beschriftung, flaeche]);
      flaeche.on('pointerdown', () => this.torwartSpringen(art));
      return k;
    };
    this.hochKnopf = knopfBauen('HOCHSPRINGEN', '⬆️', 0x1c7ed6, 'hoch');
    this.hechtKnopf = knopfBauen('HECHTEN', '⬇️', 0xe03131, 'tief');

    this.blende = this.add.rectangle(0, 0, 10, 10, 0x000000).setOrigin(0).setDepth(20).setAlpha(0);
    this.hudAnordnen();
  }

  hudAnordnen() {
    const { width, height } = this.scale;
    this.logo.setPosition(52, 52);
    this.punkteText.setPosition(100, 52);
    this.spielerText.setPosition(24, 96);
    this.torText.setPosition(width / 2, height * 0.64); // unter dem Tor, damit man den Ball im Netz sieht
    this.feierText.setPosition(width * 0.72, height * 0.2);
    this.weiterText.setPosition(width / 2, height * 0.9);
    this.stufeText.setPosition(width - 24, 22);
    this.entfernungText.setPosition(width - 24, 56);
    this.windText.setPosition(width / 2, 22);
    this.hinweis.setPosition(width / 2, height - 24);
    this.meldung.setPosition(width / 2, height * 0.55);
    this.blende.setSize(width, height);
    this.schieber.setPosition(250, height - 80);
    this.hochKnopf.setPosition(width - 250, height - 90);
    this.hechtKnopf.setPosition(width - 95, height - 90);
  }

  hudAktualisieren() {
    this.regeln = aktuelleRegeln();
    this.stufeText.setText(`Stufe: ${this.regeln.name}`);
    const spieler = aktuellerSpieler();
    if (this.modus === 'halten') {
      this.spielerText.setText(`🧤 Du bist im Tor – ${this.gegner?.name ?? 'der Gegner'} schiesst!`);
      this.hinweis.setAlpha(0);
    } else {
      this.spielerText.setText(`🎽 ${spieler.name} · ${spieler.nummer} · ${spieler.spezial}`);
      this.hinweis.setText('Wisch über den Ball Richtung Tor!').setAlpha(this.ersterSchuss ? 1 : 0);
    }
    this.entfernungText.setText(`📏 ${Math.round(Math.hypot(this.ort.x, this.ort.z))} m`);

    if (Math.abs(this.wind) < 0.05) {
      this.windText.setText('');
    } else {
      // Bläst der Wind auf dem Bildschirm nach links oder rechts?
      const nachRechts = this.wind * this.kamera.rechts.x > 0;
      const staerke = Math.min(3, Math.ceil(Math.abs(this.wind) / 1.2));
      const balken = '▮'.repeat(staerke) + '▯'.repeat(3 - staerke);
      this.windText.setText(`💨 Wind ${nachRechts ? '→' : '←'} ${balken}`);
    }
  }

  melden(text) {
    this.meldung.setText(text);
    this.tweens.killTweensOf(this.meldung);
    this.meldung.setAlpha(1);
    this.tweens.add({ targets: this.meldung, alpha: 0, delay: 1200, duration: 500 });
  }
}

// Zufälliger Freistoss-Ort: 17–38 m vom Tor, von ganz links bis ganz rechts,
// aber immer ausserhalb vom Strafraum und innerhalb vom Spielfeld.
// Damit es nicht zweimal fast gleich ist, muss der neue Ort ein Stück weg vom alten sein.
let letzterOrt = null;
function zufallsOrt() {
  for (let versuch = 0; versuch < 200; versuch++) {
    const abstand = 17 + Math.random() * 21;
    const winkel = ((Math.random() * 2 - 1) * 68 * Math.PI) / 180;
    const x = Math.sin(winkel) * abstand;
    const z = Math.cos(winkel) * abstand;
    const imStrafraum = z < 17.5 && Math.abs(x) < 21;
    const imFeld = Math.abs(x) < 32 && z > 3;
    const zuNah = letzterOrt && Math.hypot(x - letzterOrt.x, z - letzterOrt.z) < 6;
    if (!imStrafraum && imFeld && !zuNah) return (letzterOrt = { x, z });
  }
  return (letzterOrt = { x: 0, z: 22 });
}
