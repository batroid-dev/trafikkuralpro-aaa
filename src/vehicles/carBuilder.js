import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VEH_SPECS, getBrandLogoTex } from './specs.js';
import { state } from '../core/state.js';

// Ortak canlı kokpit ekranları
export const dashCanvas = document.createElement('canvas');
dashCanvas.width = 512; dashCanvas.height = 192;
const dashCtx = dashCanvas.getContext('2d');
export const dashTex = new THREE.CanvasTexture(dashCanvas);
dashTex.colorSpace = THREE.SRGBColorSpace;
dashTex.anisotropy = 4;

export const radioCanvas = document.createElement('canvas');
radioCanvas.width = 512; radioCanvas.height = 256;
const radioCtx = radioCanvas.getContext('2d');
export const radioTex = new THREE.CanvasTexture(radioCanvas);
radioTex.colorSpace = THREE.SRGBColorSpace;
radioTex.anisotropy = 4;

export function updateDashScreen(kmh, gear, spec, beltOn, lightsOn, blinkDir, gt, rpmPct = 0) {
  const g = dashCtx;
  const w = 512, h = 192;
  g.fillStyle = '#060b14';
  g.fillRect(0, 0, w, h);
  const blOn = blinkDir !== 0 && Math.sin(gt * 10) > 0;
  const isAnalog = spec?.dash === 'analog';

  if (isAnalog) {
    g.strokeStyle = 'rgba(251,191,36,0.45)';
    g.lineWidth = 4;
    g.strokeRect(4, 4, w - 8, h - 8);
    const drawDial = (cx, cy, r, pct, lbl, valTxt) => {
      g.beginPath(); g.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
      g.strokeStyle = '#334155'; g.lineWidth = 10; g.stroke();
      g.beginPath(); g.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * Math.min(1, pct));
      g.strokeStyle = pct > 0.85 ? '#ef4444' : '#fbbf24'; g.lineWidth = 10; g.stroke();
      const ang = Math.PI * 0.75 + Math.PI * 1.5 * Math.min(1, pct);
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * (r - 12), cy + Math.sin(ang) * (r - 12));
      g.strokeStyle = '#ff3b30'; g.lineWidth = 5; g.stroke();
      g.fillStyle = '#fff'; g.font = '900 28px JetBrains Mono, monospace'; g.textAlign = 'center'; g.fillText(String(valTxt), cx, cy + 28);
      g.fillStyle = '#94a3b8'; g.font = '800 16px Inter, sans-serif'; g.fillText(lbl, cx, cy + 50);
    };
    drawDial(128, 104, 66, Math.min(1, kmh / 140), 'KM/S', kmh);
    drawDial(384, 104, 66, rpmPct, 'DEVİR', `V${gear}`);
    g.fillStyle = '#fbbf24'; g.font = '900 18px Inter, sans-serif'; g.textAlign = 'center'; g.fillText(spec.brand, 256, 36);
  } else {
    g.strokeStyle = 'rgba(56,189,248,0.55)';
    g.lineWidth = 5;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = 'rgba(56,189,248,0.14)';
    g.fillRect(36, 18, w - 72, 14);
    g.fillStyle = rpmPct > 0.86 ? '#ef4444' : '#10b981';
    g.fillRect(36, 18, (w - 72) * Math.min(1, rpmPct), 14);
    g.fillStyle = '#f8fafc';
    g.font = '900 72px JetBrains Mono, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(kmh), 256, 86);
    g.fillStyle = '#38bdf8';
    g.font = '800 22px Inter, sans-serif';
    g.fillText(`${spec?.brand || ''} · V${gear}`, 256, 134);
  }

  g.font = '900 20px Inter, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = beltOn ? '#10b981' : '#ef4444';
  g.fillText(beltOn ? 'KEMER OK' : 'KEMER !', 150, 168);
  g.fillStyle = lightsOn ? '#fde047' : '#475569';
  g.fillText(lightsOn ? 'FAR AÇIK' : 'FAR', 362, 168);

  g.font = '900 44px Inter, sans-serif';
  g.fillStyle = (blinkDir < 0 && blOn) ? '#22c55e' : '#1e293b';
  g.fillText('◀', 36, 48);
  g.fillStyle = (blinkDir > 0 && blOn) ? '#22c55e' : '#1e293b';
  g.fillText('▶', 476, 48);

  dashTex.needsUpdate = true;
}

export function updateRadioScreen(stationName, carHp = 100, fuel = 100, isEv = false) {
  const g = radioCtx;
  g.fillStyle = '#070f1d';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 6;
  g.strokeRect(6, 6, 500, 244);
  g.fillStyle = '#38bdf8';
  g.font = '800 28px Inter, sans-serif';
  g.textAlign = 'center';
  g.fillText('MULTİMEDYA & NAV', 256, 52);
  g.fillStyle = '#00f5d4';
  g.font = '900 34px Inter, sans-serif';
  g.fillText(stationName, 256, 120);
  g.fillStyle = carHp < 45 ? '#ef4444' : '#a7f3d0';
  g.font = '700 26px Inter, sans-serif';
  g.fillText(`Sağlık: %${Math.round(carHp)} · ${isEv ? 'Şarj' : 'Yakıt'}: %${Math.round(fuel)}`, 256, 188);
  radioTex.needsUpdate = true;
}

let _wheelShared = null;
function getWheelShared(textures) {
  if (_wheelShared) return _wheelShared;
  _wheelShared = {
    tireMat: new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.86,
      metalness: 0.04,
      normalMap: textures.tireNorm,
      normalScale: new THREE.Vector2(1.2, 1.2)
    }),
    alloyMat: new THREE.MeshStandardMaterial({
      color: 0xe8eef5,
      roughness: 0.16,
      metalness: 0.94,
      envMapIntensity: 2.0
    }),
    darkAlloy: new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.36, metalness: 0.8 }),
    discMat: new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.26, metalness: 0.92 }),
    caliperCache: new Map()
  };
  return _wheelShared;
}

const _wheelGeoCache = new Map();

function normalizeForMerge(g, keepUV = true) {
  const out = g.index ? g.toNonIndexed() : g.clone();
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  if (!keepUV && out.getAttribute('uv')) out.deleteAttribute('uv');
  if (keepUV && !out.getAttribute('uv')) {
    const n = out.getAttribute('position').count;
    out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  return out;
}

function getMergedWheelGeos(radius, width, spokes) {
  const key = `${radius.toFixed(3)}_${width.toFixed(3)}_${spokes}`;
  if (_wheelGeoCache.has(key)) return _wheelGeoCache.get(key);

  const rimR = radius * 0.68;

  // 1. Lastik + omuzlar (1 mesh, UV korunur!)
  const tireParts = [];
  const tBase = new THREE.CylinderGeometry(radius, radius, width * 0.94, 18, 1);
  tBase.rotateZ(Math.PI / 2);
  tireParts.push(normalizeForMerge(tBase, true));
  tBase.dispose();
  [-width * 0.36, width * 0.36].forEach(ox => {
    const sh = new THREE.TorusGeometry(radius * 0.87, radius * 0.125, 6, 18);
    sh.rotateY(Math.PI / 2);
    sh.translate(ox, 0, 0);
    tireParts.push(normalizeForMerge(sh, true));
    sh.dispose();
  });
  const tireGeo = mergeGeometries(tireParts, false);
  tireParts.forEach(p => p.dispose());

  // 2. Koyu iç kasnak + arka diskler
  const darkParts = [];
  const brl = new THREE.CylinderGeometry(rimR, rimR, width * 0.98, 18, 1, true);
  brl.rotateZ(Math.PI / 2);
  darkParts.push(normalizeForMerge(brl, false));
  brl.dispose();

  const discParts = [];
  const calParts = [];
  const alloyParts = [];

  for (const side of [-1, 1]) {
    const ry = side > 0 ? Math.PI / 2 : -Math.PI / 2;

    const back = new THREE.CircleGeometry(rimR * 0.96, 18);
    back.rotateY(ry); back.translate(side * (width * 0.482), 0, 0);
    darkParts.push(normalizeForMerge(back, false));
    back.dispose();

    const disc = new THREE.CircleGeometry(rimR * 0.72, 18);
    disc.rotateY(ry); disc.translate(side * (width * 0.492), 0, 0);
    discParts.push(normalizeForMerge(disc, false));
    disc.dispose();

    const cal = new THREE.BoxGeometry(0.035, rimR * 0.42, rimR * 0.24);
    cal.translate(side * (width * 0.498), rimR * 0.14, rimR * 0.46);
    calParts.push(normalizeForMerge(cal, false));
    cal.dispose();

    const lip = new THREE.TorusGeometry(rimR * 0.98, radius * 0.038, 6, 20);
    lip.rotateY(Math.PI / 2); lip.translate(side * (width * 0.506), 0, 0);
    alloyParts.push(normalizeForMerge(lip, false));
    lip.dispose();

    const hub = new THREE.CylinderGeometry(rimR * 0.25, rimR * 0.29, 0.04, 12);
    hub.rotateZ(Math.PI / 2); hub.translate(side * (width * 0.508), 0, 0);
    alloyParts.push(normalizeForMerge(hub, false));
    hub.dispose();

    for (let i = 0; i < spokes; i++) {
      const ang = (i * Math.PI * 2) / spokes;
      const sp = new THREE.BoxGeometry(width * 0.06, rimR * 0.94, radius * 0.088);
      sp.translate(side * (width * 0.506), rimR * 0.48, 0);
      sp.rotateX(ang);
      alloyParts.push(normalizeForMerge(sp, false));
      sp.dispose();

      const sp2 = new THREE.BoxGeometry(width * 0.05, rimR * 0.66, radius * 0.052);
      sp2.rotateX(-0.35);
      sp2.translate(side * (width * 0.506), rimR * 0.56, rimR * 0.16);
      sp2.rotateX(ang);
      alloyParts.push(normalizeForMerge(sp2, false));
      sp2.dispose();
    }
  }

  const res = {
    tireGeo,
    darkGeo: mergeGeometries(darkParts, false),
    discGeo: mergeGeometries(discParts, false),
    calGeo: mergeGeometries(calParts, false),
    alloyGeo: mergeGeometries(alloyParts, false)
  };
  darkParts.forEach(p => p.dispose());
  discParts.forEach(p => p.dispose());
  calParts.forEach(p => p.dispose());
  alloyParts.forEach(p => p.dispose());
  _wheelGeoCache.set(key, res);
  return res;
}

// === YÜKSEK DETAYLI 3D ALAŞIM JANT + LASTİK + FREN DİSKİ + KALİPER (Sadece 5 draw call!) ===
export function createDetailedWheel(radius, width, textures, caliperCol = 0xef4444, spokes = 5) {
  const wheelGroup = new THREE.Group();
  const sh = getWheelShared(textures);
  const { tireMat, alloyMat, darkAlloy, discMat } = sh;
  let calMat = sh.caliperCache.get(caliperCol);
  if (!calMat) {
    calMat = new THREE.MeshStandardMaterial({ color: caliperCol, roughness: 0.24, metalness: 0.55 });
    sh.caliperCache.set(caliperCol, calMat);
  }
  const g = getMergedWheelGeos(radius, width, spokes);
  const tire = new THREE.Mesh(g.tireGeo, tireMat);
  tire.receiveShadow = true;
  wheelGroup.add(tire);
  wheelGroup.add(new THREE.Mesh(g.darkGeo, darkAlloy));
  wheelGroup.add(new THREE.Mesh(g.discGeo, discMat));
  wheelGroup.add(new THREE.Mesh(g.calGeo, calMat));
  wheelGroup.add(new THREE.Mesh(g.alloyGeo, alloyMat));
  return wheelGroup;
}

// === EĞRİSEL PROFİLLİ GÖVDE (ExtrudeGeometry + Bevel — ASLA düz kutu değil!) ===
function makeSculptedProfile(points, width, bevel = 0.09, bevelSegs = 4) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    if (p.length === 4) {
      shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    } else if (p.length === 6) {
      shape.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
    } else {
      shape.lineTo(p[0], p[1]);
    }
  }
  shape.closePath();

  const innerW = Math.max(0.2, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: Math.min(2, bevelSegs),
    curveSegments: 8
  });
  geo.translate(0, 0, -innerW / 2);
  geo.rotateY(-Math.PI / 2); // +shapeX -> +Z (ön), +shapeY -> +Y (yukarı), depth -> X (genişlik)
  geo.computeVertexNormals();
  return geo;
}

// Gövde tipi profilleri (Alt şasi + üst omuz/kaput/tavan eğrisi)
function getBodyShapes(type) {
  if (type === 'supercar') {
    return {
      lower: [
        [-2.18, 0.24], [2.15, 0.22], [2.30, 0.42], [2.05, 0.66],
        [1.15, 0.78], [-0.95, 0.84], [-2.05, 0.80], [-2.26, 0.48]
      ],
      cabin: [
        [-1.62, 0.76], [1.02, 0.74], [0.58, 1.12, 0.12, 1.24],
        [-0.45, 1.26, -1.12, 1.05, -1.62, 0.82]
      ],
      width: 1.98, wheelR: 0.36, wheelX: 0.94, wheelZ: 1.38, yOff: -0.06, roofY: 1.28, fZ: 2.30, rZ: -2.26, bodyLen: 4.56
    };
  }
  if (type === 'coupe') {
    return {
      lower: [
        [-2.20, 0.27], [2.18, 0.26], [2.32, 0.48], [2.10, 0.78],
        [1.08, 0.90], [-1.25, 0.94], [-2.18, 0.88], [-2.28, 0.50]
      ],
      cabin: [
        [-1.58, 0.86], [1.02, 0.84], [0.52, 1.30, 0.02, 1.38],
        [-0.58, 1.40, -1.18, 1.16, -1.58, 0.92]
      ],
      width: 1.92, wheelR: 0.37, wheelX: 0.92, wheelZ: 1.40, yOff: 0.0, roofY: 1.40, fZ: 2.32, rZ: -2.28, bodyLen: 4.60
    };
  }
  if (type === 'suv') {
    return {
      lower: [
        [-2.26, 0.38], [2.24, 0.36], [2.36, 0.62], [2.20, 1.02],
        [1.12, 1.10], [-1.45, 1.12], [-2.24, 1.06], [-2.34, 0.60]
      ],
      cabin: [
        [-2.08, 1.04], [1.14, 1.04], [0.76, 1.56, 0.48, 1.72],
        [-1.55, 1.72], [-1.96, 1.66, -2.14, 1.32, -2.08, 1.04]
      ],
      width: 1.98, wheelR: 0.42, wheelX: 0.95, wheelZ: 1.42, yOff: 0.18, roofY: 1.74, fZ: 2.36, rZ: -2.32, bodyLen: 4.68
    };
  }
  if (type === 'van') {
    return {
      lower: [
        [-2.42, 0.38], [2.40, 0.36], [2.52, 0.64], [2.42, 1.02],
        [1.56, 1.12], [-2.38, 1.12], [-2.48, 0.68]
      ],
      cabin: [
        [-2.38, 1.04], [1.56, 1.04], [1.22, 1.78, 0.88, 2.04],
        [-2.24, 2.04], [-2.40, 1.98, -2.42, 1.42, -2.38, 1.04]
      ],
      width: 2.06, wheelR: 0.40, wheelX: 0.98, wheelZ: 1.55, yOff: 0.24, roofY: 2.08, fZ: 2.52, rZ: -2.48, bodyLen: 5.0
    };
  }
  // sedan (default)
  return {
    lower: [
      [-2.22, 0.28], [2.20, 0.28], [2.32, 0.48], [2.14, 0.79],
      [1.08, 0.88], [-1.32, 0.90], [-2.18, 0.84], [-2.28, 0.50]
    ],
    cabin: [
      [-1.56, 0.84], [1.06, 0.84], [0.58, 1.32, 0.14, 1.44],
      [-0.78, 1.44], [-1.26, 1.36, -1.58, 1.04, -1.56, 0.84]
    ],
    width: 1.90, wheelR: 0.36, wheelX: 0.92, wheelZ: 1.38, yOff: 0.02, roofY: 1.46, fZ: 2.32, rZ: -2.28, bodyLen: 4.60
  };
}

export function buildSculptedVehicle(specKey, colorOverride, textures) {
  const spec = VEH_SPECS[specKey] || VEH_SPECS.togg;
  const g = new THREE.Group();
  g.rotation.order = 'YXZ';

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: colorOverride ?? spec.col,
    roughness: 0.16,
    metalness: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.65
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.48, metalness: 0.32 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.28, metalness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.96, envMapIntensity: 1.9 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.78, metalness: 0.12 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a1929,
    roughness: 0.04,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.78,
    envMapIntensity: 2.2
  });
  const drlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.8, toneMapped: false });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0x6b0b0b, emissive: 0x6b0b0b, emissiveIntensity: 0.45, roughness: 0.2, toneMapped: false });
  const blinkLMat = new THREE.MeshStandardMaterial({ color: 0x452000, emissive: 0x452000, emissiveIntensity: 0, toneMapped: false });
  const blinkRMat = new THREE.MeshStandardMaterial({ color: 0x452000, emissive: 0x452000, emissiveIntensity: 0, toneMapped: false });
  const logoTex = getBrandLogoTex(spec.logoKey);

  // === 1. MOTOSİKLET & E-BİSİKLET ===
  if (spec.type === 'moto' || spec.type === 'ebike') {
    const isBike = spec.type === 'ebike';
    const bodyTilt = new THREE.Group();
    g.add(bodyTilt);

    // Kavisli şasi & depo
    const frameProfile = isBike
      ? [[-0.62, 0.46], [0.58, 0.48], [0.68, 0.96], [0.46, 0.96], [0.22, 0.62], [-0.52, 0.62]]
      : [[-0.78, 0.56], [0.55, 0.54], [0.85, 0.88], [0.35, 1.12], [-0.15, 0.94], [-0.88, 1.02], [-0.96, 0.86]];
    const frameMesh = new THREE.Mesh(makeSculptedProfile(frameProfile, isBike ? 0.14 : 0.42, 0.04, 3), paintMat);
    frameMesh.castShadow = true;
    bodyTilt.add(frameMesh);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(isBike ? 0.22 : 0.34, 0.1, isBike ? 0.32 : 0.68), interiorMat);
    seat.position.set(0, isBike ? 0.98 : 0.88, -0.32);
    bodyTilt.add(seat);

    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.88, 12), chromeMat);
    fork.position.set(0, 0.78, 0.62);
    fork.rotation.x = 0.36;
    bodyTilt.add(fork);

    const steerGroup = new THREE.Group();
    steerGroup.position.set(0, 1.12, 0.48);
    steerGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 10).rotateZ(Math.PI / 2), trimMat));
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.09), new THREE.MeshBasicMaterial({ map: dashTex }));
    dash.position.set(0, 0.07, 0.02); dash.rotation.y = Math.PI; dash.rotation.x = 0.4;
    steerGroup.add(dash);
    bodyTilt.add(steerGroup);

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), drlMat);
    hl.position.set(0, 0.96, 0.92);
    bodyTilt.add(hl);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.06), brakeMat);
    tail.position.set(0, 0.9, -0.96);
    bodyTilt.add(tail);

    const spot = new THREE.SpotLight(0xfff5d6, 0, 62, Math.PI / 4, 0.5, 1.1);
    spot.position.set(0, 1.0, 0.95);
    spot.target.position.set(0, 0, 22);
    g.add(spot, spot.target);

    const wheels = [];
    const wr = isBike ? 0.34 : 0.36;
    [-0.78, 0.78].forEach(z => {
      const wg = createDetailedWheel(wr, isBike ? 0.08 : 0.17, textures, spec.caliperCol, 6);
      wg.position.set(0, wr, z);
      g.add(wg);
      wheels.push({ g: wg, front: z > 0 });
    });

    const cs = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.3), new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false }));
    cs.rotation.x = -Math.PI / 2; cs.position.y = 0.025; g.add(cs);

    g.userData = {
      type: spec.type, spec, bodyTilt, wheel: steerGroup, wheels, wipers: [],
      brM: brakeMat, blLM: blinkLMat, blRM: blinkRMat, spot,
      speed: 0, steer: 0, fuel: 100, carHp: 100,
      doorPivot: null, shifter: null, dmgSmoke: null, mirrorMeshes: null,
      wheelBase: 1.56, halfW: 0.45, halfL: 1.05
    };
    return g;
  }

  // === 2. MERCEDES ACTROS TIR (Sculpted Kabin + Aerodinamik Dorse) ===
  if (spec.type === 'truck') {
    const bodyTilt = new THREE.Group();
    g.add(bodyTilt);

    const cabProfile = [
      [0.65, 0.48], [2.75, 0.48], [2.88, 0.85], [2.78, 2.1], [2.42, 3.05],
      [1.82, 3.22], [0.78, 3.16], [0.65, 2.6]
    ];
    const cab = new THREE.Mesh(makeSculptedProfile(cabProfile, 2.38, 0.1, 4), paintMat);
    cab.castShadow = true; cab.receiveShadow = true;
    bodyTilt.add(cab);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.28, 6.2), trimMat);
    chassis.position.set(0, 0.62, -0.35);
    bodyTilt.add(chassis);

    // Kargo Dorse Kutusu (oluklu yan panelli + reflektör şeritli)
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.75, 4.1), new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.35, metalness: 0.25 }));
    cargo.position.set(0, 2.15, -1.55);
    cargo.castShadow = true;
    bodyTilt.add(cargo);
    const cargoStripe = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.26, 4.12), paintMat);
    cargoStripe.position.set(0, 1.38, -1.55);
    bodyTilt.add(cargoStripe);

    // Ön panjur & yıldız amblem
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.85, 0.08), trimMat);
    grille.position.set(0, 1.15, 2.86);
    bodyTilt.add(grille);
    for (let gy = 0.85; gy <= 1.45; gy += 0.2) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.04, 0.1), chromeMat);
      slat.position.set(0, gy, 2.87);
      bodyTilt.add(slat);
    }
    const badgeF = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), new THREE.MeshBasicMaterial({ map: logoTex }));
    badgeF.position.set(0, 1.28, 2.93);
    bodyTilt.add(badgeF);

    // Egzoz bacaları
    [-1.12, 1.12].forEach(ex => {
      const stk = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.3, 12), chromeMat);
      stk.position.set(ex, 2.05, 0.56);
      bodyTilt.add(stk);
    });

    // Ön cam & tavan işaret lambaları
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 0.85), glassMat);
    ws.position.set(0, 2.35, 2.74); ws.rotation.x = -0.18;
    bodyTilt.add(ws);
    [-0.75, -0.25, 0.25, 0.75].forEach(lx => {
      const mk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.07), new THREE.MeshStandardMaterial({ color: 0xff9500, emissive: 0xff9500, emissiveIntensity: 1.5 }));
      mk.position.set(lx, 3.24, 2.28);
      bodyTilt.add(mk);
    });

    // Farlar, stoplar, plaka
    [-0.82, 0.82].forEach(hx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.09), drlMat);
      hl.position.set(hx, 0.76, 2.88);
      bodyTilt.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.08), brakeMat);
      tl.position.set(hx, 0.82, -3.62);
      bodyTilt.add(tl);
    });
    const pTex = textures.makePlateTex(spec.plate);
    const plF = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.14), new THREE.MeshBasicMaterial({ map: pTex }));
    plF.position.set(0, 0.58, 2.91); bodyTilt.add(plF);

    // Kokpit içi
    const dashM = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 0.55), interiorMat);
    dashM.position.set(0, 1.75, 2.28); bodyTilt.add(dashM);
    const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.17), new THREE.MeshBasicMaterial({ map: dashTex }));
    cluster.position.set(0.45, 1.92, 2.02); cluster.rotation.y = Math.PI; cluster.rotation.x = 0.12; bodyTilt.add(cluster);
    const stGroup = new THREE.Group(); stGroup.position.set(0.45, 1.82, 1.72); stGroup.rotation.x = -0.35;
    stGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 12, 24), trimMat));
    const emb = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), new THREE.MeshBasicMaterial({ map: logoTex }));
    emb.position.set(0, 0, -0.02); emb.rotation.y = Math.PI; stGroup.add(emb);
    bodyTilt.add(stGroup);

    const spot = new THREE.SpotLight(0xfff5d6, 0, 75, Math.PI / 4, 0.45, 1.0);
    spot.position.set(0, 1.0, 2.9); spot.target.position.set(0, 0, 26); g.add(spot, spot.target);

    const wheels = [];
    [[-1.12, 1.95], [1.12, 1.95], [-1.12, -1.0], [1.12, -1.0], [-1.12, -2.35], [1.12, -2.35]].forEach(([wx, wz]) => {
      const wg = createDetailedWheel(0.48, 0.32, textures, spec.caliperCol, 8);
      wg.position.set(wx, 0.48, wz);
      g.add(wg);
      wheels.push({ g: wg, front: wz > 0 });
    });

    const cs = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.6), new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false }));
    cs.rotation.x = -Math.PI / 2; cs.position.set(0, 0.025, -0.4); g.add(cs);

    const dmgSmoke = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.95 }));
    dmgSmoke.position.set(0, 2.1, 2.1); dmgSmoke.visible = false; bodyTilt.add(dmgSmoke);

    g.userData = {
      type: 'truck', spec, bodyTilt, wheel: stGroup, wheels, wipers: [],
      brM: brakeMat, blLM: blinkLMat, blRM: blinkRMat, spot,
      speed: 0, steer: 0, fuel: 100, carHp: 100,
      doorPivot: null, shifter: null, dmgSmoke, mirrorMeshes: null,
      wheelBase: 3.3, halfW: 1.25, halfL: 3.4, camCockpitY: 2.38, camCockpitZ: 1.56
    };
    return g;
  }

  // === 3. BİNEK / COUPE / SUPERCAR / SUV / VAN ===
  const s = getBodyShapes(spec.type);
  const bodyTilt = new THREE.Group();
  g.add(bodyTilt);

  // Alt aerodinamik gövde (ExtrudeGeometry + Bevel)
  const lowerMesh = new THREE.Mesh(makeSculptedProfile(s.lower, s.width, 0.09, 4), paintMat);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  bodyTilt.add(lowerMesh);

  // Üst kabin / tavan / fastback kemeri (gerçek omuz çizgisi!)
  const upperCabinMat = specKey === 'tesla' ? glassMat : paintMat;
  const cabinOuter = new THREE.Mesh(makeSculptedProfile(s.cabin, s.width - 0.22, 0.07, 2), upperCabinMat);
  cabinOuter.castShadow = true;
  bodyTilt.add(cabinOuter);

  // Cam kuşağı (yan/ön/arka koyu yansımalı cam bandı — kabin kenarlarından 3cm dışarıda, tavan çizgisinin altında!)
  const glassBand = new THREE.Mesh(
    makeSculptedProfile(s.cabin.map(p => p.length === 2 ? [p[0] * 0.99, p[1]] : p), s.width - 0.06, 0.025, 2),
    glassMat
  );
  glassBand.scale.set(1, 0.78, 0.985);
  glassBand.position.y = 0.21 + s.yOff * 0.2;
  bodyTilt.add(glassBand);

  // Koyu alt şasi etekleri & difüzör
  const underbody = new THREE.Mesh(new THREE.BoxGeometry(s.width - 0.16, 0.12, s.bodyLen - 0.36), trimMat);
  underbody.position.set(0, s.wheelR - 0.06, 0);
  bodyTilt.add(underbody);

  // Çamurluk kemerleri (wheel arch flares)
  const archGeo = new THREE.TorusGeometry(s.wheelR + 0.065, 0.048, 8, 20, Math.PI);
  archGeo.rotateY(Math.PI / 2);
  [-s.wheelX - 0.04, s.wheelX + 0.04].forEach(ax => {
    [-s.wheelZ, s.wheelZ].forEach(az => {
      const arch = new THREE.Mesh(archGeo, trimMat);
      arch.position.set(ax, s.wheelR, az);
      bodyTilt.add(arch);
    });
  });

  // Açılır sürücü kapısı pivotu (sol taraf = +X)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(s.width * 0.5 - 0.03, 0.66 + s.yOff * 0.6, 0.85);
  const doorSkin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 1.18), paintMat);
  doorSkin.position.set(0, 0, -0.59);
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.16), chromeMat);
  doorHandle.position.set(0.035, 0.14, -0.94);
  doorPivot.add(doorSkin, doorHandle);
  bodyTilt.add(doorPivot);
  const handleR = doorHandle.clone();
  handleR.position.set(-s.width * 0.5 - 0.01, 0.80 + s.yOff * 0.6, -0.09);
  bodyTilt.add(handleR);

  // Ön Splitter & Arka Difüzör & Modele özel spoyler
  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(s.width - 0.06, 0.07, 0.32), carbonMat);
  frontLip.position.set(0, s.yOff + 0.28, s.fZ - 0.05);
  bodyTilt.add(frontLip);
  const rearDiff = new THREE.Mesh(new THREE.BoxGeometry(s.width - 0.1, 0.16, 0.24), carbonMat);
  rearDiff.position.set(0, s.yOff + 0.33, s.rZ + 0.08);
  bodyTilt.add(rearDiff);

  if (spec.type === 'supercar' || spec.type === 'coupe') {
    const wingY = spec.type === 'supercar' ? 1.05 : 1.12;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(s.width - 0.12, 0.045, 0.26), carbonMat);
    wing.position.set(0, wingY, s.rZ + 0.18);
    wing.castShadow = true;
    bodyTilt.add(wing);
    [-0.58, 0.58].forEach(wx => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.16), carbonMat);
      strut.position.set(wx, wingY - 0.12, s.rZ + 0.18);
      bodyTilt.add(strut);
    });
  }
  if (spec.type === 'suv') {
    [-0.68, 0.68].forEach(rx => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 2.2), chromeMat);
      rail.position.set(rx, s.roofY + 0.03, -0.45);
      bodyTilt.add(rail);
    });
  }

  // Marka imzalı ön panjur + mercekli LED farlar + arka stop + egzozlar
  const fZ = s.fZ;
  const rZ = s.rZ;
  const hlY = 0.62 + s.yOff;
  const tlY = 0.72 + s.yOff;

  [-0.64, 0.64].forEach(hx => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.12), trimMat);
    housing.position.set(hx, hlY, fZ - 0.03);
    bodyTilt.add(housing);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.06, 0.08), drlMat);
    lens.position.set(hx, hlY + 0.02, fZ + 0.01);
    bodyTilt.add(lens);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.11, 0.08), brakeMat);
    tl.position.set(hx, tlY, rZ - 0.01);
    bodyTilt.add(tl);
  });

  if (specKey === 'bmw') {
    [-0.21, 0.21].forEach(gx => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.30, 0.08), chromeMat);
      frame.position.set(gx, hlY - 0.08, fZ - 0.01); bodyTilt.add(frame);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.25, 0.1), trimMat);
      inner.position.set(gx, hlY - 0.08, fZ); bodyTilt.add(inner);
    });
    [-0.62, -0.48, 0.48, 0.62].forEach(ex => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.16, 14).rotateX(Math.PI / 2), chromeMat);
      p.position.set(ex, 0.30 + s.yOff, rZ - 0.04); bodyTilt.add(p);
    });
  } else if (specKey === 'audi') {
    const gr = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 0.08), trimMat);
    gr.position.set(0, hlY - 0.09, fZ); bodyTilt.add(gr);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.05, 0.09), brakeMat);
    bar.position.set(0, tlY, rZ - 0.02); bodyTilt.add(bar);
  } else if (specKey === 'togg') {
    const gr = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.28, 0.08), trimMat);
    gr.position.set(0, hlY - 0.04, fZ); bodyTilt.add(gr);
    [-0.36, -0.18, 0, 0.18, 0.36].forEach(gx => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 0.1), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.5 }));
      slat.position.set(gx, hlY - 0.04, fZ + 0.01); bodyTilt.add(slat);
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.09), brakeMat);
    bar.position.set(0, tlY + 0.06, rZ - 0.02); bodyTilt.add(bar);
  } else if (specKey === 'mercedes') {
    const gr = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.08), trimMat);
    gr.position.set(0, hlY - 0.09, fZ); bodyTilt.add(gr);
    for (let gx = -0.46; gx <= 0.48; gx += 0.115) {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.1), chromeMat);
      sl.position.set(gx, hlY - 0.09, fZ + 0.01); bodyTilt.add(sl);
    }
  } else if (specKey === 'peugeot') {
    [-0.78, 0.78].forEach(gx => {
      const fang = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.09), drlMat);
      fang.position.set(gx, hlY - 0.12, fZ + 0.02); bodyTilt.add(fang);
    });
  } else if (specKey === 'mustang') {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.78), carbonMat);
    scoop.position.set(0, 0.88 + s.yOff, 1.32); bodyTilt.add(scoop);
    [-0.74, -0.62, -0.50, 0.50, 0.62, 0.74].forEach(tx => {
      const tb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.11), brakeMat);
      tb.position.set(tx, tlY, rZ - 0.02); bodyTilt.add(tb);
    });
  } else {
    const gr = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 0.08), trimMat);
    gr.position.set(0, hlY - 0.08, fZ); bodyTilt.add(gr);
  }

  // Ön & arka marka amblemi + TR plaka
  const badgeF = new THREE.Mesh(new THREE.CircleGeometry(0.09, 22), new THREE.MeshBasicMaterial({ map: logoTex }));
  badgeF.position.set(0, hlY - 0.02, fZ + 0.06); bodyTilt.add(badgeF);
  const badgeR = new THREE.Mesh(new THREE.CircleGeometry(0.08, 22), new THREE.MeshBasicMaterial({ map: logoTex }));
  badgeR.position.set(0, tlY + 0.08, rZ - 0.06); badgeR.rotation.y = Math.PI; bodyTilt.add(badgeR);

  const pTex = textures.makePlateTex(spec.plate);
  const plMat = new THREE.MeshBasicMaterial({ map: pTex });
  const plF = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.125), plMat);
  plF.position.set(0, 0.36 + s.yOff, fZ + 0.08); bodyTilt.add(plF);
  const plR = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.125), plMat);
  plR.position.set(0, 0.48 + s.yOff, rZ - 0.08); plR.rotation.y = Math.PI; bodyTilt.add(plR);

  // Sinyal lambaları
  const blL = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.08, 0.1), blinkLMat);
  const blR = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.08, 0.1), blinkRMat);
  blL.position.set(0.84, tlY - 0.08, rZ - 0.01);
  blR.position.set(-0.84, tlY - 0.08, rZ - 0.01);
  bodyTilt.add(blL, blR);

  // === DETAYLI 3D KOKPİT ===
  const dashBaseY = 0.80 + s.yOff;
  const dashMesh = new THREE.Mesh(new THREE.BoxGeometry(s.width - 0.28, 0.26, 0.56), interiorMat);
  dashMesh.position.set(0, dashBaseY, 0.68);
  bodyTilt.add(dashMesh);
  const consoleM = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 1.35), interiorMat);
  consoleM.position.set(0, 0.54 + s.yOff, 0.02);
  bodyTilt.add(consoleM);

  const hGate = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: textures.hGate }));
  hGate.rotation.x = -Math.PI / 2; hGate.position.set(0, 0.68 + s.yOff, 0.12);
  bodyTilt.add(hGate);
  const shifter = new THREE.Group();
  shifter.position.set(0, 0.68 + s.yOff, 0.12);
  shifter.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.18, 10).translate(0, 0.09, 0), chromeMat));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), trimMat);
  knob.position.y = 0.19; shifter.add(knob);
  bodyTilt.add(shifter);

  // Gösterge & Multimedya
  const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), new THREE.MeshBasicMaterial({ map: dashTex }));
  cluster.position.set(0.40, 0.99 + s.yOff, 0.48); cluster.rotation.y = Math.PI; cluster.rotation.x = 0.12;
  bodyTilt.add(cluster);
  const radioSc = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.15), new THREE.MeshBasicMaterial({ map: radioTex }));
  radioSc.position.set(-0.04, 0.97 + s.yOff, 0.46); radioSc.rotation.y = Math.PI - 0.15; radioSc.rotation.x = 0.12;
  bodyTilt.add(radioSc);

  // 3 Kollu Spor Direksiyon + Logo
  const stGroup = new THREE.Group();
  stGroup.position.set(0.40, 0.90 + s.yOff, 0.22);
  stGroup.rotation.x = -0.26;
  stGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.018, 12, 28), trimMat));
  stGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.028, 20).rotateX(Math.PI / 2), interiorMat));
  const emb = new THREE.Mesh(new THREE.CircleGeometry(0.038, 20), new THREE.MeshBasicMaterial({ map: logoTex }));
  emb.position.set(0, 0, -0.016); emb.rotation.y = Math.PI; stGroup.add(emb);
  stGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.022, 0.016), chromeMat));
  const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.135, 0.016), chromeMat);
  sp2.position.y = -0.068; stGroup.add(sp2);
  bodyTilt.add(stGroup);

  // Koltuklar
  [-0.40, 0.40].forEach(x => {
    const sb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.11), interiorMat);
    sb.position.set(x, 0.80 + s.yOff, -0.58); sb.rotation.x = -0.15; bodyTilt.add(sb);
  });

  // === DİKİZ AYNASI & SOL/SAĞ YAN AYNALAR (Gerçek zamanlı mirrors.js için yüzey referansı) ===
  const defaultMirrorMat = new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, roughness: 0.03, metalness: 0.96, envMapIntensity: 2.2 });
  const rearMirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.035), trimMat);
  rearMirrorHousing.position.set(0, s.roofY - 0.13, 0.34);
  bodyTilt.add(rearMirrorHousing);
  const rearMirrorSurface = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.058), defaultMirrorMat.clone());
  rearMirrorSurface.position.set(0, s.roofY - 0.13, 0.321);
  rearMirrorSurface.rotation.y = Math.PI;
  bodyTilt.add(rearMirrorSurface);

  const sideMirrorSurfaces = [];
  [-1, 1].forEach(side => {
    const mx = side * (s.width * 0.5 + 0.08);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.09), paintMat);
    housing.position.set(mx, 0.98 + s.yOff, 0.52);
    bodyTilt.add(housing);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), defaultMirrorMat.clone());
    glass.position.set(mx, 0.98 + s.yOff, 0.472);
    glass.rotation.y = Math.PI;
    bodyTilt.add(glass);
    sideMirrorSurfaces.push(glass);
  });

  // Çalışan yağmur silecekleri
  const wipers = [];
  [-0.36, 0.24].forEach(wx => {
    const wp = new THREE.Group();
    wp.position.set(wx, 0.96 + s.yOff, 0.78);
    wp.rotation.x = -0.95;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.54, 0.016), trimMat);
    blade.position.y = 0.26;
    wp.add(blade);
    bodyTilt.add(wp);
    wipers.push(wp);
  });

  // Ön far ışık huzmesi (Gece / far açıkken)
  const spot = new THREE.SpotLight(0xfff5d6, 0, 72, Math.PI / 4, 0.48, 1.05);
  spot.position.set(0, 0.85 + s.yOff, fZ);
  spot.target.position.set(0, 0, 24);
  g.add(spot, spot.target);

  // 4 Detaylı Tekerlek (Alaşımlı jant + Fren diski + Kaliper)
  const wheels = [];
  [-s.wheelX, s.wheelX].forEach(wx => {
    [-s.wheelZ, s.wheelZ].forEach(wz => {
      const wg = createDetailedWheel(s.wheelR, 0.27, textures, spec.caliperCol, spec.type === 'supercar' ? 7 : 5);
      wg.position.set(wx, s.wheelR, wz);
      g.add(wg);
      wheels.push({ g: wg, front: wz > 0 });
    });
  });

  // Yumuşak temas gölgesi
  const cs = new THREE.Mesh(
    new THREE.PlaneGeometry(s.width + 0.65, s.bodyLen + 0.55),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  cs.rotation.x = -Math.PI / 2; cs.position.y = 0.022;
  g.add(cs);

  // Motor hasar dumanı
  const dmgSmoke = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.95 }));
  dmgSmoke.position.set(0, 1.08 + s.yOff, 1.55); dmgSmoke.visible = false;
  bodyTilt.add(dmgSmoke);

  g.userData = {
    type: spec.type,
    spec,
    bodyTilt,
    paintMat,
    wheel: stGroup,
    wheels,
    wipers,
    brM: brakeMat,
    blLM: blinkLMat,
    blRM: blinkRMat,
    spot,
    speed: 0,
    steer: 0,
    pitchA: 0,
    rollA: 0,
    fuel: 100,
    carHp: 100,
    doorPivot,
    shifter,
    dmgSmoke,
    mirrorMeshes: { rear: rearMirrorSurface, left: sideMirrorSurfaces[1], right: sideMirrorSurfaces[0] },
    wheelBase: s.wheelZ * 2,
    halfW: s.width * 0.52,
    halfL: s.bodyLen * 0.5,
    camCockpitY: spec.type === 'suv' ? 1.48 : spec.type === 'van' ? 1.66 : spec.type === 'supercar' ? 1.06 : 1.24,
    camCockpitZ: 0.08
  };

  return g;
}

let _trafShared = null;
function getTrafShared(textures) {
  if (_trafShared) return _trafShared;
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 128; plateCanvas.height = 32;
  const pg = plateCanvas.getContext('2d');
  pg.fillStyle = '#f8fafc'; pg.fillRect(0, 0, 128, 32);
  pg.fillStyle = '#1d4ed8'; pg.fillRect(0, 0, 18, 32);
  pg.fillStyle = '#0f172a'; pg.font = 'bold 16px monospace'; pg.textAlign = 'center'; pg.textBaseline = 'middle';
  pg.fillText('82 TR 34', 72, 17);
  const plateTex = new THREE.CanvasTexture(plateCanvas);
  plateTex.colorSpace = THREE.SRGBColorSpace;

  _trafShared = {
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0e2033, roughness: 0.05, metalness: 0.45, clearcoat: 1.0, envMapIntensity: 2.0 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.82, metalness: 0.12 }),
    grilleM: new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.55, metalness: 0.72 }),
    chromeM: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.94, envMapIntensity: 1.8 }),
    hlM: new THREE.MeshStandardMaterial({ color: 0xfff8cc, emissive: 0xfff3b0, emissiveIntensity: 1.35 }),
    tlM: new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 1.15 }),
    plateM: new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45, metalness: 0.1 }),
    rimM: new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.18, metalness: 0.92, envMapIntensity: 1.8 }),
    paintCache: new Map(),
    bodyCache: new Map(),
    mirrorGeo: new THREE.BoxGeometry(0.18, 0.11, 0.22),
    plateGeo: new THREE.BoxGeometry(0.52, 0.12, 0.03),
    grilleGeo: new THREE.BoxGeometry(0.92, 0.22, 0.06),
    hlGeo: new THREE.BoxGeometry(0.42, 0.11, 0.08),
    tlGeo: new THREE.BoxGeometry(0.46, 0.11, 0.08),
    wheelGeos: getMergedWheelGeos(0.35, 0.24, 5),
    wheelGeosBig: getMergedWheelGeos(0.40, 0.27, 5),
    textures
  };
  return _trafShared;
}

export function buildTrafficCarMesh(colorHex, variant, textures) {
  const g = new THREE.Group();
  const v = variant % 5; // 0: sedan, 1: suv, 2: hatchback, 3: sport coupe, 4: van
  const isSuv = v === 1;
  const isHatch = v === 2;
  const isCoupe = v === 3;
  const isVan = v === 4;
  const sh = getTrafShared(textures);
  let paint = sh.paintCache.get(colorHex);
  if (!paint) {
    paint = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.18,
      metalness: 0.58,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.7
    });
    sh.paintCache.set(colorHex, paint);
  }
  const { glass, trim, grilleM, hlM, tlM, plateM, rimM, mirrorGeo, plateGeo, grilleGeo, hlGeo, tlGeo } = sh;
  const wShared = getWheelShared(textures);

  let bGeos = sh.bodyCache.get(v);
  if (!bGeos) {
    const lowerPts = isSuv
      ? [[-2.20, 0.36], [2.20, 0.36], [2.32, 0.66], [2.16, 1.06], [-2.16, 1.08], [-2.28, 0.66]]
      : isVan
        ? [[-2.42, 0.34], [2.32, 0.34], [2.42, 0.72], [2.28, 1.15], [-2.35, 1.15], [-2.45, 0.72]]
        : isCoupe
          ? [[-2.18, 0.24], [2.18, 0.24], [2.30, 0.48], [2.10, 0.72], [-2.10, 0.78], [-2.26, 0.48]]
          : isHatch
            ? [[-1.96, 0.28], [1.96, 0.28], [2.06, 0.52], [1.86, 0.80], [-1.92, 0.84], [-2.02, 0.52]]
            : [[-2.16, 0.28], [2.16, 0.28], [2.26, 0.52], [2.08, 0.82], [-2.08, 0.84], [-2.22, 0.52]];
    const cabPts = isSuv
      ? [[-2.02, 0.98], [1.08, 0.98], [0.58, 1.66], [-1.78, 1.66], [-2.08, 1.28]]
      : isVan
        ? [[-2.28, 1.08], [1.82, 1.08], [1.34, 1.98], [-2.22, 1.98], [-2.34, 1.54]]
        : isCoupe
          ? [[-1.56, 0.68], [0.92, 0.68], [0.22, 1.20], [-0.95, 1.22], [-1.58, 0.88]]
          : isHatch
            ? [[-1.76, 0.78], [0.96, 0.78], [0.42, 1.38], [-1.42, 1.38], [-1.80, 1.04]]
            : [[-1.48, 0.78], [1.02, 0.78], [0.46, 1.40], [-0.90, 1.40], [-1.48, 0.98]];
    const roofW = isVan ? 1.88 : isSuv ? 1.72 : isCoupe ? 1.56 : 1.60;
    const bodyW = isVan ? 1.98 : isSuv ? 1.94 : isCoupe ? 1.92 : 1.86;
    bGeos = {
      lower: makeSculptedProfile(lowerPts, bodyW, 0.08, 2),
      cab: makeSculptedProfile(cabPts, roofW, 0.06, 2),
      roofCap: new THREE.BoxGeometry(roofW - 0.14, 0.07, isVan ? 3.2 : isSuv ? 2.2 : isHatch ? 1.75 : 1.28)
    };
    sh.bodyCache.set(v, bGeos);
  }

  const body = new THREE.Mesh(bGeos.lower, paint);
  body.castShadow = false; body.receiveShadow = true;
  g.add(body);
  const cab = new THREE.Mesh(bGeos.cab, glass);
  g.add(cab);
  const roof = new THREE.Mesh(bGeos.roofCap, paint);
  roof.position.set(0, isVan ? 1.99 : isSuv ? 1.67 : isCoupe ? 1.23 : 1.41, isVan ? -0.45 : isSuv ? -0.58 : isHatch ? -0.48 : -0.22);
  g.add(roof);

  // Yan aynalar
  const mirY = isVan ? 1.22 : isSuv ? 1.12 : isCoupe ? 0.80 : 0.92;
  const mirX = isVan ? 1.06 : isSuv ? 1.02 : 0.98;
  [-mirX, mirX].forEach(sx => {
    const mir = new THREE.Mesh(mirrorGeo, paint);
    mir.position.set(sx, mirY, isVan ? 1.1 : 0.58);
    g.add(mir);
  });

  // Ön panjur, farlar, stoplar & plakalar
  const zf = isVan ? 2.40 : isSuv ? 2.30 : isCoupe ? 2.28 : isHatch ? 2.05 : 2.24;
  const hlY = isVan ? 0.78 : isSuv ? 0.78 : isCoupe ? 0.54 : 0.62;
  const gr = new THREE.Mesh(grilleGeo, grilleM);
  gr.position.set(0, hlY - 0.08, zf); g.add(gr);
  const pF = new THREE.Mesh(plateGeo, plateM);
  pF.position.set(0, hlY - 0.24, zf + 0.02); g.add(pF);
  const pR = new THREE.Mesh(plateGeo, plateM);
  pR.position.set(0, hlY - 0.14, -zf - 0.01); g.add(pR);

  [-0.64, 0.64].forEach(x => {
    const h = new THREE.Mesh(hlGeo, hlM);
    h.position.set(x, hlY, zf); g.add(h);
    const t = new THREE.Mesh(tlGeo, tlM);
    t.position.set(x, hlY + 0.08, -zf); g.add(t);
  });
  // Boydan boya modern arka LED stop şeridi
  const tBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.04, 0.06), tlM);
  tBar.position.set(0, hlY + 0.08, -zf); g.add(tBar);

  // Detaylı alaşım jantlı tekerlekler (paylaşımlı merged geometri!)
  const wg = (isSuv || isVan) ? sh.wheelGeosBig : sh.wheelGeos;
  const wr = (isSuv || isVan) ? 0.40 : 0.35;
  const wx = isVan ? 0.96 : 0.92;
  const wz = isVan ? 1.56 : 1.36;
  [-wx, wx].forEach(x => [-wz, wz].forEach(z => {
    const t = new THREE.Mesh(wg.tireGeo, wShared.tireMat);
    t.position.set(x, wr, z); g.add(t);
    const d = new THREE.Mesh(wg.darkGeo, wShared.darkAlloy);
    d.position.set(x, wr, z); g.add(d);
    const a = new THREE.Mesh(wg.alloyGeo, rimM);
    a.position.set(x, wr, z); g.add(a);
  }));

  void trim;
  return g;
}

// Re-export helper for quick reset
export function resetDashCache() {
  state.lastKmh = 0;
  state.lastRpm = 0;
}
