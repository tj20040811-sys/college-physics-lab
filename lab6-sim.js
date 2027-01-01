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

// ---------- 演示 01：交变磁场探测线圈旋转找极值与线圈设计 ----------
function drawProbeRotationSim(g, angleDeg, phase, showCoilDesign) {
  const w = 880, h = 330;
  simGrid(g, w, h);
  simText(g, "均匀交变磁场中探测线圈旋转判定：U = Uₘ |cos θ|", 24, 28, "#dff0e6", 15.5);

  const fx = 22, fy = 44, fw = 456, fh = 264;
  simRoundRect(g, fx, fy, fw, fh, 10, "#0d2126", "#375a5e");

  // Alternating horizontal magnetic field lines
  const bInstant = Math.cos(phase); // -1..1
  const dir = bInstant >= 0 ? 1 : -1;
  const alpha = 0.25 + 0.58 * Math.abs(bInstant);
  for (let row = 0; row < 5; row++) {
    const yy = fy + 44 + row * 44;
    simLine(g, fx + 26, yy, fx + fw - 26, yy, `rgba(116,216,204,${alpha.toFixed(2)})`, 1.8);
    const arrowX = fx + fw / 2 + dir * 138;
    simLine(g, arrowX, yy, arrowX - dir * 10, yy - 5, `rgba(140,240,220,${alpha.toFixed(2)})`, 1.8);
    simLine(g, arrowX, yy, arrowX - dir * 10, yy + 5, `rgba(140,240,220,${alpha.toFixed(2)})`, 1.8);
  }
  simText(g, bInstant >= 0 ? "B(t) →（当前正半周）" : "← B(t)（当前负半周）", fx + fw - 16, fy + 24, "#9ee6db", 12, "right");

  const cx = fx + fw / 2, cy = fy + fh / 2 + 4;
  const rad = angleDeg * Math.PI / 180;
  const cosVal = Math.abs(Math.cos(rad));

  // Rotatable probe coil
  g.save();
  g.translate(cx, cy);
  g.rotate(rad);
  simRoundRect(g, -24, -46, 48, 92, 6, "rgba(235,176,84,0.28)", "#f2b85c");
  for (let i = -38; i <= 38; i += 8) {
    simLine(g, -20, i, 20, i, "rgba(246,196,105,0.65)", 1.3);
  }
  // Normal axis & pointing arrow
  simLine(g, 0, 0, 86, 0, "#c8f898", 3);
  simLine(g, 86, 0, 74, -7, "#c8f898", 3);
  simLine(g, 86, 0, 74, 7, "#c8f898", 3);
  simText(g, "法线箭头", 54, -12, "#c8f898", 11, "center");
  g.restore();

  // Angle arc
  g.save();
  g.beginPath();
  g.arc(cx, cy, 48, 0, rad, angleDeg < 0);
  g.strokeStyle = "#ffd97d";
  g.lineWidth = 1.6;
  g.stroke();
  g.restore();
  simText(g, `θ = ${Math.round(angleDeg)}°`, cx + 52, cy + 44, "#ffd97d", 12.5);

  if (showCoilDesign) {
    // Non-uniform probe coil cross-section inset
    const ix = fx + 12, iy = fy + fh - 98, iw = 198, ih = 86;
    simRoundRect(g, ix, iy, iw, ih, 8, "rgba(16,44,48,0.94)", "#85d0b5");
    simText(g, "非均匀探测线圈优化截面", ix + 10, iy + 18, "#c8f898", 11);
    // Outer rectangle d0 x l, inner hole d1 = d0/3
    simRoundRect(g, ix + 56, iy + 26, 62, 46, 2, "rgba(240,180,82,0.38)", "#f0b452");
    simRoundRect(g, ix + 77, iy + 26, 20, 46, 1, "#0d2126", "#9ad9cc");
    simText(g, "d₀", ix + 87, iy + 82, "#f2c879", 10.5, "center");
    simText(g, "d₁≈d₀/3", ix + 126, iy + 44, "#9ad9cc", 10);
    simText(g, "l≈0.68d₀", ix + 126, iy + 60, "#dcebe3", 10);
    simText(g, "S̄=(13/108)πd₀²", ix + 10, iy + 78, "#9ee6b2", 9.5);
  }

  // Right panel: ZE-2 mV readout + |cos θ| curve
  const rx = 496, ry = 44, rw = 362, rh = 264;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  const uMax = 65.5;
  const uCur = uMax * cosVal;

  // Digital meter
  simRoundRect(g, rx + 18, ry + 16, 198, 56, 7, "#09181b", "#466d68");
  simText(g, "ZE-2 毫伏表 (mV)", rx + 28, ry + 34, "#8fb8aa", 11);
  simText(g, `${uCur.toFixed(1)}`, rx + 166, ry + 61, "#ff6852", 26, "right", "700");
  simText(g, "mV", rx + 174, ry + 60, "#ffaa99", 13, "left");

  const statusText = cosVal > 0.985 ? "已对准极大值！即 B 方向" : cosVal < 0.08 ? "垂直零感应位置" : "继续缓慢转动寻找极大值";
  simText(g, statusText, rx + 228, ry + 42, cosVal > 0.985 ? "#c8f898" : "#ffdc8c", 11.5);
  simText(g, `|cos θ| = ${cosVal.toFixed(3)}`, rx + 228, ry + 62, "#bfe2d5", 11.5);

  // |cos θ| response curve (-180..180)
  const gx = rx + 28, gy = ry + 178, gw = rw - 52, gh = 78;
  simLine(g, gx, gy, gx + gw, gy, "#6d948a", 1.3);
  simLine(g, gx + gw / 2, gy - gh - 6, gx + gw / 2, gy + 4, "#6d948a", 1.2, [3, 3]);
  g.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = -180 + (i / 120) * 360;
    const px = gx + (i / 120) * gw;
    const py = gy - Math.abs(Math.cos(a * Math.PI / 180)) * gh;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = "#f2b85c"; g.lineWidth = 2.2; g.stroke();

  const curPx = gx + ((angleDeg + 180) / 360) * gw;
  const curPy = gy - cosVal * gh;
  g.fillStyle = "#c8f898";
  g.beginPath(); g.arc(curPx, curPy, 5.2, 0, Math.PI * 2); g.fill();
  simText(g, "U(θ) 响应曲线", gx, gy - gh - 10, "#cfe6dc", 11.5);
  simText(g, "−180°", gx, gy + 16, "#a4c4b8", 10.5, "center");
  simText(g, "−90°", gx + gw * 0.25, gy + 16, "#a4c4b8", 10.5, "center");
  simText(g, "0°", gx + gw * 0.5, gy + 16, "#c8f898", 10.5, "center");
  simText(g, "+90°", gx + gw * 0.75, gy + 16, "#a4c4b8", 10.5, "center");
  simText(g, "+180°", gx + gw, gy + 16, "#a4c4b8", 10.5, "center");

  // Live sinusoidal wave u(t)
  const wx = rx + 28, wy = ry + 232, ww = rw - 52, wh = 20;
  simLine(g, wx, wy, wx + ww, wy, "#3c605c", 1);
  g.beginPath();
  for (let i = 0; i <= 100; i++) {
    const px = wx + (i / 100) * ww;
    const py = wy - Math.sin(phase - (i / 100) * Math.PI * 4) * wh * cosVal;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = "#76e0d2"; g.lineWidth = 1.9; g.stroke();
  simText(g, "实时感应波形 u(t)", wx, wy - 20, "#9be8dc", 10.5);
}

// ---------- 演示 02：接线切换（单线圈 / 双线圈 / K2）与轴线扫描 ----------
function drawWiringAxialSim(g, xCm, wiringMode, k2Mode) {
  const w = 880, h = 330;
  simGrid(g, w, h);
  const isSingle = wiringMode === "single";
  simText(g, isSingle ? "单圆形线圈接线（U_Rs = 10 mV，测表 6-1）" : "共轴双线圈同向串联接线（U_Rs = 5 mV，测表 6-2）", 24, 28, "#dff0e6", 15.5);

  // Left: simplified ZE-1A circuit schematic
  const fx = 22, fy = 44, fw = 420, fh = 264;
  simRoundRect(g, fx, fy, fw, fh, 10, "#0d2126", "#375a5e");

  const srcX = fx + 44, srcY = fy + 92;
  // AC source circle
  g.fillStyle = "#1d3d42"; g.beginPath(); g.arc(srcX, srcY, 20, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#8fd4c6"; g.lineWidth = 2; g.stroke();
  simText(g, "AC~", srcX, srcY + 5, "#eaf8f2", 11, "center");
  simText(g, "ZE-2 输出", srcX, srcY + 34, "#a8cec3", 10, "center");

  // Posts: Coil I (1-2), Coil II (3-4), Rs (5-6), mV (7-8), Probe (9-10)
  const p = {
    1: [fx + 126, fy + 48], 2: [fx + 216, fy + 48],
    3: [fx + 256, fy + 98], 4: [fx + 346, fy + 98],
    5: [fx + 126, fy + 148], 6: [fx + 216, fy + 148],
    7: [fx + 286, fy + 198], 8: [fx + 332, fy + 198],
    9: [fx + 176, fy + 226], 10: [fx + 236, fy + 226]
  };
  // Active current loop
  if (isSingle) {
    simLine(g, srcX + 20, srcY - 8, p[1][0], p[1][1], "#7ef09d", 2.4);
    simLine(g, p[2][0], p[2][1], p[6][0], p[6][1], "#7ef09d", 2.4);
    simLine(g, p[5][0], p[5][1], srcX + 20, srcY + 8, "#7ef09d", 2.4);
  } else {
    simLine(g, srcX + 20, srcY - 8, p[1][0], p[1][1], "#7ef09d", 2.4);
    simLine(g, p[2][0], p[2][1], p[6][0], p[6][1], "#7ef09d", 2.4);
    simLine(g, p[5][0], p[5][1], p[3][0], p[3][1], "#ff9f76", 2.4);
    simLine(g, p[4][0], p[4][1], srcX + 20, srcY + 8, "#ff9f76", 2.4);
  }

  // Coil I, Coil II, Rs boxes
  simRoundRect(g, p[1][0], p[1][1] - 11, p[2][0] - p[1][0], 22, 6, "#214b46", "#88d4bc");
  simText(g, "线圈 I (500匝)", (p[1][0] + p[2][0]) / 2, p[1][1] + 4, "#e6f9f0", 11, "center");

  simRoundRect(g, p[3][0], p[3][1] - 11, p[4][0] - p[3][0], 22, 6, isSingle ? "#192d31" : "#214b46", isSingle ? "#4b6968" : "#88d4bc");
  simText(g, "线圈 II (500匝)", (p[3][0] + p[4][0]) / 2, p[3][1] + 4, isSingle ? "#6c8c8a" : "#e6f9f0", 11, "center");

  simRoundRect(g, p[5][0], p[5][1] - 11, p[6][0] - p[5][0], 22, 4, "#354944", "#c5d8b2");
  simText(g, "标准电阻 R_s", (p[5][0] + p[6][0]) / 2, p[5][1] + 4, "#eff8e6", 11, "center");

  // K2 switch routing to mV meter (7-8)
  const mvX = fx + 368, mvY = fy + 198;
  g.fillStyle = "#1d3d42"; g.beginPath(); g.arc(mvX, mvY, 18, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#f2c66d"; g.lineWidth = 2; g.stroke();
  simText(g, "mV", mvX, mvY + 5, "#ffdf95", 11.5, "center");
  simLine(g, p[8][0], p[8][1], mvX - 18, mvY, "#f2c66d", 2);
  if (k2Mode === "rs") {
    simLine(g, p[5][0], p[5][1], p[5][0], fy + 198, "#f2c66d", 2.2);
    simLine(g, p[5][0], fy + 198, p[7][0], p[7][1], "#f2c66d", 2.2);
    simText(g, "K₂ → 5-6（监测 R_s 电流）", fx + 14, fy + fh - 12, "#ffdf95", 11.5);
  } else {
    simLine(g, p[9][0], p[9][1], p[7][0], p[7][1], "#ff9f76", 2.2);
    simLine(g, p[10][0], p[10][1], p[8][0], p[8][1], "#ff9f76", 2.2);
    simText(g, "K₂ → 9-10（测量探测线圈 U_m）", fx + 14, fy + fh - 12, "#ffaa80", 11.5);
  }
  simRoundRect(g, p[9][0] - 10, p[9][1] - 10, p[10][0] - p[9][0] + 20, 20, 5, "#3e3722", "#f2b85c");
  simText(g, "探测线圈", (p[9][0] + p[10][0]) / 2, p[9][1] + 4, "#ffe2a6", 10.5, "center");

  // Draw binding posts
  Object.entries(p).forEach(([num, [px, py]]) => {
    const isRed = ["1", "3", "5", "7", "9"].includes(num);
    g.fillStyle = isRed ? "#d94f3d" : "#242c2a";
    g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 1; g.stroke();
    simText(g, num, px, py - 10, "#dcebe3", 10, "center");
  });

  // Right: axial B_m - x curve + live readout
  const rx = 460, ry = 44, rw = 398, rh = 264;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  const gx = rx + 46, gy = ry + 186, gw = rw - 72, gh = 116;
  const I = isSingle ? 0.010 : 0.005;
  const b0 = calcBmCalc1e5(0, 500, 0.100, I);
  const bCur = calcBmCalc1e5(xCm, 500, 0.100, I);
  const uCurMv = (bCur * 1e-5 * 6100 * 0.012 * 0.012 / PROBE_COEFF) * 1e3;

  simText(g, isSingle ? "单线圈轴线 Bₘ(x) 曲线" : "当前位置探测读数", rx + 18, ry + 26, "#dcebe3", 13.5);
  simLine(g, gx, gy, gx + gw, gy, "#6d948a", 1.3);
  simLine(g, gx, gy, gx, gy - gh, "#6d948a", 1.3);

  g.beginPath();
  for (let i = 0; i <= 90; i++) {
    const xx = i * 0.1;
    const bb = calcBmCalc1e5(xx, 500, 0.100, I);
    const px = gx + (xx / 9) * gw;
    const py = gy - (bb / Math.max(4.6, b0 * 1.05)) * gh;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = "#76e0d2"; g.lineWidth = 2.4; g.stroke();

  const curX = gx + (xCm / 9) * gw;
  const curY = gy - (bCur / Math.max(4.6, b0 * 1.05)) * gh;
  simLine(g, curX, gy, curX, curY, "#ffdc8c", 1.4, [3, 3]);
  g.fillStyle = "#ff9f76";
  g.beginPath(); g.arc(curX, curY, 5.5, 0, Math.PI * 2); g.fill();
  simText(g, `x = ${xCm.toFixed(1)} cm`, gx + gw / 2, gy + 20, "#b8d5c9", 11.5, "center");
  simText(g, "0", gx, gy + 16, "#9abcb0", 10, "center");
  simText(g, "9 cm", gx + gw, gy + 16, "#9abcb0", 10, "center");

  // Meter readout box
  simRoundRect(g, rx + 18, ry + 212, rw - 36, 38, 7, "#09181b", "#466d68");
  const meterStr = k2Mode === "rs"
    ? `K₂=5-6 取样电压：U_Rs = ${(isSingle ? 10.0 : 5.0).toFixed(1)} mV  (I = ${(I * 1000).toFixed(1)} mA)`
    : `K₂=9-10 探测读数：U_m ≈ ${uCurMv.toFixed(1)} mV  →  B_m ≈ ${bCur.toFixed(3)}×10⁻⁵ T`;
  simText(g, meterStr, rx + rw / 2, ry + 236, k2Mode === "rs" ? "#ffdc8c" : "#c8f898", 12, "center");
}

// ---------- 演示 03：亥姆霍兹线圈间距效应与均匀磁场平台 ----------
function drawHelmholtzSim(g, spacingRatio) {
  const w = 880, h = 330;
  simGrid(g, w, h);
  simText(g, `共轴双线圈磁场叠加：间距 d = ${spacingRatio.toFixed(2)} R`, 24, 28, "#dff0e6", 15.5);

  const fx = 22, fy = 44, fw = 548, fh = 264;
  simRoundRect(g, fx, fy, fw, fh, 10, "#0d2126", "#375a5e");

  const gx = fx + 44, gy = fy + fh - 38, gw = fw - 72, gh = fh - 74;
  const xMin = -1.4, xMax = 1.4; // in units of R
  const d = spacingRatio;
  const single = x => 0.5 / Math.pow(1 + x * x, 1.5);
  const b1 = x => single(x + d / 2);
  const b2 = x => single(x - d / 2);
  const bTot = x => b1(x) + b2(x);
  const bMid = bTot(0);
  const bO = bTot(-d / 2);
  const bQ = bTot(0.25);

  // Measure width of ±2.0% uniform region around P (x=0)
  let uHalf = 0;
  for (let x = 0; x <= 1.2; x += 0.01) {
    if (Math.abs(bTot(x) - bMid) / bMid <= 0.02) uHalf = x;
    else break;
  }

  const maxY = Math.max(1.05, bTot(0) * 1.16, bO * 1.16);
  const sx = x => gx + ((x - xMin) / (xMax - xMin)) * gw;
  const sy = y => gy - (y / maxY) * gh;

  // Highlight uniform ±2.0% zone around P
  if (uHalf > 0.01) {
    const ux1 = sx(-uHalf), ux2 = sx(uHalf);
    g.fillStyle = "rgba(154,230,152,0.16)";
    g.fillRect(ux1, fy + 26, ux2 - ux1, gy - (fy + 26));
  }

  // Axes & coil planes
  simLine(g, gx, gy, gx + gw, gy, "#6d948a", 1.3);
  simLine(g, sx(-d / 2), fy + 26, sx(-d / 2), gy, "#7da5c4", 1.4, [4, 4]);
  simLine(g, sx(d / 2), fy + 26, sx(d / 2), gy, "#7da5c4", 1.4, [4, 4]);
  simLine(g, sx(0), fy + 26, sx(0), gy, "rgba(255,220,140,0.45)", 1.2, [3, 3]);

  // Draw B1, B2 dashed and B_total solid
  const plotCurve = (fn, col, width, dash) => {
    g.save(); g.beginPath(); g.setLineDash(dash);
    for (let i = 0; i <= 140; i++) {
      const x = xMin + (i / 140) * (xMax - xMin);
      const px = sx(x), py = sy(fn(x));
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.strokeStyle = col; g.lineWidth = width; g.stroke(); g.restore();
  };
  plotCurve(b1, "#f2b26b", 1.8, [6, 4]);
  plotCurve(b2, "#7abdf0", 1.8, [6, 4]);
  plotCurve(bTot, "#9ef0a2", 2.8, []);

  // Key markers O1, Q1, P, Q2, O2
  const marks = [["O₁", -d / 2, bO, "#d8e6f0"], ["Q₁", -0.25, bQ, "#ffd982"], ["P", 0, bMid, "#c8f898"], ["Q₂", 0.25, bQ, "#ffd982"], ["O₂", d / 2, bO, "#d8e6f0"]];
  marks.forEach(([lbl, xv, yv, col]) => {
    const px = sx(xv), py = sy(yv);
    g.fillStyle = col; g.beginPath(); g.arc(px, py, 4.2, 0, Math.PI * 2); g.fill();
    simText(g, lbl, px, gy + 18, col, 11, "center");
  });
  simText(g, "x / R", gx + gw, gy + 32, "#9abcb0", 10.5, "right");
  simText(g, "B / (μ₀N₀I/R)", gx - 6, fy + 22, "#b8d5c9", 10.5, "left");

  // Right telemetry panel
  const rx = 588, ry = 44, rw = 270, rh = 264;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  const isHelm = Math.abs(d - 1.0) <= 0.04;
  const verdict = isHelm ? "亥姆霍兹条件（最平坦！）" : d < 1.0 ? "间距过近（中间单峰隆起）" : "间距过远（中间凹陷双峰）";
  simText(g, verdict, rx + 16, ry + 28, isHelm ? "#c8f898" : "#ffba76", 13);
  simLine(g, rx + 16, ry + 42, rx + rw - 16, ry + 42, "#355853", 1);

  const items = [
    ["中心系数 B_P", bMid.toFixed(3) + " μ₀N₀I/R", "#c8f898"],
    ["Q₁/Q₂ (±R/4)", bQ.toFixed(3) + " μ₀N₀I/R", "#ffd982"],
    ["圆心 O₁/O₂", bO.toFixed(3) + " μ₀N₀I/R", "#a6e4ff"],
    ["±2.0% 均匀区", `±${uHalf.toFixed(2)} R (${(uHalf * 20).toFixed(1)} cm)`, "#9ef0a2"]
  ];
  items.forEach(([k, v, c], idx) => {
    const yy = ry + 74 + idx * 34;
    simText(g, k, rx + 16, yy, "#b8d4c8", 12, "left", "500");
    simText(g, v, rx + rw - 16, yy, c, 12.5, "right", "700");
  });

  simText(g, "标准 d = R 时：B_P=0.716，B_Q=0.712，", rx + 16, ry + 218, "#9fc4b6", 10.5);
  simText(g, "B_O=0.677（与课件第 10–11 页一致）", rx + 16, ry + 236, "#9fc4b6", 10.5);
}
