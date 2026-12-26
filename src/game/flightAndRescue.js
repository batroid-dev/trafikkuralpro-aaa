import * as THREE from 'three';
import { state } from '../core/state.js';

export function createFlightAndRescue(scene, airplane, rescueBoat, hud, sound) {
  const splashRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 4.8, 32),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  splashRing.rotation.x = -Math.PI / 2;
  scene.add(splashRing);

  function reset() {
    state.flying = false;
    state.planeSpeed = 0;
    state.planePitch = 0;
    state.planeRoll = 0;
    state.planeYaw = Math.PI;
    state.oceanFlightT = 0;
    state.engineFailed = false;
    state.planeCrashed = false;
    state.rescueT = 0;
    state.splashT = 0;
    airplane.position.set(0, 0.06, -1150);
    airplane.rotation.set(0, Math.PI, 0);
    airplane.userData.planeSmoke.forEach(s => { s.m.visible = false; });
    rescueBoat.visible = false;
    splashRing.material.opacity = 0;
  }

  function update(dt, gasIn, brkIn, steerIn, pitchUp, rig, cam, isXR) {
    if (state.splashT > 0) {
      state.splashT = Math.max(0, state.splashT - dt * 0.6);
      splashRing.scale.setScalar(1 + (1 - state.splashT) * 5.2);
      splashRing.material.opacity = state.splashT * 0.85;
    }

    if (state.planeCrashed && rescueBoat.visible) {
      state.rescueT += dt;
      airplane.position.y = 0.16 + Math.sin(state.gt * 2.4) * 0.15;
      airplane.rotation.z = Math.sin(state.gt * 1.8) * 0.12;
      airplane.userData.planeSmoke.forEach(s => {
        const u = (state.gt * 1.5 + s.off) % 2.4;
        s.m.position.set(Math.sin(state.gt * 4 + s.off) * 0.7, 1.4 + u * 1.9, 4.0 - u * 1.5);
        s.m.scale.setScalar(0.8 + u * 0.85);
      });
      const tx = airplane.position.x + 7.5;
      const tz = airplane.position.z - 4.5;
      rescueBoat.position.x += (tx - rescueBoat.position.x) * Math.min(1, dt * 0.48);
      rescueBoat.position.z += (tz - rescueBoat.position.z) * Math.min(1, dt * 0.48);
      rescueBoat.position.y = -0.15 + Math.sin(state.gt * 3.0) * 0.14;
      rescueBoat.lookAt(airplane.position.x, -0.15, airplane.position.z);
      const bCol = Math.sin(state.gt * 16) > 0 ? 0xff1111 : 0x0088ff;
      rescueBoat.userData.beacon.material.emissive.setHex(bCol);
      rescueBoat.userData.beacon.material.color.setHex(bCol);

      if (!isXR) {
        const ca = state.rescueT * 0.25;
        rig.position.set(airplane.position.x + Math.cos(ca) * 26, 9.8, airplane.position.z + Math.sin(ca) * 26);
        rig.rotation.set(0, 0, 0);
        cam.position.set(0, 0, 0);
        cam.lookAt((airplane.position.x + rescueBoat.position.x) / 2, 1.2, (airplane.position.z + rescueBoat.position.z) / 2);
      }
      return false;
    }

    if (!state.flying) return false;

    airplane.userData.prop.rotation.z += dt * (state.engineFailed ? 6 : 36);
    state.planeYaw -= steerIn * 0.85 * dt;

    if (!state.engineFailed) {
      if (gasIn > 0) state.planeSpeed = Math.min(64, state.planeSpeed + 18 * gasIn * dt);
      else state.planeSpeed = Math.max(airplane.position.y > 2 ? 24 : 0, state.planeSpeed - 6 * dt);
      if (brkIn > 0 && airplane.position.y < 2) state.planeSpeed = Math.max(0, state.planeSpeed - 22 * brkIn * dt);

      const targetPitch = state.planeSpeed > 26 ? (pitchUp ? 0.30 : 0.14) : 0;
      state.planePitch += (targetPitch - state.planePitch) * Math.min(1, dt * 3.0);
      state.planeRoll += (-steerIn * 0.42 - state.planeRoll) * Math.min(1, dt * 4.0);
    } else {
      state.planeSpeed = Math.max(16, state.planeSpeed - 5.2 * dt);
      state.planePitch += (-0.28 - state.planePitch) * Math.min(1, dt * 1.4);
      state.planeRoll = Math.sin(state.gt * 5.0) * 0.26;
      airplane.userData.planeSmoke.forEach(s => {
        s.m.visible = true;
        const u = (state.gt * 2.2 + s.off) % 2.2;
        s.m.position.set(Math.sin(state.gt * 6 + s.off) * 0.6, 1.2 + u * 1.5, 4.0 - u * 1.8);
      });
    }

    airplane.position.x += Math.sin(state.planeYaw) * state.planeSpeed * dt;
    airplane.position.z += Math.cos(state.planeYaw) * state.planeSpeed * dt;
    airplane.position.y = Math.max(0.06, airplane.position.y + Math.sin(state.planePitch) * state.planeSpeed * dt);
    airplane.rotation.set(state.planePitch, state.planeYaw, state.planeRoll);

    // Okyanus üzerinde uçuş sayacı -> motor arızası -> suya iniş -> Sahil Güvenlik kurtarma
    if (airplane.position.z < -1440 && airplane.position.y > 12) {
      state.oceanFlightT += dt;
      if (state.oceanFlightT > 6.0 && !state.engineFailed) {
        state.engineFailed = true;
        sound.beep(180, 0.6, 'sawtooth', 0.2);
        hud.showToast('⚠️ ACİL DURUM! Motor arızalandı — okyanusa kontrollü iniş yapılıyor!', 5, 'danger');
      }
    }
    if (state.engineFailed && airplane.position.y <= 0.35 && airplane.position.z < -1380) {
      state.flying = false;
      state.planeCrashed = true;
      state.splashT = 1.0;
      splashRing.position.set(airplane.position.x, 0.1, airplane.position.z);
      rescueBoat.visible = true;
      rescueBoat.position.set(airplane.position.x + 56, -0.1, airplane.position.z - 42);
      hud.showToast('🛟 Suya güvenle indin! Sahil Güvenlik kurtarma ekibi ulaştı!', 6, 'good');
      return true; // bitiş ekranını tetikle
    }

    // Dış takip kamerası
    if (!isXR) {
      const dist = 16.5;
      const cx = airplane.position.x - Math.sin(state.planeYaw) * dist;
      const cz = airplane.position.z - Math.cos(state.planeYaw) * dist;
      rig.position.set(cx, airplane.position.y + 5.2, cz);
      rig.rotation.set(0, 0, 0);
      cam.position.set(0, 0, 0);
      cam.lookAt(airplane.position.x, airplane.position.y + 1.8, airplane.position.z);
    }
    return false;
  }

  return { reset, update };
}
