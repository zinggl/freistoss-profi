// Ein echter 3D-Mensch (Modell «Universal Base Characters» von Quaternius, CC0).
// Das Modell hat ein Skelett mit 65 Knochen. Wir drehen die Knochen so, dass sie zu unseren
// Gelenken zeigen (Hüfte → Knie → Knöchel → Zehen, Schulter → Ellbogen → Hand, Hals → Kopf).
// So machen die echten Menschen genau die Bewegungen vom Anlauf, Schuss, Mauer-Sprung und Hechtsprung.
//
// Das Trikot wird direkt auf den Körper gemalt (Shader): Je nach Höhe am Körper ist es
// Schuh, Stutzen, Haut (Knie), Hose, Trikot (mit Streifen, Name und Nummer hinten) oder Haut.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skelettKlonen } from 'three/addons/utils/SkeletonUtils.js';

const ORDNER = import.meta.env.BASE_URL + 'figuren/';
const HAUT_VORLAGE = new THREE.Color('#e2b59a'); // so hell ist die Haut-Textur ungefähr

let vorlage = null;
function ladeVorlage() {
  if (!vorlage) {
    const lader = new GLTFLoader();
    vorlage = Promise.all([
      lader.loadAsync(ORDNER + 'mensch.gltf'),
      lader.loadAsync(ORDNER + 'frisur_kurz.gltf'),
      lader.loadAsync(ORDNER + 'frisur_scheitel.gltf'),
    ]).then(([koerper, kurz, scheitel]) => ({ koerper: koerper.scene, frisuren: { kurz: kurz.scene, scheitel: scheitel.scene } }));
  }
  return vorlage;
}
ladeVorlage(); // gleich beim Start im Hintergrund laden

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const dq = new THREE.Quaternion();

export class Mensch3D {
  constructor(szene) {
    this.szene = szene;
    this.wurzel = new THREE.Group();
    szene.add(this.wurzel);
    this.bereit = false;
    this.weg = false;
    this.uniforms = {
      uTrikot: { value: new THREE.Color('#ffffff') },
      uStreifen: { value: new THREE.Vector4(0, 0, 0, 0) },
      uHose: { value: new THREE.Color('#111111') },
      uStutzen: { value: new THREE.Color('#ffffff') },
      uSchuhe: { value: new THREE.Color('#111111') },
      uHaut: { value: new THREE.Vector3(1, 1, 1) },
      uHandschuhe: { value: new THREE.Vector4(0, 0, 0, 0) },
      uRuecken: { value: null },
      uHatRuecken: { value: 0 },
    };
    ladeVorlage().then((v) => this.bauen(v));
  }

  bauen(v) {
    if (this.weg) return;
    const modell = skelettKlonen(v.koerper);
    this.wurzel.add(modell);
    this.knochen = {};
    modell.traverse((o) => {
      if (o.isBone) this.knochen[o.name] = o;
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false; // das Skelett bewegt die Figur weit weg von ihrer Grundform
      }
    });
    // Körper: Material mit aufgemaltem Trikot
    const koerper = modell.getObjectByName('SuperHero_Male');
    koerper.material = this.trikotMaterial(koerper.material);
    // Augenbrauen in Haarfarbe
    const brauen = modell.getObjectByName('Eyebrows');
    if (brauen) {
      brauen.material = brauen.material.clone();
      this.brauen = brauen.material;
    }

    // Grundstellung merken (T-Pose)
    this.grund = {};
    for (const [name, k] of Object.entries(this.knochen)) this.grund[name] = k.quaternion.clone();
    modell.updateMatrixWorld(true);
    this.beckenGrund = this.knochen.pelvis.getWorldPosition(new THREE.Vector3());

    // Frisuren am Kopf-Knochen festmachen (sie liegen in der Grundstellung schon am Kopf)
    const kopf = this.knochen.Head;
    const zurueck = kopf.matrixWorld.clone().invert();
    this.frisuren = {};
    for (const [name, szene] of Object.entries(v.frisuren)) {
      const f = szene.clone(true);
      f.traverse((o) => {
        if (o.isMesh) {
          o.material = o.material.clone();
          o.castShadow = true;
          this.haarMaterial = this.haarMaterial ?? [];
          this.haarMaterial.push(o.material);
        }
      });
      f.applyMatrix4(zurueck);
      f.visible = false;
      kopf.add(f);
      this.frisuren[name] = f;
    }

    this.bereit = true;
    if (this.aussehenDaten) this.aussehen(this.aussehenDaten);
    if (this.letzteGelenke) this.setze(this.letzteGelenke);
  }

  trikotMaterial(original) {
    const mat = original.clone();
    mat.normalScale = new THREE.Vector2(0.6, 0.6);
    const u = this.uniforms;
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGrund;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrund = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vGrund;
uniform vec3 uTrikot; uniform vec4 uStreifen; uniform vec3 uHose; uniform vec3 uStutzen;
uniform vec3 uSchuhe; uniform vec3 uHaut; uniform vec4 uHandschuhe;
uniform sampler2D uRuecken; uniform float uHatRuecken;`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
{
  // Wo am Körper sind wir? (Grundstellung: T-Pose, Füsse bei y = 0, Blick nach +z)
  float y = vGrund.y;
  float ax = abs(vGrund.x);
  bool arm = ax > 0.25 && y > 1.15;
  vec3 farbe = diffuseColor.rgb * uHaut; // Haut
  if (arm) {
    if (ax < 0.43) farbe = uTrikot;                              // kurze Ärmel
    else if (uHandschuhe.w > 0.5 && ax > 0.70) farbe = uHandschuhe.rgb; // Torwart-Handschuhe
  } else if (y < 0.11) {
    farbe = uSchuhe;
  } else if (y < 0.46) {
    farbe = uStutzen;
  } else if (y < 0.63) {
    // Knie: Haut
  } else if (y < 1.0) {
    farbe = uHose;
  } else if (y < 1.5 || (y < 1.62 && ax > 0.085)) {
    // Trikot: bis über die Schultern, nur der Hals bleibt frei
    farbe = uTrikot;
    if (uStreifen.w > 0.5 && fract((vGrund.x + 1.0) / 0.1) < 0.5) farbe = uStreifen.rgb;
    // Rücken: Name und Nummer
    if (uHatRuecken > 0.5 && vGrund.z < -0.04 && ax < 0.22) {
      vec2 uvR = vec2(0.5 - vGrund.x / 0.42, (y - 1.02) / 0.46);
      vec4 druck = texture2D(uRuecken, uvR);
      farbe = mix(farbe, druck.rgb, druck.a);
    }
  }
  diffuseColor.rgb = farbe;
}`,
        );
    };
    mat.customProgramCacheKey = () => 'trikot-auf-haut';
    return mat;
  }

  // Farben, Trikot, Name und Nummer
  aussehen(a) {
    this.aussehenDaten = a;
    const u = this.uniforms;
    u.uTrikot.value.set(a.trikot);
    u.uHose.value.set(a.hose);
    u.uStutzen.value.set(a.stutzen);
    u.uSchuhe.value.set(a.schuhe ?? '#111111');
    if (a.streifen) {
      const c = new THREE.Color(a.streifen);
      u.uStreifen.value.set(c.r, c.g, c.b, 1);
    } else u.uStreifen.value.set(0, 0, 0, 0);
    const haut = new THREE.Color(a.haut ?? '#e0ac69');
    u.uHaut.value.set(haut.r / HAUT_VORLAGE.r, haut.g / HAUT_VORLAGE.g, haut.b / HAUT_VORLAGE.b);
    if (a.handschuhe) {
      const c = new THREE.Color(a.handschuhe);
      u.uHandschuhe.value.set(c.r, c.g, c.b, 1);
    } else u.uHandschuhe.value.set(0, 0, 0, 0);
    if (a.name || a.nummer !== undefined) {
      u.uRuecken.value?.dispose();
      u.uRuecken.value = rueckenTextur(a.name ?? '', a.nummer ?? '', a.schrift ?? '#ffffff');
      u.uHatRuecken.value = a.name ? 1 : 0;
    }
    this.trikotFarbe = a.trikot;
    if (!this.bereit) return;
    const haare = new THREE.Color(a.haare ?? '#2a1d12').multiplyScalar(2.2);
    for (const m of this.haarMaterial ?? []) m.color.copy(haare);
    this.brauen?.color.copy(haare);
    const frisur = a.frisur ?? 'kurz';
    for (const [name, f] of Object.entries(this.frisuren)) f.visible = name === frisur;
  }

  // Trikotfarbe live ändern (aus der Werkstatt)
  farbe(neu) {
    if (neu === this.trikotFarbe || !this.aussehenDaten) return;
    this.trikotFarbe = neu;
    this.uniforms.uTrikot.value.set(neu);
    this.uniforms.uStutzen.value.set(neu);
  }

  // Die Knochen zu unseren Gelenken drehen
  setze(j) {
    this.letzteGelenke = j;
    if (!this.bereit) return;
    const V = (p) => new THREE.Vector3(p.x, p.y, p.z);
    const k = this.knochen;
    for (const [name, q] of Object.entries(this.grund)) k[name].quaternion.copy(q);

    // 1. Ganze Figur: oben = Hüfte → Schultern, vorne = Blick
    const huefte = V(j.huefteL).add(V(j.huefteR)).multiplyScalar(0.5);
    const schultern = V(j.schulterL).add(V(j.schulterR)).multiplyScalar(0.5);
    const oben = schultern.clone().sub(huefte).normalize();
    const vorne = V(j.blick).addScaledVector(oben, -V(j.blick).dot(oben)).normalize();
    const rechtsHand = new THREE.Vector3().crossVectors(oben, vorne);
    this.wurzel.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rechtsHand, oben, vorne));
    this.wurzel.position.copy(huefte).sub(this.beckenGrund.clone().applyQuaternion(this.wurzel.quaternion));
    this.wurzel.updateMatrixWorld(true);

    // 2. Wirbelsäule und Kopf
    zielen(k.spine_01, k.neck_01, V(j.nacken));
    zielen(k.neck_01, k.Head, V(j.nacken).lerp(V(j.kopf), 0.35));

    // 3. Beine und Arme
    for (const [s, x] of [
      ['L', 'l'],
      ['R', 'r'],
    ]) {
      zielen(k['thigh_' + x], k['calf_' + x], V(j['knie' + s]));
      zielen(k['calf_' + x], k['foot_' + x], V(j['knoechel' + s]));
      zielen(k['foot_' + x], k['ball_' + x], V(j['zehe' + s]));
      zielen(k['upperarm_' + x], k['lowerarm_' + x], V(j['ellbogen' + s]));
      zielen(k['lowerarm_' + x], k['hand_' + x], V(j['hand' + s]));
    }
  }

  entfernen() {
    this.weg = true;
    this.szene.remove(this.wurzel);
    this.uniforms.uRuecken.value?.dispose();
  }
}

// Dreht einen Knochen so, dass sein Kind-Knochen in Richtung «ziel» zeigt.
function zielen(knochen, kind, ziel) {
  if (!knochen || !kind) return;
  const a = knochen.getWorldPosition(v1);
  const b = kind.getWorldPosition(v2);
  const ist = b.sub(a).normalize();
  const soll = ziel.clone().sub(a).normalize();
  if (soll.lengthSq() < 1e-6) return;
  dq.setFromUnitVectors(ist, soll);
  const welt = knochen.getWorldQuaternion(q1).premultiply(dq);
  const eltern = knochen.parent.getWorldQuaternion(q2).invert();
  knochen.quaternion.copy(eltern.multiply(welt));
  knochen.updateMatrixWorld(true);
}

// Name und Nummer für den Rücken (durchsichtiger Hintergrund)
function rueckenTextur(name, nummer, schrift) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);
  g.fillStyle = schrift;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (name) {
    g.font = '800 64px system-ui, -apple-system, sans-serif';
    const passt = Math.min(1, 440 / g.measureText(name).width);
    g.save();
    g.translate(256, 70);
    g.scale(passt, 1);
    g.fillText(name, 0, 0);
    g.restore();
  }
  if (nummer !== '') {
    g.font = '900 280px system-ui, -apple-system, sans-serif';
    g.fillText(String(nummer), 256, 300);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
