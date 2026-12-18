/* Shared helpers: theme toggle, KaTeX rendering, canvas setup, step player, tweens, RNG. */
(function () {
  const root = document.documentElement;
  function savedTheme() { try { return localStorage.getItem('nb-theme'); } catch (e) { return null; } }
  function setTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem('nb-theme', t); } catch (e) {}
    document.dispatchEvent(new CustomEvent('themechange'));
  }
  root.dataset.theme = savedTheme() ||
    (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

  function renderMath(el) {
    if (window.renderMathInElement) {
      renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\(', right: '\\)', display: false },
        ],
        throwOnError: false,
      });
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-theme-toggle]').forEach(b =>
      b.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark')));
    renderMath(document.body);
  });

  /* ---- canvas ---- */
  function setupCanvas(cv, draw) {
    const ctx = cv.getContext('2d');
    let w = 0, h = 0;
    function resize() {
      const r = cv.getBoundingClientRect();
      const d = window.devicePixelRatio || 1;
      w = r.width; h = r.height;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      draw(ctx, w, h);
    }
    new ResizeObserver(resize).observe(cv);
    return { redraw: () => w && draw(ctx, w, h), get w() { return w; }, get h() { return h; } };
  }
  function cssVar(name, el) { return getComputedStyle(el || root).getPropertyValue(name).trim(); }
  function pointer(cv, e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  function arrow(ctx, x0, y0, x1, y1, color, width, head) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    if (L < 1) return;
    head = Math.min(head || 14, L * 0.6);
    const ux = dx / L, uy = dy / L;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * head * 0.8, y1 - uy * head * 0.8); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - ux * head - uy * head * 0.5, y1 - uy * head + ux * head * 0.5);
    ctx.lineTo(x1 - ux * head + uy * head * 0.5, y1 - uy * head - ux * head * 0.5);
    ctx.closePath(); ctx.fill();
  }

  /* ---- step player (prev / play / next + dots) ---- */
  const ICON = {
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    play: '<svg class="play" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg><svg class="pause" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  };
  class Stepper {
    constructor(fig, steps, onStep) {
      this.steps = steps; this.onStep = onStep; this.i = 0; this.timer = null;
      const bar = document.createElement('div');
      bar.innerHTML = `
        <div class="st-row"><span class="st-tag"></span><span class="st-instr"></span></div>
        <p class="st-caption" aria-live="polite"></p>
        <div class="st-bar">
          <button class="round st-prev" aria-label="Previous step">${ICON.prev}</button>
          <button class="round st-play" aria-label="Play steps">${ICON.play}</button>
          <button class="round st-next" aria-label="Next step">${ICON.next}</button>
          <div class="st-dots"></div>
        </div>`;
      fig.appendChild(bar);
      this.tag = bar.querySelector('.st-tag'); this.instr = bar.querySelector('.st-instr');
      this.cap = bar.querySelector('.st-caption'); this.dots = bar.querySelector('.st-dots');
      this.dots.innerHTML = steps.map((_, k) => `<button class="dot" aria-label="Step ${k + 1}"></button>`).join('');
      [...this.dots.children].forEach((d, k) => d.onclick = () => { this.stop(); this.go(k); });
      bar.querySelector('.st-prev').onclick = () => { this.stop(); this.go(this.i - 1); };
      bar.querySelector('.st-next').onclick = () => { this.stop(); this.go(this.i + 1); };
      this.playBtn = bar.querySelector('.st-play');
      this.playBtn.onclick = () => this.timer ? this.stop() : this.play();
      this.go(0, true);
    }
    go(k, silent) {
      k = Math.max(0, Math.min(this.steps.length - 1, k));
      this.i = k;
      const s = this.steps[k];
      this.tag.textContent = s.turn ? 'Your turn' : `Step ${k + 1}`;
      this.tag.classList.toggle('turn', !!s.turn);
      this.instr.textContent = s.instr || '';
      this.cap.innerHTML = s.text;
      renderMath(this.cap);
      [...this.dots.children].forEach((d, j) => { d.classList.toggle('done', j < k); d.classList.toggle('on', j === k); });
      this.onStep(k, s, !!silent);
    }
    play() {
      if (this.i >= this.steps.length - 1) this.go(0);
      this.playBtn.classList.add('playing');
      this.timer = setInterval(() => {
        if (this.i >= this.steps.length - 1) { this.stop(); return; }
        this.go(this.i + 1);
      }, 5500);
    }
    stop() { clearInterval(this.timer); this.timer = null; this.playBtn.classList.remove('playing'); }
  }

  /* ---- tween range inputs (fires 'input' so listeners update) ---- */
  const running = new WeakMap();
  function tweenInputs(pairs, ms) {
    ms = ms || 900;
    const t0 = performance.now();
    const from = pairs.map(([inp]) => +inp.value);
    const token = {};
    pairs.forEach(([inp]) => running.set(inp, token));
    function frame(now) {
      const t = Math.min(1, (now - t0) / ms);
      const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      pairs.forEach(([inp, to], i) => {
        if (running.get(inp) !== token) return;
        inp.value = from[i] + (to - from[i]) * e;
        inp.dispatchEvent(new Event('input'));
      });
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function tween(ms, onT, onDone) {
    const t0 = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - t0) / ms);
      onT(t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
      if (t < 1) requestAnimationFrame(frame); else if (onDone) onDone();
    }
    requestAnimationFrame(frame);
  }

  /* ---- seeded random numbers ---- */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gauss(r) {
    let u = 0; while (u === 0) u = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
  }

  /* ---- eigenvalues of a real symmetric matrix (cyclic Jacobi) ---- */
  function eigSym(A, n) {
    const a = A.slice();
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p * n + q] * a[p * n + q];
      if (off < 1e-20) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        const apq = a[p * n + q];
        if (Math.abs(apq) < 1e-14) continue;
        const th = (a[q * n + q] - a[p * n + p]) / (2 * apq);
        const t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k * n + p], akq = a[k * n + q];
          a[k * n + p] = c * akp - s * akq; a[k * n + q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p * n + k], aqk = a[q * n + k];
          a[p * n + k] = c * apk - s * aqk; a[q * n + k] = s * apk + c * aqk;
        }
      }
    }
    const ev = []; for (let i = 0; i < n; i++) ev.push(a[i * n + i]);
    return ev.sort((x, y) => y - x);
  }

  window.NB = { setupCanvas, cssVar, pointer, arrow, Stepper, tweenInputs, tween, rng, gauss, eigSym, renderMath };
})();
