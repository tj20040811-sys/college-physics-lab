"use strict";
const D_SAMPLE_COUNT = 6;
const LOAD_PAIRS = 5;
const LOAD_COUNT = 10; // 0.000 ~ 9.000 kg
const G_ACCEL = 9.80; // m/s², consistent with PPT Slide 5: F = 9.8 N (1 kg)
const MICRO_DELTA_MM = 0.004; // mm (Report p.14, PPT Slide 17 & 20)
const SCALE_DELTA_CM = 0.03;  // cm (hand-corrected Report p.14, PPT Slide 18 & 20)
const DEFAULT_DL_MM = 5;
const DEFAULT_DR_MM = 20;
const DEFAULT_DB_MM = 0.5;
const DEFAULT_M_G = 1000;
const DEFAULT_REL_DM_PCT = 3.0;

// 标准模拟算例（严格遵循北京工业大学双反射光杠杆公式 E = 16FLR / (π b d² δn)）：
// d̄ = 0.8260 mm, L = 655 mm, R = 1400 mm (x1=9.50 cm, x2=13.70 cm), b = 73.90 mm
// δn'̄ = 2.290 cm, δn = 0.4580 cm ⇒ Ē ≈ 1.981×10¹¹ Pa, ΔE/E ≈ 3.88%, E = (1.98 ± 0.08)×10¹¹ Pa
const lab2Demo = {
  dZeroMm: "0.004",
  dRaw: ["0.828", "0.831", "0.829", "0.832", "0.828", "0.832"],
  caliperZeroMm: "0.00",
  L: "655",
  dL: "5",
  x1: "9.50",
  x2: "13.70",
  R: "1400",
  dR: "20",
  b: "73.90",
  db: "0.5",
  m: "1000",
  relDmPct: "3.0",
  nUp:   ["1.78", "2.24", "2.69", "3.15", "3.61", "4.07", "4.53", "4.99", "5.44", "5.90"],
  nDown: ["1.82", "2.28", "2.75", "3.21", "3.67", "4.13", "4.57", "5.03", "5.50", "5.94"]
};

function parseNum(value) {
  if (value === null || value === undefined || String(value).trim() === "") return NaN;
  const n = Number(String(value).trim());
  return Number.isFinite(n) ? n : NaN;
}

// 测量值修约：四舍六入五凑偶
function roundHalfToEven(val, decimals) {
  if (!Number.isFinite(val)) return "";
  const factor = Math.pow(10, Math.max(0, decimals));
  const scaled = val * factor;
  const floor = Math.floor(scaled);
  const diff = scaled - floor;
  let rounded;
  if (Math.abs(diff - 0.5) < 1e-10) {
    rounded = floor % 2 === 0 ? floor : floor + 1;
  } else {
    rounded = Math.round(scaled);
  }
  return (rounded / factor).toFixed(Math.max(0, decimals));
}

// 不确定度修约（教材/PPT 统一规定）：
// 首位为 1、2、3 时取 2 位有效数字；4~9 时取 1 位有效数字；后一位只进不舍，隔零不进
function roundUncertainty(val) {
  if (!Number.isFinite(val) || val <= 0) return { text: "0", decimals: 0, value: 0 };
  const exp = Math.floor(Math.log10(val));
  const lead = Math.floor(val / Math.pow(10, exp) + 1e-12);
  const sigFigs = lead <= 3 ? 2 : 1;
  const decimals = Math.max(0, sigFigs - 1 - exp);
  const scale = Math.pow(10, sigFigs - 1 - exp);
  const scaled = val * scale;
  const trunc = Math.floor(scaled + 1e-12);
  const rem = scaled - trunc;
  const roundedInt = rem >= 0.1 - 1e-12 ? trunc + 1 : trunc;
  const finalVal = roundedInt / scale;
  return {
    text: finalVal.toFixed(decimals),
    decimals,
    value: finalVal
  };
}

function formatSciResult(valPa, uncPa) {
  if (!Number.isFinite(valPa) || !Number.isFinite(uncPa) || uncPa <= 0) return "—";
  const m11 = valPa / 1e11;
  const u11 = uncPa / 1e11;
  const u = roundUncertainty(u11);
  const mText = roundHalfToEven(m11, u.decimals);
  return `(${mText} ± ${u.text}) × 10¹¹ Pa`;
}

function linearFit(points) {
  const n = points.length;
  if (n < 2) return null;
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const meanX = sumX / n;
  const meanY = sumY / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  if (sxx <= 0) return null;
  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const r = syy > 0 ? sxy / Math.sqrt(sxx * syy) : 1;
  return { n, slope, intercept, r, r2: r * r, meanX, meanY };
}

function youngsStats(record) {
  // 表 2-1：金属丝直径 d（螺旋测微器，单位 mm）
  const dZeroRaw = parseNum(record?.dZeroMm);
  const dZeroMm = Number.isNaN(dZeroRaw) ? 0 : dZeroRaw;
  const dCorrected = [];
  for (let i = 0; i < D_SAMPLE_COUNT; i++) {
    const raw = parseNum(record?.dRaw?.[i]);
    if (!Number.isNaN(raw)) dCorrected.push({ index: i, raw, value: raw - dZeroMm });
  }
  const dN = dCorrected.length;
  const dMean = dN ? dCorrected.reduce((s, item) => s + item.value, 0) / dN : NaN;
  let dSd = NaN, dDelta = NaN;
  if (dN >= 2) {
    const sumSq = dCorrected.reduce((s, item) => s + Math.pow(item.value - dMean, 2), 0);
    dSd = Math.sqrt(sumSq / (dN - 1));
    dDelta = Math.sqrt(dSd * dSd + MICRO_DELTA_MM * MICRO_DELTA_MM);
  }
  const diameter = {
    d0Mm: dZeroMm,
    corrected: dCorrected,
    n: dN,
    mean: dMean,
    sd: dSd,
    deltaInst: MICRO_DELTA_MM,
    delta: dDelta
  };

  // 表 2-2：几何参数 L, R, b 与单块砝码质量 m
  const caliperZeroRaw = parseNum(record?.caliperZeroMm);
  const caliperZeroMm = Number.isNaN(caliperZeroRaw) ? 0 : caliperZeroRaw;
  const L = parseNum(record?.L);
  const dL = Number.isFinite(parseNum(record?.dL)) ? parseNum(record?.dL) : DEFAULT_DL_MM;
  const x1 = parseNum(record?.x1);
  const x2 = parseNum(record?.x2);
  const rStadiaCm = (Number.isFinite(x1) && Number.isFinite(x2) && x2 > x1) ? ((x2 - x1) / 3) * 100 : NaN;
  const rStadiaMm = Number.isFinite(rStadiaCm) ? rStadiaCm * 10 : NaN;
  const R = parseNum(record?.R);
  const dR = Number.isFinite(parseNum(record?.dR)) ? parseNum(record?.dR) : DEFAULT_DR_MM;
  const bRaw = parseNum(record?.b);
  const b = Number.isFinite(bRaw) ? bRaw - caliperZeroMm : NaN;
  const db = Number.isFinite(parseNum(record?.db)) ? parseNum(record?.db) : DEFAULT_DB_MM;
  const mG = Number.isFinite(parseNum(record?.m)) && parseNum(record?.m) > 0 ? parseNum(record?.m) : DEFAULT_M_G;
  const relDmPct = Number.isFinite(parseNum(record?.relDmPct)) && parseNum(record?.relDmPct) >= 0 ? parseNum(record?.relDmPct) : DEFAULT_REL_DM_PCT;
  const mKg = mG / 1000;
  const F = mKg * G_ACCEL; // N (for 1 unit mass m)

  const params = { caliperZeroMm, L, dL, x1, x2, rStadiaCm, rStadiaMm, R, dR, bRaw, b, db, mG, mKg, F, relDmPct };

  // 表 2-3：增减砝码标尺读数（单位 cm）
  const rows = [];
  const avgPoints = [];
  const upPoints = [];
  const downPoints = [];
  for (let i = 0; i < LOAD_COUNT; i++) {
    const mass = i * mKg; // kg
    const up = parseNum(record?.nUp?.[i]);
    const down = parseNum(record?.nDown?.[i]);
    const hasUp = Number.isFinite(up);
    const hasDown = Number.isFinite(down);
    const avg = (hasUp && hasDown) ? (up + down) / 2 : NaN;
    rows.push({ index: i, mass, up, down, avg });
    if (hasUp) upPoints.push({ x: mass, y: up });
    if (hasDown) downPoints.push({ x: mass, y: down });
    if (Number.isFinite(avg)) avgPoints.push({ x: mass, y: avg });
  }

  const diffs = [];
  for (let i = 0; i < LOAD_PAIRS; i++) {
    const low = rows[i].avg;
    const high = rows[i + LOAD_PAIRS].avg;
    const diff = (Number.isFinite(low) && Number.isFinite(high)) ? high - low : NaN;
    diffs.push({ index: i, low, high, diff });
  }
  const validDiffs = diffs.filter(item => Number.isFinite(item.diff));
  const diffMean = validDiffs.length ? validDiffs.reduce((s, item) => s + item.diff, 0) / validDiffs.length : NaN;
  const deltaN = Number.isFinite(diffMean) ? diffMean / LOAD_PAIRS : NaN; // per 1 block mass (cm)
  let diffSd = NaN, diffDelta = NaN;
  if (validDiffs.length >= 2) {
    const sumSq = validDiffs.reduce((s, item) => s + Math.pow(item.diff - diffMean, 2), 0);
    diffSd = Math.sqrt(sumSq / (validDiffs.length - 1));
    diffDelta = Math.sqrt(diffSd * diffSd + SCALE_DELTA_CM * SCALE_DELTA_CM);
  }
  const scale = {
    rows,
    diffs,
    nDiff: validDiffs.length,
    diffMean,
    deltaN,
    diffSd,
    deltaInstCm: SCALE_DELTA_CM,
    diffDelta
  };

  // 逐差法求 E 与不确定度合成（L, R, b, d 均 mm → m；δn 均 cm → m）
  let modulus = null;
  if (
    diameter.n >= 2 && Number.isFinite(diameter.mean) && diameter.mean > 0 &&
    Number.isFinite(L) && L > 0 && Number.isFinite(R) && R > 0 &&
    Number.isFinite(b) && b > 0 && Number.isFinite(deltaN) && deltaN > 0 &&
    validDiffs.length >= 2 && Number.isFinite(diffDelta)
  ) {
    const Lm = L * 1e-3;
    const Rm = R * 1e-3;
    const bm = b * 1e-3;
    const dm = diameter.mean * 1e-3;
    const dnM = deltaN * 1e-2;
    const ePa = (16 * F * Lm * Rm) / (Math.PI * bm * dm * dm * dnM);

    const relL = dL / L;
    const relR = dR / R;
    const relB = db / b;
    const relD = diameter.delta / diameter.mean;
    const relD2 = 2 * relD;
    const relDn = diffDelta / diffMean; // 等价于 Δ(δn) / δn
    const relM = relDmPct / 100;

    const terms = [
      { key: "L", label: "ΔL / L", rel: relL, sq: relL * relL },
      { key: "R", label: "ΔR / R", rel: relR, sq: relR * relR },
      { key: "b", label: "Δb / b", rel: relB, sq: relB * relB },
      { key: "d", label: "2Δd / d̄", rel: relD2, sq: relD2 * relD2 },
      { key: "dn", label: "Δδn' / δn'̄", rel: relDn, sq: relDn * relDn },
      { key: "m", label: "Δm / m", rel: relM, sq: relM * relM }
    ];
    const sumSq = terms.reduce((s, t) => s + t.sq, 0);
    terms.forEach(t => { t.share = sumSq > 0 ? t.sq / sumSq : 0; });

    const relE = Math.sqrt(sumSq);
    const uncPa = ePa * relE;
    const e11 = ePa / 1e11;
    const unc11 = uncPa / 1e11;
    const roundedUnc11 = roundUncertainty(unc11);

    modulus = {
      ePa,
      relE,
      uncPa,
      e11,
      unc11,
      roundedUnc11,
      terms,
      resultText: formatSciResult(ePa, uncPa)
    };
  }

  // 图解法：以 m (kg) 为横轴，n̄ᵢ (cm) 为纵轴作线性拟合
  const fitAvg = linearFit(avgPoints);
  const fitUp = linearFit(upPoints);
  const fitDown = linearFit(downPoints);
  let fit = null;
  if (fitAvg && fitAvg.slope > 0) {
    let eFitPa = NaN, eFit11 = NaN;
    if (diameter.n >= 2 && Number.isFinite(diameter.mean) && diameter.mean > 0 &&
        Number.isFinite(L) && L > 0 && Number.isFinite(R) && R > 0 && Number.isFinite(b) && b > 0) {
      const Lm = L * 1e-3, Rm = R * 1e-3, bm = b * 1e-3, dm = diameter.mean * 1e-3;
      const kSi = fitAvg.slope * 1e-2; // m / kg
      eFitPa = (16 * Lm * Rm * G_ACCEL) / (Math.PI * bm * dm * dm * kSi);
      eFit11 = eFitPa / 1e11;
    }
    fit = { ...fitAvg, eFitPa, eFit11, up: fitUp, down: fitDown, avgPoints, upPoints, downPoints };
  } else if (upPoints.length >= 2 || downPoints.length >= 2 || avgPoints.length >= 1) {
    fit = { n: avgPoints.length, slope: NaN, intercept: NaN, r: NaN, r2: NaN, eFitPa: NaN, eFit11: NaN, up: fitUp, down: fitDown, avgPoints, upPoints, downPoints };
  }

  return { diameter, params, scale, modulus, fit };
}

function youngsSummary(record) {
  const st = youngsStats(record);
  const lines = [];
  if (st.diameter.n) {
    lines.push(
      `金属丝直径 d（n = ${st.diameter.n}，d₀ = ${st.diameter.d0Mm.toFixed(3)} mm）：` +
      `d̄ = ${st.diameter.mean.toFixed(3)} mm` +
      (Number.isFinite(st.diameter.sd) ? `，S_d = ${st.diameter.sd.toFixed(5)} mm，Δ_d = ${st.diameter.delta.toFixed(4)} mm` : "")
    );
  }
  const p = st.params;
  if (Number.isFinite(p.L) || Number.isFinite(p.R) || Number.isFinite(p.b)) {
    lines.push(
      `几何参数：L = ${Number.isFinite(p.L) ? p.L.toFixed(1) : "—"} mm（Δ_L = ${p.dL} mm），` +
      `R = ${Number.isFinite(p.R) ? p.R.toFixed(1) : "—"} mm（Δ_R = ${p.dR} mm），` +
      `b = ${Number.isFinite(p.b) ? p.b.toFixed(2) : "—"} mm（Δ_b = ${p.db} mm），` +
      `m = ${p.mG} g（Δm/m = ${p.relDmPct.toFixed(1)}%）`
    );
  }
  if (st.scale.nDiff) {
    lines.push(
      `逐差结果（${st.scale.nDiff} 组）：δn'̄ = ${st.scale.diffMean.toFixed(3)} cm，` +
      `δn = δn'̄ / 5 = ${st.scale.deltaN.toFixed(4)} cm` +
      (Number.isFinite(st.scale.diffSd) ? `，S_δn' = ${st.scale.diffSd.toFixed(4)} cm，Δ_δn' = ${st.scale.diffDelta.toFixed(4)} cm` : "")
    );
  }
  if (st.modulus) {
    lines.push(
      `逐差法弹性模量：Ē = ${st.modulus.e11.toFixed(3)} × 10¹¹ Pa，` +
      `Δ_E/E = ${(st.modulus.relE * 100).toFixed(2)}%，` +
      `Δ_E = ${st.modulus.unc11.toFixed(3)} → ${st.modulus.roundedUnc11.text} × 10¹¹ Pa`
    );
    lines.push(`最终结果：E = ${st.modulus.resultText}`);
  }
  if (st.fit && Number.isFinite(st.fit.slope)) {
    lines.push(
      `作图法线性拟合：nᵢ = ${st.fit.slope.toFixed(4)}·m + ${st.fit.intercept.toFixed(4)} (cm)，R² = ${st.fit.r2.toFixed(5)}` +
      (Number.isFinite(st.fit.eFit11) ? `，由斜率得 E_图解 = ${st.fit.eFit11.toFixed(3)} × 10¹¹ Pa` : "")
    );
  }
  return { st, lines };
}

function drawYoungsPlot(container, record) {
  const st = youngsStats(record);
  const f = st.fit;
  const ptsAll = [...(f?.upPoints || []), ...(f?.downPoints || []), ...(f?.avgPoints || [])];
  if (!ptsAll.length) {
    container.textContent = "填写表 2-3 的增减砝码标尺读数后显示线性拟合图。";
    return;
  }

  const W = 680, H = 370;
  const ml = 68, mr = 28, mt = 44, mb = 58;
  const pw = W - ml - mr, ph = H - mt - mb;

  const maxXData = Math.max(...ptsAll.map(p => p.x), st.params.mKg * 9);
  const minX = 0, maxX = Math.max(1, maxXData * 1.08);
  let minY = Math.min(...ptsAll.map(p => p.y));
  let maxY = Math.max(...ptsAll.map(p => p.y));
  const ySpan = Math.max(0.2, maxY - minY);
  minY -= ySpan * 0.14;
  maxY += ySpan * 0.16;

  const sx = x => ml + ((x - minX) / (maxX - minX)) * pw;
  const sy = y => mt + ph - ((y - minY) / (maxY - minY)) * ph;

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "测量金属丝的弹性模量：标尺读数与砝码质量散点及线性拟合图");

  const mk = (tag, attrs, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  svg.append(mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#fbfcf8", stroke: "#cdd7cc" }));
  svg.append(mk("rect", { x: ml, y: mt, width: pw, height: ph, fill: "#f4f7f1", stroke: "#8aa095" }));
  svg.append(mk("text", { x: ml + pw / 2, y: 24, "text-anchor": "middle", fill: "#173c31", "font-size": 15, "font-weight": 700 }, "测量金属丝的弹性模量（nᵢ – m 线性拟合图）"));

  // Grid & ticks
  const xTicks = 5;
  for (let i = 0; i <= xTicks; i++) {
    const val = (maxX / xTicks) * i;
    const x = sx(val);
    svg.append(mk("line", { x1: x, y1: mt, x2: x, y2: mt + ph, stroke: "#d5dfd6", "stroke-dasharray": i === 0 ? "none" : "3,3" }));
    svg.append(mk("text", { x, y: mt + ph + 18, "text-anchor": "middle", fill: "#385249", "font-size": 11.5 }, val.toFixed(1)));
  }
  const yTicks = 5;
  for (let i = 0; i <= yTicks; i++) {
    const val = minY + ((maxY - minY) / yTicks) * i;
    const y = sy(val);
    svg.append(mk("line", { x1: ml, y1: y, x2: ml + pw, y2: y, stroke: "#d5dfd6", "stroke-dasharray": i === 0 ? "none" : "3,3" }));
    svg.append(mk("text", { x: ml - 8, y: y + 4, "text-anchor": "end", fill: "#385249", "font-size": 11.5 }, val.toFixed(2)));
  }

  // Axis labels
  svg.append(mk("text", { x: ml + pw / 2, y: H - 14, "text-anchor": "middle", fill: "#1e3d33", "font-size": 13, "font-weight": 600 }, "砝码质量 m / kg"));
  svg.append(mk("text", { x: 19, y: mt + ph / 2, "text-anchor": "middle", fill: "#1e3d33", "font-size": 13, "font-weight": 600, transform: `rotate(-90 19 ${mt + ph / 2})` }, "标尺读数 nᵢ / cm"));

  // Optional loading/unloading trend lines
  const drawLine = (fitObj, color, dash, width) => {
    if (!fitObj || !Number.isFinite(fitObj.slope)) return;
    const xA = 0, xB = maxXData;
    const yA = fitObj.slope * xA + fitObj.intercept;
    const yB = fitObj.slope * xB + fitObj.intercept;
    svg.append(mk("line", { x1: sx(xA), y1: sy(yA), x2: sx(xB), y2: sy(yB), stroke: color, "stroke-width": width, "stroke-dasharray": dash }));
  };
  drawLine(f?.up, "#3b82b6", "5,4", 1.3);
  drawLine(f?.down, "#d97a2c", "5,4", 1.3);
  drawLine(f, "#185a45", "none", 2.3);

  // Scatter points
  for (const p of (f?.upPoints || [])) {
    svg.append(mk("circle", { cx: sx(p.x), cy: sy(p.y), r: 3.3, fill: "#3b82b6", opacity: 0.8 }));
  }
  for (const p of (f?.downPoints || [])) {
    svg.append(mk("rect", { x: sx(p.x) - 3, y: sy(p.y) - 3, width: 6, height: 6, fill: "#d97a2c", opacity: 0.8 }));
  }
  for (const p of (f?.avgPoints || [])) {
    svg.append(mk("circle", { cx: sx(p.x), cy: sy(p.y), r: 4.3, fill: "#185a45", stroke: "#ffffff", "stroke-width": 1.2 }));
  }

  // Equation annotation box
  if (f && Number.isFinite(f.slope)) {
    const bx = ml + 14, by = mt + 14;
    svg.append(mk("rect", { x: bx, y: by, width: 256, height: Number.isFinite(f.eFit11) ? 68 : 48, rx: 7, fill: "rgba(255,253,246,0.92)", stroke: "#b7c8bc" }));
    const sign = f.intercept >= 0 ? "+" : "−";
    svg.append(mk("text", { x: bx + 11, y: by + 20, fill: "#164638", "font-size": 12.5, "font-weight": 700 }, `n̄ = ${f.slope.toFixed(4)}·m ${sign} ${Math.abs(f.intercept).toFixed(4)}`));
    svg.append(mk("text", { x: bx + 11, y: by + 39, fill: "#3a5a4e", "font-size": 11.5 }, `斜率 k = ${f.slope.toFixed(4)} cm/kg　R² = ${f.r2.toFixed(5)}`));
    if (Number.isFinite(f.eFit11)) {
      svg.append(mk("text", { x: bx + 11, y: by + 58, fill: "#b04d24", "font-size": 12, "font-weight": 700 }, `E_图解 = ${f.eFit11.toFixed(3)} × 10¹¹ Pa`));
    }
  }

  // Inline legend at bottom-right inside chart
  const lx = ml + pw - 214, ly = mt + ph - 58;
  svg.append(mk("rect", { x: lx, y: ly, width: 204, height: 48, rx: 6, fill: "rgba(255,253,246,0.9)", stroke: "#cdd7cc" }));
  svg.append(mk("circle", { cx: lx + 14, cy: ly + 15, r: 3.3, fill: "#3b82b6" }));
  svg.append(mk("text", { x: lx + 24, y: ly + 19, fill: "#28473d", "font-size": 11 }, "加载 nᵢ"));
  svg.append(mk("rect", { x: lx + 80, y: ly + 12, width: 6, height: 6, fill: "#d97a2c" }));
  svg.append(mk("text", { x: lx + 92, y: ly + 19, fill: "#28473d", "font-size": 11 }, "卸载 nᵢ#"));
  svg.append(mk("circle", { cx: lx + 14, cy: ly + 34, r: 4, fill: "#185a45" }));
  svg.append(mk("text", { x: lx + 24, y: ly + 38, fill: "#28473d", "font-size": 11 }, "平均 n̄ᵢ 与拟合直线"));

  container.replaceChildren(svg);
}
