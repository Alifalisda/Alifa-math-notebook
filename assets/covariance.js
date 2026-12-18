/* Animations for the covariance note */
(function () {
  const C = (fig) => ({
    ink: NB.cssVar('--anim-ink', fig), soft: NB.cssVar('--anim-soft', fig), line: NB.cssVar('--anim-line', fig),
    acc: NB.cssVar('--anim-accent', fig), pos: NB.cssVar('--anim-pos', fig), neg: NB.cssVar('--anim-neg', fig),
    hl: NB.cssVar('--anim-hl', fig),
  });
  const fmt = (v, d = 2) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);

  /* =============== 1. The sign game =============== */
  (function signGame() {
    const fig = document.getElementById('cov-sign'); if (!fig) return;
    const cv = fig.querySelector('canvas');
    const rho = fig.querySelector('input[name=rho]');
    const rhoOut = fig.querySelector('output[for=rho]');
    const outCov = fig.querySelector('[data-out=cov]');
    const outRho = fig.querySelector('[data-out=rho]');
    const N = 36, R = 3.4;
    const r = NB.rng(11);
    const Z = Array.from({ length: N }, () => [NB.gauss(r), NB.gauss(r)]);
    let pts = [], step = 0, drag = -1;

    function gen() {
      const p = +rho.value, q = Math.sqrt(1 - p * p);
      pts = Z.map(([a, b]) => [a, p * a + q * b]);
    }
    function stats() {
      const n = pts.length; let mx = 0, my = 0;
      pts.forEach(p => { mx += p[0]; my += p[1]; }); mx /= n; my /= n;
      let sxy = 0, sxx = 0, syy = 0, pos = 0, neg = 0;
      pts.forEach(p => {
        const dx = p[0] - mx, dy = p[1] - my, q = dx * dy;
        sxy += q; sxx += dx * dx; syy += dy * dy; if (q > 0) pos += q; else neg -= q;
      });
      return { mx, my, cov: sxy / (n - 1), pos: pos / (n - 1), neg: neg / (n - 1), rho: sxy / Math.sqrt(sxx * syy) };
    }
    let geo = {};
    function draw(ctx, w, h) {
      const c = C(fig);
      const strip = step >= 3 ? 64 : 0;
      const ph = h - strip, s = Math.min(w, ph) / (2 * R);
      const ox = w / 2, oy = ph / 2;
      geo = { s, ox, oy };
      const X = x => ox + x * s, Y = y => oy - y * s;
      ctx.clearRect(0, 0, w, h);
      // grid
      ctx.strokeStyle = c.line; ctx.lineWidth = 1;
      for (let k = -Math.ceil(R * 2); k <= R * 2; k++) {
        ctx.beginPath(); ctx.moveTo(X(k), 0); ctx.lineTo(X(k), ph); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, Y(k)); ctx.lineTo(w, Y(k)); ctx.stroke();
      }
      const st = stats();
      const mx = X(st.mx), my = Y(st.my);
      // quadrant tint
      if (step >= 2) {
        ctx.globalAlpha = .07;
        ctx.fillStyle = c.pos; ctx.fillRect(mx, 0, w - mx, my); ctx.fillRect(0, my, mx, ph - my);
        ctx.fillStyle = c.neg; ctx.fillRect(0, 0, mx, my); ctx.fillRect(mx, my, w - mx, ph - my);
        ctx.globalAlpha = 1;
        ctx.font = '700 13px Nunito, sans-serif'; ctx.fillStyle = c.pos;
        ctx.fillText('+  (both above)', w - 118, 20); ctx.fillText('+  (both below)', 10, ph - 12);
        ctx.fillStyle = c.neg; ctx.fillText('−', 12, 20); ctx.fillText('−', w - 22, ph - 12);
      }
      // rectangles
      let hi = 0, best = -1;
      pts.forEach((p, i) => { const q = Math.abs((p[0] - st.mx) * (p[1] - st.my)); if (q > best) { best = q; hi = i; } });
      if (step >= 1) {
        pts.forEach((p, i) => {
          const q = (p[0] - st.mx) * (p[1] - st.my);
          const col = step >= 2 ? (q > 0 ? c.pos : c.neg) : c.ink;
          const show = step >= 2 || i === hi;
          if (!show) return;
          ctx.globalAlpha = step >= 2 ? .13 : .22;
          ctx.fillStyle = col;
          ctx.fillRect(Math.min(mx, X(p[0])), Math.min(my, Y(p[1])), Math.abs(X(p[0]) - mx), Math.abs(Y(p[1]) - my));
          ctx.globalAlpha = 1;
          if (i === hi && step === 1) {
            ctx.strokeStyle = c.hl; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
            ctx.strokeRect(Math.min(mx, X(p[0])), Math.min(my, Y(p[1])), Math.abs(X(p[0]) - mx), Math.abs(Y(p[1]) - my));
            ctx.setLineDash([]);
            ctx.fillStyle = c.hl; ctx.font = '700 14px Nunito, sans-serif';
            ctx.fillText(`area = (x−μx)(y−μy) = ${fmt(q)}`, Math.min(Math.max(8, X(p[0]) - 80), w - 230), Y(p[1]) + (p[1] > st.my ? -10 : 22));
          }
        });
      }
      // mean cross
      ctx.strokeStyle = c.soft; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, ph); ctx.moveTo(0, my); ctx.lineTo(w, my); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c.soft; ctx.font = '700 13px Nunito, sans-serif';
      ctx.fillText('μx', mx + 6, 16); ctx.fillText('μy', 8, my - 6);
      // points
      pts.forEach((p, i) => {
        const q = (p[0] - st.mx) * (p[1] - st.my);
        ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), i === drag ? 8 : 5.5, 0, 7);
        ctx.fillStyle = step >= 2 ? (q > 0 ? c.pos : c.neg) : c.acc; ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke();
      });
      // balance strip
      if (strip) {
        const y0 = ph + 12, bw = w / 2 - 20, cx = w / 2;
        const scale = bw / Math.max(st.pos, st.neg, 0.6);
        ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(10, y0, w - 20, 22);
        ctx.fillStyle = c.pos; ctx.fillRect(cx, y0 + 3, st.pos * scale, 16);
        ctx.fillStyle = c.neg; ctx.fillRect(cx - st.neg * scale, y0 + 3, st.neg * scale, 16);
        const net = cx + st.cov * scale;
        ctx.strokeStyle = c.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(net, y0 - 4); ctx.lineTo(net, y0 + 26); ctx.stroke();
        ctx.fillStyle = c.soft; ctx.font = '700 12.5px Nunito, sans-serif';
        ctx.fillText('− areas', 14, y0 + 42); ctx.textAlign = 'right'; ctx.fillText('+ areas', w - 14, y0 + 42);
        ctx.textAlign = 'center'; ctx.fillStyle = c.ink; ctx.fillText('net = Cov', net, y0 + 42); ctx.textAlign = 'left';
      }
      outCov.textContent = fmt(st.cov);
      outRho.textContent = fmt(st.rho);
      rhoOut.textContent = fmt(+rho.value);
    }
    gen();
    const cvs = NB.setupCanvas(cv, draw);
    rho.addEventListener('input', () => { gen(); cvs.redraw(); });
    // drag a dot
    cv.addEventListener('pointerdown', e => {
      const [px, py] = NB.pointer(cv, e); let bd = 18;
      pts.forEach((p, i) => { const d = Math.hypot(geo.ox + p[0] * geo.s - px, geo.oy - p[1] * geo.s - py); if (d < bd) { bd = d; drag = i; } });
      if (drag >= 0) { cv.setPointerCapture(e.pointerId); cvs.redraw(); }
    });
    cv.addEventListener('pointermove', e => {
      if (drag < 0) return;
      const [px, py] = NB.pointer(cv, e);
      pts[drag] = [Math.max(-R, Math.min(R, (px - geo.ox) / geo.s)), Math.max(-R, Math.min(R, (geo.oy - py) / geo.s))];
      cvs.redraw();
    });
    const end = () => { drag = -1; cvs.redraw(); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

    new NB.Stepper(fig, [
      { text: 'Here is a cloud of \\((x, y)\\) samples. The dashed cross marks the mean \\((\\mu_x, \\mu_y)\\).' },
      { text: 'Every point draws a rectangle to the mean. Its <b>signed area</b> is \\((x-\\mu_x)(y-\\mu_y)\\).' },
      { text: 'Top-right and bottom-left points give <span style="color:var(--anim-pos)">positive</span> areas. The other two corners give <span style="color:var(--anim-neg)">negative</span> ones.' },
      { text: 'Covariance is just the <b>average</b> signed area: the green pile minus the red pile, divided by \\(N-1\\).' },
      { turn: true, instr: 'Drag the slider, or grab any dot', text: 'Make the cloud lean the other way, or drag one outlier far away. Watch how one point can swing the covariance.' },
    ], (k, s, silent) => {
      step = k; cvs.redraw();
      if (!silent && k === 2 && Math.abs(+rho.value) < .3) NB.tweenInputs([[rho, .65]]);
    });
  })();

  /* =============== 2. Covariance ellipse =============== */
  (function ellipse() {
    const fig = document.getElementById('cov-ellipse'); if (!fig) return;
    const cv = fig.querySelector('canvas');
    const sx = fig.querySelector('input[name=sx]'), sy = fig.querySelector('input[name=sy]'), rh = fig.querySelector('input[name=rho]');
    const outs = { sx: fig.querySelector('output[for=sx]'), sy: fig.querySelector('output[for=sy]'), rho: fig.querySelector('output[for=rho2]') };
    const mat = fig.querySelectorAll('.matrix span'), lam = fig.querySelector('[data-out=lam]');
    const r = NB.rng(5), N = 260, R = 4.2;
    const Z = Array.from({ length: N }, () => [NB.gauss(r), NB.gauss(r)]);
    let step = 0;
    function draw(ctx, w, h) {
      const c = C(fig);
      const a = +sx.value, b = +sy.value, p = +rh.value, q = Math.sqrt(1 - p * p);
      const S11 = a * a, S22 = b * b, S12 = p * a * b;
      const tr = (S11 + S22) / 2, disc = Math.sqrt(((S11 - S22) / 2) ** 2 + S12 * S12);
      const l1 = tr + disc, l2 = Math.max(tr - disc, 0);
      const th = 0.5 * Math.atan2(2 * S12, S11 - S22);
      const s = Math.min(w, h) / (2 * R), ox = w / 2, oy = h / 2;
      const X = x => ox + x * s, Y = y => oy - y * s;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = c.line; ctx.lineWidth = 1;
      for (let k = -5; k <= 5; k++) {
        ctx.beginPath(); ctx.moveTo(X(k), 0); ctx.lineTo(X(k), h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, Y(k)); ctx.lineTo(w, Y(k)); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,.22)';
      ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(w, oy); ctx.moveTo(ox, 0); ctx.lineTo(ox, h); ctx.stroke();
      // samples
      ctx.fillStyle = c.acc; ctx.globalAlpha = .55;
      Z.forEach(([u, v]) => { ctx.beginPath(); ctx.arc(X(a * u), Y(b * (p * u + q * v)), 2.6, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
      // ellipses (1σ, 2σ)
      [1, 2].forEach(k => {
        ctx.save(); ctx.translate(ox, oy); ctx.rotate(-th);
        ctx.beginPath(); ctx.ellipse(0, 0, k * Math.sqrt(l1) * s, Math.max(k * Math.sqrt(l2) * s, .5), 0, 0, 7);
        ctx.strokeStyle = c.ink; ctx.globalAlpha = k === 1 ? .9 : .4; ctx.lineWidth = 2; ctx.setLineDash(k === 2 ? [6, 6] : []);
        ctx.stroke(); ctx.restore(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      });
      ctx.fillStyle = c.soft; ctx.font = '700 12.5px Nunito, sans-serif';
      ctx.fillText('solid: 1σ ellipse · dashed: 2σ', 10, h - 12);
      // eigen axes
      if (step >= 3) {
        const e1 = [Math.cos(th), Math.sin(th)], e2 = [-Math.sin(th), Math.cos(th)];
        NB.arrow(ctx, ox, oy, X(e1[0] * Math.sqrt(l1)), Y(e1[1] * Math.sqrt(l1)), c.hl, 3.5, 14);
        NB.arrow(ctx, ox, oy, X(e2[0] * Math.sqrt(l2)), Y(e2[1] * Math.sqrt(l2)), c.pos, 3.5, 14);
        ctx.font = '800 14px Nunito, sans-serif';
        ctx.fillStyle = c.hl; ctx.fillText('√λ₁ · u₁', X(e1[0] * Math.sqrt(l1)) + 8, Y(e1[1] * Math.sqrt(l1)) - 8);
        ctx.fillStyle = c.pos; ctx.fillText('√λ₂ · u₂', X(e2[0] * Math.sqrt(l2)) + 8, Y(e2[1] * Math.sqrt(l2)) - 8);
      }
      outs.sx.textContent = a.toFixed(2); outs.sy.textContent = b.toFixed(2); outs.rho.textContent = fmt(p);
      mat[0].textContent = S11.toFixed(2); mat[1].textContent = fmt(S12); mat[2].textContent = fmt(S12); mat[3].textContent = S22.toFixed(2);
      lam.textContent = `${l1.toFixed(2)} , ${l2.toFixed(2)}`;
    }
    const cvs = NB.setupCanvas(cv, draw);
    [sx, sy, rh].forEach(i => i.addEventListener('input', cvs.redraw));
    new NB.Stepper(fig, [
      { text: 'A covariance matrix \\(\\Sigma\\) is a <b>recipe for the shape</b> of a data cloud. The ellipses trace where the cloud lives.' },
      { text: 'The diagonal holds the <b>variances</b> \\(\\sigma_x^2, \\sigma_y^2\\). They stretch the cloud along x and y.' },
      { text: 'The off-diagonal \\(\\rho\\,\\sigma_x\\sigma_y\\) is the <b>covariance</b>. It tilts the cloud.' },
      { text: 'The ellipse’s own axes are the <b>eigenvectors</b> of \\(\\Sigma\\); each half-length is \\(\\sqrt{\\lambda}\\). Teaser for the eigen note!' },
      { turn: true, instr: 'Play with all three sliders', text: 'Try \\(\\rho \\to \\pm 0.99\\): one eigenvalue almost vanishes and the cloud collapses onto a line.' },
    ], (k, s, silent) => {
      step = k; cvs.redraw();
      if (silent) return;
      if (k === 0) NB.tweenInputs([[sx, 1.2], [sy, 1.2], [rh, 0.55]]);
      if (k === 1) NB.tweenInputs([[sx, 1.7], [sy, 0.6], [rh, 0]]);
      if (k === 2) NB.tweenInputs([[rh, 0.75]]);
      if (k === 3) NB.tweenInputs([[sx, 1.4], [sy, 0.9], [rh, 0.6]]);
    });
  })();
})();
