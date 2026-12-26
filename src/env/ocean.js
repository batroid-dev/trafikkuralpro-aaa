import * as THREE from 'three';

export function createOceanSystem(scene) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.4, 0.25, -0.85).normalize() },
    uSunColor: { value: new THREE.Color(0xffe0b2) },
    uDeepColor: { value: new THREE.Color(0x033860) },
    uShallowColor: { value: new THREE.Color(0x0c7c9f) },
    uFogColor: { value: new THREE.Color(0xd89f7c) },
    uFogDensity: { value: 0.00088 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWaveH;
      void main() {
        vec3 p = position;
        float w1 = sin(p.x * 0.045 + uTime * 1.15) * 0.48;
        float w2 = cos(p.y * 0.055 - uTime * 0.92) * 0.42;
        float w3 = sin((p.x + p.y) * 0.095 + uTime * 1.65) * 0.18;
        p.z += w1 + w2 + w3;
        vWaveH = w1 + w2 + w3;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vWaveH;

      float waveNoise(vec2 p) {
        return sin(p.x * 1.4 + uTime * 1.7) * cos(p.y * 1.2 - uTime * 1.3) * 0.5 +
               sin(p.x * 3.1 - uTime * 2.2) * cos(p.y * 2.8 + uTime * 1.9) * 0.25;
      }

      void main() {
        vec2 uv = vWorldPos.xz * 0.14;
        float eps = 0.08;
        float hC = waveNoise(uv);
        float hX = waveNoise(uv + vec2(eps, 0.0));
        float hZ = waveNoise(uv + vec2(0.0, eps));
        vec3 n = normalize(vec3((hC - hX) * 1.1, 1.0, (hC - hZ) * 1.1));

        vec3 v = normalize(cameraPosition - vWorldPos);
        vec3 s = normalize(uSunDir);
        float fresnel = pow(1.0 - max(dot(v, n), 0.0), 3.6);
        vec3 base = mix(uDeepColor, uShallowColor, clamp(vWaveH * 0.65 + 0.45, 0.0, 1.0));
        vec3 skyRefl = mix(vec3(0.45, 0.68, 0.88), uSunColor, 0.35);
        vec3 col = mix(base, skyRefl, fresnel * 0.72);

        // Güneş specular parıltısı
        vec3 h = normalize(s + v);
        float spec = pow(max(dot(n, h), 0.0), 140.0);
        col += uSunColor * spec * 1.9;

        // Kıyı köpüğü (z ≈ -1355.. -1400)
        float shore = 1.0 - smoothstep(0.0, 48.0, abs(vWorldPos.z + 1372.0));
        float foam = shore * smoothstep(0.08, 0.55, sin(vWorldPos.z * 0.35 + uTime * 2.2 + hC * 3.0) * 0.5 + 0.5);
        col = mix(col, vec3(0.92, 0.97, 1.0), clamp(foam * 0.75 + smoothstep(0.75, 1.1, vWaveH) * 0.35, 0.0, 0.85));

        // Mesafe tabanlı üstel ufuk sisi
        float dist = length(cameraPosition - vWorldPos);
        float fogF = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));

        gl_FragColor = vec4(col, 0.96);
      }
    `
  });

  const geo = new THREE.PlaneGeometry(3800, 2600, 48, 48);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, -0.45, -2640);
  scene.add(mesh);

  // Doğal eğimli kumsal
  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(3800, 64),
    new THREE.MeshStandardMaterial({ color: 0xdec28a, roughness: 0.92, metalness: 0 })
  );
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, 0.01, -1352);
  beach.receiveShadow = true;
  scene.add(beach);

  return {
    mesh,
    uniforms,
    update(dt) {
      uniforms.uTime.value += dt;
    }
  };
}
