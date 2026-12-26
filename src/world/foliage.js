import * as THREE from 'three';
import { BC } from '../core/state.js';
import { nearBridge } from './cityData.js';

const rn = (a, b) => a + Math.random() * (b - a);
const pk = arr => arr[Math.floor(Math.random() * arr.length)];

export function buildFoliage(scene, textures, col) {
  const MAX = 620;
  const trunkMat = new THREE.MeshStandardMaterial({ map: textures.bark, roughness: 0.94, metalness: 0 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.leaf,
    normalMap: textures.leafNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.84,
    metalness: 0
  });

  // Ana gövde + yan dal + çoklu organik taç yaprak kümesi (düz top değil!)
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.28, 3.1, 8).translate(0, 1.55, 0), trunkMat, MAX);
  const branch = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.12, 1.8, 6).translate(0, 0.9, 0), trunkMat, MAX * 2);
  const crownGeo = new THREE.DodecahedronGeometry(1.35, 1);
  const crown = new THREE.InstancedMesh(crownGeo, leafMat, MAX * 3);

  trunk.castShadow = true;
  crown.castShadow = true;
  crown.receiveShadow = true;

  const dm = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const greens = [0x4c7c48, 0x3b6a3b, 0x628c4e, 0x527d44, 0x355e36];
  let ti = 0, bi = 0, ci = 0;

  function placeTree(x, z, s) {
    if (ti >= MAX || nearBridge(x, z)) return;
    col.addCircle(x, z, 0.42 * s);
    const ry = rn(0, Math.PI * 2);
    dm.position.set(x, 0.12, z);
    dm.rotation.set(0, ry, 0);
    dm.scale.setScalar(s);
    dm.updateMatrix();
    trunk.setMatrixAt(ti++, dm.matrix);

    // 2 yan dal
    for (let k = 0; k < 2; k++) {
      const a = ry + k * 2.6 + rn(-0.3, 0.3);
      dm.position.set(x, 2.1 * s, z);
      dm.rotation.set(0.55 * (k ? -1 : 1), a, 0.4);
      dm.scale.setScalar(s);
      dm.updateMatrix();
      branch.setMatrixAt(bi++, dm.matrix);
    }

    // 3 organik katmanlı yaprak kümesi
    const baseG = pk(greens);
    const offsets = [
      [0, 4.1, 0, 1.25],
      [0.85, 3.5, 0.45, 0.92],
      [-0.78, 3.65, -0.5, 0.88]
    ];
    offsets.forEach(([ox, oy, oz, os]) => {
      const rx = ox * Math.cos(ry) - oz * Math.sin(ry);
      const rz = ox * Math.sin(ry) + oz * Math.cos(ry);
      dm.position.set(x + rx * s, oy * s, z + rz * s);
      dm.rotation.set(rn(0, 3), rn(0, 3), rn(0, 3));
      dm.scale.set(os * s * 1.12, os * s * 0.84, os * s * 1.05);
      dm.updateMatrix();
      crown.setMatrixAt(ci, dm.matrix);
      crown.setColorAt(ci++, tmpCol.set(baseG).offsetHSL(rn(-0.02, 0.02), 0, rn(-0.04, 0.04)));
    });
  }

  for (const cx of BC) {
    for (const cz of BC) {
      if (cx === 0 && cz === 0) continue;
      for (let k = -22; k <= 22; k += 15) {
        if (Math.random() < 0.65) placeTree(cx + k, cz - 29.2, rn(0.85, 1.18));
        if (Math.random() < 0.65) placeTree(cx + k, cz + 29.2, rn(0.85, 1.18));
      }
    }
  }

  trunk.count = ti;
  branch.count = bi;
  crown.count = ci;
  [trunk, branch, crown].forEach(o => {
    o.frustumCulled = false;
    o.instanceMatrix.needsUpdate = true;
    scene.add(o);
  });
  if (crown.instanceColor) crown.instanceColor.needsUpdate = true;
}
