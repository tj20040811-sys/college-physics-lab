"use strict";
const MU0 = 4 * Math.PI * 1e-7; // 真空磁导率 H/m
const AXIAL_XS_CM = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const GRID_SIZE = 7;
// 由非均匀磁场探测线圈优化几何（d1=d0/3, l≈0.68 d0, f=1000 Hz, π≈3.14）导出的 MKS 简化系数
const PROBE_COEFF = 5.958e-4;

const DEFAULT_N = 6100;
const DEFAULT_D0_MM = 12.0;
const DEFAULT_N0 = 500;
const DEFAULT_R_M = 0.100;
const DEFAULT_RS_OHM = 1.0;
const DEFAULT_URS1_MV = 10.0; // 单线圈测量时 Rs 上电压（对应 I = 0.0100 A）
const DEFAULT_URS2_MV = 5.0;  // 共轴双线圈测量时 Rs 上电压（对应 I = 0.0050 A）
const UNIFORM_LIMIT_PCT = 2.0;

// 标准模拟算例（严格对照毕奥-萨伐尔定理与亥姆霍兹线圈 2D 数值积分结果校准）
// 单线圈 I1 = 10.0 mA: B_m计(0..9 cm) = 4.443 .. 1.825 × 10^-5 T
// 双线圈 I2 = 5.0 mA:  B_P = 3.179 × 10^-5 T → U_m ≈ 46.9 mV, 7×7 网格均匀性 ±1.28% ≤ ±2.0%
const lab6Demo = {
  N: "6100",
  d0Mm: "12.0",
  N0: "500",
  Rm: "0.100",
  Rs: "1.0",
  uRs1Mv: "10.0",
  uRs2Mv: "5.0",
  axialUm: ["64.8", "64.0", "61.2", "57.1", "51.9", "46.4", "40.9", "35.6", "30.8", "26.5"],
  gridUm: [
    ["47.6", "46.9", "46.6", "46.4", "46.6", "47.0", "47.5"],
    ["47.2", "47.0", "46.9", "46.8", "46.9", "47.0", "47.3"],
    ["46.9", "46.9", "46.9", "46.9", "46.9", "46.9", "46.8"],
    ["46.7", "46.8", "46.9", "46.9", "46.9", "46.8", "46.7"],
    ["46.8", "46.9", "46.9", "46.9", "46.9", "46.9", "46.9"],
    ["47.3", "47.0", "46.9", "46.8", "46.9", "47.0", "47.2"],
    ["47.5", "47.0", "46.6", "46.5", "46.6", "46.9", "47.6"]
  ]
};

function parseNum(value) {
  if (value === null || value === undefined || String(value).trim() === "") return NaN;
  const n = Number(String(value).trim());
  return Number.isFinite(n) ? n : NaN;
}

// 圆形电流轴线上磁感应强度峰值（I 为有效值，故分母含 √2），返回单位 10^-5 T
function calcBmCalc1e5(xCm, N0, Rm, I) {
  if (!Number.isFinite(xCm) || !Number.isFinite(N0) || !Number.isFinite(Rm) || !Number.isFinite(I) || Rm <= 0) return NaN;
  const x = xCm * 0.01;
  const bTesla = (MU0 * N0 * Rm * Rm * I) / (Math.SQRT2 * Math.pow(Rm * Rm + x * x, 1.5));
  return bTesla * 1e5;
}

// 探测线圈测量磁感应强度峰值 B_m测 = 5.958e-4 * U_m(V) / [N * d0(m)^2]，返回单位 10^-5 T
function calcBmMeas1e5(uMv, N, d0Mm) {
  if (!Number.isFinite(uMv) || !Number.isFinite(N) || !Number.isFinite(d0Mm) || N <= 0 || d0Mm <= 0) return NaN;
  const uV = uMv * 1e-3;
  const d0M = d0Mm * 1e-3;
  const bTesla = (PROBE_COEFF * uV) / (N * d0M * d0M);
  return bTesla * 1e5;
}

// 由 x=0 处实测电动势 U0 反推探测线圈等效外径 d0 (mm)（对应课件第 14 页“测一个点反推 d0”）
function inferD0FromX0(u0Mv, N, N0, Rm, I) {
  const bCalc1e5 = calcBmCalc1e5(0, N0, Rm, I);
  if (!Number.isFinite(u0Mv) || u0Mv <= 0 || !Number.isFinite(N) || N <= 0 || !Number.isFinite(bCalc1e5) || bCalc1e5 <= 0) return NaN;
  const bTesla = bCalc1e5 * 1e-5;
  const uV = u0Mv * 1e-3;
  const d0M = Math.sqrt((PROBE_COEFF * uV) / (N * bTesla));
  return d0M * 1e3;
}

function magneticStats(record) {
  const N = Number.isFinite(parseNum(record?.N)) && parseNum(record?.N) > 0 ? parseNum(record.N) : DEFAULT_N;
  const d0Mm = Number.isFinite(parseNum(record?.d0Mm)) && parseNum(record?.d0Mm) > 0 ? parseNum(record.d0Mm) : DEFAULT_D0_MM;
  const d0M = d0Mm * 1e-3;
  const nd02 = N * d0M * d0M; // m^2

  const N0 = Number.isFinite(parseNum(record?.N0)) && parseNum(record?.N0) > 0 ? parseNum(record.N0) : DEFAULT_N0;
  const Rm = Number.isFinite(parseNum(record?.Rm)) && parseNum(record?.Rm) > 0 ? parseNum(record.Rm) : DEFAULT_R_M;
  const Rs = Number.isFinite(parseNum(record?.Rs)) && parseNum(record?.Rs) > 0 ? parseNum(record.Rs) : DEFAULT_RS_OHM;
  const uRs1Mv = Number.isFinite(parseNum(record?.uRs1Mv)) && parseNum(record?.uRs1Mv) > 0 ? parseNum(record.uRs1Mv) : DEFAULT_URS1_MV;
  const uRs2Mv = Number.isFinite(parseNum(record?.uRs2Mv)) && parseNum(record?.uRs2Mv) > 0 ? parseNum(record.uRs2Mv) : DEFAULT_URS2_MV;
  const I1 = (uRs1Mv * 1e-3) / Rs; // A
  const I2 = (uRs2Mv * 1e-3) / Rs; // A

  const params = { N, d0Mm, d0M, nd02, N0, Rm, Rs, uRs1Mv, uRs2Mv, I1, I2 };

  // 表 6-1：轴线磁场分布
  const rows = AXIAL_XS_CM.map((xCm, i) => {
    const uMv = parseNum(record?.axialUm?.[i]);
    const bmCalc1e5 = calcBmCalc1e5(xCm, N0, Rm, I1);
    const bmMeas1e5 = Number.isFinite(uMv) ? calcBmMeas1e5(uMv, N, d0Mm) : NaN;
    const erPct = (Number.isFinite(bmMeas1e5) && Number.isFinite(bmCalc1e5) && bmCalc1e5 > 0)
      ? Math.abs(bmMeas1e5 - bmCalc1e5) / bmCalc1e5 * 100
      : NaN;
    return { index: i, xCm, uMv, bmMeas1e5, bmCalc1e5, erPct };
  });
  const validRows = rows.filter(r => Number.isFinite(r.erPct));
  const meanErPct = validRows.length ? validRows.reduce((s, r) => s + r.erPct, 0) / validRows.length : NaN;
  let maxErPct = NaN, maxErX = NaN;
  for (const r of validRows) {
    if (!Number.isFinite(maxErPct) || r.erPct > maxErPct) {
      maxErPct = r.erPct;
      maxErX = r.xCm;
    }
  }
  const axial = { rows, validCount: validRows.length, meanErPct, maxErPct, maxErX };

  // 表 6-2：共轴双线圈 7×7 磁场分布（49 点）
  const matrix = [];
  let count = 0, sum = 0;
  let min = Infinity, max = -Infinity;
  let minPos = null, maxPos = null;
  for (let r = 0; r < GRID_SIZE; r++) {
    const rowArr = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = parseNum(record?.gridUm?.[r]?.[c]);
      rowArr.push(val);
      if (Number.isFinite(val)) {
        count++;
        sum += val;
        if (val < min) { min = val; minPos = [r + 1, c + 1]; }
        if (val > max) { max = val; maxPos = [r + 1, c + 1]; }
      }
    }
    matrix.push(rowArr);
  }
  const mean = count ? sum / count : NaN;
  const mid = count ? (max + min) / 2 : NaN;
  const halfDiffPct = (count && mid > 0) ? ((max - min) / (max + min)) * 100 : NaN;
  const maxDevMeanPct = (count && mean > 0) ? (Math.max(Math.abs(max - mean), Math.abs(mean - min)) / mean) * 100 : NaN;
  const isUniform = count > 0 && Number.isFinite(halfDiffPct) && halfDiffPct <= UNIFORM_LIMIT_PCT;
  const helmholtz = {
    matrix, count,
    min: count ? min : NaN,
    max: count ? max : NaN,
    mean, mid, halfDiffPct, maxDevMeanPct, isUniform, minPos, maxPos,
    bCenter1e5: Number.isFinite(mean) ? calcBmMeas1e5(mean, N, d0Mm) : NaN,
    bCenterCalc1e5: 0.71554 * MU0 * N0 * I2 * Math.SQRT2 / Rm * 1e5
  };

  return { params, axial, helmholtz };
}

function magneticSummary(record) {
  const st = magneticStats(record);
  const p = st.params, a = st.axial, h = st.helmholtz;
  const lines = [
    `探测线圈参数：N = ${p.N} 匝，d₀ = ${p.d0Mm.toFixed(1)} mm，Nd₀² = ${p.nd02.toFixed(4)} m²；` +
    `大线圈 N₀ = ${p.N0} 匝，R̄ = ${p.Rm.toFixed(3)} m，R_s = ${p.Rs.toFixed(2)} Ω`
  ];
  lines.push(
    `单线圈测量电流 I₁ = ${p.uRs1Mv.toFixed(1)} mV / ${p.Rs.toFixed(2)} Ω = ${(p.I1 * 1000).toFixed(2)} mA；` +
    `双线圈测量电流 I₂ = ${p.uRs2Mv.toFixed(1)} mV / ${p.Rs.toFixed(2)} Ω = ${(p.I2 * 1000).toFixed(2)} mA`
  );
  if (a.validCount) {
    lines.push(
      `表 6-1（${a.validCount} / 10 点）：平均相对误差 Ē_r = ${a.meanErPct.toFixed(2)}%，` +
      `最大相对误差 E_r,max = ${a.maxErPct.toFixed(2)}%（x = ${a.maxErX.toFixed(2)} cm）`
    );
  }
  if (h.count) {
    lines.push(
      `表 6-2（${h.count} / 49 点）：U_min = ${h.min.toFixed(1)} mV（${h.minPos[0]},${h.minPos[1]}），` +
      `U_max = ${h.max.toFixed(1)} mV（${h.maxPos[0]},${h.maxPos[1]}），` +
      `半极差相对偏差 ±${h.halfDiffPct.toFixed(2)}%（${h.isUniform ? "满足 ±2.0% 均匀条件" : "超出 ±2.0% 范围"}）`
    );
  }
  return { st, lines };
}

function drawAxialPlot(container, record) {
  const st = magneticStats(record);
  const p = st.params, a = st.axial;
  if (!a.validCount) {
    container.textContent = "填写表 6-1 的毫伏表读数 U_m 后显示 B_m–x 对比曲线。";
    return;
  }

  const W = 680, H = 370;
  const ml = 68, mr = 28, mt = 46, mb = 58;
  const pw = W - ml - mr, ph = H - mt - mb;

  const minX = 0, maxX = 9.4;
  const vals = a.rows.flatMap(r => [r.bmCalc1e5, r.bmMeas1e5]).filter(Number.isFinite);
  let minY = Math.min(0, ...vals);
  let maxY = Math.max(...vals, 1) * 1.16;

  const sx = x => ml + ((x - minX) / (maxX - minX)) * pw;
  const sy = y => mt + ph - ((y - minY) / (maxY - minY)) * ph;

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "圆形电流轴线磁场分布：实测值与理论计算值 B_m–x 对比曲线");

  const mk = (tag, attrs, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  svg.append(mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#fbfcf8", stroke: "#cdd7cc" }));
  svg.append(mk("rect", { x: ml, y: mt, width: pw, height: ph, fill: "#f4f7f1", stroke: "#8aa095" }));
  svg.append(mk("text", { x: ml + pw / 2, y: 26, "text-anchor": "middle", fill: "#173c31", "font-size": 15, "font-weight": 700 }, "圆形电流轴线磁场分布（Bₘ – x 对比曲线）"));

  // Grid & ticks
  for (let x = 0; x <= 9; x++) {
    const px = sx(x);
    svg.append(mk("line", { x1: px, y1: mt, x2: px, y2: mt + ph, stroke: "#d5dfd6", "stroke-dasharray": x === 0 ? "none" : "3,3" }));
    svg.append(mk("text", { x: px, y: mt + ph + 18, "text-anchor": "middle", fill: "#385249", "font-size": 11.5 }, x.toFixed(0)));
  }
  const yTicks = 5;
  for (let i = 0; i <= yTicks; i++) {
    const val = minY + ((maxY - minY) / yTicks) * i;
    const py = sy(val);
    svg.append(mk("line", { x1: ml, y1: py, x2: ml + pw, y2: py, stroke: "#d5dfd6", "stroke-dasharray": i === 0 ? "none" : "3,3" }));
    svg.append(mk("text", { x: ml - 8, y: py + 4, "text-anchor": "end", fill: "#385249", "font-size": 11.5 }, val.toFixed(2)));
  }

  svg.append(mk("text", { x: ml + pw / 2, y: H - 14, "text-anchor": "middle", fill: "#1e3d33", "font-size": 13, "font-weight": 600 }, "距原点距离 x / cm"));
  svg.append(mk("text", { x: 19, y: mt + ph / 2, "text-anchor": "middle", fill: "#1e3d33", "font-size": 13, "font-weight": 600, transform: `rotate(-90 19 ${mt + ph / 2})` }, "磁感应强度 Bₘ / (10⁻⁵ T)"));

  // Smooth theoretical curve B_m计
  let dTheory = "";
  for (let i = 0; i <= 90; i++) {
    const x = i * 0.1;
    const y = calcBmCalc1e5(x, p.N0, p.Rm, p.I1);
    dTheory += (i === 0 ? "M" : "L") + sx(x).toFixed(1) + "," + sy(y).toFixed(1);
  }
  svg.append(mk("path", { d: dTheory, fill: "none", stroke: "#185a45", "stroke-width": 2.4 }));

  // Experimental polyline + scatter B_m测
  const measRows = a.rows.filter(r => Number.isFinite(r.bmMeas1e5));
  if (measRows.length >= 2) {
    const dMeas = measRows.map((r, i) => (i === 0 ? "M" : "L") + sx(r.xCm).toFixed(1) + "," + sy(r.bmMeas1e5).toFixed(1)).join("");
    svg.append(mk("path", { d: dMeas, fill: "none", stroke: "#d96b34", "stroke-width": 1.8, "stroke-dasharray": "6,4" }));
  }
  measRows.forEach(r => {
    svg.append(mk("circle", { cx: sx(r.xCm), cy: sy(r.bmMeas1e5), r: 4.5, fill: "#d96b34", stroke: "#ffffff", "stroke-width": 1.3 }));
  });

  // Annotation box (top-right inside plot)
  const bx = ml + pw - 236, by = mt + 12;
  svg.append(mk("rect", { x: bx, y: by, width: 224, height: 68, rx: 7, fill: "rgba(255,253,246,0.94)", stroke: "#b7c8bc" }));
  svg.append(mk("text", { x: bx + 11, y: by + 20, fill: "#164638", "font-size": 11.5, "font-weight": 700 }, `Nd₀² = ${p.nd02.toFixed(4)} m²　I₁ = ${(p.I1 * 1000).toFixed(1)} mA`));
  svg.append(mk("text", { x: bx + 11, y: by + 39, fill: "#3a5a4e", "font-size": 11.5 }, `平均相对误差 Ēᵣ = ${a.meanErPct.toFixed(2)}%`));
  svg.append(mk("text", { x: bx + 11, y: by + 57, fill: "#a64920", "font-size": 11.5, "font-weight": 600 }, `最大误差 ${a.maxErPct.toFixed(2)}% (x=${a.maxErX.toFixed(1)} cm)`));

  // Legend (bottom-left inside plot)
  const lx = ml + 14, ly = mt + ph - 52;
  svg.append(mk("rect", { x: lx, y: ly, width: 178, height: 42, rx: 6, fill: "rgba(255,253,246,0.92)", stroke: "#cdd7cc" }));
  svg.append(mk("line", { x1: lx + 10, y1: ly + 14, x2: lx + 34, y2: ly + 14, stroke: "#185a45", "stroke-width": 2.4 }));
  svg.append(mk("text", { x: lx + 42, y: ly + 18, fill: "#28473d", "font-size": 11 }, "理论值 Bₘ计"));
  svg.append(mk("line", { x1: lx + 10, y1: ly + 31, x2: lx + 34, y2: ly + 31, stroke: "#d96b34", "stroke-width": 1.8, "stroke-dasharray": "5,3" }));
  svg.append(mk("circle", { cx: lx + 22, cy: ly + 31, r: 3.6, fill: "#d96b34", stroke: "#fff", "stroke-width": 1 }));
  svg.append(mk("text", { x: lx + 42, y: ly + 35, fill: "#28473d", "font-size": 11 }, "测量值 Bₘ测"));

  container.replaceChildren(svg);
}

function drawHelmholtzMap(container, record) {
  const st = magneticStats(record);
  const h = st.helmholtz;
  if (!h.count) {
    container.textContent = "填写表 6-2 的 7×7 网格读数 U_m 后显示亥姆霍兹线圈均匀区热力图。";
    return;
  }

  const W = 540, H = 370;
  const ml = 54, mt = 48, cell = 38;
  const gridW = cell * GRID_SIZE, gridH = cell * GRID_SIZE;

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "共轴双线圈中心区域 7×7 电动势 U_m 热力分布图");

  const mk = (tag, attrs, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  svg.append(mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#fbfcf8", stroke: "#cdd7cc" }));
  svg.append(mk("text", { x: W / 2, y: 26, "text-anchor": "middle", fill: "#173c31", "font-size": 14.5, "font-weight": 700 }, "共轴线圈中心 7×7 磁场分布热力图（Uₘ / mV）"));

  // Axis labels
  for (let i = 0; i < GRID_SIZE; i++) {
    svg.append(mk("text", { x: ml + i * cell + cell / 2, y: mt - 8, "text-anchor": "middle", fill: "#385249", "font-size": 11.5, "font-weight": 600 }, String(i + 1)));
    svg.append(mk("text", { x: ml - 14, y: mt + i * cell + cell / 2 + 4, "text-anchor": "end", fill: "#385249", "font-size": 11.5, "font-weight": 600 }, String(i + 1)));
  }

  const span = Math.max(0.1, h.max - h.min);
  const colorFor = v => {
    const u = (v - h.min) / span; // 0 (cool blue-green) -> 0.5 (mint) -> 1 (warm amber)
    const r = Math.round(166 + 82 * u);
    const g = Math.round(224 - 24 * Math.abs(u - 0.5) * 2 - 22 * u);
    const b = Math.round(218 - 94 * u);
    return `rgb(${r},${g},${b})`;
  };

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = h.matrix[r][c];
      const x = ml + c * cell, y = mt + r * cell;
      const fill = Number.isFinite(val) ? colorFor(val) : "#eceee9";
      const isMax = h.maxPos && h.maxPos[0] === r + 1 && h.maxPos[1] === c + 1;
      const isMin = h.minPos && h.minPos[0] === r + 1 && h.minPos[1] === c + 1;
      svg.append(mk("rect", {
        x, y, width: cell, height: cell,
        fill, stroke: isMax ? "#b93d24" : isMin ? "#185a8f" : "#ffffff",
        "stroke-width": isMax || isMin ? 2.4 : 1.2
      }));
      if (Number.isFinite(val)) {
        svg.append(mk("text", {
          x: x + cell / 2, y: y + cell / 2 + 4, "text-anchor": "middle",
          fill: "#173029", "font-size": 10.5, "font-weight": isMax || isMin ? 700 : 500
        }, val.toFixed(1)));
      }
    }
  }

  // Right-side summary box
  const sxBox = ml + gridW + 22, syBox = mt + 10, sw = W - sxBox - 16;
  svg.append(mk("rect", { x: sxBox, y: syBox, width: sw, height: 224, rx: 8, fill: "#f4f7f1", stroke: "#c4d1c5" }));
  svg.append(mk("text", { x: sxBox + 12, y: syBox + 24, fill: "#173c31", "font-size": 12.5, "font-weight": 700 }, "均匀性判据分析"));
  svg.append(mk("text", { x: sxBox + 12, y: syBox + 49, fill: "#2c4b41", "font-size": 11.5 }, `有效测点：${h.count} / 49`));
  svg.append(mk("text", { x: sxBox + 12, y: syBox + 71, fill: "#b93d24", "font-size": 11.5, "font-weight": 600 }, `Uₘₐₓ = ${h.max.toFixed(1)} mV (${h.maxPos[0]},${h.maxPos[1]})`));
  svg.append(mk("text", { x: sxBox + 12, y: syBox + 93, fill: "#185a8f", "font-size": 11.5, "font-weight": 600 }, `Uₘᵢₙ = ${h.min.toFixed(1)} mV (${h.minPos[0]},${h.minPos[1]})`));
  svg.append(mk("text", { x: sxBox + 12, y: syBox + 115, fill: "#2c4b41", "font-size": 11.5 }, `平均值 Ū = ${h.mean.toFixed(2)} mV`));
  svg.append(mk("text", { x: sxBox + 12, y: syBox + 139, fill: "#1d3d33", "font-size": 11.5, "font-weight": 700 }, `相对差值：±${h.halfDiffPct.toFixed(2)}%`));
  svg.append(mk("text", { x: sxBox + 12, y: syBox + 163, fill: h.isUniform ? "#15693d" : "#b14c22", "font-size": 11.5, "font-weight": 700 }, h.isUniform ? "✓ 满足 ±2.0% 均匀区" : "△ 超出 ±2.0% 判据"));
  svg.append(mk("text", { x: sxBox + 12, y: syBox + 189, fill: "#4a665d", "font-size": 10.5 }, "红框：最大值　蓝框：最小值"));
  svg.append(mk("text", { x: sxBox + 12, y: syBox + 207, fill: "#4a665d", "font-size": 10.5 }, "公式：±(max−min)/(max+min)"));

  // Bottom color legend
  const ly = mt + gridH + 20;
  const gradId = "helmGrad6";
  const defs = mk("defs", {});
  const grad = mk("linearGradient", { id: gradId, x1: "0%", y1: "0%", x2: "100%", y2: "0%" });
  grad.append(mk("stop", { offset: "0%", "stop-color": "rgb(166,224,218)" }));
  grad.append(mk("stop", { offset: "50%", "stop-color": "rgb(207,189,171)" }));
  grad.append(mk("stop", { offset: "100%", "stop-color": "rgb(248,178,124)" }));
  defs.append(grad); svg.append(defs);
  svg.append(mk("text", { x: ml, y: ly + 12, fill: "#385249", "font-size": 11 }, h.min.toFixed(1) + " mV"));
  svg.append(mk("rect", { x: ml + 52, y: ly + 2, width: 158, height: 12, rx: 3, fill: `url(#${gradId})`, stroke: "#b7c4ba" }));
  svg.append(mk("text", { x: ml + 218, y: ly + 12, fill: "#385249", "font-size": 11 }, h.max.toFixed(1) + " mV"));

  container.replaceChildren(svg);
}
