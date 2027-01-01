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

function simBg(g, w, h) {
  g.fillStyle = "#10272d";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(180,220,200,0.06)";
  g.lineWidth = 1;
  for (let x = 40; x < w; x += 40) simLine(g, x, 0, x, h, g.strokeStyle, 1);
  for (let y = 40; y < h; y += 40) simLine(g, 0, y, w, y, g.strokeStyle, 1);
}

function drawCrtGrid(g, x, y, w, h, cols = 10, rows = 8) {
  const grad = g.createRadialGradient(x + w / 2, y + h / 2, 16, x + w / 2, y + h / 2, w * 0.65);
  grad.addColorStop(0, "#123c34");
  grad.addColorStop(1, "#091e1d");
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, 10);
  g.fillStyle = grad;
  g.fill();
  g.strokeStyle = "#48706a";
  g.lineWidth = 2;
  g.stroke();
  g.clip();

  for (let i = 1; i < cols; i++) {
    const gx = x + (w * i) / cols;
    simLine(g, gx, y, gx, y + h, i === cols / 2 ? "rgba(165,245,195,0.34)" : "rgba(165,245,195,0.14)", i === cols / 2 ? 1.2 : 0.8);
  }
  for (let j = 1; j < rows; j++) {
    const gy = y + (h * j) / rows;
    simLine(g, x, gy, x + w, gy, j === rows / 2 ? "rgba(165,245,195,0.34)" : "rgba(165,245,195,0.14)", j === rows / 2 ? 1.2 : 0.8);
  }
  // Sub-ticks along center axes (5 subdivisions per major div)
  const midY = y + h / 2, midX = x + w / 2;
  for (let k = 0; k <= cols * 5; k++) {
    const tx = x + (w * k) / (cols * 5);
    simLine(g, tx, midY - 3, tx, midY + 3, "rgba(165,245,195,0.28)", 0.8);
  }
  for (let k = 0; k <= rows * 5; k++) {
    const ty = y + (h * k) / (rows * 5);
    simLine(g, midX - 3, ty, midX + 3, ty, "rgba(165,245,195,0.28)", 0.8);
  }
  g.restore();
}

// ---------- 演示 01：正弦波与锯齿波扫描合成及同步 ----------
function drawSweepSyncSim(g, t, ratio = 3.0, triggerOn = true) {
  const w = 880, h = 330;
  simBg(g, w, h);

  const isInt = Math.abs(ratio - Math.round(ratio)) < 0.03;
  const locked = triggerOn && isInt;
  const driftPhase = locked ? 0 : t * Math.PI * 6 * (ratio - Math.round(ratio) || 0.35);

  simText(g, "示波器显示正弦波原理：Y 轴正弦信号 + X 轴锯齿波扫描", 26, 28, "#dff0e6", 15);

  // Left top: Uy(t)
  const lx = 26, lw = 285, uyY = 48, boxH = 112;
  simRoundRect(g, lx, uyY, lw, boxH, 8, "#0d2226", "#375a5e");
  simText(g, "CH1 / Y 输入：被测正弦电压 uᵧ(t)", lx + 12, uyY + 20, "#a6e4ff", 12);
  const uyMid = uyY + 66;
  simLine(g, lx + 14, uyMid, lx + lw - 14, uyMid, "rgba(180,220,200,0.25)", 1);
  g.beginPath();
  for (let i = 0; i <= 140; i++) {
    const u = i / 140;
    const px = lx + 14 + u * (lw - 28);
    const py = uyMid - Math.sin(u * ratio * Math.PI * 2 + driftPhase) * 28;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = "#79d8ff";
  g.lineWidth = 2;
  g.stroke();

  // Left bottom: Ux(t) sawtooth
  const uxY = 176;
  simRoundRect(g, lx, uxY, lw, boxH, 8, "#0d2226", "#375a5e");
  simText(g, "扫描发生器 / X 输入：锯齿波 uₓ(t)", lx + 12, uxY + 20, "#ffdc8c", 12);
  const uxBot = uxY + 94, uxTop = uxY + 38;
  simLine(g, lx + 14, (uxBot + uxTop) / 2, lx + lw - 14, (uxBot + uxTop) / 2, "rgba(180,220,200,0.25)", 1);
  g.beginPath();
  const teeth = 2;
  for (let k = 0; k < teeth; k++) {
    const x0 = lx + 14 + (k / teeth) * (lw - 28);
    const x1 = lx + 14 + ((k + 0.92) / teeth) * (lw - 28);
    const x2 = lx + 14 + ((k + 1) / teeth) * (lw - 28);
    if (k === 0) g.moveTo(x0, uxBot); else g.lineTo(x0, uxBot);
    g.lineTo(x1, uxTop);
    g.lineTo(x2, uxBot);
  }
  g.strokeStyle = "#ffcb6b";
  g.lineWidth = 2;
  g.stroke();

  // Cursor marker on left charts
  const beamU = (t * 2) % 1;
  const cursorX = lx + 14 + beamU * (lw - 28);
  simLine(g, cursorX, uyY + 28, cursorX, uyY + boxH - 8, "rgba(108,255,173,0.45)", 1.3, [3, 3]);
  simLine(g, cursorX, uxY + 28, cursorX, uxY + boxH - 8, "rgba(108,255,173,0.45)", 1.3, [3, 3]);

  // Right: CRT screen (10 x 8 grid)
  const sx = 342, sy = 48, sw = 360, sh = 240;
  drawCrtGrid(g, sx, sy, sw, sh, 10, 8);

  // Previous ghost trace if unlocked
  if (!locked) {
    for (let ghost = 1; ghost <= 2; ghost++) {
      g.beginPath();
      const gPhase = driftPhase - ghost * 0.55;
      for (let i = 0; i <= 200; i++) {
        const u = i / 200;
        const px = sx + u * sw;
        const py = sy + sh / 2 - Math.sin(u * ratio * Math.PI * 2 + gPhase) * (sh * 0.28);
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.strokeStyle = `rgba(108,255,173,${0.26 - ghost * 0.08})`;
      g.lineWidth = 1.6;
      g.stroke();
    }
  }

  // Active phosphor trace
  g.save();
  g.beginPath();
  for (let i = 0; i <= 240; i++) {
    const u = i / 240;
    const px = sx + u * sw;
    const py = sy + sh / 2 - Math.sin(u * ratio * Math.PI * 2 + driftPhase) * (sh * 0.28);
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = "#6cffad";
  g.lineWidth = 2.6;
  g.shadowColor = "rgba(108,255,173,0.75)";
  g.shadowBlur = 7;
  g.stroke();

  // Moving electron spot
  const bx = sx + beamU * sw;
  const bySpot = sy + sh / 2 - Math.sin(beamU * ratio * Math.PI * 2 + driftPhase) * (sh * 0.28);
  g.fillStyle = "#e8fff0";
  g.beginPath();
  g.arc(bx, bySpot, 4.5, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Telemetry panel
  const rx = 716, ry = 48, rw = 140, rh = 240;
  simRoundRect(g, rx, ry, rw, rh, 10, "#143137", "#4f746b");
  simText(g, "同步状态", rx + 14, ry + 26, "#cfe8dc", 13);
  simText(g, locked ? "已锁定" : (isInt ? "未触发" : "失步漂移"), rx + 14, ry + 54, locked ? "#6cffad" : "#ffae6b", 15, "left", "700");
  simLine(g, rx + 14, ry + 70, rx + rw - 14, ry + 70, "#355853", 1);
  simText(g, "Tₓ / Tᵧ 比值", rx + 14, ry + 96, "#b4d1c4", 12, "left", "500");
  simText(g, ratio.toFixed(2), rx + 14, ry + 120, "#ffdc8c", 16, "left", "700");
  simText(g, "触发开关", rx + 14, ry + 150, "#b4d1c4", 12, "left", "500");
  simText(g, triggerOn ? "AUTO 已同步" : "关闭触发", rx + 14, ry + 172, triggerOn ? "#9be5b0" : "#ff9b87", 12.5);
  simText(g, "屏显完整周期", rx + 14, ry + 202, "#b4d1c4", 12, "left", "500");
  simText(g, `${ratio.toFixed(2)} 个`, rx + 14, ry + 224, "#a6e4ff", 13.5, "left", "700");
}

// ---------- 演示 02：CS-4125 测量电压与周期 ----------
function drawMeasureScopeSim(g, t, vDiv = 1, tDivMs = 0.2, probe = 1, calOk = true) {
  const w = 880, h = 330;
  simBg(g, w, h);

  // Underlying fixed test signal: U_P-P = 5.0 V, f = 1000 Hz (T = 1.0 ms)
  const sigUpp = 5.0; // V
  const sigFreq = 1000; // Hz
  const sigPeriodMs = 1000 / sigFreq; // 1.0 ms

  // Displayed divisions (if probe is x10, scope sees sigUpp / 10)
  const seenUpp = sigUpp / probe;
  const uncalFactor = calOk ? 1.0 : 0.72;
  const yDivPP = (seenUpp / vDiv) * uncalFactor;
  const xDivPeriod = (sigPeriodMs / tDivMs) * (calOk ? 1.0 : 0.85);

  simText(g, "CS-4125 面板读数演练（待测信号：U_P-P = 5.00 V，f = 1000 Hz）", 26, 28, "#dff0e6", 15);

  const sx = 30, sy = 48, sw = 480, sh = 248;
  drawCrtGrid(g, sx, sy, sw, sh, 10, 8);
  const pxPerDivX = sw / 10;
  const pxPerDivY = sh / 8;
  const midY = sy + sh / 2;

  // Clip waveform inside CRT
  g.save();
  g.beginPath();
  g.roundRect(sx, sy, sw, sh, 10);
  g.clip();

  const ampPx = (yDivPP / 2) * pxPerDivY;
  g.beginPath();
  for (let i = 0; i <= 320; i++) {
    const u = i / 320;
    const xDivPos = u * 10;
    const phase = (xDivPos / xDivPeriod) * Math.PI * 2;
    const py = midY - Math.sin(phase) * ampPx;
    const px = sx + u * sw;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = calOk ? "#6cffad" : "#ffd26a";
  g.lineWidth = 2.6;
  g.shadowColor = calOk ? "rgba(108,255,173,0.75)" : "rgba(255,210,106,0.6)";
  g.shadowBlur = 6;
  g.stroke();
  g.restore();

  // Measurement cursors for Y_P-P and X period
  const peakY = Math.max(sy + 8, midY - ampPx);
  const troughY = Math.min(sy + sh - 8, midY + ampPx);
  simLine(g, sx + 14, peakY, sx + sw - 14, peakY, "rgba(255,220,140,0.65)", 1.2, [4, 4]);
  simLine(g, sx + 14, troughY, sx + sw - 14, troughY, "rgba(255,220,140,0.65)", 1.2, [4, 4]);
  simLine(g, sx + 22, peakY, sx + 22, troughY, "#ffdc8c", 1.8);
  simText(g, `Y_P-P = ${yDivPP.toFixed(2)} 格`, sx + 30, peakY + 14, "#ffdc8c", 11.5);

  const periodPx = Math.min(sw - 30, xDivPeriod * pxPerDivX);
  const xStart = sx + (xDivPeriod * pxPerDivX) * 0.25;
  const xEnd = xStart + periodPx;
  if (xEnd <= sx + sw - 6 && periodPx >= 24) {
    simLine(g, xStart, midY - 20, xStart, midY + 20, "rgba(130,220,255,0.7)", 1.3, [3, 3]);
    simLine(g, xEnd, midY - 20, xEnd, midY + 20, "rgba(130,220,255,0.7)", 1.3, [3, 3]);
    simLine(g, xStart, midY - 12, xEnd, midY - 12, "#8be0ff", 1.8);
    simText(g, `X = ${xDivPeriod.toFixed(2)} 格`, (xStart + xEnd) / 2, midY - 18, "#8be0ff", 11.5, "center");
  }

  // Right telemetry panel
  const rx = 532, ry = 48, rw = 322, rh = 248;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", calOk ? "#4f746b" : "#b87a3d");
  simText(g, calOk ? "读数计算面板（CAL 已校准）" : "⚠ 微调未旋至 CAL 校准位！", rx + 18, ry + 28, calOk ? "#9be5b0" : "#ffbe73", 13.5);
  simLine(g, rx + 18, ry + 42, rx + rw - 18, ry + 42, "#355853", 1);

  const calcUpp = yDivPP * vDiv * probe;
  const calcUrms = calcUpp / (2 * Math.SQRT2);
  const calcTms = xDivPeriod * tDivMs;
  const rows = [
    ["VOLTS / DIV", `${vDiv} V/格`, "#dcebe3"],
    ["探头衰减因子", `×${probe}`, "#a6e4ff"],
    ["Y_P-P（垂直格数）", `${yDivPP.toFixed(2)} 格`, "#ffdc8c"],
    ["U_P-P（峰–峰值）", `${calcUpp.toFixed(2)} V`, "#6cffad"],
    ["U_测 = U_P-P / 2√2", `${calcUrms.toFixed(3)} V`, "#6cffad"],
    ["TIME / DIV", `${tDivMs >= 1 ? tDivMs + " ms" : (tDivMs * 1000).toFixed(0) + " μs"}/格`, "#dcebe3"],
    ["T_测 = TIME/DIV × X", `${calcTms.toFixed(3)} ms`, "#8be0ff"]
  ];
  rows.forEach(([k, v, col], idx) => {
    const yy = ry + 70 + idx * 24;
    simText(g, k, rx + 18, yy, "#b8d4c8", 12, "left", "500");
    simText(g, v, rx + rw - 18, yy, col, 13, "right", "700");
  });
}

// ---------- 演示 03：X-Y 模式与李萨如图形测频 ----------
function drawLissajousSim(g, t, fy = 100, fx = 200, phaseDeg = 0, showLines = true, drift = false) {
  const w = 880, h = 330;
  simBg(g, w, h);

  simText(g, drift ? "李萨如失稳演示：频差 Δf 引起的动态旋转椭圆" : "X–Y 模式：李萨如图形合成与交点计数测频", 26, 28, "#dff0e6", 15);

  // Determine simplified ratio for display
  const effFy = drift ? fx + 0.4 : fy;
  const gVal = gcd(Math.round(fy), Math.round(fx));
  const p = Math.round(fy) / gVal;
  const q = Math.round(fx) / gVal;
  const basePhi = ((phaseDeg * Math.PI) / 180);
  const phi = drift ? basePhi + t * Math.PI * 8 : basePhi;

  // CRT screen centered-left
  const sx = 34, sy = 48, sw = 400, sh = 248;
  drawCrtGrid(g, sx, sy, sw, sh, 10, 8);
  const cx = sx + sw / 2, cy = sy + sh / 2;
  const ax = sw * 0.34, ay = sh * 0.36;

  // Plot curve
  const samples = drift ? 180 : Math.max(360, 120 * Math.max(p, q));
  const periodT = drift ? 1 / fx : (p ? q / fx : 0.01);
  g.save();
  g.beginPath();
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const th = u * Math.PI * 2;
    const px = cx + ax * Math.sin((drift ? 1 : q) * th);
    const py = cy - ay * Math.sin((drift ? 1 : p) * th + phi);
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = "#6cffad";
  g.lineWidth = 2.6;
  g.shadowColor = "rgba(108,255,173,0.75)";
  g.shadowBlur = 7;
  g.stroke();

  // Moving spot
  const st = (t * 2.5) % 1;
  const stTh = st * Math.PI * 2;
  const spotX = cx + ax * Math.sin((drift ? 1 : q) * stTh);
  const spotY = cy - ay * Math.sin((drift ? 1 : p) * stTh + phi);
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(spotX, spotY, 4.5, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Overlay reference tangent/counting lines when stable
  if (showLines && !drift) {
    const hLineY = cy - ay * 0.42;
    const vLineX = cx + ax * 0.25;
    simLine(g, sx + 12, hLineY, sx + sw - 12, hLineY, "#ff9f70", 1.5, [6, 4]);
    simLine(g, vLineX, sy + 12, vLineX, sy + sh - 12, "#8be0ff", 1.5, [6, 4]);
    simText(g, `水平线 → 数 Nₓ`, sx + sw - 14, hLineY - 7, "#ffbe99", 11.5, "right");
    simText(g, `竖直线 → 数 Nᵧ`, vLineX + 6, sy + 20, "#a8e6ff", 11.5, "left");
  }

  // Right telemetry panel
  const rx = 466, ry = 48, rw = 386, rh = 248;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, "参数读数与频率比验证", rx + 20, ry + 28, "#cfe8dc", 14);
  simLine(g, rx + 20, ry + 42, rx + rw - 20, ry + 42, "#355853", 1);

  if (drift) {
    simText(g, "当前状态：两信号存在微小频差 Δf", rx + 20, ry + 74, "#ffbe73", 14, "left", "700");
    simText(g, `fₓ = ${fx.toFixed(1)} Hz，fᵧ ≈ ${effFy.toFixed(1)} Hz`, rx + 20, ry + 104, "#e6f5eb", 13.5);
    simText(g, `Δf = |fᵧ − fₓ| = 0.4 Hz`, rx + 20, ry + 134, "#ffdc8c", 14, "left", "700");
    simText(g, "相位差 Δφ(t) = 2π(fᵧ − fₓ)t 连续变化，", rx + 20, ry + 170, "#bfd9cd", 12.5, "left", "500");
    simText(g, "椭圆在斜直线 → 椭圆 → 圆 → 反向斜线间", rx + 20, ry + 192, "#bfd9cd", 12.5, "left", "500");
    simText(g, "周期性演变，变化快慢正比于频差 Δf！", rx + 20, ry + 214, "#9be5b0", 13, "left", "700");
  } else {
    const nxCnt = 2 * p;
    const nyCnt = 2 * q;
    const calcFx = fy * (nyCnt / nxCnt);
    const items = [
      ["Y 通道信号频率 fᵧ", `${fy} Hz`, "#a6e4ff"],
      ["X 通道未知频率 fₓ", `${fx} Hz`, "#dcebe3"],
      ["最简频率比 fᵧ : fₓ", `${p} : ${q}`, "#ffdc8c"],
      ["典型最大交点 Nₓ / Nᵧ", `Nₓ = ${nxCnt}，Nᵧ = ${nyCnt}`, "#ffbe99"],
      ["反推 fₓ = fᵧ · (Nᵧ / Nₓ)", `${calcFx.toFixed(1)} Hz`, "#6cffad"],
      ["当前相位差 Δφ", `${phaseDeg}°`, "#dcebe3"]
    ];
    items.forEach(([k, v, col], idx) => {
      const yy = ry + 72 + idx * 27;
      simText(g, k, rx + 20, yy, "#b8d4c8", 12.5, "left", "500");
      simText(g, v, rx + rw - 20, yy, col, 13.5, "right", "700");
    });
  }
  void periodT;
}
