"use strict";

function simLine(g, x1, y1, x2, y2, color, width = 2, dash = []) {
  g.save();
  g.beginPath();
  g.setLineDash(dash);
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  g.stroke();
  g.restore();
}

function simRoundRect(g, x, y, w, h, r, fill, stroke) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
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

function drawGalvoGauge(g, cx, cy, r, div, title) {
  simRoundRect(g, cx - r - 20, cy - r - 12, (r + 20) * 2, r + 32, 10, "#ecefe6", "#6f8a82");
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, Math.PI * 1.15, Math.PI * 1.85);
  g.strokeStyle = "#2b423c";
  g.lineWidth = 1.8;
  g.stroke();

  const maxDiv = 20;
  for (let d = -maxDiv; d <= maxDiv; d += 2) {
    const ang = -Math.PI / 2 + (d / maxDiv) * 0.92;
    const isMajor = d % 10 === 0;
    const inner = r - (isMajor ? 14 : 8);
    simLine(g, cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, d === 0 ? "#c83e37" : "#2b423c", isMajor ? 2 : 1.2);
    if (isMajor) {
      const tx = cx + Math.cos(ang) * (r - 26);
      const ty = cy + Math.sin(ang) * (r - 26) + 4;
      simText(g, String(d), tx, ty, d === 0 ? "#c83e37" : "#1e3730", 11, "center", "700");
    }
  }
  const clamped = Math.max(-maxDiv, Math.min(maxDiv, div));
  const pAng = -Math.PI / 2 + (clamped / maxDiv) * 0.92;
  simLine(g, cx, cy, cx + Math.cos(pAng) * (r - 8), cy + Math.sin(pAng) * (r - 8), "#d44b28", 2.8);
  g.fillStyle = "#1c3630";
  g.beginPath(); g.arc(cx, cy, 5.5, 0, Math.PI * 2); g.fill();
  g.restore();
  simText(g, title || "检流计 G", cx, cy - r + 4, "#2c4c42", 12, "center", "700");
}

// ---------- 演示 01：QJ23 单臂电桥调平衡与反向区间逐次逼近 ----------
function drawWheatstoneSim(g, t, opts) {
  const w = 880, h = 330;
  simGrid(g, w, h);

  const rxTarget = opts.rxTarget || 240.2;
  const mult = opts.mult || 0.1;
  const r0 = opts.r0 || 2402;
  const rMeas = mult * r0;
  const relErr = (rMeas - rxTarget) / rxTarget;
  const div = Math.max(-20, Math.min(20, relErr * 140));
  const balanced = Math.abs(div) < 0.3;

  simText(g, "QJ23a 单臂电桥：选倍率、4 位比较臂 R₀ 与反向区间逐次逼近", 26, 28, "#dff0e6", 15.5);

  // Left: QJ23 simulated panel
  const fx = 24, fy = 44, fw = 528, fh = 262;
  simRoundRect(g, fx, fy, fw, fh, 12, "#153238", "#426a63");

  drawGalvoGauge(g, fx + 150, fy + 132, 92, div, "检流计 G（分格）");

  // Direction indicator pill
  const dirText = balanced ? "已平衡 · U_C = U_D" : (div < 0 ? `左偏 ${div.toFixed(1)} 格 → 需增大 R₀` : `右偏 +${div.toFixed(1)} 格 → 需减小 R₀`);
  const dirColor = balanced ? "#9cf0b3" : "#ffcf75";
  simRoundRect(g, fx + 28, fy + 178, 244, 34, 8, "#0f2428", balanced ? "#52b372" : "#9c7c3e");
  simText(g, dirText, fx + 150, fy + 200, dirColor, 13, "center", "700");

  // Multiplier & 4 dials display
  simRoundRect(g, fx + 296, fy + 22, 210, 60, 8, "#0f2428", "#477068");
  simText(g, "比例臂倍率 C = R₁ / R₂", fx + 401, fy + 44, "#9fc8bc", 12, "center", "500");
  simText(g, `× ${mult}`, fx + 401, fy + 70, "#ffdf8e", 22, "center", "700");

  const dStr = String(Math.max(0, Math.min(9999, Math.round(r0)))).padStart(4, "0");
  const dLabels = ["×1000", "×100", "×10", "×1"];
  for (let i = 0; i < 4; i++) {
    const bx = fx + 296 + i * 54;
    const by = fy + 102;
    simRoundRect(g, bx, by, 48, 70, 8, "#0d2024", i === 0 && dStr[0] === "0" ? "#d96d43" : "#5a877d");
    simText(g, dStr[i], bx + 24, by + 40, i === 0 && dStr[0] === "0" ? "#ff9f78" : "#c8f2a2", 24, "center", "700");
    simText(g, dLabels[i], bx + 24, by + 60, "#9abfb3", 10.5, "center", "500");
  }

  // B and G momentary button visual
  const bDown = t > 0.05 && t < 0.95;
  const gDown = (Math.floor(t * 16) % 2 === 0) || balanced;
  simRoundRect(g, fx + 296, fy + 190, 96, 36, 8, bDown ? "#4d7849" : "#224542", "#7da393");
  simText(g, "B 电源（按住）", fx + 344, fy + 213, "#eef7f1", 11.5, "center", "700");
  simRoundRect(g, fx + 410, fy + 190, 96, 36, 8, gDown ? "#8d6a2f" : "#224542", "#c8a45c");
  simText(g, "G 检流计（跃按）", fx + 458, fy + 213, "#eef7f1", 11.5, "center", "700");

  simText(g, "提示：选倍率使 ×1000 位不为 0，保证 R₀ 读满 4 位有效数字", fx + 264, fy + 246, "#a4c7ba", 11.5, "center", "500");

  // Right: telemetry panel
  const rx = 568, ry = 44, rw = 288, rh = 262;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, "实时计算与有效数字诊断", rx + 18, ry + 28, "#cced99", 14.5);
  simLine(g, rx + 18, ry + 42, rx + rw - 18, ry + 42, "#355853", 1);

  const digits = r0 >= 1000 ? 4 : r0 >= 100 ? 3 : r0 >= 10 ? 2 : 1;
  const rows = [
    ["待测电阻真值", `${rxTarget.toFixed(1)} Ω`, "#dcebe3"],
    ["当前倍率 C", `${mult}`, "#ffdf8e"],
    ["比较臂读数 R₀", `${r0} Ω`, digits === 4 ? "#a8f0b8" : "#ff9b75"],
    ["测量值 C · R₀", `${rMeas.toFixed(2)} Ω`, "#9be5ff"],
    ["相对偏差", `${(relErr * 100).toFixed(2)}%`, balanced ? "#a8f0b8" : "#ffcf75"],
    ["有效数字位数", `${digits} 位`, digits === 4 ? "#a8f0b8" : "#ff9b75"]
  ];
  rows.forEach(([k, v, col], idx) => {
    const yy = ry + 70 + idx * 28;
    simText(g, k, rx + 18, yy, "#b8d4c8", 12.5, "left", "500");
    simText(g, v, rx + rw - 18, yy, col, 13.5, "right", "700");
  });

  const warn = digits < 4
    ? "⚠ R₀ 不足 4 位！请调小倍率 C"
    : balanced ? "✓ 检流计指零，已达 4 位精确平衡" : "继续按反向区间逐步缩小 R₀";
  simRoundRect(g, rx + 16, ry + 224, rw - 32, 26, 6, digits < 4 ? "#472923" : "#1c4239", digits < 4 ? "#c96f55" : "#5ca87c");
  simText(g, warn, rx + rw / 2, ry + 241, digits < 4 ? "#ffb499" : "#c8f5ba", 11.5, "center", "700");
}

// ---------- 演示 02：电桥灵敏度 s 与不确定度分解 ----------
function drawSensitivitySim(g, _t, opts) {
  const w = 880, h = 330;
  simGrid(g, w, h);

  const r0 = 2402;
  const rxVal = 240.2;
  const aClass = opts.aClass ?? 0.2;
  const dR0 = opts.dR0 ?? 12;
  const sensScale = opts.sensGain ?? 1.0; // higher -> larger deflection for same dR0
  const dn = Math.min(20, (5.0 * (dR0 / 12)) * sensScale);
  const s = dn / (dR0 / r0);
  const uncInst = rxVal * (aClass / 100);
  const uncSens = rxVal * (0.2 / Math.max(1e-3, s));
  const uncTotal = uncInst + uncSens;

  simText(g, "电桥灵敏度 s = Δn / (ΔR₀/R₀) 与人眼 0.2 格分辨极限", 26, 28, "#dff0e6", 15.5);

  // Left: magnified galvanometer scale around zero
  const fx = 24, fy = 44, fw = 528, fh = 262;
  simRoundRect(g, fx, fy, fw, fh, 12, "#153238", "#426a63");

  // Linear zoomed scale strip
  const sx = fx + 34, sy = fy + 58, sw = fw - 68, sh = 74;
  simRoundRect(g, sx, sy, sw, sh, 8, "#f3f5ec", "#6d887e");
  const zeroX = sx + sw * 0.25;
  const pxPerDiv = (sw * 0.68) / 10;

  // ±0.2 div eye resolution band
  g.fillStyle = "rgba(216, 106, 58, 0.22)";
  g.fillRect(zeroX - 0.2 * pxPerDiv, sy + 2, 0.4 * pxPerDiv, sh - 4);
  simText(g, "±0.2格分辨带", zeroX, sy - 8, "#ffba8c", 11.5, "center", "700");

  for (let d = -2; d <= 10; d++) {
    const x = zeroX + d * pxPerDiv;
    if (x < sx + 6 || x > sx + sw - 6) continue;
    simLine(g, x, sy + 10, x, sy + (d % 5 === 0 ? 44 : 30), d === 0 ? "#c83e37" : "#2b423c", d % 5 === 0 ? 2 : 1.2);
    if (d % 1 === 0) simText(g, String(d), x, sy + 62, d === 0 ? "#c83e37" : "#233d36", 11.5, "center", d % 5 === 0 ? "700" : "500");
  }

  // Pointer marker for Δn
  const ptrX = Math.min(sx + sw - 12, zeroX + dn * pxPerDiv);
  simLine(g, ptrX, sy + 6, ptrX, sy + sh - 6, "#1f6f54", 3.5);
  g.fillStyle = "#1f6f54";
  g.beginPath(); g.moveTo(ptrX - 6, sy + 4); g.lineTo(ptrX + 6, sy + 4); g.lineTo(ptrX, sy + 14); g.closePath(); g.fill();
  simText(g, `Δn = ${dn.toFixed(1)} 格`, ptrX, sy + sh + 20, "#a8f0b8", 12.5, "center", "700");

  // Stacked uncertainty bar comparison
  const barY = fy + 190, barW = sw;
  simText(g, "总不确定度 ΔRₓ = Rₓ·a%（仪器等级） + Rₓ·0.2/s（灵敏度分辨）", sx, barY - 12, "#d8ebe1", 12.5, "left", "600");
  simRoundRect(g, sx, barY, barW, 30, 6, "#0d2024", "#456b63");
  const maxBar = Math.max(1.2, uncTotal * 1.15);
  const wInst = (uncInst / maxBar) * barW;
  const wSens = (uncSens / maxBar) * barW;
  g.fillStyle = "#2f9473";
  g.fillRect(sx, barY, wInst, 30);
  g.fillStyle = "#e08742";
  g.fillRect(sx + wInst, barY, wSens, 30);
  simText(g, `仪器项 ${uncInst.toFixed(3)} Ω`, sx + 8, barY + 46, "#88dfb0", 11.5, "left", "600");
  simText(g, `灵敏度项 ${uncSens.toFixed(3)} Ω`, sx + Math.max(150, wInst + 8), barY + 46, "#ffb87d", 11.5, "left", "600");

  // Right: metrics card
  const rx = 568, ry = 44, rw = 288, rh = 262;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, "灵敏度实时核算（R₀ = 2402 Ω）", rx + 18, ry + 28, "#cced99", 14);
  simLine(g, rx + 18, ry + 42, rx + rw - 18, ry + 42, "#355853", 1);

  const items = [
    ["微小改变量 ΔR₀", `${dR0.toFixed(1)} Ω`, "#ffdf8e"],
    ["相对改变 ΔR₀/R₀", `${((dR0 / r0) * 100).toFixed(3)}%`, "#dcebe3"],
    ["指针偏离 Δn", `${dn.toFixed(1)} 格`, "#a8f0b8"],
    ["电桥灵敏度 s", `${s.toFixed(1)} 格`, "#9be5ff"],
    ["仪器等级项 Rₓ·a%", `${uncInst.toFixed(4)} Ω`, "#88dfb0"],
    ["分辨极限项 0.2Rₓ/s", `${uncSens.toFixed(4)} Ω`, "#ffb87d"],
    ["合成不确定度 ΔRₓ", `${uncTotal.toFixed(4)} Ω`, "#ffdf8e"]
  ];
  items.forEach(([k, v, col], idx) => {
    const yy = ry + 70 + idx * 26;
    simText(g, k, rx + 18, yy, "#b8d4c8", 12, "left", "500");
    simText(g, v, rx + rw - 18, yy, col, 13, "right", "700");
  });
}

// ---------- 演示 03：开尔文四端钮接入法与 QJ44 双臂电桥 ----------
function drawKelvinSim(g, _t, opts) {
  const w = 880, h = 330;
  simGrid(g, w, h);

  const mode = opts.wiring || "four"; // "two" or "four"
  const rLead = opts.rLead ?? 0.005; // Ω each lead + contact
  const rTrue = 0.002292; // Ω (PPT slide 20)
  const rShown = mode === "two" ? rTrue + 2 * rLead : rTrue;
  const errPct = ((rShown - rTrue) / rTrue) * 100;

  simText(g, "二端接入 vs 开尔文四端钮接入：为什么低值电阻必须用双臂电桥？", 26, 28, "#dff0e6", 15.5);

  const fx = 24, fy = 44, fw = 528, fh = 262;
  simRoundRect(g, fx, fy, fw, fh, 12, "#153238", "#426a63");

  // Metal bar Rx in center
  const bx = fx + 154, by = fy + 94, bw = 220, bh = 54;
  simRoundRect(g, bx, by, bw, bh, 8, "#2b4d42", "#ffcf75");
  simText(g, "待测铜棒 Rₓ = 0.002292 Ω", bx + bw / 2, by + 32, "#ffdf8e", 14.5, "center", "700");

  // Lead resistors r1, r2
  simLine(g, fx + 40, by + 27, bx, by + 27, "#9de3f2", 3);
  simLine(g, bx + bw, by + 27, fx + fw - 40, by + 27, "#9de3f2", 3);
  simRoundRect(g, fx + 74, by + 16, 48, 22, 4, "#4b2c25", "#ff9e80");
  simText(g, "r₁", fx + 98, by + 31, "#ffbfa8", 12, "center", "700");
  simRoundRect(g, bx + bw + 32, by + 16, 48, 22, 4, "#4b2c25", "#ff9e80");
  simText(g, "r₂", bx + bw + 56, by + 31, "#ffbfa8", 12, "center", "700");

  if (mode === "two") {
    simText(g, "接线端 A", fx + 44, by + 14, "#ff9e80", 11.5, "center", "700");
    simText(g, "接线端 B", fx + fw - 44, by + 14, "#ff9e80", 11.5, "center", "700");
    // Highlight included bracket spanning r1 + Rx + r2
    simLine(g, fx + 44, by + 84, fx + fw - 44, by + 84, "#ff8b66", 2.6);
    simLine(g, fx + 44, by + 36, fx + 44, by + 84, "#ff8b66", 2, [4, 3]);
    simLine(g, fx + fw - 44, by + 36, fx + fw - 44, by + 84, "#ff8b66", 2, [4, 3]);
    simText(g, "二端法测量范围：Rₓ + r₁ + r₂（附加电阻直接混入！）", fx + fw / 2, by + 106, "#ffb499", 12.5, "center", "700");
    simText(g, "即使 r₁ = r₂ = 0.005 Ω，误差也会高达数百个百分点", fx + fw / 2, by + 132, "#e0b3a4", 11.5, "center", "500");
  } else {
    simText(g, "C₁（电流外侧）", fx + 62, by - 12, "#9de3f2", 11.5, "center", "700");
    simText(g, "C₂（电流外侧）", fx + fw - 62, by - 12, "#9de3f2", 11.5, "center", "700");
    // Inner potential terminals P1, P2
    const p1x = bx + 36, p2x = bx + bw - 36;
    g.fillStyle = "#b9f29b";
    g.beginPath(); g.arc(p1x, by + bh, 5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(p2x, by + bh, 5, 0, Math.PI * 2); g.fill();
    simLine(g, p1x, by + bh, p1x, by + 108, "#b9f29b", 2.5);
    simLine(g, p2x, by + bh, p2x, by + 108, "#b9f29b", 2.5);
    simRoundRect(g, p1x - 20, by + 68, 40, 20, 4, "#243f35", "#9be6c0");
    simText(g, "r₁'", p1x, by + 82, "#b8f0d0", 11, "center", "700");
    simRoundRect(g, p2x - 20, by + 68, 40, 20, 4, "#243f35", "#9be6c0");
    simText(g, "r₂'", p2x, by + 82, "#b8f0d0", 11, "center", "700");
    simText(g, "P₁（电位内侧）", p1x, by + 126, "#b9f29b", 11.5, "center", "700");
    simText(g, "P₂（电位内侧）", p2x, by + 126, "#b9f29b", 11.5, "center", "700");
    simLine(g, p1x, by + 140, p2x, by + 140, "#9cf0b3", 2.5);
    simText(g, "双比率臂（R₁/R₂ = R₃/R₄）仅取 P₁–P₂ 间电压 → 消除 r₁、r₂", fx + fw / 2, by + 158, "#b9f29b", 12, "center", "700");
  }

  // Right: comparison & QJ44 readout
  const rx = 568, ry = 44, rw = 288, rh = 262;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, mode === "two" ? "二端接入结果（误差极大）" : "四端接入结果（准确测量）", rx + 18, ry + 28, mode === "two" ? "#ff9f78" : "#a8f0b8", 14);
  simLine(g, rx + 18, ry + 42, rx + rw - 18, ry + 42, "#355853", 1);

  const items = [
    ["待测铜棒真值 Rₓ", `${rTrue.toFixed(6)} Ω`, "#dcebe3"],
    ["单根附加电阻 r₁=r₂", `${rLead.toFixed(4)} Ω`, "#ffbfa8"],
    ["电桥实际测得值", `${rShown.toFixed(6)} Ω`, mode === "two" ? "#ff9f78" : "#a8f0b8"],
    ["系统相对误差", `${errPct.toFixed(1)}%`, mode === "two" ? "#ff8866" : "#a8f0b8"],
    ["QJ44 倍率 C", "0.1 (×0.1 档)", "#ffdf8e"],
    ["粗调 + 细调", "0.02 + 0.00292 Ω", "#9be5ff"],
    ["准确度 ΔRₓ = a%Rmax", "0.5%×0.011 = 0.00006 Ω", "#cced99"]
  ];
  items.forEach(([k, v, col], idx) => {
    const yy = ry + 69 + idx * 26;
    simText(g, k, rx + 18, yy, "#b8d4c8", 11.5, "left", "500");
    simText(g, v, rx + rw - 18, yy, col, 12.2, "right", "700");
  });
}
