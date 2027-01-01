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

const SIM_MATERIALS = {
  steel: { name: "钢丝", E: 2.0e11, color: "#9ee6b2" },
  copper: { name: "铜丝", E: 1.0e11, color: "#f2b26b" },
  aluminum: { name: "铝丝", E: 0.7e11, color: "#8bd0f5" }
};

// ---------- 演示 01：光杠杆双反射放大原理 ----------
function drawOpticalLeverSim(g, massKg, matKey) {
  const w = 880, h = 330;
  simGrid(g, w, h);

  const mat = SIM_MATERIALS[matKey] || SIM_MATERIALS.steel;
  const L = 0.655, d = 0.000826, b = 0.0739, R = 1.40;
  const F = massKg * 9.80;
  const S = Math.PI * d * d / 4;
  const dL = (F * L) / (mat.E * S); // m
  const dLMm = dL * 1e3;
  const theta = dL / b; // rad
  const mag = (4 * R) / b;
  const dnCm = mag * dL * 100; // cm

  simText(g, "光杠杆双反射放大光路示意（角度按比例夸张显示）", 26, 28, "#dff0e6", 15.5);

  // Optical schematic frame (left side)
  const fx = 24, fy = 44, fw = 528, fh = 262;
  simRoundRect(g, fx, fy, fw, fh, 10, "#0d2126", "#375a5e");

  // Key geometry coordinates
  const wireX = 86;
  const baseY = 232;
  const dropPx = Math.min(34, dLMm * 28); // exaggerated vertical drop
  const thetaPx = (dropPx / 72); // visual tilt angle (rad)
  const pivotX = 166, pivotY = baseY;
  const mirrorH = 66;
  const mirrorCenterX = pivotX, mirrorCenterY = pivotY - mirrorH / 2 - 4;
  const auxX = 432, auxY = mirrorCenterY - 2;
  const scaleX = 192;
  const scopeX = 482, scopeY = baseY + 6;

  // Wire & chuck
  simLine(g, wireX, fy + 16, wireX, baseY - 26 + dropPx, "#c2d4cc", 2.2);
  simRoundRect(g, wireX - 16, baseY - 26 + dropPx, 32, 16, 3, "#5a7673", "#c8dcd2");
  simText(g, mat.name, wireX, fy + 34, mat.color, 11.5, "center");
  if (massKg > 0) {
    simLine(g, wireX, baseY - 10 + dropPx, wireX, baseY + 26 + Math.min(20, dropPx * 0.4), "#9bb3aa", 1.5);
    simRoundRect(g, wireX - 18, baseY + 24 + Math.min(20, dropPx * 0.4), 36, 18, 3, "#d4a44d", "#ffdf95");
    simText(g, `${massKg.toFixed(0)}kg`, wireX, baseY + 37 + Math.min(20, dropPx * 0.4), "#1d261a", 10.5, "center", "700");
  }
  if (dropPx > 2) {
    simLine(g, wireX - 30, baseY - 18, wireX - 18, baseY - 18, "#f2c66d", 1.2, [3, 2]);
    simLine(g, wireX - 30, baseY - 18 + dropPx, wireX - 18, baseY - 18 + dropPx, "#f2c66d", 1.2, [3, 2]);
    simText(g, "ΔL", wireX - 42, baseY - 14 + dropPx / 2, "#ffd982", 12, "center");
  }

  // Fixed front support pedestal
  simRoundRect(g, pivotX - 24, pivotY + 2, 48, 12, 2, "#46625f", "#8cb0a5");
  simText(g, "b", (wireX + pivotX) / 2, pivotY + 18, "#b7d9ca", 11.5, "center");
  simLine(g, wireX + 4, pivotY + 4, pivotX - 4, pivotY + 4, "#8cb0a5", 1.1, [3, 2]);

  // Tilted lever arm & optical lever mirror
  const rearX = wireX + 10, rearY = baseY + dropPx;
  simLine(g, rearX, rearY, pivotX, pivotY, "#dbece4", 3);
  simLine(g, rearX, rearY, rearX, rearY - 16, "#dbece4", 2);

  // Mirror line rotated clockwise when wire stretches down on the left
  const tilt = -thetaPx * 0.72; // visual angle tilting left-down
  const dxM = Math.sin(tilt) * (mirrorH / 2);
  const dyM = Math.cos(tilt) * (mirrorH / 2);
  // Original vertical reference
  simLine(g, mirrorCenterX, mirrorCenterY - mirrorH / 2 - 6, mirrorCenterX, mirrorCenterY + mirrorH / 2 + 4, "#5d7e79", 1.2, [4, 4]);
  // Tilted mirror
  simLine(g, mirrorCenterX - dxM, mirrorCenterY + dyM, mirrorCenterX + dxM, mirrorCenterY - dyM, "#7ee0ff", 4);
  simText(g, "光杠杆镜", mirrorCenterX - 4, mirrorCenterY - mirrorH / 2 - 14, "#9ce6ff", 11, "center");
  if (dropPx > 3) {
    simText(g, "θ", mirrorCenterX + 16, mirrorCenterY - 22, "#ffdf85", 12, "center");
  }

  // Vertical scale
  simRoundRect(g, scaleX - 6, fy + 26, 12, 186, 2, "#eceee4", "#708a82");
  for (let i = 0; i <= 10; i++) {
    const yy = fy + 204 - i * 16.5;
    simLine(g, scaleX - 6, yy, scaleX + (i % 2 === 0 ? 4 : 0), yy, "#213630", 1);
  }
  simText(g, "标尺", scaleX, fy + 19, "#dcece3", 11.5, "center");

  // Auxiliary adjustment mirror near telescope
  simLine(g, auxX, auxY - 38, auxX, auxY + 38, "#93e5c7", 4.5);
  simText(g, "调节反射镜", auxX, auxY - 46, "#9be8cb", 11, "center");

  // Telescope body
  simRoundRect(g, scopeX - 18, scopeY - 12, 54, 24, 5, "#60805c", "#b7cfa7");
  simText(g, "望远镜", scopeX + 9, scopeY - 19, "#cfe3c5", 11.5, "center");

  // Double-reflection light ray (0kg baseline dashed + current mass solid)
  const hitScale0Y = fy + 200; // n0 baseline near bottom
  const shiftPx = Math.min(132, dnCm * 14.5);
  const hitScaleY = hitScale0Y - shiftPx;

  // Baseline ray (dim dashed)
  simLine(g, scopeX - 18, scopeY, mirrorCenterX + 4, mirrorCenterY + 12, "rgba(255,220,140,0.28)", 1.3, [4, 4]);
  simLine(g, mirrorCenterX + 4, mirrorCenterY + 12, auxX - 2, auxY + 6, "rgba(255,220,140,0.28)", 1.3, [4, 4]);
  simLine(g, auxX - 2, auxY + 6, mirrorCenterX + 4, mirrorCenterY - 8, "rgba(255,220,140,0.28)", 1.3, [4, 4]);
  simLine(g, mirrorCenterX + 4, mirrorCenterY - 8, scaleX + 6, hitScale0Y, "rgba(255,220,140,0.28)", 1.3, [4, 4]);

  // Active deflected ray (total 4θ!)
  const midAuxY = auxY + 6 - shiftPx * 0.25;
  const midLev2Y = mirrorCenterY - 8 - shiftPx * 0.14;
  simLine(g, scopeX - 18, scopeY, mirrorCenterX + 4, mirrorCenterY + 12, "#ffda6b", 2.1);
  simLine(g, mirrorCenterX + 4, mirrorCenterY + 12, auxX - 2, midAuxY, "#ffda6b", 2.1);
  simLine(g, auxX - 2, midAuxY, mirrorCenterX + 4, midLev2Y, "#ff9e66", 2.2);
  simLine(g, mirrorCenterX + 4, midLev2Y, scaleX + 6, hitScaleY, "#ff9e66", 2.4);

  // Highlight scale marker n0 and n
  g.fillStyle = "#ffe699";
  g.beginPath(); g.arc(scaleX + 6, hitScale0Y, 3.3, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#ff7d4d";
  g.beginPath(); g.arc(scaleX + 6, hitScaleY, 4.2, 0, Math.PI * 2); g.fill();
  simText(g, "n₀", scaleX + 18, hitScale0Y + 4, "#e8d290", 11);
  if (shiftPx > 8) {
    simText(g, "nᵢ", scaleX + 18, hitScaleY + 4, "#ffaa80", 12, "left", "700");
    simLine(g, scaleX + 34, hitScale0Y, scaleX + 34, hitScaleY, "#cced99", 1.5);
    simText(g, "δn", scaleX + 44, (hitScale0Y + hitScaleY) / 2 + 4, "#cced99", 11.5);
  }

  // Distance R bracket
  const rY = fy + fh - 16;
  simLine(g, pivotX, rY, auxX, rY, "#9fc4b6", 1.4);
  simLine(g, pivotX, rY - 5, pivotX, rY + 5, "#9fc4b6", 1.4);
  simLine(g, auxX, rY - 5, auxX, rY + 5, "#9fc4b6", 1.4);
  simText(g, "R ≈ 140 cm（镜尺距）", (pivotX + auxX) / 2, rY - 6, "#b8d9cb", 11.5, "center");
  simText(g, "偏转 4θ", 318, mirrorCenterY - 24, "#ffaa80", 12, "center", "700");

  // Right-side telemetry panel
  const rx = 568, ry = 44, rw = 288, rh = 262;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, `${mat.name} · 实时放大读数`, rx + 18, ry + 28, mat.color, 14);
  simText(g, `m = ${massKg.toFixed(1)} kg  (F = ${F.toFixed(1)} N)`, rx + 18, ry + 54, "#eff8f1", 13.5);
  simLine(g, rx + 18, ry + 68, rx + rw - 18, ry + 68, "#355853", 1);

  const items = [
    ["材料模量 E", `${(mat.E / 1e11).toFixed(2)} × 10¹¹ Pa`, "#dcebe3"],
    ["真实伸长 ΔL", `${dLMm.toFixed(3)} mm`, "#ffdc8c"],
    ["光杠杆转角 θ", `${(theta * 1000).toFixed(2)} mrad`, "#a6e4ff"],
    ["双反射偏转 4θ", `${(4 * theta * 1000).toFixed(2)} mrad`, "#ffaa80"],
    ["放大率 4R / b", `${mag.toFixed(1)} 倍`, "#cced99"],
    ["标尺变化 δn", `${dnCm.toFixed(2)} cm`, "#cced99"]
  ];
  items.forEach(([label, val, col], idx) => {
    const yy = ry + 95 + idx * 27;
    simText(g, label, rx + 18, yy, "#b8d4c8", 12.5, "left", "500");
    simText(g, val, rx + rw - 18, yy, col, 13.5, "right", "700");
  });
}

// ---------- 演示 02：望远镜调焦消视差与视距法测 R ----------
function drawTelescopeSim(g, t, stadiaRcm) {
  const w = 880, h = 330;
  simGrid(g, w, h);

  simText(g, "望远镜目镜视场：调焦消视差与视距法测 R", 26, 28, "#dff0e6", 15.5);

  // Determine focus states from t in [0, 1]
  // 0~0.25: both blurry -> eye sharpens crosshair
  // 0.25~0.6: crosshair sharp, scale blurry -> obj sharpens scale
  // 0.6~0.8: parallax check (both crisp, slight head shift shows 0 offset)
  // 0.8~1.0: read x1, x2 stadia lines
  const crossBlur = t < 0.22 ? (1 - t / 0.22) * 3.8 : 0;
  const scaleBlur = t < 0.25 ? 5.2 : t < 0.58 ? (1 - (t - 0.25) / 0.33) * 5.2 : 0;
  const parallaxShift = t >= 0.58 && t < 0.78 ? Math.sin((t - 0.58) / 0.2 * Math.PI * 2) * 10 * (1 - (t - 0.58) / 0.2) : 0;

  // Telescope circular FOV
  const cx = 258, cy = 180, rad = 122;
  g.save();
  g.beginPath();
  g.arc(cx, cy, rad, 0, Math.PI * 2);
  g.fillStyle = "#e6ebe8";
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = "#486b66";
  g.stroke();
  g.clip();

  // Scale strip inside FOV
  const scaleCenterCm = 11.6;
  const dxCm = (stadiaRcm / 100) * 3; // x2 - x1 in cm
  const x1 = +(scaleCenterCm - dxCm / 2).toFixed(2);
  const x2 = +(scaleCenterCm + dxCm / 2).toFixed(2);
  const pxPerCm = 34;

  g.save();
  if (typeof g.filter === "string") g.filter = scaleBlur > 0.2 ? `blur(${scaleBlur.toFixed(1)}px)` : "none";
  const stripX = cx - 44 + parallaxShift;
  simRoundRect(g, stripX, cy - rad - 10, 88, rad * 2 + 20, 0, "#f5f4ec", "#8da096");
  for (let mm = 70; mm <= 165; mm++) {
    const cm = mm / 10;
    const yy = cy - (cm - scaleCenterCm) * pxPerCm;
    if (yy < cy - rad - 12 || yy > cy + rad + 12) continue;
    const isCm = mm % 10 === 0;
    const isHalf = mm % 5 === 0;
    const len = isCm ? 26 : isHalf ? 18 : 11;
    simLine(g, stripX + 44, yy, stripX + 44 + len, yy, "#283932", isCm ? 1.8 : 1);
    if (isCm) simText(g, String(cm), stripX + 74, yy + 4, "#a62e49", 12, "center", "700");
  }
  g.restore();

  // Crosshair & stadia lines
  g.save();
  if (typeof g.filter === "string") g.filter = crossBlur > 0.2 ? `blur(${crossBlur.toFixed(1)}px)` : "none";
  simLine(g, cx, cy - rad, cx, cy + rad, "#16201c", 1.2);
  simLine(g, cx - rad, cy, cx + rad, cy, "#16201c", 1.3);
  const stadiaHalfPx = (dxCm / 2) * pxPerCm;
  simLine(g, cx - 58, cy - stadiaHalfPx, cx + 58, cy - stadiaHalfPx, "#c83e37", 1.8);
  simLine(g, cx - 58, cy + stadiaHalfPx, cx + 58, cy + stadiaHalfPx, "#c83e37", 1.8);
  g.restore();

  // Vignette border
  const vg = g.createRadialGradient(cx, cy, rad * 0.65, cx, cy, rad);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(12,24,26,0.42)");
  g.fillStyle = vg;
  g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  g.restore();

  // Callout labels around FOV
  if (t >= 0.72) {
    simLine(g, cx + 58, cy - stadiaHalfPx, cx + 132, cy - stadiaHalfPx, "#ffaa80", 1.3, [3, 2]);
    simText(g, `x₂ = ${x2.toFixed(2)} cm`, cx + 138, cy - stadiaHalfPx + 4, "#ffaa80", 12.5);
    simLine(g, cx + 58, cy + stadiaHalfPx, cx + 132, cy + stadiaHalfPx, "#ffaa80", 1.3, [3, 2]);
    simText(g, `x₁ = ${x1.toFixed(2)} cm`, cx + 138, cy + stadiaHalfPx + 4, "#ffaa80", 12.5);
  }
  simText(g, `中央叉丝：${scaleCenterCm.toFixed(2)} cm`, cx, fyBottom(cy, rad), "#b8d4c8", 12, "center");

  // Right status card
  const rx = 524, ry = 54, rw = 330, rh = 248;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  const phase = t < 0.25 ? "① 调节目镜：先看清叉丝" : t < 0.58 ? "② 调节物镜：看清标尺刻度" : t < 0.78 ? "③ 消除视差：头微移像不晃" : "④ 视距法测镜尺距 R";
  simText(g, phase, rx + 18, ry + 30, "#cced99", 14.5);
  simLine(g, rx + 18, ry + 44, rx + rw - 18, ry + 44, "#355853", 1);

  simText(g, "上视距丝 x₂", rx + 18, ry + 76, "#b8d4c8", 13, "left", "500");
  simText(g, `${x2.toFixed(2)} cm`, rx + rw - 18, ry + 76, "#ffdc8c", 14, "right");
  simText(g, "下视距丝 x₁", rx + 18, ry + 104, "#b8d4c8", 13, "left", "500");
  simText(g, `${x1.toFixed(2)} cm`, rx + rw - 18, ry + 104, "#ffdc8c", 14, "right");
  simText(g, "视距差 x₂ − x₁", rx + 18, ry + 132, "#b8d4c8", 13, "left", "500");
  simText(g, `${(x2 - x1).toFixed(2)} cm`, rx + rw - 18, ry + 132, "#eff8f1", 14, "right");

  simLine(g, rx + 18, ry + 150, rx + rw - 18, ry + 150, "#355853", 1);
  simText(g, "R = (1/3)(x₂ − x₁) × 100", rx + 18, ry + 178, "#9be5b0", 13.5);
  simText(g, `${stadiaRcm.toFixed(1)} cm  (${(stadiaRcm * 10).toFixed(0)} mm)`, rx + 18, ry + 208, "#f2d682", 20);
  simText(g, "仪器误差 Δ_R = 2 cm (20 mm)", rx + 18, ry + 232, "#9cbdb0", 12, "left", "500");
}
function fyBottom(cy, rad) { return Math.min(320, cy + rad + 20); }

// ---------- 演示 03：增减砝码循环与逐差法 ----------
function drawLoadCycleSim(g, t) {
  const w = 880, h = 330;
  simGrid(g, w, h);

  simText(g, "增减砝码循环（含多加 1 kg 平衡）与逐差法配对", 26, 28, "#dff0e6", 15.5);

  // Plot area (left)
  const ox = 64, oy = 54, pw = 492, ph = 228;
  simRoundRect(g, ox - 8, oy - 8, pw + 22, ph + 44, 10, "#0d2126", "#375a5e");

  // Axes
  simLine(g, ox, oy + ph, ox + pw, oy + ph, "#9bc0b2", 1.8);
  simLine(g, ox, oy, ox, oy + ph, "#9bc0b2", 1.8);
  simText(g, "砝码质量 m / kg", ox + pw / 2, oy + ph + 30, "#c8dfd4", 12, "center");
  simText(g, "标尺读数 n", ox - 16, oy + 10, "#c8dfd4", 11.5, "right");

  const maxM = 10.5, minY = 1.4, maxY = 6.7;
  const sx = m => ox + (m / maxM) * (pw - 18) + 12;
  const sy = y => oy + ph - ((y - minY) / (maxY - minY)) * (ph - 18) - 8;

  for (let m = 0; m <= 10; m += 2) {
    simLine(g, sx(m), oy + ph, sx(m), oy + 10, "rgba(180,220,200,0.08)", 1);
    simText(g, String(m), sx(m), oy + ph + 15, "#a6c5b8", 11, "center");
  }

  const up = [1.78, 2.24, 2.69, 3.15, 3.61, 4.07, 4.53, 4.99, 5.44, 5.90];
  const dn = [1.82, 2.28, 2.75, 3.21, 3.67, 4.13, 4.57, 5.03, 5.50, 5.94];
  const avg = up.map((v, i) => (v + dn[i]) / 2);

  // Visual hysteresis slightly widened for pedagogical clarity
  const visUp = up.map(v => v - 0.14);
  const visDn = dn.map(v => v + 0.14);
  const extraPoint = { m: 10, y: 6.42 };

  // Animate progress stages: 0~0.35 loading, 0.35~0.48 extra +1kg hold, 0.48~0.78 unloading, 0.78~1.0 pairs
  const nLoad = Math.min(10, Math.floor((Math.min(0.35, t) / 0.35) * 10) + 1);
  if (t > 0.01) {
    for (let i = 0; i < nLoad - 1; i++) simLine(g, sx(i), sy(visUp[i]), sx(i + 1), sy(visUp[i + 1]), "#67b7f7", 2.2);
    for (let i = 0; i < nLoad; i++) {
      g.fillStyle = "#67b7f7";
      g.beginPath(); g.arc(sx(i), sy(visUp[i]), 3.5, 0, Math.PI * 2); g.fill();
    }
  }
  if (t >= 0.35) {
    simLine(g, sx(9), sy(visUp[9]), sx(extraPoint.m), sy(extraPoint.y), "#f6a947", 2, [4, 3]);
    g.fillStyle = "#f6a947";
    g.beginPath(); g.arc(sx(extraPoint.m), sy(extraPoint.y), 4.5, 0, Math.PI * 2); g.fill();
    simText(g, "+1kg 平衡2min", sx(extraPoint.m) - 8, sy(extraPoint.y) - 10, "#ffdc8c", 10.5, "right");
  }
  if (t >= 0.48) {
    const uFrac = Math.min(1, (t - 0.48) / 0.3);
    const stepsDown = Math.floor(uFrac * 9);
    simLine(g, sx(extraPoint.m), sy(extraPoint.y), sx(9), sy(visDn[9]), "#f29c5c", 2, [4, 3]);
    for (let i = 9; i > 9 - stepsDown; i--) {
      simLine(g, sx(i), sy(visDn[i]), sx(i - 1), sy(visDn[i - 1]), "#f29c5c", 2.2);
    }
    for (let i = 9; i >= 9 - stepsDown; i--) {
      g.fillStyle = "#f29c5c";
      g.fillRect(sx(i) - 3, sy(visDn[i]) - 3, 6, 6);
    }
  }
  if (t >= 0.78) {
    simLine(g, sx(0), sy(avg[0]), sx(9), sy(avg[9]), "#b9f29b", 2.4);
    for (let i = 0; i < 10; i++) {
      g.fillStyle = "#b9f29b";
      g.beginPath(); g.arc(sx(i), sy(avg[i]), 3.8, 0, Math.PI * 2); g.fill();
    }
    // Draw pair bracket for i=0 (0kg <-> 5kg) and i=4 (4kg <-> 9kg)
    simLine(g, sx(0), sy(avg[0]), sx(5), sy(avg[0]), "#ffdc8c", 1.3, [4, 3]);
    simLine(g, sx(5), sy(avg[0]), sx(5), sy(avg[5]), "#ffdc8c", 1.8);
    simText(g, "δn'₁", sx(5) + 18, (sy(avg[0]) + sy(avg[5])) / 2, "#ffdc8c", 11.5);
    simLine(g, sx(4), sy(avg[4]), sx(9), sy(avg[4]), "#9be5ff", 1.3, [4, 3]);
    simLine(g, sx(9), sy(avg[4]), sx(9), sy(avg[9]), "#9be5ff", 1.8);
    simText(g, "δn'₅", sx(9) + 14, (sy(avg[4]) + sy(avg[9])) / 2, "#9be5ff", 11.5);
  }

  // Right explanation card
  const rx = 584, ry = 46, rw = 272, rh = 264;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, "为什么要这样做？", rx + 16, ry + 26, "#cced99", 14.5);
  simLine(g, rx + 16, ry + 40, rx + rw - 16, ry + 40, "#355853", 1);

  simText(g, "① 增力 → 减力取平均", rx + 16, ry + 66, "#67b7f7", 13);
  simText(g, "消除弹性滞后引起的系统偏差", rx + 24, ry + 86, "#c9dfd5", 12, "left", "500");

  simText(g, "② 多加 1.000 kg 平衡 2 min", rx + 16, ry + 118, "#ffdc8c", 13);
  simText(g, "使减力起点处于稳定受力状态", rx + 24, ry + 138, "#c9dfd5", 12, "left", "500");

  simText(g, "③ 逐差法 δn'ᵢ = n̄ᵢ₊₅ − n̄ᵢ", rx + 16, ry + 170, "#b9f29b", 13);
  simText(g, "δn = (1/5) δn'̄ = 0.458 cm", rx + 24, ry + 190, "#dff0e6", 12.5);
  simText(g, "保留全部 10 组读数，不让中间项相消", rx + 24, ry + 210, "#c9dfd5", 11.5, "left", "500");

  simText(g, "（图中滞后环宽度为示意夸张）", rx + 16, ry + 246, "#8db0a3", 11, "left", "500");
}
