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
  // Kaşlar
  g.fillStyle = '#2a1d17';
  g.fillRect(38, 44, 16, 4); g.fillRect(74, 44, 16, 4);
  // Göz akı + iris + parlama
  for (const ex of [46, 82]) {
    g.fillStyle = '#f8fafc'; g.beginPath(); g.ellipse(ex, 56, 7.5, 5.5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#263849'; g.beginPath(); g.arc(ex, 56, 3.8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0f172a'; g.beginPath(); g.arc(ex, 56, 2.0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex + 1.4, 54.5, 1.1, 0, Math.PI * 2); g.fill();
  }
  // Burun gölgesi
  g.strokeStyle = 'rgba(130,85,68,0.45)'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(64, 56); g.lineTo(62, 72); g.lineTo(68, 72); g.stroke();
  // Hafif tebessüm + yanak allığı
  g.fillStyle = 'rgba(220,115,105,0.22)';
  g.beginPath(); g.arc(36, 70, 7, 0, Math.PI * 2); g.arc(92, 70, 7, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(145,65,62,0.85)'; g.lineWidth = 2.8;
  g.beginPath(); g.arc(64, 78, 8, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke();
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

export function buildTrafficAndPeople(scene, textures, roadsSys) {
  const PALETTE = [0xd62828, 0x1d4ed8, 0xf8fafc, 0x334155, 0x059669, 0xd97706, 0x64748b, 0x0f172a, 0x7c3aed, 0x0284c7, 0xea580c, 0x115e59];

  // === GERÇEKÇİ SCULPTED 3D TRAFİK ARAÇLARI (5 farklı gövde tipi!) ===
  const cars = [];
  const MAX_CARS = 44;
  for (let i = 0; i < MAX_CARS; i++) {
    const r = pk(RL);
    const ax = i % 2 === 0 ? 'z' : 'x';
    const dir = i % 4 < 2 ? 1 : -1;
    const off = (ax === 'z' ? -dir : dir) * 2.4;
    const p = rn(-225, 225);
    const color = PALETTE[i % PALETTE.length];
    const variant = i % 5; // 0: sedan, 1: suv, 2: hatchback, 3: sport coupe, 4: van
    const mesh = buildTrafficCarMesh(color, variant, textures);
    mesh.position.set(ax === 'z' ? r + off : p, 0.03, ax === 'z' ? p : r + off);
    mesh.rotation.y = ax === 'z' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    scene.add(mesh);
    cars.push({
      i, ax, rc: r, dir, p, v: rn(6, 9.5), sp: rn(7.2, 11.2), off,
      x: mesh.position.x, z: mesh.position.z, ry: mesh.rotation.y, color, variant, mesh, taken: false
    });
  }

  function applyTrafficDensity() {
    const active = TRAFFIC_COUNTS[state.trafficDensity] ?? 28;
    cars.forEach((c, idx) => {
      c.mesh.visible = !c.taken && idx < active;
    });
  }
  applyTrafficDensity();

  // === PARK HALİNDEKİ ARAÇLAR (28 çeşitli araç) ===
  const parked = [];
  for (const r of RL) {
    for (const ax of ['z', 'x']) {
      for (const sd of [-1, 1]) {
        if (parked.length >= 28) break;
        if (Math.random() < 0.64) continue;
        const p = pk(BC) + rn(-10, 10);
        if (RL.some(rr => Math.abs(p - rr) < 14)) continue;
        const x = ax === 'z' ? r + sd * 4.05 : p;
        const z = ax === 'z' ? p : r + sd * 4.05;
        const ry = ax === 'z' ? (Math.random() < 0.5 ? 0 : Math.PI) : Math.PI / 2;
        const color = pk(PALETTE);
        const variant = parked.length % 5;
        const mesh = buildTrafficCarMesh(color, variant, textures);
        mesh.position.set(x, 0.03, z);
        mesh.rotation.y = ry;
        scene.add(mesh);
        parked.push({ i: parked.length, x, z, ry, color, variant, mesh, taken: false });
      }
    }
  }

  // === 112 AMBULANS DEVRİYESİ ===
  const ambulance = createAmbulance(textures);
  scene.add(ambulance);
  let ambP = -210;

  // === 110 EKLEMLİ ULTRA-DETAYLI AKILLI YAYA (Ayakkabı + Boyun + Sırt Çantası + Yüz) ===
  const N_PEOPLE = 110;
  const fTex = makeFaceTex();
  const stdW = (r = 0.78) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: r, metalness: 0.02 });
  const IM = (geo, mat, count) => { const m = new THREE.InstancedMesh(geo, mat, count); m.frustumCulled = false; scene.add(m); return m; };

  const torso = IM(new THREE.CylinderGeometry(0.185, 0.155, 0.48, 12).scale(1.22, 1, 0.68).translate(0, 1.18, 0), stdW(0.72), N_PEOPLE);
  const pack = IM(new THREE.BoxGeometry(0.24, 0.30, 0.13).translate(0, 1.20, -0.17), stdW(0.82), N_PEOPLE);
  const hips = IM(new THREE.CylinderGeometry(0.16, 0.165, 0.16, 12).scale(1.16, 1, 0.72).translate(0, 0.89, 0), stdW(0.84), N_PEOPLE);
  const neck = IM(new THREE.CylinderGeometry(0.052, 0.06, 0.11, 8).translate(0, 1.46, 0), stdW(0.62), N_PEOPLE);
  const head = IM(new THREE.SphereGeometry(0.122, 14, 12).scale(0.92, 1.08, 0.98).rotateY(-Math.PI / 2).translate(0, 1.60, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, map: fTex, roughness: 0.52 }), N_PEOPLE);
  const hair = IM(new THREE.SphereGeometry(0.130, 12, 10, 0, Math.PI * 2, 0, 1.72).translate(0, 1.62, -0.014), stdW(0.76), N_PEOPLE);
  const uArm = IM(new THREE.CylinderGeometry(0.052, 0.044, 0.28, 10).translate(0, -0.14, 0), stdW(0.72), N_PEOPLE * 2);
  const fArm = IM(new THREE.CylinderGeometry(0.042, 0.036, 0.25, 10).translate(0, -0.125, 0), stdW(0.56), N_PEOPLE * 2);
  const thigh = IM(new THREE.CylinderGeometry(0.075, 0.058, 0.40, 10).translate(0, -0.20, 0), stdW(0.84), N_PEOPLE * 2);
  const calf = IM(new THREE.CylinderGeometry(0.056, 0.044, 0.37, 10).translate(0, -0.185, 0), stdW(0.84), N_PEOPLE * 2);
  const shoe = IM(new THREE.BoxGeometry(0.10, 0.075, 0.22).translate(0, -0.39, 0.055), stdW(0.58), N_PEOPLE * 2);

  const skins = [0xf6d3b6, 0xe8ba90, 0xd59f72, 0xb87f54, 0x8d5a3b];
  const hairs = [0x1a1412, 0x3b2414, 0x6e4726, 0xb5894c, 0x4a4a4a, 0x222228];
  const jackets = [0x1d4ed8, 0xb91c1c, 0x065f46, 0x334155, 0x7c3aed, 0xd97706, 0x0f766e, 0xe2e8f0, 0x1e293b, 0xbe185d];
  const trousers = [0x1e293b, 0x334155, 0x1e3a5f, 0x3f3f46, 0x44403c];
  const shoesCol = [0x111827, 0xf8fafc, 0x78350f, 0x374151, 0x991b1b];
  const packCols = [0x0f766e, 0x1d4ed8, 0x334155, 0x991b1b, 0xb45309];
  const tmpCol = new THREE.Color();
  const pp = [];

  for (let i = 0; i < N_PEOPLE; i++) {
    const ax = i % 2 ? 'z' : 'x';
    const rc = pk(RL.slice(1, -1));
    const sd = pk([-6.2, 6.2]);
    const dir = i % 3 ? 1 : -1;
    pp.push({ ax, rc, sd, p: rn(-215, 215), dir, sp: rn(1.15, 1.75), wait: false, ph: rn(0, 6.28), hasPack: i % 3 === 0 });
    const shirt = jackets[i % jackets.length];
    const pants = trousers[(i * 2) % trousers.length];
    const sk = skins[i % skins.length];
    const hr = hairs[(i * 3) % hairs.length];
    const shc = shoesCol[(i * 5) % shoesCol.length];
    const pkc = packCols[i % packCols.length];
    torso.setColorAt(i, tmpCol.set(shirt));
    pack.setColorAt(i, tmpCol.set(pkc));
    hips.setColorAt(i, tmpCol.set(pants));
    neck.setColorAt(i, tmpCol.set(sk));
    head.setColorAt(i, tmpCol.set(sk));
    hair.setColorAt(i, tmpCol.set(hr));
    for (let k = 0; k < 2; k++) {
      uArm.setColorAt(2 * i + k, tmpCol.set(shirt));
      fArm.setColorAt(2 * i + k, tmpCol.set(sk));
      thigh.setColorAt(2 * i + k, tmpCol.set(pants));
      calf.setColorAt(2 * i + k, tmpCol.set(pants));
      shoe.setColorAt(2 * i + k, tmpCol.set(shc));
    }
  }

  const dm = new THREE.Object3D();
  const d2 = new THREE.Object3D();
  const mB = new THREE.Matrix4();
  const mM = new THREE.Matrix4();

  function setPerson(i, x, y, z, yaw, ph, hasPack) {
    const scY = 0.92 + (i % 5) * 0.036;
    const sw = ph === 0 ? 0 : Math.sin(ph) * 0.48;
    const bob = ph === 0 ? 0 : Math.abs(Math.sin(ph)) * 0.034;
    dm.position.set(x, y + bob, z);
    dm.rotation.set(0, yaw, 0);
    dm.scale.setScalar(scY);
    dm.updateMatrix();
    mB.copy(dm.matrix);
    const put = (m, k, ox, oy, oz, rx, rz = 0, sc = 1) => {
      d2.position.set(ox, oy, oz); d2.rotation.set(rx, 0, rz); d2.scale.setScalar(sc); d2.updateMatrix();
      mM.multiplyMatrices(mB, d2.matrix); m.setMatrixAt(k, mM);
    };
    put(torso, i, 0, 0, 0, 0);
    put(pack, i, 0, 0, 0, 0, 0, hasPack ? 1 : 0.001);
    put(hips, i, 0, 0, 0, 0);
    put(neck, i, 0, 0, 0, 0);
    put(head, i, 0, 0, 0, 0, 0);
    put(hair, i, 0, 0, 0, 0);
    for (let s = 0; s < 2; s++) {
      const sd = s ? 1 : -1;
      const aSw = sd * sw * 0.78;
      const lSw = -sd * sw;
      const knee = Math.max(0, -lSw * 0.68);
      put(uArm, 2 * i + s, sd * 0.23, 1.37, 0, aSw, sd * 0.05);
      put(fArm, 2 * i + s, sd * 0.24, 1.37 - Math.cos(aSw) * 0.24, -Math.sin(aSw) * 0.24, aSw - 0.22);
      put(thigh, 2 * i + s, sd * 0.098, 0.85, 0, lSw);
      const ky = 0.85 - Math.cos(lSw) * 0.36;
      const kz = -Math.sin(lSw) * 0.36;
      put(calf, 2 * i + s, sd * 0.098, ky, kz, lSw + knee);
      put(shoe, 2 * i + s, sd * 0.098, ky, kz, lSw + knee);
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

    // Trafik araçları (kırmızı ışık, yaya geçidi, öndeki araç ve oyuncu duruşu + yaya çarpma!)
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (c.taken || i >= activeCount) {
        c.mesh.visible = false;
        continue;
      }
      c.mesh.visible = true;
      let targetV = c.sp;
      const fx = c.ax === 'x' ? c.dir : 0;
      const fz = c.ax === 'z' ? c.dir : 0;

      // Aktif yaya geçidi kontrolü
      for (const w of roadsSys.CW) {
        if (w.u > state.gt && w.rd === c.ax && w.rc === c.rc) {
          const d = ((c.ax === 'z' ? w.z : w.x) - c.p) * c.dir;
          if (d > 2 && d < 15) { targetV = 0; break; }
        }
      }
      // Kırmızı ışık kontrolü
      const cAx = c.ax === 'z' ? 0 : 1;
      if (targetV > 0 && cAx !== a) {
        for (const r of RL) {
          const distToLine = (r - c.p) * c.dir;
          if (distToLine > 4.5 && distToLine < 12.5) { targetV = 0; break; }
        }
      }
      // Öndeki başka trafik aracına çarpma engeli
      if (targetV > 0) {
        for (let j = 0; j < activeCount; j++) {
          if (j === i) continue;
          const o = cars[j];
          if (o.taken) continue;
          const dx = o.x - c.x, dz = o.z - c.z;
          const ahead = dx * fx + dz * fz;
          const side = Math.abs(dx * fz - dz * fx);
          if (ahead > 0 && ahead < 13 && side < 2.8) {
            targetV = Math.min(targetV, ahead < 8.2 ? 0 : o.v);
            if (ahead < 6.0) c.v = 0;
          }
        }
      }
      // Oyuncu arabadaysa mesafe koru (yaya iken gerçekçi çarpışma animasyonu çalışsın!)
      if (state.riding) {
        const d = Math.hypot(playerX - c.x, playerZ - c.z);
        if (d < 12) targetV = 0;
        if (d < 6.2) c.v = 0;
      }

      c.v += (targetV - c.v) * Math.min(1, dt * (targetV < c.v ? 5.8 : 2.2));
      c.p += c.v * c.dir * dt;
      if (c.p > 235) c.p = -235;
      if (c.p < -235) c.p = 235;
      c.x = c.ax === 'z' ? c.rc + c.off : c.p;
      c.z = c.ax === 'z' ? c.p : c.rc + c.off;
      c.mesh.position.set(c.x, 0.03, c.z);

      // Yaya çarpışması -> DRAMATİK KAZA ANİMASYONU + EVE DÖNÜŞ!
      if (state.st === 'play' && !state.riding && state.py < 1.2 && c.v > 1.5 && state.gt > state.carCD) {
        const halfX = c.ax === 'z' ? 1.3 : 2.4;
        const halfZ = c.ax === 'z' ? 2.4 : 1.3;
        if (Math.abs(playerX - c.x) < halfX && Math.abs(playerZ - c.z) < halfZ) {
          state.carCD = state.gt + 4.5;
          if (onCarHit) onCarHit(c, 'walk');
        }
      }
      // Araç kullanırken başka araca çarpma
      if (state.st === 'play' && state.riding && Math.hypot(playerX - c.x, playerZ - c.z) < 3.0 && Math.abs(state.riding.obj.userData.speed) > 3.5 && state.gt > state.carCD) {
        state.carCD = state.gt + 3.5;
        if (onCarHit) onCarHit(c, 'drive');
      }
    }

    // Akıllı Yayalar (kırmızıda durur, kavşaktan rastgele döner!)
    for (let i = 0; i < pp.length; i++) {
      const p = pp[i];
      const pAx = p.ax === 'z' ? 0 : 1;
      let wait = false;
      if (pAx !== a) {
        for (const r of RL) {
          const dist = (r - p.p) * p.dir;
          if (dist > 4.2 && dist < 8.5) { wait = true; break; }
        }
      }
      if (!wait) {
        p.p += p.sp * p.dir * dt;
        p.ph += dt * p.sp * 4.5;
        // Kavşağı geçince %4 şansla yan sokağa dön
        const passedR = RL.find(r => Math.abs(p.p - r) < 0.35 && Math.abs(r) < 220);
        if (passedR !== undefined && Math.random() < 0.04) {
          const oldRc = p.rc;
          p.ax = p.ax === 'z' ? 'x' : 'z';
          p.rc = passedR;
          p.p = oldRc + p.sd;
          p.dir = pk([-1, 1]);
        }
        if (p.p > 228 || p.p < -228) p.dir *= -1;
      } else {
        p.ph = 0;
      }
      const nx = p.ax === 'z' ? p.rc + p.sd : p.p;
      const nz = p.ax === 'z' ? p.p : p.rc + p.sd;
      const pyaw = p.ax === 'z' ? (p.dir > 0 ? 0 : Math.PI) : (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      setPerson(i, nx, 0.14, nz, pyaw, p.ph, p.hasPack);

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
    }

    [torso, pack, hips, neck, head, hair, uArm, fArm, thigh, calf, shoe].forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }

  return {
    cars,
    parked,
    ambulance,
    applyTrafficDensity,
    update
  };
}
