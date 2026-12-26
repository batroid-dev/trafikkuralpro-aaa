import * as THREE from 'three';
import { BC } from '../core/state.js';
import { makeSignLabelMesh } from '../core/textures.js';
import { PL } from './cityData.js';

const pk = arr => arr[Math.floor(Math.random() * arr.length)];
const rn = (a, b) => a + Math.random() * (b - a);

export function buildCityBuildings(scene, textures, col) {
  const emissiveBuildings = [];
  const facadeMatCache = new Map();
  function getFacadeMat(baseIdx, w, h) {
    const repX = Math.max(1, Math.round(w / 11));
    const repY = Math.max(1, Math.round(h / 10));
    const key = `${baseIdx}_${repX}_${repY}`;
    if (facadeMatCache.has(key)) return facadeMatCache.get(key);
    const f = textures.facades[baseIdx % textures.facades.length];
    const cloneRep = tex => {
      const t = tex.clone();
      t.repeat.set(repX, repY);
      t.needsUpdate = true;
      return t;
    };
    const m = new THREE.MeshStandardMaterial({
      map: repX === 1 && repY === 1 ? f.map : cloneRep(f.map),
      emissiveMap: repX === 1 && repY === 1 ? f.emissiveMap : cloneRep(f.emissiveMap),
      roughnessMap: repX === 1 && repY === 1 ? f.roughnessMap : cloneRep(f.roughnessMap),
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.72,
      metalness: 0.12,
      envMapIntensity: 1.25
    });
    emissiveBuildings.push(m);
    facadeMatCache.set(key, m);
    return m;
  }

  const swMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkTex,
    normalMap: textures.swNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.82,
    metalness: 0.05
  });
  const lawnMat = new THREE.MeshStandardMaterial({ map: textures.parkGrass, roughness: 0.94 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.78, metalness: 0.06 });
  const balconyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65, metalness: 0.1 });
  const railGlass = new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.72, envMapIntensity: 1.5 });
  const shopGlass = new THREE.MeshStandardMaterial({ color: 0x0f2538, roughness: 0.06, metalness: 0.85, envMapIntensity: 1.9 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x262e3a, roughness: 0.42, metalness: 0.72 });
  const solarMat = new THREE.MeshPhysicalMaterial({ color: 0x102a43, roughness: 0.12, metalness: 0.65, clearcoat: 1 });

  const AWNING_COLORS = [0xb91c1c, 0x0369a1, 0x047857, 0xd97706, 0x334155];

  const awningMats = AWNING_COLORS.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));
  const acGeo = new THREE.BoxGeometry(1.5, 0.95, 1.2);
  const solarGeo = new THREE.BoxGeometry(2.4, 0.08, 1.6);
  const balconySlabGeo = new THREE.BoxGeometry(3.2, 0.18, 1.1);
  const balconyRailGeo = new THREE.BoxGeometry(3.2, 0.9, 0.06);

  function createArchitecturalBuilding(x, z, w, d, h, special = null, idx = 0, isMain = true) {
    const group = new THREE.Group();
    group.position.set(x, 0.14, z);

    const mat = getFacadeMat(special ? idx % 3 : idx, Math.max(w, d), h);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    body.position.y = h / 2;
    body.castShadow = isMain;
    body.receiveShadow = true;
    group.add(body);

    // Parapet çatı kenarı (tüm binalarda gerçekçi silüet)
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.6, d + 0.5), balconyMat);
    parapet.position.y = h + 0.3;
    group.add(parapet);

    if (isMain || special) {
      // Zemin kat mağaza vitrini + tente
      const shopFront = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 2.8, 0.18), shopGlass);
      shopFront.position.set(0, 1.4, -d / 2 - 0.04);
      group.add(shopFront);
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.82, 0.16, 1.15),
        awningMats[idx % awningMats.length]
      );
      awning.position.set(0, 3.05, -d / 2 - 0.52);
      awning.rotation.x = 0.28;
      group.add(awning);

      // Üst kat çıkıntılı 3D balkonlar
      const floors = Math.floor(h / 3.4);
      if (floors >= 2) {
        const bCount = Math.max(1, Math.min(2, Math.floor(w / 10)));
        for (let f = 1; f < Math.min(floors, 4); f++) {
          for (let b = 0; b < bCount; b++) {
            const bx = bCount === 1 ? 0 : (-w * 0.24 + b * (w * 0.48));
            const slab = new THREE.Mesh(balconySlabGeo, balconyMat);
            slab.position.set(bx, f * 3.4, -d / 2 - 0.55);
            group.add(slab);
            const rail = new THREE.Mesh(balconyRailGeo, railGlass);
            rail.position.set(bx, f * 3.4 + 0.54, -d / 2 - 1.07);
            group.add(rail);
          }
        }
      }

      // Klima üniteleri ve güneş panelleri
      const ac = new THREE.Mesh(acGeo, darkMetal);
      ac.position.set(rn(-w * 0.2, w * 0.2), h + 1.0, rn(-d * 0.18, d * 0.18));
      group.add(ac);
      if (w > 12) {
        for (let s = -1; s <= 1; s += 2) {
          const pan = new THREE.Mesh(solarGeo, solarMat);
          pan.position.set(s * 2.8, h + 0.92, 1.4);
          pan.rotation.x = -0.35;
          group.add(pan);
        }
      }
    }

    // Özel yer işaretleri için gerçekçi ışıklı cephe tabelası
    if (special) {
      const sign = makeSignLabelMesh(special.k, Math.min(w * 0.8, 7.6), 1.45, '#0f172a', '#ffffff', '#' + special.b.toString(16).padStart(6, '0'));
      sign.position.set(0, 4.15, -d / 2 - 0.28);
      sign.rotation.y = Math.PI;
      group.add(sign);
      const signFront = sign.clone();
      signFront.position.z = d / 2 + 0.28;
      signFront.rotation.y = 0;
      group.add(signFront);
    }

    scene.add(group);
    col.addBox(x, z, w, d);
  }

  // === AKARYAKIT & EV ŞARJ İSTASYONU ===
  function buildFuelAndEVStation(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.14, z);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(20, 0.75, 11), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.35 }));
    canopy.position.set(0, 4.9, 0); canopy.castShadow = true; g.add(canopy);
    const greenBand = new THREE.Mesh(new THREE.BoxGeometry(20.1, 0.28, 11.1), new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.6 }));
    greenBand.position.set(0, 5.15, 0); g.add(greenBand);
    [-6.5, 6.5].forEach(px => {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.9, 12), balconyMat);
      pil.position.set(px, 2.45, 0); pil.castShadow = true; g.add(pil);
    });
    // Pompa ve EV hızlı şarj üniteleri
    [-5.0, 0, 5.0].forEach((px, i) => {
      const isEV = i === 2;
      const unit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.55), new THREE.MeshStandardMaterial({ color: isEV ? 0x0284c7 : 0xdc2626, roughness: 0.3 }));
      unit.position.set(px, 0.92, 0); g.add(unit);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36), new THREE.MeshBasicMaterial({ color: isEV ? 0x38bdf8 : 0xfde68a }));
      scr.position.set(px, 1.38, 0.29); g.add(scr);
    });
    const lbl = makeSignLabelMesh('⚡ EGEPORT AKARYAKIT & EV ŞARJ', 11.5, 1.3, '#064e3b', '#ecfdf5', '#10b981');
    lbl.position.set(0, 5.0, 5.62); g.add(lbl);
    const lblB = lbl.clone(); lblB.position.z = -5.62; lblB.rotation.y = Math.PI; g.add(lblB);
    scene.add(g);
  }

  const SP = {
    '-70,70': { k: 'EVİM', h: 7.5, b: 0x10b981 },
    '70,70': { k: 'MARKET', h: 7.5, b: 0xf59e0b },
    '70,-70': { k: 'OKUL', h: 12, b: 0xef4444 },
    '-70,-70': { k: 'ARKADAŞ', h: 9, b: 0x8b5cf6 },
    '70,0': { k: 'TEKNO', h: 10, b: 0x06b6d4 },
    '0,70': { k: 'İTFAİYE', h: 9.5, b: 0xdc2626 },
    '0,-70': { k: 'KÜTÜPHANE', h: 9, b: 0x0d9488 },
    '-70,0': { k: 'POSTANE', h: 7.5, b: 0xf59e0b }
  };
  const SP2 = {
    '70,-70': { k: 'HASTANE', h: 14, b: 0xf43f5e },
    '70,70': { k: 'ECZANE', h: 8, b: 0x059669 },
    '-70,70': { k: 'SANAYİ', h: 8.5, b: 0xf97316 }
  };

  let fountainWater = null;
  let bldIdx = 0;

  for (const cx of BC) {
    for (const cz of BC) {
      const isMain = BC.indexOf(cx) >= 2 && BC.indexOf(cx) <= 4 && BC.indexOf(cz) >= 2 && BC.indexOf(cz) <= 4;

      // Yükseltilmiş granit kaldırım + bordür
      const plat = new THREE.Mesh(new THREE.BoxGeometry(60.4, 0.14, 60.4), swMat);
      plat.position.set(cx, 0.07, cz);
      plat.receiveShadow = true;
      scene.add(plat);
      // Bordür şeridi
      const curb = new THREE.Mesh(new THREE.BoxGeometry(60.7, 0.16, 60.7), curbMat);
      curb.position.set(cx, 0.05, cz);
      scene.add(curb);

      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(53.5, 53.5), lawnMat);
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.set(cx, 0.15, cz);
      lawn.receiveShadow = true;
      scene.add(lawn);

      // === EGEPORT MERKEZ MEYDANI (Hologram yerine gerçekçi taş fıskiyeli modern döner kavşak!) ===
      if (cx === 0 && cz === 0) {
        const plaza = new THREE.Mesh(new THREE.CircleGeometry(28.5, 48), swMat);
        plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.16, 0); plaza.receiveShadow = true; scene.add(plaza);
        const roundabout = new THREE.Mesh(
          new THREE.RingGeometry(12.2, 19.8, 56),
          new THREE.MeshStandardMaterial({ map: textures.asphaltCity, roughness: 0.72, normalMap: textures.roadNorm })
        );
        roundabout.rotation.x = -Math.PI / 2; roundabout.position.y = 0.17; roundabout.receiveShadow = true; scene.add(roundabout);

        // Taş havuz kenarı
        const poolRim = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.55, 14, 48).rotateX(Math.PI / 2), balconyMat);
        poolRim.position.set(0, 0.55, 0); poolRim.castShadow = true; scene.add(poolRim);
        const poolBase = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 0.45, 40), new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.4 }));
        poolBase.position.set(0, 0.28, 0); scene.add(poolBase);

        // Gerçekçi yansımalı süs havuzu suyu
        fountainWater = new THREE.Mesh(
          new THREE.CircleGeometry(9.4, 40),
          new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.05, metalness: 0.15, clearcoat: 1, envMapIntensity: 2.2 })
        );
        fountainWater.rotation.x = -Math.PI / 2; fountainWater.position.set(0, 0.56, 0); scene.add(fountainWater);

        // Merkez mermer fıskiye heykeli
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 3.2, 16), balconyMat);
        ped.position.set(0, 1.8, 0); ped.castShadow = true; scene.add(ped);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 0.9, 0.75, 24), balconyMat);
        bowl.position.set(0, 3.1, 0); bowl.castShadow = true; scene.add(bowl);
        const jet = new THREE.Mesh(
          new THREE.ConeGeometry(0.65, 3.8, 12),
          new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65, roughness: 0.1 })
        );
        jet.position.set(0, 5.2, 0); scene.add(jet);
        col.addCircle(0, 0, 10.2);
        continue;
      }

      // Akaryakıt & EV Şarj İstasyonu özel bloğu (0, 0'ın hemen kuzeyi)
      if (cx === 0 && cz === 0 - 0) { /* handled above */ }
      if (cx === 0 && cz === -70) {
        buildFuelAndEVStation(-13.5, -28.75 - 16);
      }

      const slots = [
        [cx - 13.5, cz - 21.5, 24.5, 11],
        [cx + 13.5, cz - 21.5, 24.5, 11],
        [cx - 13.5, cz + 21.5, 24.5, 11],
        [cx + 13.5, cz + 21.5, 24.5, 11],
        [cx - 21.5, cz, 11, 29],
        [cx + 21.5, cz, 11, 29]
      ];
      slots.forEach(([x, z, w, d], i) => {
        if (cx === 0 && cz === -70 && i === 0) return; // İstasyon için boş alan
        const special = isMain && ((i === 0 && SP[`${cx},${cz}`]) || (i === 1 && SP2[`${cx},${cz}`]));
        const h = special ? special.h : pk([7, 10, 13, 16, 19]);
        createArchitecturalBuilding(x, z, w, d, h, special || null, bldIdx++, isMain);
      });
    }
  }

  return { emissiveBuildings, fountainWater };
}
