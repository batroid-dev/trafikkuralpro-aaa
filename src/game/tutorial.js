import { state } from '../core/state.js';

export const TUT_LESSONS = {
  cockpit: {
    id: 'cockpit',
    title: 'Kokpit & Temel Sürüş Kontrolleri',
    steps: [
      { badge: '1/3 · MOTOR', mobBtns: ['md-eng'], ttl: 'Motoru Çalıştır', dsc: 'Aracı hareket ettirmek için önce motoru çalıştır.', key: 'PC: [G]  ·  Mobil: ⏻  ·  VR: [A]', pts: 30 },
      { badge: '2/3 · KEMER', mobBtns: ['md-belt'], ttl: 'Emniyet Kemerini Tak', dsc: 'Güvenli sürüşün ilk kuralı emniyet kemeridir.', key: 'PC: [K]  ·  Mobil: 🔓  ·  VR: [X]', pts: 40 },
      { badge: '3/3 · SİNYAL', mobBtns: ['md-sigl', 'md-sigr'], ttl: 'Sinyal Kullanımı', dsc: 'Dönüşlerden önce mutlaka sinyal ver.', key: 'PC: [Q]/[E]  ·  Mobil: ◀/▶  ·  VR: Grip', pts: 50 }
    ]
  },
  red_light: {
    id: 'red_light',
    title: 'Kırmızı Işıkta Güvenle Dur!',
    steps: [
      { badge: '1/1 · FREN', mobBtns: ['md-brk'], ttl: 'Kırmızı Işık!', dsc: 'Kavşağa girmeden fren yap ve çizginin önünde dur.', key: 'PC: [S] veya [Boşluk]  ·  Mobil: FREN', pts: 60 }
    ]
  }
};

export function createTutorialSystem(hud, sound) {
  function clearGlow() {
    document.querySelectorAll('.tut-btn-glow').forEach(el => el.classList.remove('tut-btn-glow'));
  }

  function applyGlow(step) {
    clearGlow();
    if (!step?.mobBtns || !state.MOB) return;
    step.mobBtns.forEach(id => document.getElementById(id)?.classList.add('tut-btn-glow'));
  }

  function updateUI() {
    const vig = document.getElementById('tut-vignette');
    const ban = document.getElementById('tut-banner');
    if (!state.activeTut) {
      vig?.classList.remove('on');
      if (ban) ban.style.display = 'none';
      clearGlow();
      return;
    }
    const lesson = TUT_LESSONS[state.activeTut];
    const step = lesson?.steps[state.tutStepIdx];
    if (!step) { finish(false); return; }
    vig?.classList.add('on');
    if (ban) ban.style.display = 'flex';
    const bEl = document.getElementById('tut-step');
    const tEl = document.getElementById('tut-ttl');
    const dEl = document.getElementById('tut-dsc');
    const kEl = document.getElementById('tut-key');
    if (bEl) bEl.textContent = step.badge;
    if (tEl) tEl.textContent = step.ttl;
    if (dEl) dEl.textContent = step.dsc;
    if (kEl) kEl.textContent = step.key;
    applyGlow(step);
  }

  function start(id) {
    if (!state.tutEnabled || state.activeTut || state.tutDone.has(id) || !TUT_LESSONS[id]) return;
    state.activeTut = id;
    state.tutStepIdx = 0;
    updateUI();
  }

  function finish(skipped = false) {
    if (state.activeTut) {
      state.tutDone.add(state.activeTut);
      if (!skipped) {
        sound.good();
        hud.showToast('🎓 Öğretici tamamlandı! (+50)', 2.8, 'good');
        state.score += 50;
      }
    }
    state.activeTut = null;
    state.tutStepIdx = 0;
    updateUI();
  }

  function advance() {
    if (!state.activeTut) return;
    const lesson = TUT_LESSONS[state.activeTut];
    const step = lesson?.steps[state.tutStepIdx];
    if (step?.pts) state.score += step.pts;
    state.tutStepIdx++;
    if (!lesson || state.tutStepIdx >= lesson.steps.length) finish(false);
    else updateUI();
  }

  document.getElementById('tut-skip')?.addEventListener('click', () => finish(true));

  return { start, finish, advance, updateUI };
}
