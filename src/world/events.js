import * as THREE from 'three';
import { HOME, PL } from './cityData.js';
import { state } from '../core/state.js';
import { createFireTruck } from '../vehicles/specialVehicles.js';

const rn = (a, b) => a + Math.random() * (b - a);

export function createWorldEvents(scene, textures, sound) {
  // === ARDUINO YANGIN EFEKTİ (EVİM) ===
  const fireGroup = new THREE.Group();
  const flames = [];
  const smokes = [];
  for (let i = 0; i < 10; i++) {
    const fm = new THREE.Mesh(
      new THREE.ConeGeometry(rn(0.45, 0.9), rn(1.8, 3.6), 7),
      new THREE.MeshBasicMaterial({
        color: [0xff2a00, 0xff5500, 0xff9900, 0xffdd33][i % 4],
        transparent: true,
        opacity: 0.88,
        toneMapped: false
      })
    );
    fm.position.set(rn(-1.4, 1.4), 1.4, rn(-1.4, 1.4));
    fireGroup.add(fm);
    flames.push({ m: fm, ph: rn(0, 6.28), baseY: rn(1.2, 2.0) });
  }
  for (let i = 0; i < 8; i++) {
    const sm = new THREE.Mesh(
      new THREE.IcosahedronGeometry(rn(0.9, 1.6), 1),
      new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.95, transparent: true, opacity: 0.65 })
    );
    sm.position.set(rn(-1, 1), 3 + i * 1.1, rn(-1, 1));
    fireGroup.add(sm);
    smokes.push({ m: sm, off: i * 0.45 });
  }
  const fireLight = new THREE.PointLight(0xff6b00, 26, 36, 1.4);
  fireLight.position.set(0, 3.2, 0);
  fireGroup.add(fireLight);
  fireGroup.position.set(HOME[0], 0.2, HOME[1] + 2);
  fireGroup.visible = false;
  scene.add(fireGroup);

  // === 112 İTFAİYE ARACI + SU FISKİYESİ ===
  const fireTruck = createFireTruck(textures);
  fireTruck.visible = false;
  scene.add(fireTruck);

  const waterJet = new THREE.Mesh(
    new THREE.ConeGeometry(0.9, 12, 10).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65 })
  );
  waterJet.visible = false;
  scene.add(waterJet);

  // === ŞIK 3D GPS HEDEF İŞARETÇİSİ & YÖN OKU (Hologram sütunu YOK!) ===
  const gpsArrow = new THREE.Group();
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.72);
  arrowShape.lineTo(0.45, -0.35);
  arrowShape.lineTo(0.16, -0.2);
  arrowShape.lineTo(0.16, -0.68);
  arrowShape.lineTo(-0.16, -0.68);
  arrowShape.lineTo(-0.16, -0.2);
  arrowShape.lineTo(-0.45, -0.35);
  arrowShape.closePath();
  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  arrowGeo.rotateX(-Math.PI / 2);
  const arrowMesh = new THREE.Mesh(
    arrowGeo,
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.4, roughness: 0.25, metalness: 0.5, toneMapped: false })
  );
  gpsArrow.add(arrowMesh);
  gpsArrow.visible = false;
  scene.add(gpsArrow);

  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.2, 40),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.85, toneMapped: false })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.visible = false;
  scene.add(targetRing);

  function triggerBoom(onFlash) {
    fireGroup.visible = true;
    state.fireActive = true;
    if (onFlash) onFlash('rgba(255,149,0,0.85)', 520);
    sound.beep(65, 0.75, 'sawtooth', 0.22);
    setTimeout(() => sound.beep(42, 0.7, 'square', 0.2), 150);
  }

  function triggerFireTruck() {
    fireTruck.visible = true;
    state.truckActive = true;
    state.trkT = 0;
    sound.beep(700, 0.3, 'square', 0.16);
    setTimeout(() => sound.beep(900, 0.3, 'square', 0.16), 350);
  }

  function reset() {
    fireGroup.visible = false;
    fireTruck.visible = false;
    waterJet.visible = false;
    state.fireActive = false;
    state.truckActive = false;
    state.trkT = 0;
  }

  function update(dt, playerX, playerY, playerZ, onFireExtinguished) {
    // Yangın animasyonu
    if (fireGroup.visible) {
      flames.forEach(f => {
        const s = 0.8 + Math.sin(state.gt * 14 + f.ph) * 0.28;
        f.m.scale.set(s, 0.85 + Math.cos(state.gt * 16 + f.ph) * 0.3, s);
      });
      smokes.forEach(s => {
        const u = (state.gt * 1.4 + s.off) % 3.2;
        s.m.position.y = 2.8 + u * 3.1;
        s.m.scale.setScalar(0.8 + u * 0.55);
      });
      fireLight.intensity = 22 + Math.sin(state.gt * 19) * 8;
    }

    // İtfaiye: orijinaldeki gibi caddeden (z = 36.7) eve sürüş + kırmızı/mavi siren + su fıskiyesi + söndürme + çıkış
    if (fireTruck.visible) {
      state.trkT += dt;
      const x = Math.max(HOME[0], -5.5 - state.trkT * 14);
      fireTruck.position.set(x, 0.04, 36.7);
      fireTruck.rotation.y = -Math.PI / 2;
      const sirenRed = Math.sin(state.gt * 20) > 0;
      if (fireTruck.userData.l?.material) {
        fireTruck.userData.l.material.color.setHex(sirenRed ? 0xff0000 : 0x2244ff);
        fireTruck.userData.l.material.emissive?.setHex(sirenRed ? 0xff0000 : 0x2244ff);
        fireTruck.userData.l.material.emissiveIntensity = 2.8;
      }

      const spraying = x <= HOME[0] && state.trkT < 8.6;
      waterJet.visible = spraying;
      if (spraying) {
        waterJet.position.set(x, 2.2, 39.5);
        waterJet.lookAt(HOME[0], 1.8, HOME[1] + 2);
      }
      if (state.trkT > 8.6 && fireGroup.visible) {
        fireGroup.visible = false;
        waterJet.visible = false;
        state.fireActive = false;
        if (onFireExtinguished) onFireExtinguished();
      }
      if (state.trkT > 11.2) {
        fireTruck.visible = false;
        waterJet.visible = false;
        state.truckActive = false;
      }
    }

    // 3D GPS Yön Oku & Hedef Halkası
    const mission = state.MQ[state.mi];
    const step = mission && mission.s[state.si];
    if (step && state.st === 'play' && !state.flying && PL[step[0]]) {
      const target = PL[step[0]];
      targetRing.visible = true;
      targetRing.position.set(target[0], 0.22, target[1]);
      const pulse = 1 + Math.sin(state.gt * 4.5) * 0.14;
      targetRing.scale.setScalar(pulse);
      targetRing.material.color.setHex(target[2] || 0x10b981);

      gpsArrow.visible = true;
      gpsArrow.position.set(playerX, playerY + (state.riding ? 3.25 : 2.65) + Math.sin(state.gt * 3.8) * 0.12, playerZ);
      const ang = Math.atan2(target[0] - playerX, target[1] - playerZ);
      gpsArrow.rotation.set(0, ang, 0);
    } else {
      gpsArrow.visible = false;
      targetRing.visible = false;
    }
  }

  return {
    fireGroup,
    fireTruck,
    triggerBoom,
    triggerFireTruck,
    reset,
    update
  };
}
