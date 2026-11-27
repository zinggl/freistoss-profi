// Das Stadion rundherum: drei Tribünen mit zwei Rängen voller Zuschauer, Dächer,
// Flutlichtmasten, LED-Werbebanden und ein Videowürfel mit dem Punktestand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Gemeinsame Werte für alle Fans: Zeit und «Jubel» (0 = ruhig, 1 = alle springen)
const FANS = { uZeit: { value: 0 }, uJubel: { value: 0 } };

const BETON = new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.9 });
const SITZE = new THREE.MeshStandardMaterial({ color: 0x2c3a52, roughness: 0.8 });
const DACH = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
const STAHL = new THREE.MeshStandardMaterial({ color: 0x5a6068, roughness: 0.5, metalness: 0.6 });

// Querschnitt einer Tribüne (lokal: z = weg vom Platz, y = hoch)
const UNTEN = { y1: 1.3, z1: 1.0, y2: 11, z2: 19 };
const OBEN = { y1: 14, z1: 21, y2: 26, z2: 37 };

export function baueStadion(szene) {
  const zufall = zufallMitSaat(7);
  // Hinter dem Tor, links, rechts (gegenüber ist hinter der Kamera)
  baueTribuene(szene, { laenge: 112, ort: [0, -12], drehung: Math.PI, zufall, fanBlock: true });
  baueTribuene(szene, { laenge: 134, ort: [-47, 52], drehung: -Math.PI / 2, zufall });
  baueTribuene(szene, { laenge: 134, ort: [47, 52], drehung: Math.PI / 2, zufall });
  // Tribüne gegenüber (hinter dem anderen Tor) – etwas weniger dicht, damit das iPad flüssig bleibt
  baueTribuene(szene, { laenge: 112, ort: [0, 117], drehung: 0, zufall, abstand: 1.0 });
  baueEcke(szene, -47, -12);
  baueEcke(szene, 47, -12);
  baueEcke(szene, -47, 117, 1);
  baueEcke(szene, 47, 117, 1);

  baueBanden(szene);
  for (const [x, z] of [
    [-58, -24],
    [58, -24],
    [-58, 118],
    [58, 118],
  ]) baueFlutlicht(szene, x, z);
  baueEckfahnen(szene);
  baueTrainerbaenke(szene);
  let jubelZiel = 0;
  return {
    anzeigetafel: baueAnzeigetafel(szene),
    jubel(an) {
      jubelZiel = an ? 1 : 0;
    },
    update(dt) {
      FANS.uZeit.value += dt;
      // weich ein- und ausblenden
      FANS.uJubel.value += (jubelZiel - FANS.uJubel.value) * Math.min(1, dt * 3);
    },
  };
}

function baueTribuene(szene, { laenge, ort, drehung, zufall, fanBlock = false, abstand = 0.78 }) {
  const g = new THREE.Group();
  g.position.set(ort[0], 0, ort[1]);
  g.rotation.y = drehung;
  szene.add(g);

  // Vorderwand und Ränge (schräge Platten)
  g.add(kasten(laenge, 1.3, 0.4, 0, 0.65, 0.8, BETON));
  for (const rang of [UNTEN, OBEN]) {
    const dy = rang.y2 - rang.y1;
    const dz = rang.z2 - rang.z1;
    const schraeg = Math.hypot(dy, dz);
    const platte = new THREE.Mesh(new THREE.BoxGeometry(laenge, 0.5, schraeg), SITZE);
    platte.position.set(0, (rang.y1 + rang.y2) / 2 - 0.3, (rang.z1 + rang.z2) / 2);
    platte.rotation.x = -Math.atan2(dy, dz);
    g.add(platte);
    // Sitzreihen-Stufen als feine helle Linien
    const stufen = Math.round(schraeg / 0.85);
    const linienMat = new THREE.MeshStandardMaterial({ color: 0x3e4f6e, roughness: 0.8 });
    for (let i = 0; i <= stufen; i++) {
      const a = i / stufen;
      g.add(kasten(laenge, 0.06, 0.15, 0, rang.y1 + dy * a, rang.z1 + dz * a, linienMat));
    }
  }
  // Zwischengeschoss mit Logen-Fenstern
  g.add(kasten(laenge, OBEN.y1 - UNTEN.y2 + 0.5, 0.6, 0, (UNTEN.y2 + OBEN.y1) / 2, UNTEN.z2 + 1.2, BETON));
  const glas = new THREE.MeshStandardMaterial({ color: 0x8fb3cc, roughness: 0.1, metalness: 0.7, emissive: 0x0b1a26 });
  g.add(kasten(laenge - 2, 1.6, 0.1, 0, (UNTEN.y2 + OBEN.y1) / 2 + 0.2, UNTEN.z2 + 0.85, glas));
  // Rückwand
  g.add(kasten(laenge, 30, 0.6, 0, 15, OBEN.z2 + 1.5, BETON));

  // Dach mit Stützen und leichtem Schatten auf den Rängen
  const dach = kasten(laenge + 4, 0.5, 34, 0, 31, OBEN.z2 - 14, DACH);
  dach.rotation.x = -0.06;
  g.add(dach);
  for (let x = -laenge / 2; x <= laenge / 2; x += laenge / 6) {
    g.add(kasten(0.5, 31, 0.5, x, 15.5, OBEN.z2 + 1, STAHL));
  }
  // Lichtband unter der Dachkante
  const lichtband = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6dd, emissiveIntensity: 0.8 });
  g.add(kasten(laenge, 0.3, 0.3, 0, 30.2, OBEN.z2 - 30.5, lichtband));

  // ---------- Zuschauer: kleine Menschen (Beine, Hose, Trikot, Arme, Kopf) ----------
  const plaetze = [];
  for (const rang of [UNTEN, OBEN]) {
    const dy = rang.y2 - rang.y1;
    const dz = rang.z2 - rang.z1;
    const reihen = Math.round(Math.hypot(dy, dz) / 0.85);
    for (let r = 0; r < reihen; r++) {
      const a = (r + 0.5) / reihen;
      for (let x = -laenge / 2 + 0.4; x < laenge / 2; x += abstand) {
        if (zufall() < 0.12) continue; // ein paar leere Plätze
        plaetze.push({ x: x + (zufall() - 0.5) * 0.25, y: rang.y1 + dy * a, z: rang.z1 + dz * a, fan: fanBlock && rang === UNTEN && Math.abs(x) < 18 });
      }
    }
  }
  const shirts = [0xc92a2a, 0xf1f3f5, 0x1864ab, 0xf2c94c, 0x2b8a3e, 0x5f3dc4, 0xd9480f, 0x212529, 0x868e96, 0xa61e4d, 0x74c0fc];
  const haut = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
  const armeHoch = plaetze.filter(() => zufall() < 0.4);
  const armeUnten = plaetze.filter((p) => !armeHoch.includes(p));
  for (const [liste, hoch] of [
    [armeUnten, false],
    [armeHoch, true],
  ]) {
    if (liste.length === 0) continue;
    const mesh = new THREE.InstancedMesh(fanGeometrie(hoch), fanMaterial(), liste.length);
    const shirt = new Float32Array(liste.length * 3);
    const hautF = new Float32Array(liste.length * 3);
    const phase = new Float32Array(liste.length);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); // schauen zum Platz
    liste.forEach((p, i) => {
      const gr = 0.9 + zufall() * 0.2;
      m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(gr, gr, gr));
      mesh.setMatrixAt(i, m);
      c.setHex(p.fan && zufall() < 0.85 ? 0xc92a2a : shirts[Math.floor(zufall() * shirts.length)]);
      shirt.set([c.r, c.g, c.b], i * 3);
      c.setHex(haut[Math.floor(zufall() * haut.length)]);
      hautF.set([c.r, c.g, c.b], i * 3);
      phase[i] = zufall() * 6.28;
    });
    mesh.geometry.setAttribute('aShirt', new THREE.InstancedBufferAttribute(shirt, 3));
    mesh.geometry.setAttribute('aHaut', new THREE.InstancedBufferAttribute(hautF, 3));
    mesh.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
    mesh.frustumCulled = false;
    g.add(mesh);
  }
}

function baueEcke(szene, x, z, richtung = -1) {
  // Eckblock zwischen zwei Tribünen (damit keine Lücke bleibt)
  const ecke = kasten(14, 30, 14, x + Math.sign(x) * 10, 15, z + richtung * 12, BETON);
  szene.add(ecke);
}

function baueBanden(szene) {
  const werbung = ['FREISTOSS-PROFI', 'GOLDEN BOOT', 'SUPER KICK', 'TOOOR!', 'KURVEN-KÖNIG', 'LATTENKREUZ'];
  const farben = [
    ['#0b3d91', '#ffffff'],
    ['#111111', '#f2c94c'],
    ['#c92a2a', '#ffffff'],
    ['#2b8a3e', '#ffffff'],
    ['#5f3dc4', '#ffffff'],
    ['#f2c94c', '#111111'],
  ];
  let n = 0;
  const bande = (laenge, x, z, drehung) => {
    const [hg, schrift] = farben[n % farben.length];
    const tex = textTextur(werbung[n % werbung.length], hg, schrift, laenge);
    n++;
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.4 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(laenge, 0.9, 0.12), mat);
    b.position.set(x, 0.45, z);
    b.rotation.y = drehung;
    b.castShadow = true;
    szene.add(b);
  };
  for (let x = -40; x < 40; x += 10) bande(10, x + 5, -5, 0); // hinter dem Tor
  for (let x = -40; x < 40; x += 10) bande(10, x + 5, 110, Math.PI); // hinter dem anderen Tor
  for (let z = -2; z < 108; z += 10) {
    bande(10, -38, z + 5, Math.PI / 2);
    bande(10, 38, z + 5, -Math.PI / 2);
  }
}

function baueFlutlicht(szene, x, z) {
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 48, 10), STAHL);
  mast.position.set(x, 24, z);
  szene.add(mast);
  const kopf = new THREE.Group();
  kopf.position.set(x, 49, z);
  kopf.lookAt(0, 0, 30);
  const rahmen = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 0.6), STAHL);
  kopf.add(rahmen);
  const lampe = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffbe6, emissiveIntensity: 1.2 });
  for (let i = -3; i <= 3; i += 1.5) {
    for (let j = -1.6; j <= 1.6; j += 1.6) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.55, 12), lampe);
      l.position.set(i, j, 0.35);
      kopf.add(l);
    }
  }
  szene.add(kopf);
}

function baueEckfahnen(szene) {
  for (const x of [-34, 34]) {
    const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    stange.position.set(x, 0.75, 0);
    stange.castShadow = true;
    szene.add(stange);
    const fahne = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.32), new THREE.MeshStandardMaterial({ color: 0xfab005, side: THREE.DoubleSide }));
    fahne.position.set(x - Math.sign(x) * 0.23, 1.32, 0);
    fahne.rotation.y = 0.4;
    szene.add(fahne);
  }
}

function baueTrainerbaenke(szene) {
  const plexi = new THREE.MeshStandardMaterial({ color: 0xaad4ff, transparent: true, opacity: 0.35, roughness: 0.1 });
  for (const z of [44, 61]) {
    const bank = new THREE.Group();
    bank.position.set(-40, 0, z);
    bank.add(kasten(0.6, 1.9, 7, 0, 0.95, 0, STAHL));
    const dach = kasten(1.8, 0.08, 7, 0.6, 1.9, 0, plexi);
    dach.rotation.z = -0.1;
    bank.add(dach);
    bank.add(kasten(0.6, 0.5, 6.6, 0.35, 0.45, 0, new THREE.MeshStandardMaterial({ color: 0xc92a2a })));
    szene.add(bank);
  }
}

function baueAnzeigetafel(szene) {
  const leinwand = document.createElement('canvas');
  leinwand.width = 1024;
  leinwand.height = 512;
  const tex = new THREE.CanvasTexture(leinwand);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1 });
  const tafel = new THREE.Group();
  tafel.position.set(-30, 36, -30);
  tafel.lookAt(0, 6, 25);
  tafel.add(new THREE.Mesh(new THREE.BoxGeometry(17, 9, 0.8), STAHL));
  const bild = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), mat);
  bild.position.z = 0.42;
  tafel.add(bild);
  const stuetze = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 8, 8), STAHL);
  stuetze.position.y = -8;
  tafel.add(stuetze);
  szene.add(tafel);

  const malen = (punkte = 0, text = 'FREISTOSS-PROFI') => {
    const g = leinwand.getContext('2d');
    g.fillStyle = '#05070a';
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = '#f2c94c';
    g.font = '800 92px system-ui, -apple-system, sans-serif';
    g.textAlign = 'center';
    g.fillText(text, 512, 150);
    g.fillStyle = '#ffffff';
    g.font = '900 230px system-ui, -apple-system, sans-serif';
    g.fillText(`⭐ ${punkte}`, 512, 420);
    tex.needsUpdate = true;
  };
  malen();
  return malen;
}

// ---------- Fans ----------

// Ein einfacher Mensch aus wenigen Teilen. teil: 0 = Haut, 1 = Trikot, 2 = Hose
function fanGeometrie(armeHoch) {
  const teile = [];
  const teil = (geo, nr, x, y, z, rx = 0, rz = 0) => {
    geo.rotateX(rx);
    geo.rotateZ(rz);
    geo.translate(x, y, z);
    const n = geo.attributes.position.count;
    geo.setAttribute('teil', new THREE.Float32BufferAttribute(new Array(n).fill(nr), 1));
    geo.deleteAttribute('uv');
    teile.push(geo);
  };
  teil(new THREE.CylinderGeometry(0.075, 0.065, 0.8, 5, 1), 2, -0.1, 0.4, 0); // Beine
  teil(new THREE.CylinderGeometry(0.075, 0.065, 0.8, 5, 1), 2, 0.1, 0.4, 0);
  const torso = new THREE.CylinderGeometry(0.21, 0.17, 0.62, 6, 1);
  torso.scale(1, 1, 0.62);
  teil(torso, 1, 0, 1.11, 0);
  if (armeHoch) {
    teil(new THREE.CylinderGeometry(0.05, 0.045, 0.62, 5, 1), 1, -0.3, 1.66, 0, 0, -0.35);
    teil(new THREE.CylinderGeometry(0.05, 0.045, 0.62, 5, 1), 1, 0.3, 1.66, 0, 0, 0.35);
  } else {
    teil(new THREE.CylinderGeometry(0.05, 0.045, 0.6, 5, 1), 1, -0.25, 1.1, 0, 0, -0.12);
    teil(new THREE.CylinderGeometry(0.05, 0.045, 0.6, 5, 1), 1, 0.25, 1.1, 0, 0, 0.12);
  }
  teil(new THREE.SphereGeometry(0.115, 7, 5), 0, 0, 1.58, 0);
  return mergeGeometries(teile);
}

function fanMaterial() {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, FANS);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float teil; attribute vec3 aShirt; attribute vec3 aHaut; attribute float aPhase;
uniform float uZeit; uniform float uJubel;
varying vec3 vFanFarbe;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vFanFarbe = teil < 0.5 ? aHaut : (teil < 1.5 ? aShirt : vec3(0.12, 0.13, 0.16));
// Jubel: alle springen (jeder ein bisschen anders)
transformed.y += uJubel * abs(sin(uZeit * 7.0 + aPhase)) * 0.32 + sin(uZeit * 1.3 + aPhase) * 0.015;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFanFarbe;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vFanFarbe;');
  };
  mat.customProgramCacheKey = () => 'fan';
  return mat;
}

// ---------- Helfer ----------

function kasten(b, h, t, x, y, z, mat) {
  const k = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), mat);
  k.position.set(x, y, z);
  return k;
}

function textTextur(text, hintergrund, schrift, laengeM) {
  const leinwand = document.createElement('canvas');
  leinwand.width = Math.round(laengeM * 64);
  leinwand.height = 64;
  const g = leinwand.getContext('2d');
  g.fillStyle = hintergrund;
  g.fillRect(0, 0, leinwand.width, leinwand.height);
  g.fillStyle = schrift;
  g.font = '800 40px system-ui, -apple-system, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, leinwand.width / 2, 34);
  const tex = new THREE.CanvasTexture(leinwand);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function zufallMitSaat(saat) {
  return () => ((saat = (saat * 16807) % 2147483647) / 2147483647);
}
