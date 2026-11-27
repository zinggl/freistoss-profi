// Die 3D-Welt: Hier wird das Stadion mit echtem Licht und Schatten gezeichnet (Three.js).
// Phaser liegt durchsichtig darüber und zeigt Strich, Punkte und Texte.
//
// Die Welt hat die gleichen Koordinaten wie die Spiel-Logik (in Metern):
//   x = links/rechts, y = Höhe, z = Abstand von der Torlinie (Tor bei z = 0)
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { baueRasen } from './platz.js';
import { baueStadion } from './stadion3d.js';
import { baueTor } from './tor3d.js';
import { Ball3D } from './ball3d.js';
import { gelenkeAusAchse } from './figur3d.js';
import { Mensch3D } from './mensch3d.js';
import { Feier3D } from './feier3d.js';
import { wert } from '../werkstatt/werte.js';

let welt = null;

// Es gibt nur eine 3D-Welt – beim ersten Mal wird sie gebaut
export function holeWelt3d() {
  if (!welt) welt = new Welt3D();
  return welt;
}

class Welt3D {
  constructor() {
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.82;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = 'welt3d';
    document.body.prepend(renderer.domElement);
    this.renderer = renderer;

    const szene = new THREE.Scene();
    this.szene = szene;
    this.kamera = new THREE.PerspectiveCamera(40, 1, 0.2, 900);

    // Himmel mit Sonne
    const himmel = new Sky();
    himmel.scale.setScalar(4000);
    const u = himmel.material.uniforms;
    u.turbidity.value = 4;
    u.rayleigh.value = 1.2;
    u.mieCoefficient.value = 0.004;
    u.mieDirectionalG.value = 0.8;
    const sonne = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(52), THREE.MathUtils.degToRad(-140));
    u.sunPosition.value.copy(sonne);
    szene.add(himmel);

    // Umgebungslicht aus dem Himmel (macht Farben und Glanz natürlich)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const himmelSzene = new THREE.Scene();
    himmelSzene.add(himmel.clone());
    szene.environment = pmrem.fromScene(himmelSzene).texture;
    szene.environmentIntensity = 0.35;

    szene.fog = new THREE.Fog(0xcfe3f2, 180, 520);

    // Sonne: wirft die Schatten
    const licht = new THREE.DirectionalLight(0xfff1d6, 3.2);
    licht.position.copy(sonne).multiplyScalar(80);
    licht.castShadow = true;
    licht.shadow.mapSize.set(2048, 2048);
    const sc = licht.shadow.camera;
    sc.left = -30;
    sc.right = 30;
    sc.top = 30;
    sc.bottom = -30;
    sc.near = 1;
    sc.far = 260;
    licht.shadow.bias = -0.0004;
    licht.shadow.normalBias = 0.02;
    szene.add(licht);
    szene.add(licht.target);
    this.licht = licht;
    this.sonne = sonne;
    szene.add(new THREE.HemisphereLight(0xcfe6ff, 0x2f5a22, 0.35));

    // Platz, Stadion, Tor, Ball
    this.rasen = baueRasen(szene, wert('rasenfarbe'));
    this.stadion = baueStadion(szene);
    this.tor = baueTor(szene);
    // Das Tor auf der anderen Seite vom Spielfeld (105 m weiter, schaut zu uns)
    const fernesTor = new THREE.Group();
    baueTor(fernesTor);
    fernesTor.position.z = 105;
    fernesTor.rotation.y = Math.PI;
    szene.add(fernesTor);
    this.ball = new Ball3D(szene);

    this.schuetze = new Mensch3D(szene);
    this.feier = new Feier3D(szene);
    this.mauer = [];
    this.torwart = null;

    window.addEventListener('resize', () => this.groesse());
    this.zeigen(false);
  }

  // Kamera steht im Tor (Torwart-Modus): Netzdach ausblenden.
  // augen = true: Kamera im Kopf vom Torwart → seinen Körper verstecken, nur Handschuhe zeigen.
  torwartSicht(an, augen = false) {
    // Tor und Netz bleiben immer sichtbar (sieht echter aus)
    this.torwartAugen = an && augen;
    if (!this.handschuhe) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.6 });
      const akzent = new THREE.MeshStandardMaterial({ color: 0xe03131, roughness: 0.6 });
      this.handschuhe = [0, 1].map(() => {
        const g = new THREE.Group();
        const hand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.17, 0.06), mat);
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.04, 0.065), akzent);
        band.position.y = -0.07;
        const daumen = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.05), mat);
        daumen.position.set(0.07, -0.02, 0);
        g.add(hand, band, daumen);
        this.szene.add(g);
        return g;
      });
    }
    for (const h of this.handschuhe) h.visible = this.torwartAugen;
  }

  zeigen(an) {
    this.renderer.domElement.style.display = an ? 'block' : 'none';
    if (an) this.groesse();
  }

  groesse() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  rasenfarbe(farbe) {
    this.rasen.farbe(farbe);
  }

  anzeigetafel(punkte, text) {
    this.stadion.anzeigetafel(punkte, text);
  }

  // Unsere Kamera-Rechnung (welt/kamera.js) auf die 3D-Kamera übertragen.
  // Das Tor steht nicht in der Bildmitte, sondern weiter oben (cy) – dafür verschieben wir
  // den Bildausschnitt (setViewOffset). So passen Strich und 3D-Bild genau zusammen.
  kameraSync(k, breite, hoehe) {
    const kam = this.kamera;
    kam.position.set(k.pos.x, k.pos.y, k.pos.z);
    kam.up.set(0, 1, 0);
    kam.lookAt(k.pos.x + k.vor.x, k.pos.y + k.vor.y, k.pos.z + k.vor.z);
    const vollHoehe = 2 * Math.max(k.cy, hoehe - k.cy);
    const verschiebung = vollHoehe / 2 - k.cy;
    kam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(vollHoehe / 2 / k.f));
    kam.aspect = breite / vollHoehe;
    kam.setViewOffset(breite, vollHoehe, 0, verschiebung, breite, hoehe);
    kam.updateProjectionMatrix();

    // Schatten dort, wo gespielt wird: zwischen Ball und Tor
    const mitte = new THREE.Vector3(k.pos.x * 0.45, 0, k.pos.z * 0.45);
    this.licht.target.position.copy(mitte);
    this.licht.position.copy(mitte).addScaledVector(this.sonne, 80);
    const weite = Math.max(22, Math.hypot(k.pos.x, k.pos.z) * 0.62);
    const sc = this.licht.shadow.camera;
    sc.left = -weite;
    sc.right = weite;
    sc.top = weite;
    sc.bottom = -weite;
    sc.updateProjectionMatrix();
  }

  // Neuer Freistoss: Mauer, Torwart und Schütze aufstellen
  // mauerKit: Trikot der Mauer (sonst Gegner-Farbe). torwartName: Name auf dem Torwart-Rücken.
  freistossAufbauen({ mauer, torwart, spieler, mauerKit = null, torwartName = '' }) {
    this.mauerKit = mauerKit;
    // Mauer: so viele Figuren wie Spieler
    while (this.mauer.length > mauer.spieler.length) this.mauer.pop().entfernen();
    while (this.mauer.length < mauer.spieler.length) this.mauer.push(new Mensch3D(this.szene));
    this.mauer.forEach((f, i) => {
      const haut = ['#e0ac69', '#c68642', '#8d5524', '#f1c27d'][i % 4];
      const nummer = [4, 5, 6, 8, 3, 2][i % 6];
      if (mauerKit) f.aussehen({ ...mauerKit, nummer, haut, name: '' });
      else f.aussehen({ trikot: wert('mauerFarbe'), hose: '#ffffff', stutzen: wert('mauerFarbe'), nummer, haut });
    });

    // Torwart
    if (torwart && !this.torwart) this.torwart = new Mensch3D(this.szene);
    if (!torwart && this.torwart) {
      this.torwart.entfernen();
      this.torwart = null;
    }
    this.torwart?.aussehen({ trikot: wert('torwartFarbe'), hose: '#1b1b1b', stutzen: wert('torwartFarbe'), handschuhe: '#f8f9fa', nummer: 1, name: torwartName });

    // Dein Spieler im Ländertrikot
    const kit = spieler.trikot;
    this.schuetze.aussehen({
      trikot: kit.trikot,
      streifen: kit.streifen,
      hose: kit.hose,
      stutzen: kit.stutzen,
      schuhe: kit.schuhe,
      schrift: kit.schrift,
      name: spieler.rueckenName,
      nummer: spieler.nummer,
      haut: spieler.haut,
      haare: spieler.haare,
      frisur: spieler.frisur ?? 'kurz',
    });
    this.ball.zuruecksetzen();
  }

  // Jedes Bild: alle bewegten Dinge an ihren Platz
  // Die Fans jubeln ein paar Sekunden
  jubelKurz() {
    this.stadion.jubel(true);
    clearTimeout(this.jubelUhr);
    this.jubelUhr = setTimeout(() => !this.feier.aktiv && this.stadion.jubel(false), 3500);
  }

  aktualisieren({ ball, mauer, torwart, schuetze }, dt = 1 / 60) {
    this.stadion.update(dt);
    this.ball.setze(ball.pos, wert('ballfarbe'));
    this.schuetze.setze(schuetze.gelenke());

    mauer.spieler.forEach((s, i) => {
      const f = this.mauer[i];
      if (!f) return;
      if (!this.mauerKit) f.farbe(wert('mauerFarbe'));
      const { fuss, kopf } = mauer.figur(s);
      f.setze(gelenkeAusAchse(fuss, kopf, mauer.blick(), { haendeVorne: true }));
    });

    if (torwart && this.torwart) {
      this.torwart.farbe(wert('torwartFarbe'));
      const { fuss, kopf } = torwart.figur();
      // Der Torwart schaut immer zum Ball (bzw. zum Schützen am Ball)
      const blick = { x: ball.pos.x - kopf.x, y: 0, z: Math.max(1, ball.pos.z - kopf.z) };
      const j = gelenkeAusAchse(fuss, kopf, blick, { armeHoch: true });
      this.torwart.setze(j);
      this.torwart.wurzel.visible = !this.torwartAugen && !this.feier.aktiv;
      if (this.torwartAugen) {
        // Handschuhe vor den Augen (unten links und rechts im Bild), Handflächen nach vorne
        const k = this.kamera;
        const vor = new THREE.Vector3(0, 0, -1).applyQuaternion(k.quaternion);
        const rechts = new THREE.Vector3(1, 0, 0).applyQuaternion(k.quaternion);
        const oben = new THREE.Vector3(0, 1, 0).applyQuaternion(k.quaternion);
        const atmen = Math.sin(performance.now() / 400) * 0.01;
        this.handschuhe.forEach((g, i) => {
          const seite = i === 0 ? -1 : 1;
          g.position.copy(k.position).addScaledVector(vor, 0.8).addScaledVector(rechts, seite * 0.36).addScaledVector(oben, -0.3 + atmen);
          g.quaternion.copy(k.quaternion);
          g.rotateZ(-seite * 0.3);
          g.scale.set(seite * 0.75, 0.75, 0.75);
        });
      }
    }
  }

  // ---------- Siegesfeier mit dem Weltpokal ----------

  feierStarten() {
    this.feier.starten();
    this.ball.mesh.visible = false;
    for (const f of this.mauer) f.wurzel.visible = false;
    if (this.torwart) this.torwart.wurzel.visible = false;
    this.stadion.jubel(true);
    this.stadion.anzeigetafel('🏆', 'WELTMEISTER!');
    // Licht und Schatten auf den Feierplatz richten
    this.licht.target.position.set(0, 0, 13);
    this.licht.position.set(0, 0, 13).addScaledVector(this.sonne, 80);
  }

  feierUpdate(dt) {
    const j = this.feier.update(dt, this.kamera);
    if (j) this.schuetze.setze(j);
    this.stadion.update?.(dt);
  }

  feierBeenden(punkte) {
    this.feier.beenden();
    this.ball.mesh.visible = true;
    for (const f of this.mauer) f.wurzel.visible = true;
    if (this.torwart) this.torwart.wurzel.visible = true;
    this.stadion.jubel(false);
    this.stadion.anzeigetafel(punkte);
  }

  render() {
    this.renderer.render(this.szene, this.kamera);
  }
}
