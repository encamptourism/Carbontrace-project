import { useEffect, useRef } from "react";

// Every colour is split into this many contour steps, so the land reads as relief and not as flat slabs.
const STEPS = 4;
function contours(colors) {
  const rgb = colors.map((c) => [1, 3, 5].map((o) => parseInt(c.slice(o, o + 2), 16)));
  return rgb.slice(0, -1).flatMap((c, i) => Array.from({ length: STEPS }, (_, k) => c.map((v, q) => v + ((rgb[i + 1][q] - v) * k) / STEPS))).concat([rgb.at(-1)]);
}

// Layered relief map, drawn from `seed`: same seed, same land. `colors` run from low ground to high.
// `low` keeps one side at the lowest (darkest) level so text can sit on it: "left", "bottom" or unset.
function field(seed, w, h, low, scale) {
  let s = 2166136261;
  for (const c of String(seed)) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
  const waves = Array.from({ length: 9 }, (_, i) => {
    const a = rnd() * 6.283, f = (0.0052 + i * 0.0034) / scale;
    return [Math.cos(a) * f, Math.sin(a) * f, rnd() * 6.283, 1 / (1 + i * 0.75)];
  });
  const total = waves.reduce((t, v) => t + v[3], 0);
  const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  return (x, y) => {
    const wx = x + 38 * scale * Math.sin(y * 0.009 / scale + waves[0][2]), wy = y + 38 * scale * Math.sin(x * 0.008 / scale + waves[1][2]);
    let v = 0;
    for (const [fx, fy, ph, amp] of waves) v += amp * Math.sin(wx * fx + wy * fy + ph);
    v = 0.5 + (0.8 * v) / total;
    if (!low) return v;
    const rise = low === "left" ? smooth((x / w - 0.38) / 0.5) : smooth((0.62 - y / h) / 0.6);
    return v * 0.5 - 0.42 + rise * 0.87;
  };
}

function draw(canvas, { seed, colors, low, scale }, top) {
  const w = canvas.width, h = canvas.height, rgb = contours(colors), n = rgb.length;
  if (!w || !h) return;
  const G = 4, gw = Math.ceil(w / G) + 2, gh = Math.ceil(h / G) + 2; // coarse grid, smoothed up to full size
  // beside the text there is no room for land on a narrow screen, so it goes above
  const f = field(seed, w, h, low === "left" && w < 760 ? "bottom" : low, scale), grid = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) grid[j * gw + i] = Math.min(n - 0.01, Math.max(0, f(i * G, j * G) * n));
  const map = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const j = (y / G) | 0, v = y / G - j;
    for (let x = 0; x < w; x++) {
      const i = (x / G) | 0, u = x / G - i, k = j * gw + i;
      map[y * w + x] = (grid[k] * (1 - u) + grid[k + 1] * u) * (1 - v) + (grid[k + gw] * (1 - u) + grid[k + gw + 1] * u) * v;
    }
  }
  const ctx = canvas.getContext("2d"), img = ctx.createImageData(w, h), px = img.data;
  const paint = (limit) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x, t = Math.min(map[p], limit), b = t | 0;
      const slope = Math.abs(t - Math.min(map[x ? p - 1 : p], limit)) + Math.abs(t - Math.min(map[y ? p - w : p], limit)) + 1e-4;
      const mix = b ? Math.min(1, (t - b) / slope) : 1; // soften the cut edge
      // light from the top left: a higher sheet there throws a shadow here
      let shade = 1;
      for (let o = 1; o <= 5 && o <= x && o <= y; o++) if (Math.min(map[p - o * w - o], limit) >= b + 1) { shade = 0.8 + o * 0.036; break; }
      const c = rgb[b], d = rgb[b ? b - 1 : 0];
      for (let q = 0; q < 3; q++) px[p * 4 + q] = (d[q] + (c[q] - d[q]) * mix) * shade;
      px[p * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  };
  paint(top ?? n);
  return paint;
}

export default function Terrain({ seed, colors, low, scale = 1, build = false }) {
  const ref = useRef(null);
  const key = colors.join();
  useEffect(() => {
    const canvas = ref.current, box = canvas.parentElement, opts = { seed, colors: key.split(","), low, scale };
    let timer, first = build && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const render = () => {
      const w = Math.min(1800, box.clientWidth), h = Math.min(1100, box.clientHeight);
      if (canvas.width === w && canvas.height === h && !first) return;
      clearInterval(timer);
      canvas.width = w; canvas.height = h;
      const n = contours(opts.colors).length, paint = draw(canvas, opts, first ? 0.99 : undefined);
      if (first && paint) { // the land goes up one sheet at a time, once
        let level = 1;
        timer = setInterval(() => { paint(++level - 0.01); if (level > n) clearInterval(timer); }, 45);
      }
      first = false;
    };
    canvas.width = 0;
    render();
    const ro = new ResizeObserver(render);
    ro.observe(box);
    return () => { ro.disconnect(); clearInterval(timer); };
  }, [seed, key, low, scale, build]);
  return <canvas ref={ref} className="terrain" style={{ background: colors[0] }} aria-hidden />;
}
