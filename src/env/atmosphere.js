import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { state } from '../core/state.js';

export function createAtmosphereSystem(renderer, scene, rig) {
  // === 1. FİZİKSEL RAYLEIGH / MIE GÖKYÜZÜ ===
  const sky = new Sky();
  sky.scale.setScalar(4000);
  scene.add(sky);

  const skyUniforms = sky.material.uniforms;
  skyUniforms.turbidity.value = 6.5;
  skyUniforms.rayleigh.value = 2.0;
  skyUniforms.mieCoefficient.value = 0.005;
  skyUniforms.mieDirectionalG.value = 0.82;

  const sunVec = new THREE.Vector3();

  // === 2. ÇOK KATMANLI GLSL HAREKETLİ BULUT KUBBESİ ===
  const cloudGeo = new THREE.SphereGeometry(1850, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const cloudUniforms = {
    uTime: { value: 0 },
    uCloudColor: { value: new THREE.Color(0xffffff) },
    uShadeColor: { value: new THREE.Color(0x94a3b8) },
    uSunColor: { value: new THREE.Color(0xffe7b8) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.7).normalize() },
    uOpacity: { value: 0.72 },
    uCoverage: { value: 0.48 }
  };
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uCloudColor;
      uniform vec3 uShadeColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uOpacity;
      uniform float uCoverage;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p = rot * p * 2.05 + vec2(1.7, 9.2);
          a *= 0.48;
        }
        return v;
      }
      void main() {
        vec3 d = normalize(vWorldPos);
        if (d.y < 0.02) discard;
        vec2 uv = d.xz / (d.y + 0.14);
        vec2 drift = vec2(uTime * 0.011, uTime * 0.004);
        float n = fbm(uv * 1.15 + drift);
        float cirrus = smoothstep(0.56, 0.90, fbm(uv * vec2(0.75, 2.2) - drift * 0.5)) * 0.28;
        float density = smoothstep(uCoverage, uCoverage + 0.30, n);
        float horizonFade = smoothstep(0.02, 0.22, d.y);
        float cosSun = max(dot(d, normalize(uSunDir)), 0.0);
        float sunGlow = pow(cosSun, 8.0);
        float silverLining = pow(cosSun, 24.0) * (1.0 - smoothstep(0.3, 0.75, density));
        float shade = smoothstep(0.22, 0.84, n);
        vec3 col = mix(uShadeColor, uCloudColor, shade);
        col += uSunColor * (sunGlow * (0.48 + 0.4 * (1.0 - shade)) + silverLining * 0.85);
        float alpha = clamp(density + cirrus, 0.0, 1.0) * horizonFade * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const clouds = new THREE.Mesh(cloudGeo, cloudMat);
  clouds.frustumCulled = false;
  scene.add(clouds);

  // === 3. YILDIZLAR & AY ===
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const b = 0.12 + Math.random() * 1.38;
    const r = 1900;
    starPos[i * 3] = Math.cos(a) * Math.cos(b) * r;
    starPos[i * 3 + 1] = Math.sin(b) * r;
    starPos[i * 3 + 2] = Math.sin(a) * Math.cos(b) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xeef6ff, size: 2.8, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 })
  );
  stars.visible = false;
  stars.frustumCulled = false;
  scene.add(stars);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(28, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
  );
  moon.visible = false;
  scene.add(moon);

  // === 4. IŞIKLANDIRMA ===
  const ambLight = new THREE.AmbientLight(0xcfe4ff, 0.25);
  const hemi = new THREE.HemisphereLight(0xdff3ff, 0x4b5542, 0.9);
  const sun = new THREE.DirectionalLight(0xfff1d2, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -88, right: 88, top: 88, bottom: -88, near: 2, far: 360 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00028;
  sun.shadow.normalBias = 0.045;
  scene.add(ambLight, hemi, sun, sun.target);

  // Dinamik sokak lambası ışık havuzu
  const LAMP_POS = [];
  const POOL_LIGHTS = Array.from({ length: 4 }, () => {
    const pl = new THREE.PointLight(0xffcf86, 0, 38, 1.5);
    scene.add(pl);
    return pl;
  });

  // === 5. YAĞMUR ÇİZGİLERİ ===
  const rainCount = 560;
  const rainPos = new Float32Array(rainCount * 6);
  const rainSeeds = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 44;
    const ry = Math.random() * 18;
    const rz = (Math.random() - 0.5) * 44;
    rainSeeds[i * 3] = rx;
    rainSeeds[i * 3 + 1] = ry;
    rainSeeds[i * 3 + 2] = rz;
    rainPos[i * 6] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx + 0.08;
    rainPos[i * 6 + 4] = ry - 0.9;
    rainPos[i * 6 + 5] = rz;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: 0xbce3ff, transparent: true, opacity: 0.45 })
  );
  rain.frustumCulled = false;
  rain.visible = false;
  rig.add(rain);

  // === 6. FİZİKSEL SKY TABANLI HDR PMREM IBL (Sıfır ağ hatası, canlı gün döngüsü uyumlu!) ===
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(120);
  envScene.add(envSky);

  const envGround = new THREE.Mesh(
    new THREE.SphereGeometry(100, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0x3b424c, side: THREE.BackSide })
  );
  envScene.add(envGround);

  // Araba clearcoat ve camlarda keskin yansıma için parlak ufuk/stüdyo panelleri
  const keyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 14),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  keyPanel.position.set(0, 42, 46);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 10),
    new THREE.MeshBasicMaterial({ color: 0x93c5fd, side: THREE.DoubleSide })
  );
  rimPanel.position.set(-48, 22, -26);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  let currentEnvRT = null;
  let lastEnvKey = '';

  function rebuildEnvMap(isNight, isSunset, force = false) {
    const key = `${Math.round(sunVec.y * 20)}_${isNight ? 'n' : isSunset ? 's' : 'd'}`;
    if (!force && key === lastEnvKey) return;
    lastEnvKey = key;

    const esu = envSky.material.uniforms;
    esu.turbidity.value = skyUniforms.turbidity.value;
    esu.rayleigh.value = skyUniforms.rayleigh.value;
    esu.mieCoefficient.value = skyUniforms.mieCoefficient.value;
    esu.mieDirectionalG.value = skyUniforms.mieDirectionalG.value;
    esu.sunPosition.value.copy(sunVec);

    envGround.material.color.set(isNight ? 0x101828 : isSunset ? 0x423834 : 0x465244);
    keyPanel.material.color.set(isNight ? 0x60a5fa : isSunset ? 0xffd2a0 : 0xfff8eb);
    rimPanel.material.color.set(isNight ? 0x0ea5e9 : isSunset ? 0xc084fc : 0xbbe0ff);

    const nextRT = pmrem.fromScene(envScene, 0.025);
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = nextRT;
    scene.environment = nextRT.texture;
  }

  let materialsRef = { roads: [], emissiveBuildings: [] };
  let oceanUniformsRef = null;
  let lastLampTick = 0;

  function applyAtmosphere(mode = state.D, customHour = null) {
    state.D = mode;
    let elevDeg, azimDeg;
    if (customHour !== null) {
      const h = ((customHour % 24) + 24) % 24;
      elevDeg = Math.sin(((h - 6) / 12) * Math.PI) * 58;
      azimDeg = -135 + (h / 24) * 360;
    } else if (mode === 0) {
      elevDeg = 46; azimDeg = -140; state.timeOfDay = 13.5;
    } else if (mode === 1) {
      elevDeg = 8.5; azimDeg = -126; state.timeOfDay = 17.8;
    } else {
      elevDeg = -14; azimDeg = -120; state.timeOfDay = 22.5;
    }

    const isNight = elevDeg < -2;
    const isSunset = elevDeg >= -2 && elevDeg < 16;

    const phi = THREE.MathUtils.degToRad(90 - Math.max(-4, elevDeg));
    const theta = THREE.MathUtils.degToRad(azimDeg);
    sunVec.setFromSphericalCoords(1, phi, theta);
    skyUniforms.sunPosition.value.copy(sunVec);
    cloudUniforms.uSunDir.value.copy(sunVec);

    if (isNight) {
      skyUniforms.turbidity.value = 3.0;
      skyUniforms.rayleigh.value = 0.25;
      skyUniforms.mieCoefficient.value = 0.002;
      cloudUniforms.uCloudColor.value.set(0x283856);
      cloudUniforms.uShadeColor.value.set(0x0b1222);
      cloudUniforms.uSunColor.value.set(0x38bdf8);
      cloudUniforms.uOpacity.value = 0.78;
      cloudUniforms.uCoverage.value = 0.36;
      scene.fog = new THREE.FogExp2(0x081020, 0.0020);
      scene.background = new THREE.Color(0x060d1c);
      ambLight.intensity = 0.20;
      hemi.color.set(0x385888); hemi.groundColor.set(0x131822); hemi.intensity = 0.58;
      sun.color.set(0x9bc4ff); sun.intensity = 0.52;
      renderer.toneMappingExposure = 0.96;
    } else if (isSunset) {
      skyUniforms.turbidity.value = 7.5;
      skyUniforms.rayleigh.value = 2.6;
      skyUniforms.mieCoefficient.value = 0.008;
      cloudUniforms.uCloudColor.value.set(0xffc994);
      cloudUniforms.uShadeColor.value.set(0x4b4266);
      cloudUniforms.uSunColor.value.set(0xff8a3d);
      cloudUniforms.uOpacity.value = 0.72;
      cloudUniforms.uCoverage.value = 0.45;
      scene.fog = new THREE.FogExp2(0xc48b6b, 0.00056);
      scene.background = new THREE.Color(0x7d5856);
      ambLight.intensity = 0.22;
      hemi.color.set(0xffd0a0); hemi.groundColor.set(0x3f3734); hemi.intensity = 0.72;
      sun.color.set(0xffb870); sun.intensity = 1.68;
      renderer.toneMappingExposure = 0.88;
    } else {
      skyUniforms.turbidity.value = 3.2;
      skyUniforms.rayleigh.value = 1.6;
      skyUniforms.mieCoefficient.value = 0.003;
      cloudUniforms.uCloudColor.value.set(0xffffff);
      cloudUniforms.uShadeColor.value.set(0x88a2be);
      cloudUniforms.uSunColor.value.set(0xfff4d6);
      cloudUniforms.uOpacity.value = 0.64;
      cloudUniforms.uCoverage.value = 0.52;
      scene.fog = new THREE.FogExp2(0xaed0f0, 0.00042);
      scene.background = new THREE.Color(0x60a5fa);
      ambLight.intensity = 0.24;
      hemi.color.set(0xdbeeff); hemi.groundColor.set(0x4f5f40); hemi.intensity = 0.82;
      sun.color.set(0xfff4df); sun.intensity = 1.95;
      renderer.toneMappingExposure = 0.86;
    }

    stars.visible = isNight;
    moon.visible = isNight;
    rain.visible = mode === 2;
    const rainLens = document.getElementById('rain-lens');
    if (rainLens) rainLens.classList.toggle('active', mode === 2 && state.st === 'play' && !!state.riding && state.camMode === 1);

    // Yol ıslaklık / yansıma haritaları
    materialsRef.roads.forEach(mat => {
      if (mode === 2) {
        if (materialsRef.wetRough) mat.roughnessMap = materialsRef.wetRough;
        mat.normalScale.set(0.36, 0.36);
        mat.roughness = 0.30;
        mat.metalness = 0.28;
        mat.envMapIntensity = 1.9;
      } else if (mode === 1) {
        if (materialsRef.dryRough) mat.roughnessMap = materialsRef.dryRough;
        mat.normalScale.set(0.16, 0.16);
        mat.roughness = 0.84;
        mat.metalness = 0.04;
        mat.envMapIntensity = 1.05;
      } else {
        if (materialsRef.dryRough) mat.roughnessMap = materialsRef.dryRough;
        mat.normalScale.set(0.16, 0.16);
        mat.roughness = 0.88;
        mat.metalness = 0.03;
        mat.envMapIntensity = 0.95;
      }
      mat.needsUpdate = true;
    });

    materialsRef.emissiveBuildings.forEach(mat => {
      mat.emissive.set(isNight ? 0xffffff : isSunset ? 0xffe4b5 : 0x000000);
      mat.emissiveIntensity = isNight ? 1.15 : isSunset ? 0.38 : 0.0;
    });

    if (oceanUniformsRef) {
      oceanUniformsRef.uSunDir.value.copy(sunVec);
      oceanUniformsRef.uSunColor.value.copy(sun.color);
      oceanUniformsRef.uDeepColor.value.set(isNight ? 0x021226 : isSunset ? 0x043252 : 0x03406c);
      oceanUniformsRef.uShallowColor.value.set(isNight ? 0x09314a : isSunset ? 0x0e6e87 : 0x0b7fa3);
      if (scene.fog) {
        oceanUniformsRef.uFogColor.value.copy(scene.fog.color);
        oceanUniformsRef.uFogDensity.value = scene.fog.density;
      }
    }

    const hudBtn = document.getElementById('btn-hud-time');
    if (hudBtn) hudBtn.textContent = ['☀️ Gündüz', '🌅 Gün Batımı', '🌧️ Gece'][mode];
    rebuildEnvMap(isNight, isSunset);
    renderer.shadowMap.needsUpdate = true;
  }

  function update(dt, focusX, focusZ, isMenu) {
    cloudUniforms.uTime.value += dt;

    if (state.dayCycle && !isMenu) {
      state.timeOfDay = (state.timeOfDay + dt * 0.25) % 24;
      const modeGuess = state.timeOfDay < 6.2 || state.timeOfDay > 19.6 ? 2 : state.timeOfDay > 16.4 || state.timeOfDay < 8.2 ? 1 : 0;
      applyAtmosphere(modeGuess, state.timeOfDay);
    }

    const sx = Math.round(focusX / 2) * 2;
    const sz = Math.round(focusZ / 2) * 2;
    const sunDist = 140;
    sun.position.set(sx + sunVec.x * sunDist, Math.max(24, sunVec.y * sunDist), sz + sunVec.z * sunDist);
    sun.target.position.set(sx, 0, sz);

    clouds.position.set(focusX, 0, focusZ);
    stars.position.set(focusX, 0, focusZ);
    moon.position.set(focusX - 650, 520, focusZ - 900);

    // Yağmur animasyonu (rüzgar eğimli + gece fırtınasında gerçekçi şimşek parlaması)
    if (rain.visible && !isMenu) {
      const windX = 0.28 + Math.sin(state.gt * 0.9) * 0.14;
      const attr = rainGeo.attributes.position;
      const arr = attr.array;
      for (let i = 0; i < rainCount; i++) {
        rainSeeds[i * 3 + 1] -= 28 * dt;
        if (rainSeeds[i * 3 + 1] < 0) {
          rainSeeds[i * 3 + 1] = 17 + Math.random() * 2;
        }
        const rx = rainSeeds[i * 3];
        const ry = rainSeeds[i * 3 + 1];
        const rz = rainSeeds[i * 3 + 2];
        arr[i * 6] = rx;
        arr[i * 6 + 1] = ry;
        arr[i * 6 + 2] = rz;
        arr[i * 6 + 3] = rx + windX;
        arr[i * 6 + 4] = ry - 1.25;
        arr[i * 6 + 5] = rz + 0.08;
      }
      attr.needsUpdate = true;

      if (state.D === 2) {
        const bolt = Math.sin(state.gt * 0.43) > 0.994 && Math.sin(state.gt * 28) > 0.2;
        ambLight.intensity = bolt ? 1.55 : 0.22;
        hemi.intensity = bolt ? 2.1 : 0.42;
      }
    }

    // Dinamik sokak lambaları
    if (state.D >= 1 && LAMP_POS.length > 0 && (lastLampTick += dt) > 0.25) {
      lastLampTick = 0;
      const near = LAMP_POS
        .map(([lx, lz]) => ({ lx, lz, d: (lx - focusX) ** 2 + (lz - focusZ) ** 2 }))
        .sort((a, b) => a.d - b.d);
      const inten = state.D === 2 ? 14.0 : 4.0;
      for (let i = 0; i < POOL_LIGHTS.length; i++) {
        if (near[i] && near[i].d < 3800) {
          POOL_LIGHTS[i].position.set(near[i].lx, 6.2, near[i].lz);
          POOL_LIGHTS[i].intensity = inten;
        } else {
          POOL_LIGHTS[i].intensity = 0;
        }
      }
    } else if (state.D === 0) {
      for (let i = 0; i < POOL_LIGHTS.length; i++) POOL_LIGHTS[i].intensity = 0;
    }
  }

  return {
    sky,
    sun,
    hemi,
    ambLight,
    rain,
    LAMP_POS,
    POOL_LIGHTS,
    applyAtmosphere,
    update,
    registerMaterials: (roads, emissiveBuildings, dryRough = null, wetRough = null) => {
      materialsRef = { roads, emissiveBuildings, dryRough, wetRough };
    },
    bindOceanUniforms: u => { oceanUniformsRef = u; }
  };
}
