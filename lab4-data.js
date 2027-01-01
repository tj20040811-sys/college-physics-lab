"use strict";

const WHEATSTONE_ROWS = [
  { id: "r1", label: "电阻 1（几百欧）", nominal: "≈ 240 Ω" },
  { id: "r2", label: "电阻 2（几千欧）", nominal: "≈ 2.40 kΩ" },
  { id: "r3", label: "电阻 3（几万欧）", nominal: "≈ 24.0 kΩ" }
];

const QJ23_MULTIPLIERS = ["0.001", "0.01", "0.1", "1", "10", "100", "1000"];

function qj23DefaultClass(mult) {
  const c = Number(mult);
  if (c === 0.001 || c === 1000) return 0.5;
  return 0.2;
}

// QJ44 型直流双臂电桥有效量程与准确度等级指数表（PPT 第 22 页）
const QJ44_SPECS = {
  "100": { mult: 100, range: "1 – 11", rMax: 11, a: 0.2 },
  "10": { mult: 10, range: "0.1 – 1.1", rMax: 1.1, a: 0.2 },
  "1": { mult: 1, range: "0.01 – 0.11", rMax: 0.11, a: 0.2 },
  "0.1": { mult: 0.1, range: "0.001 – 0.011", rMax: 0.011, a: 0.5 },
  "0.01": { mult: 0.01, range: "0.0001 – 0.0011", rMax: 0.0011, a: 1 }
};

const QJ44_MULTIPLIERS = ["100", "10", "1", "0.1", "0.01"];
const D_SAMPLE_COUNT = 6;

// 标准模拟算例（严格依据 PPT 第 6、20、22 页数据）：
// 单臂：240 Ω / 2.40 kΩ / 24.0 kΩ 三个中值电阻，Δn = 5.0 格
// 双臂：倍率 0.1，粗调 0.02 Ω，细调 0.00292 Ω ⇒ R̄x = 0.002292 Ω，a = 0.5，Rmax = 0.011 Ω ⇒ ΔRx = 0.000055 → 0.00006 Ω
// 金属棒：l = 400 mm，d_原均值 = 3.942 mm，d0 = -0.025 mm ⇒ d̄ = 3.967 mm，ρ = 7.08 × 10⁻⁸ Ω·m
const lab4Demo = {
  wheatstone: [
    { rough: "240", C: "0.1", a: "0.2", R0: "2402", dR0: "12", dn: "5.0" },
    { rough: "2400", C: "1", a: "0.2", R0: "2405", dR0: "10", dn: "5.0" },
    { rough: "24000", C: "10", a: "0.2", R0: "2403", dR0: "15", dn: "5.0" }
  ],
  kelvin: {
    C: "0.1",
    coarse: "0.02",
    fine: "0.00292"
  },
  rod: {
    dZeroMm: "-0.025",
    lMm: "400",
    dRaw: ["3.940", "3.944", "3.941", "3.943", "3.942", "3.942"]
  }
};

function parseNum(value) {
  if (value === null || value === undefined || String(value).trim() === "") return NaN;
  const n = Number(String(value).trim());
  return Number.isFinite(n) ? n : NaN;
}

// 测量值修约：四舍六入五凑偶
function roundHalfToEven(val, decimals) {
  if (!Number.isFinite(val)) return "";
  const d = Math.max(0, decimals);
  const factor = Math.pow(10, d);
  const scaled = val * factor;
  const floor = Math.floor(scaled);
  const diff = scaled - floor;
  let rounded;
  if (Math.abs(diff - 0.5) < 1e-10) {
    rounded = floor % 2 === 0 ? floor : floor + 1;
  } else {
    rounded = Math.round(scaled);
  }
  return (rounded / factor).toFixed(d);
}

// 不确定度修约（首位 1、2、3 取 2 位有效数字，4~9 取 1 位有效数字；只进不舍，隔零不进）
function roundUncertainty(val) {
  if (!Number.isFinite(val) || val <= 0) {
    return { text: "0", decimals: 0, placeExp: 0, value: 0 };
  }
  const exp = Math.floor(Math.log10(val));
  const lead = Math.floor(val / Math.pow(10, exp) + 1e-12);
  const sigFigs = lead <= 3 ? 2 : 1;
  const placeExp = exp - (sigFigs - 1);
  const decimals = Math.max(0, -placeExp);
  const scale = Math.pow(10, -placeExp);
  const scaled = val * scale;
  const trunc = Math.floor(scaled + 1e-12);
  const rem = scaled - trunc;
  const roundedInt = rem >= 0.1 - 1e-12 ? trunc + 1 : trunc;
  const finalVal = roundedInt / scale;
  const text = placeExp <= 0 ? finalVal.toFixed(decimals) : String(Math.round(finalVal));
  return { text, decimals, placeExp, value: finalVal };
}

function roundToPlace(val, placeExp) {
  if (!Number.isFinite(val)) return "—";
  if (placeExp <= 0) return roundHalfToEven(val, -placeExp);
  const step = Math.pow(10, placeExp);
  const units = Number(roundHalfToEven(val / step, 0));
  return String(Math.round(units * step));
}

function formatResistanceResult(rx, unc) {
  if (!Number.isFinite(rx) || !Number.isFinite(unc) || unc <= 0) return "—";
  const u = roundUncertainty(unc);
  const mText = roundToPlace(rx, u.placeExp);
  return `${mText} ± ${u.text}`;
}

function formatResistanceValue(val) {
  if (!Number.isFinite(val)) return "—";
  if (Math.abs(val) >= 1000) return val.toFixed(1).replace(/\.0$/, "");
  if (Math.abs(val) >= 10) return val.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  if (Math.abs(val) >= 0.1) return val.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  return val.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
}

function bridgeStats(record) {
  // 表 4-1：惠斯通单臂电桥测 3 个中值电阻
  const wheatstone = WHEATSTONE_ROWS.map((meta, i) => {
    const row = record?.wheatstone?.[i] || {};
    const rough = parseNum(row.rough);
    const C = parseNum(row.C);
    const aRaw = parseNum(row.a);
    const a = Number.isFinite(aRaw) && aRaw >= 0 ? aRaw : (Number.isFinite(C) ? qj23DefaultClass(C) : 0.2);
    const R0 = parseNum(row.R0);
    const dR0 = parseNum(row.dR0);
    const dn = parseNum(row.dn);

    const rx = (Number.isFinite(C) && C > 0 && Number.isFinite(R0) && R0 > 0) ? C * R0 : NaN;
    const s = (Number.isFinite(R0) && R0 > 0 && Number.isFinite(dR0) && dR0 > 0 && Number.isFinite(dn) && dn > 0)
      ? dn / (dR0 / R0)
      : NaN;

    const uncInst = Number.isFinite(rx) ? rx * (a / 100) : NaN;
    const uncSens = (Number.isFinite(rx) && Number.isFinite(s) && s > 0) ? rx * (0.2 / s) : NaN;
    const uncTotal = (Number.isFinite(uncInst) && Number.isFinite(uncSens)) ? uncInst + uncSens : NaN;
    const uncRounded = Number.isFinite(uncTotal) && uncTotal > 0 ? roundUncertainty(uncTotal) : null;
    const relInstPct = Number.isFinite(a) ? a : NaN;
    const relSensPct = (Number.isFinite(s) && s > 0) ? (0.2 / s) * 100 : NaN;
    const relTotalPct = (Number.isFinite(relInstPct) && Number.isFinite(relSensPct)) ? relInstPct + relSensPct : NaN;

    return {
      ...meta,
      rough,
      C,
      a,
      R0,
      dR0,
      dn,
      s,
      rx,
      uncInst,
      uncSens,
      uncTotal,
      uncRounded,
      relInstPct,
      relSensPct,
      relTotalPct,
      fourDigitWarn: Number.isFinite(R0) && R0 > 0 && R0 < 1000,
      resultText: Number.isFinite(rx) && Number.isFinite(uncTotal) ? formatResistanceResult(rx, uncTotal) : "—"
    };
  });

  // 表 4-2：开尔文双臂电桥测低值电阻
  const kRow = record?.kelvin || {};
  const kKey = String(kRow.C ?? "0.1");
  const spec = QJ44_SPECS[kKey] || QJ44_SPECS["0.1"];
  const kC = spec.mult;
  const coarse = parseNum(kRow.coarse);
  const fine = parseNum(kRow.fine);
  const hasCoarse = Number.isFinite(coarse) && coarse >= 0;
  const hasFine = Number.isFinite(fine) && fine >= 0;
  const dialSum = (hasCoarse && hasFine) ? coarse + fine : NaN;
  const kRx = Number.isFinite(dialSum) && dialSum > 0 ? kC * dialSum : NaN;
  const kUnc = (spec.a / 100) * spec.rMax;
  const kUncRounded = roundUncertainty(kUnc);
  const kelvin = {
    C: kC,
    spec,
    coarse,
    fine,
    dialSum,
    rx: kRx,
    rMax: spec.rMax,
    a: spec.a,
    unc: kUnc,
    uncRounded: kUncRounded,
    resultText: Number.isFinite(kRx) ? formatResistanceResult(kRx, kUnc) : "—"
  };

  // 表 4-3：金属棒直径与长度 → 电阻率 ρ = R̄x · π d² / (4 l)
  const rodRow = record?.rod || {};
  const dZeroRaw = parseNum(rodRow.dZeroMm);
  const dZeroMm = Number.isNaN(dZeroRaw) ? 0 : dZeroRaw;
  const lMm = parseNum(rodRow.lMm);
  const dCorrected = [];
  for (let i = 0; i < D_SAMPLE_COUNT; i++) {
    const raw = parseNum(rodRow.dRaw?.[i]);
    if (Number.isFinite(raw)) {
      dCorrected.push({ index: i, raw, value: raw - dZeroMm });
    }
  }
  const dN = dCorrected.length;
  const dRawMean = dN ? dCorrected.reduce((acc, it) => acc + it.raw, 0) / dN : NaN;
  const dMean = dN ? dCorrected.reduce((acc, it) => acc + it.value, 0) / dN : NaN;
  let dSd = NaN;
  if (dN >= 2) {
    const sumSq = dCorrected.reduce((acc, it) => acc + Math.pow(it.value - dMean, 2), 0);
    dSd = Math.sqrt(sumSq / (dN - 1));
  }

  let rho = NaN;
  let rho1e8 = NaN;
  if (Number.isFinite(kRx) && kRx > 0 && Number.isFinite(dMean) && dMean > 0 && Number.isFinite(lMm) && lMm > 0) {
    const dM = dMean * 1e-3;
    const lM = lMm * 1e-3;
    rho = kRx * Math.PI * dM * dM / (4 * lM);
    rho1e8 = rho * 1e8;
  }

  const rod = {
    d0Mm: dZeroMm,
    lMm,
    corrected: dCorrected,
    n: dN,
    rawMean: dRawMean,
    mean: dMean,
    sd: dSd,
    rho,
    rho1e8
  };

  return { wheatstone, kelvin, rod };
}

function bridgeSummary(record) {
  const st = bridgeStats(record);
  const lines = [];
  st.wheatstone.forEach((w, idx) => {
    if (Number.isFinite(w.rx)) {
      const sPart = Number.isFinite(w.s) ? `，灵敏度 s_${idx + 1} = ${w.s.toFixed(1)}` : "";
      const resPart = w.resultText !== "—" ? `，最终结果 R_{x${idx + 1}} = (${w.resultText}) Ω` : "";
      lines.push(
        `惠斯通电桥 ${w.label}：C = ${w.C}，R₀ = ${w.R0} Ω，R̄_{x${idx + 1}} = ${formatResistanceValue(w.rx)} Ω${sPart}${resPart}`
      );
    }
  });
  if (Number.isFinite(st.kelvin.rx)) {
    lines.push(
      `开尔文电桥测低值电阻：C = ${st.kelvin.C}，粗调 ${st.kelvin.coarse} Ω + 细调 ${st.kelvin.fine} Ω ⇒ ` +
      `R̄_x = ${st.kelvin.rx.toFixed(6)} Ω；准确度等级 a = ${st.kelvin.a}，R_max = ${st.kelvin.rMax} Ω ⇒ ` +
      `Δ_{R_x} = ${st.kelvin.unc.toFixed(6)} → ${st.kelvin.uncRounded.text} Ω；R_x = (${st.kelvin.resultText}) Ω`
    );
  }
  if (st.rod.n) {
    lines.push(
      `金属棒几何尺寸（n = ${st.rod.n}，零点 d₀ = ${st.rod.d0Mm.toFixed(3)} mm）：` +
      `读数均值 ${st.rod.rawMean.toFixed(3)} mm，修正后直径 d̄ = ${st.rod.mean.toFixed(3)} mm` +
      (Number.isFinite(st.rod.lMm) ? `，测量长度 l = ${st.rod.lMm.toFixed(1)} mm` : "")
    );
  }
  if (Number.isFinite(st.rod.rho1e8)) {
    lines.push(
      `金属棒电阻率：ρ = R̄_x · πd̄² / (4l) = ${st.rod.rho1e8.toFixed(2)} × 10⁻⁸ Ω·m`
    );
  }
  return { st, lines };
}

function drawBridgePlot(container, record) {
  const st = bridgeStats(record);
  const validW = st.wheatstone.filter(w => Number.isFinite(w.relTotalPct));
  const hasRho = Number.isFinite(st.rod.rho1e8) && st.rod.rho1e8 > 0;
  if (!validW.length && !hasRho) {
    container.textContent = "填写表 4-1 或表 4-2、表 4-3 测量数据后显示误差分解与电阻率对照图。";
    return;
  }

  const W = 680, H = 350;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "惠斯通电桥相对不确定度分解与开尔文金属棒电阻率对照图");

  const mk = (tag, attrs, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  svg.append(mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#fbfcf8", stroke: "#cdd7cc" }));

  // Left Panel: Wheatstone relative uncertainty breakdown
  const lx = 18, ly = 18, lw = 312, lh = 314;
  svg.append(mk("rect", { x: lx, y: ly, width: lw, height: lh, rx: 8, fill: "#f4f7f1", stroke: "#b7c8bc" }));
  svg.append(mk("text", { x: lx + lw / 2, y: ly + 24, "text-anchor": "middle", fill: "#173c31", "font-size": 13.5, "font-weight": 700 }, "表 4-1 惠斯通电桥相对不确定度分解 (%)"));

  const maxPct = Math.max(0.35, ...st.wheatstone.map(w => Number.isFinite(w.relTotalPct) ? w.relTotalPct * 1.25 : 0));
  const chartX = lx + 46, chartY = ly + 50, chartW = lw - 62, chartH = 185;
  svg.append(mk("line", { x1: chartX, y1: chartY + chartH, x2: chartX + chartW, y2: chartY + chartH, stroke: "#6f8a7e", "stroke-width": 1.4 }));
  svg.append(mk("line", { x1: chartX, y1: chartY, x2: chartX, y2: chartY + chartH, stroke: "#6f8a7e", "stroke-width": 1.4 }));

  for (let t = 0; t <= 4; t++) {
    const val = (maxPct / 4) * t;
    const yy = chartY + chartH - (t / 4) * chartH;
    svg.append(mk("line", { x1: chartX, y1: yy, x2: chartX + chartW, y2: yy, stroke: "#d9e3da", "stroke-dasharray": t === 0 ? "none" : "3,3" }));
    svg.append(mk("text", { x: chartX - 6, y: yy + 4, "text-anchor": "end", fill: "#385249", "font-size": 10.5 }, val.toFixed(2)));
  }

  const slotW = chartW / 3;
  st.wheatstone.forEach((w, i) => {
    const cx = chartX + slotW * (i + 0.5);
    const barW = 40;
    svg.append(mk("text", { x: cx, y: chartY + chartH + 17, "text-anchor": "middle", fill: "#1f4237", "font-size": 11.5, "font-weight": 600 }, `电阻 ${i + 1}`));
    if (!Number.isFinite(w.relTotalPct)) {
      svg.append(mk("text", { x: cx, y: chartY + chartH - 12, "text-anchor": "middle", fill: "#7d938a", "font-size": 10.5 }, "待填"));
      return;
    }
    const hInst = (w.relInstPct / maxPct) * chartH;
    const hSens = (w.relSensPct / maxPct) * chartH;
    svg.append(mk("rect", { x: cx - barW / 2, y: chartY + chartH - hInst, width: barW, height: hInst, fill: "#2b7b63", rx: 2 }));
    svg.append(mk("rect", { x: cx - barW / 2, y: chartY + chartH - hInst - hSens, width: barW, height: hSens, fill: "#e08742", rx: 2 }));
    svg.append(mk("text", { x: cx, y: chartY + chartH - hInst - hSens - 6, "text-anchor": "middle", fill: "#173c31", "font-size": 10.5, "font-weight": 700 }, `${w.relTotalPct.toFixed(3)}%`));
    svg.append(mk("text", { x: cx, y: chartY + chartH + 32, "text-anchor": "middle", fill: "#466359", "font-size": 10 }, `s=${w.s.toFixed(0)}`));
  });

  // Left legend
  svg.append(mk("rect", { x: lx + 24, y: ly + lh - 28, width: 11, height: 11, fill: "#2b7b63", rx: 2 }));
  svg.append(mk("text", { x: lx + 40, y: ly + lh - 18, fill: "#25453b", "font-size": 11 }, "仪器等级项 a%"));
  svg.append(mk("rect", { x: lx + 148, y: ly + lh - 28, width: 11, height: 11, fill: "#e08742", rx: 2 }));
  svg.append(mk("text", { x: lx + 164, y: ly + lh - 18, fill: "#25453b", "font-size": 11 }, "灵敏度分辨项 0.2/s"));

  // Right Panel: Resistivity comparison (log scale bar chart)
  const rx = 346, ry = 18, rw = 316, rh = 314;
  svg.append(mk("rect", { x: rx, y: ry, width: rw, height: rh, rx: 8, fill: "#f4f7f1", stroke: "#b7c8bc" }));
  svg.append(mk("text", { x: rx + rw / 2, y: ry + 24, "text-anchor": "middle", fill: "#173c31", "font-size": 13.5, "font-weight": 700 }, "开尔文金属棒电阻率 ρ 对照（×10⁻⁸ Ω·m）"));

  const refs = [
    { name: "纯铜 Cu", val: 1.72, color: "#79a89a" },
    { name: "纯铝 Al", val: 2.82, color: "#79a89a" },
    { name: "黄铜 Brass", val: 7.0, color: "#79a89a" },
    { name: "纯铁 Fe", val: 9.7, color: "#79a89a" },
    { name: "康铜 Constantan", val: 49.0, color: "#79a89a" }
  ];
  if (hasRho) {
    refs.unshift({ name: "本次实测 ρ", val: st.rod.rho1e8, color: "#d86a3a", highlight: true });
  }
  const maxLog = Math.log10(Math.max(60, ...refs.map(r => r.val * 1.4)));
  const minLog = Math.log10(0.8);
  const bx = rx + 98, bw = rw - 156;
  refs.forEach((item, idx) => {
    const yy = ry + 56 + idx * 38;
    svg.append(mk("text", { x: bx - 8, y: yy + 14, "text-anchor": "end", fill: item.highlight ? "#b8451b" : "#28473d", "font-size": 11.5, "font-weight": item.highlight ? 700 : 500 }, item.name));
    svg.append(mk("rect", { x: bx, y: yy, width: bw, height: 18, rx: 4, fill: "#e3ece4" }));
    const frac = Math.min(1, Math.max(0.06, (Math.log10(Math.max(0.8, item.val)) - minLog) / (maxLog - minLog)));
    svg.append(mk("rect", { x: bx, y: yy, width: frac * bw, height: 18, rx: 4, fill: item.color }));
    svg.append(mk("text", { x: bx + bw + 6, y: yy + 13, fill: item.highlight ? "#b8451b" : "#2a493f", "font-size": 11, "font-weight": item.highlight ? 700 : 600 }, item.val.toFixed(2)));
  });

  if (hasRho) {
    svg.append(mk("text", { x: rx + rw / 2, y: ry + rh - 18, "text-anchor": "middle", fill: "#2e4e43", "font-size": 11 }, `R̄ₓ = ${st.kelvin.rx.toFixed(6)} Ω，d̄ = ${st.rod.mean.toFixed(3)} mm，l = ${st.rod.lMm} mm（对数刻度）`));
  } else {
    svg.append(mk("text", { x: rx + rw / 2, y: ry + rh - 18, "text-anchor": "middle", fill: "#678077", "font-size": 11 }, "填写表 4-2 与表 4-3 后将高亮显示本次实测金属棒电阻率"));
  }

  container.replaceChildren(svg);
}
