"use strict";

const RUN_COUNT = 6;
const DELTA_INST_MIN = 1; // (Δ_φ)_B = Δ_仪 = 1'

// 贴合北京工业大学 PPT 第 18 页标准算例：
// 测得 φ̄ = 120° 1'，S_φ ≈ 1.04'（取 1'），Δ_φ = √(S_φ² + 1²) ≈ 1.44'（进位取 2'），A = 59° 59' ± 2'
const lab7Demo = [
  { t1d: "330", t1m: "3", t2d: "150", t2m: "3", p1d: "210", p1m: "3", p2d: "30", p2m: "3" },
  { t1d: "330", t1m: "4", t2d: "150", t2m: "4", p1d: "210", p1m: "4", p2d: "30", p2m: "3" },
  { t1d: "330", t1m: "2", t2d: "150", t2m: "2", p1d: "210", p1m: "1", p2d: "30", p2m: "1" },
  { t1d: "330", t1m: "0", t2d: "150", t2m: "0", p1d: "209", p1m: "59", p2d: "29", p2m: "59" },
  { t1d: "330", t1m: "3", t2d: "150", t2m: "2", p1d: "210", p1m: "0", p2d: "30", p2m: "0" },
  { t1d: "330", t1m: "2", t2d: "150", t2m: "3", p1d: "210", p1m: "3", p2d: "30", p2m: "3" }
];

function emptyLab7Row() {
  return { t1d: "", t1m: "", t2d: "", t2m: "", p1d: "", p1m: "", p2d: "", p2m: "" };
}

function parseIntInRange(value, lo, hi) {
  if (value === null || value === undefined) return NaN;
  const s = String(value).trim();
  if (s === "" || !/^-?\d+$/.test(s)) return NaN;
  const n = Number(s);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : NaN;
}

function parseNum(value) {
  if (value === null || value === undefined || String(value).trim() === "") return NaN;
  const n = Number(String(value).trim());
  return Number.isFinite(n) ? n : NaN;
}

// 将度、分严格换算为总角分（1° = 60'），0 <= deg <= 359, 0 <= min <= 59
function dmsToMin(degVal, minVal) {
  const d = parseIntInRange(degVal, 0, 359);
  const m = parseIntInRange(minVal, 0, 59);
  if (!Number.isInteger(d) || !Number.isInteger(m)) return NaN;
  return d * 60 + m;
}

// 将角分格式化为 D° M'（处理四舍五入进位，避免出现 59° 60'）
function formatDms(totalMin, decimals = 0) {
  if (!Number.isFinite(totalMin)) return "—";
  const sign = totalMin < 0 ? "−" : "";
  const abs = Math.abs(totalMin);
  const factor = Math.pow(10, decimals);
  const roundedTotal = Math.round(abs * factor) / factor;
  const deg = Math.floor(roundedTotal / 60);
  const min = roundedTotal - deg * 60;
  const minText = decimals > 0 ? min.toFixed(decimals) : String(Math.round(min));
  return `${sign}${deg}° ${minText}'`;
}

// 计算两角方位差并自动识别是否跨越 0°/360° 零点
function angularDiffMin(aMin, bMin) {
  if (!Number.isFinite(aMin) || !Number.isFinite(bMin)) return { diffMin: NaN, crossedZero: false };
  const full = 360 * 60;
  const raw = Math.abs(aMin - bMin) % full;
  if (raw > 180 * 60) {
    return { diffMin: full - raw, crossedZero: true };
  }
  return { diffMin: raw, crossedZero: false };
}

function spectrometerStats(record) {
  const rawRows = Array.isArray(record?.rows) ? record.rows : [];
  const rows = [];
  for (let i = 0; i < RUN_COUNT; i++) {
    const r = rawRows[i] || emptyLab7Row();
    const t1 = dmsToMin(r.t1d, r.t1m);
    const t2 = dmsToMin(r.t2d, r.t2m);
    const p1 = dmsToMin(r.p1d, r.p1m);
    const p2 = dmsToMin(r.p2d, r.p2m);
    const d1 = angularDiffMin(t1, p1);
    const d2 = angularDiffMin(t2, p2);
    const valid1 = Number.isFinite(d1.diffMin);
    const valid2 = Number.isFinite(d2.diffMin);
    const valid = valid1 && valid2;
    const phiMin = valid ? (d1.diffMin + d2.diffMin) / 2 : NaN;
    const apexMin = valid ? 180 * 60 - phiMin : NaN;
    const vernierDiffMin = valid ? Math.abs(d1.diffMin - d2.diffMin) : NaN;
    rows.push({
      index: i,
      t1, t2, p1, p2,
      phi1Min: d1.diffMin,
      phi2Min: d2.diffMin,
      crossed1: d1.crossedZero,
      crossed2: d2.crossedZero,
      phiMin,
      apexMin,
      vernierDiffMin,
      valid1, valid2, valid
    });
  }

  const validRows = rows.filter(r => r.valid);
  const count = validRows.length;
  const phiMeanMin = count ? validRows.reduce((s, r) => s + r.phiMin, 0) / count : NaN;
  const apexMeanMin = count ? 180 * 60 - phiMeanMin : NaN;
  const sPhiMin = count >= 2
    ? Math.sqrt(validRows.reduce((s, r) => s + Math.pow(r.phiMin - phiMeanMin, 2), 0) / (count - 1))
    : NaN;
  const deltaInstMin = DELTA_INST_MIN;
  const deltaPhiMin = count >= 2 ? Math.sqrt(sPhiMin * sPhiMin + deltaInstMin * deltaInstMin) : NaN;
  const deltaAMin = deltaPhiMin;
  const deltaARoundMin = Number.isFinite(deltaAMin) ? Math.ceil(deltaAMin) : NaN;
  const phiRoundText = formatDms(phiMeanMin, 0);
  const apexRoundText = formatDms(apexMeanMin, 0);
  const anyCrossed = rows.some(r => r.crossed1 || r.crossed2);
  const maxVernierDiff = validRows.length ? Math.max(...validRows.map(r => r.vernierDiffMin)) : NaN;

  return {
    rows,
    count,
    phiMeanMin,
    apexMeanMin,
    sPhiMin,
    deltaInstMin,
    deltaPhiMin,
    deltaAMin,
    deltaARoundMin,
    phiRoundText,
    apexRoundText,
    anyCrossed,
    maxVernierDiff
  };
}

function spectrometerSummary(record) {
  const st = spectrometerStats(record);
  const lines = [];
  if (st.count > 0) {
    lines.push(`有效测量次数：${st.count} / ${RUN_COUNT} 次`);
    lines.push(`补角平均值 φ̄ = ${st.phiRoundText}（精确值 ${formatDms(st.phiMeanMin, 2)}）`);
    lines.push(`顶角平均值 Ā = 180° − φ̄ = ${st.apexRoundText}（精确值 ${formatDms(st.apexMeanMin, 2)}）`);
  }
  if (st.count >= 2) {
    lines.push(`贝塞尔标准偏差 S_φ = ${st.sPhiMin.toFixed(2)}'（约 ${Math.round(st.sPhiMin)}'），仪器不确定度 (Δ_φ)_B = Δ_仪 = ${st.deltaInstMin}'`);
    lines.push(`合成不确定度 Δ_A = Δ_φ = √(S_φ² + Δ_仪²) = ${st.deltaAMin.toFixed(2)}'（进位取 ${st.deltaARoundMin}'）`);
    lines.push(`最终结果表示：A = Ā ± Δ_A = ${st.apexRoundText} ± ${st.deltaARoundMin}'`);
  }
  return { st, lines };
}

function drawSpectrometerPlot(container, record) {
  const st = spectrometerStats(record);
  const validRows = st.rows.filter(r => r.valid);
  if (!validRows.length) {
    container.textContent = "填写至少 1 组完整双游标读数后，显示 φᵢ 与三棱镜顶角 Aᵢ 对照图。";
    return;
  }

  const W = 700, H = 310;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "表 7-1 双游标补角 φ 对照图与三棱镜顶角 A 及不确定度带图");

  const mk = (tag, attrs, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  svg.append(mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#fbfcf8", stroke: "#cdd7cc" }));

  // Left chart: φ_I, φ_II, φ_i vs run index
  const lX = 68, lY = 44, lW = 258, lH = 212;
  svg.append(mk("rect", { x: lX, y: lY, width: lW, height: lH, fill: "#f4f7f1", stroke: "#8aa095" }));
  svg.append(mk("text", { x: lX + lW / 2, y: 24, "text-anchor": "middle", fill: "#173c31", "font-size": 13.5, "font-weight": 700 }, "双游标补角 φᵢ（含 φⅠ / φⅡ）"));

  const phiVals = validRows.flatMap(r => [r.phi1Min, r.phi2Min, r.phiMin]);
  const sBand = Number.isFinite(st.sPhiMin) ? st.sPhiMin : 1;
  const pMinRaw = Math.min(...phiVals, st.phiMeanMin - sBand);
  const pMaxRaw = Math.max(...phiVals, st.phiMeanMin + sBand);
  const pPad = Math.max(1.2, (pMaxRaw - pMinRaw) * 0.25);
  const pLo = pMinRaw - pPad;
  const pHi = pMaxRaw + pPad;
  const lx = i => lX + ((i + 0.5) / RUN_COUNT) * lW;
  const ly = v => lY + lH - ((v - pLo) / (pHi - pLo)) * lH;

  // ±S_φ band
  if (st.count >= 2) {
    const yTop = ly(st.phiMeanMin + st.sPhiMin);
    const yBot = ly(st.phiMeanMin - st.sPhiMin);
    svg.append(mk("rect", { x: lX, y: yTop, width: lW, height: Math.max(1, yBot - yTop), fill: "rgba(59,130,182,0.12)" }));
  }
  for (let k = 0; k <= 4; k++) {
    const val = pLo + ((pHi - pLo) * k) / 4;
    const y = ly(val);
    svg.append(mk("line", { x1: lX, y1: y, x2: lX + lW, y2: y, stroke: "#d5dfd6", "stroke-dasharray": "3,3" }));
    svg.append(mk("text", { x: lX - 6, y: y + 4, "text-anchor": "end", fill: "#385249", "font-size": 10 }, formatDms(val, 1)));
  }
  // Mean dashed line
  const phiMeanY = ly(st.phiMeanMin);
  svg.append(mk("line", { x1: lX, y1: phiMeanY, x2: lX + lW, y2: phiMeanY, stroke: "#c83e37", "stroke-width": 1.8, "stroke-dasharray": "5,3" }));

  st.rows.forEach((r, i) => {
    const cx = lx(i);
    svg.append(mk("text", { x: cx, y: lY + lH + 16, "text-anchor": "middle", fill: "#385249", "font-size": 11 }, String(i + 1)));
    if (!r.valid) return;
    svg.append(mk("line", { x1: cx, y1: ly(r.phi1Min), x2: cx, y2: ly(r.phi2Min), stroke: "#7b938a", "stroke-width": 1.3 }));
    svg.append(mk("circle", { cx: cx - 3, cy: ly(r.phi1Min), r: 3.5, fill: "#2e7ab8" }));
    svg.append(mk("circle", { cx: cx + 3, cy: ly(r.phi2Min), r: 3.5, fill: "#d88a2e" }));
    svg.append(mk("circle", { cx, cy: ly(r.phiMin), r: 4.8, fill: "#195c48", stroke: "#ffffff", "stroke-width": 1.2 }));
  });
  // Legend
  svg.append(mk("circle", { cx: lX + 12, cy: lY + 12, r: 3.2, fill: "#2e7ab8" }));
  svg.append(mk("text", { x: lX + 18, y: lY + 15.5, fill: "#28463c", "font-size": 10 }, "φⅠ"));
  svg.append(mk("circle", { cx: lX + 44, cy: lY + 12, r: 3.2, fill: "#d88a2e" }));
  svg.append(mk("text", { x: lX + 50, y: lY + 15.5, fill: "#28463c", "font-size": 10 }, "φⅡ"));
  svg.append(mk("circle", { cx: lX + 78, cy: lY + 12, r: 4, fill: "#195c48" }));
  svg.append(mk("text", { x: lX + 85, y: lY + 15.5, fill: "#28463c", "font-size": 10 }, "φᵢ 均值"));
  svg.append(mk("text", { x: lX + lW / 2, y: H - 14, "text-anchor": "middle", fill: "#1e3d33", "font-size": 12, "font-weight": 600 }, "测量次数"));
  svg.append(mk("text", { x: 14, y: lY + lH / 2, "text-anchor": "middle", fill: "#1e3d33", "font-size": 11.5, "font-weight": 600, transform: `rotate(-90 14 ${lY + lH / 2})` }, "补角 φ"));

  // Right chart: A_i = 180° - φ_i with Ā ± Δ_A band
  const rX = 414, rY = 44, rW = 264, rH = 212;
  svg.append(mk("rect", { x: rX, y: rY, width: rW, height: rH, fill: "#f4f7f1", stroke: "#8aa095" }));
  svg.append(mk("text", { x: rX + rW / 2, y: 24, "text-anchor": "middle", fill: "#173c31", "font-size": 13.5, "font-weight": 700 }, "三棱镜顶角 Aᵢ 与合成不确定度带"));

  const aVals = validRows.map(r => r.apexMin);
  const dBand = Number.isFinite(st.deltaAMin) ? st.deltaAMin : 1;
  const aLoRaw = Math.min(...aVals, st.apexMeanMin - dBand);
  const aHiRaw = Math.max(...aVals, st.apexMeanMin + dBand);
  const aPad = Math.max(1.2, (aHiRaw - aLoRaw) * 0.25);
  const aLo = aLoRaw - aPad;
  const aHi = aHiRaw + aPad;
  const rx = i => rX + ((i + 0.5) / RUN_COUNT) * rW;
  const ry = v => rY + rH - ((v - aLo) / (aHi - aLo)) * rH;

  if (st.count >= 2) {
    const yTop = ry(st.apexMeanMin + st.deltaAMin);
    const yBot = ry(st.apexMeanMin - st.deltaAMin);
    svg.append(mk("rect", { x: rX, y: yTop, width: rW, height: Math.max(1, yBot - yTop), fill: "rgba(25,92,72,0.12)" }));
  }
  for (let k = 0; k <= 4; k++) {
    const val = aLo + ((aHi - aLo) * k) / 4;
    const y = ry(val);
    svg.append(mk("line", { x1: rX, y1: y, x2: rX + rW, y2: y, stroke: "#d5dfd6", "stroke-dasharray": "3,3" }));
    svg.append(mk("text", { x: rX - 6, y: y + 4, "text-anchor": "end", fill: "#385249", "font-size": 10 }, formatDms(val, 1)));
  }

  const aMeanY = ry(st.apexMeanMin);
  svg.append(mk("line", { x1: rX, y1: aMeanY, x2: rX + rW, y2: aMeanY, stroke: "#c83e37", "stroke-width": 2, "stroke-dasharray": "5,3" }));
  svg.append(mk("text", { x: rX + rW - 6, y: aMeanY - 6, "text-anchor": "end", fill: "#a32e28", "font-size": 10.4, "font-weight": 700 },
    st.count >= 2 ? `Ā = ${st.apexRoundText} ± ${st.deltaARoundMin}'` : `Ā = ${st.apexRoundText}`));

  st.rows.forEach((r, i) => {
    const cx = rx(i);
    svg.append(mk("text", { x: cx, y: rY + rH + 16, "text-anchor": "middle", fill: "#385249", "font-size": 11 }, String(i + 1)));
    if (!r.valid) return;
    const py = ry(r.apexMin);
    svg.append(mk("rect", { x: cx - 10, y: py - 5, width: 20, height: 10, rx: 3, fill: "#2b7b63", opacity: 0.85 }));
    svg.append(mk("text", { x: cx, y: py - 9, "text-anchor": "middle", fill: "#1d483a", "font-size": 9.3 }, formatDms(r.apexMin, 1)));
  });

  svg.append(mk("text", { x: rX + rW / 2, y: H - 14, "text-anchor": "middle", fill: "#1e3d33", "font-size": 12, "font-weight": 600 }, "测量次数"));
  svg.append(mk("text", { x: 350, y: rY + rH / 2, "text-anchor": "middle", fill: "#1e3d33", "font-size": 11.5, "font-weight": 600, transform: `rotate(-90 350 ${rY + rH / 2})` }, "顶角 A"));

  container.replaceChildren(svg);
}
