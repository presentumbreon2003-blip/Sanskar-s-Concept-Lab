// Wave Properties — transverse and longitudinal travelling waves.
import { createLoop, setupCanvas, arrow } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { wavelength, period, waveY } from './physics-math.js';

export default {
  title: 'Wave Properties',
  intro: 'A source vibrates and sends a wave along a medium. Change the <strong>amplitude</strong>, <strong>frequency</strong> and <strong>wave speed</strong> and measure the wavelength and period. Switch to a longitudinal wave to see how sound travels as compressions and rarefactions.',
  objectives: [
    'Identify amplitude, wavelength, period and frequency on a wave.',
    'Use the wave equation <strong>v = f·λ</strong> and <strong>f = 1/T</strong>.',
    'Distinguish <strong>transverse</strong> waves from <strong>longitudinal</strong> waves (like sound).',
    'Explain that particles of the medium oscillate in place while the wave carries energy forward.',
  ],
  theory: `<p>A <strong>wave</strong> is a disturbance that transfers energy without transferring matter. Each particle of the medium vibrates about a fixed position.</p>
    <ul><li><strong>Amplitude (A)</strong>: maximum displacement from the rest position.</li><li><strong>Wavelength (λ)</strong>: distance between two consecutive crests (or compressions).</li><li><strong>Frequency (f)</strong>: number of oscillations per second, in hertz (Hz). <strong>Period T = 1/f</strong>.</li><li><strong>Wave speed v = f·λ</strong>. The medium sets the speed; the source sets the frequency.</li></ul>
    <p>In a <strong>transverse</strong> wave particles move perpendicular to the direction of travel; in a <strong>longitudinal</strong> wave (sound) they move parallel to it, forming compressions and rarefactions.</p>`,
  formulas: ['f-wave', 'f-period'],
  variables: {
    independent: ['Amplitude A (cm)', 'Frequency f (Hz)', 'Wave speed v (m/s)', 'Wave type'],
    dependent: ['Wavelength λ (m)', 'Period T (s)', 'Motion of a marked particle'],
    controlled: ['Uniform medium', 'No energy loss (undamped)'],
  },
  stageNote: 'Time is slowed down so you can follow each oscillation; the clock shows simulated time. The highlighted particle shows how one piece of the medium moves.',
  observationPrompt: 'Double the frequency while keeping v fixed. What happens to the wavelength?',
  explanation: `<p>Every point on the wave repeats its motion once per period T. In that time the wave pattern moves forward by exactly one wavelength, so speed = distance ÷ time = λ/T = f·λ.</p>
    <p>If the medium (and so v) stays the same, increasing the frequency squeezes more waves into the same distance — the wavelength becomes shorter. Amplitude does not affect speed or wavelength; it determines how much energy the wave carries (for sound, its loudness).</p>
    <p>The highlighted particle only moves up and down (transverse) or back and forth (longitudinal) — it never travels along with the wave. Sound is longitudinal, which is why it needs a medium: in a vacuum there are no particles to compress.</p>`,
  applications: [
    ['Ultrasound scanning', 'High-frequency sound (above 20 kHz) has short wavelengths that reveal fine detail inside the body.'],
    ['SONAR and echolocation', 'Ships and bats measure distances from the time an echo takes, knowing the speed of sound.'],
    ['Radio and Wi-Fi', 'Each channel uses a different frequency; antenna sizes are chosen to match the wavelength.'],
  ],
  quiz: [
    { q: 'A wave has frequency 50 Hz and wavelength 4 m. Its speed is…', options: ['12.5 m/s', '54 m/s', '200 m/s', '0.08 m/s'], answer: 2, explain: 'v = f·λ = 50 × 4 = 200 m/s.' },
    { q: 'Sound is an example of a…', options: ['transverse wave', 'longitudinal wave', 'electromagnetic wave', 'standing wave only'], answer: 1, explain: 'Air particles vibrate parallel to the direction the sound travels.' },
    { q: 'If wave speed stays the same and frequency doubles, the wavelength…', options: ['doubles', 'halves', 'stays the same', 'becomes zero'], answer: 1, explain: 'λ = v/f, so doubling f halves λ.' },
    { q: 'Which quantity mainly decides the loudness of a sound?', options: ['Frequency', 'Wavelength', 'Amplitude', 'Speed'], answer: 2, explain: 'Larger amplitude means more energy and a louder sound; frequency sets the pitch.' },
  ],

  mount(ctx) {
    const st = { A: 3, f: 2, v: 4, type: 'transverse', t: 0, slow: 0.25 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 7, 260); const g = view.ctx;
    const VIEW_M = 8; // metres of medium shown

    const c = ctx.panel('Experiment controls');
    ctx.segmented(c, { label: 'Wave type', options: [['transverse', 'Transverse'], ['longitudinal', 'Longitudinal']], value: st.type, onChange: (v) => { st.type = v; update(); } });
    ctx.slider(c, { key: 'A', label: 'Amplitude A', min: 0.5, max: 5, step: 0.1, value: st.A, unit: 'cm', onChange: (v) => { st.A = v; update(); } });
    ctx.slider(c, { key: 'f', label: 'Frequency f', min: 0.2, max: 5, step: 0.1, value: st.f, unit: 'Hz', onChange: (v) => { st.f = v; refreshGraphs(); update(); } });
    ctx.slider(c, { key: 'v', label: 'Wave speed v', min: 1, max: 12, step: 0.5, value: st.v, unit: 'm/s', hint: 'Set by the medium (e.g. a stretched string’s tension)', onChange: (v) => { st.v = v; refreshGraphs(); update(); } });
    ctx.slider(c, { key: 'slow', label: 'Playback speed', min: 0.05, max: 1, step: 0.05, value: st.slow, unit: '×', onChange: (v) => { st.slow = v; loop.speed = v; } });

    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'lam', label: 'Wavelength λ', unit: 'm', hl: true }, { key: 'T', label: 'Period T', unit: 's', hl: true },
      { key: 'f', label: 'Frequency f', unit: 'Hz' }, { key: 'v', label: 'Speed v', unit: 'm/s' },
      { key: 'y', label: 'Marked particle displacement', unit: 'cm', wide: true },
    ]);
    const yx = ctx.graph('Displacement–distance (snapshot)', { xLabel: 'distance x (m)', yLabel: 'displacement (cm)', series: [{ name: 'Wave at time t', color: '--series-1' }], x: [0, VIEW_M], y: [-5.5, 5.5] });
    const yt = ctx.graph('Displacement–time of the marked particle', { xLabel: 'time t (s)', yLabel: 'displacement (cm)', series: [{ name: 'Particle at x = 2 m', color: '--series-2' }], y: [-5.5, 5.5] });
    const table = ctx.table(['f (Hz)', 'v (m/s)', 'λ = v/f (m)', 'T = 1/f (s)']);

    const MARK = 2;
    let lastK = -1;
    const loop = createLoop({ step: (dt) => { st.t += dt; return true; }, render: () => update(), onState: (p) => tr.setPlaying(p) });
    loop.speed = st.slow;
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => { loop.pause(); st.t = 0; yt.clear(); lastK = -1; update(); } });

    function refreshGraphs() {
      yt.clear(); lastK = -1;
      table.setRows([0.5, 1, 2, 4].map((k) => [st.f * k, st.v, wavelength(st.v, st.f * k), period(st.f * k)]), `At wave speed ${st.v} m/s, multiplying the frequency divides the wavelength by the same factor.`);
    }
    const disp = (x, t) => (x / st.v > t ? 0 : waveY(x, t, st.A, st.f, st.v)); // wave front starts at the source

    function update() {
      const lam = wavelength(st.v, st.f), T = period(st.f), y = disp(MARK, st.t);
      tr.setTime(st.t);
      show({ lam, T, f: st.f, v: st.v, y });
      const pts = []; for (let i = 0; i <= 300; i++) { const x = (VIEW_M * i) / 300; pts.push([x, disp(x, st.t)]); }
      yx.set(0, pts);
      const k = Math.floor(st.t / 0.02); if (k !== lastK) { yt.push(0, st.t, y); lastK = k; }
      yt.setMarker(st.t, y);
      draw(lam);
      ctx.observe([
        `One wavelength is ${fmt(lam, 2)} m, so ${fmt(VIEW_M / lam, 1)} wavelengths fit in the ${VIEW_M} m shown.`,
        `The marked particle completes one oscillation every ${fmt(T, 2)} s and never travels along the medium.`,
        st.type === 'longitudinal' ? 'Particles crowd together at compressions and spread out at rarefactions — this is how sound travels.' : 'Crests and troughs move to the right at the wave speed while particles move only up and down.',
      ]);
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">λ = v / f = ${fmt(st.v, 2)} / ${fmt(st.f, 2)} = <span class="hl">${fmt(lam, 3)} m</span></span></div>
        <div><span class="formula">T = 1 / f = 1 / ${fmt(st.f, 2)} = <span class="hl">${fmt(T, 3)} s</span></span></div>
        <div><span class="formula">Check: λ / T = ${fmt(lam, 3)} / ${fmt(T, 3)} = ${fmt(lam / T, 2)} m/s = v ✓</span></div></div>`);
    }

    function draw(lam) {
      const W = view.state.w, H = view.state.h, L = 40, R = W - 20, mid = H * 0.48;
      const X = (m) => L + (m / VIEW_M) * (R - L), cm = (H * 0.32) / 5.5;
      g.clearRect(0, 0, W, H);
      g.strokeStyle = cssVar('--border-strong'); g.setLineDash([4, 6]); g.lineWidth = 1;
      g.beginPath(); g.moveTo(L, mid); g.lineTo(R, mid); g.stroke(); g.setLineDash([]);
      // source
      const sy = disp(0, st.t);
      g.fillStyle = cssVar('--accent-2'); g.fillRect(L - 26, mid - 18 - (st.type === 'transverse' ? sy * cm : 0), 10, 36);
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('source', L - 21, mid + 44);
      if (st.type === 'transverse') {
        g.strokeStyle = cssVar('--series-1'); g.lineWidth = 3; g.beginPath();
        for (let px = L; px <= R; px += 2) { const x = ((px - L) / (R - L)) * VIEW_M; const yy = mid - disp(x, st.t) * cm; px === L ? g.moveTo(px, yy) : g.lineTo(px, yy); }
        g.stroke();
        for (let x = 0; x <= VIEW_M; x += 0.25) { g.fillStyle = cssVar('--text-3'); g.beginPath(); g.arc(X(x), mid - disp(x, st.t) * cm, 2.2, 0, Math.PI * 2); g.fill(); }
        const my = mid - disp(MARK, st.t) * cm;
        g.fillStyle = cssVar('--series-3'); g.beginPath(); g.arc(X(MARK), my, 7, 0, Math.PI * 2); g.fill();
        // amplitude bracket
        g.strokeStyle = cssVar('--series-2'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(R - 6, mid); g.lineTo(R - 6, mid - st.A * cm); g.stroke();
        g.fillStyle = cssVar('--series-2'); g.textAlign = 'right'; g.fillText('A', R - 10, mid - st.A * cm / 2);
      } else {
        // longitudinal: columns of particles displaced along x
        const cols = 90, rowsN = 9;
        for (let i = 0; i <= cols; i++) {
          const x0 = (VIEW_M * i) / cols, dx = disp(x0, st.t) * 0.06; // cm → metres shown exaggerated
          for (let j = 0; j < rowsN; j++) {
            const yy = mid - 50 + (j * 100) / (rowsN - 1) + ((i * 37 + j * 11) % 7) - 3;
            g.fillStyle = i === Math.round((MARK / VIEW_M) * cols) ? cssVar('--series-3') : cssVar('--series-1');
            g.beginPath(); g.arc(X(x0 + dx), yy, i === Math.round((MARK / VIEW_M) * cols) ? 3.6 : 2.2, 0, Math.PI * 2); g.fill();
          }
        }
      }
      // wavelength bracket from first full wavelength behind the front
      const front = Math.min(VIEW_M, st.v * st.t);
      if (front > lam + 0.2 && lam < VIEW_M) {
        const x1 = 0.5, x2 = x1 + lam; if (x2 < VIEW_M) {
          const yb = H - 34; arrow(g, X(x1), yb, X(x2), yb, cssVar('--accent'), 2, 8); arrow(g, X(x2), yb, X(x1), yb, cssVar('--accent'), 2, 8);
          g.fillStyle = cssVar('--accent'); g.textAlign = 'center'; g.font = `600 12px ${cssVar('--font-sans')}`; g.fillText(`λ = ${fmt(lam, 2)} m`, (X(x1) + X(x2)) / 2, yb - 8);
        }
      }
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-mono')}`; g.textAlign = 'center';
      for (let m = 0; m <= VIEW_M; m += 1) g.fillText(`${m}`, X(m), H - 8);
      if (st.t === 0) { g.fillStyle = cssVar('--text-2'); g.font = `600 13px ${cssVar('--font-sans')}`; g.fillText('Press Play to start the source vibrating', (L + R) / 2, mid - 70); }
    }

    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    refreshGraphs(); update();
    return {
      snapshot: () => ({ inputs: { type: st.type, 'A (cm)': st.A, 'f (Hz)': st.f, 'v (m/s)': st.v }, outputs: { 'λ (m)': wavelength(st.v, st.f), 'T (s)': period(st.f) } }),
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
