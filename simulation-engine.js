// Fixed-timestep simulation loop with play / pause / reset, decoupled from rendering frame rate.

export function createLoop({ step, render, dt = 1 / 240, maxFrame = 1 / 20, onState } = {}) {
  let running = false, raf = 0, last = 0, acc = 0, time = 0, speed = 1;
  const frame = (now) => {
    if (!running) return;
    let delta = Math.min((now - last) / 1000, maxFrame) * speed;
    last = now; acc += delta;
    let guard = 0;
    while (acc >= dt && guard++ < 2000) {
      const keep = step(dt, time);
      time += dt; acc -= dt;
      if (keep === false) { pause(); break; }
    }
    render?.(time);
    if (running) raf = requestAnimationFrame(frame);
  };
  function play() { if (running) return; running = true; last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); onState?.(true); }
  function pause() { running = false; cancelAnimationFrame(raf); onState?.(false); }
  function reset() { pause(); time = 0; acc = 0; render?.(0); }
  return {
    play, pause, reset,
    toggle: () => (running ? pause() : play()),
    get running() { return running; },
    get time() { return time; },
    set time(t) { time = t; },
    set speed(s) { speed = s; },
    destroy: () => pause(),
  };
}

/** Prepare a canvas for crisp drawing at device pixel ratio. Returns a context helper. */
export function setupCanvas(canvas, aspect = 16 / 9, minH = 260) {
  const ctx = canvas.getContext('2d');
  const state = { w: 0, h: 0, dpr: 1 };
  const fit = () => {
    const w = canvas.parentElement.clientWidth;
    const h = Math.max(minH, Math.round(w / aspect));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Object.assign(state, { w, h, dpr });
  };
  fit();
  return { ctx, state, fit };
}

/** Draw an arrow from (x1,y1) to (x2,y2). */
export function arrow(g, x1, y1, x2, y2, color, width = 3, head = 10) {
  const a = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1) return;
  const h = Math.min(head, len * 0.6);
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = width; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * h * 0.8, y2 - Math.sin(a) * h * 0.8); g.stroke();
  g.beginPath(); g.moveTo(x2, y2);
  g.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45));
  g.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45));
  g.closePath(); g.fill();
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
