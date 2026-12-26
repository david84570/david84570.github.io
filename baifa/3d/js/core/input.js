// 輸入：鍵盤 WASD/方向鍵、滑鼠拖曳轉鏡頭、滾輪縮放；手機搖桿由 ui/joystick.js 餵入
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    // 移動軸（-1..1），鍵盤與搖桿合流
    joyX: 0, joyY: 0,
    // 鏡頭拖曳增量（每幀讀完歸零）
    lookDX: 0, lookDY: 0,
    zoomDelta: 0,
    actions: {}, // 'attack' | 'skill1' | 'dash' | 'interact' → 一次性觸發
  };

  const KEYMAP = {
    KeyF: 'attack',
    Digit1: 'skill1',
    Digit5: 'potion',
    Space: 'dash',
    KeyE: 'interact',
    Enter: 'interact',
  };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    const act = KEYMAP[e.code];
    if (act) { state.actions[act] = true; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // 滑鼠／單指拖曳轉鏡頭（搖桿區之外）
  let dragging = false, lastX = 0, lastY = 0, dragId = null;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; dragId = e.pointerId; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== dragId) return;
    state.lookDX += e.clientX - lastX;
    state.lookDY += e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
  });
  const endDrag = (e) => { if (e.pointerId === dragId) { dragging = false; dragId = null; } };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (e) => {
    state.zoomDelta += e.deltaY * 0.01;
    e.preventDefault();
  }, { passive: false });

  function keyAxis() {
    let x = 0, y = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    return [x, y];
  }

  return {
    state,
    /** 移動軸：鍵盤優先，否則搖桿；回傳 [x, y]，y 負為前 */
    axis() {
      const [kx, ky] = keyAxis();
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        return [kx / len, ky / len];
      }
      return [state.joyX, state.joyY];
    },
    /** 一次性動作：讀取即消耗 */
    take(action) {
      if (state.actions[action]) { state.actions[action] = false; return true; }
      return false;
    },
    /** 由 UI 按鈕/搖桿觸發動作 */
    fire(action) { state.actions[action] = true; },
    /** 每幀收尾：清掉拖曳增量 */
    endFrame() { state.lookDX = 0; state.lookDY = 0; state.zoomDelta = 0; },
  };
}
