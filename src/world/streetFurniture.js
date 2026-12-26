import * as THREE from 'three';
import { BC } from '../core/state.js';

export function buildStreetFurniture(scene, atmosphere, col) {
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x26303d, roughness: 0.3, metalness: 0.82 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffe099, emissiveIntensity: 1.8, toneMapped: false });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.82, metalness: 0.02 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.45, metalness: 0.78 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, roughness: 0.06, clearcoat: 1 });
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38, metalness: 0.35 });

  // Sokak lambaları (modern kavisli LED)
  const lp = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.065, 0.10, 5.8, 10).translate(0, 2.9, 0), poleMat, 260);
  const la = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, 0.1, 0.12).translate(0.55, 5.75, 0), poleMat, 260);
  const lb = new THREE.InstancedMesh(new THREE.BoxGeometry(0.76, 0.09, 0.32).translate(0.72, 5.66, 0), bulbMat, 260);

  // Banklar, çöp kutuları, rögar kapakları, yangın muslukları
  const benchSeat = new THREE.InstancedMesh(new THREE.BoxGeometry(1.85, 0.08, 0.48).translate(0, 0.46, 0), woodMat, 120);
  const benchBack = new THREE.InstancedMesh(new THREE.BoxGeometry(1.85, 0.44, 0.06).translate(0, 0.72, -0.22), woodMat, 120);
  const bins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.19, 0.72, 10).translate(0, 0.36, 0), ironMat, 120);
  const hydrants = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.14, 0.68, 10).translate(0, 0.34, 0), hydrantMat, 80);
  const manholes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 14).rotateX(0), ironMat, 100);

  const dm = new THREE.Object3D();
  let li = 0, bi = 0, hi = 0, mi = 0;

  for (const cx of BC) {
    for (const cz of BC) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const lx = cx + sx * 29, lz = cz + sz * 29;
          atmosphere.LAMP_POS.push([lx, lz]);
          col.addCircle(lx, lz, 0.32);
          dm.position.set(lx, 0, lz);
          dm.rotation.set(0, Math.atan2(-sx, -sz), 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          if (li < 260) {
            lp.setMatrixAt(li, dm.matrix);
            la.setMatrixAt(li, dm.matrix);
            lb.setMatrixAt(li++, dm.matrix);
          }
        }
      }

      // Banklar ve çöp kutuları
      if (bi < 118) {
        dm.position.set(cx, 0.14, cz + 28.2);
        dm.rotation.set(0, 0, 0);
        dm.updateMatrix();
        benchSeat.setMatrixAt(bi, dm.matrix);
        benchBack.setMatrixAt(bi, dm.matrix);
        dm.position.set(cx + 1.5, 0.14, cz + 28.2);
        dm.updateMatrix();
        bins.setMatrixAt(bi++, dm.matrix);
      }

      if (hi < 78 && (cx + cz) % 140 === 0) {
        dm.position.set(cx + 28.4, 0.14, cz + 12);
        dm.rotation.set(0, 0, 0);
        dm.updateMatrix();
        hydrants.setMatrixAt(hi++, dm.matrix);
      }

      if (mi < 96) {
        dm.position.set(cx + 32, 0.035, cz);
        dm.rotation.set(0, 0, 0);
        dm.updateMatrix();
        manholes.setMatrixAt(mi++, dm.matrix);
      }
    }
  }

  lp.count = la.count = lb.count = li;
  benchSeat.count = benchBack.count = bins.count = bi;
  hydrants.count = hi;
  manholes.count = mi;

  [lp, la, lb, benchSeat, benchBack, bins, hydrants, manholes].forEach(o => {
    o.frustumCulled = false;
    o.instanceMatrix.needsUpdate = true;
    scene.add(o);
  });

  // Gerçekçi camlı otobüs durakları
  [[-35 + 6.2, -12], [35 - 6.2, 12], [-105 + 6.2, 20], [105 - 6.2, -45]].forEach(([x, z], idx) => {
    const busStop = new THREE.Group();
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 4.2), ironMat);
    roof.position.y = 2.45; roof.castShadow = true; busStop.add(roof);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 4.0), glassMat);
    back.position.set(0.82, 1.25, 0); busStop.add(back);
    [-1.8, 1.8].forEach(pz => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 0.1), ironMat);
      post.position.set(0.82, 1.22, pz); busStop.add(post);
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 3.0), woodMat);
    seat.position.set(0.55, 0.52, 0); busStop.add(seat);
    busStop.position.set(x, 0.14, z);
    if (idx % 2 === 1) busStop.rotation.y = Math.PI;
    scene.add(busStop);
  });
}
