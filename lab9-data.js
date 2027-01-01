"use strict";
const VG_THEORY = 11.55;          // 氩原子第一激发电位理论参考值 (V)
const HC_EV_NM = 1239.84198;      // hc / e (eV·nm)，用于 λ = hc / (e V_g)
const TABLE_BLOCKS = 8;           // 表 9-1 共 8 组双行（V_G2 与 I_p）
const COLS_PER_BLOCK = 10;        // 每组 10 列，共 80 个数据位
const TABLE_SLOTS = TABLE_BLOCKS * COLS_PER_BLOCK;
const PEAK_COUNT = 6;             // 逐差法标准 6 峰（n = 3）
const VG2_MAX_SAFE = 90;          // 实验安全上限：V_G2 严禁超过 90 V

// 标准模拟算例（对照北京工业大学课件第 17 页氩原子特性曲线与表 9-1 格式）
// V_G2 按表头示数（×10 V）录入，覆盖 0–82 V 共 50 个典型数据点，每个波峰与波谷极值附近保留 2–3 个点
// 6 个波峰位于 18.0, 29.5, 41.0, 52.8, 64.4, 76.2 V
// 逐差：U4-U1=34.8 V, U5-U2=34.9 V, U6-U3=35.2 V -> V_g = 104.9/9 = 11.66 V, E_r = 0.91%
const DEMO_PAIRS = [
  ["0.00", "0.0"], ["0.50", "0.1"], ["1.00", "0.6"], ["1.40", "3.2"], ["1.65", "7.8"],
  ["1.75", "9.8"], ["1.80", "10.6"], ["1.85", "10.1"], ["2.00", "7.6"], ["2.25", "3.1"],
  ["2.38", "1.8"], ["2.50", "3.4"], ["2.75", "14.2"], ["2.90", "19.2"], ["2.95", "20.1"],
  ["3.00", "19.3"], ["3.15", "14.0"], ["3.35", "5.2"], ["3.50", "2.3"], ["3.65", "5.8"],
  ["3.90", "21.8"], ["4.05", "25.4"], ["4.10", "26.2"], ["4.15", "25.3"], ["4.30", "18.6"],
  ["4.50", "7.4"], ["4.66", "3.5"], ["4.80", "7.8"], ["5.08", "27.6"], ["5.22", "31.3"],
  ["5.28", "32.1"], ["5.34", "31.1"], ["5.50", "24.5"], ["5.70", "9.8"], ["5.84", "6.2"],
  ["6.00", "12.6"], ["6.25", "33.4"], ["6.38", "38.2"], ["6.44", "39.2"], ["6.50", "38.0"],
  ["6.68", "29.8"], ["6.90", "18.2"], ["7.04", "15.1"], ["7.20", "21.4"], ["7.45", "41.2"],
  ["7.56", "45.2"], ["7.62", "46.1"], ["7.68", "45.0"], ["7.90", "37.8"], ["8.20", "29.6"]
];

const lab9Demo = {
  instrumentId: "08",
  vf: "2.30",
  vp: "7.50",
  vg1: "2.00",
  vg2Max: "85",
  ipRange: "10 nA",
  vg2Unit: "x10v",
  vg2: Array.from({ length: TABLE_SLOTS }, (_, i) => DEMO_PAIRS[i]?.[0] ?? ""),
  ip: Array.from({ length: TABLE_SLOTS }, (_, i) => DEMO_PAIRS[i]?.[1] ?? ""),
  peaks: ["18.0", "29.5", "41.0", "52.8", "64.4", "76.2"]
};

function parseNum(value) {
  if (value === null || value === undefined || String(value).trim() === "") return NaN;
  const n = Number(String(value).trim());
  return Number.isFinite(n) ? n : NaN;
}

function ipUnitLabel(record) {
  const r = record?.ipRange || "10 nA";
  return `× ${r}`;
}

function extractPoints(record) {
  const factor = record?.vg2Unit === "v" ? 1 : 10;
  const pts = [];
  for (let i = 0; i < TABLE_SLOTS; i++) {
    const vRaw = parseNum(record?.vg2?.[i]);
    const ipVal = parseNum(record?.ip?.[i]);
    if (Number.isFinite(vRaw) && Number.isFinite(ipVal)) {
      pts.push({ index: i, vg2Raw: vRaw, vg2V: vRaw * factor, ip: ipVal });
    }
  }
  pts.sort((a, b) => a.vg2V - b.vg2V);
  return pts;
}

function detectPeaksFromPoints(points) {
  if (!Array.isArray(points) || points.length < 3) return [];
  const maxIp = Math.max(...points.map(p => p.ip), 0);
  const minProm = Math.max(0.4, maxIp * 0.03);
  const candidates = [];

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1], cur = points[i], next = points[i + 1];
    if (cur.ip >= prev.ip && cur.ip >= next.ip && (cur.ip > prev.ip || cur.ip > next.ip)) {
      // Estimate local prominence against surrounding 4-point neighborhoods
      let leftMin = cur.ip;
      for (let j = i - 1; j >= Math.max(0, i - 4); j--) {
        if (points[j].ip < leftMin) leftMin = points[j].ip;
        if (points[j].ip > cur.ip) break;
      }
      let rightMin = cur.ip;
      for (let j = i + 1; j <= Math.min(points.length - 1, i + 4); j++) {
        if (points[j].ip < rightMin) rightMin = points[j].ip;
        if (points[j].ip > cur.ip) break;
      }
      const prom = Math.min(cur.ip - leftMin, cur.ip - rightMin);
      if (prom >= minProm || (cur.ip > prev.ip && cur.ip > next.ip && cur.vg2V >= 8)) {
        candidates.push({ vg2V: cur.vg2V, ip: cur.ip, prom });
      }
    }
  }

  // Merge candidates closer than 6 V, keeping higher Ip
  const merged = [];
  for (const c of candidates) {
    const last = merged[merged.length - 1];
    if (last && Math.abs(c.vg2V - last.vg2V) < 6.0) {
      if (c.ip > last.ip) merged[merged.length - 1] = c;
    } else {
      merged.push(c);
    }
  }
  return merged.slice(0, PEAK_COUNT);
}

function fhStats(record) {
  const points = extractPoints(record);
  const autoPeaks = detectPeaksFromPoints(points);

  const manualPeaks = Array.from({ length: PEAK_COUNT }, (_, i) => parseNum(record?.peaks?.[i]));
  const hasManual = manualPeaks.some(Number.isFinite);
  const activePeaks = hasManual
    ? manualPeaks
    : Array.from({ length: PEAK_COUNT }, (_, i) => autoPeaks[i]?.vg2V ?? NaN);

  const validPeakCount = activePeaks.filter(Number.isFinite).length;

  // Adjacent differences U_{i+1} - U_i
  const adjDiffs = [];
  for (let i = 0; i < PEAK_COUNT - 1; i++) {
    const a = activePeaks[i], b = activePeaks[i + 1];
    adjDiffs.push(Number.isFinite(a) && Number.isFinite(b) ? b - a : NaN);
  }

  // Successive differences: standard n = 3 (6 peaks): U4-U1, U5-U2, U6-U3 -> V_g = (1/9) * sum
  // Fallback n = 2 if first 4 peaks filled: U3-U1, U4-U2 -> V_g = (1/4) * sum
  const diffs3 = [0, 1, 2].map(i => {
    const a = activePeaks[i], b = activePeaks[i + 3];
    return Number.isFinite(a) && Number.isFinite(b) ? b - a : NaN;
  });

  let n = 0;
  let usedDiffs = [];
  if (diffs3.every(Number.isFinite)) {
    n = 3;
    usedDiffs = diffs3;
  } else if (activePeaks.slice(0, 4).every(Number.isFinite)) {
    n = 2;
    usedDiffs = [activePeaks[2] - activePeaks[0], activePeaks[3] - activePeaks[1]];
  }

  const vgMean = n > 0
    ? usedDiffs.reduce((s, d) => s + d, 0) / (n * n)
    : NaN;

  // Individual estimates d_i / n for A-type uncertainty reference
  const unitEsts = n > 0 ? usedDiffs.map(d => d / n) : [];
  let sdEst = NaN;
  if (unitEsts.length >= 2) {
    const sq = unitEsts.reduce((s, v) => s + (v - vgMean) * (v - vgMean), 0);
    sdEst = Math.sqrt(sq / (unitEsts.length - 1));
  }

  const erPct = Number.isFinite(vgMean)
    ? (Math.abs(vgMean - VG_THEORY) / VG_THEORY) * 100
    : NaN;
  const lambdaNm = Number.isFinite(vgMean) && vgMean > 0
    ? HC_EV_NM / vgMean
    : NaN;

  const maxVg2V = points.length ? points[points.length - 1].vg2V : NaN;
  const overLimit = Number.isFinite(maxVg2V) && maxVg2V > VG2_MAX_SAFE;

  return {
    points,
    pointCount: points.length,
    autoPeaks,
    manualPeaks,
    hasManual,
    activePeaks,
    validPeakCount,
    adjDiffs,
    diffs3,
    n,
    usedDiffs,
    vgMean,
    sdEst,
    erPct,
    lambdaNm,
    maxVg2V,
    overLimit
  };
}

function fhSummary(record) {
  const st = fhStats(record);
  const lines = [
    `仪器编号：${record?.instrumentId || "—"} 号；电压参数：V_f = ${record?.vf || "—"} V，V_p = ${record?.vp || "—"} V，V_G1 = ${record?.vg1 || "—"} V，V_G2 范围 0–${record?.vg2Max || "90"} V，电流档位 ${ipUnitLabel(record)}`
  ];
  lines.push(`表 9-1 有效数据点：${st.pointCount} 组（自动识别波峰 ${st.autoPeaks.length} 个；当前采用${st.hasManual ? "已确认峰值" : "自动识别峰值"} ${st.validPeakCount} 个）`);
  if (st.n === 3) {
    lines.push(
      `逐差项（n = 3）：U₄ − U₁ = ${st.diffs3[0].toFixed(2)} V，U₅ − U₂ = ${st.diffs3[1].toFixed(2)} V，U₆ − U₃ = ${st.diffs3[2].toFixed(2)} V`
    );
  } else if (st.n === 2) {
    lines.push(
      `逐差项（n = 2）：U₃ − U₁ = ${st.usedDiffs[0].toFixed(2)} V，U₄ − U₂ = ${st.usedDiffs[1].toFixed(2)} V`
    );
  }
  if (Number.isFinite(st.vgMean)) {
    lines.push(
      `氩原子第一激发电位 V_g = ${st.vgMean.toFixed(2)} V（理论值 V_G理 = ${VG_THEORY.toFixed(2)} V），相对误差 E_r = ${st.erPct.toFixed(2)}%，对应退激发辐射波长 λ ≈ ${st.lambdaNm.toFixed(1)} nm`
    );
  }
  return { st, lines };
}

function drawFHCurvePlot(container, record) {
  const st = fhStats(record);
  if (st.pointCount < 2) {
    container.textContent = "在表 9-1 填写至少 2 组 (V_G2, I_p) 数据后自动绘制 I_p–V_G2 特性曲线。";
    return;
  }

  const W = 720, H = 390;
  const ml = 68, mr = 28, mt = 48, mb = 58;
  const pw = W - ml - mr, ph = H - mt - mb;

  const pts = st.points;
  const maxX = Math.max(90, Math.ceil((pts[pts.length - 1].vg2V + 4) / 10) * 10);
  const maxYData = Math.max(...pts.map(p => p.ip), 5);
  const maxY = Math.ceil((maxYData * 1.15) / 5) * 5;

  const sx = x => ml + (x / maxX) * pw;
  const sy = y => mt + ph - (y / maxY) * ph;

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "氩原子弗兰克-赫兹实验 Ip-VG2 特性曲线与峰值标记图");

  const mk = (tag, attrs, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  svg.append(mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#fbfcf8", stroke: "#cdd7cc" }));
  svg.append(mk("rect", { x: ml, y: mt, width: pw, height: ph, fill: "#f4f7f1", stroke: "#8aa095" }));
  svg.append(mk("text", { x: ml + pw / 2, y: 27, "text-anchor": "middle", fill: "#173c31", "font-size": 15.5, "font-weight": 700 }, "氩原子弗兰克-赫兹特性曲线（Iₚ – V_G2）"));

  // Grid lines X (every 10 V)
  for (let x = 0; x <= maxX; x += 10) {
    const px = sx(x);
    svg.append(mk("line", { x1: px, y1: mt, x2: px, y2: mt + ph, stroke: "#d5dfd6", "stroke-dasharray": x === 0 ? "none" : "3,3" }));
    svg.append(mk("text", { x: px, y: mt + ph + 18, "text-anchor": "middle", fill: "#385249", "font-size": 11.5 }, String(x)));
  }
  // Grid lines Y
  const yTicks = 5;
  for (let i = 0; i <= yTicks; i++) {
    const val = (maxY / yTicks) * i;
    const py = sy(val);
    svg.append(mk("line", { x1: ml, y1: py, x2: ml + pw, y2: py, stroke: "#d5dfd6", "stroke-dasharray": i === 0 ? "none" : "3,3" }));
    svg.append(mk("text", { x: ml - 8, y: py + 4, "text-anchor": "end", fill: "#385249", "font-size": 11.5 }, val.toFixed(0)));
  }

  svg.append(mk("text", { x: ml + pw / 2, y: H - 14, "text-anchor": "middle", fill: "#1e3d33", "font-size": 13, "font-weight": 600 }, "第二栅极加速电压 V_G2 / V"));
  svg.append(mk("text", { x: 20, y: mt + ph / 2, "text-anchor": "middle", fill: "#1e3d33", "font-size": 13, "font-weight": 600, transform: `rotate(-90 20 ${mt + ph / 2})` }, `板极电流 Iₚ / (${ipUnitLabel(record)})`));

  // Smooth Catmull-Rom curve through sorted raw points
  let pathD = `M${sx(pts[0].vg2V).toFixed(1)},${sy(pts[0].ip).toFixed(1)}`;
  if (pts.length === 2) {
    pathD += `L${sx(pts[1].vg2V).toFixed(1)},${sy(pts[1].ip).toFixed(1)}`;
  } else {
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const x1 = sx(p1.vg2V), y1 = sy(p1.ip);
      const x2 = sx(p2.vg2V), y2 = sy(p2.ip);
      const c1x = x1 + (sx(p2.vg2V) - sx(p0.vg2V)) / 6;
      const c1y = Math.min(mt + ph, Math.max(mt, y1 + (sy(p2.ip) - sy(p0.ip)) / 6));
      const c2x = x2 - (sx(p3.vg2V) - sx(p1.vg2V)) / 6;
      const c2y = Math.min(mt + ph, Math.max(mt, y2 - (sy(p3.ip) - sy(p1.ip)) / 6));
      pathD += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
    }
  }
  svg.append(mk("path", { d: pathD, fill: "none", stroke: "#185a45", "stroke-width": 2.2 }));

  // Vertical dashed peak markers
  const lookupY = v => {
    let best = pts[0], bestD = Math.abs(pts[0].vg2V - v);
    for (const p of pts) {
      const d = Math.abs(p.vg2V - v);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best.ip;
  };
  st.activePeaks.forEach((pkV, idx) => {
    if (!Number.isFinite(pkV) || pkV < 0 || pkV > maxX) return;
    const px = sx(pkV);
    const py = sy(lookupY(pkV));
    svg.append(mk("line", { x1: px, y1: py, x2: px, y2: mt + ph, stroke: "#d96b34", "stroke-width": 1.3, "stroke-dasharray": "4,3" }));
    svg.append(mk("circle", { cx: px, cy: py, r: 5.2, fill: "#d96b34", stroke: "#ffffff", "stroke-width": 1.5 }));
    svg.append(mk("text", { x: px, y: Math.max(mt + 13, py - 9), "text-anchor": "middle", fill: "#a6451b", "font-size": 11, "font-weight": 700 }, `U${idx + 1}`));
  });

  // Raw data points
  pts.forEach(p => {
    svg.append(mk("circle", { cx: sx(p.vg2V), cy: sy(p.ip), r: 3.1, fill: "#1b5e4a", stroke: "#ffffff", "stroke-width": 1 }));
  });

  // Annotation summary box (top-left inside plot)
  const bx = ml + 12, by = mt + 10;
  svg.append(mk("rect", { x: bx, y: by, width: 238, height: 82, rx: 7, fill: "rgba(255,253,246,0.94)", stroke: "#b7c8bc" }));
  svg.append(mk("text", { x: bx + 11, y: by + 20, fill: "#164638", "font-size": 11.5, "font-weight": 700 }, `有效数据点：${st.pointCount} 组　峰值：${st.validPeakCount} 个`));
  if (Number.isFinite(st.vgMean)) {
    svg.append(mk("text", { x: bx + 11, y: by + 39, fill: "#1b4d3e", "font-size": 12, "font-weight": 700 }, `逐差法 V_g = ${st.vgMean.toFixed(2)} V（理论 ${VG_THEORY} V）`));
    svg.append(mk("text", { x: bx + 11, y: by + 58, fill: st.erPct <= 3 ? "#15693d" : "#a64920", "font-size": 11.5, "font-weight": 600 }, `相对误差 Eᵣ = ${st.erPct.toFixed(2)}%　λ ≈ ${st.lambdaNm.toFixed(1)} nm`));
  } else {
    svg.append(mk("text", { x: bx + 11, y: by + 44, fill: "#506a60", "font-size": 11.5 }, "请记录至少 4–6 个波峰以计算 V_g"));
  }
  svg.append(mk("text", { x: bx + 11, y: by + 74, fill: "#526e63", "font-size": 10.5 }, "橙点：峰值电压 U₁–U₆　绿点：实测数据点"));

  container.replaceChildren(svg);
}
