import { state, GEAR_MAX } from '../core/state.js';
import { CITIES, PL, HIGHWAYS, RING_HW, getSpeedLimit } from '../world/cityData.js';
import { SIGN_KEYS, SQ, IMG } from '../game/questions.js';
import { downloadCertificate } from '../game/certificate.js';

export function createHudSystem(callbacks) {
  const miniCanvas = document.getElementById('minimap');
  const miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
  const bigCanvas = document.getElementById('bigmap-canvas');
  const bigCtx = bigCanvas ? bigCanvas.getContext('2d') : null;

  function showToast(text, sec = 3.0, type = '') {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text;
    el.className = type;
    el.style.display = 'block';
    state.toastUntil = state.gt + sec;
  }

  let flashTimer = null;
  function flashScreen(color = 'rgba(239,68,68,0.55)', duration = 260) {
    const el = document.getElementById('screen-flash');
    if (!el) return;
    if (flashTimer) clearTimeout(flashTimer);
    el.style.background = color;
    el.style.opacity = '1';
    flashTimer = setTimeout(() => { el.style.opacity = '0'; flashTimer = null; }, duration);
  }

  function flashRadar() {
    const el = document.getElementById('radar-flash');
    if (!el) return;
    el.style.opacity = '0.9';
    setTimeout(() => { el.style.opacity = '0'; }, 180);
  }

  function updateHUD(px, pz) {
    const hpPill = document.getElementById('hp-pill');
    if (hpPill) {
      hpPill.textContent = `${'❤️'.repeat(Math.max(0, state.hp))}${'🖤'.repeat(Math.max(0, 3 - state.hp))} · 📘 ${state.learnedSigns.size}/${SIGN_KEYS.length} · ${state.score} P`;
    }
    const stagePill = document.getElementById('stage-pill');
    if (stagePill) {
      const m = state.MQ[state.mi];
      stagePill.textContent = state.flying
        ? '✈️ AŞAMA 3: Okyanus Finali'
        : m
          ? `${state.mi === 0 ? '🚶' : state.mi >= 4 ? '✈️' : '🚘'} AŞAMA ${Math.min(3, state.mi + 1)}: ${m.n}`
          : '🏆 Tüm Görevler Tamamlandı!';
    }
    const cityPill = document.getElementById('city-pill');
    if (cityPill) {
      let cname = 'OTOYOL';
      for (const c of CITIES) {
        if (Math.hypot(px - c.x, pz - c.z) < c.r) { cname = c.name; break; }
      }
      const lim = getSpeedLimit(px, pz);
      cityPill.textContent = `📍 ${cname} · Limit ${lim}`;
    }

    const navTarget = document.getElementById('nav-target');
    const navDist = document.getElementById('nav-dist');
    const m = state.MQ[state.mi];
    const step = m && m.s[state.si];
    if (navTarget && navDist) {
      if (step && PL[step[0]]) {
        navTarget.textContent = step[0];
        const d = Math.round(Math.hypot(px - PL[step[0]][0], pz - PL[step[0]][1]));
        navDist.textContent = `${d} m`;
      } else {
        navTarget.textContent = 'SERBEST GEZİ';
        navDist.textContent = '—';
      }
    }

    const speedo = document.getElementById('speedo');
    if (speedo) {
      speedo.classList.toggle('active', !!(state.riding || state.flying) && state.st === 'play');
    }
    if (state.riding || state.flying) {
      const sp = state.riding?.obj?.userData?.spec;
      const u = state.riding?.obj?.userData;
      const vehEl = document.getElementById('spd-veh');
      const fuelEl = document.getElementById('spd-fuel');
      const valEl = document.getElementById('spd-val');
      const gearEl = document.getElementById('spd-gear');
      const transEl = document.getElementById('spd-trans');
      const rpmEl = document.getElementById('rpm-fill');
      const statusEl = document.getElementById('spd-status');
      const brkEl = document.getElementById('spd-brake');

      if (vehEl) vehEl.textContent = state.flying ? 'Bozkurtport Jet' : (sp?.brand || 'Araç');
      if (fuelEl) fuelEl.textContent = state.flying ? 'JET' : `${sp?.ev ? '🔋' : '⛽'} %${Math.round(u?.fuel ?? 100)}`;
      if (valEl) valEl.textContent = String(state.flying ? Math.round(state.planeSpeed * 3.6) : state.lastKmh);
      if (gearEl) gearEl.textContent = state.flying ? 'FLY' : `${state.autoTrans ? 'D' : 'M'}${state.gear}`;
      if (transEl) transEl.textContent = state.flying ? 'JET' : state.autoTrans ? 'OTO' : 'MAN';
      if (rpmEl) rpmEl.style.width = `${Math.round((state.lastRpm || 0) * 100)}%`;
      if (statusEl) statusEl.textContent = state.lastStatusTxt;
      if (brkEl) brkEl.textContent = `Duruş: ${state.lastBrkM} m · Max V${state.gear}: ${GEAR_MAX[state.gear]}`;

      const blOn = state.blinkDir !== 0 && Math.sin(state.gt * 10) > 0;
      const setInd = (id, cls) => { const e = document.getElementById(id); if (e) e.className = 'ind ' + cls; };
      setInd('ind-sigl', state.blinkDir < 0 && blOn ? 'blink' : '');
      setInd('ind-sigr', state.blinkDir > 0 && blOn ? 'blink' : '');
      setInd('ind-belt', state.beltOn ? 'active' : 'warn');
      const beltEl = document.getElementById('ind-belt');
      if (beltEl) beltEl.textContent = state.beltOn ? '🔒' : '🔓';
      setInd('ind-light', state.lightsOn ? 'active' : '');
      setInd('ind-eng', state.engineOn ? 'active' : 'warn');
    }

    if (state.toastUntil && state.gt > state.toastUntil) {
      const t = document.getElementById('toast');
      if (t) t.style.display = 'none';
      state.toastUntil = 0;
    }
  }

  function drawMiniMap(ctx, size, px0, pz0, heading = 0) {
    if (!ctx) return;
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;
    const mapH = ch - 58;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#101a2e';
    ctx.fillRect(0, 0, cw, mapH);

    const c = state.MQ[state.mi];
    const s = c && c.s[state.si];
    const tg = s && s[0];
    const tp = tg && PL[tg];

    let cx = px0, cz = pz0, range = 145;
    if (tp) {
      cx = (px0 + tp[0]) / 2;
      cz = (pz0 + tp[1]) / 2;
      range = Math.max(125, Math.max(Math.abs(tp[0] - px0), Math.abs(tp[1] - pz0)) * 0.72 + 65);
    }
    const q = (Math.min(cw, mapH) / 2) / range;
    const m = v => cw / 2 + (v - cx) * q;
    const mz = v => mapH / 2 + (v - cz) * q;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, cw, mapH);
    ctx.clip();

    // Okyanus
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, cw, mz(-1340));

    // Şehir alanları
    CITIES.forEach(ct => {
      ctx.fillStyle = '#' + ct.col.toString(16).padStart(6, '0') + '44';
      ctx.beginPath();
      ctx.arc(m(ct.x), mz(ct.z), ct.r * q, 0, Math.PI * 2);
      ctx.fill();
    });

    // Otoyollar & Çevre Yolu
    ctx.strokeStyle = '#22252b';
    ctx.lineWidth = Math.max(3, 14 * q);
    HIGHWAYS.concat(RING_HW).forEach(h => {
      ctx.beginPath();
      ctx.moveTo(m(h.x1), mz(h.z1));
      ctx.lineTo(m(h.x2), mz(h.z2));
      ctx.stroke();
    });
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = Math.max(1, 2 * q);
    HIGHWAYS.concat(RING_HW).forEach(h => {
      ctx.beginPath();
      ctx.moveTo(m(h.x1), mz(h.z1));
      ctx.lineTo(m(h.x2), mz(h.z2));
      ctx.stroke();
    });

    // Egeport cadde ağı
    ctx.fillStyle = '#3a4250';
    for (const r of [-245, -175, -105, -35, 35, 105, 175, 245]) {
      ctx.fillRect(m(r) - 4 * q, mz(-255), Math.max(1.5, 8 * q), 510 * q);
      ctx.fillRect(m(-255), mz(r) - 4 * q, 510 * q, Math.max(1.5, 8 * q));
    }

    // Kesikli sarı rota çizgisi
    if (tp) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(m(px0), mz(pz0));
      ctx.lineTo(m(tp[0]), mz(tp[1]));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Konum işaretleri
    ctx.font = 'bold 9.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    for (const k in PL) {
      const p = PL[k];
      const isT = k === tg;
      const sx = m(p[0]);
      const sy = mz(p[1]);
      if (!isT && (sx < -18 || sx > cw + 18 || sy < -18 || sy > mapH + 18)) continue;
      if (isT) {
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 9 + Math.sin(state.gt * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#' + p[2].toString(16).padStart(6, '0');
      ctx.beginPath();
      ctx.arc(sx, sy, isT ? 6.5 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(isT ? k : k.slice(0, 2), sx, sy + (isT ? -10 : 3));
    }

    // Oyuncu kırmızı ok (heading=0 -> Kuzey/Yukarı)
    ctx.save();
    ctx.translate(m(px0), mz(pz0));
    ctx.rotate(-heading);
    ctx.fillStyle = '#ff3b30';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, 7);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Alt bilgi şeridi (orijinal stilde)
    ctx.fillStyle = 'rgba(20, 42, 74, 0.96)';
    ctx.fillRect(0, mapH, cw, ch - mapH);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9.5px Inter, sans-serif';
    ctx.fillText(c ? `Görev ${state.mi + 1}/${state.MQ.length}: ${c.n.slice(0, 20)}` : 'Tüm görevler bitti!', 8, mapH + 16);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 10.5px Inter, sans-serif';
    ctx.fillText(s ? `→ ${s[0]}${tp ? ` (${Math.round(Math.hypot(tp[0] - px0, tp[1] - pz0))} m)` : ''}` : 'Serbest Gezi', 8, mapH + 34);
    ctx.fillStyle = '#90e0ef';
    const modeTxt = state.flying ? '✈️ JET' : state.riding ? `🚗 V${state.gear}` : state.mi < 1 && !state.demoMode ? '🚶 YAYA' : '🚗 ARAÇ AÇIK';
    ctx.fillText(`★ ${state.score}  ❤️${Math.max(0, state.hp)}  ${modeTxt}`, 8, mapH + 50);
    void size;
  }

  function drawBigMap(ctx, size, px0, pz0, heading = 0) {
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#a8c686';
    ctx.fillRect(0, 0, size, size);

    const q = size / 2360;
    const m = v => size / 2 + v * q;
    const mz = v => size / 2 + (v + 120) * q;

    // Kuzey Okyanusu
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, size, mz(-1340));

    CITIES.forEach(ct => {
      ctx.fillStyle = '#' + ct.col.toString(16).padStart(6, '0') + '55';
      ctx.beginPath();
      ctx.arc(m(ct.x), mz(ct.z), ct.r * q, 0, Math.PI * 2);
      ctx.fill();
    });

    // Otoyollar (koyu asfalt + sarı orta çizgi)
    ctx.strokeStyle = '#22252b';
    ctx.lineWidth = 10;
    HIGHWAYS.concat(RING_HW).forEach(h => {
      ctx.beginPath(); ctx.moveTo(m(h.x1), mz(h.z1)); ctx.lineTo(m(h.x2), mz(h.z2)); ctx.stroke();
    });
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    HIGHWAYS.concat(RING_HW).forEach(h => {
      ctx.beginPath(); ctx.moveTo(m(h.x1), mz(h.z1)); ctx.lineTo(m(h.x2), mz(h.z2)); ctx.stroke();
    });

    // Egeport cadde ağı
    ctx.fillStyle = '#3a3d45';
    for (const r of [-245, -175, -105, -35, 35, 105, 175, 245]) {
      ctx.fillRect(m(r) - 2, mz(-255), 4, 510 * q);
      ctx.fillRect(m(-255), mz(r) - 2, 510 * q, 4);
    }

    const mc = state.MQ[state.mi];
    const ms = mc && mc.s[state.si];
    const tg = ms && ms[0];
    const tp = tg && PL[tg];
    if (tp) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 5;
      ctx.setLineDash([14, 9]);
      ctx.beginPath();
      ctx.moveTo(m(px0), mz(pz0));
      ctx.lineTo(m(tp[0]), mz(tp[1]));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.textAlign = 'center';
    for (const k in PL) {
      const p = PL[k];
      const isT = k === tg;
      const sx = m(p[0]);
      const sy = mz(p[1]);
      ctx.fillStyle = '#' + p[2].toString(16).padStart(6, '0');
      ctx.beginPath();
      ctx.arc(sx, sy, isT ? 14 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = isT ? 3.5 : 2;
      ctx.stroke();
      ctx.fillStyle = isT ? '#ffd166' : '#0f172a';
      ctx.font = isT ? 'bold 20px Inter, sans-serif' : 'bold 12px Inter, sans-serif';
      ctx.fillText(isT ? `📍 ${k} (${Math.round(Math.hypot(p[0] - px0, p[1] - pz0))}m)` : k, sx, isT ? sy - 22 : sy + 20);
    }

    // Şehir isimleri
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 18px Inter, sans-serif';
    CITIES.forEach(ct => ctx.fillText(ct.name, m(ct.x), mz(ct.z) - ct.r * q - 10));

    // Oyuncu kırmızı ok (heading=0 -> Kuzey/Yukarı)
    ctx.save();
    ctx.translate(m(px0), mz(pz0));
    ctx.rotate(-heading);
    ctx.fillStyle = '#ff3b30';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(10, 12);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMaps(px, pz, heading) {
    drawMiniMap(miniCtx, 220, px, pz, heading);
    if (state.showingBigMap) drawBigMap(bigCtx, 1024, px, pz, heading);
  }

  function renderQuizOverlay() {
    const overlay = document.getElementById('quiz-overlay');
    const card = document.getElementById('quiz-card');
    if (!overlay || !card) return;
    if (!['quiz', 'info', 'end'].includes(state.st)) {
      overlay.style.display = 'none';
      return;
    }
    overlay.style.display = 'flex';
    const L = ['A', 'B', 'C', 'D'];

    if (state.st === 'quiz' && state.cq) {
      const q = state.cq;
      card.innerHTML = `
        <div class="hd"><span>🚦 ${q.top || 'Trafik Kuralları Sorusu'}</span><b>${state.score} P</b></div>
        ${q.img ? `<div class="im"><img src="${IMG[q.img]}" alt="" /></div>` : ''}
        <div class="qt">${q.t}</div>
        <div class="op">
          ${q.o.map((opt, idx) => `<button type="button" data-ans="${idx}"><i>${L[idx]}</i><span>${opt}</span></button>`).join('')}
        </div>
      `;
      card.querySelectorAll('[data-ans]').forEach(b => {
        b.onclick = () => callbacks.onAnswer(Number(b.dataset.ans));
      });
    } else if (state.st === 'info') {
      card.innerHTML = `
        <div class="hd"><span>ℹ️ Görev &amp; Bilgi</span><b>${state.score} P</b></div>
        <div class="qt">${state.msg}</div>
        <div class="op"><button type="button" class="ok" id="btn-info-ok">Devam Et [Boşluk]</button></div>
      `;
      card.querySelector('#btn-info-ok').onclick = () => callbacks.onResume();
    } else if (state.st === 'end') {
      const stars = state.hp >= 3 ? '⭐⭐⭐' : state.hp === 2 ? '⭐⭐' : '⭐';
      card.innerHTML = `
        <div class="hd"><span>🏆 Simülasyon Tamamlandı!</span><b>${state.score} P</b></div>
        <div class="st">${stars}</div>
        <div class="qt">${state.msg}</div>
        <div class="er">Öğrenilen Levha: <b>${state.learnedSigns.size}/${SIGN_KEYS.length}</b> · Kalan Can: <b>${state.hp}/3</b></div>
        <div class="cert">
          <input id="cert-name" placeholder="Adın Soyadın (Sertifika için)" />
          <button type="button" id="btn-cert">📜 Sertifika İndir</button>
        </div>
        <div class="op"><button type="button" class="ok" id="btn-restart">🔄 Tekrar Oyna</button></div>
      `;
      card.querySelector('#btn-cert').onclick = () => downloadCertificate(card.querySelector('#cert-name').value);
      card.querySelector('#btn-restart').onclick = () => callbacks.onRestart();
    }
  }

  function hideOverlays() {
    const q = document.getElementById('quiz-overlay');
    if (q) q.style.display = 'none';
  }

  function toggleAlbum() {
    state.showingAlbum = !state.showingAlbum;
    const ov = document.getElementById('album-overlay');
    const grid = document.getElementById('album-grid');
    if (!ov || !grid) return;
    ov.style.display = state.showingAlbum ? 'flex' : 'none';
    if (state.showingAlbum) {
      grid.innerHTML = SIGN_KEYS.map(k => {
        const unlocked = state.learnedSigns.has(k);
        return `<div class="scard ${unlocked ? '' : 'lock'}">
          <img src="${IMG[k]}" alt="${k}" />
          <div>${unlocked ? SQ[k][1][SQ[k][2]] : '🔒 Keşfet'}</div>
        </div>`;
      }).join('');
    }
  }

  function toggleBigMap() {
    state.showingBigMap = !state.showingBigMap;
    const bm = document.getElementById('bigmap-overlay');
    if (bm) bm.style.display = state.showingBigMap ? 'flex' : 'none';
  }

  // Click bindings
  document.getElementById('minimap')?.addEventListener('click', toggleBigMap);
  document.getElementById('bigmap-overlay')?.addEventListener('click', toggleBigMap);
  document.getElementById('hp-pill')?.addEventListener('click', toggleAlbum);
  document.getElementById('btn-close-album')?.addEventListener('click', toggleAlbum);

  return {
    showToast,
    flashScreen,
    flashRadar,
    updateHUD,
    drawMaps,
    renderQuizOverlay,
    hideOverlays,
    toggleAlbum,
    toggleBigMap
  };
}
