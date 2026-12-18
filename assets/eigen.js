/* Animations for the eigenvalue note */
(function () {
  const C = (fig) => ({
    ink: NB.cssVar('--anim-ink', fig), soft: NB.cssVar('--anim-soft', fig), line: NB.cssVar('--anim-line', fig),
    acc: NB.cssVar('--anim-accent', fig), pos: NB.cssVar('--anim-pos', fig), neg: NB.cssVar('--anim-neg', fig),
    hl: NB.cssVar('--anim-hl', fig),
  });
  const fmt = (v, d = 2) => (v < -0.0049 ? '−' : '') + Math.abs(v).toFixed(d);

  /* real eigenpairs of a general 2x2 [[a,b],[c,d]] */
  function eig2(a, b, c, d) {
    const tr = a + d, det = a * d - b * c, disc = tr * tr / 4 - det;
    if (disc < -1e-9) return { complex: true, re: tr / 2, im: Math.sqrt(-disc) };
    const r = Math.sqrt(Math.max(disc, 0));
    return {
      complex: false,
      pairs: [tr / 2 + r, tr / 2 - r].map(l => {
        let v;
        if (Math.abs(b) > 1e-9) v = [b, l - a];
        else if (Math.abs(c) > 1e-9) v = [l - d, c];
        else v = Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1];
        const n = Math.hypot(v[0], v[1]); return { l, v: [v[0] / n, v[1] / n] };
      }),
    };
  }

  /* =============== 1. Aim the arrow =============== */
  (function aim() {
    const fig = document.getElementById('eig-aim'); if (!fig) return;
    const cv = fig.querySelector('canvas');
    const ins = ['a', 'b', 'c', 'd'].map(n => fig.querySelector(`input[name=${n}]`));
    const outs = ['a', 'b', 'c', 'd'].map(n => fig.querySelector(`output[for=m${n}]`));
    const big = fig.querySelector('[data-out=angle]'), sub = fig.querySelector('[data-out=angle-sub]');
    const eigOut = fig.querySelector('[data-out=eig]');
    const morphBtn = fig.querySelector('[data-act=morph]');
    const presets = fig.querySelectorAll('[data-preset]');
    const R = 3.3;
    let v = [1, 0.25], step = 0, showEig = false, t = 0, dragging = false, geo = {};

    const A = () => ins.map(i => +i.value);
    function draw(ctx, w, h) {
      const c = C(fig);
      const [a, b, cc, d] = A();
      const M = [1 - t + t * a, t * b, t * cc, 1 - t + t * d]; // morph I -> A
      const s = Math.min(w, h) / (2 * R), ox = w / 2, oy = h / 2;
      geo = { s, ox, oy };
      const X = x => ox + x * s, Y = y => oy - y * s;
      const T = (x, y) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y];
      ctx.clearRect(0, 0, w, h);
      // (warped) grid
      ctx.lineWidth = 1;
      for (let k = -8; k <= 8; k++) {
        ctx.strokeStyle = k === 0 ? 'rgba(255,255,255,.28)' : c.line;
        let p = T(k, -8), q = T(k, 8);
        ctx.beginPath(); ctx.moveTo(X(p[0]), Y(p[1])); ctx.lineTo(X(q[0]), Y(q[1])); ctx.stroke();
        p = T(-8, k); q = T(8, k);
        ctx.beginPath(); ctx.moveTo(X(p[0]), Y(p[1])); ctx.lineTo(X(q[0]), Y(q[1])); ctx.stroke();
      }
      // unit circle -> ellipse
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) { const an = i / 120 * 2 * Math.PI, p = T(Math.cos(an), Math.sin(an)); i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }
      ctx.strokeStyle = c.acc; ctx.globalAlpha = .45; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
      // eigen lines
      const E = eig2(a, b, cc, d);
      if (showEig && !E.complex) {
        E.pairs.forEach((pr, i) => {
          ctx.strokeStyle = i ? c.pos : c.hl; ctx.lineWidth = 2; ctx.setLineDash([8, 7]);
          ctx.beginPath(); ctx.moveTo(X(-9 * pr.v[0]), Y(-9 * pr.v[1])); ctx.lineTo(X(9 * pr.v[0]), Y(9 * pr.v[1])); ctx.stroke();
          ctx.setLineDash([]);
          const lx = X(2.6 * pr.v[0] * (pr.v[1] < -0.2 ? -1 : 1)), ly = Y(2.6 * pr.v[1] * (pr.v[1] < -0.2 ? -1 : 1));
          ctx.fillStyle = i ? c.pos : c.hl; ctx.font = '800 14px Nunito, sans-serif';
          ctx.fillText(`λ = ${fmt(pr.l)}`, Math.min(lx + 8, w - 70), Math.max(ly - 8, 16));
        });
      }
      // arrows: v and Av (always w.r.t. full A)
      const Av = [a * v[0] + b * v[1], cc * v[0] + d * v[1]];
      const nv = Math.hypot(v[0], v[1]), nA = Math.hypot(Av[0], Av[1]);
      let ang = nA < 1e-6 ? 0 : Math.acos(Math.max(-1, Math.min(1, (v[0] * Av[0] + v[1] * Av[1]) / (nv * nA)))) * 180 / Math.PI;
      const aligned = nA < 1e-6 || ang < 1.5 || ang > 178.5;
      // angle arc
      if (nA > 1e-6 && !aligned) {
        const a0 = Math.atan2(v[1], v[0]), a1 = Math.atan2(Av[1], Av[0]);
        let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, 38, -a0, -(a0 + da), da > 0); ctx.closePath();
        ctx.fillStyle = c.acc; ctx.globalAlpha = .35; ctx.fill(); ctx.globalAlpha = 1;
      }
      NB.arrow(ctx, ox, oy, X(Av[0]), Y(Av[1]), aligned ? c.pos : c.acc, 7, 20);
      NB.arrow(ctx, ox, oy, X(v[0]), Y(v[1]), c.ink, 2.5, 12);
      ctx.font = '800 15px Nunito, sans-serif';
      ctx.fillStyle = aligned ? c.pos : c.acc; ctx.fillText('Av', X(Av[0]) + 10, Y(Av[1]) + 5);
      // bead
      ctx.beginPath(); ctx.arc(X(v[0]), Y(v[1]), 13, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
      ctx.beginPath(); ctx.arc(X(v[0]), Y(v[1]), 8, 0, 7); ctx.fillStyle = c.ink; ctx.fill();
      ctx.fillStyle = c.ink; ctx.fillText('v', X(v[0]) + 14, Y(v[1]) - 12);

      // readouts
      outs.forEach((o, i) => o.textContent = fmt(A()[i], 1));
      if (nA < 1e-6) { big.textContent = 'Av = 0'; sub.textContent = 'v is squashed to zero → eigenvalue λ = 0'; }
      else if (aligned) {
        const lamv = (ang > 90 ? -1 : 1) * nA / nv;
        big.textContent = `Eigen-direction! λ ≈ ${fmt(lamv)}`; sub.textContent = 'Av lies on the same line as v';
      } else { big.textContent = `${ang.toFixed(1)}°`; sub.textContent = 'Tilt of Av off v’s line'; }
      big.classList.toggle('ok', aligned);
      eigOut.textContent = E.complex
        ? `λ = ${fmt(E.re)} ± ${E.im.toFixed(2)}j (complex: no real eigen-direction)`
        : `λ₁ = ${fmt(E.pairs[0].l)}, λ₂ = ${fmt(E.pairs[1].l)}`;
    }
    const cvs = NB.setupCanvas(cv, draw);
    ins.forEach(i => i.addEventListener('input', () => { presets.forEach(p => p.classList.remove('on')); cvs.redraw(); }));

    cv.addEventListener('pointerdown', e => {
      dragging = true; cv.setPointerCapture(e.pointerId); move(e);
    });
    function move(e) {
      if (!dragging) return;
      const [px, py] = NB.pointer(cv, e);
      let x = (px - geo.ox) / geo.s, y = (geo.oy - py) / geo.s;
      const n = Math.hypot(x, y); if (n < .25) { x *= .25 / n; y *= .25 / n; }
      v = [x, y]; cvs.redraw();
    }
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', () => dragging = false);
    cv.addEventListener('pointercancel', () => dragging = false);

    function morph(to, ms) {
      const from = t;
      NB.tween(ms || 1400, e => { t = from + (to - from) * e; cvs.redraw(); });
      morphBtn.classList.toggle('on', to === 1);
      morphBtn.textContent = to === 1 ? 'Undo transform' : 'Transform the plane';
    }
    morphBtn.addEventListener('click', () => morph(t > .5 ? 0 : 1));
    const P = {
      sym: [2, 1, 1, 2], diag: [2, 0, 0, 0.5], shear: [1, 1, 0, 1], rot: [0, -1, 1, 0], flip: [1, 2, 2, -2],
    };
    presets.forEach(btn => btn.addEventListener('click', () => {
      const p = P[btn.dataset.preset];
      NB.tweenInputs(ins.map((inp, i) => [inp, p[i]]), 700);
      setTimeout(() => { presets.forEach(q => q.classList.toggle('on', q === btn)); }, 720);
    }));

    new NB.Stepper(fig, [
      { text: 'The thin arrow is the input \\(v\\). The thick purple arrow is \\(Av\\): where the matrix sends it.' },
      { text: 'Usually \\(Av\\) points somewhere new. The matrix <b>tilts</b> \\(v\\) off its line, and the number on top says by how much.' },
      { turn: true, instr: 'Drag the bead', text: 'Aim \\(v\\) so that \\(Av\\) lands on the same line (0° or 180°). There are exactly two such lines here.' },
      { text: 'Those lucky lines are the <b>eigenvectors</b>. Along them \\(A\\) only stretches: \\(Av = \\lambda v\\). The stretch factor \\(\\lambda\\) is the eigenvalue.' },
      { text: 'Watch the whole plane transform. The grid warps, but each dashed eigen-line maps onto itself.' },
      { turn: true, instr: 'Try the presets', text: 'Try <b>rotation</b>: every arrow gets turned, so no real eigen-direction exists (λ is complex). Try <b>shear</b>: only one line survives.' },
    ], (k, s, silent) => {
      step = k; showEig = k >= 3;
      if (!silent) {
        if (k <= 2) { NB.tweenInputs(ins.map((inp, i) => [inp, [2, 1, 1, 2][i]]), 600); if (t > 0) morph(0, 600); }
        if (k === 0) v = [1, 0.25];
        if (k === 4) { setTimeout(() => morph(1), 300); }
        if (k === 5 && t > 0) morph(0, 600);
      }
      cvs.redraw();
    });
  })();

  /* =============== 2. Correlation -> eigen spectrum =============== */
  (function spectrum() {
    const fig = document.getElementById('eig-spec'); if (!fig) return;
    const cv = fig.querySelector('canvas');
    const par = fig.querySelector('input[name=par]'), Min = fig.querySelector('input[name=M]');
    const parOut = fig.querySelector('output[for=par]'), parLab = fig.querySelector('[data-lab=par]'), Mout = fig.querySelector('output[for=M]');
    const modelBtns = fig.querySelectorAll('[data-model]');
    const big = fig.querySelector('[data-out=rank]'), lamOut = fig.querySelector('[data-out=lmax]');
    let model = 'exp', step = 0, cache = null;

    function corrRow(M) {
      const row = new Float64Array(M);
      if (model === 'exp') { const r = +par.value; for (let k = 0; k < M; k++) row[k] = Math.pow(r, k); }
      else {
        // one-ring, ULA with d = λ/2, uniform angles in [-Δ, Δ] around broadside:
        // R_mn = (1/2Δ) ∫ exp(jπ(m-n) sinθ) dθ  -> real because the spread is symmetric
        const D = (+par.value) * Math.PI / 180, K = 400;
        for (let k = 0; k < M; k++) {
          let acc = 0;
          for (let i = 0; i < K; i++) { const th = -D + (i + .5) * 2 * D / K; acc += Math.cos(Math.PI * k * Math.sin(th)); }
          row[k] = acc / K;
        }
      }
      return row;
    }
    function compute() {
      const M = +Min.value, row = corrRow(M), Rm = new Float64Array(M * M);
      for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) Rm[i * M + j] = row[Math.abs(i - j)];
      const ev = NB.eigSym(Rm, M).map(x => Math.max(x, 0));
      const tot = ev.reduce((s, x) => s + x, 0);
      let acc = 0, k90 = 0; while (k90 < M && acc < 0.9 * tot) acc += ev[k90++];
      cache = { M, Rm, ev, k90 };
    }
    function draw(ctx, w, h) {
      if (!cache) compute();
      const c = C(fig), { M, Rm, ev, k90 } = cache;
      ctx.clearRect(0, 0, w, h);
      const stacked = w < 520;
      const pad = 14;
      const hmSize = stacked ? Math.min(w - 2 * pad, h * 0.45) : Math.min(h - 2 * pad - 20, w * 0.45);
      const hx = stacked ? (w - hmSize) / 2 : pad, hy = pad + 18;
      // heatmap
      const cell = hmSize / M;
      const accRGB = [139, 124, 255], negRGB = [255, 107, 127];
      for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
        const val = Rm[i * M + j], col = val >= 0 ? accRGB : negRGB, al = Math.min(1, Math.abs(val));
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(0.06 + 0.94 * al).toFixed(3)})`;
        ctx.fillRect(hx + j * cell, hy + i * cell, Math.ceil(cell), Math.ceil(cell));
      }
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.strokeRect(hx, hy, hmSize, hmSize);
      ctx.fillStyle = c.soft; ctx.font = '700 13px Nunito, sans-serif';
      ctx.fillText(`R  (${M} × ${M})   antenna m ↓  n →`, hx, hy - 6);
      // bars
      const bx = stacked ? pad : hx + hmSize + 34, by = stacked ? hy + hmSize + 46 : hy;
      const bw = stacked ? w - 2 * pad : w - bx - pad, bh = stacked ? h - by - 30 : hmSize;
      const top = Math.max(ev[0], 1.2) * 1.08;
      ctx.fillStyle = c.soft; ctx.fillText('eigenvalues of R, sorted', bx, by - 6);
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.stroke();
      const gap = M > 40 ? 1 : 2, barW = (bw - 4) / M;
      ev.forEach((l, i) => {
        const hh = l / top * bh;
        ctx.fillStyle = i < k90 ? c.hl : 'rgba(255,255,255,.28)';
        ctx.fillRect(bx + 3 + i * barW, by + bh - hh, Math.max(barW - gap, 1), hh);
      });
      // i.i.d. level (λ = 1)
      const y1 = by + bh - bh / top;
      ctx.setLineDash([5, 5]); ctx.strokeStyle = c.pos; ctx.beginPath(); ctx.moveTo(bx, y1); ctx.lineTo(bx + bw, y1); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = c.pos; ctx.fillText('λ = 1  (uncorrelated level)', bx + bw - 175, y1 - 6);
      {
        ctx.fillStyle = c.hl; ctx.font = '800 13px Nunito, sans-serif';
        ctx.fillText(`yellow: ${k90} directions carry 90% of the energy`, bx, by + bh + 20);
      }
      big.textContent = `${k90} / ${M}`;
      lamOut.textContent = ev[0].toFixed(2);
      Mout.textContent = M;
      parOut.textContent = model === 'exp' ? (+par.value).toFixed(2) : `${(+par.value).toFixed(0)}°`;
    }
    const cvs = NB.setupCanvas(cv, draw);
    const update = () => { cache = null; cvs.redraw(); };
    par.addEventListener('input', update); Min.addEventListener('input', update);
    function setModel(m, val) {
      model = m;
      modelBtns.forEach(b => b.classList.toggle('on', b.dataset.model === m));
      if (m === 'exp') { par.min = 0; par.max = 0.99; par.step = 0.01; parLab.textContent = 'r'; }
      else { par.min = 1; par.max = 90; par.step = 1; parLab.textContent = 'Δ'; }
      par.value = val != null ? val : (m === 'exp' ? 0.7 : 20);
      update();
    }
    modelBtns.forEach(b => b.addEventListener('click', () => setModel(b.dataset.model)));

    new NB.Stepper(fig, [
      { text: 'Each square is \\(R_{mn}\\): how alike antennas \\(m\\) and \\(n\\) behave. The diagonal is 1 (every antenna with itself).' },
      { text: 'No correlation: \\(R = I\\). Every eigenvalue equals 1, so the energy is spread evenly over all \\(M\\) directions.' },
      { text: 'Turn the correlation up. A few eigenvalues grow big, and the rest shrink toward 0.' },
      { text: '<b>One-ring model</b>: the user is seen within an angular spread \\(\\Delta\\) around broadside. A small \\(\\Delta\\) gives a very low effective rank.' },
      { turn: true, instr: 'Change M, the model and the slider', text: 'With a small \\(\\Delta\\), the yellow count only grows like \\(M\\sin\\Delta\\). Far fewer directions than antennas!' },
    ], (k, s, silent) => {
      step = k;
      if (silent) { cvs.redraw(); return; }
      if (k === 0) { setModel('exp', 0.7); }
      if (k === 1) { if (model !== 'exp') setModel('exp', 0.7); NB.tweenInputs([[par, 0]], 900); }
      if (k === 2) { if (model !== 'exp') setModel('exp', 0); NB.tweenInputs([[par, 0.95]], 1400); }
      if (k === 3) { setModel('ring', 60); NB.tweenInputs([[par, 8]], 1400); }
      cvs.redraw();
    });
  })();
})();
