/**
 * Chapter 7 Math Engine: Safe 2-variable Expression Parser + RK4 ODE Integrator + 2nd-Order Analytical Solver
 */
(function (global) {
  'use strict';

  const ALLOWED_FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    exp: Math.exp, ln: Math.log, log: Math.log10,
    sqrt: Math.sqrt, abs: Math.abs, pow: Math.pow
  };

  function compileXY(exprStr) {
    if (!exprStr || !exprStr.trim()) throw new Error('表达式不能为空');
    let s = exprStr.trim()
      .replace(/（/g, '(').replace(/）/g, ')')
      .replace(/，/g, ',')
      .replace(/\s+/g, '')
      .replace(/π/g, 'pi')
      .replace(/\^/g, '**');

    s = s.replace(/(\d)(?=[a-zA-Z(])/g, '$1*')
         .replace(/(\))(?=[0-9a-zA-Z(])/g, '$1*')
         .replace(/\b([xyt])(?=\()/g, '$1*');

    const ids = s.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
    const allowed = new Set(['x', 'y', 't', 'pi', 'e', ...Object.keys(ALLOWED_FUNCS)]);
    for (const id of ids) {
      if (!allowed.has(id)) throw new Error('不支持的符号: ' + id);
    }

    let js = s.replace(/\bpi\b/g, 'Math.PI').replace(/\be\b/g, 'Math.E');
    for (const fn of Object.keys(ALLOWED_FUNCS)) {
      js = js.replace(new RegExp('\\b' + fn + '\\b', 'g'), 'FUNCS.' + fn);
    }
    js = js.replace(/\bt\b/g, 'x');

    const rawFn = new Function('x', 'y', 'FUNCS', '"use strict"; return (' + js + ');');
    rawFn(0.5, 1.0, ALLOWED_FUNCS);
    return function (x, y) {
      try {
        const v = rawFn(x, y, ALLOWED_FUNCS);
        return Number.isFinite(v) ? v : NaN;
      } catch (e) {
        return NaN;
      }
    };
  }

  // Bidirectional RK4 solver from (x0, y0) over [xMin, xMax]
  function solveRK4(fxy, x0, y0, xMin, xMax, h = 0.04) {
    const stepDir = (dir) => {
      const pts = [];
      let x = x0, y = y0;
      const limit = dir > 0 ? xMax : xMin;
      const step = dir * h;
      for (let i = 0; i < 600; i++) {
        if ((dir > 0 && x >= limit) || (dir < 0 && x <= limit)) break;
        const k1 = fxy(x, y);
        const k2 = fxy(x + 0.5 * step, y + 0.5 * step * k1);
        const k3 = fxy(x + 0.5 * step, y + 0.5 * step * k2);
        const k4 = fxy(x + step, y + step * k3);
        const dy = (step / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
        if (!Number.isFinite(dy) || Math.abs(y + dy) > 50) break;
        x += step;
        y += dy;
        pts.push({ x, y });
      }
      return pts;
    };
    const left = stepDir(-1).reverse();
    const right = stepDir(1);
    return [...left, { x: x0, y: y0 }, ...right];
  }

  // Analytical solver for m*y'' + c*y' + k*y = 0 with y(0)=y0, y'(0)=v0
  function solveSecondOrder(m, c, k, y0 = 1.0, v0 = 0.0) {
    const disc = c * c - 4 * m * k;
    const zeta = c / (2 * Math.sqrt(m * k));
    const eps = 0.08 * m * k; // tolerance band for critical damping display

    if (Math.abs(disc) <= eps && c > 0) {
      const r = -c / (2 * m);
      const C1 = y0;
      const C2 = v0 - r * y0;
      return {
        regime: 'crit',
        label: '临界阻尼（Critically Damped）',
        disc, zeta,
        rootsText: `重实根：r₁ = r₂ = ${r.toFixed(3)}`,
        solText: `通解：y = (C₁ + C₂t) e^(${r.toFixed(2)}t)`,
        evalY: (t) => (C1 + C2 * t) * Math.exp(r * t)
      };
    } else if (disc < 0) {
      const alpha = -c / (2 * m);
      const beta = Math.sqrt(-disc) / (2 * m);
      const C1 = y0;
      const C2 = (v0 - alpha * y0) / beta;
      return {
        regime: 'under',
        label: c === 0 ? '无阻尼简谐振动（Undamped）' : '欠阻尼振荡（Underdamped）',
        disc, zeta,
        rootsText: `共轭复根：r = ${alpha.toFixed(2)} ± ${beta.toFixed(2)}i`,
        solText: c === 0
          ? `通解：y = C₁cos(${beta.toFixed(2)}t) + C₂sin(${beta.toFixed(2)}t)`
          : `通解：y = e^(${alpha.toFixed(2)}t)(C₁cos ${beta.toFixed(2)}t + C₂sin ${beta.toFixed(2)}t)`,
        evalY: (t) => Math.exp(alpha * t) * (C1 * Math.cos(beta * t) + C2 * Math.sin(beta * t))
      };
    } else {
      const sq = Math.sqrt(disc);
      const r1 = (-c + sq) / (2 * m);
      const r2 = (-c - sq) / (2 * m);
      const C1 = (v0 - r2 * y0) / (r1 - r2);
      const C2 = y0 - C1;
      return {
        regime: 'over',
        label: '过阻尼衰减（Overdamped）',
        disc, zeta,
        rootsText: `两不等负实根：r₁=${r1.toFixed(2)}, r₂=${r2.toFixed(2)}`,
        solText: `通解：y = C₁e^(${r1.toFixed(2)}t) + C₂e^(${r2.toFixed(2)}t)`,
        evalY: (t) => C1 * Math.exp(r1 * t) + C2 * Math.exp(r2 * t)
      };
    }
  }

  global.MathEngine = { compileXY, solveRK4, solveSecondOrder };
})(window);
