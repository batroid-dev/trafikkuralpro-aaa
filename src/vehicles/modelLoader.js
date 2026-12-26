import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildSculptedVehicle } from './carBuilder.js';
import { VEH_SPECS } from './specs.js';

// Yerel mevcut GLB dosyaları (404 konsol spam'ini önlemek için açık manifest)
// Kullanıcı kendi .glb dosyasını public/assets/models/<vehKey>.glb olarak ekleyip buraya yazabilir.
export const MODEL_MANIFEST = {
  porsche: './assets/models/ferrari.glb'
};

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('./assets/draco/');
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

const glbTemplateCache = new Map();

function loadGLB(url) {
  if (glbTemplateCache.has(url)) return glbTemplateCache.get(url);
  const p = new Promise((resolve, reject) => {
    gltfLoader.load(url, gltf => resolve(gltf.scene), undefined, reject);
  });
  glbTemplateCache.set(url, p);
  return p;
}

/**
 * Hibrit araç oluşturucu:
 * - Önce hızlı ve eksiksiz sculpted 3D aracı oluşturur (kokpit, çarpışma, fizik, ışıklar hazır).
 * - Eğer MODEL_MANIFEST içinde ilgili araç için yerel .glb varsa arka planda yükler,
 *   otomatik ölçekler ve gövde/tekerlek görselini fotorealistik GLB modelle yükseltir!
 */
export function createHybridVehicle(specKey, colorOverride, textures, onUpgrade = null) {
  const car = buildSculptedVehicle(specKey, colorOverride, textures);
  const spec = VEH_SPECS[specKey] || VEH_SPECS.togg;
  const glbUrl = MODEL_MANIFEST[specKey];

  if (glbUrl) {
    loadGLB(glbUrl)
      .then(template => {
        const model = template.clone(true);
        // Ferrari GLB yönü: Three.js official ferrari.glb -Z yönüne bakar; +Z yönüne döndür
        model.rotation.y = Math.PI;
        model.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetLen = 4.58;
        const scale = targetLen / Math.max(0.5, size.z);
        model.scale.setScalar(scale);

        // Tekrar sınır kutusu alıp tekerleklerin y=0'a tam basmasını sağla
        model.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        box2.getCenter(center);
        model.position.set(-center.x, -box2.min.y, -center.z);

        // Boya rengini ve gölgeleri uygula
        const glbWheels = [];
        model.traverse(child => {
          if (child.isMesh) {
            child.castShadow = child.name === 'body';
            child.receiveShadow = child.name === 'body';
            if (child.name === 'body' && child.material?.isMeshPhysicalMaterial) {
              child.material = child.material.clone();
              child.material.color.setHex(colorOverride ?? spec.col);
              child.material.clearcoat = 1.0;
              child.material.clearcoatRoughness = 0.04;
              child.material.metalness = 0.85;
              child.material.roughness = 0.14;
            }
            if (child.name === 'glass') {
              // transmission > 0 tüm sahneyi her karede 2. kez render ederek FPS'i yarıya düşürür!
              child.material = new THREE.MeshPhysicalMaterial({
                color: 0x0f2538,
                metalness: 0.35,
                roughness: 0.04,
                clearcoat: 1.0,
                clearcoatRoughness: 0.03,
                transparent: true,
                opacity: 0.48,
                envMapIntensity: 2.0
              });
            }
          }
          if (/^wheel_(fl|fr|rl|rr)$/.test(child.name)) {
            glbWheels.push({ g: child, front: child.name.includes('_f') });
          }
        });

        // Eski sculpted gövdeyi ve tekerlekleri gizle (kokpit/far spot/çarpışma/ayna referanslarını koru!)
        const bodyTilt = car.userData.bodyTilt;
        if (bodyTilt) {
          bodyTilt.children.forEach(ch => {
            if (ch !== car.userData.dmgSmoke) ch.visible = false;
          });
          bodyTilt.add(model);
        }
        car.userData.wheels.forEach(w => { w.g.visible = false; });
        if (glbWheels.length > 0) {
          car.userData.wheels = glbWheels;
        }
        car.userData.isGLB = true;
        car.userData.camCockpitY = 1.04;
        car.userData.camCockpitZ = -0.15;

        if (onUpgrade) onUpgrade(car);
      })
      .catch(err => {
        console.warn(`GLB yüklenemedi (${specKey}), sculpted 3D model kullanılıyor:`, err);
      });
  }

  return car;
}
