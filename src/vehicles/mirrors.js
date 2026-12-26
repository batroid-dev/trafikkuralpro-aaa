import * as THREE from 'three';
import { state } from '../core/state.js';

/**
 * Gerçek zamanlı RenderTarget dikiz aynası + yan aynalar.
 * - Dengeli AAA ve Ultra modda (ve sadece kokpit kamerasında) çalışır.
 * - Her 2 karede bir güncellenir (~30 Hz) -> FPS dostu.
 * - Hızlı / Mobil / VR modda yüksek yansımalı envMap ayna olarak kalır.
 */
export function createMirrorSystem(renderer, scene) {
  const rtRear = new THREE.WebGLRenderTarget(160, 64, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true
  });
  const rtLeft = new THREE.WebGLRenderTarget(96, 64, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true
  });
  const rtRight = new THREE.WebGLRenderTarget(96, 64, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true
  });

  const camRear = new THREE.PerspectiveCamera(58, 160 / 64, 0.3, 180);
  const camLeft = new THREE.PerspectiveCamera(52, 96 / 64, 0.3, 140);
  const camRight = new THREE.PerspectiveCamera(52, 96 / 64, 0.3, 140);

  let frameCounter = 0;
  let boundCar = null;
  const worldPos = new THREE.Vector3();
  const lookAtPos = new THREE.Vector3();

  const rearMat = new THREE.MeshBasicMaterial({ map: rtRear.texture, toneMapped: false });
  const leftMat = new THREE.MeshBasicMaterial({ map: rtLeft.texture, toneMapped: false });
  const rightMat = new THREE.MeshBasicMaterial({ map: rtRight.texture, toneMapped: false });

  function update(car) {
    if (!car || !car.userData?.mirrorMeshes) return;
    const enabled = state.GFX >= 1 && !state.MOB && !renderer.xr.isPresenting && state.camMode === 1 && state.st === 'play';
    if (!enabled) return;

    const stride = state.GFX === 2 ? 3 : 4;
    if (++frameCounter % stride !== 0) return;

    const mm = car.userData.mirrorMeshes;
    if (boundCar !== car) {
      boundCar = car;
      if (mm.rear) {
        mm.rear.material = rearMat;
        mm.rear.scale.x = -1; // Ayna yatay çevirme
      }
      if (mm.left) {
        mm.left.material = leftMat;
        mm.left.scale.x = -1;
      }
      if (mm.right) {
        mm.right.material = rightMat;
        mm.right.scale.x = -1;
      }
    }

    const prevTarget = renderer.getRenderTarget();
    const prevAutoUpdate = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;

    const prevVisRear = mm.rear?.visible;
    const prevVisLeft = mm.left?.visible;
    const prevVisRight = mm.right?.visible;
    if (mm.rear) mm.rear.visible = false;
    if (mm.left) mm.left.visible = false;
    if (mm.right) mm.right.visible = false;

    car.updateMatrixWorld(true);

    // Arka dikiz aynası kamerası
    if (mm.rear) {
      worldPos.set(0, 1.32, -0.8).applyMatrix4(car.matrixWorld);
      lookAtPos.set(0, 1.12, -30).applyMatrix4(car.matrixWorld);
      camRear.position.copy(worldPos);
      camRear.lookAt(lookAtPos);
      renderer.setRenderTarget(rtRear);
      renderer.render(scene, camRear);
    }

    // Ultra modda sol & sağ yan aynalar da canlı güncellenir
    if (state.GFX === 2) {
      if (mm.left) {
        worldPos.set(1.06, 1.05, 0.35).applyMatrix4(car.matrixWorld);
        lookAtPos.set(2.4, 0.9, -22).applyMatrix4(car.matrixWorld);
        camLeft.position.copy(worldPos);
        camLeft.lookAt(lookAtPos);
        renderer.setRenderTarget(rtLeft);
        renderer.render(scene, camLeft);
      }
      if (mm.right) {
        worldPos.set(-1.06, 1.05, 0.35).applyMatrix4(car.matrixWorld);
        lookAtPos.set(-2.4, 0.9, -22).applyMatrix4(car.matrixWorld);
        camRight.position.copy(worldPos);
        camRight.lookAt(lookAtPos);
        renderer.setRenderTarget(rtRight);
        renderer.render(scene, camRight);
      }
    }

    if (mm.rear) mm.rear.visible = prevVisRear;
    if (mm.left) mm.left.visible = prevVisLeft;
    if (mm.right) mm.right.visible = prevVisRight;

    renderer.setRenderTarget(prevTarget);
    renderer.shadowMap.autoUpdate = prevAutoUpdate;
  }

  return { update };
}
