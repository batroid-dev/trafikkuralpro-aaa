import * as THREE from 'three';
import { state, GEAR_MAX } from '../core/state.js';
import { isSlippery, isOnPaved } from '../world/cityData.js';

/**
 * Simcade Araç Dinamiği:
 * - Yay-amortisör süspansiyon (virajda gövde yatması / roll, hızlanma-fren burun dalması / pitch)
 * - Ackermann direksiyon & tekerlek dönüşü
 * - Gerçekçi μ sürtünme katsayısı (kuru 0.85, ıslak 0.45, buz 0.30)
 * - Otomatik veya Manuel 6 vites
 * - Lastik izi (skidmark) havuzu + lastik dumanı
 */
export function createVehiclePhysics(scene) {
  // Lastik izi havuzu (InstancedMesh)
  const MAX_SKIDS = 240;
  const skidGeo = new THREE.PlaneGeometry(0.28, 0.95);
  skidGeo.rotateX(-Math.PI / 2);
  const skidMat = new THREE.MeshBasicMaterial({ color: 0x0b0d10, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const skids = new THREE.InstancedMesh(skidGeo, skidMat, MAX_SKIDS);
  skids.frustumCulled = false;
  skids.count = 0;
  scene.add(skids);
  let skidIdx = 0;
  let skidTimer = 0;
  const dm = new THREE.Object3D();

  // Lastik dumanı parçacıkları
  const smokePool = [];
  const smokeGeo = new THREE.IcosahedronGeometry(0.28, 0);
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.95, transparent: true, opacity: 0.42 });
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(smokeGeo, smokeMat.clone());
    m.visible = false;
    scene.add(m);
    smokePool.push({ m, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  let smokeIdx = 0;

  function emitSkidAndSmoke(car, intensity) {
    if (skidTimer > 0) return;
    skidTimer = 0.04;
    const hw = (car.userData.halfW || 0.92) * 0.88;
    const hl = (car.userData.halfL || 1.4) * 0.62;
    const co = Math.cos(car.rotation.y);
    const sn = Math.sin(car.rotation.y);

    [-hw, hw].forEach(lx => {
      const wx = car.position.x + lx * co - hl * sn;
      const wz = car.position.z - lx * sn - hl * co;
      dm.position.set(wx, 0.036, wz);
      dm.rotation.set(0, car.rotation.y, 0);
      dm.scale.set(1, 1, 1);
      dm.updateMatrix();
      skids.setMatrixAt(skidIdx % MAX_SKIDS, dm.matrix);
      skidIdx++;
      skids.count = Math.min(MAX_SKIDS, skidIdx);
      skids.instanceMatrix.needsUpdate = true;

      if (intensity > 0.5) {
        const p = smokePool[smokeIdx++ % smokePool.length];
        p.m.visible = true;
        p.m.position.set(wx, 0.22, wz);
        p.m.scale.setScalar(0.6);
        p.m.material.opacity = 0.36;
        p.vx = (Math.random() - 0.5) * 0.8;
        p.vy = 0.65 + Math.random() * 0.5;
        p.vz = (Math.random() - 0.5) * 0.8;
        p.life = 0.55;
      }
    });
  }

  function updateParticles(dt) {
    skidTimer = Math.max(0, skidTimer - dt);
    for (const p of smokePool) {
      if (p.life > 0) {
        p.life -= dt;
        p.m.position.x += p.vx * dt;
        p.m.position.y += p.vy * dt;
        p.m.position.z += p.vz * dt;
        p.m.scale.addScalar(dt * 1.4);
        p.m.material.opacity = Math.max(0, p.life * 0.6);
        if (p.life <= 0) p.m.visible = false;
      }
    }
  }

  function stepCar(dt, obj, gasInput, brkInput, steerInput, handbrake, col, onWallBounce, onSkidSound) {
    const u = obj.userData;
    const sp = u.spec;
    const paved = isOnPaved(obj.position.x, obj.position.z);
    const slip = isSlippery(obj.position.x, obj.position.z, state.D);
    const muBase = slip ? (state.D === 2 ? 0.45 : 0.30) : (paved ? 0.85 : 0.58);
    const mu = muBase * (sp.grip || 1);

    // Otomatik şanzıman (eğer açıksa)
    const kmhAbs = Math.abs(u.speed) * 3.6;
    if (state.autoTrans && state.engineOn && u.speed >= 0) {
      if (state.gear < 6 && kmhAbs > GEAR_MAX[state.gear] * 0.90) state.gear++;
      else if (state.gear > 1 && kmhAbs < GEAR_MAX[state.gear - 1] * 0.68) state.gear--;
    }

    const gearCapMs = (GEAR_MAX[state.gear] * (sp.maxBoost || 1)) / 3.6;
    const maxV = state.engineOn ? (paved ? gearCapMs : Math.min(gearCapMs, 9.5)) : 0;
    const accelForce = 11.5 * (sp.accel || 1) * (slip ? 0.65 : 1.0);
    const brakeForce = 19.5 * (sp.brake || 1) * (slip ? 0.56 : 1.0);

    const prevV = u.speed;
    if (gasInput > 0 && state.engineOn && (u.fuel ?? 100) > 0) {
      u.speed += accelForce * gasInput * dt;
      if (u.speed > maxV) u.speed -= (u.speed - maxV) * Math.min(1, dt * 4.5);
      u.fuel = Math.max(0, (u.fuel ?? 100) - (sp.ev ? 0.028 : 0.042) * gasInput * dt);
    } else if (brkInput > 0 || handbrake) {
      if (u.speed > 0.3) {
        u.speed = Math.max(0, u.speed - brakeForce * (handbrake ? 1.25 : brkInput) * dt);
      } else if (state.engineOn && !handbrake) {
        u.speed = Math.max(-7.5, u.speed - accelForce * 0.62 * brkInput * dt);
      } else {
        u.speed = 0;
      }
    } else {
      const drag = paved ? 2.8 : 6.2;
      u.speed *= Math.max(0, 1 - drag * dt);
      if (Math.abs(u.speed) < 0.08) u.speed = 0;
    }

    // Direksiyon (yüksek hızda yumuşayan hassasiyet + slip kayması)
    const steerTarget = steerInput * 0.54;
    const steerRate = slip ? 2.2 : 5.2;
    u.steer += (steerTarget - u.steer) * Math.min(1, dt * steerRate);

    const vAbs = Math.abs(u.speed);
    const turnScale = Math.min(1, vAbs / 3.2) * (1 / (1 + vAbs * 0.028));
    const yawRate = u.steer * 3.1 * turnScale * Math.sign(u.speed || 1) * (handbrake ? 1.4 : 1.0);
    obj.rotation.y += yawRate * dt;

    // İlerleme ve çarpışma
    const dx = Math.sin(obj.rotation.y) * u.speed * dt;
    const dz = Math.cos(obj.rotation.y) * u.speed * dt;
    const nx = obj.position.x + dx;
    const nz = obj.position.z + dz;
    const pad = (u.halfW || 0.9) * 0.9;
    let bounced = false;
    if (!col.hit(nx, obj.position.z, pad)) obj.position.x = nx;
    else { bounced = true; u.speed *= -0.25; }
    if (!col.hit(obj.position.x, nz, pad)) obj.position.z = nz;
    else { bounced = true; u.speed *= -0.25; }
    if (bounced && vAbs > 3.5 && onWallBounce) onWallBounce(vAbs);

    // Süspansiyon yaylanması: hızlanma/fren burun dalması (pitch) + viraj yatması (roll)
    const longAccel = THREE.MathUtils.clamp((u.speed - prevV) / Math.max(0.008, dt), -18, 18);
    const targetPitch = -longAccel * 0.0042;
    const targetRoll = (u.type === 'moto' || u.type === 'ebike')
      ? -yawRate * 0.24
      : yawRate * Math.min(1, vAbs / 12) * 0.055;
    u.pitchA = (u.pitchA || 0) + (targetPitch - (u.pitchA || 0)) * Math.min(1, dt * 8.5);
    u.rollA = (u.rollA || 0) + (targetRoll - (u.rollA || 0)) * Math.min(1, dt * 7.5);
    if (u.bodyTilt) {
      u.bodyTilt.rotation.x = u.pitchA;
      u.bodyTilt.rotation.z = u.rollA;
      u.bodyTilt.position.y = Math.sin(state.gt * 18) * (vAbs > 2 && !paved ? 0.032 : 0.003);
    }

    // Tekerlek dönmesi & ön teker açısı & direksiyon & silecek
    const rollDelta = (u.speed * dt) / 0.37;
    (u.wheels || []).forEach(w => {
      if (w.front && !u.isGLB) w.g.rotation.y = u.steer;
      w.g.rotation.x += rollDelta;
    });
    if (u.wheel) u.wheel.rotation.z = -u.steer * 2.4;
    if (u.shifter) {
      u.shifter.rotation.x = (state.gear % 2 === 1 ? -0.18 : 0.18);
      u.shifter.rotation.z = state.gear <= 2 ? -0.16 : state.gear <= 4 ? 0 : 0.16;
    }
    if (u.wipers && u.wipers.length) {
      const wipe = state.D === 2 ? Math.abs(Math.sin(state.gt * 4.4)) * 1.15 : 0;
      u.wipers.forEach(wp => { wp.rotation.z = wipe; });
    }

    // Fren & Sinyal & Far lambaları
    if (u.brM) {
      const braking = brkInput > 0 || handbrake;
      u.brM.emissive.setHex(braking ? 0xff1111 : 0x550808);
      u.brM.emissiveIntensity = braking ? 2.6 : (state.lightsOn ? 0.85 : 0.3);
    }
    const blOn = state.blinkDir !== 0 && Math.sin(state.gt * 10) > 0;
    if (u.blLM) {
      u.blLM.emissive.setHex(state.blinkDir < 0 && blOn ? 0xffaa00 : 0x221000);
      u.blLM.emissiveIntensity = state.blinkDir < 0 && blOn ? 2.8 : 0;
    }
    if (u.blRM) {
      u.blRM.emissive.setHex(state.blinkDir > 0 && blOn ? 0xffaa00 : 0x221000);
      u.blRM.emissiveIntensity = state.blinkDir > 0 && blOn ? 2.8 : 0;
    }
    if (u.spot) {
      u.spot.intensity = state.lightsOn ? (state.D === 2 ? 12 : 4) : 0;
    }

    // Lastik izi & kayma dumanı
    const hardBrake = (brkInput > 0 || handbrake) && vAbs > 5.5;
    const hardDrift = Math.abs(u.steer) > 0.34 && vAbs > 9.0 && slip;
    if (hardBrake || hardDrift) {
      emitSkidAndSmoke(obj, slip ? 0.85 : 0.7);
      if (state.gt > state.screechCD && onSkidSound) {
        state.screechCD = state.gt + 0.35;
        onSkidSound();
      }
    }

    // Hasar dumanı
    if (u.dmgSmoke) {
      u.dmgSmoke.visible = (u.carHp ?? 100) < 45;
      if (u.dmgSmoke.visible) {
        u.dmgSmoke.position.y = 1.05 + ((state.gt * 1.8) % 1.2);
        u.dmgSmoke.scale.setScalar(0.6 + ((state.gt * 1.8) % 1.2) * 0.7);
      }
    }

    // Duruş mesafesi hesapla (tepki 0.75s + fren v²/(2μg))
    const reactM = Math.round(vAbs * 0.75);
    const brakeM = Math.round((vAbs * vAbs) / (2 * Math.max(0.25, mu) * 9.81));
    state.lastBrkM = reactM + brakeM;
    state.lastKmh = Math.round(vAbs * 3.6);
    state.lastRpm = Math.min(1, state.lastKmh / Math.max(20, GEAR_MAX[state.gear] * (sp.maxBoost || 1)));

    return { paved, slip, mu, reactM, brakeM };
  }

  return { stepCar, updateParticles };
}
