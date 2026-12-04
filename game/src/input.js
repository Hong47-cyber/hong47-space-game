// Input keyboard + mouse untuk EMBER REACH.
// Keyboard: W/A/S/D + panah, Spasi scan, F survei, P jeda, M mute, Enter mulai.
// Mouse: klik mengunci situs terdekat sebagai target (atau menandai waypoint).

export function makeInput(canvas, callbacks) {
  const keys = new Set();
  const state = {
    keys,
    scanQueued: false,   // ditekan sekali (edge) — dikonsumsi main.js tiap frame
    surveyHeld: false,
  };

  const KEYMAP = {
    KeyW: 'thrust', ArrowUp: 'thrust',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyS: 'brake', ArrowDown: 'brake',
    Space: 'scan',
    KeyF: 'survey',
  };

  function onKeyDown(e) {
    if (e.code === 'Space') e.preventDefault();
    const action = KEYMAP[e.code];
    if (action === 'scan' && !e.repeat) state.scanQueued = true;
    if (action) keys.add(action);
    if (e.code === 'KeyP') callbacks.onPause?.();
    if (e.code === 'KeyM') callbacks.onMute?.();
    if (e.code === 'Enter') callbacks.onConfirm?.();
    if (e.code === 'Tab') { e.preventDefault(); callbacks.onCycleTarget?.(); }
  }

  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (action) keys.delete(action);
  }

  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
    callbacks.onClick?.(sx, sy);
  }

  function onBlur() {
    keys.clear();
    state.surveyHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  state.read = () => ({
    thrust: keys.has('thrust'),
    left: keys.has('left'),
    right: keys.has('right'),
    brake: keys.has('brake'),
    scanPressed: state.scanQueued,
    surveyHeld: keys.has('survey'),
  });
  state.consumeScan = () => { state.scanQueued = false; };

  return state;
}
