"use strict";
const SAMPLE_COUNT = 6;
const CALIPER_DELTA_CM = 0.002; // 0.02 mm = 0.002 cm
const MICRO_DELTA_MM = 0.004;   // 0.004 mm

// 模拟练习算例：
// 紫铜环均值与 PPT Slide 51 一致：D1=2.880 cm, D2=3.600 cm, H=2.575 cm, V≈9.436 cm³
// 小钢球原始读数与 PPT Slide 49-50 原题一致：d0=0.008 mm, d̄=1.995 mm, 精确 π 得 V̄=4.1575 mm³（PPT 取 3.14 得 4.155 mm³）, ΔV=0.032 mm³
const lab1Demo = {
  ringZeroMm: "0.02",
  d1Raw: ["2.880", "2.884", "2.878", "2.886", "2.882", "2.882"],
  d2Raw: ["3.600", "3.604", "3.598", "3.606", "3.602", "3.602"],
  hRaw:  ["2.576", "2.578", "2.574", "2.580", "2.574", "2.580"],
  ballZeroMm: "0.008",
  ballRaw: ["2.000", "2.003", "2.001", "2.008", "2.001", "2.005"]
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
  // 若后一位为 0（即 rem < 0.1）则“隔零不进”，否则只要有非零尾数一律进位
  const roundedInt = rem >= 0.1 - 1e-12 ? trunc + 1 : trunc;
  const finalVal = roundedInt / scale;
  return {
    text: finalVal.toFixed(decimals),
    decimals,
    value: finalVal
  };
}

function formatResult(mean, unc, unit) {
  const u = roundUncertainty(unc);
  const mText = roundHalfToEven(mean, u.decimals);
  return `(${mText} ± ${u.text}) ${unit}`;
}

function seriesStats(rawArr, d0, deltaInst) {
  const corrected = [];
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const v = parseNum(rawArr?.[i]);
    if (!Number.isNaN(v)) corrected.push({ index: i, raw: v, value: v - d0 });
  }
  const n = corrected.length;
  if (!n) return { corrected: [], n: 0, mean: NaN, sd: NaN, deltaInst, delta: NaN };
  const mean = corrected.reduce((s, item) => s + item.value, 0) / n;
  let sd = NaN, delta = NaN;
  if (n >= 2) {
    const sumSq = corrected.reduce((s, item) => s + Math.pow(item.value - mean, 2), 0);
    sd = Math.sqrt(sumSq / (n - 1));
    delta = Math.sqrt(sd * sd + deltaInst * deltaInst);
  }
  return { corrected, n, mean, sd, deltaInst, delta };
}

function lengthStats(record) {
  const ringZeroMm = parseNum(record?.ringZeroMm);
  const ringD0Mm = Number.isNaN(ringZeroMm) ? 0 : ringZeroMm;
  const ringD0Cm = ringD0Mm / 10;
  const d1 = seriesStats(record?.d1Raw, ringD0Cm, CALIPER_DELTA_CM);
  const d2 = seriesStats(record?.d2Raw, ringD0Cm, CALIPER_DELTA_CM);
  const h  = seriesStats(record?.hRaw,  ringD0Cm, CALIPER_DELTA_CM);

  let ring = null;
  if (d1.n >= 2 && d2.n >= 2 && h.n >= 2 && d1.mean > 0 && d2.mean > d1.mean && h.mean > 0) {
    const diffSq = d2.mean * d2.mean - d1.mean * d1.mean;
    const vol = (Math.PI / 4) * diffSq * h.mean;
    const t2 = (2 * d2.mean * d2.delta) / diffSq;
    const t1 = (2 * d1.mean * d1.delta) / diffSq;
    const th = h.delta / h.mean;
    const rel = Math.sqrt(t2 * t2 + t1 * t1 + th * th);
    const unc = vol * rel;
    ring = {
      d0Cm: ringD0Cm, d1, d2, h, vol, rel, unc,
      roundedUnc: roundUncertainty(unc),
      result: formatResult(vol, unc, "cm³")
    };
  }

  const ballZeroMm = parseNum(record?.ballZeroMm);
  const ballD0Mm = Number.isNaN(ballZeroMm) ? 0 : ballZeroMm;
  const d = seriesStats(record?.ballRaw, ballD0Mm, MICRO_DELTA_MM);

  let ball = null;
  if (d.n >= 2 && d.mean > 0) {
    const vol = (Math.PI / 6) * Math.pow(d.mean, 3);
    const rel = (3 * d.delta) / d.mean;
    const unc = vol * rel;
    ball = {
      d0Mm: ballD0Mm, d, vol, rel, unc,
      roundedUnc: roundUncertainty(unc),
      result: formatResult(vol, unc, "mm³")
    };
  }

  return { ringD0Mm, ringD0Cm, d1, d2, h, ring, ballD0Mm, d, ball };
}

function lengthSummary(record) {
  const st = lengthStats(record);
  const ringLines = [];
  const ballLines = [];

  if (st.d1.n || st.d2.n || st.h.n) {
    ringLines.push(`零点值 d₀ = ${st.ringD0Mm.toFixed(2)} mm = ${st.ringD0Cm.toFixed(3)} cm，Δ仪 = 0.002 cm`);
    if (st.d1.n >= 2) ringLines.push(`内径 D₁：平均值 ${st.d1.mean.toFixed(4)} cm，S = ${st.d1.sd.toFixed(4)} cm，Δ = ${st.d1.delta.toFixed(4)} cm → ${formatResult(st.d1.mean, st.d1.delta, "cm")}`);
    if (st.d2.n >= 2) ringLines.push(`外径 D₂：平均值 ${st.d2.mean.toFixed(4)} cm，S = ${st.d2.sd.toFixed(4)} cm，Δ = ${st.d2.delta.toFixed(4)} cm → ${formatResult(st.d2.mean, st.d2.delta, "cm")}`);
    if (st.h.n >= 2)  ringLines.push(`高度 H：平均值 ${st.h.mean.toFixed(4)} cm，S = ${st.h.sd.toFixed(4)} cm，Δ = ${st.h.delta.toFixed(4)} cm → ${formatResult(st.h.mean, st.h.delta, "cm")}`);
    if (st.ring) {
      ringLines.push(`体积 V̄ = π/4 (D₂² − D₁²) H = ${st.ring.vol.toFixed(4)} cm³`);
      ringLines.push(`相对不确定度 ΔV/V = ${(st.ring.rel * 100).toFixed(2)}%，绝对不确定度 ΔV = ${st.ring.unc.toFixed(4)} cm³ → 修约 ${st.ring.roundedUnc.text} cm³`);
      ringLines.push(`紫铜环体积测量结果：V = ${st.ring.result}`);
    } else {
      ringLines.push("请确保内径、外径、高度各至少填写 2 个有效读数，且满足外径 > 内径。");
    }
  } else {
    ringLines.push("填写表 1-1 紫铜环数据后自动汇总。");
  }

  if (st.d.n) {
    ballLines.push(`零点值 d₀ = ${st.ballD0Mm.toFixed(3)} mm，Δ仪 = 0.004 mm`);
    if (st.d.n >= 2) {
      ballLines.push(`直径 d：平均值 ${st.d.mean.toFixed(4)} mm，S = ${st.d.sd.toFixed(5)} mm，Δ = ${st.d.delta.toFixed(5)} mm → ${formatResult(st.d.mean, st.d.delta, "mm")}`);
      if (st.ball) {
        ballLines.push(`体积 V̄ = π/6 d̄³ = ${st.ball.vol.toFixed(4)} mm³`);
        ballLines.push(`相对不确定度 ΔV/V = 3Δd/d = ${(st.ball.rel * 100).toFixed(2)}%，绝对不确定度 ΔV = ${st.ball.unc.toFixed(4)} mm³ → 修约 ${st.ball.roundedUnc.text} mm³`);
        ballLines.push(`小钢球体积测量结果：V = ${st.ball.result}`);
      }
    } else {
      ballLines.push("至少填写 2 个小钢球直径读数后可计算不确定度与体积。");
    }
  } else {
    ballLines.push("填写表 1-2 小钢球数据后自动汇总。");
  }

  return { ringLines, ballLines, stats: st };
}

function drawLengthPlot(target, record) {
  const st = lengthStats(record);
  const hasRing = st.d1.n >= 2 || st.d2.n >= 2 || st.h.n >= 2;
  const hasBall = st.d.n >= 2;
  if (!hasRing && !hasBall) {
    target.textContent = "在表 1-1 或表 1-2 中至少填写 2 次读数后显示测量偏差分布与不确定度区间图。";
    return;
  }

  const w = 680, h = 230;
  let svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="紫铜环与小钢球多次测量偏差分布与不确定度区间图">`;

  // Left panel: Ring deviations (mm-scale residuals in cm)
  const drawResidualsPanel = (ox, title, seriesList, unitLabel) => {
    const pw = 290, ph = 152, oy = 40;
    svg += `<rect x="${ox}" y="${oy}" width="${pw}" height="${ph}" rx="6" fill="#f7faf5" stroke="#cdd7cc"/>`;
    svg += `<text x="${ox + 8}" y="${oy - 10}" font-size="13" font-weight="600" fill="#1e3c32">${title}</text>`;
    const validSeries = seriesList.filter(s => s.data.n >= 2);
    if (!validSeries.length) {
      svg += `<text x="${ox + 18}" y="${oy + 80}" font-size="12" fill="#6b7e75">待填入至少 2 次有效读数</text>`;
      return;
    }
    let maxAbs = 0;
    for (const s of validSeries) {
      maxAbs = Math.max(maxAbs, s.data.delta);
      for (const item of s.data.corrected) maxAbs = Math.max(maxAbs, Math.abs(item.value - s.data.mean));
    }
    maxAbs = Math.max(maxAbs * 1.25, 0.002);
    const cy = oy + ph / 2;
    svg += `<line x1="${ox + 36}" y1="${cy}" x2="${ox + pw - 12}" y2="${cy}" stroke="#89a197" stroke-dasharray="4 3"/>`;
    svg += `<text x="${ox + 6}" y="${oy + 16}" font-size="10.5" fill="#4f665d">+${maxAbs.toFixed(3)}</text>`;
    svg += `<text x="${ox + 6}" y="${cy + 4}" font-size="10.5" fill="#4f665d">0</text>`;
    svg += `<text x="${ox + 6}" y="${oy + ph - 8}" font-size="10.5" fill="#4f665d">−${maxAbs.toFixed(3)}</text>`;
    svg += `<text x="${ox + pw - 86}" y="${oy + ph + 16}" font-size="10.5" fill="#526a60">测量次序 (${unitLabel})</text>`;

    const mapY = d => cy - (d / maxAbs) * (ph * 0.42);
    const xBase = ox + 46, xSpan = pw - 68;

    validSeries.forEach((s, idx) => {
      const bandTop = mapY(s.data.delta), bandBot = mapY(-s.data.delta);
      if (idx === 0 || validSeries.length === 1) {
        svg += `<rect x="${ox + 36}" y="${bandTop}" width="${pw - 48}" height="${bandBot - bandTop}" fill="${s.color}" opacity="0.11"/>`;
      }
      s.data.corrected.forEach(item => {
        const px = xBase + (item.index / 5) * xSpan + (idx - (validSeries.length - 1) / 2) * 5;
        const py = mapY(item.value - s.data.mean);
        svg += `<circle cx="${px}" cy="${py}" r="4" fill="${s.color}"/>`;
      });
      svg += `<rect x="${ox + 42 + idx * 78}" y="${oy + ph + 5}" width="10" height="10" rx="2" fill="${s.color}"/>`;
      svg += `<text x="${ox + 56 + idx * 78}" y="${oy + ph + 14}" font-size="11" fill="#2c443b">${s.label}</text>`;
    });
  };

  drawResidualsPanel(20, "表 1-1 紫铜环偏差分布 (xᵢ − x̄)", [
    { label: "内径 D₁", data: st.d1, color: "#1d7a62" },
    { label: "外径 D₂", data: st.d2, color: "#d16b27" },
    { label: "高 H",    data: st.h,  color: "#3b6fc2" }
  ], "cm");

  drawResidualsPanel(356, "表 1-2 小钢球偏差分布 (dᵢ − d̄)", [
    { label: "直径 d（阴影 ±Δd）", data: st.d, color: "#1c6b58" }
  ], "mm");

  svg += `</svg>`;
  target.innerHTML = svg;
}
