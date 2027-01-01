"use strict";

function simLine(g, x1, y1, x2, y2, color, width = 2) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

function simText(g, text, x, y, color = "#d7ece2", size = 14, align = "left") {
  g.save();
  g.fillStyle = color;
  g.font = size + "px system-ui,'Microsoft YaHei',sans-serif";
  g.textAlign = align;
  g.fillText(text, x, y);
  g.restore();
}

function simRoundRect(g, x, y, w, h, r, fill, stroke) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}

function simGrid(g, w, h) {
  g.clearRect(0, 0, w, h);
  for (let x = 0; x < w; x += 40) simLine(g, x, 0, x, h, "#1b353b", 1);
  for (let y = 0; y < h; y += 40) simLine(g, 0, y, w, y, "#1b353b", 1);
}

// ---------- 演示 01：50 分度游标卡尺 ----------
function drawCaliperSim(g, posMm, animProgress = 0) {
  const w = 880, h = 330;
  simGrid(g, w, h);

  // Snap to nearest 0.02 mm division
  const snapped = Math.max(0, Math.min(40, Math.round(posMm / 0.02) * 0.02));
  const intMm = Math.floor(snapped + 1e-9);
  const k = Math.round((snapped - intMm) / 0.02); // 0..49
  const safeInt = k === 50 ? intMm + 1 : intMm;
  const safeK = k === 50 ? 0 : k;
  const reading = safeInt + safeK * 0.02;

  simText(g, "50 分度游标卡尺（分度值 0.02 mm · 不估读）", 26, 28, "#dff0e6", 16);
  simText(g, "读数 = 主尺整数 + 对齐格数 k × 0.02 mm", 854, 28, "#ffdc8c", 13, "right");

  // Main scale viewport: show 0 to 88 mm nicely scaled
  const sx = 34, sy = 64, sw = 812, mainH = 44, vernH = 52;
  const pxPerMm = 9.0; // 50 vernier ticks * 0.98 mm = 49 mm -> 441 px
  const windowStart = Math.max(0, Math.min(38, safeInt - 6));
  const mapX = mm => sx + (mm - windowStart) * pxPerMm;

  // Main scale bar
  simRoundRect(g, sx, sy, sw, mainH, 4, "#e3dfd0", "#557067");
  g.save();
  g.beginPath();
  g.rect(sx, sy, sw, mainH + vernH + 8);
  g.clip();

  const mmMin = Math.floor(windowStart) - 1;
  const mmMax = Math.ceil(windowStart + sw / pxPerMm) + 1;
  for (let mm = mmMin; mm <= mmMax; mm++) {
    if (mm < 0) continue;
    const tx = mapX(mm);
    const isTen = mm % 10 === 0;
    const isFive = mm % 5 === 0;
    const tickH = isTen ? 20 : isFive ? 14 : 9;
    simLine(g, tx, sy + mainH - tickH, tx, sy + mainH, mm === safeInt ? "#c83e37" : "#223630", mm === safeInt ? 2.4 : isFive ? 1.5 : 1);
    if (isTen) {
      simText(g, String(mm / 10), tx, sy + 18, "#223630", 13, "center");
    }
  }
  simText(g, "cm", sx + 12, sy + 18, "#4b625a", 11);

  // Vernier slider bar (50 divisions = 49 mm)
  const vLeftMm = reading;
  const vX = mapX(vLeftMm - 1.2);
  const vW = 51.6 * pxPerMm;
  const vY = sy + mainH;
  simRoundRect(g, vX, vY, vW, vernH, 3, "#d5d8c8", "#4d675f");

  for (let i = 0; i <= 50; i++) {
    const tickMm = vLeftMm + i * 0.98;
    const tx = mapX(tickMm);
    const isCoincide = i === safeK;
    const isTen = i % 10 === 0;
    const isFive = i % 5 === 0;
    const tickH = isTen ? 20 : isFive ? 14 : 9;
    simLine(
      g, tx, vY, tx, vY + tickH,
      isCoincide ? "#c83e37" : i === 0 ? "#18624b" : "#223630",
      isCoincide ? 2.5 : isFive ? 1.4 : 0.9
    );
    if (isTen) {
      const lbl = i === 50 ? "50" : String(i);
      simText(g, lbl, tx, vY + 35, isCoincide ? "#c83e37" : "#223630", 11.5, "center");
    }
  }

  // Highlight zero line arrow & coinciding line marker
  const zeroX = mapX(reading);
  simLine(g, zeroX, sy + mainH - 2, zeroX, vY + vernH - 2, "#18624b", 1.8);
  const coinX = mapX(reading + safeK * 0.98);
  simLine(g, coinX, sy + mainH - 24, coinX, vY + 24, "rgba(200,62,55,0.85)", 2);
  g.beginPath();
  g.arc(coinX, sy + mainH, 4.5, 0, Math.PI * 2);
  g.fillStyle = "#c83e37";
  g.fill();

  // Indicator triangle below integer tick on main scale
  const intX = mapX(safeInt);
  g.beginPath();
  g.moveTo(intX, sy + mainH - 24);
  g.lineTo(intX - 4, sy + mainH - 31);
  g.lineTo(intX + 4, sy + mainH - 31);
  g.closePath();
  g.fillStyle = "#c83e37";
  g.fill();

  g.restore();

  // Labels below bar
  simText(g, `▲ 游标零线左侧主尺读数：${safeInt} mm`, 34, 182, "#ff9f8e", 13);
  simText(g, `● 对齐刻线：第 ${safeK} 格（与主尺 ${safeInt + safeK} mm 线重合）`, 315, 182, "#ffd98a", 13);

  // Bottom-left: Magnified coincidence loupe
  const lx = 34, ly = 198, lw = 382, lh = 112;
  simRoundRect(g, lx, ly, lw, lh, 10, "#143137", "#4f746b");
  simText(g, `放大镜 · 第 ${safeK} 格对齐细节`, lx + 14, ly + 22, "#c6dfd4", 13);
  const loupeCx = lx + lw / 2;
  const loupePx = 28; // zoomed spacing
  const loupeMidY = ly + 66;
  simRoundRect(g, lx + 16, ly + 32, lw - 32, 66, 6, "#e8e5d6", "#4b645c");
  g.save();
  g.beginPath();
  g.rect(lx + 16, ly + 32, lw - 32, 66);
  g.clip();
  for (let d = -5; d <= 5; d++) {
    const mTick = safeInt + safeK + d;
    if (mTick >= 0) {
      const mx = loupeCx + d * loupePx;
      simLine(g, mx, ly + 34, mx, loupeMidY, d === 0 ? "#c83e37" : "#243934", d === 0 ? 2.6 : 1.4);
      if (d % 2 === 0 || d === 0) simText(g, String(mTick), mx, ly + 46, d === 0 ? "#c83e37" : "#405850", 10.5, "center");
    }
    const vIdx = safeK + d;
    if (vIdx >= 0 && vIdx <= 50) {
      const vx = loupeCx + d * 0.98 * loupePx;
      simLine(g, vx, loupeMidY, vx, ly + 88, d === 0 ? "#c83e37" : "#243934", d === 0 ? 2.6 : 1.4);
      if (vIdx % 5 === 0 || d === 0) simText(g, String(vIdx), vx, ly + 96, d === 0 ? "#c83e37" : "#405850", 10, "center");
    }
  }
  simLine(g, lx + 16, loupeMidY, lx + lw - 16, loupeMidY, "#3c544d", 1.2);
  g.restore();

  // Bottom-right: Digital breakdown card
  const rx = 434, ry = 198, rw = 412, rh = 112;
  simRoundRect(g, rx, ry, rw, rh, 10, "#143137", "#4f746b");
  simText(g, "游标卡尺读数分解", rx + 18, ry + 24, "#b8d4c8", 13);
  simText(g, `${reading.toFixed(2)} mm`, rx + 18, ry + 64, "#f2d682", 34);
  simText(g, `= ${(reading / 10).toFixed(3)} cm`, rx + 210, ry + 60, "#9be5b0", 18);
  simText(
    g,
    `主尺 ${safeInt} mm  +  第 ${safeK} 格 × 0.02 mm  =  ${safeInt} + ${(safeK * 0.02).toFixed(2)} mm`,
    rx + 18, ry + 92, "#d8ebe2", 13.5
  );
  if (animProgress > 0 && animProgress < 100) {
    simText(g, "提示：也可拖动上方尺面或用下方滑块自由练习", rx + rw - 14, ry + 24, "#97b8ac", 11.5, "right");
  }
}

// ---------- 演示 02：螺旋测微器（千分尺） ----------
function drawMicrometerSim(g, posMm, animProgress = 0, zeroOffsetMm = 0.008) {
  const w = 880, h = 330;
  simGrid(g, w, h);

  const reading = Math.max(0, Math.min(12, Math.round(posMm * 1000) / 1000));
  const halfStep = Math.floor(reading * 2 + 1e-7); // number of 0.5 mm marks visible
  const sleeveMm = halfStep * 0.5;
  const thimbleMm = Math.max(0, reading - sleeveMm); // 0 .. 0.499
  const thimbleDiv = thimbleMm / 0.01; // 0 .. 49.9
  const corrected = reading - zeroOffsetMm;

  simText(g, "螺旋测微器 / 千分尺（螺距 0.5 mm · 分度值 0.01 mm · 估读 0.001 mm）", 26, 28, "#dff0e6", 16);
  simText(g, `示例零点 d₀ = ${zeroOffsetMm >= 0 ? "+" : ""}${zeroOffsetMm.toFixed(3)} mm`, 854, 28, "#ffdc8c", 13, "right");

  // Fixed sleeve (left body)
  const sx = 54, sy = 96, sw = 320, sh = 110;
  const baseY = sy + sh / 2;
  const sleeveGrad = g.createLinearGradient(0, sy, 0, sy + sh);
  sleeveGrad.addColorStop(0, "#a8b2ae");
  sleeveGrad.addColorStop(0.45, "#ecefe8");
  sleeveGrad.addColorStop(1, "#89948f");
  g.fillStyle = sleeveGrad;
  g.fillRect(sx, sy, sw, sh);
  g.strokeStyle = "#485952";
  g.lineWidth = 1.6;
  g.strokeRect(sx, sy, sw, sh);

  // Horizontal datum line on sleeve
  simLine(g, sx + 12, baseY, sx + sw, baseY, "#1e2e29", 2.2);

  // Sleeve tick marks (0 to 12 mm)
  const mmStartX = sx + 30;
  const pxPerMm = 23.5;
  const edgeX = mmStartX + reading * pxPerMm;
  for (let m = 0; m <= 12; m++) {
    const tx = mmStartX + m * pxPerMm;
    if (tx > edgeX + 2) break;
    const isFive = m % 5 === 0;
    simLine(g, tx, baseY, tx, baseY - (isFive ? 24 : 16), "#1f2e29", isFive ? 2 : 1.2);
    if (isFive) simText(g, String(m), tx, baseY - 30, "#1d2c27", 13, "center");
  }
  for (let m = 0; m < 12; m++) {
    const hx = mmStartX + (m + 0.5) * pxPerMm;
    if (hx > edgeX + 2) break;
    simLine(g, hx, baseY, hx, baseY + 18, "#1f2e29", 1.3);
  }
  // Highlight last exposed half-mm mark
  const lastExposedX = mmStartX + sleeveMm * pxPerMm;
  simLine(g, lastExposedX, baseY - 12, lastExposedX, baseY + 14, "#c83e37", 2.2);

  // Rotating thimble edge (right side)
  const tx0 = Math.min(sx + sw - 4, edgeX);
  const tw = 128, th = 148, ty = baseY - th / 2;
  const thimGrad = g.createLinearGradient(0, ty, 0, ty + th);
  thimGrad.addColorStop(0, "#6d7873");
  thimGrad.addColorStop(0.5, "#f0f2eb");
  thimGrad.addColorStop(1, "#5c6662");
  g.fillStyle = thimGrad;
  g.beginPath();
  g.moveTo(tx0, ty + 18);
  g.lineTo(tx0 + 28, ty);
  g.lineTo(tx0 + tw, ty);
  g.lineTo(tx0 + tw, ty + th);
  g.lineTo(tx0 + 28, ty + th);
  g.lineTo(tx0, ty + th - 18);
  g.closePath();
  g.fill();
  g.strokeStyle = "#3f4f49";
  g.lineWidth = 1.6;
  g.stroke();

  // Thimble scale ticks clipped to thimble body
  g.save();
  g.beginPath();
  g.rect(tx0, ty + 4, tw - 4, th - 8);
  g.clip();
  const pxPerDiv = 7.6;
  const baseDiv = Math.round(thimbleDiv);
  for (let d = -11; d <= 11; d++) {
    const rawDiv = baseDiv + d;
    const modDiv = ((rawDiv % 50) + 50) % 50;
    const yTick = baseY - (rawDiv - thimbleDiv) * pxPerDiv;
    const isFive = modDiv % 5 === 0;
    simLine(g, tx0 + 2, yTick, tx0 + (isFive ? 34 : 20), yTick, "#1e2e29", isFive ? 1.8 : 1.1);
    if (isFive) {
      simText(g, String(modDiv), tx0 + 42, yTick + 5, "#1b2b26", 13.5);
    }
  }
  g.restore();

  // Datum extension arrow into thimble
  simLine(g, tx0 - 10, baseY, tx0 + 24, baseY, "#c83e37", 2.2);
  simText(g, "读数准线", tx0 - 4, ty - 10, "#ffae9b", 12, "right");
  simText(g, `固定套筒前沿：${sleeveMm.toFixed(1)} mm`, sx + 12, sy + sh + 26, "#cfe3d8", 13);

  // Right breakdown panel
  const rx = 528, ry = 60, rw = 326, rh = 246;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, "螺旋测微器读数分解", rx + 18, ry + 28, "#b8d4c8", 13);
  simText(g, `${reading.toFixed(3)} mm`, rx + 18, ry + 70, "#f2d682", 34);
  simLine(g, rx + 18, ry + 86, rx + rw - 18, ry + 86, "#375a56", 1.2);
  simText(g, `固定套筒（半毫米刻度）`, rx + 18, ry + 114, "#b8d4c8", 12.5);
  simText(g, `${sleeveMm.toFixed(3)} mm`, rx + rw - 18, ry + 114, "#eff8f1", 14, "right");
  simText(g, `微分筒（${thimbleDiv.toFixed(1)} 格，含估读）`, rx + 18, ry + 142, "#b8d4c8", 12.5);
  simText(g, `+ ${thimbleMm.toFixed(3)} mm`, rx + rw - 18, ry + 142, "#eff8f1", 14, "right");
  simLine(g, rx + 18, ry + 158, rx + rw - 18, ry + 158, "#375a56", 1.2);
  simText(g, `零点修正  dᵢ = d'ᵢ − d₀`, rx + 18, ry + 184, "#9be5b0", 13);
  simText(g, `${reading.toFixed(3)} − (${zeroOffsetMm.toFixed(3)}) =`, rx + 18, ry + 210, "#d7ece2", 13);
  simText(g, `${corrected.toFixed(3)} mm`, rx + rw - 18, ry + 212, "#9be5b0", 17, "right");
  simText(g, "估读到最小分度 0.01 mm 的 1/10", rx + 18, ry + 234, "#94b5a9", 11.5);
  if (animProgress > 0 && animProgress < 100) {
    simText(g, "拖动滑尺或下方滑块可自由练习估读", 54, 294, "#97b8ac", 12.5);
  }
}

// ---------- 演示 03：正负零点误差与有效数字修约 ----------
function drawZeroAndRoundingSim(g, t) {
  const w = 880, h = 330;
  simGrid(g, w, h);

  simText(g, "螺旋测微器正负零点读数与不确定度修约规则", 26, 28, "#dff0e6", 16);

  const activeNeg = t < 0.5;

  const drawZeroDial = (ox, oy, title, d0Str, divPos, isNeg, active) => {
    const bw = 248, bh = 200;
    simRoundRect(g, ox, oy, bw, bh, 10, active ? "#183c42" : "#122b30", active ? "#cced99" : "#40605b");
    simText(g, title, ox + 14, oy + 24, active ? "#cced99" : "#b8d4c8", 13.5);

    const cy = oy + 102;
    // Sleeve
    simRoundRect(g, ox + 18, cy - 34, 96, 68, 3, "#e4e3d7", "#4c625a");
    simLine(g, ox + 22, cy, ox + 114, cy, "#1b2c27", 2);
    simLine(g, ox + 48, cy, ox + 48, cy - 22, "#1b2c27", 1.8);
    simText(g, "0", ox + 48, cy - 26, "#1b2c27", 11, "center");
    simLine(g, ox + 92, cy, ox + 92, cy + 16, "#1b2c27", 1.4);

    // Thimble
    simRoundRect(g, ox + 114, cy - 52, 114, 104, 4, "#eff1ea", "#4b625a");
    g.save();
    g.beginPath();
    g.rect(ox + 114, cy - 50, 112, 100);
    g.clip();
    const pxDiv = 7.4;
    for (let d = -7; d <= 7; d++) {
      const m = ((Math.round(divPos) + d) % 50 + 50) % 50;
      const ty = cy - (Math.round(divPos) + d - divPos) * pxDiv;
      const isFive = m % 5 === 0;
      simLine(g, ox + 116, ty, ox + (isFive ? 148 : 134), ty, m === 0 ? "#18624b" : "#1f2e29", isFive ? 1.8 : 1);
      if (isFive) simText(g, String(m), ox + 154, ty + 4, m === 0 ? "#18624b" : "#22342e", 11.5);
    }
    g.restore();

    // Red datum pointer
    simLine(g, ox + 104, cy, ox + 136, cy, "#c83e37", 2.2);
    simText(g, d0Str, ox + 124, oy + 178, isNeg ? "#ff9f8e" : "#ffd98a", 15, "center");
  };

  drawZeroDial(28, 48, "(a) 负零点：0 线在准线上方", "d₀ = −0.020 mm", 48.0, true, activeNeg);
  drawZeroDial(292, 48, "(b) 正零点：0 线在准线下方", "d₀ = +0.023 mm", 2.3, false, !activeNeg);

  // Formula bar below zero dials
  simRoundRect(g, 28, 260, 512, 50, 8, "#143137", "#4d7269");
  const sampleRead = "5.737";
  if (activeNeg) {
    simText(g, `例：读数 ${sampleRead} mm，负零点 d₀ = −0.020 mm → 5.737 − (−0.020) = 5.757 mm`, 284, 290, "#ffcfbb", 13.5, "center");
  } else {
    simText(g, `例：读数 ${sampleRead} mm，正零点 d₀ = +0.023 mm → 5.737 − (+0.023) = 5.714 mm`, 284, 290, "#ffe49c", 13.5, "center");
  }

  // Right card: Rounding rules (PPT Slide 48 & 54)
  const rx = 562, ry = 48, rw = 290, rh = 262;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, "有效数字与不确定度修约", rx + 16, ry + 26, "#cced99", 14.5);
  simText(g, "① 测量值：四舍六入五凑偶", rx + 16, ry + 54, "#dff0e6", 13);
  simText(g, "   2.435 → 2.44    17.405 → 17.40", rx + 16, ry + 76, "#b7d0c5", 12.5);
  simLine(g, rx + 16, ry + 92, rx + rw - 16, ry + 92, "#355853", 1);
  simText(g, "② 不确定度：只进不舍，隔零不进", rx + 16, ry + 116, "#ffdc8c", 13);
  simText(g, "   首位 1/2/3 取 2 位；4–9 取 1 位", rx + 16, ry + 138, "#b7d0c5", 12.5);
  const examples = [
    ["0.42", "→ 0.5"],
    ["0.402", "→ 0.4（隔零不进）"],
    ["0.322", "→ 0.33"],
    ["0.3002", "→ 0.30（隔零不进）"],
    ["0.0312", "→ 0.032（小钢球）"],
    ["0.00502", "→ 0.005（小钢球 d）"]
  ];
  examples.forEach(([src, dst], idx) => {
    const yy = ry + 162 + idx * 17;
    const highlight = (activeNeg && idx === 1) || (!activeNeg && idx === 4);
    simText(g, `${src}  ${dst}`, rx + 24, yy, highlight ? "#cced99" : "#dcebe3", 12);
  });
}
