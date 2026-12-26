import * as THREE from 'three';
import { RL, BC, TRAFFIC_COUNTS, state } from '../core/state.js';
import { buildTrafficCarMesh } from '../vehicles/carBuilder.js';
import { createAmbulance } from '../vehicles/specialVehicles.js';

const rn = (a, b) => a + Math.random() * (b - a);
const pk = arr => arr[Math.floor(Math.random() * arr.length)];

function makeFaceTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#2a1d17'; g.fillRect(42, 50, 12, 4); g.fillRect(74, 50, 12, 4);
  g.fillStyle = '#181412'; g.beginPath(); g.arc(48, 60, 3.6, 0, Math.PI * 2); g.arc(80, 60, 3.6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(140,70,60,0.75)'; g.lineWidth = 2.6;
  g.beginPath(); g.arc(64, 80, 7, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

export function buildTrafficAndPeople(scene, textures, roadsSys) {
  const PALETTE = [0xd62828, 0x1d4ed8, 0xf8fafc, 0x334155, 0x059669, 0xd97706, 0x64748b, 0x0f172a, 0x7c3aed];

  // === GERÇEKÇİ SCULPTED 3D TRAFİK ARAÇLARI (Kutu değil!) ===
  const cars = [];
  const MAX_CARS = 44;
  for (let i = 0; i < MAX_CARS; i++) {
    const r = pk(RL);
    const ax = i % 2 === 0 ? 'z' : 'x';
    const dir = i % 4 < 2 ? 1 : -1;
    const off = (ax === 'z' ? -dir : dir) * 2.4;
    const p = rn(-225, 225);
    const color = PALETTE[i % PALETTE.length];
    const variant = i % 3; // 0: sedan, 1: suv, 2: hatchback
    const mesh = buildTrafficCarMesh(color, variant, textures);
    mesh.position.set(ax === 'z' ? r + off : p, 0.03, ax === 'z' ? p : r + off);
    mesh.rotation.y = ax === 'z' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    scene.add(mesh);
    cars.push({
      i, ax, rc: r, dir, p, v: rn(6, 9), sp: rn(7, 10.5), off,
      x: mesh.position.x, z: mesh.position.z, ry: mesh.rotation.y, color, mesh, taken: false
    });
  }

  function applyTrafficDensity() {
    const active = TRAFFIC_COUNTS[state.trafficDensity] ?? 28;
    cars.forEach((c, idx) => {
      c.mesh.visible = !c.taken && idx < active;
    });
  }
  applyTrafficDensity();

  // === PARK HALİNDEKİ ARAÇLAR ===
  const parked = [];
  for (const r of RL) {
    for (const ax of ['z', 'x']) {
      for (const sd of [-1, 1]) {
        if (parked.length >= 24) break;
        if (Math.random() < 0.72) continue;
        const p = pk(BC) + rn(-10, 10);
        if (RL.some(rr => Math.abs(p - rr) < 14)) continue;
        const x = ax === 'z' ? r + sd * 4.05 : p;
        const z = ax === 'z' ? p : r + sd * 4.05;
        const ry = ax === 'z' ? (Math.random() < 0.5 ? 0 : Math.PI) : Math.PI / 2;
        const color = pk(PALETTE);
        const mesh = buildTrafficCarMesh(color, parked.length % 3, textures);
        mesh.position.set(x, 0.03, z);
        mesh.rotation.y = ry;
        scene.add(mesh);
        parked.push({ i: parked.length, x, z, ry, color, mesh, taken: false });
      }
    }
  }

  // === 112 AMBULANS DEVRİYESİ ===
  const ambulance = createAmbulance(textures);
  scene.add(ambulance);
  let ambP = -210;

  // === 110 EKLEMLİ AKILLI YAYA ===
  const N_PEOPLE = 110;
  const fTex = makeFaceTex();
  const stdW = (r = 0.78) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: r, metalness: 0 });
  const IM = (geo, mat, count) => { const m = new THREE.InstancedMesh(geo, mat, count); m.frustumCulled = false; scene.add(m); return m; };

  const torso = IM(new THREE.CylinderGeometry(0.175, 0.15, 0.46, 10).scale(1.18, 1, 0.68).translate(0, 1.16, 0), stdW(), N_PEOPLE);
  const hips = IM(new THREE.CylinderGeometry(0.155, 0.16, 0.15, 10).scale(1.14, 1, 0.72).translate(0, 0.88, 0), stdW(0.84), N_PEOPLE);
  const head = IM(new THREE.SphereGeometry(0.118, 12, 10).scale(0.94, 1.08, 1).rotateY(-Math.PI / 2).translate(0, 1.59, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, map: fTex, roughness: 0.58 }), N_PEOPLE);
  const hair = IM(new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, 1.75).translate(0, 1.61, -0.01), stdW(0.8), N_PEOPLE);
  const uArm = IM(new THREE.CylinderGeometry(0.048, 0.042, 0.28, 8).translate(0, -0.14, 0), stdW(), N_PEOPLE * 2);
  const fArm = IM(new THREE.CylinderGeometry(0.04, 0.034, 0.25, 8).translate(0, -0.125, 0), stdW(0.62), N_PEOPLE * 2);
  const thigh = IM(new THREE.CylinderGeometry(0.072, 0.056, 0.40, 8).translate(0, -0.20, 0), stdW(0.84), N_PEOPLE * 2);
  const calf = IM(new THREE.CylinderGeometry(0.054, 0.042, 0.38, 8).translate(0, -0.19, 0), stdW(0.84), N_PEOPLE * 2);

  const skins = [0xf6d3b6, 0xe8ba90, 0xd59f72, 0xb87f54, 0x8d5a3b];
  const hairs = [0x1a1412, 0x3b2414, 0x6e4726, 0xb5894c, 0x4a4a4a];
  const tmpCol = new THREE.Color();
  const pp = [];

  for (let i = 0; i < N_PEOPLE; i++) {
    const ax = i % 2 ? 'z' : 'x';
    const rc = pk(RL.slice(1, -1));
    const sd = pk([-6.2, 6.2]);
    const dir = i % 3 ? 1 : -1;
    pp.push({ ax, rc, sd, p: rn(-215, 215), dir, sp: rn(1.1, 1.7), wait: false, ph: rn(0, 6.28) });
    const shirt = pk(PALETTE);
    const pants = 0x283444;
    const sk = skins[i % skins.length];
    const hr = hairs[(i * 3) % hairs.length];
    torso.setColorAt(i, tmpCol.set(shirt));
    hips.setColorAt(i, tmpCol.set(pants));
    head.setColorAt(i, tmpCol.set(sk));
    hair.setColorAt(i, tmpCol.set(hr));
    for (let k = 0; k < 2; k++) {
      uArm.setColorAt(2 * i + k, tmpCol.set(shirt));
      fArm.setColorAt(2 * i + k, tmpCol.set(sk));
      thigh.setColorAt(2 * i + k, tmpCol.set(pants));
      calf.setColorAt(2 * i + k, tmpCol.set(pants));
    }
  }

  const dm = new THREE.Object3D();
  const d2 = new THREE.Object3D();
  const mB = new THREE.Matrix4();
  const mM = new THREE.Matrix4();

  function setPerson(i, x, y, z, yaw, ph) {
    const scY = 0.94 + (i % 5) * 0.035;
    const sw = ph === 0 ? 0 : Math.sin(ph) * 0.45;
    const bob = ph === 0 ? 0 : Math.abs(Math.sin(ph)) * 0.03;
    dm.position.set(x, y + bob, z);
    dm.rotation.set(0, yaw, 0);
    dm.scale.setScalar(scY);
    dm.updateMatrix();
    mB.copy(dm.matrix);
    const put = (m, k, ox, oy, oz, rx, rz = 0) => {
      d2.position.set(ox, oy, oz); d2.rotation.set(rx, 0, rz); d2.updateMatrix();
      mM.multiplyMatrices(mB, d2.matrix); m.setMatrixAt(k, mM);
    };
    put(torso, i, 0, 0, 0, 0);
    put(hips, i, 0, 0, 0, 0);
    put(head, i, 0, 0, 0, 0);
    put(hair, i, 0, 0, 0, 0);
    for (let s = 0; s < 2; s++) {
      const sd = s ? 1 : -1;
      const aSw = sd * sw * 0.72;
      const lSw = -sd * sw;
      const knee = Math.max(0, -lSw * 0.65);
      put(uArm, 2 * i + s, sd * 0.22, 1.35, 0, aSw, sd * 0.05);
      put(fArm, 2 * i + s, sd * 0.23, 1.35 - Math.cos(aSw) * 0.24, -Math.sin(aSw) * 0.24, aSw - 0.18);
      put(thigh, 2 * i + s, sd * 0.095, 0.85, 0, lSw);
      const ky = 0.85 - Math.cos(lSw) * 0.36;
      const kz = -Math.sin(lSw) * 0.36;
      put(calf, 2 * i + s, sd * 0.095, ky, kz, lSw + knee);
    }
  }

  function update(dt, playerX, playerZ, onPedHit, onCarHit, onAmbYield, onYieldPed) {
    const a = roadsSys.phaseAxis(state.gt);
    const activeCount = TRAFFIC_COUNTS[state.trafficDensity] ?? 28;

    // Ambulans devriyesi
    ambP += 11.5 * dt;
    if (ambP > 235) ambP = -235;
    ambulance.position.set(ambP, 0.04, -35 + 2.45);
    ambulance.rotation.y = Math.PI / 2;
    const flashB = Math.sin(state.gt * 18) > 0;
    ambulance.userData.lightL.material.emissiveIntensity = flashB ? 2.6 : 0.2;
    ambulance.userData.lightR.material.emissiveIntensity = flashB ? 0.2 : 2.6;

    if (state.riding && state.gt > state.ambYieldCD) {
      const ad = Math.hypot(playerX - ambulance.position.x, playerZ - ambulance.position.z);
      if (ad < 15 && Math.abs(state.riding.obj.userData.speed) < 1.2) {
        state.ambYieldCD = state.gt + 24;
        if (onAmbYield) onAmbYield();
      }
    }

    // Trafik araçları
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (c.taken || i >= activeCount) {
        c.mesh.visible = false;
        continue;
      }
      c.mesh.visible = true;
      let stop = false;

      // Kırmızı ışık kontrolü
      const cAx = c.ax === 'z' ? 0 : 1;
      if (cAx !== a) {
        for (const r of RL) {
          const distToLine = (r - c.p) * c.dir;
          if (distToLine > 4.5 && distToLine < 11.5) { stop = true; break; }
        }
      }
      // Oyuncu önündeyse dur
      if (!stop) {
        const dx = playerX - c.x, dz = playerZ - c.z;
        const ahead = c.ax === 'z' ? dz * c.dir : dx * c.dir;
        const lat = c.ax === 'z' ? Math.abs(dx) : Math.abs(dz);
        if (ahead > 2 && ahead < 10.5 && lat < 2.6) stop = true;
      }

      const targetV = stop ? 0 : c.sp;
      c.v += (targetV - c.v) * Math.min(1, dt * (stop ? 5.2 : 2.2));
      c.p += c.v * c.dir * dt;
      if (c.p > 235) c.p = -235;
      if (c.p < -235) c.p = 235;
      c.x = c.ax === 'z' ? c.rc + c.off : c.p;
      c.z = c.ax === 'z' ? c.p : c.rc + c.off;
      c.mesh.position.set(c.x, 0.03, c.z);

      if (state.st === 'play' && c.v > 2.2 && Math.hypot(playerX - c.x, playerZ - c.z) < 2.35 && state.gt > state.carCD) {
        state.carCD = state.gt + 4.5;
        if (onCarHit) onCarHit(c);
      }
    }

    // Yayalar
    for (let i = 0; i < pp.length; i++) {
      const p = pp[i];
      const pAx = p.ax === 'z' ? 0 : 1;
      let wait = false;
      const px = p.ax === 'z' ? p.rc + p.sd : p.p;
      const pz = p.ax === 'z' ? p.p : p.rc + p.sd;
      if (pAx !== a) {
        for (const r of RL) {
          const dist = (r - p.p) * p.dir;
          if (dist > 4.2 && dist < 8.5) { wait = true; break; }
        }
      }
      if (!wait) {
        p.p += p.sp * p.dir * dt;
        p.ph += dt * p.sp * 4.4;
        if (p.p > 228 || p.p < -228) p.dir *= -1;
      } else {
        p.ph = 0;
      }
      const nx = p.ax === 'z' ? p.rc + p.sd : p.p;
      const nz = p.ax === 'z' ? p.p : p.rc + p.sd;
      const pyaw = p.ax === 'z' ? (p.dir > 0 ? 0 : Math.PI) : (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      setPerson(i, nx, 0.14, nz, pyaw, p.ph);

      if (state.riding && state.st === 'play') {
        const d = Math.hypot(playerX - nx, playerZ - nz);
        if (d < 1.9 && Math.abs(state.riding.obj.userData.speed) > 1.8 && state.gt > state.pedCD) {
          state.pedCD = state.gt + 5;
          if (onPedHit) onPedHit();
        } else if (d < 7.5 && d > 2.4 && Math.abs(state.riding.obj.userData.speed) < 0.7 && state.gt > state.yieldPedCD) {
          state.yieldPedCD = state.gt + 18;
          if (onYieldPed) onYieldPed();
        }
      }
      void px; void pz;
    }

    [torso, hips, head, hair, uArm, fArm, thigh, calf].forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }

  return {
    cars,
    parked,
    ambulance,
    applyTrafficDensity,
    update
  };
}
