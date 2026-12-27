import './styles/main.css';
import * as THREE from 'three';
import { state, RADIO_STATIONS, RL, GFX_NAMES } from './core/state.js';
import { createRendererSystem } from './core/renderer.js';
import { createPBRTextures } from './core/textures.js';
import { createAtmosphereSystem } from './env/atmosphere.js';
import { createOceanSystem } from './env/ocean.js';
import { VEH_SPECS } from './vehicles/specs.js';
import { createHybridVehicle } from './vehicles/modelLoader.js';
import { updateDashScreen, updateRadioScreen } from './vehicles/carBuilder.js';
import { createMirrorSystem } from './vehicles/mirrors.js';
import { createAirplane, createRescueBoat } from './vehicles/specialVehicles.js';
import { createVehiclePhysics } from './physics/vehiclePhysics.js';
import { CITIES, PL, HOME, RADAR_GATES, createCollisionRegistry, overpassHeight, onRoad, inCrosswalk, getSpeedLimit, isDesert } from './world/cityData.js';
import { buildRoadsAndTrafficSystem } from './world/roads.js';
import { buildCityBuildings } from './world/buildings.js';
import { buildStreetFurniture } from './world/streetFurniture.js';
import { buildFoliage } from './world/foliage.js';
import { buildOuterCities } from './world/outerCities.js';
import { buildTrafficAndPeople } from './world/traffic.js';
import { createWorldEvents } from './world/events.js';
import { createSoundEngine } from './audio/soundEngine.js';
import { initSignAssets, SQ, QC, QS, QJ, QL, QMATH, OM_MISSION, MP_DRV, AIRPORT_MISSION } from './game/questions.js';
import { createFlightAndRescue } from './game/flightAndRescue.js';
import { createTutorialSystem } from './game/tutorial.js';
import { createMenuShowroom } from './ui/menuShowroom.js';
import { createHudSystem } from './ui/hud.js';
import { setupMobileControls } from './ui/mobileControls.js';
import { createVRSystem } from './ui/vrSystem.js';

const pk = arr => arr[Math.floor(Math.random() * arr.length)];

// === 1. ÇEKİRDEK SİSTEMLER ===
initSignAssets();
const rootEl = document.getElementById('canvas-root');
const gfx = createRendererSystem(rootEl);
const { renderer, scene, camera, rig } = gfx;
const textures = createPBRTextures();
const atmosphere = createAtmosphereSystem(renderer, scene, rig);
gfx.bindSunLight(atmosphere.sun);
const ocean = createOceanSystem(scene);
atmosphere.bindOceanUniforms(ocean.uniforms);
const sound = createSoundEngine();
const col = createCollisionRegistry();
const mirrors = createMirrorSystem(renderer, scene);
const vehiclePhysics = createVehiclePhysics(scene);

// === 2. DÜNYA & ŞEHİRLER (Menüde gizlenerek showroom 60 FPS akar!) ===
const worldGroup = new THREE.Group();
scene.add(worldGroup);
worldGroup.add(ocean.mesh);
const roadsSys = buildRoadsAndTrafficSystem(worldGroup, textures, col);
const { emissiveBuildings } = buildCityBuildings(worldGroup, textures, col);
atmosphere.registerMaterials(roadsSys.roadMats, emissiveBuildings, textures.dryRough, textures.wetRough);
buildStreetFurniture(worldGroup, atmosphere, col);
buildFoliage(worldGroup, textures, col);

const airplane = createAirplane(textures);
const rescueBoat = createRescueBoat();
worldGroup.add(rescueBoat);
buildOuterCities(worldGroup, textures, roadsSys.roadMats, col, airplane);

const trafficSys = buildTrafficAndPeople(worldGroup, textures, roadsSys);
const eventsSys = createWorldEvents(worldGroup, textures, sound);

// === 3. SÜRÜLEBİLİR 14 ARAÇ FİLOSU ===
const RIDEABLE = [];
let starterCityCar = null;
let starterHomeCar = null;

const FLEET_SPAWNS = [
  [-24, 30.95, 0x1d4ed8, Math.PI / 2, 'bmw'],
  [-5, 30.95, 0xc8d0da, Math.PI / 2, 'mercedes'],
  [8, 30.95, 0xc81d25, Math.PI / 2, 'porsche'],
  [-62, 30.95, 0xf1f5f9, Math.PI / 2, 'tesla'],
  [-83.5, 30.95, 0x064e3b, Math.PI / 2, 'rangerover'],
  [44, 30.95, 0xea580c, Math.PI / 2, 'mustang'],
  [56.5, 30.95, 0x047857, Math.PI / 2, 'peugeot'],
  [-30.95, -14, 0x334155, 0, 'audi'],
  [-30.95, 12, 0xb91c1c, 0, 'vw'],
  [0, -30.95, 0xf8fafc, Math.PI / 2, 'ford'],
  [-52, -30.95, 0x1e3a8a, Math.PI / 2, 'truck'],
  [18, 30.95, 0xe63946, Math.PI / 2, 'moto'],
  [-45, 30.95, 0x0ea5e9, Math.PI / 2, 'ebike'],
  [22, -935, 0xc81d25, 0, 'porsche'],
  [-22, -935, 0xf1f5f9, 0, 'tesla'],
  [935, 22, 0x064e3b, Math.PI / 2, 'rangerover'],
  [-935, 22, 0xb91c1c, Math.PI / 2, 'togg'],
  [22, 935, 0xc8d0da, 0, 'mercedes'],
  [-94, 41, 0xdc2626, 0, 'porsche'],
  [48, -28, 0x2563eb, 0, 'audi'],
  [-56, 30.95, 0xea580c, Math.PI / 2, 'mustang'],
  [12, -30.95, 0xb91c1c, Math.PI / 2, 'togg'],
  [-70, 30.95, 0x0f172a, Math.PI / 2, 'mercedes']
];

FLEET_SPAWNS.forEach(([x, z, color, ry, sk]) => {
  const c = createHybridVehicle(sk, color, textures);
  c.position.set(x, 0.02, z);
  c.rotation.y = ry;
  worldGroup.add(c);
  RIDEABLE.push(c);
});

const ccar = createHybridVehicle('porsche', 0xe63946, textures);
ccar.visible = false;
worldGroup.add(ccar);
let crashHit = 0;

function applyStarterVehicle() {
  if (starterCityCar) {
    worldGroup.remove(starterCityCar);
    const i = RIDEABLE.indexOf(starterCityCar);
    if (i >= 0) RIDEABLE.splice(i, 1);
  }
  if (starterHomeCar) {
    worldGroup.remove(starterHomeCar);
    const i = RIDEABLE.indexOf(starterHomeCar);
    if (i >= 0) RIDEABLE.splice(i, 1);
  }
  // Çeşitli ikonik başlangıç araçları (sadece TOGG değil!)
  starterCityCar = createHybridVehicle('porsche', 0xdc2626, textures);
  starterCityCar.position.set(-13.5, 0.02, 30.95);
  starterCityCar.rotation.y = Math.PI / 2;
  worldGroup.add(starterCityCar);
  RIDEABLE.unshift(starterCityCar);

  starterHomeCar = createHybridVehicle('bmw', 0x1d4ed8, textures);
  starterHomeCar.position.set(-78.5, 0.02, 36.2);
  starterHomeCar.rotation.y = Math.PI / 2;
  worldGroup.add(starterHomeCar);
  RIDEABLE.unshift(starterHomeCar);
}
applyStarterVehicle();

// === 4. UI, EĞİTİM, UÇUŞ & VR ===
const hud = createHudSystem({
  onAnswer: answerQuiz,
  onResume: resumeGame,
  onRestart: restartGame
});
const tut = createTutorialSystem(hud, sound);
const flight = createFlightAndRescue(scene, airplane, rescueBoat, hud, sound);
const vr = createVRSystem(renderer, rig, camera);
const showroom = createMenuShowroom(scene, camera, textures, {
  onSelectVehicle: () => applyStarterVehicle()
});

// === 5. OYUN MANTIĞI & ETKİLEŞİMLER ===
function loseHP(amount, reason) {
  if (state.demoMode) {
    hud.showToast(`🧪 Jüri Demo: ${reason}`, 3.0);
    return false;
  }
  state.hp = Math.max(0, state.hp - amount);
  hud.flashScreen('rgba(220,38,38,0.55)', 320);
  sound.beep(180, 0.35, 'sawtooth', 0.16);
  if (state.hp <= 0) {
    state.msg = `💔 Canların tükendi!\nSon sebep: ${reason}\nTekrar deneyerek tüm kurallarda ustalaşabilirsin!`;
    state.st = 'end';
    hud.renderQuizOverlay();
    return true;
  }
  hud.showToast(`💔 ${reason} (Kalan can: ${state.hp})`, 4.0, 'danger');
  return false;
}

const lastSW = new THREE.Vector3(HOME[0], 0, HOME[1]);

function askQuiz(ctx, data) {
  if (state.st !== 'play' || state.hp <= 0) return;
  let q = null;
  if (ctx === 'sg') {
    const s = SQ[data.t];
    q = [s[0], s[1], s[2], data.t];
  } else if (ctx === 'cw') {
    q = pk(QC);
  } else if (ctx === 'sw') {
    q = pk(QS);
  } else if (ctx === 'jw') {
    q = QJ;
  } else if (ctx === 'math') {
    q = pk(QMATH);
  } else if (ctx === 'tl') {
    const s = pk(QL);
    q = [s[0], s[1], s[2], s[3]];
  }
  if (!q) return;

  // Şıkları karıştır (orijinaldeki gibi)
  const opts = q[1].map((txt, idx) => ({ txt, ok: idx === q[2] }));
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  const ansIdx = opts.findIndex(o => o.ok);
  const tops = {
    cw: 'Yaya geçidi',
    jw: 'Yolun ortası',
    sg: 'Trafik levhası',
    tl: 'Trafik ışığı',
    sw: 'Kaldırım',
    math: 'Yol-Hız-Zaman'
  };

  state.cq = {
    t: q[0],
    o: opts.map(o => o.txt),
    a: ansIdx,
    ctx,
    top: tops[ctx] || 'Trafik Kuralı',
    img: (ctx === 'sg' || ctx === 'tl') ? q[3] : null,
    signKey: ctx === 'sg' ? data?.t : null,
    cw: ctx === 'cw' ? data : null,
    pts: 100
  };
  state.st = 'quiz';
  hud.renderQuizOverlay();
}

function answerQuiz(i) {
  if (!state.cq) return;
  const q = state.cq;
  state.cq = null;
  if (i !== q.a) {
    const right = q.o[q.a];
    return crash(`Yanlış cevap! Doğrusu: «${right}».`, q.top);
  }

  // Doğru cevap: yeşil flaş + melodi + anında oyuna devam (ara bilgi kartı yok!)
  state.score += q.pts || 100;
  sound.good();
  hud.flashScreen('rgba(102,255,153,0.34)', 280);
  if (q.ctx === 'sg' && q.signKey && !state.learnedSigns.has(q.signKey)) {
    state.learnedSigns.add(q.signKey);
    hud.updateHUD(rig.position.x, rig.position.z);
    hud.showToast(`📘 Yeni Levha Öğrenildi! (${state.learnedSigns.size}/12) +100`, 4.0, 'good');
  } else if (q.ctx === 'cw' && q.cw) {
    q.cw.u = state.gt + 16;
    hud.showToast('✅ Harika! Araçlar durdu, güvenle geç. (+100)', 4.0, 'good');
  } else if (q.ctx === 'jw') {
    rig.position.set(lastSW.x, 0, lastSW.z);
    hud.showToast('✅ Doğru! Yaya geçidini kullanalım. (+100)', 4.0, 'good');
  } else {
    hud.showToast('✅ Çok doğru! +100 Puan', 3.5, 'good');
  }
  hud.hideOverlays();
  state.st = 'play';
  state.cd = state.gt + 2.0;
}

function damageCar(obj, amt) {
  const u = obj.userData;
  if (u.carHp === undefined) u.carHp = 100;
  u.carHp = Math.max(10, u.carHp - amt);
  if (u.hood && u.type !== 'moto' && u.type !== 'ebike') {
    u.hood.rotation.x = -(100 - u.carHp) * 0.0022;
    u.hood.position.y = 0.66 - (100 - u.carHp) * 0.0012;
  }
  if (u.dmgSmoke) u.dmgSmoke.visible = u.carHp < 55;
  updateRadioScreen(RADIO_STATIONS[state.radioIdx], u.carHp, u.fuel, u.spec?.ev);
  if (u.carHp <= 25) hud.showToast("⚠️ ARAÇ ARIZALANDI! Egeport SANAYİ'ye gidip tamir ettir!", 4.0, 'danger');
}

function crash(m, tp) {
  if (state.st !== 'play' && state.st !== 'quiz') return;
  state.errs[tp] = (state.errs[tp] || 0) + 1;
  state.score = Math.max(0, state.score - 50);
  state.msg = `${m} (-1 Can) Eve geri dönüyorsun.`;
  state.after = 'respawn';
  hud.hideOverlays();
  if (state.riding) {
    const obj = state.riding.obj;
    rig.position.set(obj.position.x, 0, obj.position.z);
    obj.userData.speed = 0;
    state.riding = null;
    state.engineOn = false;
    state.beltOn = false;
    state.blinkDir = 0;
    if (!renderer.xr.isPresenting) {
      camera.position.set(0, 1.58, 0);
      camera.rotation.set(0, 0, 0);
    }
    hud.updateHUD(rig.position.x, rig.position.z);
    mobile.updateUI();
    sound.updateEngine(false, 0, null, false);
  }
  camera.getWorldDirection(dv);
  dv.y = 0;
  if (dv.lengthSq() < 0.001) dv.set(0, 0, -1);
  dv.normalize();
  state.crashDx = dv.x * 0.77 - dv.z * 0.64;
  state.crashDz = dv.z * 0.77 + dv.x * 0.64;
  ccar.position.set(rig.position.x + state.crashDx * 18, 0.03, rig.position.z + state.crashDz * 18);
  ccar.rotation.set(0, 0, 0);
  ccar.lookAt(rig.position.x, 0.03, rig.position.z);
  ccar.visible = true;
  state.st = 'crash';
  state.crashT = 0;
  crashHit = 0;
  sound.beep(420, 0.35, 'square', 0.16);
  setTimeout(() => sound.beep(420, 0.35, 'square', 0.16), 220);
}

function crashAnim(dt) {
  state.crashT += Math.max(dt, 0.016);
  const ct = state.crashT;
  const d = ct < 0.85 ? 18 * (1 - (ct / 0.85) ** 2) : -(ct - 0.85) * 16;
  ccar.position.set(rig.position.x + state.crashDx * d, 0.03, rig.position.z + state.crashDz * d);
  if (ct >= 0.85 && !crashHit) {
    crashHit = 1;
    hud.flashScreen('rgba(255,255,255,0.95)', 360);
    sound.beep(60, 0.55, 'square', 0.24);
    sound.beep(140, 0.35, 'sawtooth', 0.20);
  }
  if (crashHit) {
    rig.position.y = Math.sin(ct * 60) * 0.12 * Math.max(0, 1.5 - ct);
    if (!renderer.xr.isPresenting) camera.rotation.z = Math.min(1, (ct - 0.85) * 4) * 0.45;
  }
  if (ct > 1.65) {
    ccar.visible = false;
    rig.position.y = 0;
    camera.rotation.z = 0;
    if (!loseHP(1, 'Trafik kazası geçirdiğin için canın kalmadı.')) {
      state.st = 'info';
      hud.renderQuizOverlay();
    }
  }
}

function advanceMission() {
  const m = state.MQ[state.mi];
  const s = m?.s[state.si];
  if (!s) return;
  state.score += s[2];
  sound.good();
  state.msg = `${s[1]} (+${s[2]})`;
  if (s[3] === 'boom') eventsSys.triggerBoom((colStr, ms) => hud.flashScreen(colStr, ms));
  if (s[3] === 'truck') eventsSys.triggerFireTruck();
  if (s[3] === 'pilot') {
    state.pilotLicense = true;
    if (state.riding) state.riding.obj.userData.speed = 0;
  }
  state.after = s[3] === 'math' ? 'math' : '';
  state.si++;
  if (state.si >= m.s.length) {
    state.mi++;
    state.si = 0;
    state.msg += `\n✅ Görev tamam: ${m.n}!`;
    if (state.mi === 1) {
      state.msg += '\n\n🎉 SÜRÜCÜ İZNİ KAZANDIN! Evin veya İtfaiye önündeki araca [F] tuşuyla binip şehirlere gidebilirsin!';
    }
    if (state.mi < state.MQ.length) state.msg += `\nSıradaki görev: ${state.MQ[state.mi].n}`;
  } else {
    state.msg += `\nSıradaki hedef: ${m.s[state.si][0]}`;
  }
  state.st = 'info';
  hud.renderQuizOverlay();
}

function resumeGame() {
  hud.hideOverlays();
  if (state.after === 'respawn') {
    state.after = '';
    state.st = 'play';
    respawnPlayer();
    hud.updateHUD(rig.position.x, rig.position.z);
    mobile.updateUI();
    hud.showToast('🏠 Evine döndün! Yola dikkatli çık.', 2.6);
    return;
  }
  if (state.after === 'math') {
    state.after = '';
    return askQuiz('math');
  }
  state.after = '';
  state.st = 'play';
  state.cd = state.gt + 1.5;
  if (state.mi >= state.MQ.length && !state.pilotLicense) {
    state.msg = '🎉 Tebrikler! Tüm görevleri başarıyla tamamladın!';
    state.st = 'end';
    hud.renderQuizOverlay();
  }
}

function respawnPlayer() {
  state.py = state.vy = 0;
  state.riding = null;
  state.beltOn = false;
  state.engineOn = false;
  rig.position.set(HOME[0], 0, HOME[1]);
  lastSW.copy(rig.position);
  state.yaw = 0;
  state.pitch = 0;
  rig.rotation.set(0, 0, 0);
  camera.position.set(0, renderer.xr.isPresenting ? 0 : 1.58, 0);
  camera.rotation.set(0, 0, 0);
  state.cd = state.gt + 2.5;
  state.evT = 90 + Math.random() * 60;
}

function restartGame() {
  state.score = 0;
  state.hp = 3;
  state.gear = 1;
  state.cwCount = 0;
  state.beltOn = false;
  state.beltRewardedMi = -1;
  state.lightsOn = state.D === 2;
  state.desertLightAwarded = false;
  state.blinkDir = 0;
  state.engineOn = false;
  state.learnedSigns.clear();
  state.errs = {};
  state.mi = 0;
  state.si = 0;
  state.brd = 0;
  state.sgT = 0;
  state.redCD = state.pedCD = state.carCD = state.speedCD = state.radarCD = state.zoneCD = state.offCD = state.overSpdT = 0;
  state.evT = 90 + Math.random() * 60;
  state.pilotLicense = false;
  ccar.visible = false;
  roadsSys.SGN.forEach(q => { q.c = 0; });
  roadsSys.CW.forEach(w => { w.u = 0; });
  state.MQ = [OM_MISSION, ...[...MP_DRV].sort(() => Math.random() - 0.5), AIRPORT_MISSION];
  eventsSys.reset();
  flight.reset();
  hud.hideOverlays();
  state.st = 'play';
  worldGroup.visible = true;
  lastShadowX = 99999;
  lastShadowZ = 99999;
  renderer.shadowMap.needsUpdate = true;
  respawnPlayer();
  document.getElementById('menu')?.classList.add('hidden');
  document.getElementById('hud')?.classList.add('active');
  hud.showToast(`🚶 AŞAMA 1: ${state.MQ[0].n} · [Shift] Koş, önce görevi tamamla!`, 5.5);
}

function startPlay() {
  sound.init();
  atmosphere.applyAtmosphere(state.D);
  gfx.applyGraphics(state.GFX);
  restartGame();
}

function returnToMenu() {
  state.st = 'menu';
  state.riding = null;
  state.flying = false;
  document.getElementById('hud')?.classList.remove('active');
  document.getElementById('menu')?.classList.remove('hidden');
  showroom.showVehicleInShowroom(state.selectedVeh);
  sound.updateEngine(false, 0, null, false);
}

function toggleEngine() {
  if (!state.riding) return;
  state.engineOn = !state.engineOn;
  sound.beep(state.engineOn ? 320 : 160, 0.2, 'triangle', 0.14);
  hud.showToast(state.engineOn ? '⏻ Motor ÇALIŞTI' : '⏻ Motor DURDURULDU', 1.8, state.engineOn ? 'good' : '');
  if (state.engineOn && state.activeTut === 'cockpit' && state.tutStepIdx === 0) tut.advance();
}

function toggleBelt() {
  if (!state.riding) return;
  state.beltOn = !state.beltOn;
  sound.beep(state.beltOn ? 780 : 320, 0.1, 'triangle', 0.1);
  if (state.beltOn && state.beltRewardedMi !== state.mi) {
    state.beltRewardedMi = state.mi;
    state.score += 30;
    hud.showToast('🔒 Emniyet kemeri takıldı! (+30 Güvenlik)', 2.4, 'good');
  } else {
    hud.showToast(state.beltOn ? '🔒 Kemer Takılı' : '🔓 Kemer Çıkarıldı', 1.8);
  }
  if (state.beltOn && state.activeTut === 'cockpit' && state.tutStepIdx === 1) tut.advance();
}

function setSignal(dir) {
  if (!state.riding) return;
  state.blinkDir = state.blinkDir === dir ? 0 : dir;
  sound.beep(520, 0.05, 'square', 0.06);
  if (state.blinkDir !== 0 && state.activeTut === 'cockpit' && state.tutStepIdx === 2) tut.advance();
}

function shiftGear() {
  if (!state.riding) return;
  state.gear = (state.gear % 6) + 1;
  sound.beep(260 + state.gear * 45, 0.08, 'triangle', 0.09);
  hud.showToast(`⚙️ Vites ${state.gear}`, 1.2);
}

function toggleRadio() {
  if (!state.riding) return;
  state.radioIdx = (state.radioIdx + 1) % RADIO_STATIONS.length;
  updateRadioScreen(RADIO_STATIONS[state.radioIdx], state.riding.obj.userData.carHp, state.riding.obj.userData.fuel, state.riding.obj.userData.spec?.ev);
  hud.showToast(`📻 ${RADIO_STATIONS[state.radioIdx]}`, 1.8);
}

function toggleCam() {
  if (!state.riding) return;
  state.camMode = 1 - state.camMode;
  const rainLens = document.getElementById('rain-lens');
  if (rainLens) rainLens.classList.toggle('active', state.D === 2 && state.camMode === 1);
  hud.showToast(state.camMode === 1 ? '🎥 Kokpit Kamerası (Canlı Aynalar)' : '🎥 Dış Takip Kamerası', 1.6);
}

function mountRide() {
  if (state.st !== 'play') return;
  if (state.flying) {
    hud.showToast('✈️ Uçuş sırasında uçaktan inemezsin!', 2.2);
    return;
  }
  // İniş
  if (state.riding) {
    const obj = state.riding.obj;
    const rx = obj.position.x + Math.cos(obj.rotation.y) * 2.8;
    const rz = obj.position.z - Math.sin(obj.rotation.y) * 2.8;
    obj.userData.speed = 0;
    state.riding = null;
    state.engineOn = false;
    state.beltOn = false;
    state.blinkDir = 0;
    state.py = 0;
    state.vy = 0;
    state.pitch = 0;
    state.yaw = obj.rotation.y + Math.PI;
    state.doorTarget = obj;
    state.doorAnim = 1.0;
    const blocked = col.hit(rx, rz, 0.4);
    rig.position.set(blocked ? obj.position.x : rx, 0, blocked ? obj.position.z : rz);
    rig.rotation.set(0, state.yaw, 0);
    camera.position.set(0, renderer.xr.isPresenting ? 0 : 1.58, 0);
    camera.rotation.set(0, 0, 0);
    document.getElementById('rain-lens')?.classList.remove('active');
    sound.updateEngine(false, 0, null, false);
    hud.updateHUD(rig.position.x, rig.position.z);
    mobile.updateUI();
    hud.showToast('🚪 Araçtan indin.', 1.6);
    return;
  }

  // Uçağa biniş
  if (state.pilotLicense && Math.hypot(rig.position.x - airplane.position.x, rig.position.z - airplane.position.z) < 18) {
    state.flying = true;
    state.planeSpeed = 12;
    state.planeYaw = Math.PI;
    state.planePitch = 0;
    state.planeRoll = 0;
    state.oceanFlightT = 0;
    state.engineFailed = false;
    state.planeCrashed = false;
    hud.updateHUD(airplane.position.x, airplane.position.z);
    mobile.updateUI();
    hud.showToast('✈️ Bozkurtport Jet Kalkışa Hazır! [W] Gaz · [Boşluk] Tırman!', 4.5, 'good');
    return;
  }

  // Ömer Operasyonu tamamlanmadan arabaya binilemez (Jüri Demo hariç)
  if (state.mi < 1 && !state.demoMode) {
    sound.beep(240, 0.2, 'triangle', 0.14);
    hud.showToast("🚶 Önce Ömer Operasyonu'nu bitirip İtfaiye'yi çağır!", 4.0);
    return;
  }

  // En yakın aracı bul (18m yarıçap: filo + park halindeki + trafikteki araçlar)
  let best = null, bestType = '', bestD = 18;
  for (const obj of RIDEABLE) {
    const d = Math.hypot(rig.position.x - obj.position.x, rig.position.z - obj.position.z);
    if (d < bestD) { bestD = d; best = obj; bestType = 'ride'; }
  }
  for (const c of trafficSys.cars) {
    if (c.taken || !c.mesh.visible) continue;
    const d = Math.hypot(rig.position.x - c.x, rig.position.z - c.z);
    if (d < bestD) { bestD = d; best = c; bestType = 'traffic'; }
  }
  for (const p of trafficSys.parked) {
    if (p.taken || !p.mesh.visible) continue;
    const d = Math.hypot(rig.position.x - p.x, rig.position.z - p.z);
    if (d < bestD) { bestD = d; best = p; bestType = 'parked'; }
  }
  if (!best) {
    hud.showToast('🚘 18m içinde araç yok! Yola veya park halindeki araca yaklaş [F]', 2.5);
    return;
  }

  let carObj = best;
  if (bestType === 'traffic' || bestType === 'parked') {
    best.taken = true;
    best.mesh.visible = false;
    const specKey = ['vw', 'rangerover', 'peugeot', 'bmw', 'ford'][(best.variant ?? best.i ?? 0) % 5];
    carObj = createHybridVehicle(specKey, best.color, textures);
    carObj.position.set(best.x, 0.02, best.z);
    carObj.rotation.y = best.ry;
    worldGroup.add(carObj);
    RIDEABLE.push(carObj);
  }

  state.riding = { obj: carObj };
  state.gear = 1;
  state.beltOn = false;
  state.blinkDir = 0;
  state.camMode = 0; // Başlangıçta dış kamerada sculpted modeli görsün, [C] ile kokpite geçsin
  state.engineOn = true; // Kullanımı kolay, [G] ile durdurulup çalıştırılabilir
  state.doorTarget = carObj;
  state.doorAnim = 1.0;
  state.yaw = carObj.rotation.y;
  state.pitch = 0;
  state.carCD = state.gt + 2.5;
  state.pedCD = state.gt + 2.5;
  updateRadioScreen(RADIO_STATIONS[state.radioIdx], carObj.userData.carHp, carObj.userData.fuel, carObj.userData.spec?.ev);
  sound.beep(280, 0.22, 'triangle', 0.14);
  hud.updateHUD(carObj.position.x, carObj.position.z);
  mobile.updateUI();
  hud.showToast(`🚘 ${carObj.userData.spec.brand} · [K] Kemer · [C] Kokpit · [Q/E] Sinyal`, 3.6, 'good');
  if (!state.tutDone.has('cockpit') && state.tutEnabled) tut.start('cockpit');
}

function jump() {
  if (state.riding || state.flying) return;
  if (state.st === 'play' && state.py <= 0 && state.vy <= 0) state.vy = 5.4;
}

// Mobil Kontroller
const mobile = setupMobileControls({
  onJump: jump,
  onMount: mountRide,
  onToggleMap: () => hud.toggleBigMap(),
  onToggleAlbum: () => hud.toggleAlbum(),
  onShiftGear: shiftGear,
  onToggleCam: toggleCam,
  onSignal: setSignal,
  onLights: () => { state.lightsOn = !state.lightsOn; hud.showToast(state.lightsOn ? '💡 Farlar AÇIK' : '💡 Farlar KAPALI', 1.4); },
  onEngine: toggleEngine,
  onHorn: () => sound.horn(),
  onRadio: toggleRadio,
  onBelt: toggleBelt
});

// === 6. KLAVYE & FARE GİRİŞLERİ ===
window.addEventListener('keydown', e => {
  state.keys[e.code] = 1;
  if (state.st === 'quiz' && e.key >= '1' && e.key <= '4') answerQuiz(Number(e.key) - 1);
  if (e.code === 'Space') {
    e.preventDefault();
    if (state.st === 'play' && !state.riding && !state.flying) jump();
    else if (state.st === 'info') resumeGame();
    else if (state.st === 'end') restartGame();
  }
  if (e.code === 'KeyF' && !e.repeat) mountRide();
  if (e.code === 'KeyK') toggleBelt();
  if (e.code === 'KeyQ') setSignal(-1);
  if (e.code === 'KeyE') setSignal(1);
  if (e.code === 'KeyL' && state.riding) {
    state.lightsOn = !state.lightsOn;
    hud.showToast(state.lightsOn ? '💡 Farlar AÇIK' : '💡 Farlar KAPALI', 1.4);
  }
  if (e.code === 'KeyH' && state.riding) sound.horn();
  if (e.code === 'KeyB') hud.toggleAlbum();
  if (e.code === 'KeyC') toggleCam();
  if (e.code === 'KeyG') toggleEngine();
  if (e.code === 'KeyR') toggleRadio();
  if (e.code === 'KeyM') {
    if (state.riding && !state.autoTrans) shiftGear();
    else hud.toggleBigMap();
  }
  if (e.code === 'Escape' && state.activeTut) tut.finish(true);
});
window.addEventListener('keyup', e => { state.keys[e.code] = 0; });

renderer.domElement.addEventListener('pointermove', e => {
  if (renderer.xr.isPresenting || state.st !== 'play') return;
  if (e.buttons & 1) {
    state.yaw -= e.movementX * 0.004;
    state.pitch = Math.max(-0.9, Math.min(0.9, state.pitch - e.movementY * 0.004));
  }
});

// === 7. MENÜ & HUD BUTON BAĞLANTILARI ===
document.querySelectorAll('[data-d]').forEach(b => {
  b.onclick = () => {
    const mode = Number(b.dataset.d);
    document.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('s', x === b));
    state.lightsOn = mode === 2;
    atmosphere.applyAtmosphere(mode);
  };
});
document.querySelectorAll('[data-traf]').forEach(b => {
  b.onclick = () => {
    state.trafficDensity = Number(b.dataset.traf);
    document.querySelectorAll('[data-traf]').forEach(x => x.classList.toggle('s', x === b));
    trafficSys.applyTrafficDensity();
  };
});
document.getElementById('btn-menu-gfx')?.addEventListener('click', () => gfx.applyGraphics((state.GFX + 1) % 3));
document.getElementById('btn-hud-gfx')?.addEventListener('click', () => {
  gfx.applyGraphics((state.GFX + 1) % 3);
  hud.showToast(`⚙️ Grafik: ${GFX_NAMES[state.GFX]}`, 1.8);
});
document.getElementById('btn-menu-sh')?.addEventListener('click', e => {
  state.SH = 1 - state.SH;
  e.target.textContent = `Gölgeler: ${state.SH ? 'Açık' : 'Kapalı'}`;
  e.target.classList.toggle('s', !!state.SH);
  gfx.applyGraphics(state.GFX);
});
document.getElementById('btn-menu-trans')?.addEventListener('click', e => {
  state.autoTrans = !state.autoTrans;
  e.target.textContent = `⚙️ Vites: ${state.autoTrans ? 'Otomatik' : 'Manuel'}`;
  e.target.classList.toggle('s', state.autoTrans);
});
document.getElementById('btn-menu-cycle')?.addEventListener('click', e => {
  state.dayCycle = !state.dayCycle;
  e.target.textContent = `☀️ Gün Döngüsü: ${state.dayCycle ? 'Açık' : 'Kapalı'}`;
  e.target.classList.toggle('s', state.dayCycle);
});
document.getElementById('btn-menu-tut')?.addEventListener('click', e => {
  state.tutEnabled = !state.tutEnabled;
  e.target.textContent = `🎬 Öğretici: ${state.tutEnabled ? 'Açık' : 'Kapalı'}`;
  e.target.classList.toggle('s', state.tutEnabled);
});
document.getElementById('btn-hud-tut')?.addEventListener('click', e => {
  state.tutEnabled = !state.tutEnabled;
  e.target.classList.toggle('on', state.tutEnabled);
  e.target.textContent = state.tutEnabled ? '🎬 Öğretici' : '🎬 Kapalı';
  if (!state.tutEnabled && state.activeTut) tut.finish(true);
});
document.getElementById('btn-menu-demo')?.addEventListener('click', e => {
  state.demoMode = !state.demoMode;
  e.target.textContent = state.demoMode ? '🧪 Jüri Demo (Serbest)' : '🎓 Senaryo Modu';
  e.target.classList.toggle('s', state.demoMode);
});
document.getElementById('btn-hud-snd')?.addEventListener('click', e => {
  state.muted = !state.muted;
  e.target.textContent = state.muted ? '🔇 Sessiz' : '🔊 Ses';
});
document.getElementById('btn-hud-time')?.addEventListener('click', () => {
  const next = (state.D + 1) % 3;
  state.lightsOn = next === 2;
  atmosphere.applyAtmosphere(next);
  hud.showToast(`🕒 Ortam: ${['Gündüz', 'Gün Batımı', 'Gece + Yağmur'][next]}`, 2.0);
});
document.getElementById('btn-hud-menu')?.addEventListener('click', returnToMenu);
document.getElementById('btn-play-pc')?.addEventListener('click', () => { state.MOB = false; startPlay(); });
document.getElementById('btn-play-mob')?.addEventListener('click', () => {
  state.MOB = true;
  state.SH = 0;
  gfx.applyGraphics(0);
  startPlay();
});
document.getElementById('btn-play-vr')?.addEventListener('click', () => {
  vr.enterVR(
    () => { state.SH = 0; state.camMode = 1; startPlay(); },
    msg => hud.showToast(`🥽 VR açılamadı: ${msg}`, 4.2, 'danger')
  );
});

const CTRL_HELP = {
  pc: '<b>W/A/S/D</b> Yürü/Sür · <b>G</b> Start/Stop · <b>Shift</b> Koş · <b>F</b> Bin/İn · <b>M</b> Vites/Harita · <b>K</b> Kemer · <b>Q/E</b> Sinyal · <b>L</b> Far · <b>H</b> Korna · <b>R</b> Radyo · <b>C</b> Kamera · <b>B</b> Albüm · <b>Boşluk</b> Zıpla/Fren',
  mob: '<b>Yürürken:</b> Sol Joystick, Zıpla, Koş, Bin, Harita · <b>Araçta:</b> Direksiyon, GAZ/FREN, Vites, Sinyal, Far, Korna, Radyo, Kemer ve Kamera!',
  vr: '<b>A</b> Start/Stop · <b>Tetik</b> Gaz/Fren · <b>Grip</b> Sinyal · <b>Y</b> Bin/İn · <b>X</b> Kemer · <b>B</b> Vites'
};
document.querySelectorAll('[data-ctab]').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('[data-ctab]').forEach(x => x.classList.toggle('on', x === b));
    const el = document.getElementById('ctrl-help-text');
    if (el) el.innerHTML = CTRL_HELP[b.dataset.ctab];
  };
});

// === 8. ANA OYUN DÖNGÜSÜ ===
atmosphere.applyAtmosphere(state.D);
gfx.applyGraphics(state.GFX);

let lastTime = performance.now();
let shTick = 0;
let dashTick = 0;
let mapTick = 0;
let hudTick = 0;
let lastShadowX = 99999;
let lastShadowZ = 99999;
const dv = new THREE.Vector3();

renderer.setAnimationLoop(now => {
  try {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  state.rawDt = rawDt;

  const targetTS = state.activeTut ? 0.08 : 1.0;
  state.timeScale += (targetTS - state.timeScale) * Math.min(1, rawDt * 8);
  const dt = rawDt * state.timeScale;
  state.gt += dt;

  // Menü Showroom Modu (Dünya gizlenir -> sadece ~30 draw call, sabit 60 FPS!)
  const isMenu = state.st === 'menu';
  worldGroup.visible = !isMenu;
  if (isMenu) {
    showroom.update(rawDt);
    atmosphere.update(rawDt, 0, 0, true);
    gfx.render();
    return;
  }

  // Giriş okuma
  const gasIn = (state.keys.KeyW || state.keys.ArrowUp ? 1 : 0) || state.mobGas || Math.max(0, -state.jy);
  const brkIn = (state.keys.KeyS || state.keys.ArrowDown ? 1 : 0) || state.mobBrk || Math.max(0, state.jy);
  const steerIn =
    ((state.keys.KeyA || state.keys.ArrowLeft ? 1 : 0) + state.mobSteerL) -
    ((state.keys.KeyD || state.keys.ArrowRight ? 1 : 0) + state.mobSteerR) -
    (Math.abs(state.jx) > 0.15 ? state.jx : 0);

  let focusX = rig.position.x;
  let focusY = rig.position.y;
  let focusZ = rig.position.z;
  let heading = state.yaw;

  // === DRAMATİK KAZA ANİMASYONU (Araç Çarpması + Eve Dönüş) ===
  if (state.st === 'crash') {
    crashAnim(rawDt);
    gfx.render();
    return;
  }

  // === UÇUŞ & KURTARMA ===
  if (state.flying || state.planeCrashed) {
    const finished = flight.update(dt, gasIn, brkIn, steerIn, !!state.keys.Space, rig, camera, renderer.xr.isPresenting);
    focusX = airplane.position.x;
    focusY = airplane.position.y;
    focusZ = airplane.position.z;
    heading = state.planeYaw;
    if (finished) {
      state.msg = '🎉 MUHTEŞEM FİNAL! Tüm şehirleri, trafik kurallarını ve Okyanus kurtarma operasyonunu başarıyla tamamladın!';
      state.st = 'end';
      hud.renderQuizOverlay();
    }
  }
  // === ARAÇ SÜRÜŞÜ ===
  else if (state.riding && state.st === 'play') {
    const obj = state.riding.obj;
    const phys = vehiclePhysics.stepCar(
      dt,
      obj,
      gasIn,
      brkIn,
      THREE.MathUtils.clamp(steerIn, -1, 1),
      !!state.keys.Space,
      col,
      impactV => {
        obj.userData.carHp = Math.max(10, (obj.userData.carHp || 100) - impactV * 2.1);
        sound.beep(110, 0.25, 'sawtooth', 0.16);
        hud.flashScreen('rgba(239,68,68,0.4)', 180);
      },
      () => sound.tireScreech()
    );
    sound.updateEngine(state.engineOn, Math.abs(obj.userData.speed), obj.userData.spec, gasIn > 0);
    sound.updateRadio(dt);

    focusX = obj.position.x;
    focusY = obj.position.y;
    focusZ = obj.position.z;
    heading = obj.rotation.y;

    // Kamera (0: Dış Takip, 1: Detaylı Kokpit + Canlı Aynalar)
    if (!renderer.xr.isPresenting) {
      if (state.camMode === 1) {
        const yC = obj.userData.camCockpitY || 1.24;
        const zC = obj.userData.camCockpitZ || 0.08;
        const sideX = obj.userData.type === 'moto' || obj.userData.type === 'ebike' ? 0 : 0.40;
        const worldEye = new THREE.Vector3(sideX, yC, zC).applyMatrix4(obj.matrixWorld);
        rig.position.copy(worldEye);
        rig.rotation.set(0, obj.rotation.y + Math.PI, 0);
        camera.position.set(0, 0, 0);
        camera.rotation.set(state.pitch * 0.45, 0, 0);
      } else {
        const dist = obj.userData.type === 'truck' ? 11.2 : 6.8;
        const camH = obj.userData.type === 'truck' ? 4.2 : 2.55;
        const targetCamX = obj.position.x - Math.sin(obj.rotation.y) * dist;
        const targetCamZ = obj.position.z - Math.cos(obj.rotation.y) * dist;
        rig.position.lerp(new THREE.Vector3(targetCamX, camH, targetCamZ), Math.min(1, rawDt * 8));
        rig.rotation.set(0, 0, 0);
        camera.position.set(0, 0, 0);
        camera.lookAt(obj.position.x, obj.position.y + 1.15, obj.position.z);
      }
    }

    // Trafik Kuralları & Radar & Sanayi / Akaryakıt İstasyonu
    const lim = getSpeedLimit(focusX, focusZ);
    const inCenter = Math.abs(focusX) < 250 && Math.abs(focusZ) < 250;
    if (inCenter) {
      const ap = roadsSys.phaseAxis(state.gt);
      const ay = roadsSys.phaseYellow(state.gt);
      const carAx = Math.abs(Math.cos(obj.rotation.y)) > Math.abs(Math.sin(obj.rotation.y)) ? 0 : 1;
      const isGreen = ap === carAx;
      const isYellow = ay === carAx;
      state.lastStatusTxt = `Lim:${lim} · ${isGreen ? '🟢 YEŞİL' : isYellow ? '🟡 SARI' : '🔴 KIRMIZI'}`;

      if (!isGreen && !isYellow && Math.abs(obj.userData.speed) > 2.2 && state.gt > state.redCD && onRoad(focusX, focusZ)) {
        for (const rx of RL) for (const rz of RL) {
          if (Math.abs(focusX - rx) < 3.2 && Math.abs(focusZ - rz) < 3.2) {
            state.redCD = state.gt + 6;
            state.score = Math.max(0, state.score - 50);
            hud.flashScreen('rgba(239,68,68,0.55)', 260);
            sound.beep(220, 0.28, 'sawtooth', 0.14);
            hud.showToast('🚨 KIRMIZI IŞIK İHLALİ! (-50)', 3.5, 'danger');
            if (!state.tutDone.has('red_light') && state.tutEnabled) tut.start('red_light');
            break;
          }
        }
      }
    } else {
      state.lastStatusTxt = phys.paved ? (lim === 110 ? '🛣️ OTOBAN (110)' : '🏙️ ŞEHİR (50)') : '🌿 TOPRAK';
    }

    // Hız radarı flaş kontrolü
    if (state.gt > state.radarCD && state.lastKmh > lim + 8) {
      for (const rg of RADAR_GATES) {
        if (Math.hypot(focusX - rg.x, focusZ - rg.z) < 12 && state.lastKmh > rg.limit + 8) {
          state.radarCD = state.gt + 10;
          state.score = Math.max(0, state.score - 75);
          hud.flashRadar();
          sound.beep(880, 0.12, 'square', 0.14);
          hud.showToast(`📸 RADAR! ${state.lastKmh} km/s (Limit ${rg.limit}) (-75)`, 4.0, 'danger');
          break;
        }
      }
    }

    // Sanayi tamiri & Akaryakıt/EV şarj dolumu
    if (Math.hypot(focusX - PL['SANAYİ'][0], focusZ - PL['SANAYİ'][1]) < 20 && (obj.userData.carHp < 98)) {
      obj.userData.carHp = 100;
      hud.showToast('🔧 SANAYİ: Aracın tamamen tamir edildi (%100)!', 3.2, 'good');
      sound.good();
    }
    if (Math.hypot(focusX - (-13.5), focusZ - (-44.75)) < 16 && (obj.userData.fuel ?? 100) < 95) {
      obj.userData.fuel = 100;
      hud.showToast(obj.userData.spec?.ev ? '⚡ EV ŞARJ TAMAMLANDI (%100)!' : '⛽ DEPO DOLDURULDU (%100)!', 3.2, 'good');
      sound.good();
    }
    if (isDesert(focusX, focusZ) && state.lightsOn && !state.desertLightAwarded) {
      state.desertLightAwarded = true;
      state.score += 50;
      hud.showToast('💡 Taşyüz çölünde farlarını açarak görünür oldun! (+50)', 3.2, 'good');
    }
    if (isDesert(focusX, focusZ) && !state.lightsOn && state.gt > state.offCD) {
      state.offCD = state.gt + 12;
      hud.showToast('🏜️ Çöl kum fırtınası! Görüş düşük, [L] ile farını aç!', 4.0);
    }
    // Off-road, Okul/Hastane (30) ve Hız Sınırı (50) uyarıları
    if (!phys.paved && Math.abs(obj.userData.speed) > 2.5 && state.gt > state.offCD) {
      state.offCD = state.gt + 6;
      hud.showToast('🌿 Yoldan çıktın! Asfalt yolda gitmelisin (Max 25).', 3.0);
    }
    const dOkul = Math.hypot(focusX - PL['OKUL'][0], focusZ - PL['OKUL'][1]);
    const dHast = Math.hypot(focusX - PL['HASTANE'][0], focusZ - PL['HASTANE'][1]);
    if ((dOkul < 24 || dHast < 24) && state.gt > state.zoneCD) {
      state.zoneCD = state.gt + 14;
      hud.showToast(`⚠️ ${dOkul < 24 ? 'Okul' : 'Hastane'} Bölgesi! Hızını 30 km/s altında tut!`, 3.5);
    }
    if (lim === 50 && state.lastKmh > 58) {
      state.overSpdT += dt;
      if (state.overSpdT > 2.5 && state.gt > state.speedCD) {
        state.overSpdT = 0;
        state.speedCD = state.gt + 10;
        state.score = Math.max(0, state.score - 20);
        state.errs['Hız Sınırı'] = (state.errs['Hız Sınırı'] || 0) + 1;
        hud.showToast('⚠️ Şehir içi hız sınırı 50 km/s! (-20)', 3.8, 'danger');
      }
    } else {
      state.overSpdT = 0;
    }
    // Araç kullanırken öğrenilmemiş levha sorusu
    if (state.gt > state.sgT && state.st === 'play' && Math.abs(focusX) < 250 && Math.abs(focusZ) < 250) {
      for (const sg of roadsSys.SGN) {
        if (!sg.l && sg.c < state.gt && !state.learnedSigns.has(sg.t) && Math.hypot(focusX - sg.x, focusZ - sg.z) < 6.0) {
          sg.c = state.gt + 180;
          state.sgT = state.gt + 22;
          obj.userData.speed = 0;
          askQuiz('sg', sg);
          break;
        }
      }
    }

    if (state.camMode === 1 && (dashTick += rawDt) > 0.12) {
      dashTick = 0;
      updateDashScreen(state.lastKmh, state.gear, obj.userData.spec, state.beltOn, state.lightsOn, state.blinkDir, state.gt, state.lastRpm);
    }
  }
  // === YAYA YÜRÜYÜŞÜ ===
  else if (state.st === 'play') {
    sound.updateEngine(false, 0, null, false);
    if (!renderer.xr.isPresenting) {
      if (state.keys.ArrowLeft) state.yaw += 1.9 * dt;
      if (state.keys.ArrowRight) state.yaw -= 1.9 * dt;
      rig.rotation.set(0, state.yaw, 0);
      camera.rotation.set(state.pitch, 0, 0);
    }
    const moveF = gasIn - brkIn;
    const moveR = (state.keys.KeyD ? 1 : 0) - (state.keys.KeyA ? 1 : 0) + (Math.abs(state.jx) > 0.15 ? state.jx : 0);
    const sprint = !!state.keys.ShiftLeft || !!state.keys.ShiftRight;
    if (moveF !== 0 || moveR !== 0) {
      camera.getWorldDirection(dv);
      dv.y = 0; dv.normalize();
      const sp = (sprint ? 8.2 : 4.5) * dt;
      const nx = rig.position.x + (dv.x * moveF - dv.z * moveR) * sp;
      const nz = rig.position.z + (dv.z * moveF + dv.x * moveR) * sp;
      if (!col.hit(nx, rig.position.z, 0.3)) rig.position.x = nx;
      if (!col.hit(rig.position.x, nz, 0.3)) rig.position.z = nz;
      camera.position.y = 1.58 + (state.py > 0 ? 0 : Math.sin(state.gt * (sprint ? 14 : 9.5)) * (sprint ? 0.045 : 0.025));
    }
    // Zıplama & Üst geçit yüksekliği
    if (state.py > 0 || state.vy > 0) {
      state.vy -= 14 * dt;
      state.py += state.vy * dt;
      if (state.py <= 0) { state.py = 0; state.vy = 0; }
    }
    const hh = overpassHeight(rig.position.x, rig.position.z);
    rig.position.y = state.py + hh;
    if (hh > 3.8 && !state.brd) {
      state.brd = 1; state.score += 50; sound.good();
      hud.showToast('⭐ Harika! Yaya üst geçidini kullandın! (+50)', 3.5, 'good');
    }

    // Yaya geçidi, yolun ortası (jw), trafik ışığı (tl), levha (sg) ve rastgele kaldırım sorusu (sw)
    if (Math.abs(rig.position.x) < 245 && Math.abs(rig.position.z) < 245) {
      const rd = onRoad(rig.position.x, rig.position.z);
      if (!rd && hh < 1) lastSW.copy(rig.position);

      let onCW = false;
      for (const w of roadsSys.CW) {
        const dx = Math.abs(rig.position.x - w.x);
        const dz = Math.abs(rig.position.z - w.z);
        if (w.a ? (dx < 3.0 && dz < 6.5) : (dz < 3.0 && dx < 6.5)) {
          onCW = true;
          if (w.u < state.gt && state.gt > state.cd) {
            state.cwCount++;
            if (state.cwCount % 3 === 0) askQuiz('cw', w);
            else { w.u = state.gt + 16; state.cd = state.gt + 2.0; hud.showToast('🟢 Yaya geçidi açık! Güvenle geç.', 2.2, 'good'); }
          }
          break;
        }
      }
      if (state.st === 'play' && rd && hh < 1 && !onCW && state.gt > state.cd) {
        askQuiz('jw');
      } else if (state.st === 'play' && !rd && hh < 1 && state.gt > state.cd) {
        if (state.gt > state.sgT) {
          for (const sg of roadsSys.SGN) {
            if (sg.c < state.gt && Math.hypot(rig.position.x - sg.x, rig.position.z - sg.z) < 4.0) {
              sg.c = state.gt + 180;
              state.sgT = state.gt + 18;
              askQuiz(sg.l ? 'tl' : 'sg', sg);
              break;
            }
          }
        }
        if (state.st === 'play' && (state.evT -= dt) <= 0) {
          state.evT = 90 + Math.random() * 60;
          askQuiz('sw');
        }
      }
    }
    focusX = rig.position.x; focusY = rig.position.y; focusZ = rig.position.z; heading = state.yaw;
  }

  // Görev hedefi kontrolü
  if (state.st === 'play' && !state.flying) {
    const m = state.MQ[state.mi];
    const step = m && m.s[state.si];
    if (step && PL[step[0]]) {
      const dist = Math.hypot(focusX - PL[step[0]][0], focusZ - PL[step[0]][1]);
      if (dist < (state.riding ? 16 : 6.5)) advanceMission();
    }
  }

  // Kapı animasyonu (orijinal dışa doğru açılış!)
  if (state.doorAnim > 0 && state.doorTarget?.userData?.doorPivot) {
    state.doorAnim = Math.max(0, state.doorAnim - rawDt * 1.6);
    state.doorTarget.userData.doorPivot.rotation.y = -Math.sin(state.doorAnim * Math.PI) * 1.05;
  }

  // Alt sistem güncellemeleri
  roadsSys.updateLights(state.gt);
  roadsSys.updateCrosswalks(state.gt);
  trafficSys.update(
    dt, focusX, focusZ,
    () => crash('Yayaya çarptın! Yaya geçidinde yavaşlayıp durmalısın.', 'Yaya çarpması'),
    (_c, mode) => {
      if (mode === 'drive' && state.riding) {
        damageCar(state.riding.obj, 28);
        hud.flashScreen('rgba(255,68,0,0.65)', 300);
        sound.beep(130, 0.3, 'square', 0.22);
        hud.showToast('💥 BAŞKA ARACA ÇARPTIN! (-1 Can)', 3.8, 'danger');
        crash('Trafikteki başka araca çarptın!', 'Araç Çarpışması');
      } else {
        crash('Trafikteki araç çarptı! Yola yaya geçidinden çıkmalısın.', 'Araç çarpması');
      }
    },
    () => { state.score += 50; sound.good(); hud.showToast('🚑 112 Ambulansa yol verdin! (+50)', 3.2, 'good'); },
    () => { state.score += 25; sound.good(); hud.showToast('🚶 Yayaya yol verdin! (+25)', 2.6, 'good'); }
  );
  eventsSys.update(dt, focusX, focusY, focusZ, () => {
    state.score += 100;
    sound.good();
    hud.showToast('🚒 112 İtfaiye Arduino yangınını söndürdü! (+100)', 4.2, 'good');
  });
  vehiclePhysics.updateParticles(dt);
  ocean.update(dt);
  atmosphere.update(dt, focusX, focusZ, false);

  if (renderer.shadowMap.enabled) {
    const moved = Math.abs(focusX - lastShadowX) + Math.abs(focusZ - lastShadowZ) > 2.0;
    if (moved && ++shTick >= (state.GFX === 2 ? 4 : 6)) {
      shTick = 0;
      lastShadowX = focusX;
      lastShadowZ = focusZ;
      renderer.shadowMap.needsUpdate = true;
    }
  }

  // Canlı dikiz/yan aynalar (Dengeli AAA & Ultra kokpit modunda)
  if (state.riding) mirrors.update(state.riding.obj);

  // HUD & Harita (10 Hz throttle -> DOM kasılması sıfır!)
  if ((hudTick += rawDt) > 0.10) {
    hudTick = 0;
    hud.updateHUD(focusX, focusZ);
    mobile.updateUI();
  }
  if ((mapTick += rawDt) > 0.22) {
    mapTick = 0;
    hud.drawMaps(focusX, focusZ, (state.riding || state.flying) ? heading + Math.PI : heading);
  }

  // Şehir keşfi bildirimi
  CITIES.forEach(c => {
    if (!state.visitedCities.has(c.name) && Math.hypot(focusX - c.x, focusZ - c.z) < c.r) {
      state.visitedCities.add(c.name);
      state.score += 100;
      hud.showToast(`🗺️ Yeni Şehir Keşfedildi: ${c.name}! (+100)`, 3.5, 'good');
    }
  });

  // Otomatik FPS koruması
  if (state.st === 'play' && !renderer.xr.isPresenting && !state.MOB && rawDt > 0) {
    state.fpsFrames++;
    state.fpsAcc += rawDt;
    if (state.fpsAcc >= 1.5) {
      const fps = state.fpsFrames / state.fpsAcc;
      state.fpsFrames = 0; state.fpsAcc = 0;
      if (fps < 28 && state.GFX > 0 && ++state.lowFpsHits >= 2) {
        state.lowFpsHits = 0;
        gfx.applyGraphics(state.GFX - 1);
      }
    }
  }

  gfx.render();
  } catch (err) {
    if (!window.__loopErr) {
      window.__loopErr = String(err?.stack || err);
      console.error('ANIMATION LOOP ERROR:', err);
    }
  }
});
