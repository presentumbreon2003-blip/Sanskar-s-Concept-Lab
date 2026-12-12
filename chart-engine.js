// Lightweight, dependency-free canvas charts (line + scatter), theme-aware and DPR-sharp.

export const cssVar = (name, el = document.documentElement) => getComputedStyle(el).getPropertyValue(name).trim();

/** "Nice" tick step for a numeric range. */
export function niceStep(range, target = 5) {
  if (!(range > 0)) return 1;
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
}
export function niceBounds(min, max, minSpan = 1) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, minSpan];
  if (max - min < minSpan) { const c = (max + min) / 2; min = c - minSpan / 2; max = c + minSpan / 2; }
  const step = niceStep(max - min);
  return [Math.floor(min / step) * step, Math.ceil(max / step) * step];
}
const tickLabel = (v, step) => {
  const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const s = v.toFixed(Math.min(d, 4));
  return s === '-0' ? '0' : s.replace('-', '−');
};

export class LineChart {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{xLabel:string,yLabel:string,series:{name:string,color:string,type?:'line'|'scatter',dash?:number[]}[],
   *          x?:[number,number], y?:[number,number], minSpanX?:number, minSpanY?:number, includeZero?:boolean, fit?:number}} opts
   */
  constructor(canvas, opts) {
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.o = { minSpanX: 1, minSpanY: 1, includeZero: true, ...opts };
    this.data = this.o.series.map(() => []);
    this.marker = null;
    this._raf = 0;
    this.ro = new ResizeObserver(() => this.draw());
    this.ro.observe(canvas);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${opts.yLabel} against ${opts.xLabel} graph`);
    this.draw();
  }
  set(i, points) { this.data[i] = points; this.schedule(); }
  push(i, x, y) { this.data[i].push([x, y]); this.schedule(); }
  clear() { this.data = this.o.series.map(() => []); this.marker = null; this.schedule(); }
  setMarker(x, y) { this.marker = [x, y]; this.schedule(); }
  schedule() { if (!this._raf) this._raf = requestAnimationFrame(() => { this._raf = 0; this.draw(); }); }
  destroy() { this.ro.disconnect(); cancelAnimationFrame(this._raf); }

  bounds() {
    const all = this.data.flat();
    let [x0, x1] = this.o.x || [Math.min(...all.map((p) => p[0]), 0), Math.max(...all.map((p) => p[0]), this.o.minSpanX)];
    let ys = all.map((p) => p[1]);
    if (this.marker) ys.push(this.marker[1]);
    let [y0, y1] = this.o.y || [Math.min(...ys, this.o.includeZero ? 0 : Infinity), Math.max(...ys, this.o.includeZero ? 0 : -Infinity)];
    if (!all.length && !this.o.y) { y0 = 0; y1 = this.o.minSpanY; }
    if (!this.o.x) [x0, x1] = niceBounds(x0, x1, this.o.minSpanX);
    if (!this.o.y) [y0, y1] = niceBounds(y0, y1, this.o.minSpanY);
    return { x0, x1, y0, y1 };
  }

  draw() {
    const c = this.c, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = c.clientWidth, H = c.clientHeight;
    if (!W || !H) return;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const g = this.ctx; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const font = cssVar('--font-sans') || 'sans-serif';
    const text3 = cssVar('--text-3'), grid = cssVar('--grid-line'), axis = cssVar('--grid-axis');
    const L = 52, R = 12, T = 12, B = 38;
    const pw = W - L - R, ph = H - T - B;
    const { x0, x1, y0, y1 } = this.bounds();
    const X = (x) => L + ((x - x0) / (x1 - x0)) * pw;
    const Y = (y) => T + ph - ((y - y0) / (y1 - y0)) * ph;
    this._map = { X, Y, x0, x1, y0, y1, L, T, pw, ph };

    g.font = `11px ${font}`; g.fillStyle = text3; g.strokeStyle = grid; g.lineWidth = 1;
    const sx = niceStep(x1 - x0, Math.max(3, Math.floor(pw / 70))), sy = niceStep(y1 - y0, Math.max(3, Math.floor(ph / 40)));
    g.textAlign = 'center'; g.textBaseline = 'top';
    for (let v = Math.ceil(x0 / sx) * sx; v <= x1 + 1e-9; v += sx) { const px = Math.round(X(v)) + 0.5; g.beginPath(); g.moveTo(px, T); g.lineTo(px, T + ph); g.stroke(); g.fillText(tickLabel(v, sx), px, T + ph + 6); }
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let v = Math.ceil(y0 / sy) * sy; v <= y1 + 1e-9; v += sy) { const py = Math.round(Y(v)) + 0.5; g.beginPath(); g.moveTo(L, py); g.lineTo(L + pw, py); g.stroke(); g.fillText(tickLabel(v, sy), L - 6, py); }
    // axes at zero (or edges)
    g.strokeStyle = axis; g.lineWidth = 1.2;
    const zx = x0 <= 0 && x1 >= 0 ? X(0) : L, zy = y0 <= 0 && y1 >= 0 ? Y(0) : T + ph;
    g.beginPath(); g.moveTo(L, zy); g.lineTo(L + pw, zy); g.moveTo(zx, T); g.lineTo(zx, T + ph); g.stroke();
    // labels
    g.fillStyle = cssVar('--text-2'); g.font = `600 11px ${font}`;
    g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(this.o.xLabel, L + pw / 2, H - 2);
    g.save(); g.translate(12, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText(this.o.yLabel, 0, 0); g.restore();

    // series
    g.save(); g.beginPath(); g.rect(L, T, pw, ph); g.clip();
    this.o.series.forEach((s, i) => {
      const pts = this.data[i]; if (!pts.length) return;
      const col = s.color.startsWith('--') ? cssVar(s.color) : s.color;
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2.2; g.lineJoin = 'round'; g.setLineDash(s.dash || []);
      if (s.type === 'scatter') {
        pts.forEach(([x, y]) => { g.beginPath(); g.arc(X(x), Y(y), 4.5, 0, Math.PI * 2); g.fill(); });
      } else {
        g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke();
      }
      g.setLineDash([]);
    });
    if (this.marker) {
      const [mx, my] = this.marker;
      g.fillStyle = cssVar('--text'); g.strokeStyle = cssVar('--accent'); g.lineWidth = 2.5;
      g.beginPath(); g.arc(X(mx), Y(my), 5, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.restore();
  }
}

/** Least-squares line through points: returns {m, c, r2}. */
export function linearFit(points) {
  const n = points.length; if (n < 2) return null;
  let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  points.forEach(([x, y]) => { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; });
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null;
  const m = (n * sxy - sx * sy) / d, c = (sy - m * sx) / n;
  const ssTot = syy - (sy * sy) / n; const ssRes = points.reduce((a, [x, y]) => a + (y - (m * x + c)) ** 2, 0);
  return { m, c, r2: ssTot > 1e-12 ? 1 - ssRes / ssTot : 1 };
}
