import { RL } from '../core/state.js';

export const CITIES = [
  { name: 'EGEPORT', x: 0, z: 0, r: 260, col: 0x10b981 },
  { name: 'BOZKURTPORT', x: 0, z: -960, r: 170, col: 0x0ea5e9 },
  { name: 'TAŞYÜZ', x: 960, z: 0, r: 170, col: 0xf4a261 },
  { name: 'BUZALTI', x: -960, z: 0, r: 170, col: 0x38bdf8 },
  { name: 'SİSDAĞ', x: 0, z: 960, r: 170, col: 0xf472b6 }
];

export const PL = {
  'EVİM': [-83.5, 41.25, 0x10b981],
  'MARKET': [56.5, 41.25, 0xfbbf24],
  'OKUL': [56.5, -98.75, 0xef4444],
  'ARKADAŞ': [-83.5, -98.75, 0x8b5cf6],
  'HASTANE': [83.5, -98.75, 0xf43f5e],
  'ECZANE': [83.5, 41.25, 0x059669],
  'SANAYİ': [-56.5, 41.25, 0xf97316],
  'TEKNO': [56.5, -28.75, 0x06b6d4],
  'İTFAİYE': [-13.5, 41.25, 0xdc2626],
  'KÜTÜPHANE': [-13.5, -98.75, 0x0d9488],
  'POSTANE': [-83.5, -28.75, 0xf59e0b],
  'AKARYAKIT & EV ŞARJ': [-13.5, -28.75, 0x22c55e],
  'BOZKURTPORT': [0, -960, 0x0ea5e9],
  'HAVAALANI': [0, -1135, 0x06d6a0],
  'TAŞYÜZ MARKET': [960, 0, 0xf4a261],
  'BUZALTI MARKET': [-960, 0, 0x38bdf8],
  'SİSDAĞ MARKET': [0, 960, 0xf472b6]
};

export const HOME = PL['EVİM'];

export const HIGHWAYS = [
  { x1: 0, z1: -245, x2: 0, z2: -840, name: 'BOZKURTPORT', ax: 'z', limit: 110 },
  { x1: 0, z1: 245, x2: 0, z2: 840, name: 'SİSDAĞ', ax: 'z', limit: 110 },
  { x1: 245, z1: 0, x2: 840, z2: 0, name: 'TAŞYÜZ', ax: 'x', limit: 110 },
  { x1: -245, z1: 0, x2: -840, z2: 0, name: 'BUZALTI', ax: 'x', limit: 110 }
];

export const RING_HW = [
  { x1: 0, z1: -960, x2: 960, z2: 0 },
  { x1: 960, z1: 0, x2: 0, z2: 960 },
  { x1: 0, z1: 960, x2: -960, z2: 0 },
  { x1: -960, z1: 0, x2: 0, z2: -960 }
];

export const RADAR_GATES = [
  { x: 0, z: -420, limit: 110, ax: 'z' },
  { x: 0, z: 420, limit: 110, ax: 'z' },
  { x: 420, z: 0, limit: 110, ax: 'x' },
  { x: -420, z: 0, limit: 110, ax: 'x' },
  { x: 70, z: -92, limit: 30, ax: 'x' } // Okul/Hastane hız radarı
];

export const TOLL_GATES = [
  { x: 0, z: -305, ax: 'z', name: 'BOZKURTPORT OTOYOL GİŞESİ' },
  { x: 0, z: 305, ax: 'z', name: 'SİSDAĞ OTOYOL GİŞESİ' },
  { x: 305, z: 0, ax: 'x', name: 'TAŞYÜZ OTOYOL GİŞESİ' },
  { x: -305, z: 0, ax: 'x', name: 'BUZALTI OTOYOL GİŞESİ' }
];

export const BH = 4.2;

export function distSeg(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const l2 = dx * dx + dz * dz;
  if (!l2) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / l2));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

export const nearRing = (x, z) => RING_HW.some(h => distSeg(x, z, h.x1, h.z1, h.x2, h.z2) < 18);
export const nearBridge = (x, z) => x > 25 && x < 45 && z > -93 && z < -47;

export function overpassHeight(x, z) {
  if (x > 27.6 && x < 42.4 && z > -71.6 && z < -68.4) return BH;
  if (x > 27.6 && x < 30.8 && z >= -68.4 && z < -50) return BH * Math.min(1, (-50 - z) / 18.4);
  if (x > 39.4 && x < 42.4 && z > -90 && z <= -71.6) return BH * Math.min(1, (z + 90) / 18.4);
  return 0;
}

export function onRoad(x, z) {
  return (
    RL.some(r => (Math.abs(x - r) < 4.8 && Math.abs(z) < 250) || (Math.abs(z - r) < 4.8 && Math.abs(x) < 250)) ||
    (Math.hypot(x, z) > 12.2 && Math.hypot(x, z) < 19.8)
  );
}

export function isOnPaved(x, z) {
  if (RL.some(r => (Math.abs(x - r) < 6.0 && Math.abs(z) < 256) || (Math.abs(z - r) < 6.0 && Math.abs(x) < 256))) return true;
  if (Math.hypot(x, z) > 10.5 && Math.hypot(x, z) < 21.5) return true;
  if ((Math.abs(x) < 9.0 && Math.abs(z) >= 240 && Math.abs(z) <= 865) || (Math.abs(z) < 9.0 && Math.abs(x) >= 240 && Math.abs(x) <= 865)) return true;
  if (RING_HW.some(h => distSeg(x, z, h.x1, h.z1, h.x2, h.z2) < 9.2)) return true;
  if (CITIES.slice(1).some(c => Math.abs(x - c.x) < 134 && Math.abs(z - c.z) < 134)) return true;
  if (Math.abs(x) < 68 && z <= -1020 && z >= -1355) return true;
  return false;
}

export function getSpeedLimit(x, z) {
  if (Math.abs(x - 70) < 48 && Math.abs(z + 70) < 48) return 30; // Okul + Hastane bölgesi
  if (Math.abs(x) < 255 && Math.abs(z) < 255) return 50;
  for (let i = 1; i < CITIES.length; i++) {
    if (Math.abs(x - CITIES[i].x) < 136 && Math.abs(z - CITIES[i].z) < 136) return 50;
  }
  return 110;
}

export function isSlippery(x, z, D) {
  return D === 2 || Math.hypot(x + 960, z) < 180;
}

export function isDesert(x, z) {
  return Math.hypot(x - 960, z) < 180;
}

export const inCrosswalk = (w, x, z) =>
  w.a ? Math.abs(x - w.x) < 2.6 && Math.abs(z - w.z) < 5.4 : Math.abs(z - w.z) < 2.6 && Math.abs(x - w.x) < 5.4;

export function createCollisionRegistry() {
  const boxes = [];
  const circles = [];
  return {
    boxes,
    circles,
    addBox(x, z, w, d) {
      boxes.push([x - w / 2 - 0.35, x + w / 2 + 0.35, z - d / 2 - 0.35, z + d / 2 + 0.35]);
    },
    addCircle(x, z, r) {
      circles.push([x, z, r]);
    },
    hit(x, z, pad = 0) {
      if (Math.abs(x) > 1280 || Math.abs(z) > 1280) return true;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (x > b[0] - pad && x < b[1] + pad && z > b[2] - pad && z < b[3] + pad) return true;
      }
      for (let i = 0; i < circles.length; i++) {
        const c = circles[i];
        const r = c[2] + pad;
        const dx = x - c[0];
        const dz = z - c[1];
        if (dx * dx + dz * dz < r * r) return true;
      }
      return false;
    }
  };
}
