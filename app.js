/**
 * Chapter 7 Interactive Lab App:
 * Tab 1: Direction Field & Family of Solutions (with draggable initial point + curve stacking)
 * Tab 2: Separable ODE (Pharmacokinetics / Exponential Growth & Decay + Step-by-step + Half-life)
 * Tab 3: First-Order Linear ODE (Rehab Recovery / IV Infusion / Newton Cooling / Custom)
 * Tab 4: Second-Order Constant-Coefficient Homogeneous ODE (Under/Critical/Over-damped Vibration)
 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  const SLOPE_PRESETS = [
    {
      id: 'logistic', name: '细胞 Logistic 增殖', tag: "y'=0.5y(1-y/4)",
      expr: '0.5*y*(1-y/4)', x0: 0, y0: 0.8,
      gen: '通解：y = 4 / (1 + C·e^(-0.5x))',
      bio: '<b>生物医学背景：</b>肿瘤细胞或培养基菌群在营养受限环境下遵循 Logistic 方程，无论初始细胞数 y₀ 取何正值，积分曲线均沿方向场最终趋近环境容纳量 K=4。'
    },
    {
      id: 'decay', name: '药物一级消除场', tag: "y'=-0.5y",
      expr: '-0.5*y', x0: 0, y0: 3.0,
      gen: '通解：y = C·e^(-0.5x)',
      bio: '<b>药代动力学背景：</b>静脉推注给药后，血药浓度消除速率与当前浓度成正比。不同初始剂量 y₀ 唯一确定一条指数衰减特解曲线。'
    },
    {
      id: 'recover', name: '康复肌力恢复场', tag: "y'=0.6(3-y)",
      expr: '0.6*(3-y)', x0: 0, y0: 0.5,
      gen: '通解：y = 3 + C·e^(-0.6x)',
      bio: '<b>康复医学背景：</b>术后肌力随康复训练向目标水平 y=3 渐近恢复，方向场箭头在 y=3 处水平，下方斜率为正、上方斜率为负。'
    },
    {
      id: 'linxy', name: '一般线性斜率场', tag: "y'=0.5x-0.4y",
      expr: '0.5*x-0.4*y', x0: 0, y0: 2.0,
      gen: '通解：y = 1.25x − 3.125 + C·e^(-0.4x)',
      bio: '<b>数学直观：</b>方向场展示了方程 y\'=f(x,y) 在平面每一点的切线方向；拖动初值点 (x₀,y₀) 可实时体验“初值条件唯一确定一条特解”。'
    }
  ];

  const SEP_PRESETS = [
    {
      id: 'pk', name: '药物一级消除', tag: 'C\' = -kC', k: -0.35, y0: 100, unit: 'h',
      bio: '<b>药代动力学背景：</b>绝大多数临床药物按一级动力学消除（C\'=−kC），半衰期 T₁/₂ = ln2 / |k| 与初始剂量无关，经过 5 个半衰期药物基本清除。'
    },
    {
      id: 'cell', name: '细胞指数增殖', tag: 'N\' = kN', k: 0.35, y0: 40, unit: 'h',
      bio: '<b>细胞生物学背景：</b>对数生长期的细胞或细菌增殖速率与现有数量成正比（N\'=kN），倍增时间 T₂ = ln2 / k 决定扩增速度。'
    },
    {
      id: 'radio', name: '医用核素衰变', tag: 'A\' = -λA', k: -0.55, y0: 160, unit: 'h',
      bio: '<b>核医学背景：</b>PET/SPECT 显像常用放射性同位素（如 ¹⁸F-FDG）的活度按指数规律衰变，精确计算半衰期对影像剂量安全至关重要。'
    },
    {
      id: 'slow', name: '长效缓释消除', tag: '小衰减常数 k', k: -0.15, y0: 120, unit: 'h',
      bio: '<b>药物制剂背景：</b>通过缓释微球降低消除速率常数 |k|，可显著延长血药浓度维持在有效治疗窗内的持续时间。'
    }
  ];

  const LIN_PRESETS = [
    {
      id: 'rom', name: '康复肌力/ROM恢复', tag: 'y\'=k(A-y)', custom: false,
      A: 120, k: 0.35, y0: 30, pct: 90, unit: '周',
      bio: '<b>康复医学背景：</b>膝关节术后关节活动度（ROM）从初始 30° 随训练逐步逼近正常平台 120°，满足一阶线性方程 y\'+ky=kA，可用积分因子法求解。'
    },
    {
      id: 'iv', name: '静脉滴注血药浓度', tag: 'C\'=k(C_ss-C)', custom: false,
      A: 80, k: 0.45, y0: 0, pct: 90, unit: 'h',
      bio: '<b>临床药学背景：</b>恒速静脉滴注时，血药浓度从 0 起步按指数规律趋近稳态浓度 C_ss=A，约 3.32 个半衰期可达到 90% 稳态平台。'
    },
    {
      id: 'cool', name: '牛顿冷却（体温）', tag: 'T\'=-k(T-T_env)', custom: false,
      A: 37, k: 0.40, y0: 40, pct: 90, unit: 'h',
      bio: '<b>生物物理背景：</b>物理降温或牛顿冷却过程中，物体温度以正比于温差的速率趋向目标平衡温度 A，是一阶线性微分方程的经典原型。'
    },
    {
      id: 'custom', name: '自定义一阶线性', tag: 'y\'+P(x)y=Q(x)', custom: true,
      P: '0.5', Q: '2+sin(x)', y0: 1.0,
      bio: '<b>通用一阶线性方程：</b>输入任意连续系数 P(x) 与非齐次项 Q(x)，系统通过高精度四阶龙格-库塔（RK4）方法实时绘制特解曲线。'
    }
  ];

  const ODE2_PRESETS = [
    {
      id: 'prosthesis', name: '假肢关节减震', tag: '临界阻尼 ζ=1', m: 1.0, c: 4.0, k: 4.0,
      bio: '<b>康复机器人背景：</b>智能假肢膝/踝关节减震器通常设计在<b>临界阻尼（ζ=1）</b>附近：既能以最快速度吸收落地冲击、恢复平稳姿态，又不会产生多余反弹振荡。'
    },
    {
      id: 'under', name: '欠阻尼弹性振荡', tag: '欠阻尼 ζ<1', m: 1.0, c: 0.8, k: 4.0,
      bio: '<b>生物力学背景：</b>当阻尼不足（c² < 4mk）时，特征根为共轭复根，系统呈现振幅按指数包络衰减的周期振荡，常见于肌肉肌腱弹性回弹。'
    },
    {
      id: 'over', name: '高粘滞过阻尼', tag: '过阻尼 ζ>1', m: 1.0, c: 6.5, k: 4.0,
      bio: '<b>生物流体背景：</b>高粘滞组织或阻尼过大的康复阻尼器（c² > 4mk）无振荡，但回到平衡位置的速度明显变慢。'
    },
    {
      id: 'shm', name: '无阻尼简谐波动', tag: '简谐 c=0', m: 1.0, c: 0.0, k: 4.0,
      bio: '<b>理想简谐原型：</b>当阻尼系数 c=0 时，特征根为纯虚根 ±iω₀，系统做等幅周期简谐振动，能量完全守恒。'
    }
  ];

  const CURVE_COLORS = ['#0284c7', '#0f766e', '#d97706', '#7c3aed', '#db2777'];

  const state = {
    tab: 'slope',
    slope: {
      presetId: 'logistic', expr: SLOPE_PRESETS[0].expr, fn: null,
      x0: 0, y0: 0.8, gen: SLOPE_PRESETS[0].gen, bio: SLOPE_PRESETS[0].bio,
      stacked: [], dragging: false
    },
    sep: { presetId: 'pk', k: -0.35, y0: 100, unit: 'h', bio: SEP_PRESETS[0].bio },
    lin: { presetId: 'rom', custom: false, A: 120, k: 0.35, y0: 30, pct: 90, unit: '周', fnP: null, fnQ: null, bio: LIN_PRESETS[0].bio },
    ode2: { presetId: 'under', m: 1.0, c: 0.8, k: 4.0, bio: ODE2_PRESETS[1].bio },
    demoTimer: null
  };

  let slopeTransform = null;

  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(10, Math.floor(rect.width));
    const h = Math.max(10, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr; canvas.height = h * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function niceStep(range, maxTicks) {
    const rough = range / Math.max(1, maxTicks);
    const p = Math.pow(10, Math.floor(Math.log10(rough)));
    const n = rough / p;
    return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p;
  }

  function drawAxes(ctx, pad, w, h, xMin, xMax, yMin, yMax, xLbl = 'x', yLbl = 'y') {
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const toX = (x) => pad.l + ((x - xMin) / (xMax - xMin)) * plotW;
    const toY = (y) => pad.t + ((yMax - y) / (yMax - yMin)) * plotH;

    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
    ctx.font = '11px Consolas, monospace'; ctx.fillStyle = '#64748b';

    const xs = niceStep(xMax - xMin, 8);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let x = Math.ceil(xMin / xs) * xs; x <= xMax + 1e-9; x += xs) {
      const px = toX(x);
      ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, h - pad.b); ctx.stroke();
      ctx.fillText(Number(x.toFixed(2)).toString(), px, h - pad.b + 5);
    }

    const ys = niceStep(yMax - yMin, 6);
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let y = Math.ceil(yMin / ys) * ys; y <= yMax + 1e-9; y += ys) {
      const py = toY(y);
      ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(w - pad.r, py); ctx.stroke();
      ctx.fillText(Number(y.toFixed(2)).toString(), pad.l - 6, py);
    }

    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.4;
    if (yMin <= 0 && yMax >= 0) {
      ctx.beginPath(); ctx.moveTo(pad.l, toY(0)); ctx.lineTo(w - pad.r, toY(0)); ctx.stroke();
    }
    if (xMin <= 0 && xMax >= 0) {
      ctx.beginPath(); ctx.moveTo(toX(0), pad.t); ctx.lineTo(toX(0), h - pad.b); ctx.stroke();
    }
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
    ctx.strokeRect(pad.l, pad.t, plotW, plotH);

    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11.5px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'right'; ctx.fillText(xLbl, w - pad.r - 4, h - pad.b - 14);
    ctx.textAlign = 'left'; ctx.fillText(yLbl, pad.l + 6, pad.t + 10);

    return { toX, toY, plotW, plotH };
  }

  // ===== RENDER TAB 1: SLOPE FIELD =====
  function renderSlope() {
    const st = state.slope;
    if (!st.fn) return;
    $('slX0Val').textContent = st.x0.toFixed(2);
    $('slY0Val').textContent = st.y0.toFixed(2);
    $('slX0Slider').value = st.x0;
    $('slY0Slider').value = st.y0;

    const slopeAtInit = st.fn(st.x0, st.y0);
    $('slInitDisp').textContent = `(${st.x0.toFixed(2)}, ${st.y0.toFixed(2)})`;
    $('slSlopeDisp').textContent = Number.isFinite(slopeAtInit) ? slopeAtInit.toFixed(3) : '—';
    $('slGenFormula').textContent = st.gen;
    $('slPartFormula').textContent = `特解：唯一通过 (${st.x0.toFixed(2)}, ${st.y0.toFixed(2)})，该点切线斜率 y' = ${Number.isFinite(slopeAtInit) ? slopeAtInit.toFixed(3) : '—'}（已叠加 ${st.stacked.length} 条解族曲线）`;
    $('slBio').innerHTML = st.bio;
    $('mainCanvasTitle').textContent = `方向场（斜率场）y' = ${st.expr} 与积分曲线族`;
    $('mainCanvasHint').textContent = '提示：可在画布上直接拖拽红色初值点 (x₀, y₀)，或点击左侧“+ 叠加特解曲线”';

    const { ctx, w, h } = setupCanvas($('mainCanvas'));
    const xMin = -4.5, xMax = 6.5, yMin = -3.5, yMax = 5.5;
    const pad = { l: 48, r: 20, t: 16, b: 30 };
    const tr = drawAxes(ctx, pad, w, h, xMin, xMax, yMin, yMax, 'x', 'y');
    slopeTransform = { ...tr, xMin, xMax, yMin, yMax, pad };
    const { toX, toY } = tr;

    // Direction field segments
    const nx = 24, ny = 18;
    const segLen = 14;
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i <= nx; i++) {
      const x = xMin + (xMax - xMin) * (i / nx);
      for (let j = 0; j <= ny; j++) {
        const y = yMin + (yMax - yMin) * (j / ny);
        const s = st.fn(x, y);
        if (!Number.isFinite(s)) continue;
        // Account for pixel aspect ratio
        const dxPx = (toX(1) - toX(0));
        const dyPx = (toY(0) - toY(1)); // positive
        const ang = Math.atan2(-s * dyPx, dxPx);
        const cx = toX(x), cy = toY(y);
        const hx = Math.cos(ang) * segLen * 0.5;
        const hy = Math.sin(ang) * segLen * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - hx, cy - hy);
        ctx.lineTo(cx + hx, cy + hy);
        ctx.stroke();
      }
    }

    // Clip to plot box
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.l, pad.t, tr.plotW, tr.plotH);
    ctx.clip();

    const drawCurve = (pts, color, width) => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
      pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(toX(p.x), toY(p.y)) : ctx.lineTo(toX(p.x), toY(p.y)));
      ctx.stroke();
    };

    // Stacked family curves
    st.stacked.forEach((item, idx) => {
      const pts = MathEngine.solveRK4(st.fn, item.x0, item.y0, xMin, xMax, 0.04);
      drawCurve(pts, CURVE_COLORS[idx % CURVE_COLORS.length], 2.0);
    });

    // Active particular solution
    const curPts = MathEngine.solveRK4(st.fn, st.x0, st.y0, xMin, xMax, 0.04);
    drawCurve(curPts, '#e11d48', 3.0);

    // Draggable initial point
    const ix = toX(st.x0), iy = toY(st.y0);
    ctx.fillStyle = '#e11d48';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(ix, iy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  // ===== RENDER TAB 2: SEPARABLE =====
  function renderSep() {
    const st = state.sep;
    $('sepKVal').textContent = st.k.toFixed(2);
    $('sepY0Val').textContent = String(st.y0);
    $('sepKSlider').value = st.k;
    $('sepY0Slider').value = st.y0;

    const isDecay = st.k < 0;
    const isZero = Math.abs(st.k) < 1e-6;
    const tChar = isZero ? Infinity : Math.log(2) / Math.abs(st.k);

    $('sepTimeLabel').textContent = isDecay ? '半衰期 T₁/₂' : '倍增时间 T₂';
    $('sepTimeVal').textContent = Number.isFinite(tChar) ? `${tChar.toFixed(2)} ${st.unit}` : '∞';
    $('sepTypeVal').textContent = isZero ? '稳态常数' : (isDecay ? '指数衰减' : '指数增长');
    $('sepGenFormula').textContent = `通解：y(t) = C · e^(${st.k.toFixed(2)}t)`;
    $('sepPartFormula').textContent = `特解：y(t) = ${st.y0} · e^(${st.k.toFixed(2)}t)`;
    $('sepSteps').innerHTML = `<b>分离变量求解步骤：</b><br>① 分离变量：dy / y = (${st.k.toFixed(2)}) dt<br>② 两边积分：ln|y| = ${st.k.toFixed(2)}t + C₀<br>③ 化简通解：y(t) = C·e^(${st.k.toFixed(2)}t)<br>④ 代入 y(0)=${st.y0} ⇒ C = ${st.y0}`;
    $('sepBio').innerHTML = st.bio;
    $('mainCanvasTitle').textContent = `可分离变量方程 y' = ${st.k.toFixed(2)}y 的通解曲线族与特解`;
    $('mainCanvasHint').textContent = isDecay ? '虚线为不同初值对应的通解曲线族，橙色标尺标注半衰期 T₁/₂' : '虚线为通解曲线族，橙色标尺标注倍增时间 T₂';

    const { ctx, w, h } = setupCanvas($('mainCanvas'));
    const tMax = 10;
    const yEnd = st.y0 * Math.exp(st.k * tMax);
    const yMax = Math.min(800, Math.max(220, st.y0 * 1.4, isDecay ? st.y0 * 1.25 : yEnd * 1.1));
    const pad = { l: 54, r: 22, t: 18, b: 32 };
    const { toX, toY } = drawAxes(ctx, pad, w, h, 0, tMax, 0, yMax, `时间 t (${st.unit})`, '浓度 / 数量 y(t)');

    // Family curves
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.4;
    [0.4, 0.7, 1.3, 1.6].forEach((mult) => {
      const c0 = st.y0 * mult;
      ctx.strokeStyle = 'rgba(79, 70, 229, 0.32)';
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const t = tMax * (i / 160);
        const y = Math.min(yMax * 1.1, c0 * Math.exp(st.k * t));
        if (i === 0) ctx.moveTo(toX(t), toY(y)); else ctx.lineTo(toX(t), toY(y));
      }
      ctx.stroke();
    });
    ctx.restore();

    // Particular solution
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const t = tMax * (i / 200);
      const y = st.y0 * Math.exp(st.k * t);
      if (y > yMax * 1.2) break;
      if (i === 0) ctx.moveTo(toX(t), toY(y)); else ctx.lineTo(toX(t), toY(y));
    }
    ctx.stroke();

    // Mark half-life or doubling time
    if (Number.isFinite(tChar) && tChar <= tMax) {
      const yMark = isDecay ? st.y0 * 0.5 : st.y0 * 2;
      if (yMark <= yMax) {
        const px = toX(tChar), py = toY(yMark);
        ctx.strokeStyle = '#d97706'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(px, toY(0)); ctx.lineTo(px, py); ctx.lineTo(toX(0), py); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#d97706';
        ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${isDecay ? 'T₁/₂' : 'T₂'} = ${tChar.toFixed(2)} ${st.unit}`, px + 8, py - 8);
      }
    }
  }

  // ===== RENDER TAB 3: FIRST-ORDER LINEAR =====
  function renderLinear() {
    const st = state.lin;
    $('linParamBox').classList.toggle('hidden', st.custom);
    $('linCustomBox').classList.toggle('hidden', !st.custom);
    $('linBio').innerHTML = st.bio;

    const { ctx, w, h } = setupCanvas($('mainCanvas'));
    const pad = { l: 54, r: 22, t: 18, b: 32 };

    if (!st.custom) {
      $('linAVal').textContent = String(st.A);
      $('linKVal').textContent = st.k.toFixed(2);
      $('linY0Val').textContent = String(st.y0);
      $('linPctVal').textContent = st.pct + '%';
      $('linASlider').value = st.A;
      $('linKSlider').value = st.k;
      $('linY0Slider').value = st.y0;
      $('linPctSlider').value = st.pct;

      const tReach = -Math.log(1 - st.pct / 100) / st.k;
      const yReach = st.A + (st.y0 - st.A) * (1 - st.pct / 100);
      $('linAsympDisp').textContent = st.A.toFixed(1);
      $('linReachLabel').textContent = `达 ${st.pct}% 进度时间`;
      $('linReachVal').textContent = `${tReach.toFixed(2)} ${st.unit}`;
      $('linFormula').textContent = `y(t) = ${st.A} + (${st.y0} − ${st.A})e^(-${st.k.toFixed(2)}t)`;
      $('linNote').textContent = `积分因子 μ(t)=e^(${st.k.toFixed(2)}t)，经 t=${tReach.toFixed(2)} ${st.unit} 后达到目标渐近平台 ${st.A} 的 ${st.pct}%（即 y=${yReach.toFixed(1)}）。`;
      $('mainCanvasTitle').textContent = `一阶线性微分方程 y' + ${st.k.toFixed(2)}y = ${(st.k * st.A).toFixed(1)}（渐近平台 A=${st.A}）`;
      $('mainCanvasHint').textContent = '绿色虚线为渐近平台 y = A，红色标记点为达成设定恢复比例的时刻';

      const tMax = Math.max(12, tReach * 1.4);
      const yMax = Math.max(st.A, st.y0) * 1.25 + 10;
      const { toX, toY } = drawAxes(ctx, pad, w, h, 0, tMax, 0, yMax, `时间 t (${st.unit})`, '生理指标 y(t)');

      // Asymptote y = A
      ctx.strokeStyle = '#0f766e'; ctx.setLineDash([6, 4]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pad.l, toY(st.A)); ctx.lineTo(w - pad.r, toY(st.A)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#0f766e'; ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'right'; ctx.fillText(`渐近平台 A = ${st.A}`, w - pad.r - 8, toY(st.A) - 8);

      // Family of solutions
      ctx.strokeStyle = 'rgba(79, 70, 229, 0.25)'; ctx.lineWidth = 1.3;
      [0, st.A * 0.4, st.A * 0.8, st.A * 1.2].forEach((ic) => {
        ctx.beginPath();
        for (let i = 0; i <= 150; i++) {
          const t = tMax * (i / 150);
          const y = st.A + (ic - st.A) * Math.exp(-st.k * t);
          if (i === 0) ctx.moveTo(toX(t), toY(y)); else ctx.lineTo(toX(t), toY(y));
        }
        ctx.stroke();
      });

      // Active solution
      ctx.strokeStyle = '#4f46e5'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 180; i++) {
        const t = tMax * (i / 180);
        const y = st.A + (st.y0 - st.A) * Math.exp(-st.k * t);
        if (i === 0) ctx.moveTo(toX(t), toY(y)); else ctx.lineTo(toX(t), toY(y));
      }
      ctx.stroke();

      // Target reach marker
      if (tReach <= tMax) {
        const px = toX(tReach), py = toY(yReach);
        ctx.strokeStyle = '#e11d48'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(px, toY(0)); ctx.lineTo(px, py); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#e11d48';
        ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 12px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`t(${st.pct}%) = ${tReach.toFixed(2)}`, px + 8, py + 14);
      }
    } else {
      if (!st.fnP || !st.fnQ) return;
      const fxy = (x, y) => st.fnQ(x, 0) - st.fnP(x, 0) * y;
      const pts = MathEngine.solveRK4(fxy, 0, 1.0, 0, 10, 0.04);
      let yMin = 0, yMax = 5;
      pts.forEach(p => { yMin = Math.min(yMin, p.y); yMax = Math.max(yMax, p.y); });
      const { toX, toY } = drawAxes(ctx, pad, w, h, 0, 10, yMin - 1, yMax + 1, 'x', 'y(x)');
      ctx.strokeStyle = '#4f46e5'; ctx.lineWidth = 3; ctx.beginPath();
      pts.forEach((p, i) => i === 0 ? ctx.moveTo(toX(p.x), toY(p.y)) : ctx.lineTo(toX(p.x), toY(p.y)));
      ctx.stroke();
      $('linAsympDisp').textContent = '数值求解';
      $('linReachVal').textContent = 'RK4';
      $('linFormula').textContent = `y' + (${$('linP').value})y = ${$('linQ').value}`;
      $('linNote').textContent = '自定义一阶线性微分方程已通过高精度 RK4 数值积分绘制特解曲线 y(0)=1。';
      $('mainCanvasTitle').textContent = '自定义一阶线性微分方程数值解曲线';
    }
  }

  // ===== RENDER TAB 4: SECOND-ORDER DAMPED =====
  function renderOde2() {
    const st = state.ode2;
    $('o2MVal').textContent = st.m.toFixed(1);
    $('o2CVal').textContent = st.c.toFixed(2);
    $('o2KVal').textContent = st.k.toFixed(1);
    $('o2MSlider').value = st.m;
    $('o2CSlider').value = st.c;
    $('o2KSlider').value = st.k;

    const sol = MathEngine.solveSecondOrder(st.m, st.c, st.k, 1.0, 0.0);
    const badge = $('o2RegimeBadge');
    badge.textContent = sol.label;
    badge.className = 'regime-badge ' + (sol.regime === 'under' ? 'regime-under' : sol.regime === 'crit' ? 'regime-crit' : 'regime-over');

    $('o2DeltaVal').textContent = sol.disc.toFixed(2);
    $('o2ZetaVal').textContent = sol.zeta.toFixed(3);
    $('o2Roots').textContent = sol.rootsText;
    $('o2SolFormula').textContent = sol.solText;
    $('o2Bio').innerHTML = st.bio;
    $('mainCanvasTitle').textContent = `二阶阻尼振动 ${st.m.toFixed(1)}y'' + ${st.c.toFixed(2)}y' + ${st.k.toFixed(1)}y = 0（淡灰虚线为临界阻尼参考线）`;
    $('mainCanvasHint').textContent = `临界阻尼值 c_crit = 2√(mk) = ${(2 * Math.sqrt(st.m * st.k)).toFixed(2)}`;

    const { ctx, w, h } = setupCanvas($('mainCanvas'));
    const tMax = 12;
    const pad = { l: 50, r: 20, t: 18, b: 32 };
    const { toX, toY } = drawAxes(ctx, pad, w, h, 0, tMax, -1.25, 1.25, '时间 t (s)', '位移 y(t)');

    // Critical damping reference ghost
    const cCrit = 2 * Math.sqrt(st.m * st.k);
    const critSol = MathEngine.solveSecondOrder(st.m, cCrit, st.k, 1.0, 0.0);
    ctx.strokeStyle = 'rgba(21, 128, 61, 0.38)';
    ctx.setLineDash([5, 4]); ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const t = tMax * (i / 200);
      const y = critSol.evalY(t);
      if (i === 0) ctx.moveTo(toX(t), toY(y)); else ctx.lineTo(toX(t), toY(y));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Envelope for underdamped
    if (sol.regime === 'under' && st.c > 0) {
      const alpha = -st.c / (2 * st.m);
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.25)';
      ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2;
      [1, -1].forEach(sgn => {
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const t = tMax * (i / 160);
          const y = sgn * Math.exp(alpha * t);
          if (i === 0) ctx.moveTo(toX(t), toY(y)); else ctx.lineTo(toX(t), toY(y));
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
    }

    // Active vibration curve
    const col = sol.regime === 'under' ? '#0284c7' : sol.regime === 'crit' ? '#15803d' : '#d97706';
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 320; i++) {
      const t = tMax * (i / 320);
      const y = sol.evalY(t);
      if (i === 0) ctx.moveTo(toX(t), toY(y)); else ctx.lineTo(toX(t), toY(y));
    }
    ctx.stroke();
  }

  // ===== PRESETS & EVENTS =====
  function renderPresets() {
    $('slopePresets').innerHTML = SLOPE_PRESETS.map(p => `
      <button class="preset-btn ${p.id === state.slope.presetId ? 'active' : ''}" data-id="${p.id}">
        <span class="preset-name">${p.name}</span><span class="preset-tag">${p.tag}</span>
      </button>`).join('');
    $('slopePresets').querySelectorAll('.preset-btn').forEach(b => b.onclick = () => {
      const p = SLOPE_PRESETS.find(x => x.id === b.dataset.id);
      Object.assign(state.slope, { presetId: p.id, expr: p.expr, x0: p.x0, y0: p.y0, gen: p.gen, bio: p.bio, stacked: [] });
      $('slExpr').value = p.expr;
      compileSlope(); renderPresets();
    });

    $('sepPresets').innerHTML = SEP_PRESETS.map(p => `
      <button class="preset-btn ${p.id === state.sep.presetId ? 'active' : ''}" data-id="${p.id}">
        <span class="preset-name">${p.name}</span><span class="preset-tag">${p.tag}</span>
      </button>`).join('');
    $('sepPresets').querySelectorAll('.preset-btn').forEach(b => b.onclick = () => {
      const p = SEP_PRESETS.find(x => x.id === b.dataset.id);
      Object.assign(state.sep, { presetId: p.id, k: p.k, y0: p.y0, unit: p.unit, bio: p.bio });
      renderSep(); renderPresets();
    });

    $('linPresets').innerHTML = LIN_PRESETS.map(p => `
      <button class="preset-btn ${p.id === state.lin.presetId ? 'active' : ''}" data-id="${p.id}">
        <span class="preset-name">${p.name}</span><span class="preset-tag">${p.tag}</span>
      </button>`).join('');
    $('linPresets').querySelectorAll('.preset-btn').forEach(b => b.onclick = () => {
      const p = LIN_PRESETS.find(x => x.id === b.dataset.id);
      state.lin.presetId = p.id; state.lin.custom = p.custom; state.lin.bio = p.bio;
      if (!p.custom) {
        Object.assign(state.lin, { A: p.A, k: p.k, y0: p.y0, pct: p.pct, unit: p.unit });
        renderLinear();
      } else {
        $('linP').value = p.P; $('linQ').value = p.Q;
        compileLin();
      }
      renderPresets();
    });

    $('ode2Presets').innerHTML = ODE2_PRESETS.map(p => `
      <button class="preset-btn ${p.id === state.ode2.presetId ? 'active' : ''}" data-id="${p.id}">
        <span class="preset-name">${p.name}</span><span class="preset-tag">${p.tag}</span>
      </button>`).join('');
    $('ode2Presets').querySelectorAll('.preset-btn').forEach(b => b.onclick = () => {
      const p = ODE2_PRESETS.find(x => x.id === b.dataset.id);
      Object.assign(state.ode2, { presetId: p.id, m: p.m, c: p.c, k: p.k, bio: p.bio });
      renderOde2(); renderPresets();
    });
  }

  function compileSlope() {
    try {
      state.slope.expr = $('slExpr').value;
      state.slope.fn = MathEngine.compileXY(state.slope.expr);
      $('slErr').classList.add('hidden');
      renderCurrent();
    } catch (e) { $('slErr').textContent = e.message; $('slErr').classList.remove('hidden'); }
  }
  function compileLin() {
    try {
      state.lin.fnP = MathEngine.compileXY($('linP').value);
      state.lin.fnQ = MathEngine.compileXY($('linQ').value);
      $('linErr').classList.add('hidden');
      renderCurrent();
    } catch (e) { $('linErr').textContent = e.message; $('linErr').classList.remove('hidden'); }
  }

  function switchTab(tab) {
    stopDemo();
    state.tab = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    ['slope', 'sep', 'linear', 'ode2'].forEach(t => {
      $('ctrl-' + t).classList.toggle('hidden', t !== tab);
      $('info-' + t).classList.toggle('hidden', t !== tab);
    });
    renderCurrent();
  }

  function renderCurrent() {
    if (state.tab === 'slope') renderSlope();
    else if (state.tab === 'sep') renderSep();
    else if (state.tab === 'linear') renderLinear();
    else renderOde2();
  }

  function stopDemo() {
    if (state.demoTimer) { clearInterval(state.demoTimer); state.demoTimer = null; }
    $('btnAutoDemo').textContent = '▶ 自动演示';
  }

  function bindEvents() {
    document.querySelectorAll('.tab-btn').forEach(b => b.onclick = () => switchTab(b.dataset.tab));

    $('slApply').onclick = compileSlope;
    $('slX0Slider').oninput = (e) => { state.slope.x0 = parseFloat(e.target.value); renderSlope(); };
    $('slY0Slider').oninput = (e) => { state.slope.y0 = parseFloat(e.target.value); renderSlope(); };
    $('slAddCurve').onclick = () => {
      state.slope.stacked.push({ x0: state.slope.x0, y0: state.slope.y0 });
      renderSlope();
    };
    $('slClearCurves').onclick = () => { state.slope.stacked = []; renderSlope(); };

    // Drag initial point on slope field canvas
    const cv = $('mainCanvas');
    cv.onmousedown = (e) => {
      if (state.tab !== 'slope' || !slopeTransform) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const ix = slopeTransform.toX(state.slope.x0), iy = slopeTransform.toY(state.slope.y0);
      if (Math.hypot(mx - ix, my - iy) < 22) state.slope.dragging = true;
    };
    window.addEventListener('mousemove', (e) => {
      if (!state.slope.dragging || !slopeTransform) return;
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const x = slopeTransform.xMin + ((mx - slopeTransform.pad.l) / slopeTransform.plotW) * (slopeTransform.xMax - slopeTransform.xMin);
      const y = slopeTransform.yMax - ((my - slopeTransform.pad.t) / slopeTransform.plotH) * (slopeTransform.yMax - slopeTransform.yMin);
      state.slope.x0 = Math.max(-4, Math.min(6, x));
      state.slope.y0 = Math.max(-3, Math.min(5, y));
      renderSlope();
    });
    window.addEventListener('mouseup', () => { state.slope.dragging = false; });

    $('sepKSlider').oninput = (e) => { state.sep.k = parseFloat(e.target.value); renderSep(); };
    $('sepY0Slider').oninput = (e) => { state.sep.y0 = parseFloat(e.target.value); renderSep(); };

    $('linASlider').oninput = (e) => { state.lin.A = parseFloat(e.target.value); renderLinear(); };
    $('linKSlider').oninput = (e) => { state.lin.k = parseFloat(e.target.value); renderLinear(); };
    $('linY0Slider').oninput = (e) => { state.lin.y0 = parseFloat(e.target.value); renderLinear(); };
    $('linPctSlider').oninput = (e) => { state.lin.pct = parseInt(e.target.value, 10); renderLinear(); };
    $('linApply').onclick = compileLin;

    $('o2MSlider').oninput = (e) => { state.ode2.m = parseFloat(e.target.value); renderOde2(); };
    $('o2CSlider').oninput = (e) => { state.ode2.c = parseFloat(e.target.value); renderOde2(); };
    $('o2KSlider').oninput = (e) => { state.ode2.k = parseFloat(e.target.value); renderOde2(); };
    $('btnSetUnder').onclick = () => { state.ode2.c = +(0.4 * Math.sqrt(state.ode2.m * state.ode2.k)).toFixed(2); renderOde2(); };
    $('btnSetCrit').onclick = () => { state.ode2.c = +(2.0 * Math.sqrt(state.ode2.m * state.ode2.k)).toFixed(2); renderOde2(); };
    $('btnSetOver').onclick = () => { state.ode2.c = +(3.4 * Math.sqrt(state.ode2.m * state.ode2.k)).toFixed(2); renderOde2(); };

    $('btnReset').onclick = () => { stopDemo(); renderPresets(); renderCurrent(); };
    $('btnAutoDemo').onclick = () => {
      if (state.demoTimer) { stopDemo(); return; }
      $('btnAutoDemo').textContent = '⏹ 停止演示';
      let k = 0;
      state.demoTimer = setInterval(() => {
        k++;
        if (state.tab === 'slope') {
          state.slope.y0 = 2.0 + 1.8 * Math.sin(k * 0.25);
          renderSlope();
        } else if (state.tab === 'sep') {
          state.sep.k = -0.8 + 1.4 * (0.5 + 0.5 * Math.sin(k * 0.2));
          renderSep();
        } else if (state.tab === 'linear') {
          state.lin.k = 0.15 + 0.7 * (0.5 + 0.5 * Math.sin(k * 0.2));
          renderLinear();
        } else {
          state.ode2.c = 0.2 + 7.2 * (0.5 + 0.5 * Math.sin(k * 0.15));
          renderOde2();
        }
      }, 160);
    };

    window.addEventListener('resize', renderCurrent);
  }

  renderPresets();
  bindEvents();
  compileSlope();
  compileLin();
  renderCurrent();
})();
