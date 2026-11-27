// Die Siegesfeier: Dein Spieler stemmt den goldenen Weltpokal in die Höhe,
// Konfetti regnet vom Himmel und die Kamera fährt langsam um ihn herum.
import * as THREE from 'three';

const ORT = new THREE.Vector3(0, 0, 13); // hier wird gefeiert (vor dem Tor, Blick zur Kamera)
const KONFETTI = 900;

export class Feier3D {
  constructor(szene) {
    this.szene = szene;
    this.pokal = bauePokal();
    this.pokal.scale.setScalar(1.25);
    this.pokal.visible = false;
    szene.add(this.pokal);

    // Konfetti: viele kleine bunte Papierschnipsel
    const geo = new THREE.PlaneGeometry(0.07, 0.035);
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, metalness: 0.2 });
    this.konfetti = new THREE.InstancedMesh(geo, mat, KONFETTI);
    this.konfetti.frustumCulled = false;
    this.konfetti.visible = false;
    const farben = [0xffd43b, 0xff6b6b, 0x4dabf7, 0x69db7c, 0xffffff, 0xda77f2, 0xff922b];
    const c = new THREE.Color();
    this.teile = [];
    for (let i = 0; i < KONFETTI; i++) {
      this.konfetti.setColorAt(i, c.setHex(farben[i % farben.length]));
      this.teile.push({ p: new THREE.Vector3(), dreh: new THREE.Euler(), drall: new THREE.Vector3(), fall: 0 });
    }
    szene.add(this.konfetti);
    this.aktiv = false;
  }

  starten() {
    this.aktiv = true;
    this.zeit = 0;
    this.pokal.visible = true;
    this.konfetti.visible = true;
    for (const t of this.teile) this.neuesTeil(t, true);
  }

  beenden() {
    this.aktiv = false;
    this.pokal.visible = false;
    this.konfetti.visible = false;
  }

  neuesTeil(t, irgendwo) {
    t.p.set(ORT.x + (Math.random() - 0.5) * 16, irgendwo ? Math.random() * 12 : 10 + Math.random() * 3, ORT.z + (Math.random() - 0.5) * 12);
    t.dreh.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    t.drall.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    t.fall = 0.8 + Math.random() * 1.2;
  }

  // Gelenke für «Pokal hoch!» (mit kleinen Freudensprüngen)
  gelenke() {
    const t = this.zeit;
    const hops = Math.max(0, Math.sin(t * 4.2)) * 0.12 * (t < 6 ? 1 : 0.4);
    const P = (seite, hoch, vor = 0) => ({ x: ORT.x - seite, y: hoch + hops, z: ORT.z + vor }); // Blick nach +z: rechts ist -x
    const winken = Math.sin(t * 2) * 0.03;
    const j = { blick: { x: 0, y: 0, z: 1 } };
    for (const [s, sg] of [
      ['L', -1],
      ['R', 1],
    ]) {
      j['huefte' + s] = P(sg * 0.11, 0.95);
      j['knie' + s] = P(sg * 0.13, 0.5, 0.05);
      j['knoechel' + s] = P(sg * 0.14, 0.08);
      j['zehe' + s] = P(sg * 0.15, 0.04, 0.2);
      j['schulter' + s] = P(sg * 0.21, 1.47);
      j['ellbogen' + s] = P(sg * 0.33, 1.74 + winken, 0.04);
      j['hand' + s] = P(sg * 0.12, 2.03 + winken, 0.07);
    }
    j.nacken = P(0, 1.57);
    j.kopf = P(0, 1.71, -0.03); // schaut zum Pokal hoch
    return j;
  }

  update(dt, kamera) {
    if (!this.aktiv) return;
    this.zeit += dt;
    const j = this.gelenke();
    // Pokal zwischen den Händen
    this.pokal.position.set((j.handL.x + j.handR.x) / 2, (j.handL.y + j.handR.y) / 2 + 0.02, (j.handL.z + j.handR.z) / 2);
    this.pokal.rotation.y = Math.sin(this.zeit * 0.8) * 0.3;

    // Konfetti fällt und dreht sich
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eins = new THREE.Vector3(1, 1, 1);
    this.teile.forEach((t, i) => {
      t.p.y -= t.fall * dt;
      t.p.x += Math.sin(this.zeit * 2 + i) * 0.3 * dt;
      t.dreh.x += t.drall.x * dt;
      t.dreh.y += t.drall.y * dt;
      t.dreh.z += t.drall.z * dt;
      if (t.p.y < 0.02) this.neuesTeil(t, false);
      m.compose(t.p, q.setFromEuler(t.dreh), eins);
      this.konfetti.setMatrixAt(i, m);
    });
    this.konfetti.instanceMatrix.needsUpdate = true;

    // Kamera fährt langsam um den Weltmeister herum
    const winkel = Math.sin(this.zeit * 0.25) * 0.9;
    const abstand = 6.2 - Math.min(1, this.zeit / 4) * 1.0;
    kamera.clearViewOffset();
    kamera.fov = 45;
    kamera.position.set(ORT.x + Math.sin(winkel) * abstand, 1.7, ORT.z + Math.cos(winkel) * abstand);
    kamera.lookAt(ORT.x, 1.25, ORT.z);
    kamera.updateProjectionMatrix();
    return j;
  }
}

// Ein goldener Pokal (eigenes Design): Sockel, schlanker Kelch und eine Weltkugel oben drauf
function bauePokal() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 1, roughness: 0.22 });
  const gruen = new THREE.MeshStandardMaterial({ color: 0x0f5132, metalness: 0.3, roughness: 0.3 });
  const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.035, 32), gold);
  sockel.position.y = 0.0175;
  g.add(sockel);
  for (const [y, r] of [
    [0.045, 0.066],
    [0.075, 0.062],
  ]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.012, 32), gruen);
    ring.position.y = y;
    g.add(ring);
  }
  // Kelch: Umriss, der um die Achse gedreht wird (wie auf der Töpferscheibe)
  const umriss = [
    [0.058, 0.085],
    [0.04, 0.1],
    [0.026, 0.14],
    [0.03, 0.18],
    [0.045, 0.22],
    [0.062, 0.26],
    [0.07, 0.29],
    [0.062, 0.31],
    [0.04, 0.32],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const kelch = new THREE.Mesh(new THREE.LatheGeometry(umriss, 48), gold);
  g.add(kelch);
  const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.062, 32, 24), gold);
  kugel.position.y = 0.375;
  g.add(kugel);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}
