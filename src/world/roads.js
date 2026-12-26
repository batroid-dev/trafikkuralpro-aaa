import * as THREE from 'three';
import { RL, BC } from '../core/state.js';
import { HIGHWAYS, RING_HW, RADAR_GATES, TOLL_GATES, BH } from './cityData.js';
import { makeSignLabelMesh } from '../core/textures.js';
import { IMC, SIGN_KEYS } from '../game/questions.js';

export function buildRoadsAndTrafficSystem(scene, textures, col) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(3600, 3600),
    new THREE.MeshStandardMaterial({
      map: textures.grass,
      roughness: 0.94,
      metalness: 0
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltCity,
    normalMap: textures.roadNorm,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: textures.dryRough,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 1.0
  });
  const hwMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltHW,
    normalMap: textures.roadNorm,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap: textures.dryRough,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 1.0
  });
  const ringMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltRing,
    normalMap: textures.roadNorm,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap: textures.dryRough,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 1.0
  });

  // Egeport şehir içi ızgara yollar
  for (const r of RL) {
    for (const v of [0, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 540), roadMat);
      p.rotation.x = -Math.PI / 2;
      p.receiveShadow = true;
      if (v) {
        p.rotation.z = Math.PI / 2;
        p.position.set(0, 0.024, r);
      } else {
        p.position.set(r, 0.02, 0);
      }
      scene.add(p);
    }
  }

  // Otoyollar + korkuluklar + yön tabelaları
  const railMat = new THREE.MeshStandardMaterial({ color: 0xbac4d0, roughness: 0.35, metalness: 0.8 });
  HIGHWAYS.forEach(hw => {
    const dx = hw.x2 - hw.x1, dz = hw.z2 - hw.z1, len = Math.hypot(dx, dz);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(14.5, len), hwMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = -Math.atan2(dx, dz);
    p.position.set((hw.x1 + hw.x2) / 2, 0.028, (hw.z1 + hw.z2) / 2);
    p.receiveShadow = true;
    scene.add(p);

    // Çelik otoban korkulukları
    [-7.8, 7.8].forEach(side => {
      const g = new THREE.Mesh(new THREE.BoxGeometry(hw.ax === 'z' ? 0.18 : len, 0.45, hw.ax === 'z' ? len : 0.18), railMat);
      g.position.set(
        (hw.x1 + hw.x2) / 2 + (hw.ax === 'z' ? side : 0),
        0.52,
        (hw.z1 + hw.z2) / 2 + (hw.ax === 'x' ? side : 0)
      );
      scene.add(g);
    });

    // Yeşil otoyol portal tabelası
    const gantry = new THREE.Group();
    const gx = hw.x1 + dx * 0.10, gz = hw.z1 + dz * 0.10;
    const postGeo = new THREE.CylinderGeometry(0.2, 0.25, 6.2, 10);
    const pm = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.8 });
    [-8.2, 8.2].forEach(s => {
      const post = new THREE.Mesh(postGeo, pm); post.position.set(s, 3.1, 0); gantry.add(post);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.36, 0.36), pm);
    beam.position.set(0, 6.0, 0); gantry.add(beam);
    const sign = makeSignLabelMesh(`${hw.name} · 110 KM/S`, 12.2, 2.2, '#006d32', '#ffffff');
    sign.position.set(0, 6.0, 0.22); gantry.add(sign);
    const signB = sign.clone(); signB.position.z = -0.22; signB.rotation.y = Math.PI; gantry.add(signB);
    gantry.position.set(gx, 0, gz);
    if (hw.ax === 'x') gantry.rotation.y = Math.PI / 2;
    scene.add(gantry);
  });

  // Çevre yolu
  RING_HW.forEach(hw => {
    const dx = hw.x2 - hw.x1, dz = hw.z2 - hw.z1, len = Math.hypot(dx, dz);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(14.5, len), ringMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = -Math.atan2(dx, dz);
    p.position.set((hw.x1 + hw.x2) / 2, 0.025, (hw.z1 + hw.z2) / 2);
    p.receiveShadow = true;
    scene.add(p);
  });

  // Otoyol gişe takları
  TOLL_GATES.forEach(tg => {
    const g = new THREE.Group();
    const roof = new THREE.Mesh(new THREE.BoxGeometry(19, 0.85, 6.2), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.45 }));
    roof.position.set(0, 5.4, 0); roof.castShadow = true; g.add(roof);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(19.1, 0.3, 6.3), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 }));
    accent.position.set(0, 5.9, 0); g.add(accent);
    [-8.6, 0, 8.6].forEach(bx => {
      const booth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.0, 3.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
      booth.position.set(bx, 1.5, 0); g.add(booth);
      const colMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 0.45), railMat);
      colMesh.position.set(bx, 2.7, 0); g.add(colMesh);
    });
    const lbl = makeSignLabelMesh('HGS · OTOYOL GİŞESİ', 8.5, 1.15, '#0369a1', '#ffffff');
    lbl.position.set(0, 5.4, 3.16); g.add(lbl);
    const lblB = lbl.clone(); lblB.position.z = -3.16; lblB.rotation.y = Math.PI; g.add(lblB);
    g.position.set(tg.x, 0, tg.z);
    if (tg.ax === 'x') g.rotation.y = Math.PI / 2;
    scene.add(g);
  });

  // Radar Hız Kontrol Tabelaları
  RADAR_GATES.forEach(rg => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8), railMat);
    pole.position.set(8.2, 2.6, 0); g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 0.18), railMat);
    arm.position.set(6.4, 4.9, 0); g.add(arm);
    const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.65), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 }));
    camBox.position.set(5.4, 4.75, 0); g.add(camBox);
    const sign = makeSignLabelMesh(`RADAR ${rg.limit}`, 2.6, 0.9, '#b91c1c', '#fef08a');
    sign.position.set(8.2, 4.1, 0.18); g.add(sign);
    g.position.set(rg.x, 0, rg.z);
    if (rg.ax === 'x') g.rotation.y = Math.PI / 2;
    scene.add(g);
  });

  // === MODERN YAYA ÜST GEÇİDİ ===
  {
    const steel = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.72 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.42, 3.4), steel);
    deck.position.set(35, BH, -70); deck.castShadow = true; deck.receiveShadow = true; scene.add(deck);
    const railG = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.38, roughness: 0.08 });
    [-1.65, 1.65].forEach(rz => {
      const glassR = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.05, 0.08), railG);
      glassR.position.set(35, BH + 0.72, -70 + rz); scene.add(glassR);
    });
    [31, 39].forEach(px => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, BH, 14), steel);
      p.position.set(px, BH / 2, -70); p.castShadow = true; scene.add(p);
      col.addCircle(px, -70, 0.7);
    });
    const th = Math.atan(BH / 18.4);
    const L2 = Math.hypot(18.4, BH);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, L2), steel);
    r1.position.set(29.2, BH / 2, -59.2); r1.rotation.x = th; scene.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.3, L2), steel);
    r2.position.set(40.9, BH / 2, -80.8); r2.rotation.x = -th; scene.add(r2);
    const lb = makeSignLabelMesh('ÜST GEÇİT', 5.2, 1.1, '#0f172a', '#ffffff', '#38bdf8');
    lb.position.set(35, BH + 1.85, -68.2); scene.add(lb);
  }

  // === YAYA GEÇİTLERİ (Instanced) ===
  const CW = [];
  for (const rx of RL) {
    for (const rz of RL) {
      for (const s of [-1, 1]) {
        if (Math.abs(rx) < 250 && Math.abs(rz + s * 6.7) < 250) CW.push({ x: rx, z: rz + s * 6.7, a: 0, rd: 'z', rc: rx, u: 0, on: false });
        if (Math.abs(rz) < 250 && Math.abs(rx + s * 6.7) < 250) CW.push({ x: rx + s * 6.7, z: rz, a: 1, rd: 'x', rc: rz, u: 0, on: false });
      }
    }
  }
  const zb = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0 }),
    CW.length * 9
  );
  const dm = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  let zi = 0;
  for (const w of CW) {
    w.i0 = zi;
    for (let i = -4; i <= 4; i++) {
      dm.position.set(w.a ? w.x : w.x + i, 0.045, w.a ? w.z + i : w.z);
      dm.scale.set(w.a ? 3.2 : 0.52, 0.02, w.a ? 0.52 : 3.2);
      dm.rotation.set(0, 0, 0);
      dm.updateMatrix();
      zb.setMatrixAt(zi, dm.matrix);
      zb.setColorAt(zi++, tmpCol.set(0xf8fafc));
    }
  }
  zb.count = zi;
  zb.instanceMatrix.needsUpdate = true;
  zb.frustumCulled = false;
  scene.add(zb);

  // === TRAFİK IŞIKLARI (Konsol direkli modern ışıklar) ===
  const TL = [];
  for (const rx of RL) {
    for (const rz of RL) {
      if (Math.abs(rx) === 245 && Math.abs(rz) === 245) continue;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          TL.push({ x: rx + sx * 5.7, z: rz + sz * 5.7, ax: sx === sz ? 0 : 1 });
        }
      }
    }
  }
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x28303c, roughness: 0.35, metalness: 0.82 });
  const tlPoles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8).translate(0, 2.6, 0), poleMat, TL.length);
  const tlHeads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 1.55, 0.42).translate(0, 4.7, 0), poleMat, TL.length);
  const tlR = new THREE.InstancedMesh(new THREE.CircleGeometry(0.17, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), TL.length);
  const tlY = new THREE.InstancedMesh(new THREE.CircleGeometry(0.17, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), TL.length);
  const tlG = new THREE.InstancedMesh(new THREE.CircleGeometry(0.17, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), TL.length);

  TL.forEach((t, i) => {
    dm.position.set(t.x, 0, t.z);
    dm.rotation.set(0, t.ax === 0 ? 0 : Math.PI / 2, 0);
    dm.scale.set(1, 1, 1);
    dm.updateMatrix();
    tlPoles.setMatrixAt(i, dm.matrix);
    tlHeads.setMatrixAt(i, dm.matrix);

    const setBulb = (im, by) => {
      dm.position.set(t.x + (t.ax === 1 ? 0.22 : 0), by, t.z + (t.ax === 0 ? 0.22 : 0));
      dm.rotation.set(0, t.ax === 0 ? 0 : Math.PI / 2, 0);
      dm.updateMatrix();
      im.setMatrixAt(i, dm.matrix);
    };
    setBulb(tlR, 5.15);
    setBulb(tlY, 4.70);
    setBulb(tlG, 4.25);
  });
  [tlPoles, tlHeads, tlR, tlY, tlG].forEach(o => { o.frustumCulled = false; o.instanceMatrix.needsUpdate = true; scene.add(o); });

  // === 12 GERÇEKÇİ TRAFİK LEVHASI ===
  const SGN = [];
  const signPositions = [
    [-29, 30, 'dur'], [29, -30, 'yol'], [-41, 12, 'yaya'], [64, -90, 'hiz'],
    [-64, 42, 'girilmez'], [48, -94, 'okul'], [42, 42, 'park_yasak'], [-28, -42, 'saga_donulmez'],
    [16, -24, 'dikkat'], [-94, 18, 'bisiklet'], [76, -94, 'hastane'], [16, 16, 'doner'],
    [-76, 32, 'dur'], [29, 29, 'doner'], [64, -64, 'okul'], [-42, -94, 'yaya'],
    [94, -40, 'hastane'], [-28, 94, 'hiz'], [96, 62, 'bisiklet'], [-96, -62, 'dikkat']
  ];
  signPositions.forEach(([x, z, k], idx) => {
    const type = k || SIGN_KEYS[idx % SIGN_KEYS.length];
    const sg = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 2.8, 8).translate(0, 1.4, 0), poleMat);
    sg.add(pole);
    const tex = new THREE.CanvasTexture(IMC[type]);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.92),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.25, metalness: 0.35, side: THREE.DoubleSide })
    );
    plate.position.set(0, 2.65, 0.06);
    sg.add(plate);
    sg.position.set(x, 0, z);
    sg.rotation.y = (idx % 4) * (Math.PI / 2);
    scene.add(sg);
    SGN.push({ x, z, t: type, l: false, c: 0 });
  });

  // Işık fazı
  let lastPhaseKey = -1;
  const phaseAxis = gt => Math.floor(gt / 12) % 2;
  const phaseYellow = gt => (gt % 12) > 9.5 ? phaseAxis(gt) : -1;

  function updateLights(gt) {
    const a = phaseAxis(gt);
    const y = phaseYellow(gt);
    const key = a * 10 + y;
    if (key === lastPhaseKey) return;
    lastPhaseKey = key;
    TL.forEach((t, i) => {
      const isActive = t.ax === a;
      const isY = t.ax === y;
      tlR.setColorAt(i, tmpCol.set(!isActive && !isY ? 0xff2222 : 0x2d0a0a));
      tlY.setColorAt(i, tmpCol.set(isY ? 0xffcc00 : 0x2b2205));
      tlG.setColorAt(i, tmpCol.set(isActive && !isY ? 0x22e06b : 0x072612));
    });
    tlR.instanceColor.needsUpdate = true;
    tlY.instanceColor.needsUpdate = true;
    tlG.instanceColor.needsUpdate = true;
  }

  function updateCrosswalks(gt) {
    let dirty = false;
    CW.forEach(w => {
      const on = w.u > gt;
      if (on !== w.on) {
        w.on = on;
        dirty = true;
        for (let k = 0; k < 9; k++) zb.setColorAt(w.i0 + k, tmpCol.set(on ? 0x2bd96b : 0xf8fafc));
      }
    });
    if (dirty && zb.instanceColor) zb.instanceColor.needsUpdate = true;
  }

  return {
    roadMats: [roadMat, hwMat, ringMat],
    CW,
    TL,
    SGN,
    phaseAxis,
    phaseYellow,
    updateLights,
    updateCrosswalks
  };
}
