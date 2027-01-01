"use strict";

// 实验三 · 用扭摆法测定物体的转动惯量（教材表 3-1 与 PPT 第 12 页实测算例）
const TRIAL_COUNT = 3;
const TIMER_DELTA_S = 0.001;     // TH-2 计时仪表 B 类不确定度 (s)
const BALANCE_DELTA_KG = 0.001;  // 数字天平 (kg)
const RULER_DELTA_MM = 0.5;      // 卷尺 / 米尺 (mm)

const lab3Demo = {
  caliperDiv: "0.02",
  caliperZero: "0.00",
  bracketI1e5: "2.32", // I_4支 = 2.32 × 10^-5 kg·m²
  t0: ["0.723", "0.724", "0.723"],
  m1: "0.356",
  d1: ["100.00", "100.00", "100.00"],
  t1: ["0.991", "0.990", "0.991"],
  m2: "0.650",
  d2Out: ["100.00", "100.00", "100.00"],
  d2In: ["94.00", "94.00", "94.00"],
  t2: ["1.475", "1.474", "1.475"],
  m4: "0.134",
  l4: "600",
  t4: ["2.081", "2.082", "2.081"]
};

function parseNum(value) {
  if (value === null || value === undefined || String(value).trim() === "") return NaN;
  const n = Number(String(value).trim());
  return Number.isFinite(n) ? n : NaN;
}

function calcSeries(arr, zeroOffset, deltaInst) {
  const vals = [];
  for (let i = 0; i < TRIAL_COUNT; i++) {
    const v = parseNum(arr?.[i]);
    if (!Number.isNaN(v)) vals.push(v - (zeroOffset || 0));
  }
  const n = vals.length;
  if (!n) return { vals, n: 0, mean: NaN, sd: NaN, delta: NaN };
  const mean = vals.reduce((s, x) => s + x, 0) / n;
  let sd = NaN, delta = NaN;
  if (n >= 2) {
    const sumSq = vals.reduce((s, x) => s + Math.pow(x - mean, 2), 0);
    sd = Math.sqrt(sumSq / (n - 1));
    delta = Math.sqrt(sd * sd + deltaInst * deltaInst);
  } else {
    delta = deltaInst;
  }
  return { vals, n, mean, sd, delta };
}

function fmtSci(val, digits = 3) {
  if (!Number.isFinite(val)) return "—";
  if (val === 0) return "0";
  return val.toExponential(digits).toUpperCase();
}

function fmtSciNice(val, digits = 3) {
  if (!Number.isFinite(val)) return "—";
  if (val === 0) return "0";
  const exp = Math.floor(Math.log10(Math.abs(val)));
  const mant = val / Math.pow(10, exp);
  const supMap = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  const sup = String(exp).split("").map(c => supMap[c] || c).join("");
  return `${mant.toFixed(digits)}×10${sup}`;
}

function torsionStats(record) {
  const caliperDiv = parseNum(record?.caliperDiv);
  const deltaCaliperMm = Number.isFinite(caliperDiv) && caliperDiv > 0 ? caliperDiv : 0.02;
  const zeroRaw = parseNum(record?.caliperZero);
  const zeroMm = Number.isFinite(zeroRaw) ? zeroRaw : 0;
  const bracketRaw = parseNum(record?.bracketI1e5);
  const bracketI = (Number.isFinite(bracketRaw) ? bracketRaw : 2.32) * 1e-5;

  const t0 = calcSeries(record?.t0, 0, TIMER_DELTA_S);
  const t1 = calcSeries(record?.t1, 0, TIMER_DELTA_S);
  const t2 = calcSeries(record?.t2, 0, TIMER_DELTA_S);
  const t4 = calcSeries(record?.t4, 0, TIMER_DELTA_S);

  const d1 = calcSeries(record?.d1, zeroMm, deltaCaliperMm);
  const d2Out = calcSeries(record?.d2Out, zeroMm, deltaCaliperMm);
  const d2In = calcSeries(record?.d2In, zeroMm, deltaCaliperMm);

  const m1 = parseNum(record?.m1);
  const m2 = parseNum(record?.m2);
  const m4 = parseNum(record?.m4);
  const l4Mm = parseNum(record?.l4);

  const validPos = v => Number.isFinite(v) && v > 0;
  const D1m = validPos(d1.mean) ? d1.mean / 1000 : NaN;
  const D2Outm = validPos(d2Out.mean) ? d2Out.mean / 1000 : NaN;
  const D2Inm = validPos(d2In.mean) ? d2In.mean / 1000 : NaN;
  const l4m = validPos(l4Mm) ? l4Mm / 1000 : NaN;

  // 塑料圆柱理论转动惯量 I1' = (1/8) m1 D1^2
  const I1Theo = validPos(m1) && validPos(D1m) ? (m1 * D1m * D1m) / 8 : NaN;

  // 比较法定标 K 与载物盘转动惯量 I0
  const hasCalib = validPos(I1Theo) && validPos(t0.mean) && validPos(t1.mean) && t1.mean > t0.mean;
  const dT10 = hasCalib ? (t1.mean * t1.mean - t0.mean * t0.mean) : NaN;
  const K = hasCalib ? (4 * Math.PI * Math.PI * I1Theo) / dT10 : NaN;
  const I0 = hasCalib ? (I1Theo * t0.mean * t0.mean) / dT10 : NaN;

  // 塑料圆柱实验值（按表 3-1 校验恒等于定标值 I1'）
  const I1Exp = hasCalib ? (K * t1.mean * t1.mean) / (4 * Math.PI * Math.PI) - I0 : NaN;
  const er1 = validPos(I1Theo) && Number.isFinite(I1Exp) ? Math.abs(I1Exp - I1Theo) / I1Theo * 100 : NaN;

  // 金属圆筒理论值与实验值
  const I2Theo = validPos(m2) && validPos(D2Outm) && validPos(D2Inm) && D2Outm > D2Inm
    ? (m2 * (D2Outm * D2Outm + D2Inm * D2Inm)) / 8 : NaN;
  const I2Exp = hasCalib && validPos(t2.mean) ? (K * t2.mean * t2.mean) / (4 * Math.PI * Math.PI) - I0 : NaN;
  const er2 = validPos(I2Theo) && Number.isFinite(I2Exp) ? Math.abs(I2Exp - I2Theo) / I2Theo * 100 : NaN;

  // 金属细杆理论值与实验值
  const I4Theo = validPos(m4) && validPos(l4m) ? (m4 * l4m * l4m) / 12 : NaN;
  const I4Exp = hasCalib && validPos(t4.mean) ? (K * t4.mean * t4.mean) / (4 * Math.PI * Math.PI) - bracketI : NaN;
  const er4 = validPos(I4Theo) && Number.isFinite(I4Exp) ? Math.abs(I4Exp - I4Theo) / I4Theo * 100 : NaN;

  // 金属细杆不确定度估算（PPT 第 14 页 d 项）
  let uncRod = null;
  if (hasCalib && validPos(t4.mean) && Number.isFinite(I4Exp) && I4Exp > 0) {
    // K 的相对不确定度：K = 4π² I1' / (T1² - T0²)
    const relM1 = BALANCE_DELTA_KG / m1;
    const relD1 = 2 * (d1.delta / d1.mean);
    const relT10 = Math.sqrt(
      Math.pow(2 * t1.mean * t1.delta, 2) + Math.pow(2 * t0.mean * t0.delta, 2)
    ) / dT10;
    const relK = Math.sqrt(relM1 * relM1 + relD1 * relD1 + relT10 * relT10);
    const deltaK = K * relK;

    // 实验值 I4 = K T4² / (4π²) - I4支
    const I4Total = (K * t4.mean * t4.mean) / (4 * Math.PI * Math.PI);
    const relT4 = 2 * (t4.delta / t4.mean);
    const deltaTotal = I4Total * Math.sqrt(relK * relK + relT4 * relT4);
    const deltaI4Exp = deltaTotal; // 支架常数误差忽略

    // 理论值 I4' = m4 l² / 12
    let relI4Theo = NaN, deltaI4Theo = NaN;
    if (validPos(I4Theo)) {
      const relM4 = BALANCE_DELTA_KG / m4;
      const relL = 2 * (RULER_DELTA_MM / l4Mm);
      relI4Theo = Math.sqrt(relM4 * relM4 + relL * relL);
      deltaI4Theo = I4Theo * relI4Theo;
    }

    uncRod = {
      relK, deltaK,
      deltaT4: t4.delta,
      deltaI4Exp, relI4Exp: deltaI4Exp / I4Exp,
      deltaI4Theo, relI4Theo
    };
  }

  return {
    deltaCaliperMm, zeroMm, bracketI,
    t0, t1, t2, t4, d1, d2Out, d2In,
    m1, m2, m4, l4Mm,
    I1Theo, I1Exp, er1,
    K, I0,
    I2Theo, I2Exp, er2,
    I4Theo, I4Exp, er4,
    uncRod
  };
}

function torsionSummary(record) {
  const st = torsionStats(record);
  const calibLines = [];
  const bodiesLines = [];
  const uncLines = [];

  if (Number.isFinite(st.K)) {
    calibLines.push(`载物盘平均周期 T̄₀ = ${st.t0.mean.toFixed(3)} s，塑料圆柱 T̄₁ = ${st.t1.mean.toFixed(3)} s`);
    calibLines.push(`塑料圆柱定标值 I₁' = ${fmtSciNice(st.I1Theo)} kg·m²`);
    calibLines.push(`弹簧扭转常数 K = 4π² I₁' / (T̄₁² − T̄₀²) = ${st.K.toFixed(5)} N·m`);
    calibLines.push(`金属载物盘转动惯量 I₀ = ${fmtSciNice(st.I0)} kg·m²`);
  } else {
    calibLines.push("填写载物盘 T₀ 与塑料圆柱 m₁、D₁、T₁（且满足 T̄₁ > T̄₀）后自动标定 K 和 I₀。");
  }

  if (Number.isFinite(st.I1Theo)) {
    bodiesLines.push(`塑料圆柱：理论 I₁' = ${fmtSciNice(st.I1Theo)}，实验 I₁ = ${fmtSciNice(st.I1Exp)} kg·m²，Eᵣ = ${Number.isFinite(st.er1) ? st.er1.toFixed(1) + "%" : "—"}`);
  }
  if (Number.isFinite(st.I2Theo) || Number.isFinite(st.I2Exp)) {
    bodiesLines.push(`金属圆筒：理论 I₂' = ${fmtSciNice(st.I2Theo)}，实验 I₂ = ${fmtSciNice(st.I2Exp)} kg·m²，Eᵣ = ${Number.isFinite(st.er2) ? st.er2.toFixed(1) + "%" : "—"}`);
  }
  if (Number.isFinite(st.I4Theo) || Number.isFinite(st.I4Exp)) {
    bodiesLines.push(`金属细杆：理论 I₄' = ${fmtSciNice(st.I4Theo)}，实验 I₄ = ${fmtSciNice(st.I4Exp)} kg·m²，Eᵣ = ${Number.isFinite(st.er4) ? st.er4.toFixed(1) + "%" : "—"}（已扣除 I₄支 = ${fmtSciNice(st.bracketI, 2)}）`);
  }
  if (!bodiesLines.length) bodiesLines.push("填写待测物体质量、尺寸与周期后自动汇总对比。");

  if (st.uncRod) {
    uncLines.push(`扭转常数相对不确定度 ΔK/K = ${(st.uncRod.relK * 100).toFixed(2)}%（ΔK = ${st.uncRod.deltaK.toFixed(5)} N·m）`);
    uncLines.push(`金属细杆实验值：I₄ = ${fmtSciNice(st.I4Exp)} ± ${fmtSciNice(st.uncRod.deltaI4Exp, 2)} kg·m²（相对 ${(st.uncRod.relI4Exp * 100).toFixed(2)}%）`);
    if (Number.isFinite(st.uncRod.deltaI4Theo)) {
      uncLines.push(`金属细杆理论值：I₄' = ${fmtSciNice(st.I4Theo)} ± ${fmtSciNice(st.uncRod.deltaI4Theo, 2)} kg·m²（相对 ${(st.uncRod.relI4Theo * 100).toFixed(2)}%）`);
    }
    uncLines.push("注：不确定度按 Δt = 0.001 s、Δm = 0.001 kg、Δl = 0.5 mm 及游标卡尺分度值估算。");
  } else {
    uncLines.push("完成定标与金属细杆周期 T₄ 测量后自动估算细杆不确定度。");
  }

  return { calibLines, bodiesLines, uncLines, stats: st };
}

function drawTorsionPlot(target, record) {
  const st = torsionStats(record);
  const hasCalib = Number.isFinite(st.K) && Number.isFinite(st.I0);
  if (!hasCalib) {
    target.textContent = "填写载物盘与塑料圆柱完整数据后，自动生成 I总 − T² 线性检验图与理论/实验对比柱状图。";
    return;
  }

  const pts = [
    { label: "载物盘", t2: st.t0.mean * st.t0.mean, iTotal: st.I0, color: "#6c757d" },
    { label: "塑料柱", t2: st.t1.mean * st.t1.mean, iTotal: st.I0 + st.I1Theo, color: "#1d7a62" }
  ];
  if (Number.isFinite(st.I2Theo) && Number.isFinite(st.t2.mean)) {
    pts.push({ label: "金属筒", t2: st.t2.mean * st.t2.mean, iTotal: st.I0 + st.I2Theo, color: "#d16b27" });
  }
  if (Number.isFinite(st.I4Theo) && Number.isFinite(st.t4.mean)) {
    pts.push({ label: "细杆", t2: st.t4.mean * st.t4.mean, iTotal: st.bracketI + st.I4Theo, color: "#3b6fc2" });
  }

  const w = 680, h = 248;
  let svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="转动惯量与周期平方线性检验图及理论实验对比柱状图">`;

  // Left Panel: I_total vs T^2
  const ox = 56, oy = 198, pw = 266, ph = 156;
  const maxT2 = Math.max(4.8, Math.ceil(Math.max(...pts.map(p => p.t2)) * 1.15));
  const maxI = Math.max(0.0048, Math.max(...pts.map(p => p.iTotal), (st.K * maxT2) / (4 * Math.PI * Math.PI)) * 1.15);
  const mx = v => ox + (v / maxT2) * pw;
  const my = v => oy - (v / maxI) * ph;

  svg += `<rect x="${ox}" y="${oy - ph}" width="${pw}" height="${ph}" rx="6" fill="#f7faf5" stroke="#cdd7cc"/>`;
  svg += `<text x="${ox}" y="${oy - ph - 10}" font-size="13" font-weight="600" fill="#1e3c32">I总 − T² 线性检验（斜率 = K / 4π²）</text>`;
  svg += `<line x1="${ox}" y1="${oy}" x2="${mx(maxT2)}" y2="${my((st.K * maxT2) / (4 * Math.PI * Math.PI))}" stroke="#1c6b58" stroke-width="1.8" stroke-dasharray="5 4"/>`;

  for (let j = 0; j <= 4; j++) {
    const tv = (maxT2 * j) / 4;
    svg += `<text x="${mx(tv) - 8}" y="${oy + 16}" font-size="10" fill="#4f665d">${tv.toFixed(1)}</text>`;
    const iv = (maxI * j) / 4;
    svg += `<text x="${ox - 42}" y="${my(iv) + 4}" font-size="10" fill="#4f665d">${(iv * 1e3).toFixed(1)}</text>`;
  }
  svg += `<text x="${ox + pw - 42}" y="${oy + 32}" font-size="10.5" fill="#4f665d">T² / s²</text>`;
  svg += `<text x="${ox - 50}" y="${oy - ph - 2}" font-size="9.5" fill="#4f665d">×10⁻³</text>`;

  pts.forEach(p => {
    const px = mx(p.t2), py = my(p.iTotal);
    svg += `<circle cx="${px}" cy="${py}" r="5" fill="${p.color}" stroke="#fff" stroke-width="1.2"/>`;
    svg += `<text x="${Math.min(ox + pw - 36, px + 7)}" y="${Math.max(oy - ph + 14, py - 5)}" font-size="10.5" fill="#213d33">${p.label}</text>`;
  });

  // Right Panel: Grouped Bar Chart (Theory vs Exp)
  const bx = 374, by = 198, bw = 282, bh = 156;
  const groups = [
    { name: "塑料圆柱", theo: st.I1Theo, exp: st.I1Exp, er: st.er1 },
    { name: "金属圆筒", theo: st.I2Theo, exp: st.I2Exp, er: st.er2 },
    { name: "金属细杆", theo: st.I4Theo, exp: st.I4Exp, er: st.er4 }
  ].filter(g => Number.isFinite(g.theo) || Number.isFinite(g.exp));

  svg += `<rect x="${bx}" y="${by - bh}" width="${bw}" height="${bh}" rx="6" fill="#f7faf5" stroke="#cdd7cc"/>`;
  svg += `<text x="${bx}" y="${by - bh - 10}" font-size="13" font-weight="600" fill="#1e3c32">理论值 I' 与实验值 I 对比（×10⁻³ kg·m²）</text>`;

  const maxBar = Math.max(4.6e-3, ...groups.flatMap(g => [g.theo || 0, g.exp || 0])) * 1.18;
  const barY = v => by - (v / maxBar) * (bh - 22);

  groups.forEach((g, idx) => {
    const gx = bx + 26 + idx * 88;
    const hT = Number.isFinite(g.theo) ? by - barY(g.theo) : 0;
    const hE = Number.isFinite(g.exp) ? by - barY(g.exp) : 0;
    if (hT > 0) svg += `<rect x="${gx}" y="${by - hT}" width="24" height="${hT}" rx="2" fill="#4f83b8"/>`;
    if (hE > 0) svg += `<rect x="${gx + 28}" y="${by - hE}" width="24" height="${hE}" rx="2" fill="#1c7a60"/>`;
    svg += `<text x="${gx + 26}" y="${by + 16}" font-size="11" text-anchor="middle" fill="#234137">${g.name}</text>`;
    if (Number.isFinite(g.er)) {
      const topY = Math.min(by - hT, by - hE) - 5;
      svg += `<text x="${gx + 26}" y="${Math.max(by - bh + 14, topY)}" font-size="10" text-anchor="middle" fill="#b85a14">Eᵣ=${g.er.toFixed(1)}%</text>`;
    }
  });
  svg += `<rect x="${bx + 12}" y="${by + 25}" width="10" height="10" rx="2" fill="#4f83b8"/>`;
  svg += `<text x="${bx + 26}" y="${by + 34}" font-size="10.5" fill="#234137">理论值 I'</text>`;
  svg += `<rect x="${bx + 94}" y="${by + 25}" width="10" height="10" rx="2" fill="#1c7a60"/>`;
  svg += `<text x="${bx + 108}" y="${by + 34}" font-size="10.5" fill="#234137">实验值 I</text>`;

  svg += `</svg>`;
  target.innerHTML = svg;
}
