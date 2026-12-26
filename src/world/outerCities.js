import * as THREE from 'three';
import { makeSignLabelMesh } from '../core/textures.js';
import { nearRing } from './cityData.js';

const rn = (a, b) => a + Math.random() * (b - a);

export function buildOuterCities(scene, textures, roadMats, col, airplane) {
  const hwMat = roadMats[1];
  const roadMat = roadMats[0];

  function addCityRoads(cx, cz) {
    [-65, 0, 65].forEach(o => {
      const r1 = new THREE.Mesh(new THREE.PlaneGeometry(11, 260), roadMat);
      r1.rotation.x = -Math.PI / 2; r1.position.set(cx + o, 0.045, cz); r1.receiveShadow = true; scene.add(r1);
      const r2 = new THREE.Mesh(new THREE.PlaneGeometry(11, 260), roadMat);
      r2.rotation.x = -Math.PI / 2; r2.rotation.z = Math.PI / 2; r2.position.set(cx, 0.046, cz + o); r2.receiveShadow = true; scene.add(r2);
    });
  }

  // === 1. BOZKURTPORT: MODERN LİMAN ŞEHRİ & ULUSLARARASI HAVAALANI ===
  {
    const cx = 0, cz = -960;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(265, 265), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78, metalness: 0.12 }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(cx, 0.03, cz); pad.receiveShadow = true; scene.add(pad);
    addCityRoads(cx, cz);

    // Gerçekçi cam giydirmeli modern gökdelenler
    const towerMat = new THREE.MeshPhysicalMaterial({
      map: textures.facades[3].map,
      emissiveMap: textures.facades[3].emissiveMap,
      roughnessMap: textures.facades[3].roughnessMap,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.28,
      roughness: 0.18,
      metalness: 0.65,
      clearcoat: 1,
      envMapIntensity: 1.8
    });
    for (const bx0 of [-98, -34, 34, 98]) {
      for (const bz0 of [-98, -34, 34, 98]) {
        if ((Math.abs(bx0) < 40 && Math.abs(bz0) < 40) || nearRing(cx + bx0, cz + bz0)) continue;
        const h = rn(22, 54);
        const tw = new THREE.Mesh(new THREE.BoxGeometry(24, h, 24), towerMat);
        tw.position.set(cx + bx0, h / 2, cz + bz0); tw.castShadow = false; tw.receiveShadow = true; scene.add(tw);
        // Kademeli tepe / çatı tacı
        const crown = new THREE.Mesh(new THREE.BoxGeometry(18, 4.5, 18), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 }));
        crown.position.set(cx + bx0, h + 2.25, cz + bz0); scene.add(crown);
        col.addBox(cx + bx0, cz + bz0, 24, 24);
      }
    }
    const cityLbl = makeSignLabelMesh('BOZKURTPORT LİMAN', 14, 2.8, '#0f172a', '#e0f2fe', '#0ea5e9');
    cityLbl.position.set(cx, 12, cz); scene.add(cityLbl);

    // Havaalanı Bağlantı Yolu & Apron & Pist
    const apRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 130), hwMat);
    apRoad.rotation.x = -Math.PI / 2; apRoad.position.set(0, 0.048, -1090); apRoad.receiveShadow = true; scene.add(apRoad);
    const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(130, 248), new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.78, metalness: 0.08 }));
    tarmac.rotation.x = -Math.PI / 2; tarmac.position.set(0, 0.042, -1230); tarmac.receiveShadow = true; scene.add(tarmac);
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(26, 232), new THREE.MeshStandardMaterial({ map: textures.runwayTex, roughness: 0.68, metalness: 0.1 }));
    runway.rotation.x = -Math.PI / 2; runway.position.set(0, 0.056, -1235); runway.receiveShadow = true; scene.add(runway);

    // Pist kenar ışıkları + PAPI yaklaşma ışıkları
    const rwlMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 2.0, toneMapped: false });
    const papiRed = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.2, toneMapped: false });
    for (let z = -1126; z >= -1342; z -= 22) {
      [-14, 14].forEach(sx => {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), z < -1310 ? papiRed : rwlMat);
        l.position.set(sx, 0.4, z); scene.add(l);
      });
    }

    // Modern ATC Kontrol Kulesi
    const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, 26, 16), new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.42, metalness: 0.2 }));
    towerBase.position.set(-40, 13, -1170); towerBase.castShadow = false; scene.add(towerBase);
    const towerCab = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 6.0, 5.2, 16), new THREE.MeshPhysicalMaterial({ color: 0x0f2538, roughness: 0.04, clearcoat: 1, envMapIntensity: 2 }));
    towerCab.position.set(-40, 27.5, -1170); scene.add(towerCab);
    const towerRoof = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 8.8, 1.4, 16), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.6 }));
    towerRoof.position.set(-40, 30.8, -1170); scene.add(towerRoof);

    // Kemerli Çelik Hangar
    const hangar = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 36, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.65 }));
    hangar.position.set(42, 0.1, -1180); hangar.castShadow = false; scene.add(hangar);
    const apLbl = makeSignLabelMesh('✈️ BOZKURTPORT HAVAALANI', 20, 3.6, '#0f172a', '#ffffff', '#0ea5e9');
    apLbl.position.set(0, 11.5, -1124); scene.add(apLbl);

    airplane.position.set(0, 0.06, -1150);
    airplane.rotation.y = Math.PI;
    scene.add(airplane);
  }

  // === 2. TAŞYÜZ: ÇÖL, TAŞ BLOKLU PİRAMİTLER, KERPİÇ EVLER & PALMİYELER ===
  {
    const cx = 960, cz = 0;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(290, 290), new THREE.MeshStandardMaterial({ map: textures.sand, roughness: 0.94, metalness: 0 }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(cx, 0.03, cz); pad.receiveShadow = true; scene.add(pad);
    addCityRoads(cx, cz);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcfa06e, roughness: 0.92, metalness: 0.02 });
    const adobeMat = new THREE.MeshStandardMaterial({ color: 0xe3c396, roughness: 0.95 });
    const pyr1 = new THREE.Mesh(new THREE.ConeGeometry(36, 40, 4).rotateY(Math.PI / 4), stoneMat);
    pyr1.position.set(cx + 96, 20, cz - 96); pyr1.castShadow = false; scene.add(pyr1); col.addBox(cx + 96, cz - 96, 54, 54);
    const pyr2 = new THREE.Mesh(new THREE.ConeGeometry(26, 30, 4).rotateY(Math.PI / 4), stoneMat);
    pyr2.position.set(cx + 96, 15, cz + 96); pyr2.castShadow = false; scene.add(pyr2); col.addBox(cx + 96, cz + 96, 40, 40);

    for (const bx0 of [-96, -34, 34]) {
      for (const bz0 of [-96, -34, 34, 96]) {
        if ((Math.abs(bx0) < 40 && Math.abs(bz0) < 40) || nearRing(cx + bx0, cz + bz0)) continue;
        const h = rn(6.5, 11.5);
        const house = new THREE.Mesh(new THREE.BoxGeometry(17, h, 15), adobeMat);
        house.position.set(cx + bx0, h / 2, cz + bz0); house.castShadow = false; scene.add(house);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.5, 15.8), new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.9 }));
        roof.position.set(cx + bx0, h + 0.25, cz + bz0); scene.add(roof);
        col.addBox(cx + bx0, cz + bz0, 17, 15);
      }
    }
    // Palmiye ağaçları
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x4d7c3f, roughness: 0.8 });
    for (let i = 0; i < 18; i++) {
      const px = cx + rn(-115, 115), pz = cz + rn(-115, 115);
      if (Math.hypot(px - cx, pz - cz) < 28 || Math.abs(px - cx) < 12 || Math.abs(pz - cz) < 12 || nearRing(px, pz)) continue;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 6.2, 8), new THREE.MeshStandardMaterial({ map: textures.bark, roughness: 0.95 }));
      tr.position.set(px, 3.1, pz); tr.castShadow = false; scene.add(tr);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.4, 5), palmLeafMat);
        frond.position.set(px, 6.3, pz);
        frond.rotation.z = Math.PI * 0.42;
        frond.rotation.y = (f * Math.PI * 2) / 5;
        scene.add(frond);
      }
    }
    const lb = makeSignLabelMesh('TAŞYÜZ PAZARI', 14, 2.8, '#78350f', '#fef3c7', '#f59e0b');
    lb.position.set(cx, 12, cz); lb.rotation.y = Math.PI / 2; scene.add(lb);
  }

  // === 3. BUZALTI: KARLI ALP KASABASI, ÇAMLAR & DONMUŞ GÖL ===
  {
    const cx = -960, cz = 0;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(290, 290), new THREE.MeshStandardMaterial({ map: textures.snow, roughness: 0.42, metalness: 0.08 }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(cx, 0.03, cz); pad.receiveShadow = true; scene.add(pad);
    addCityRoads(cx, cz);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });
    const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.05 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.88 });

    for (const bx0 of [-96, -34, 34, 96]) {
      for (const bz0 of [-96, -34, 34, 96]) {
        if ((Math.abs(bx0) < 40 && Math.abs(bz0) < 40) || nearRing(cx + bx0, cz + bz0)) continue;
        if ((bx0 + bz0) % 2 === 0) {
          // Donmuş buz iglo
          const ig = new THREE.Mesh(new THREE.SphereGeometry(7.8, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.2, clearcoat: 0.8 }));
          ig.position.set(cx + bx0, 0, cz + bz0); ig.castShadow = false; scene.add(ig);
          col.addCircle(cx + bx0, cz + bz0, 8);
        } else {
          // Ahşap Alp şalesi + karlı eğimli çatı
          const house = new THREE.Mesh(new THREE.BoxGeometry(15, 8.2, 14), woodMat);
          house.position.set(cx + bx0, 4.1, cz + bz0); house.castShadow = false; scene.add(house);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(12.2, 5.8, 4).rotateY(Math.PI / 4), snowRoofMat);
          roof.position.set(cx + bx0, 11.1, cz + bz0); roof.castShadow = false; scene.add(roof);
          col.addBox(cx + bx0, cz + bz0, 15, 14);
        }
      }
    }
    // Karlı çam ağaçları
    for (let i = 0; i < 24; i++) {
      const px = cx + rn(-118, 118), pz = cz + rn(-118, 118);
      if (Math.hypot(px - cx, pz - cz) < 28 || Math.abs(px - cx) < 12 || Math.abs(pz - cz) < 12 || nearRing(px, pz)) continue;
      for (let tier = 0; tier < 3; tier++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(3.2 - tier * 0.75, 4.2 - tier * 0.5, 8), pineMat);
        cone.position.set(px, 2.2 + tier * 2.2, pz); cone.castShadow = false; scene.add(cone);
      }
    }
    const lb = makeSignLabelMesh('BUZALTI ALP KASABASI', 15, 2.8, '#0c4a6e', '#e0f2fe', '#38bdf8');
    lb.position.set(cx, 12, cz); lb.rotation.y = Math.PI / 2; scene.add(lb);
  }

  // === 4. SİSDAĞ: JAPON PAGODALAR, KIRMIZI TORİİ & KİRAZ ÇİÇEKLERİ ===
  {
    const cx = 0, cz = 960;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(290, 290), new THREE.MeshStandardMaterial({ color: 0x6f9e6b, roughness: 0.9 }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(cx, 0.03, cz); pad.receiveShadow = true; scene.add(pad);
    addCityRoads(cx, cz);

    const vermilion = new THREE.MeshStandardMaterial({ color: 0xc81d25, roughness: 0.42 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xf7eee3, roughness: 0.78 });
    const tileDark = new THREE.MeshStandardMaterial({ color: 0x262e3d, roughness: 0.52, metalness: 0.25 });

    // Torii kapısı
    [-9.5, 9.5].forEach(ox => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 11.5, 12), vermilion);
      p.position.set(cx + ox, 5.75, cz - 88); p.castShadow = false; scene.add(p);
    });
    const topB = new THREE.Mesh(new THREE.BoxGeometry(26, 1.3, 1.8), vermilion);
    topB.position.set(cx, 11.6, cz - 88); scene.add(topB);
    const subB = new THREE.Mesh(new THREE.BoxGeometry(22, 0.85, 1.2), vermilion);
    subB.position.set(cx, 9.4, cz - 88); scene.add(subB);

    // Çok katlı pagodalar
    for (const bx0 of [-96, -34, 34, 96]) {
      for (const bz0 of [-96, -34, 34, 96]) {
        if ((Math.abs(bx0) < 40 && Math.abs(bz0) < 40) || nearRing(cx + bx0, cz + bz0)) continue;
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(14, 6.5, 14), cream);
        b1.position.set(cx + bx0, 3.25, cz + bz0); b1.castShadow = false; scene.add(b1);
        const r1 = new THREE.Mesh(new THREE.ConeGeometry(13.5, 2.2, 4).rotateY(Math.PI / 4), tileDark);
        r1.position.set(cx + bx0, 7.6, cz + bz0); scene.add(r1);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.2, 9.6), cream);
        b2.position.set(cx + bx0, 10.6, cz + bz0); scene.add(b2);
        const r2 = new THREE.Mesh(new THREE.ConeGeometry(9.8, 2.0, 4).rotateY(Math.PI / 4), vermilion);
        r2.position.set(cx + bx0, 14.2, cz + bz0); scene.add(r2);
        col.addBox(cx + bx0, cz + bz0, 14, 14);
      }
    }
    // Kiraz çiçeği (Sakura) ağaçları
    const sakuraMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.8 });
    for (let i = 0; i < 28; i++) {
      const px = cx + rn(-116, 116), pz = cz + rn(-116, 116);
      if (Math.hypot(px - cx, pz - cz) < 28 || Math.abs(px - cx) < 12 || Math.abs(pz - cz) < 12 || nearRing(px, pz)) continue;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 4.4, 8), new THREE.MeshStandardMaterial({ map: textures.bark, roughness: 0.92 }));
      tr.position.set(px, 2.2, pz); scene.add(tr);
      const bl = new THREE.Mesh(new THREE.DodecahedronGeometry(3.1, 1), sakuraMat);
      bl.scale.set(1.2, 0.72, 1.1); bl.position.set(px, 5.4, pz); bl.castShadow = false; scene.add(bl);
    }
    const lb = makeSignLabelMesh('SİSDAĞ SAKURA', 14, 2.8, '#881337', '#fce7f3', '#f472b6');
    lb.position.set(cx, 12, cz); scene.add(lb);
  }
}
