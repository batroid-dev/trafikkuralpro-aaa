import * as THREE from 'three';
import { makeSignLabelMesh } from '../core/textures.js';
import { createDetailedWheel } from './carBuilder.js';

export function createAmbulance(textures) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.16, metalness: 0.25, clearcoat: 1, envMapIntensity: 1.5 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f2538, roughness: 0.04, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.9 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.85, 3.35), whiteMat);
  box.position.set(0, 1.5, -0.78); box.castShadow = true; g.add(box);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.38, 1.65), whiteMat);
  cab.position.set(0, 1.24, 1.65); cab.castShadow = true; g.add(cab);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.78, 0.95), whiteMat);
  hood.position.set(0, 0.92, 2.38); hood.rotation.x = 0.12; g.add(hood);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.26, 4.3), redMat);
  stripe.position.set(0, 1.05, -0.3); g.add(stripe);

  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 0.68), glassMat);
  ws.position.set(0, 1.62, 2.48); ws.rotation.x = -0.32; g.add(ws);

  const lbl = makeSignLabelMesh('112 AMBULANS', 2.4, 0.5, '#dc2626', '#ffffff');
  lbl.position.set(1.11, 1.68, -0.75); lbl.rotation.y = Math.PI / 2; g.add(lbl);
  const lbl2 = lbl.clone(); lbl2.position.x = -1.11; lbl2.rotation.y = -Math.PI / 2; g.add(lbl2);

  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 0.34), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  barBase.position.set(0, 2.46, 0.45); g.add(barBase);
  const lightL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.28), new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x2563eb, emissiveIntensity: 2.2, toneMapped: false }));
  lightL.position.set(-0.34, 2.52, 0.45); g.add(lightL);
  const lightR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.28), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.2, toneMapped: false }));
  lightR.position.set(0.34, 2.52, 0.45); g.add(lightR);

  [[-0.98, 1.9], [0.98, 1.9], [-0.98, -1.35], [0.98, -1.35]].forEach(([x, z]) => {
    const w = createDetailedWheel(0.4, 0.26, textures, 0x64748b, 6);
    w.position.set(x, 0.4, z); g.add(w);
  });

  g.userData = { lightL, lightR };
  return g;
}

export function createFireTruck(textures) {
  const g = new THREE.Group();
  const redPaint = new THREE.MeshPhysicalMaterial({ color: 0xc81d25, roughness: 0.18, metalness: 0.45, clearcoat: 1, envMapIntensity: 1.5 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.26, metalness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.6 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0f2538, roughness: 0.04, clearcoat: 1 });

  // Şasi & Ekipman Kasası
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.72, 5.2), redPaint);
  body.position.set(0, 1.48, -0.6); body.castShadow = true; g.add(body);
  // Panjur dolap kapakları
  [-1.23, 1.23].forEach(side => {
    [-1.9, -0.6, 0.7].forEach(z => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.15, 1.05), silver);
      door.position.set(side, 1.32, z); g.add(door);
    });
  });

  // Kabin
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.78, 2.0), redPaint);
  cab.position.set(0, 1.52, 2.85); cab.castShadow = true; g.add(cab);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 0.74), glass);
  ws.position.set(0, 1.85, 3.86); g.add(ws);

  // Uzayan Çelik Merdiven
  const ladder = new THREE.Group();
  ladder.position.set(0, 2.55, -0.5);
  [-0.36, 0.36].forEach(x => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 5.2), silver);
    rail.position.x = x; ladder.add(rail);
  });
  for (let z = -2.3; z <= 2.3; z += 0.45) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.06), silver);
    rung.position.z = z; ladder.add(rung);
  }
  g.add(ladder);

  // Siren barı
  const siren = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.36), new THREE.MeshStandardMaterial({ color: 0xff1e2d, emissive: 0xff1e2d, emissiveIntensity: 2.5, toneMapped: false }));
  siren.position.set(0, 2.52, 2.95); g.add(siren);

  // Ön tampon & tekerlekler
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.34, 0.32), dark);
  bumper.position.set(0, 0.62, 3.82); g.add(bumper);
  [[-1.14, 2.65], [1.14, 2.65], [-1.14, -1.1], [1.14, -1.1], [-1.14, -2.25], [1.14, -2.25]].forEach(([x, z]) => {
    const w = createDetailedWheel(0.46, 0.3, textures, 0x334155, 8);
    w.position.set(x, 0.46, z); g.add(w);
  });

  const lbl = makeSignLabelMesh('112 İTFAİYE', 2.8, 0.55, '#991b1b', '#ffffff');
  lbl.position.set(1.24, 2.08, -0.6); lbl.rotation.y = Math.PI / 2; g.add(lbl);
  const lbl2 = lbl.clone(); lbl2.position.x = -1.24; lbl2.rotation.y = -Math.PI / 2; g.add(lbl2);

  g.userData = { l: siren, ladder };
  return g;
}

export function createAirplane(textures) {
  const g = new THREE.Group();
  g.rotation.order = 'YXZ';

  const white = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.14, metalness: 0.42, clearcoat: 1, envMapIntensity: 1.7 });
  const blue = new THREE.MeshPhysicalMaterial({ color: 0x0369a1, roughness: 0.18, metalness: 0.55, clearcoat: 1 });
  const red = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.18, metalness: 0.45, clearcoat: 1 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.25, metalness: 0.9 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0f2538, roughness: 0.03, clearcoat: 1, envMapIntensity: 2.1, transparent: true, opacity: 0.72 });

  // Aerodinamik gövde
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.78, 9.2, 24).rotateX(Math.PI / 2), white);
  fuse.position.set(0, 1.75, 0); fuse.castShadow = true; g.add(fuse);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.80, 7.6, 24).rotateX(Math.PI / 2), blue);
  stripe.position.set(0, 1.72, -0.2); stripe.scale.set(1.01, 0.22, 1); g.add(stripe);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.95, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), red);
  nose.scale.set(1, 1, 2.3); nose.position.set(0, 1.75, 4.58); g.add(nose);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.92, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  canopy.scale.set(0.92, 0.78, 2.1); canopy.position.set(0, 2.24, 1.55); g.add(canopy);

  // Ok açılı kanatlar + wingletler
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 1.6); wingShape.lineTo(6.8, -0.7); wingShape.lineTo(6.8, -1.5); wingShape.lineTo(0, -0.8); wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  wingGeo.rotateX(Math.PI / 2);
  const wR = new THREE.Mesh(wingGeo, white); wR.position.set(0, 1.65, 0.6); wR.castShadow = true; g.add(wR);
  const wL = wR.clone(); wL.scale.x = -1; g.add(wL);

  [-6.8, 6.8].forEach(wx => {
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.85), blue);
    wl.position.set(wx, 2.02, -0.5); wl.rotation.z = wx > 0 ? -0.25 : 0.25; g.add(wl);
  });

  // Kuyruk
  const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.8, 2.0), red);
  tailV.position.set(0, 2.95, -4.1); tailV.rotation.x = -0.25; g.add(tailV);
  const tailH = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.15, 1.25), blue);
  tailH.position.set(0, 1.95, -4.2); g.add(tailH);

  // İkiz Turbofan Jet Motorları
  [-2.6, 2.6].forEach(ex => {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.40, 2.2, 20).rotateX(Math.PI / 2), metal);
    nacelle.position.set(ex, 1.28, 0.45); g.add(nacelle);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 24), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00f5d4, emissiveIntensity: 1.5, toneMapped: false }));
    ring.position.set(ex, 1.28, -0.66); g.add(ring);
  });

  // Dönen ön pervane (jet + hibrit)
  const prop = new THREE.Group();
  prop.position.set(0, 1.75, 6.82);
  prop.add(
    new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.05), metal),
    new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.05), metal)
  );
  g.add(prop);

  // Navigasyon ışıkları
  const navL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xff2244, emissiveIntensity: 2.2 }));
  navL.position.set(-6.9, 2.45, -0.5); g.add(navL);
  const navR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.2 }));
  navR.position.set(6.9, 2.45, -0.5); g.add(navR);

  // İniş takımları
  [[-1.6, 0.8], [1.6, 0.8], [0, 3.8]].forEach(([wx, wz]) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 8), metal);
    strut.position.set(wx, 0.9, wz); g.add(strut);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.9 }));
    wheel.position.set(wx, 0.34, wz); g.add(wheel);
  });

  // Motor arıza duman/alev parçacıkları
  const planeSmoke = [];
  for (let i = 0; i < 8; i++) {
    const sm = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.62, 1),
      new THREE.MeshStandardMaterial({ color: i < 3 ? 0xff5500 : 0x22262e, emissive: i < 3 ? 0xff4400 : 0x000000, emissiveIntensity: i < 3 ? 1.4 : 0, roughness: 0.92 })
    );
    sm.visible = false;
    g.add(sm);
    planeSmoke.push({ m: sm, off: i * 0.42 });
  }

  const cs = new THREE.Mesh(new THREE.PlaneGeometry(13, 10), new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false }));
  cs.rotation.x = -Math.PI / 2; cs.position.y = 0.04; g.add(cs);

  g.userData = { prop, planeSmoke };
  return g;
}

export function createRescueBoat() {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.15, clearcoat: 1 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.28, metalness: 0.18 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0c2438, roughness: 0.05, clearcoat: 1 });

  // V-omurgalı gerçekçi tekne gövdesi
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 5.2);
  hullShape.quadraticCurveTo(1.85, 2.2, 1.85, -4.6);
  hullShape.lineTo(-1.85, -4.6);
  hullShape.quadraticCurveTo(-1.85, 2.2, 0, 5.2);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 1.35, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 });
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true; g.add(hull);

  const fender = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.34, 6.2), orangeMat);
  fender.position.set(0, 0.9, -1.2); g.add(fender);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.65, 3.6), hullMat);
  cabin.position.set(0, 2.05, -0.7); g.add(cabin);
  const ws = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.65, 1.3), glass);
  ws.position.set(0, 2.25, 0.72); g.add(ws);

  const beacon = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.28, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x0088ff, emissive: 0x0088ff, emissiveIntensity: 2.5, toneMapped: false })
  );
  beacon.position.set(0, 3.02, -0.4); g.add(beacon);

  const lbl = makeSignLabelMesh('🛟 SAHİL GÜVENLİK', 4.2, 0.88, '#c2410c', '#ffffff');
  lbl.position.set(0, 2.05, 1.15); g.add(lbl);

  g.userData = { beacon };
  g.visible = false;
  return g;
}
