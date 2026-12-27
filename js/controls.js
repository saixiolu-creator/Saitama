export function createControls(state, callbacks) {
  const bindHold = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    const down = (e) => { e.preventDefault(); state.keys[key] = true; };
    const up = () => { state.keys[key] = false; };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
  };

  bindHold('btn-gas', 'gas');
  bindHold('btn-brake', 'brake');
  bindHold('btn-left', 'left');
  bindHold('btn-right', 'right');

  document.getElementById('btn-audio').onclick = callbacks.onAudio;
  document.getElementById('btn-light').onclick = callbacks.onLight;
  document.getElementById('btn-hazard').onclick = callbacks.onHazard;
  document.getElementById('btn-auto').onclick = callbacks.onAuto;
  document.getElementById('btn-time').onclick = callbacks.onTime;
  document.getElementById('btn-rain').onclick = callbacks.onRain;
  document.getElementById('weather-toggle').onclick = callbacks.onRain;
  document.getElementById('lepak-btn').onclick = callbacks.onLepak;

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') state.keys.gas = true;
    if (k === 's' || k === 'arrowdown') state.keys.brake = true;
    if (k === 'a' || k === 'arrowleft') state.keys.left = true;
    if (k === 'd' || k === 'arrowright') state.keys.right = true;
    if (k === 'm') callbacks.onAudio();
    if (k === 'l') callbacks.onLight();
    if (k === 'h') callbacks.onHazard();
    if (k === 't') callbacks.onTime();
    if (k === 'r') callbacks.onRain();
    if (k === 'e') callbacks.onLepak();
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') state.keys.gas = false;
    if (k === 's' || k === 'arrowdown') state.keys.brake = false;
    if (k === 'a' || k === 'arrowleft') state.keys.left = false;
    if (k === 'd' || k === 'arrowright') state.keys.right = false;
  });
}
