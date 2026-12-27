import * as THREE from 'three';
import { state } from '../core/state.js';
import { VEH_SPECS, ALL_VEH_KEYS } from '../vehicles/specs.js';
import { createHybridVehicle } from '../vehicles/modelLoader.js';

export function createMenuShowroom(scene, camera, textures, callbacks) {
  const showroomGroup = new THREE.Group();
  scene.add(showroomGroup);

  // Şık dönen dairesel showroom platformu (Egeport merkezinin hemen dışında yüksekte pürüzsüz stüdyo)
  const SHOWROOM_POS = new THREE.Vector3(0, 120, 0);
  showroomGroup.position.copy(SHOWROOM_POS);

  const stageFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(5.8, 6.4, 0.36, 48),
    new THREE.MeshPhysicalMaterial({ color: 0x101622, roughness: 0.18, metalness: 0.72, clearcoat: 1, envMapIntensity: 1.8 })
  );
  stageFloor.position.y = -0.18;
  stageFloor.receiveShadow = true;
  showroomGroup.add(stageFloor);

  // Zarif stüdyo zemin halkası & çevre platformu
  const ringTrim = new THREE.Mesh(
    new THREE.TorusGeometry(5.82, 0.05, 10, 64).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.2, toneMapped: false })
  );
  ringTrim.position.y = 0.01;
  showroomGroup.add(ringTrim);

  // Geniş koyu yansımalı stüdyo çevresi (ufuk çizgisini temizler, araba kontrastını patlatır)
  const studioRing = new THREE.Mesh(
    new THREE.RingGeometry(6.35, 36, 48),
    new THREE.MeshStandardMaterial({ color: 0x0c1320, roughness: 0.48, metalness: 0.55 })
  );
  studioRing.rotation.x = -Math.PI / 2;
  studioRing.position.y = -0.22;
  showroomGroup.add(studioRing);

  // Dengeli stüdyo spot aydınlatması
  const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.4);
  keyLight.position.set(10, 12, 9);
  keyLight.target.position.copy(SHOWROOM_POS);
  showroomGroup.add(keyLight, keyLight.target);
  const rimLight = new THREE.PointLight(0x38bdf8, 55, 24, 1.4);
  rimLight.position.set(-7, 4.2, -5.5);
  showroomGroup.add(rimLight);
  const warmLight = new THREE.PointLight(0xffb86c, 42, 24, 1.4);
  warmLight.position.set(7, 3.6, 5.5);
  showroomGroup.add(warmLight);

  let currentCar = null;
  const carHolder = new THREE.Group();
  showroomGroup.add(carHolder);

  function showVehicleInShowroom(vehKey) {
    if (currentCar) {
      carHolder.remove(currentCar);
      currentCar = null;
    }
    const spec = VEH_SPECS[vehKey] || VEH_SPECS.togg;
    currentCar = createHybridVehicle(vehKey, spec.col, textures);
    currentCar.position.set(0, 0, 0);
    currentCar.rotation.set(0, 0, 0);
    carHolder.add(currentCar);
    // Araç boyutuna göre otomatik ideal showroom mesafesi
    state.showroomDist = spec.type === 'truck' ? 12.6 : spec.type === 'van' ? 9.8 : (spec.type === 'moto' || spec.type === 'ebike') ? 6.4 : 8.4;
    renderSpecCard(spec);
  }

  function renderSpecCard(sp) {
    const el = document.getElementById('veh-specs');
    if (!el) return;
    const spdPct = Math.round(((sp.maxBoost || 1) / 1.24) * 100);
    const accPct = Math.round(((sp.accel || 1) / 1.42) * 100);
    const brkPct = Math.round(((sp.brake || 1) / 1.32) * 100);
    const grpPct = Math.round(((sp.grip || 1) / 1.26) * 100);
    el.innerHTML = `
      <div class="v-spec-hd">
        <span>${sp.ev ? '⚡' : '🚘'} ${sp.brand}</span>
        <span class="tag">${sp.glbHint || sp.cat}</span>
      </div>
      <div class="v-bars">
        <div class="v-bar-item"><span>Hız</span><div class="v-track"><div class="v-fill" style="width:${spdPct}%"></div></div></div>
        <div class="v-bar-item"><span>İvme</span><div class="v-track"><div class="v-fill" style="width:${accPct}%"></div></div></div>
        <div class="v-bar-item"><span>Fren</span><div class="v-track"><div class="v-fill" style="width:${brkPct}%"></div></div></div>
        <div class="v-bar-item"><span>Tutuş</span><div class="v-track"><div class="v-fill" style="width:${grpPct}%"></div></div></div>
      </div>
    `;
  }

  const SHOWCASE_ORDER = ['porsche', 'bmw', 'mercedes', 'mustang', 'audi', 'rangerover', 'tesla', 'togg'];
  let showcaseIdx = 0;
  let showcaseTimer = 0;

  function buildGarageUI() {
    const grid = document.getElementById('veh-grid');
    if (grid) {
      grid.innerHTML = '';
      ALL_VEH_KEYS.forEach(key => {
        const sp = VEH_SPECS[key];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'v-tile' + (state.selectedVeh === key ? ' sel' : '');
        const hex = '#' + sp.col.toString(16).padStart(6, '0');
        btn.innerHTML = `
          <div class="v-tile-top">
            <span class="v-dot" style="background:${hex}"></span>
            <span class="v-cat">${sp.cat}</span>
          </div>
          <div class="v-name">${sp.brand}</div>
        `;
        btn.onclick = () => {
          state.selectedVeh = key;
          grid.querySelectorAll('.v-tile').forEach(x => x.classList.remove('sel'));
          btn.classList.add('sel');
          showVehicleInShowroom(key);
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(key);
        };
        grid.appendChild(btn);
      });
    }
    showVehicleInShowroom(SHOWCASE_ORDER[0]);
  }

  // Fareyle sürükleyerek 360° inceleme
  const dragZone = document.getElementById('showroom-drag-zone');
  let lastX = 0, lastY = 0;
  if (dragZone) {
    dragZone.addEventListener('pointerdown', e => {
      state.showroomDragging = true;
      state.showroomAutoSpin = false;
      lastX = e.clientX; lastY = e.clientY;
      dragZone.setPointerCapture(e.pointerId);
    });
    dragZone.addEventListener('pointermove', e => {
      if (!state.showroomDragging) return;
      state.showroomYaw -= (e.clientX - lastX) * 0.008;
      state.showroomPitch = THREE.MathUtils.clamp(state.showroomPitch + (e.clientY - lastY) * 0.004, 0.08, 0.65);
      lastX = e.clientX; lastY = e.clientY;
    });
    const endDrag = () => { state.showroomDragging = false; };
    dragZone.addEventListener('pointerup', endDrag);
    dragZone.addEventListener('pointercancel', endDrag);
    dragZone.addEventListener('wheel', e => {
      state.showroomDist = THREE.MathUtils.clamp(state.showroomDist + e.deltaY * 0.004, 4.6, 12.0);
    }, { passive: true });
  }

  function update(dt) {
    const isMenu = state.st === 'menu';
    showroomGroup.visible = isMenu;
    if (!isMenu) return;

    if (state.showroomAutoSpin) state.showroomYaw += dt * 0.24;
    showcaseTimer += dt;
    if (showcaseTimer >= 5.5 && !state.showroomDragging) {
      showcaseTimer = 0;
      showcaseIdx = (showcaseIdx + 1) % SHOWCASE_ORDER.length;
      showVehicleInShowroom(SHOWCASE_ORDER[showcaseIdx]);
    }
    const r = state.showroomDist;
    const p = state.showroomPitch;
    camera.position.set(
      SHOWROOM_POS.x + Math.sin(state.showroomYaw) * Math.cos(p) * r,
      SHOWROOM_POS.y + Math.sin(p) * r + 0.45,
      SHOWROOM_POS.z + Math.cos(state.showroomYaw) * Math.cos(p) * r
    );
    // Alt panelin üstündeki açık alanda tam ortalama için lookAt hedefi aşağı kaydırılır
    camera.lookAt(SHOWROOM_POS.x, SHOWROOM_POS.y - 1.55, SHOWROOM_POS.z);
  }

  buildGarageUI();

  return {
    showroomGroup,
    showVehicleInShowroom,
    update
  };
}
