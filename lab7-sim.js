"use strict";

function sLine(g, x1, y1, x2, y2, color, width = 2, dash = []) {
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

function sRoundRect(g, x, y, w, h, r, fill, stroke) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}

function sText(g, text, x, y, color = "#e8f3eb", size = 14, align = "left", weight = "600") {
  g.fillStyle = color;
  g.font = `${weight} ${size}px system-ui,"Microsoft YaHei",sans-serif`;
  g.textAlign = align;
  g.fillText(text, x, y);
}

function sBg(g, w, h) {
  g.fillStyle = "#10272d";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(180,220,200,0.06)";
  g.lineWidth = 1;
  for (let x = 40; x < w; x += 40) sLine(g, x, 0, x, h, g.strokeStyle, 1);
  for (let y = 40; y < h; y += 40) sLine(g, 0, y, w, y, g.strokeStyle, 1);
}

function drawReticleView(g, cx, cy, r, crossOffsetY, opts = {}) {
  const { blurPx = 0, parallaxX = 0, crossOffsetX = 0, label = "" } = opts;
  g.save();
  // Outer housing
  g.beginPath();
  g.arc(cx, cy, r + 5, 0, Math.PI * 2);
  g.fillStyle = "#192d30";
  g.fill();
  g.strokeStyle = "#527c73";
  g.lineWidth = 2;
  g.stroke();

  // Warm pink-mauve illuminated eyepiece field (matching real BJUT photo)
  const fieldGrad = g.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  fieldGrad.addColorStop(0, "#cfa2a9");
  fieldGrad.addColorStop(0.75, "#9c6d75");
  fieldGrad.addColorStop(1, "#3d262b");
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fillStyle = fieldGrad;
  g.fill();
  g.clip();

  // Lower illuminated green prism window
  const winW = r * 0.56, winH = r * 0.44;
  const winX = cx - winW / 2, winY = cy + r * 0.34;
  sRoundRect(g, winX, winY, winW, winH, 3, "#14341d", "#0e1d14");
  const slitGrad = g.createLinearGradient(0, winY, 0, winY + winH);
  slitGrad.addColorStop(0, "#1eff72");
  slitGrad.addColorStop(0.45, "#0d7533");
  slitGrad.addColorStop(1, "#85ffb1");
  g.fillStyle = slitGrad;
  g.fillRect(winX + 4, winY + 4, winW - 8, winH - 8);
  // Black translucent slit cross inside window
  sLine(g, cx, winY + 4, cx, winY + winH - 4, "#0d2614", 2);
  sLine(g, winX + 4, winY + winH * 0.5, winX + winW - 4, winY + winH * 0.5, "#0d2614", 2);

  // Reticle black crosslines (upper cross at cy - r*0.42)
  const upperY = cy - r * 0.42;
  const lowerY = cy + r * 0.12;
  sLine(g, cx, cy - r, cx, winY - 2, "rgba(25,18,22,0.75)", 1.3);
  sLine(g, cx - r, upperY, cx + r, upperY, "rgba(25,18,22,0.8)", 1.5);
  sLine(g, cx - r, lowerY, cx + r, lowerY, "rgba(25,18,22,0.5)", 1.1);
  // Vertical graduation ticks near center
  for (let k = -5; k <= 5; k++) {
    const ty = upperY + k * (r * 0.085);
    if (ty < cy - r + 6 || ty > winY - 4) continue;
    const hw = k % 5 === 0 ? 11 : 5.5;
    sLine(g, cx - hw, ty, cx + hw, ty, "rgba(25,18,22,0.65)", 1);
  }

  // Reflected glowing green small cross
  const gx = cx + crossOffsetX + parallaxX;
  const gy = upperY + crossOffsetY;
  g.save();
  g.strokeStyle = "#5cff9e";
  g.shadowColor = "#38ff8c";
  g.shadowBlur = blurPx > 0.5 ? 10 + blurPx * 2 : 6;
  g.lineWidth = 2.4 + blurPx * 0.5;
  g.globalAlpha = Math.max(0.35, 1 - blurPx * 0.06);
  const arm = r * 0.19;
  sLine(g, gx - arm, gy, gx + arm, gy, g.strokeStyle, g.lineWidth);
  sLine(g, gx, gy - arm, gx, gy + arm, g.strokeStyle, g.lineWidth);
  g.restore();

  g.restore();
  if (label) sText(g, label, cx, cy + r + 22, "#cfe6db", 12.5, "center", "600");
}

// ---------- 演示 01：阿贝式自准直望远镜调焦与“各调 1/2 法” ----------
function drawAbbeHalfSim(g, t, opts = {}) {
  const {
    focusOffset = 0, // -10..10 (0 = sharp, no parallax)
    eyeShake = false,
    face = 1,        // 1 or 2 (rotated 180°)
    alpha = 1.6,     // telescope tilt (units: reticle ticks)
    beta = -2.2      // mirror tilt (units: reticle ticks)
  } = opts;
  const w = 880, h = 330;
  sBg(g, w, h);

  sText(g, "阿贝式自准直望远镜调焦（视差法）与双面镜“各调 1/2 法”", 26, 28, "#dff0e6", 15);

  // Left: side-view optical diagram
  sRoundRect(g, 24, 46, 510, 258, 10, "#0e2226", "#375a5e");
  sText(g, "光路侧视示意（望远镜仰角 α，镜面倾角 β）", 40, 68, "#a6e4ff", 12.5);

  const axisY = 176;
  const pivotX = 190;
  // Horizontal reference line (perpendicular to spindle axis)
  sLine(g, 42, axisY, 512, axisY, "rgba(170,220,200,0.3)", 1.2, [5, 4]);
  sText(g, "转轴垂直基准线", 46, axisY - 8, "#7da398", 10.5, "left", "500");

  // Telescope body tilted by alpha
  const telRad = -alpha * 0.032;
  g.save();
  g.translate(pivotX, axisY);
  g.rotate(telRad);
  // Reticle shift simulates objective focus offset
  const retX = -78 + focusOffset * 1.4;
  sRoundRect(g, -132, -22, 186, 44, 5, "#1f3c42", "#8bb2a9");
  // Eyepiece
  sRoundRect(g, -148, -14, 20, 28, 3, "#2a5159", "#a4cbc2");
  // Reticle plate
  sLine(g, retX, -19, retX, 19, "#f5d78e", 2.2);
  // Objective lens
  g.beginPath();
  g.ellipse(48, 0, 6, 19, 0, 0, Math.PI * 2);
  g.fillStyle = "rgba(130,215,240,0.45)";
  g.fill();
  g.strokeStyle = "#8cd9f0";
  g.lineWidth = 1.6;
  g.stroke();
  // Little bulb below reticle
  g.beginPath();
  g.arc(retX, 28, 6, 0, Math.PI * 2);
  g.fillStyle = "#5cff9e";
  g.fill();
  sText(g, "目镜", -138, -28, "#d4ece2", 11, "center", "500");
  sText(g, "分划板", retX, -28, "#ffdc8c", 11, "center", "500");
  sText(g, "物镜", 48, -28, "#8cd9f0", 11, "center", "500");
  g.restore();

  // Platform + double-sided mirror at x = 435
  const platX = 435;
  const effBeta = face === 1 ? beta : -beta;
  const mirRad = -effBeta * 0.032;
  // Spindle
  sRoundRect(g, platX - 18, axisY + 58, 36, 46, 4, "#243d42", "#628680");
  sRoundRect(g, platX - 58, axisY + 46, 116, 14, 3, "#2c4c50", "#82a89f");
  sText(g, `载物台 · 第 ${face} 面`, platX, axisY + 84, "#dcebe3", 11.5, "center");
  sText(g, `转轴`, platX + 26, axisY + 100, "#8eb4a9", 10.5, "left", "500");

  g.save();
  g.translate(platX, axisY + 46);
  g.rotate(mirRad);
  sRoundRect(g, -6, -96, 12, 96, 2, "#628c96", "#c4ebf0");
  g.restore();
  sText(g, "双面反射镜", platX, axisY - 62, "#c4ebf0", 11.5, "center");

  // Outgoing & returning ray visual
  const rawOffset = 2 * (alpha + effBeta); // reticle vertical offset in ticks
  const rayStartX = pivotX + Math.cos(telRad) * 52;
  const rayStartY = axisY + Math.sin(telRad) * 52;
  const mirHitY = axisY + Math.sin(telRad) * (platX - pivotX);
  const retRayY = Math.max(82, Math.min(246, mirHitY - rawOffset * 5.2));
  sLine(g, rayStartX, rayStartY, platX - 4, mirHitY, "#5cff9e", 2.2);
  sLine(g, platX - 4, mirHitY, rayStartX, retRayY, "#ffd46b", 2, [5, 3]);

  // Status readout at bottom of left panel
  const aligned = Math.abs(alpha) < 0.25 && Math.abs(beta) < 0.25;
  const statusColor = aligned ? "#6cffad" : "#ffbe73";
  sText(g, `α = ${alpha.toFixed(1)} 格 | β = ${beta.toFixed(1)} 格 | 当前面偏移 = ${rawOffset >= 0 ? "+" : ""}${rawOffset.toFixed(1)} 格`, 40, 274, "#d6ece0", 12.2);
  sText(g, aligned ? "✓ 望远镜主光轴已垂直于转轴（两面绿十字均重合）" : "提示：先在当前面调平台或望远镜对准，再转 180° 用各调 1/2 法", 40, 294, statusColor, 12);

  // Right: eyepiece reticle view
  const eyeX = 684, eyeY = 160, eyeR = 96;
  const shakeShift = eyeShake ? Math.sin(t * Math.PI * 10) * (focusOffset * 2.2) : 0;
  const blur = Math.abs(focusOffset) * 0.55;
  const pxOffset = Math.max(-eyeR * 0.5, Math.min(eyeR * 0.5, -rawOffset * 7.2));
  drawReticleView(g, eyeX, eyeY, eyeR, pxOffset, {
    blurPx: blur,
    parallaxX: shakeShift,
    label: `目镜视场 · 第 ${face} 面`
  });

  // Mini badges right side
  const fText = Math.abs(focusOffset) < 0.8 ? "调焦准确（无视差）" : `物镜离焦 ${focusOffset.toFixed(1)}（有视差）`;
  sText(g, fText, eyeX, 304, Math.abs(focusOffset) < 0.8 ? "#6cffad" : "#ffae6b", 12, "center");
  const cText = Math.abs(rawOffset) < 0.4 ? "✓ 已与上方交点重合" : `偏离交点 ${Math.abs(rawOffset).toFixed(1)} 格`;
  sText(g, cText, eyeX, 54, Math.abs(rawOffset) < 0.4 ? "#6cffad" : "#ffdc8c", 12.5, "center");
}

// ---------- 演示 02：三棱镜放置与主截面调平（D1/D2/D3 解耦） ----------
function drawPrismLevelSim(g, t, opts = {}) {
  const {
    activeFace = "AB", // "AB" or "AC"
    d3 = 2.0,          // affects AB tilt exclusively
    d2 = -1.8,         // affects AC tilt exclusively
    showOrth = true
  } = opts;
  const w = 880, h = 330;
  sBg(g, w, h);

  sText(g, "三棱镜主截面与分光计转轴垂直调节（D₂、D₃ 螺钉正交解耦）", 26, 28, "#dff0e6", 15);

  // Left: top-down platform view
  sRoundRect(g, 24, 46, 486, 260, 10, "#0e2226", "#375a5e");
  const pcx = 266, pcy = 180, pr = 96;

  // Brass circular platform
  g.beginPath();
  g.arc(pcx, pcy, pr, 0, Math.PI * 2);
  g.fillStyle = "#263632";
  g.fill();
  g.strokeStyle = "#9d8d5e";
  g.lineWidth = 2.5;
  g.stroke();
  for (const cr of [72, 48, 24]) {
    g.beginPath();
    g.arc(pcx, pcy, cr, 0, Math.PI * 2);
    g.strokeStyle = "rgba(180,165,110,0.35)";
    g.lineWidth = 1;
    g.stroke();
  }

  // Screws D1, D2, D3 matching BJUT PPT Slide 12 & 20 geometry
  const screws = [
    { id: "D₁", x: pcx, y: pcy - 76, color: "#9ec4ba" },
    { id: "D₂", x: pcx - 66, y: pcy + 38, color: activeFace === "AC" ? "#ffdc6b" : "#9ec4ba" },
    { id: "D₃", x: pcx + 66, y: pcy + 38, color: activeFace === "AB" ? "#ffdc6b" : "#9ec4ba" }
  ];
  // Orthogonal hinge lines (D1-D2 is ⊥ AC; D1-D3 is ⊥ AB; D2-D3 is ∥ BC)
  if (showOrth) {
    sLine(g, screws[0].x, screws[0].y, screws[1].x, screws[1].y, "#ff7b6b", 1.8, [6, 4]);
    sLine(g, screws[0].x, screws[0].y, screws[2].x, screws[2].y, "#6bc8ff", 1.8, [6, 4]);
    sLine(g, screws[1].x, screws[1].y, screws[2].x, screws[2].y, "rgba(255,200,120,0.5)", 1.3, [4, 4]);
  }

  // Equilateral prism ABC
  const A = [pcx, pcy - 58];
  const B = [pcx - 52, pcy + 30];
  const C = [pcx + 52, pcy + 30];
  g.beginPath();
  g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.closePath();
  g.fillStyle = "rgba(180,235,245,0.22)";
  g.fill();
  g.strokeStyle = "#dcebe3";
  g.lineWidth = 2;
  g.stroke();

  // Frosted base BC (red thick line matching PPT Slide 12)
  sLine(g, B[0], B[1], C[0], C[1], "#c8463e", 5);
  // Active reflecting face highlight
  if (activeFace === "AB") sLine(g, A[0], A[1], B[0], B[1], "#5cff9e", 4);
  else sLine(g, A[0], A[1], C[0], C[1], "#5cff9e", 4);

  // Vertices labels
  sText(g, "A", A[0], A[1] - 10, "#ffffff", 13, "center", "700");
  sText(g, "B", B[0] - 14, B[1] + 5, "#ffffff", 13, "center", "700");
  sText(g, "C", C[0] + 14, C[1] + 5, "#ffffff", 13, "center", "700");
  sText(g, "毛面 BC", pcx, B[1] + 18, "#f09992", 11, "center", "600");

  // Draw screw circles
  screws.forEach(sc => {
    g.beginPath();
    g.arc(sc.x, sc.y, 11, 0, Math.PI * 2);
    g.fillStyle = "#1b3336";
    g.fill();
    g.strokeStyle = sc.color;
    g.lineWidth = 2.4;
    g.stroke();
    sText(g, sc.id, sc.x, sc.y + 4, sc.color, 10.5, "center", "700");
  });

  // Telescope arrow pointing at AB or AC
  if (activeFace === "AB") {
    sLine(g, pcx - 165, pcy - 72, pcx - 32, pcy - 16, "#5cff9e", 2.5);
    sText(g, "望远镜正对 AB 面", pcx - 165, pcy - 82, "#5cff9e", 11.5, "left");
    sText(g, "→ 调 D₃", pcx - 165, pcy - 54, "#ffdc6b", 11.5, "left");
  } else {
    sLine(g, pcx + 165, pcy - 72, pcx + 32, pcy - 16, "#5cff9e", 2.5);
    sText(g, "望远镜正对 AC 面", pcx + 165, pcy - 82, "#5cff9e", 11.5, "right");
    sText(g, "调 D₂ ←", pcx + 165, pcy - 54, "#ffdc6b", 11.5, "right");
  }

  // Locked badge for telescope tilt screw
  sRoundRect(g, 38, 258, 232, 34, 6, "#3a2525", "#c85b52");
  sText(g, "🔒 望远镜仰角顶丝已锁定，禁止再调！", 154, 279, "#ffd3ce", 11.5, "center", "700");

  const okAB = Math.abs(d3) < 0.25;
  const okAC = Math.abs(d2) < 0.25;
  sText(g, `AB面(D₃): ${okAB ? "✓已平" : d3.toFixed(1) + "格"}`, 296, 272, okAB ? "#6cffad" : "#ffbe73", 12, "left");
  sText(g, `AC面(D₂): ${okAC ? "✓已平" : d2.toFixed(1) + "格"}`, 400, 272, okAC ? "#6cffad" : "#ffbe73", 12, "left");
  if (okAB && okAC) {
    sText(g, "✓ 主截面已垂直于转轴，可开始测顶角 A！", 390, 294, "#6cffad", 11.5, "center", "700");
  } else {
    sText(g, "红虚线 D₁D₂ ∥ AB（调 D₃ 对 AC 无影响）", 390, 294, "#a9c7bc", 10.5, "center", "500");
  }

  // Right: eyepiece view for active face
  const activeErr = activeFace === "AB" ? d3 : d2;
  const eyeX = 684, eyeY = 162, eyeR = 96;
  drawReticleView(g, eyeX, eyeY, eyeR, activeErr * 11, {
    label: `目镜视场 · 观察 ${activeFace} 面反射`
  });
  sText(g,
    Math.abs(activeErr) < 0.25 ? `✓ ${activeFace} 面十字像已对准上方交点` : `调节 ${activeFace === "AB" ? "D₃" : "D₂"} 螺钉消除偏离`,
    eyeX, 54, Math.abs(activeErr) < 0.25 ? "#6cffad" : "#ffdc8c", 12.5, "center"
  );
  void t;
}

// ---------- 演示 03：1' 角游标读数与跨零点计算 ----------
function drawVernierReadSim(g, t, opts = {}) {
  const { totalMin = 22 * 60 + 39, zeroCross = false } = opts;
  const w = 880, h = 330;
  sBg(g, w, h);

  const normMin = ((Math.round(totalMin) % (360 * 60)) + (360 * 60)) % (360 * 60);
  const degMain = Math.floor(normMin / 30) * 0.5;
  const mainWholeDeg = Math.floor(degMain);
  const mainHalfMin = Math.round((degMain - mainWholeDeg) * 60); // 0 or 30
  const vernMin = normMin - Math.floor(normMin / 30) * 30;       // 0..29
  const v2Min = (normMin + 180 * 60) % (360 * 60);

  sText(g, "分光计 1' 角游标读数放大演示（主盘最小格 = 30'，游标 30 格）", 26, 28, "#dff0e6", 15);

  // Scale box
  const sx = 32, sy = 48, sw = 816, sh = 148;
  sRoundRect(g, sx, sy, sw, sh, 10, "#14272b", "#4f746b");
  // Metallic plate background
  sRoundRect(g, sx + 18, sy + 14, sw - 36, 120, 8, "#cfd5d2", "#5d6864");
  const pxPerHalfDeg = 22; // 1' = 22/30 px? No, use exact vernier geometry: 30 vernier div = 29 main half-deg!
  const stepMain = 22;
  const stepVern = (29 * stepMain) / 30;
  const zeroX = sx + 220;
  const splitY = sy + 76;

  // Vernier scale (top half)
  for (let v = 0; v <= 30; v++) {
    const vx = zeroX + v * stepVern;
    const isMajor = v % 10 === 0;
    const isMid = v % 5 === 0 && !isMajor;
    const len = isMajor ? 24 : (isMid ? 17 : 12);
    const isMatch = v === vernMin;
    sLine(g, vx, splitY - 1, vx, splitY - len, isMatch ? "#c83228" : "#1c2421", isMatch ? 2.6 : (isMajor ? 1.8 : 1.1));
    if (isMajor) sText(g, String(v), vx, splitY - 29, isMatch ? "#c83228" : "#1c2421", 12, "center", "700");
  }
  sText(g, "游标 1'", zeroX + 15 * stepVern, sy + 30, "#2b3834", 12, "center", "700");

  // Dividing line
  sLine(g, sx + 18, splitY, sx + sw - 18, splitY, "#1b211f", 1.8);

  // Main scale (bottom half): show surrounding half-degree ticks
  const leftMainHalf = Math.floor(normMin / 30);
  const offsetMain = (vernMin / 30) * stepMain; // 0 line of vernier is offsetMain to the right of leftMainHalf
  for (let k = -8; k <= 38; k++) {
    const tickHalf = leftMainHalf + k;
    const mx = zeroX - offsetMain + k * stepMain;
    if (mx < sx + 24 || mx > sx + sw - 24) continue;
    const wrapHalf = ((tickHalf % 720) + 720) % 720;
    const isDeg10 = wrapHalf % 20 === 0;
    const isDeg5 = wrapHalf % 10 === 0 && !isDeg10;
    const isDeg1 = wrapHalf % 2 === 0;
    const len = isDeg10 ? 28 : (isDeg5 ? 21 : (isDeg1 ? 15 : 10));
    const isBaseTick = k === 0;
    sLine(g, mx, splitY + 1, mx, splitY + len, isBaseTick ? "#1261b5" : "#1c2421", isBaseTick ? 2.6 : (isDeg10 ? 2 : 1.1));
    if (isDeg10) {
      sText(g, `${wrapHalf / 2}`, mx, splitY + 46, "#1b2622", 12.5, "center", "700");
    }
  }

  // Highlight match arrow
  const matchX = zeroX + vernMin * stepVern;
  sLine(g, matchX, splitY - 40, matchX, splitY + 12, "rgba(200,50,40,0.45)", 1.6, [3, 2]);
  sText(g, `对齐 ${vernMin}'`, matchX, sy + 27, "#c83228", 11, "center", "700");
  // Highlight main reading arrow left of 0
  const baseTickX = zeroX - offsetMain;
  sText(g, `${mainWholeDeg}°${mainHalfMin}'`, baseTickX, sy + 130, "#1261b5", 11.5, "center", "700");

  // Bottom readout cards
  sRoundRect(g, 32, 210, 396, 98, 10, "#143137", "#4f746b");
  sText(g, "读数分解（当前游标 I）", 48, 232, "#cfe8dc", 13);
  sText(g, `主盘 0 线左侧读数：${mainWholeDeg}° ${mainHalfMin}'`, 48, 258, "#8be0ff", 13.5);
  sText(g, `游标对齐刻线读数：${vernMin}'`, 48, 280, "#ffbe99", 13.5);
  sText(g, `总读数 = ${mainWholeDeg}° ${mainHalfMin + vernMin}'（游标 II ≈ ${formatDms(v2Min, 0)}）`, 48, 300, "#6cffad", 13.5, "left", "700");

  sRoundRect(g, 444, 210, 404, 98, 10, "#143137", zeroCross ? "#d69445" : "#4f746b");
  if (zeroCross) {
    sText(g, "跨 0°/360° 零点计算示例", 460, 232, "#ffdc8c", 13.5, "left", "700");
    sText(g, "AB 面 θⅠ = 350° 12'　→　AC 面 θ'Ⅰ = 110° 14'", 460, 257, "#dcebe3", 13);
    sText(g, "直接相减：|θ − θ'| = 239° 58' (> 180°！)", 460, 279, "#ff9f87", 12.8);
    sText(g, "跨零修正：φⅠ = 360° − 239° 58' = 120° 2'", 460, 300, "#6cffad", 13, "left", "700");
  } else {
    sText(g, "角度换算与防错提醒", 460, 232, "#cfe8dc", 13.5);
    sText(g, "1° = 60'　　1' = 60\"（60 进制，切勿按 100 进制相减！）", 460, 258, "#ffdc8c", 12.8);
    sText(g, "双游标相隔 180°，取 φ = (φⅠ + φⅡ)/2 消偏心差", 460, 280, "#a6e4ff", 12.8);
    sText(g, "若跨过 0° 零点，应将较小读数加 360° 后再作差", 460, 300, "#c8e0d6", 12.5);
  }
  void t;
}
