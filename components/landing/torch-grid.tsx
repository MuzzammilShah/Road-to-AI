'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

/*
 * The landing's interactive grid: a "torch" that follows the pointer (or a finger) over the
 * `.graph-grid` background, lighting the lines and dots under it and bowing them out like a liquid
 * lens that wobbles back into place as the torch moves. See LANDING.md, "The torch".
 *
 * The CSS grid stays the base layer and is all you see at rest. A small canvas (the torch's box, not
 * the whole grid) moves with the torch and holds the *lit* grid; it is masked by a soft radial falloff,
 * so it crossfades into the CSS grid exactly where its lines line up again. Elements inside with a
 * `data-torch` attribute get the torch position as CSS custom properties (`--torch-x/-y`, relative to
 * themselves) plus `--torch-r` and `--torch-i` (radius, 0..1 intensity) for their own CSS effects;
 * `data-torch="text"` elements also get the `.torch-text` class while the torch is lit.
 *
 * requestAnimationFrame only runs while something moves and stops once it all settles.
 */

/* Tuning. Lengths are in grid cells, so the effect scales with the smaller mobile grid. */
/** torch radius */
const RADIUS = 5.5;
/** lens strength: the bulge peaks at about 0.43 × this */
const LENS = 0.7;
/** lens width, as a share of the radius */
const SIGMA = 0.38;
/** the radius of the thicker "core" lines, as a share of the radius */
const CORE = 0.55;
/** seconds for the torch to catch up with the pointer (exponential smoothing) */
const GLIDE = 0.09;
/** seconds for the torch to fade in or out */
const FADE = 0.16;
/** spring pulling each grid crossing to its target (1/s²) */
const STIFFNESS = 170;
/** damping (1/s): with STIFFNESS this is underdamped (ζ ≈ 0.5), so it wobbles before it settles */
const DAMPING = 13;
/** pull towards the neighbours' displacement (1/s²): lets the wobble ripple outward */
const COUPLING = 50;
/** seconds of the torch's velocity the crossings are dragged along by (the liquid "wake") */
const WAKE = 0.012;
/** the most the wake may drag, in cells */
const WAKE_MAX = 0.5;
/** simulation sub-step, seconds */
const STEP = 1 / 120;
/** below this speed (px/s) and force (px/s²) on every crossing, the mesh counts as settled */
const SETTLED = 0.05;
const ACCEL_SETTLED = 0.5;
/** the lit grid's ink alpha: lines, the thicker core lines, dots (the CSS base is ~0.06 / 0.15) */
const LIT = {
  light: { line: 0.17, core: 0.16, dot: 0.4 },
  dark: { line: 0.2, core: 0.18, dot: 0.46 },
};

export function TorchGrid({ className, children }: { className?: string; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!root || !canvas || !ctx) return;
    return createTorch(root, canvas, ctx);
  }, []);

  return (
    <div ref={rootRef} className={cn('relative isolate overflow-hidden', className)}>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 opacity-0"
      />
      {children}
    </div>
  );
}

interface Target {
  el: HTMLElement;
  /** its offset from the grid's top-left corner, px */
  x: number;
  y: number;
}

/** wires the torch to `root`, draws into `canvas`; returns the cleanup */
function createTorch(root: HTMLElement, canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const glow = document.createElement('canvas');
  const glowCtx = glow.getContext('2d');
  if (!glowCtx) return;
  const gctx: CanvasRenderingContext2D = glowCtx;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motion.matches;

  // geometry
  let rect = root.getBoundingClientRect();
  let cell = 36;
  let radius = 198;
  let size = 0;
  let dpr = 1;
  let cols = 0;
  let rows = 0;
  // per crossing: displacement, velocity, target displacement
  let dx = new Float32Array(0);
  let dy = dx;
  let vx = dx;
  let vy = dx;
  let tx = dx;
  let ty = dx;
  // colours
  let ink = '#000';
  let paper = '#fff';
  let lit = LIT.light;
  let targets: Target[] = [];
  let texts: HTMLElement[] = [];

  // state: pointer, torch (glides after the pointer), intensity
  let px = 0;
  let py = 0;
  let torchX = 0;
  let torchY = 0;
  let active = false;
  let intensity = 0;
  let shown = false;
  let frame = 0;
  let last = 0;

  function measure() {
    rect = root.getBoundingClientRect();
    cell = Number.parseFloat(getComputedStyle(root).backgroundSize) || 36;
    radius = Math.round(cell * RADIUS);
    size = Math.ceil(2 * (radius + cell));
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    for (const c of [canvas, glow]) {
      c.width = Math.round(size * dpr);
      c.height = Math.round(size * dpr);
    }
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    const c = Math.floor(rect.width / cell) + 2;
    const r = Math.floor(rect.height / cell) + 2;
    if (c !== cols || r !== rows) {
      cols = c;
      rows = r;
      const n = cols * rows;
      dx = new Float32Array(n);
      dy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      tx = new Float32Array(n);
      ty = new Float32Array(n);
    }
    root.style.setProperty('--torch-r', `${radius}px`);
    measureTargets();
    readColours();
  }

  function measureTargets() {
    targets = [];
    texts = [];
    for (const el of root.querySelectorAll<HTMLElement>('[data-torch]')) {
      const b = el.getBoundingClientRect();
      targets.push({ el, x: b.left - rect.left, y: b.top - rect.top });
      if (el.dataset.torch === 'text') texts.push(el);
    }
  }

  function readColours() {
    const style = getComputedStyle(root);
    paper = style.backgroundColor;
    // the grid's accent, if the canvas can parse it (assigning an invalid colour is ignored)
    const probe = '#010203';
    ctx.fillStyle = probe;
    ctx.fillStyle = style.getPropertyValue('--grid-accent').trim();
    ink = ctx.fillStyle === probe ? style.color : (ctx.fillStyle as string);
    lit = document.documentElement.classList.contains('dark') ? LIT.dark : LIT.light;
  }

  // ---- input ----

  function point(clientX: number, clientY: number) {
    if (!shown) {
      // waking up: re-measure (cheap, once), and let the torch appear where the pointer is
      rect = root.getBoundingClientRect();
      measureTargets();
      if (intensity === 0) {
        torchX = clientX - rect.left;
        torchY = clientY - rect.top;
      }
    }
    px = clientX - rect.left;
    py = clientY - rect.top;
    active = true;
    wake();
  }

  function release() {
    active = false;
    wake();
  }

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') point(e.clientX, e.clientY);
  };
  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') release();
  };
  // Touch uses touch events, not pointer events: those get cancelled once the browser pans, and
  // passive listeners never block scrolling or pinch-zoom.
  const onTouch = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) point(t.clientX, t.clientY);
    else release();
  };
  const onScroll = () => {
    rect = root.getBoundingClientRect();
  };

  // ---- loop ----

  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function tick(now: number) {
    frame = 0;
    const dt = Math.min(Math.max((now - last) / 1000, 0), 1 / 30);
    last = now;
    const moving = step(dt);
    if (intensity > 0 && !shown) show();
    if (shown) render();
    if (moving) frame = requestAnimationFrame(tick);
    else if (intensity === 0) hide();
  }

  /** advances the torch and the mesh by `dt` seconds; true while anything still moves */
  function step(dt: number) {
    const goal = active ? 1 : 0;
    intensity += (goal - intensity) * (1 - Math.exp(-dt / FADE));
    if (Math.abs(goal - intensity) < 0.01) intensity = goal;

    const fromX = torchX;
    const fromY = torchY;
    const k = reduced ? 1 : 1 - Math.exp(-dt / GLIDE);
    torchX += (px - torchX) * k;
    torchY += (py - torchY) * k;
    if (Math.abs(px - torchX) < 0.05 && Math.abs(py - torchY) < 0.05) {
      torchX = px;
      torchY = py;
    }

    let moving = dt === 0 || intensity !== goal || torchX !== px || torchY !== py;
    if (reduced) {
      dx.fill(0);
      dy.fill(0);
      vx.fill(0);
      vy.fill(0);
    } else if (dt > 0) {
      moving = simulate(dt, (torchX - fromX) / dt, (torchY - fromY) / dt) || moving;
    }
    return moving;
  }

  /** the liquid lens: springs pull each crossing towards the lens bulge round the torch */
  function simulate(dt: number, velX: number, velY: number) {
    const sigma = radius * SIGMA;
    const s2 = sigma * sigma;
    const reach2 = (sigma * 2.6) ** 2;
    const amp = (cell * LENS * intensity) / sigma;
    // the wake: dragged along the torch's velocity, capped
    let wx = velX * WAKE;
    let wy = velY * WAKE;
    const wl = Math.hypot(wx, wy);
    const wmax = cell * WAKE_MAX;
    if (wl > wmax) {
      wx *= wmax / wl;
      wy *= wmax / wl;
    }
    wx *= intensity;
    wy *= intensity;

    for (let j = 0; j < rows; j++) {
      const oy = j * cell - torchY;
      for (let k = 0; k < cols; k++) {
        const i = j * cols + k;
        const ox = k * cell - torchX;
        const d2 = ox * ox + oy * oy;
        if (d2 > reach2) {
          tx[i] = 0;
          ty[i] = 0;
          continue;
        }
        // A·(r/σ)·e^{-(r/σ)²} outward, plus the wake
        const g = Math.exp(-d2 / s2);
        tx[i] = ox * amp * g + wx * g;
        ty[i] = oy * amp * g + wy * g;
      }
    }

    const steps = Math.ceil(dt / STEP);
    const h = dt / steps;
    let moving = false;
    for (let s = 0; s < steps; s++) {
      moving = false;
      for (let j = 0; j < rows; j++) {
        for (let k = 0; k < cols; k++) {
          const i = j * cols + k;
          const l = k > 0 ? i - 1 : i;
          const r = k < cols - 1 ? i + 1 : i;
          const u = j > 0 ? i - cols : i;
          const d = j < rows - 1 ? i + cols : i;
          const lapX = dx[l] + dx[r] + dx[u] + dx[d] - 4 * dx[i];
          const lapY = dy[l] + dy[r] + dy[u] + dy[d] - 4 * dy[i];
          const ax = STIFFNESS * (tx[i] - dx[i]) - DAMPING * vx[i] + COUPLING * lapX;
          const ay = STIFFNESS * (ty[i] - dy[i]) - DAMPING * vy[i] + COUPLING * lapY;
          vx[i] += ax * h;
          vy[i] += ay * h;
          // (the rest point isn't the target itself: the coupling shifts it, so test the forces)
          if (Math.abs(ax) > ACCEL_SETTLED || Math.abs(ay) > ACCEL_SETTLED) moving = true;
        }
      }
      for (let i = 0; i < dx.length; i++) {
        dx[i] += vx[i] * h;
        dy[i] += vy[i] * h;
      }
    }

    if (moving) return true;
    for (let i = 0; i < dx.length; i++) {
      if (Math.abs(vx[i]) > SETTLED || Math.abs(vy[i]) > SETTLED) return true;
    }
    return false;
  }

  // ---- drawing ----

  /** traces every grid line inside the box from (x0, y0), `size` px square, through the crossings */
  function trace(c: CanvasRenderingContext2D, x0: number, y0: number) {
    const k0 = clamp(Math.floor(x0 / cell), 0, cols - 1);
    const k1 = clamp(Math.ceil((x0 + size) / cell), 0, cols - 1);
    const j0 = clamp(Math.floor(y0 / cell), 0, rows - 1);
    const j1 = clamp(Math.ceil((y0 + size) / cell), 0, rows - 1);
    // a CSS grid line covers [k·cell, k·cell + 1): its centre is +0.5
    const X = (i: number, k: number) => k * cell + 0.5 + dx[i];
    const Y = (i: number, j: number) => j * cell + 0.5 + dy[i];
    c.beginPath();
    // horizontal lines: a quadratic through each crossing, joined at the midpoints (smooth)
    for (let j = j0; j <= j1; j++) {
      let i = j * cols + k0;
      c.moveTo(X(i, k0), Y(i, j));
      for (let k = k0 + 1; k < k1; k++) {
        i = j * cols + k;
        c.quadraticCurveTo(
          X(i, k),
          Y(i, j),
          (X(i, k) + X(i + 1, k + 1)) / 2,
          (Y(i, j) + Y(i + 1, j)) / 2,
        );
      }
      i = j * cols + k1;
      c.lineTo(X(i, k1), Y(i, j));
    }
    // vertical lines
    for (let k = k0; k <= k1; k++) {
      let i = j0 * cols + k;
      c.moveTo(X(i, k), Y(i, j0));
      for (let j = j0 + 1; j < j1; j++) {
        i = j * cols + k;
        c.quadraticCurveTo(
          X(i, k),
          Y(i, j),
          (X(i, k) + X(i + cols, k)) / 2,
          (Y(i, j) + Y(i + cols, j + 1)) / 2,
        );
      }
      i = j1 * cols + k;
      c.lineTo(X(i, k), Y(i, j1));
    }
    return [k0, k1, j0, j1] as const;
  }

  /** keeps what is drawn on `c` only inside a soft radial falloff of `r` px round the torch */
  function fade(c: CanvasRenderingContext2D, x0: number, y0: number, r: number, alpha: number) {
    const g = c.createRadialGradient(torchX, torchY, 0, torchX, torchY, r);
    for (let s = 0; s <= 8; s++) {
      const t = s / 8;
      g.addColorStop(t, `rgba(0,0,0,${1 - smoothstep(0.25, 1, t)})`);
    }
    c.globalCompositeOperation = 'destination-in';
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(x0, y0, size, size);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }

  function render() {
    // whole px, so 1px lines stay as crisp as the CSS ones
    const x0 = Math.round(torchX - size / 2);
    const y0 = Math.round(torchY - size / 2);
    canvas.style.transform = `translate3d(${x0}px, ${y0}px, 0)`;

    // the thicker core lines, drawn apart and faded to the core, then laid over the thin ones
    gctx.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
    gctx.clearRect(x0, y0, size, size);
    trace(gctx, x0, y0);
    gctx.strokeStyle = ink;
    gctx.lineWidth = 2.25;
    gctx.stroke();
    fade(gctx, x0, y0, radius * CORE, 1);

    ctx.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = paper;
    ctx.fillRect(x0, y0, size, size);

    const [k0, k1, j0, j1] = trace(ctx, x0, y0);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.globalAlpha = lit.line;
    ctx.stroke();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = lit.core;
    ctx.drawImage(glow, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);

    // dots on the crossings (the CSS dot sits on the line's top-left corner), larger near the centre
    const core2 = (radius * CORE) ** 2;
    ctx.beginPath();
    for (let j = j0; j <= j1; j++) {
      for (let k = k0; k <= k1; k++) {
        const i = j * cols + k;
        const x = k * cell + dx[i];
        const y = j * cell + dy[i];
        const ox = k * cell - torchX;
        const oy = j * cell - torchY;
        const r = 1.2 + 1.1 * Math.exp(-(ox * ox + oy * oy) / core2);
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    ctx.globalAlpha = lit.dot;
    ctx.fillStyle = ink;
    ctx.fill();

    fade(ctx, x0, y0, radius, intensity);

    root.style.setProperty('--torch-i', intensity.toFixed(3));
    for (const t of targets) {
      t.el.style.setProperty('--torch-x', `${(torchX - t.x).toFixed(1)}px`);
      t.el.style.setProperty('--torch-y', `${(torchY - t.y).toFixed(1)}px`);
    }
  }

  function show() {
    shown = true;
    canvas.style.opacity = '1';
    for (const el of texts) el.classList.add('torch-text');
  }

  /** back to exactly the static page */
  function hide() {
    shown = false;
    canvas.style.opacity = '0';
    root.style.removeProperty('--torch-i');
    for (const el of texts) el.classList.remove('torch-text');
  }

  // ---- wiring ----

  measure();
  const resize = new ResizeObserver(() => {
    measure();
    if (shown) render();
  });
  resize.observe(root);
  // theme switch: new colours, redrawn at once so the view transition's snapshot already has them
  const theme = new MutationObserver(() => {
    readColours();
    if (shown) render();
  });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const onMotion = (e: MediaQueryListEvent) => {
    reduced = e.matches;
    wake();
  };
  motion.addEventListener('change', onMotion);

  const passive = { passive: true } as const;
  root.addEventListener('pointermove', onPointerMove, passive);
  root.addEventListener('pointerleave', onPointerLeave, passive);
  root.addEventListener('touchstart', onTouch, passive);
  root.addEventListener('touchmove', onTouch, passive);
  root.addEventListener('touchend', onTouch, passive);
  root.addEventListener('touchcancel', onTouch, passive);
  window.addEventListener('scroll', onScroll, passive);

  return () => {
    cancelAnimationFrame(frame);
    frame = 0;
    resize.disconnect();
    theme.disconnect();
    motion.removeEventListener('change', onMotion);
    root.removeEventListener('pointermove', onPointerMove);
    root.removeEventListener('pointerleave', onPointerLeave);
    root.removeEventListener('touchstart', onTouch);
    root.removeEventListener('touchmove', onTouch);
    root.removeEventListener('touchend', onTouch);
    root.removeEventListener('touchcancel', onTouch);
    window.removeEventListener('scroll', onScroll);
    hide();
    for (const t of targets) {
      t.el.style.removeProperty('--torch-x');
      t.el.style.removeProperty('--torch-y');
    }
    root.style.removeProperty('--torch-r');
  };
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(Math.max(v, lo), hi);
}

function smoothstep(a: number, b: number, t: number) {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
}
