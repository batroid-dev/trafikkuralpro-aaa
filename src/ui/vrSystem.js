import * as THREE from 'three';

export function createVRSystem(renderer, rig, camera) {
  const controllers = [0, 1].map(i => {
    const c = renderer.xr.getController(i);
    const rayLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -4)]),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
    );
    rayLine.visible = false;
    c.userData.ray = rayLine;
    c.add(rayLine);
    rig.add(c);
    return c;
  });

  async function enterVR(onSuccess, onError) {
    try {
      if (!navigator.xr) throw new Error('Bu tarayıcıda WebXR desteği bulunamadı.');
      if (!window.isSecureContext) throw new Error('VR için HTTPS bağlantısı gereklidir.');
      const session = await navigator.xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'bounded-floor']
      });
      await renderer.xr.setSession(session);
      if (renderer.xr.setFoveation) renderer.xr.setFoveation(1);
      camera.position.y = 0;
      session.addEventListener('end', () => window.location.reload());
      if (onSuccess) onSuccess();
    } catch (err) {
      if (onError) onError(err.message);
    }
  }

  return { controllers, enterVR };
}
