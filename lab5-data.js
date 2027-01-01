"use strict";

const FREQ_LIST = [100, 1000, 10000, 100000];
const LISSAJOUS_COUNT = 5;
const UNIT_SCALE = { s: 1, ms: 1e-3, us: 1e-6 };
const UNIT_LABEL = { s: "s", ms: "ms", us: "μs" };

const VOLTS_DIV_STEPS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
const TIME_DIV_PRESETS_MS = [0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];

// 标准模拟算例（贴合北京工业大学 CS-4125 / AFG-2225 课件第 4、18–20 页）：
// 表 5-1：VOLTS/DIV = 1 V/格，探头 ×1，Y_P-P = 5.0 格 ⇒ U_P-P = 5.00 V，U_测 ≈ 1.768 V
// 表 5-2：100 / 1000 / 10000 / 100000 Hz 分别在 2 ms/格、0.2 ms/格、20 μs/格、2 μs/格 测约 5 格
// 表 5-3：固定 fx = 200 Hz，第 1 列直接使用 PPT 第 20 页示范值 (fy=100, Nx=2, Ny=4, 1:2, fx=200)
const lab5Demo = {
  voltsDiv: "1",
  probeFactor: "1",
  yppDiv: "5.00",
  timeDivVal: ["2", "0.2", "20", "2"],
  timeDivUnit: ["ms", "ms", "us", "us"],
  xDiv: ["5.00", "5.02", "4.98", "5.04"],
  fy: ["100.0", "200.2", "300.0", "399.6", "600.6"],
  nx: ["2", "2", "6", "4", "6"],
  ny: ["4", "2", "4", "2", "2"]
};

function parseNum(value) {
  if (value === null || value === undefined || String(value).trim() === "") return NaN;
  const n = Number(String(value).trim());
  return Number.isFinite(n) ? n : NaN;
}

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) { const t = x % y; x = y; y = t; }
  return x || 1;
}

function formatSci(val, sig = 3) {
  if (!Number.isFinite(val)) return "—";
  if (val === 0) return "0";
  const abs = Math.abs(val);
  if (abs >= 0.001 && abs < 10000) return val.toPrecision(sig).replace(/\.?0+$/, "");
  const exp = Math.floor(Math.log10(abs));
  const mant = val / Math.pow(10, exp);
  return `${mant.toFixed(Math.max(0, sig - 1))}×10^${exp}`;
}

function formatPeriodSec(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return "—";
  if (sec >= 0.01) return `${sec.toFixed(5)} s`;
  if (sec >= 1e-4) return `${(sec * 1e3).toFixed(4)} ms`;
  return `${(sec * 1e6).toFixed(2)} μs`;
}

function formatPeriodShort(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return "—";
  if (sec >= 1e-2) return `${Number(sec.toPrecision(4))} s`;
  if (sec >= 1e-5) return `${Number((sec * 1e3).toPrecision(4))} ms`;
  return `${Number((sec * 1e6).toPrecision(4))} μs`;
}

function oscilloscopeStats(record) {
  // 表 5-1：电压测量
  const voltsDiv = parseNum(record?.voltsDiv);
  const probeFactor = parseNum(record?.probeFactor) === 10 ? 10 : 1;
  const yppDiv = parseNum(record?.yppDiv);
  const hasVolt = Number.isFinite(voltsDiv) && voltsDiv > 0 && Number.isFinite(yppDiv) && yppDiv > 0;
  const uppV = hasVolt ? voltsDiv * yppDiv * probeFactor : NaN;
  const urmsV = hasVolt ? uppV / (2 * Math.SQRT2) : NaN;
  const voltage = { voltsDiv, probeFactor, yppDiv, uppV, urmsV, valid: hasVolt };

  // 表 5-2：交流信号周期测量
  const periods = FREQ_LIST.map((freq, i) => {
    const val = parseNum(record?.timeDivVal?.[i]);
    const unit = UNIT_SCALE[record?.timeDivUnit?.[i]] ? record.timeDivUnit[i] : "ms";
    const scale = UNIT_SCALE[unit];
    const xDiv = parseNum(record?.xDiv?.[i]);
    const timeDivSec = (Number.isFinite(val) && val > 0) ? val * scale : NaN;
    const tTheoSec = 1 / freq;
    const tMeasSec = (Number.isFinite(timeDivSec) && Number.isFinite(xDiv) && xDiv > 0) ? timeDivSec * xDiv : NaN;
    const relErrPct = Number.isFinite(tMeasSec) ? ((tMeasSec - tTheoSec) / tTheoSec) * 100 : NaN;
    return { index: i, freq, val, unit, timeDivSec, xDiv, tMeasSec, tTheoSec, relErrPct, valid: Number.isFinite(tMeasSec) };
  });
  const validPeriods = periods.filter(p => p.valid);
  const meanAbsRelErr = validPeriods.length
    ? validPeriods.reduce((s, p) => s + Math.abs(p.relErrPct), 0) / validPeriods.length
    : NaN;

  // 表 5-3：李萨如图形测频率
  const lissajous = [];
  for (let i = 0; i < LISSAJOUS_COUNT; i++) {
    const fy = parseNum(record?.fy?.[i]);
    const nx = parseNum(record?.nx?.[i]);
    const ny = parseNum(record?.ny?.[i]);
    const hasRatio = Number.isInteger(nx) && nx > 0 && Number.isInteger(ny) && ny > 0;
    const g = hasRatio ? gcd(nx, ny) : 1;
    const p = hasRatio ? nx / g : NaN;
    const q = hasRatio ? ny / g : NaN;
    const ratioText = hasRatio ? `${p}:${q}` : "";
    const ratioVal = hasRatio ? nx / ny : NaN;
    const fxi = (hasRatio && Number.isFinite(fy) && fy > 0) ? fy * (ny / nx) : NaN;
    lissajous.push({ index: i, fy, nx, ny, p, q, ratioText, ratioVal, fxi, valid: Number.isFinite(fxi) });
  }
  const validLis = lissajous.filter(r => r.valid);
  const fxMean = validLis.length ? validLis.reduce((s, r) => s + r.fxi, 0) / validLis.length : NaN;
  const fxSd = validLis.length >= 2
    ? Math.sqrt(validLis.reduce((s, r) => s + Math.pow(r.fxi - fxMean, 2), 0) / (validLis.length - 1))
    : NaN;
  const fxRelSdPct = (Number.isFinite(fxSd) && fxMean > 0) ? (fxSd / fxMean) * 100 : NaN;

  return {
    voltage,
    periods,
    periodCount: validPeriods.length,
    meanAbsRelErr,
    lissajous,
    lisCount: validLis.length,
    fxMean,
    fxSd,
    fxRelSdPct
  };
}

// 生成非退化的李萨如矢量 SVG（p/q = Nx/Ny 约分后最简整数比）
// 当未显式传入 phaseDeg 时采用 φ_open = ((p+q)%2===0) ? π/(2q) : 0，确保 1:1 为圆、1:2 为 8 字、3:2 为标准三叶结
function createLissajousSvg(nx, ny, phaseDeg = null, size = 82, dark = false) {
  const nX = Number(nx), nY = Number(ny);
  if (!Number.isInteger(nX) || nX <= 0 || !Number.isInteger(nY) || nY <= 0 || nX > 20 || nY > 20) {
    const empty = document.createElement("div");
    empty.className = "lissajous-empty";
    empty.textContent = "填 Nx / Ny\n自动绘形";
    return empty;
  }
  const g = gcd(nX, nY);
  const p = nX / g;
  const q = nY / g;
  const phi = (phaseDeg === null || phaseDeg === undefined || Number.isNaN(Number(phaseDeg)))
    ? (((p + q) % 2 === 0) ? Math.PI / (2 * q) : 0)
    : (Number(phaseDeg) * Math.PI) / 180;

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `李萨如图形 fy:fx = ${p}:${q}`);

  const bg = document.createElementNS(NS, "rect");
  bg.setAttribute("x", "1"); bg.setAttribute("y", "1");
  bg.setAttribute("width", "98"); bg.setAttribute("height", "98");
  bg.setAttribute("rx", "7");
  bg.setAttribute("fill", dark ? "#0c2426" : "#112b2a");
  bg.setAttribute("stroke", dark ? "#38605b" : "#517a70");
  svg.append(bg);

  // Subtle CRT cross grid
  for (const pos of [25, 50, 75]) {
    const lv = document.createElementNS(NS, "line");
    lv.setAttribute("x1", String(pos)); lv.setAttribute("y1", "4");
    lv.setAttribute("x2", String(pos)); lv.setAttribute("y2", "96");
    lv.setAttribute("stroke", pos === 50 ? "rgba(180,245,205,0.28)" : "rgba(180,245,205,0.12)");
    lv.setAttribute("stroke-width", pos === 50 ? "0.9" : "0.6");
    const lh = document.createElementNS(NS, "line");
    lh.setAttribute("x1", "4"); lh.setAttribute("y1", String(pos));
    lh.setAttribute("x2", "96"); lh.setAttribute("y2", String(pos));
    lh.setAttribute("stroke", pos === 50 ? "rgba(180,245,205,0.28)" : "rgba(180,245,205,0.12)");
    lh.setAttribute("stroke-width", pos === 50 ? "0.9" : "0.6");
    svg.append(lv, lh);
  }

  const samples = Math.max(240, 80 * Math.max(p, q));
  const pts = [];
  for (let k = 0; k <= samples; k++) {
    const theta = (k / samples) * Math.PI * 2;
    const x = 50 + 38 * Math.sin(q * theta);
    const y = 50 - 38 * Math.sin(p * theta + phi);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const poly = document.createElementNS(NS, "polyline");
  poly.setAttribute("points", pts.join(" "));
  poly.setAttribute("fill", "none");
  poly.setAttribute("stroke", "#6cffad");
  poly.setAttribute("stroke-width", "2.1");
  poly.setAttribute("stroke-linejoin", "round");
  svg.append(poly);
  return svg;
}

function oscilloscopeSummary(record) {
  const st = oscilloscopeStats(record);
  const lines = [];
  if (st.voltage.valid) {
    lines.push(
      `表 5-1 交流电压测量：VOLTS/DIV = ${st.voltage.voltsDiv} V/格，探头 ×${st.voltage.probeFactor}，` +
      `Y_P-P = ${st.voltage.yppDiv} 格 ⇒ 峰–峰值电压 U_P-P = ${st.voltage.uppV.toFixed(3)} V，` +
      `有效值 U_测 = ${st.voltage.urmsV.toFixed(3)} V`
    );
  }
  if (st.periodCount > 0) {
    const detail = st.periods.filter(p => p.valid)
      .map(p => `${p.freq}Hz: T_测=${formatPeriodShort(p.tMeasSec)}, T_理=${formatPeriodShort(p.tTheoSec)} (误差 ${p.relErrPct >= 0 ? "+" : ""}${p.relErrPct.toFixed(2)}%)`)
      .join("；");
    lines.push(`表 5-2 周期测量（${st.periodCount}/4 档，平均绝对相对误差 ${st.meanAbsRelErr.toFixed(2)}%）：${detail}`);
  }
  if (st.lisCount > 0) {
    lines.push(
      `表 5-3 李萨如图形测频（${st.lisCount}/5 组）：f̄_x = ${st.fxMean.toFixed(2)} Hz` +
      (Number.isFinite(st.fxSd) ? `（样本标准差 S = ${st.fxSd.toFixed(2)} Hz，相对离散度 ${st.fxRelSdPct.toFixed(2)}%）` : "")
    );
  }
  return { st, lines };
}

function drawOscilloscopePlot(container, record) {
  const st = oscilloscopeStats(record);
  const validP = st.periods.filter(p => p.valid);
  const validL = st.lissajous.filter(r => r.valid);
  if (!validP.length && !validL.length) {
    container.textContent = "填写表 5-2 的周期数据或表 5-3 的李萨如频率数据后显示验证图。";
    return;
  }

  const W = 700, H = 310;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "表 5-2 周期对数线性验证图与表 5-3 李萨如未知频率测量值对比图");

  const mk = (tag, attrs, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  svg.append(mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#fbfcf8", stroke: "#cdd7cc" }));

  // Left chart: log10(T) vs log10(f)
  const lX = 56, lY = 44, lW = 266, lH = 212;
  svg.append(mk("rect", { x: lX, y: lY, width: lW, height: lH, fill: "#f4f7f1", stroke: "#8aa095" }));
  svg.append(mk("text", { x: lX + lW / 2, y: 24, "text-anchor": "middle", fill: "#173c31", "font-size": 13.5, "font-weight": 700 }, "表 5-2 · lg T – lg f 理论直线对照"));

  const xMin = 1.8, xMax = 5.2, yMin = -5.3, yMax = -1.7;
  const lx = v => lX + ((v - xMin) / (xMax - xMin)) * lW;
  const ly = v => lY + lH - ((v - yMin) / (yMax - yMin)) * lH;

  for (const fxTick of [2, 3, 4, 5]) {
    const x = lx(fxTick);
    svg.append(mk("line", { x1: x, y1: lY, x2: x, y2: lY + lH, stroke: "#d5dfd6", "stroke-dasharray": "3,3" }));
    svg.append(mk("text", { x, y: lY + lH + 17, "text-anchor": "middle", fill: "#385249", "font-size": 11 }, `10^${fxTick}`));
  }
  for (const tyTick of [-2, -3, -4, -5]) {
    const y = ly(tyTick);
    svg.append(mk("line", { x1: lX, y1: y, x2: lX + lW, y2: y, stroke: "#d5dfd6", "stroke-dasharray": "3,3" }));
    svg.append(mk("text", { x: lX - 7, y: y + 4, "text-anchor": "end", fill: "#385249", "font-size": 11 }, `10^${tyTick}`));
  }
  svg.append(mk("text", { x: lX + lW / 2, y: H - 14, "text-anchor": "middle", fill: "#1e3d33", "font-size": 12, "font-weight": 600 }, "信号频率 f / Hz（对数）"));
  svg.append(mk("text", { x: 16, y: lY + lH / 2, "text-anchor": "middle", fill: "#1e3d33", "font-size": 12, "font-weight": 600, transform: `rotate(-90 16 ${lY + lH / 2})` }, "周期 T / s（对数）"));

  // Theoretical line lg T = -lg f
  svg.append(mk("line", { x1: lx(2), y1: ly(-2), x2: lx(5), y2: ly(-5), stroke: "#2b7b63", "stroke-width": 2, "stroke-dasharray": "6,4" }));
  validP.forEach(p => {
    const px = lx(Math.log10(p.freq));
    const py = ly(Math.log10(p.tMeasSec));
    svg.append(mk("circle", { cx: px, cy: py, r: 5, fill: "#d86a3a", stroke: "#ffffff", "stroke-width": 1.4 }));
    svg.append(mk("text", { x: px + 7, y: py - 7, fill: "#8c4223", "font-size": 10 }, `${p.relErrPct >= 0 ? "+" : ""}${p.relErrPct.toFixed(1)}%`));
  });
  if (!validP.length) {
    svg.append(mk("text", { x: lX + lW / 2, y: lY + lH / 2, "text-anchor": "middle", fill: "#697e74", "font-size": 12 }, "暂无表 5-2 数据"));
  }

  // Right chart: Lissajous fx_i bar chart vs mean fx
  const rX = 396, rY = 44, rW = 280, rH = 212;
  svg.append(mk("rect", { x: rX, y: rY, width: rW, height: rH, fill: "#f4f7f1", stroke: "#8aa095" }));
  svg.append(mk("text", { x: rX + rW / 2, y: 24, "text-anchor": "middle", fill: "#173c31", "font-size": 13.5, "font-weight": 700 }, "表 5-3 · 五组测得 fₓᵢ 与均值对照"));

  if (validL.length) {
    const vals = validL.map(r => r.fxi);
    const minV = Math.min(...vals, st.fxMean);
    const maxV = Math.max(...vals, st.fxMean);
    const pad = Math.max(2, (maxV - minV) * 0.45, st.fxMean * 0.02);
    const lo = Math.max(0, minV - pad);
    const hi = maxV + pad;
    const ry = v => rY + rH - ((v - lo) / (hi - lo)) * rH;

    for (let k = 0; k <= 4; k++) {
      const val = lo + ((hi - lo) * k) / 4;
      const y = ry(val);
      svg.append(mk("line", { x1: rX, y1: y, x2: rX + rW, y2: y, stroke: "#d5dfd6", "stroke-dasharray": "3,3" }));
      svg.append(mk("text", { x: rX - 7, y: y + 4, "text-anchor": "end", fill: "#385249", "font-size": 10.5 }, val.toFixed(1)));
    }

    const slot = rW / LISSAJOUS_COUNT;
    st.lissajous.forEach((row, idx) => {
      const cx = rX + slot * idx + slot / 2;
      svg.append(mk("text", { x: cx, y: rY + rH + 17, "text-anchor": "middle", fill: "#385249", "font-size": 11 }, row.ratioText || `#${idx + 1}`));
      if (!row.valid) return;
      const top = ry(row.fxi);
      svg.append(mk("rect", { x: cx - 16, y: top, width: 32, height: Math.max(2, rY + rH - top), rx: 3, fill: "#3b82b6", opacity: 0.85 }));
      svg.append(mk("text", { x: cx, y: top - 5, "text-anchor": "middle", fill: "#1d4563", "font-size": 10.2, "font-weight": 600 }, row.fxi.toFixed(1)));
    });

    const meanY = ry(st.fxMean);
    svg.append(mk("line", { x1: rX, y1: meanY, x2: rX + rW, y2: meanY, stroke: "#c83e37", "stroke-width": 2, "stroke-dasharray": "5,3" }));
    svg.append(mk("text", { x: rX + rW - 6, y: meanY - 6, "text-anchor": "end", fill: "#a32e28", "font-size": 10.8, "font-weight": 700 }, `均值 ${st.fxMean.toFixed(2)} Hz`));
  } else {
    svg.append(mk("text", { x: rX + rW / 2, y: rY + rH / 2, "text-anchor": "middle", fill: "#697e74", "font-size": 12 }, "暂无表 5-3 数据"));
  }
  svg.append(mk("text", { x: rX + rW / 2, y: H - 14, "text-anchor": "middle", fill: "#1e3d33", "font-size": 12, "font-weight": 600 }, "李萨如频率比 fᵧ : fₓ"));
  svg.append(mk("text", { x: 348, y: rY + rH / 2, "text-anchor": "middle", fill: "#1e3d33", "font-size": 12, "font-weight": 600, transform: `rotate(-90 348 ${rY + rH / 2})` }, "测得 fₓᵢ / Hz"));

  container.replaceChildren(svg);
}
