// 虛擬搖桿：左半屏動態出現，餵 input.state.joyX / joyY
export function createJoystick(input) {
  const zone = document.getElementById('joy-zone');
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (!isTouch) { zone.style.display = 'none'; return { isTouch: false }; }

  const base = document.createElement('div');
  base.id = 'joy-base';
  const stick = document.createElement('div');
  stick.id = 'joy-stick';
  base.style.display = 'none';
  stick.style.display = 'none';
  zone.appendChild(base);
  zone.appendChild(stick);

  const R = 52;
  let active = null; // pointerId
  let cx = 0, cy = 0;

  zone.addEventListener('pointerdown', (e) => {
    if (active !== null) return;
    active = e.pointerId;
    zone.setPointerCapture(e.pointerId);
    cx = e.clientX; cy = e.clientY;
    const zr = zone.getBoundingClientRect();
    base.style.display = 'block';
    stick.style.display = 'block';
    base.style.left = `${cx - zr.left}px`;
    base.style.top = `${cy - zr.top}px`;
    stick.style.left = `${cx - zr.left}px`;
    stick.style.top = `${cy - zr.top}px`;
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== active) return;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    const zr = zone.getBoundingClientRect();
    stick.style.left = `${cx + dx - zr.left}px`;
    stick.style.top = `${cy + dy - zr.top}px`;
    const dead = 0.18;
    const nx = dx / R, ny = dy / R;
    const len = Math.hypot(nx, ny);
    if (len < dead) {
      input.state.joyX = 0; input.state.joyY = 0;
    } else {
      input.state.joyX = nx;
      input.state.joyY = ny;
    }
  });
  const end = (e) => {
    if (e.pointerId !== active) return;
    active = null;
    base.style.display = 'none';
    stick.style.display = 'none';
    input.state.joyX = 0; input.state.joyY = 0;
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);

  return { isTouch: true };
}
