import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { state, GFX_NAMES, GFX_SHORT } from './state.js';

export function createRendererSystem(container) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    stencil: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.90;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.08, 2200);
  const rig = new THREE.Group();
  rig.add(camera);
  scene.add(rig);
  camera.position.set(0, 1.58, 0);

  // Post-processing pipeline (Balanced AAA: Bloom + Output, Ultra: SSAO + Bloom + Output)
  let composer = null;
  let bloomPass = null;
  let ssaoPass = null;
  let outputPass = null;

  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(256, Math.floor(window.innerWidth / 2)), Math.max(256, Math.floor(window.innerHeight / 2))),
      0.13,
      0.35,
      0.98
    );
    composer.addPass(bloomPass);

    outputPass = new OutputPass();
    composer.addPass(outputPass);
  } catch (err) {
    console.warn('Post-processing disabled, falling back to direct render:', err);
    composer = null;
  }

  function ensureSSAO() {
    if (ssaoPass || !composer) return;
    try {
      ssaoPass = new SSAOPass(
        scene,
        camera,
        Math.max(256, Math.floor(window.innerWidth / 2)),
        Math.max(256, Math.floor(window.innerHeight / 2))
      );
      ssaoPass.kernelRadius = 10;
      ssaoPass.minDistance = 0.004;
      ssaoPass.maxDistance = 0.12;
      composer.insertPass(ssaoPass, 1);
    } catch (e) {
      ssaoPass = null;
    }
  }

  let sunLightRef = null;
  function bindSunLight(sun) {
    sunLightRef = sun;
  }

  function applyGraphics(lvl) {
    state.GFX = Math.max(0, Math.min(2, lvl));
    const dpr = window.devicePixelRatio || 1;
    const pr = state.MOB ? 1 : state.GFX === 0 ? 1 : state.GFX === 1 ? Math.min(dpr, 1.2) : Math.min(dpr, 1.5);
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);

    const useShadows = !!state.SH && state.GFX >= 1 && !renderer.xr.isPresenting;
    renderer.shadowMap.enabled = useShadows;

    if (sunLightRef) {
      sunLightRef.castShadow = useShadows;
      const sSize = state.GFX === 2 ? 2048 : 1024;
      if (sunLightRef.shadow.mapSize.x !== sSize) {
        sunLightRef.shadow.mapSize.set(sSize, sSize);
        if (sunLightRef.shadow.map) {
          sunLightRef.shadow.map.dispose();
          sunLightRef.shadow.map = null;
        }
      }
    }
    renderer.shadowMap.needsUpdate = true;

    if (state.GFX === 2) ensureSSAO();
    if (ssaoPass) ssaoPass.enabled = false; // SSAO opsiyonel tutuldu — Ultra'da Bloom+Output akıcı çalışır
    if (bloomPass) {
      bloomPass.enabled = state.GFX === 2;
      bloomPass.strength = state.D === 2 ? 0.28 : 0.16;
    }
    if (composer) {
      composer.setPixelRatio(pr);
      composer.setSize(window.innerWidth, window.innerHeight);
    }

    const menuBtn = document.getElementById('btn-menu-gfx');
    if (menuBtn) {
      menuBtn.textContent = GFX_NAMES[state.GFX];
      menuBtn.classList.toggle('s', state.GFX > 0);
    }
    const hudBtn = document.getElementById('btn-hud-gfx');
    if (hudBtn) hudBtn.textContent = GFX_SHORT[state.GFX];
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(window.innerWidth, window.innerHeight);
    }
  }
  window.addEventListener('resize', resize);

  function render() {
    // Dengeli AAA & Hızlı modlarda doğrudan donanımsal MSAA render -> 11 gereksiz bloom pass kalkar!
    if (state.GFX === 2 && composer && !renderer.xr.isPresenting && !state.MOB) {
      try {
        composer.render();
      } catch (err) {
        console.warn('EffectComposer failed, falling back to direct render:', err);
        window.__composerErr = String(err?.stack || err);
        composer = null;
        renderer.render(scene, camera);
      }
    } else {
      renderer.render(scene, camera);
    }
  }

  return {
    renderer,
    scene,
    camera,
    rig,
    composer,
    bloomPass,
    ssaoPass,
    bindSunLight,
    applyGraphics,
    render,
    resize
  };
}
