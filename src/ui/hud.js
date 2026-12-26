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

  function flashScreen(color = 'rgba(239,68,68,0.55)', duration = 260) {
    const el = document.getElementById('screen-flash');
    if (!el) return;
    el.style.background = color;
    el.style.opacity = '1';
    setTimeout(() => { el.style.opacity = '0'; }, duration);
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

  function renderMapCanvas(ctx, size, px, pz, heading = 0) {
    if (!ctx) return;
    const scale = size / 2520;
    const mx = x => size / 2 + x * scale;
    const mz = z => size / 2 + z * scale;

    ctx.fillStyle = '#0f1b2d';
    ctx.fillRect(0, 0, size, size);

    // Okyanus
    ctx.fillStyle = '#075985';
    ctx.fillRect(0, 0, size, mz(-1340));

    // Şehir alanları
    CITIES.forEach(c => {
      ctx.fillStyle = '#' + c.col.toString(16).padStart(6, '0') + '44';
      ctx.beginPath();
      ctx.arc(mx(c.x), mz(c.z), c.r * scale, 0, Math.PI * 2);
      ctx.fill();
    });

    // Otoyollar
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(2, size * 0.008);
    HIGHWAYS.concat(RING_HW).forEach(h => {
      ctx.beginPath();
      ctx.moveTo(mx(h.x1), mz(h.z1));
      ctx.lineTo(mx(h.x2), mz(h.z2));
      ctx.stroke();
    });

    // Aktif hedef
    const m = state.MQ[state.mi];
    const step = m && m.s[state.si];
    if (step && PL[step[0]]) {
      const [tx, tz] = PL[step[0]];
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(mx(px), mz(pz));
      ctx.lineTo(mx(tx), mz(tz));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(mx(tx), mz(tz), Math.max(4, size * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }

    // Oyuncu işareti
    ctx.save();
    ctx.translate(mx(px), mz(pz));
    ctx.rotate(-heading);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.032);
    ctx.lineTo(size * 0.022, size * 0.022);
    ctx.lineTo(-size * 0.022, size * 0.022);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (size > 400) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 22px Inter, sans-serif';
      ctx.textAlign = 'center';
      CITIES.forEach(c => ctx.fillText(c.name, mx(c.x), mz(c.z) - 24));
    }
  }

  function drawMaps(px, pz, heading) {
    renderMapCanvas(miniCtx, 220, px, pz, heading);
    if (state.showingBigMap) renderMapCanvas(bigCtx, 1024, px, pz, heading);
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
        <div class="hd"><span>🚦 Trafik Kuralları Sorusu</span><b>${state.score} P</b></div>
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
