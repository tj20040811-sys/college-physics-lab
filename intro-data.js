"use strict";

// 绪论作业（P22~23）：3(1)、3(2)、7、8 题，每题 2 分，共 8 分
const HW_ITEMS = [
  { key: "q3_1", label: "第 3 (1) 题", score: 2, title: "写出函数 N = x + y + 2z 的不确定度传递公式" },
  { key: "q3_2", label: "第 3 (2) 题", score: 2, title: "写出函数 f = ab / (a − b) (a ≠ b) 的不确定度传递公式" },
  { key: "q7", label: "第 7 题", score: 2, title: "按数字修约规则将下列各数取为 4 位有效数字" },
  { key: "q8", label: "第 8 题", score: 2, title: "单摆测重力加速度：推导传递公式并写出测量结果" }
];

const Q7_ITEMS = [
  { id: "q7_1", raw: "21.495", expected: "21.50", rule: "保留 4 位至百分位；后一位为 5 且前面 9 为奇数 → 奇进，并保留末尾 0" },
  { id: "q7_2", raw: "43.465", expected: "43.46", rule: "保留 4 位至百分位；后一位为 5 且前面 6 为偶数 → 偶舍" },
  { id: "q7_3", raw: "8.130 8", expected: "8.131", rule: "保留 4 位至千分位；后一位为 8 > 5 → 进一" },
  { id: "q7_4", raw: "1.799 501", expected: "1.800", rule: "保留 4 位至千分位；后一位为 5 且其后还有非零数字 01 → 进一，保留两位尾零" }
];

const Q8_DATA = {
  lCm: 100.010,
  dlCm: 0.010,
  lM: 1.00010,
  dlM: 0.00010,
  T: 2.0021,
  dT: 0.0020
};

function parseNum(value) {
  if (value === null || value === undefined || String(value).trim() === "") return NaN;
  const n = Number(String(value).trim());
  return Number.isFinite(n) ? n : NaN;
}

function pendulumSimStats(lCm, dlCm, T, dT) {
  const lM = lCm * 1e-2;
  const dlM = dlCm * 1e-2;
  const gM = (4 * Math.PI * Math.PI * lM) / (T * T);
  const relL = dlM / lM;
  const relT2 = (2 * dT) / T;
  const relG = Math.sqrt(relL * relL + relT2 * relT2);
  const dgM = gM * relG;
  const sumSq = relL * relL + relT2 * relT2;
  const shareL = sumSq > 0 ? (relL * relL) / sumSq : 0;
  const shareT = sumSq > 0 ? (relT2 * relT2) / sumSq : 0;

  // 不确定度修约（首位 1、2、3 取 2 位；4~9 取 1 位；只进不舍，隔零不进）
  const exp = Math.floor(Math.log10(Math.max(1e-12, dgM)));
  const lead = Math.floor(dgM / Math.pow(10, exp) + 1e-12);
  const sigFigs = lead <= 3 ? 2 : 1;
  const decimals = Math.max(0, sigFigs - 1 - exp);
  const scale = Math.pow(10, decimals);
  const scaled = dgM * scale;
  const trunc = Math.floor(scaled + 1e-12);
  const rem = scaled - trunc;
  const dgRounded = (rem >= 0.1 - 1e-12 ? trunc + 1 : trunc) / scale;

  // 四舍六入五凑偶对齐小数位
  const gScaled = gM * scale;
  const gFloor = Math.floor(gScaled);
  const gDiff = gScaled - gFloor;
  const gInt = Math.abs(gDiff - 0.5) < 1e-10 ? (gFloor % 2 === 0 ? gFloor : gFloor + 1) : Math.round(gScaled);
  const gAligned = (gInt / scale).toFixed(decimals);
  const dgAligned = dgRounded.toFixed(decimals);

  return { lCm, dlCm, T, dT, gM, relL, relT2, relG, dgM, shareL, shareT, dgRounded, decimals, gAligned, dgAligned };
}

function analyzeRounding(rawStr, sigFigs) {
  const clean = String(rawStr).replace(/\s+/g, "");
  const chars = clean.replace(".", "").split("");
  let firstSig = chars.findIndex(c => c !== "0");
  if (firstSig < 0) return { raw: rawStr, result: "0", decision: "全零", detail: "" };
  const cutDigitIdx = firstSig + sigFigs; // 0-based index among non-dot digits
  if (cutDigitIdx >= chars.length) {
    return { raw: rawStr, result: clean, decision: "位数已满足", detail: `有效位数 ≤ ${sigFigs} 位，无需舍入` };
  }
  const prevDigit = Number(chars[cutDigitIdx - 1]);
  const nextDigit = Number(chars[cutDigitIdx]);
  const tailNonZero = chars.slice(cutDigitIdx + 1).some(c => c !== "0");
  let roundUp = false;
  let decision = "";
  if (nextDigit < 5) {
    roundUp = false;
    decision = `舍去位 ${nextDigit} < 5 → 舍`;
  } else if (nextDigit > 5) {
    roundUp = true;
    decision = `舍去位 ${nextDigit} > 5 → 入`;
  } else if (tailNonZero) {
    roundUp = true;
    decision = "舍去位为 5 且其后非零 → 入";
  } else if (prevDigit % 2 === 1) {
    roundUp = true;
    decision = `舍去位为 5（后续全 0），前位 ${prevDigit} 为奇 → 奇进`;
  } else {
    roundUp = false;
    decision = `舍去位为 5（后续全 0），前位 ${prevDigit} 为偶 → 偶舍`;
  }

  // Exact arithmetic using decimal shift
  const dotIdx = clean.indexOf(".");
  const digitsBeforeDot = dotIdx === -1 ? clean.length : dotIdx;
  const sigChars = chars.slice(firstSig, cutDigitIdx);
  let numVal = Number(sigChars.join(""));
  if (roundUp) numVal += 1;
  const padded = String(numVal);
  // Compute decimals count
  const endPosInCleanDigits = cutDigitIdx; // index after last kept digit in chars
  const decimals = Math.max(0, endPosInCleanDigits - digitsBeforeDot);
  const resInt = numVal;
  let result = "";
  if (decimals === 0) {
    result = String(resInt);
  } else {
    const s = String(resInt).padStart(decimals + 1, "0");
    result = s.slice(0, s.length - decimals) + "." + s.slice(s.length - decimals);
  }
  return { raw: rawStr, result, decision, prevDigit, nextDigit, tailNonZero, roundUp, decimals, padded, cutDigitIdx, firstSig };
}

function normalizeMath(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[−–—]/g, "-")
    .replace(/[×·*]/g, "")
    .replace(/√|sqrt/g, "sqrt")
    .replace(/△|δ|delta/g, "d")
    .replace(/\^2|²/g, "2")
    .replace(/\^4|⁴/g, "4");
}

function checkQ3_1(text) {
  const n = normalizeMath(text);
  const hasRoot = /sqrt/.test(n);
  const hasX = /dx/.test(n);
  const hasY = /dy/.test(n);
  const hasZ4 = /4d?z|2dz/.test(n);
  return hasRoot && hasX && hasY && hasZ4;
}

function checkQ3_2(text) {
  const n = normalizeMath(text);
  const hasDiff = /a-b/.test(n);
  const hasDa = /da/.test(n);
  const hasDb = /db/.test(n);
  const hasRoot = /sqrt/.test(n);
  const hasPow = /b4|a4|a2|b2|b\/a|a\/b/.test(n);
  return hasDiff && hasDa && hasDb && hasRoot && hasPow;
}

function checkQ7(q7Values) {
  return Q7_ITEMS.map((item, i) => {
    const raw = String(q7Values?.[i] || "").replace(/\s+/g, "");
    if (!raw) return { ok: false, msg: "尚未填写" };
    if (raw === item.expected) return { ok: true, msg: "✓ 正确（位数与修约均规范）" };
    if (Number.isFinite(Number(raw)) && Math.abs(Number(raw) - Number(item.expected)) < 1e-12) {
      return { ok: false, msg: `数值正确，但有效位数不对！应保留 4 位（注意末尾 0）` };
    }
    return { ok: false, msg: "请再按“四舍六入五凑偶”核对" };
  });
}

function checkQ8(record) {
  const deriv = normalizeMath(record?.q8Deriv);
  const hasDeriv = /sqrt/.test(deriv) && /l/.test(deriv) && /t/.test(deriv) && /2/.test(deriv);
  const relIn = parseNum(record?.q8RelPct);
  const gIn = parseNum(record?.q8G);
  const dgIn = parseNum(record?.q8Dg);
  const okRel = Number.isFinite(relIn) && Math.abs(relIn - 0.20004) <= 0.015;
  const okG = Number.isFinite(gIn) && (Math.abs(gIn - 9.850) <= 0.008);
  const okDg = Number.isFinite(dgIn) && (Math.abs(dgIn - 0.020) <= 0.0015);
  return { hasDeriv, okRel, okG, okDg, allOk: hasDeriv && okRel && okG && okDg };
}

function homeworkChecks(record) {
  const q31 = checkQ3_1(record?.q3_1);
  const q32 = checkQ3_2(record?.q3_2);
  const q7Arr = checkQ7(record?.q7);
  const q7All = q7Arr.every(x => x.ok);
  const q8 = checkQ8(record);
  return [q31, q32, q7All, q8.allOk];
}

const homeworkReferences = [
  [
    "P22 第 3 (1) 题 · N = x + y + 2z（2 分）",
    "由不确定度传递（方和根）公式：Δ_N = √[ (∂N/∂x · Δ_x)² + (∂N/∂y · Δ_y)² + (∂N/∂z · Δ_z)² ]\n" +
    "求偏导数：∂N/∂x = 1，∂N/∂y = 1，∂N/∂z = 2。\n" +
    "① 绝对不确定度：Δ_N = √(Δ_x² + Δ_y² + 4Δ_z²)\n" +
    "② 相对不确定度：Δ_N / N = √(Δ_x² + Δ_y² + 4Δ_z²) / (x + y + 2z)"
  ],
  [
    "P22 第 3 (2) 题 · f = ab / (a − b)  (a ≠ b)（2 分）",
    "求偏导数：\n" +
    "∂f / ∂a = [b(a − b) − ab] / (a − b)² = −b² / (a − b)²\n" +
    "∂f / ∂b = [a(a − b) + ab] / (a − b)² =  a² / (a − b)²\n" +
    "① 绝对不确定度：Δ_f = √[ (∂f/∂a · Δ_a)² + (∂f/∂b · Δ_b)² ] = [1 / (a − b)²] · √(b⁴Δ_a² + a⁴Δ_b²)\n" +
    "   （也可等价写作 Δ_f = f² · √[ (Δ_a / a²)² + (Δ_b / b²)² ]）\n" +
    "② 相对不确定度：Δ_f / |f| = [1 / |a − b|] · √[ (bΔ_a / a)² + (aΔ_b / b)² ]"
  ],
  [
    "P23 第 7 题 · 按数字修约规则取为 4 位有效数字（2 分）",
    "(1) 21.495 → 21.50（舍去位为 5 且后续无非零数字，前位 9 为奇数故“奇进”，末尾 0 必须保留）\n" +
    "(2) 43.465 → 43.46（舍去位为 5 且后续无非零数字，前位 6 为偶数故“偶舍”）\n" +
    "(3) 8.130 8 → 8.131（舍去位 8 > 5，直接进一）\n" +
    "(4) 1.799 501 → 1.800（舍去位为 5 且其后有非零数字 01，必须进一；连续进位后保留两位末尾 0）"
  ],
  [
    "P23 第 8 题 · 单摆测重力加速度 g（2 分）",
    "已知：l = (100.010 ± 0.010) cm = (1.00010 ± 0.00010) m，T = (2.0021 ± 0.0020) s，g = 4π² l / T²。\n" +
    "① 推导方差（相对不确定度）传递公式（先取对数 ln g = ln(4π²) + ln l − 2 ln T 再求偏导）：\n" +
    "   Δ_g / g = √[ (Δ_l / l)² + (2Δ_T / T)² ]\n" +
    "② 代入计算相对不确定度：\n" +
    "   Δ_l / l = 0.010 / 100.010 ≈ 9.999 × 10⁻⁵\n" +
    "   2Δ_T / T = 2 × 0.0020 / 2.0021 ≈ 1.998 × 10⁻³\n" +
    "   Δ_g / g = √[ (9.999×10⁻⁵)² + (1.998×10⁻³)² ] = 2.000 × 10⁻³ ≈ 0.20%\n" +
    "③ 计算平均值与绝对不确定度：\n" +
    "   ḡ = 4π² × 1.00010 / (2.0021)² = 9.8499 m/s²（984.99 cm/s²）\n" +
    "   Δ_g = ḡ · (Δ_g / g) = 9.8499 × 2.0004 × 10⁻³ = 0.01970 m/s²\n" +
    "   修约：首位为 1 取 2 位有效数字且只进不舍 → Δ_g = 0.020 m/s²（或 2.0 cm/s²）\n" +
    "④ 测量结果表达式（与 Δ_g 对齐至千分位）：\n" +
    "   g = (9.850 ± 0.020) m/s²　（等价于 g = (985.0 ± 2.0) cm/s²）"
  ]
];

// ---------- Canvas 演示绘图工具 ----------
function simRoundRect(g, x, y, w, h, r, fill, stroke) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}
function simLine(g, x1, y1, x2, y2, color, width = 2, dash = []) {
  g.save();
  g.beginPath(); g.setLineDash(dash);
  g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.strokeStyle = color; g.lineWidth = width; g.stroke();
  g.restore();
}
function simText(g, text, x, y, color = "#e8f3eb", size = 14, align = "left", weight = "600") {
  g.fillStyle = color;
  g.font = `${weight} ${size}px system-ui,"Microsoft YaHei",sans-serif`;
  g.textAlign = align;
  g.fillText(text, x, y);
}
function simGrid(g, w, h) {
  g.fillStyle = "#10272d";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(180,220,200,0.06)";
  g.lineWidth = 1;
  for (let x = 40; x < w; x += 40) simLine(g, x, 0, x, h, g.strokeStyle, 1);
  for (let y = 40; y < h; y += 40) simLine(g, 0, y, w, y, g.strokeStyle, 1);
}

// 演示 01：有效数字与“四舍六入五凑偶”逐位分解
function drawRoundingSim(g, opts) {
  const w = 880, h = 330;
  simGrid(g, w, h);
  const item = Q7_ITEMS[opts.q7Index || 0];
  const info = analyzeRounding(item.raw, 4);

  simText(g, "有效数字修约器：四舍六入五凑偶（保留 4 位有效数字）", 26, 28, "#dff0e6", 15.5);

  const fx = 24, fy = 46, fw = 832, fh = 260;
  simRoundRect(g, fx, fy, fw, fh, 12, "#143137", "#426a63");

  // Draw digit tiles
  const clean = item.raw.replace(/\s+/g, "");
  const chars = clean.split("");
  const tileW = 58, gap = 10;
  const totalW = chars.length * tileW + (chars.length - 1) * gap;
  const startX = fx + (fw - totalW) / 2;
  const startY = fy + 44;

  let digitRank = 0;
  chars.forEach((ch, idx) => {
    const x = startX + idx * (tileW + gap);
    if (ch === ".") {
      simText(g, ".", x + tileW / 2, startY + 58, "#ffdf8e", 42, "center", "700");
      return;
    }
    const isKept = digitRank < info.cutDigitIdx;
    const isLastKept = digitRank === info.cutDigitIdx - 1;
    const isCut = digitRank === info.cutDigitIdx;
    const fill = isLastKept ? "#255b48" : isCut ? "#5b3224" : isKept ? "#1d4347" : "#22343a";
    const stroke = isLastKept ? "#a8f0b8" : isCut ? "#ff9f78" : isKept ? "#5f8f85" : "#445c61";
    simRoundRect(g, x, startY, tileW, 74, 10, fill, stroke);
    simText(g, ch, x + tileW / 2, startY + 48, isCut ? "#ffb999" : "#eff8f1", 32, "center", "700");
    const tag = isLastKept ? "末位" : isCut ? "舍去位" : isKept ? `第${digitRank + 1}位` : "尾数";
    simText(g, tag, x + tileW / 2, startY + 92, isLastKept ? "#a8f0b8" : isCut ? "#ff9f78" : "#9dbcb2", 11.5, "center", "600");
    if (isCut) {
      // Draw cut line between previous and cut digit
      simLine(g, x - gap / 2, startY - 12, x - gap / 2, startY + 86, "#ffcf75", 2.5, [5, 4]);
    }
    digitRank++;
  });

  // Decision banner & result
  simRoundRect(g, fx + 54, fy + 162, fw - 108, 76, 10, "#0d2126", "#4f746b");
  simText(g, `判定依据：${info.decision}`, fx + 78, fy + 190, "#ffdf8e", 14.5, "left", "700");
  simText(g, `${item.raw}  ⟶  ${info.result}`, fx + fw - 78, fy + 206, "#cced99", 24, "right", "700");
  simText(g, item.rule, fx + 78, fy + 220, "#b8d4c8", 12.5, "left", "500");
}

// 演示 02：不确定度方差传递与贡献占比（单摆 g = 4π² l / T²）
function drawPropagationSim(g, opts) {
  const w = 880, h = 330;
  simGrid(g, w, h);
  const st = pendulumSimStats(opts.lCm, opts.dlCm, opts.T, opts.dT);

  simText(g, "方差传递模拟器：单摆测重力加速度 g = 4π² l / T²（P23 第 8 题）", 26, 28, "#dff0e6", 15.5);

  // Left: variance share bars
  const fx = 24, fy = 46, fw = 510, fh = 260;
  simRoundRect(g, fx, fy, fw, fh, 12, "#143137", "#426a63");
  simText(g, "各直接测量量对 (Δg / g)² 的贡献占比", fx + 22, fy + 30, "#cced99", 14.5);
  simText(g, "(Δg/g)² = (Δl/l)² + (2ΔT/T)²", fx + 22, fy + 54, "#a9cdc0", 12.5, "left", "500");

  const items = [
    { label: "摆长项 Δl / l", rel: st.relL, share: st.shareL, col: "#52b38c" },
    { label: "周期项 2ΔT / T（系数 2！）", rel: st.relT2, share: st.shareT, col: "#e69249" }
  ];
  items.forEach((it, i) => {
    const yy = fy + 92 + i * 74;
    simText(g, `${it.label} = ${(it.rel * 100).toFixed(4)}%`, fx + 22, yy, "#e6f3ec", 13);
    simText(g, `占比 ${(it.share * 100).toFixed(1)}%`, fx + fw - 22, yy, it.col, 13.5, "right", "700");
    simRoundRect(g, fx + 22, yy + 12, fw - 44, 24, 6, "#0c2025", "#385c58");
    const fillW = Math.max(8, it.share * (fw - 44));
    g.fillStyle = it.col;
    g.beginPath(); g.roundRect(fx + 22, yy + 12, fillW, 24, 6); g.fill();
  });

  simText(g, "结论：当周期相对误差稍大时，因指数为 2（平方放大 4 倍），主导总误差！", fx + 22, fy + 240, "#ffcf75", 12, "left", "600");

  // Right: live output card
  const rx = 552, ry = 46, rw = 304, rh = 260;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, "实时合成与对齐结果", rx + 18, ry + 30, "#cced99", 14.5);
  simLine(g, rx + 18, ry + 44, rx + rw - 18, ry + 44, "#355853", 1);

  const rows = [
    ["摆长 l", `${st.lCm.toFixed(3)} ± ${st.dlCm.toFixed(3)} cm`, "#dcebe3"],
    ["周期 T", `${st.T.toFixed(4)} ± ${st.dT.toFixed(4)} s`, "#dcebe3"],
    ["相对不确定度 Δg/g", `${(st.relG * 100).toFixed(3)}%`, "#9be5ff"],
    ["平均值 ḡ", `${st.gM.toFixed(5)} m/s²`, "#dcebe3"],
    ["未修约 Δg", `${st.dgM.toFixed(5)} m/s²`, "#ffb87d"],
    ["修约后 Δg", `${st.dgAligned} m/s²`, "#ffdf8e"]
  ];
  rows.forEach(([k, v, col], idx) => {
    const yy = ry + 74 + idx * 25;
    simText(g, k, rx + 18, yy, "#b8d4c8", 12, "left", "500");
    simText(g, v, rx + rw - 18, yy, col, 12.5, "right", "700");
  });

  simRoundRect(g, rx + 16, ry + 212, rw - 32, 34, 8, "#0d2126", "#64b383");
  simText(g, `g = (${st.gAligned} ± ${st.dgAligned}) m/s²`, rx + rw / 2, ry + 234, "#cced99", 14.5, "center", "700");
}
