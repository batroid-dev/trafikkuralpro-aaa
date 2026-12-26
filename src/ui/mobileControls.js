import { state } from '../core/state.js';

export function setupMobileControls(callbacks) {
  const js = document.getElementById('joystick');
  const kn = document.getElementById('joystick-knob');
  const lk = document.getElementById('touch-look');
  let jid = null, lid = null, lx0 = 0, ly0 = 0;

  const moveJoy = e => {
    const r = js.getBoundingClientRect();
    let dx = (e.clientX - r.left - r.width / 2) / 48;
    let dy = (e.clientY - r.top - r.height / 2) / 48;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    if (len < 0.12) { dx = 0; dy = 0; }
    state.jx = dx;
    state.jy = dy;
    kn.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
  };

  js?.addEventListener('pointerdown', e => { jid = e.pointerId; js.setPointerCapture(e.pointerId); moveJoy(e); });
  js?.addEventListener('pointermove', e => { if (e.pointerId === jid) moveJoy(e); });
  const endJoy = e => {
    if (e.pointerId === jid) { jid = null; state.jx = state.jy = 0; kn.style.transform = 'none'; }
  };
  js?.addEventListener('pointerup', endJoy);
  js?.addEventListener('pointercancel', endJoy);

  lk?.addEventListener('pointerdown', e => { lid = e.pointerId; lk.setPointerCapture(e.pointerId); lx0 = e.clientX; ly0 = e.clientY; });
  lk?.addEventListener('pointermove', e => {
    if (e.pointerId === lid) {
      state.yaw -= (e.clientX - lx0) * 0.006;
      state.pitch = Math.max(-1.0, Math.min(1.0, state.pitch - (e.clientY - ly0) * 0.006));
      lx0 = e.clientX; ly0 = e.clientY;
    }
  });
  const endLook = e => { if (e.pointerId === lid) lid = null; };
  lk?.addEventListener('pointerup', endLook);
  lk?.addEventListener('pointercancel', endLook);

  const hold = (id, on, off) => {
    const b = document.getElementById(id);
    if (!b) return;
    let pid = null;
    b.addEventListener('pointerdown', e => { e.preventDefault(); pid = e.pointerId; try { b.setPointerCapture(e.pointerId); } catch (_) {} on(); });
    const end = e => { if (pid !== null && e.pointerId === pid) { pid = null; off(); } };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
  };
  const tap = (id, fn) => {
    const b = document.getElementById(id);
    b?.addEventListener('pointerdown', e => { e.preventDefault(); fn(); });
  };

  hold('mb-run', () => { state.keys.ShiftLeft = 1; }, () => { state.keys.ShiftLeft = 0; });
  hold('mb-jump', () => callbacks.onJump(), () => {});
  tap('mb-enter', () => callbacks.onMount());
  tap('mb-map', () => callbacks.onToggleMap());
  tap('mb-alb', () => callbacks.onToggleAlbum());

  hold('md-l', () => { state.mobSteerL = 1; }, () => { state.mobSteerL = 0; });
  hold('md-r', () => { state.mobSteerR = 1; }, () => { state.mobSteerR = 0; });
  hold('md-gas', () => { state.mobGas = 1; }, () => { state.mobGas = 0; });
  hold('md-brk', () => { state.mobBrk = 1; }, () => { state.mobBrk = 0; });
  tap('md-gear', () => callbacks.onShiftGear());
  tap('md-exit', () => callbacks.onMount());
  tap('md-cam', () => callbacks.onToggleCam());
  tap('md-sigl', () => callbacks.onSignal(-1));
  tap('md-sigr', () => callbacks.onSignal(1));
  tap('md-far', () => callbacks.onLights());
  tap('md-eng', () => callbacks.onEngine());
  tap('md-horn', () => callbacks.onHorn());
  tap('md-rad', () => callbacks.onRadio());
  tap('md-belt', () => callbacks.onBelt());

  function updateUI() {
    const touchRoot = document.getElementById('touch-ui');
    const walk = document.getElementById('tc-walk');
    const drive = document.getElementById('tc-drive');
    const show = state.MOB && state.st === 'play';
    if (touchRoot) touchRoot.style.display = show ? 'block' : 'none';
    if (!show) return;
    const drv = !!(state.riding || state.flying);
    if (walk) walk.style.display = drv ? 'none' : 'block';
    if (drive) drive.style.display = drv ? 'block' : 'none';
    if (drv) {
      const gearBtn = document.getElementById('md-gear');
      if (gearBtn) gearBtn.textContent = state.flying ? '✈️ JET' : `V${state.gear} ⚙️`;
      const beltBtn = document.getElementById('md-belt');
      if (beltBtn) { beltBtn.textContent = state.beltOn ? '🔒' : '🔓'; beltBtn.className = 'md-util' + (state.beltOn ? ' ok' : ''); }
      document.getElementById('md-far')?.classList.toggle('on', state.lightsOn);
      document.getElementById('md-sigl')?.classList.toggle('on', state.blinkDir < 0);
      document.getElementById('md-sigr')?.classList.toggle('on', state.blinkDir > 0);
      document.getElementById('md-eng')?.classList.toggle('ok', state.engineOn);
      document.getElementById('md-rad')?.classList.toggle('ok', state.radioIdx > 0);
    }
  }

  return { updateUI };
}
