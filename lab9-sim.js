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

// 合成物理一致的氩原子 Ip-VG2 特性曲线（返回单位 ×10 nA）
function syntheticFHCurrent(vg2, vf = 2.3, vp = 7.5, contactV = 6.45) {
  const u0 = VG_THEORY;
  const eff = vg2 - contactV;
  if (eff <= 0.5) return Math.max(0, 0.08 * Math.max(0, vg2 / 10));
  const emitGain = Math.exp((vf - 2.3) * 1.15);
  const vpFactor = Math.max(0.35, Math.min(1.4, 1.32 - 0.045 * vp));
  const env = 0.24 * Math.pow(Math.max(0, vg2), 1.20) * emitGain * vpFactor;
  const mod = (eff % u0) / u0;
  const wave = 0.52 + 0.48 * Math.cos(2 * Math.PI * (mod - 0.02));
  const valleyDepth = Math.min(0.88, 0.42 + 0.052 * vp);
  const modulation = (1 - valleyDepth) + valleyDepth * Math.pow(wave, 1.35);
  const turnOn = 1 / (1 + Math.exp(-(vg2 - (contactV + 5.5)) / 2.2));
  return Math.max(0, env * modulation * turnOn);
}

// ---------- 演示 01：电子–氩原子碰撞与能级跃迁微观图像 ----------
function drawCollisionSim(g, vg2, vp, phase) {
  const w = 880, h = 330;
  simGrid(g, w, h);
  simText(g, `电子–氩原子碰撞微观图像：V_G2 = ${vg2.toFixed(1)} V，拒斥电压 V_P = ${vp.toFixed(1)} V`, 24, 28, "#dff0e6", 15.5);

  const fx = 22, fy = 44, fw = 524, fh = 264;
  simRoundRect(g, fx, fy, fw, fh, 10, "#0d2126", "#375a5e");

  const tx = fx + 22, ty = fy + 44, tw = fw - 44, th = 162;
  simRoundRect(g, tx, ty, tw, th, 44, "rgba(255,238,168,0.06)", "#8ac4b8");

  const xK = tx + 52;
  const xG1 = tx + 106;
  const xG2 = tx + tw - 110;
  const xP = tx + tw - 48;
  const cy = ty + th / 2;

  g.fillStyle = "rgba(116,216,204,0.08)"; g.fillRect(xK, ty + 6, xG1 - xK, th - 12);
  g.fillStyle = "rgba(242,184,92,0.06)"; g.fillRect(xG1, ty + 6, xG2 - xG1, th - 12);
  g.fillStyle = "rgba(240,120,108,0.09)"; g.fillRect(xG2, ty + 6, xP - xG2, th - 12);

  simLine(g, tx + 22, cy - 22, tx + 36, cy - 12, "#ff7e5f", 2.8);
  simLine(g, tx + 36, cy - 12, tx + 22, cy, "#ff7e5f", 2.8);
  simLine(g, tx + 22, cy, tx + 36, cy + 12, "#ff7e5f", 2.8);
  simLine(g, tx + 36, cy + 12, tx + 22, cy + 22, "#ff7e5f", 2.8);
  simText(g, "F", tx + 28, ty + 24, "#ff9b7d", 12, "center");

  simLine(g, xK, ty + 24, xK, ty + th - 24, "#e4f2eb", 4);
  simText(g, "K", xK, ty + 18, "#e4f2eb", 12.5, "center");

  simLine(g, xG1, ty + 20, xG1, ty + th - 20, "#7fd8ca", 3.5, [8, 6]);
  simText(g, "G₁", xG1, ty + 18, "#7fd8ca", 12.5, "center");

  simLine(g, xG2, ty + 20, xG2, ty + th - 20, "#7fd8ca", 3.5, [8, 6]);
  simText(g, "G₂", xG2, ty + 18, "#7fd8ca", 12.5, "center");

  simLine(g, xP, ty + 24, xP, ty + th - 24, "#ffd27d", 4.5);
  simText(g, "P", xP, ty + 18, "#ffd27d", 12.5, "center");

  simText(g, "加速引出", (xK + xG1) / 2, ty + th + 18, "#8ce0d5", 10.5, "center");
  simText(g, "G₁–G₂ 碰撞加速区（Ar 气体）", (xG1 + xG2) / 2, ty + th + 18, "#ffd982", 11, "center");
  simText(g, "拒斥电场", (xG2 + xP) / 2, ty + th + 18, "#ff9f8e", 10.5, "center");

  const u0 = VG_THEORY;
  const numInelastic = Math.floor(vg2 / u0);
  const residualE = vg2 - numInelastic * u0;
  const reachesPlate = residualE >= vp;

  for (let k = 1; k <= Math.min(numInelastic, 6); k++) {
    const frac = (k * u0) / Math.max(vg2, 1);
    const cxCol = xG1 + frac * (xG2 - xG1);
    const pulse = 0.55 + 0.45 * Math.sin(phase * 2.2 - k * 1.1);
    g.fillStyle = `rgba(255,210,110,${(0.18 * pulse).toFixed(2)})`;
    g.fillRect(cxCol - 8, ty + 18, 16, th - 36);
    g.beginPath();
    g.arc(cxCol, cy + (k % 2 === 0 ? -24 : 24), 7, 0, Math.PI * 2);
    g.fillStyle = "#56d698"; g.fill();
    g.beginPath();
    g.arc(cxCol, cy + (k % 2 === 0 ? -24 : 24), 10 + 7 * pulse, 0, Math.PI * 2);
    g.strokeStyle = `rgba(182,148,255,${(0.75 * (1 - pulse * 0.4)).toFixed(2)})`;
    g.lineWidth = 1.6; g.stroke();
    simText(g, `Ar* #${k}`, cxCol, ty + th - 10, "#ffd982", 9.5, "center");
  }

  if (numInelastic === 0) {
    for (const [rx, ry] of [[0.32, -26], [0.58, 22], [0.78, -16]]) {
      const ax = xG1 + rx * (xG2 - xG1);
      g.beginPath(); g.arc(ax, cy + ry, 7, 0, Math.PI * 2);
      g.fillStyle = "#3ca87a"; g.fill();
      simText(g, "Ar", ax, cy + ry + 18, "#8fd6b4", 9.5, "center");
    }
  }

  for (let eIdx = 0; eIdx < 6; eIdx++) {
    const u = ((phase / (Math.PI * 2)) + eIdx / 6) % 1;
    const laneY = cy + (eIdx - 2.5) * 18;
    let ex;
    if (u < 0.78) {
      ex = xK + (u / 0.78) * (xG2 - xK);
    } else {
      const g2Frac = (u - 0.78) / 0.22;
      if (reachesPlate) {
        ex = xG2 + g2Frac * (xP - xG2);
      } else {
        const maxPen = Math.max(0.15, Math.min(0.82, residualE / Math.max(vp, 0.5)));
        ex = xG2 + Math.sin(g2Frac * Math.PI) * maxPen * (xP - xG2);
      }
    }
    g.beginPath();
    g.arc(ex, laneY, 4.2, 0, Math.PI * 2);
    g.fillStyle = reachesPlate ? "#6cffad" : (ex > xG2 ? "#ff7b6b" : "#ff9b7d");
    g.fill();
  }

  const statusMsg = numInelastic === 0
    ? `eU = ${vg2.toFixed(1)} eV < 11.55 eV：仅弹性碰撞（几乎无能量损失）`
    : `已发生 ${numInelastic} 次非弹性碰撞，激发 Ar* 并辐射 107.3 nm 紫外光子`;
  simText(g, statusMsg, fx + 18, fy + fh - 14, numInelastic === 0 ? "#9be8dc" : "#ffd982", 12);

  const rx = 562, ry = 44, rw = 296, rh = 264;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, "氩原子能级与余能判据", rx + 16, ry + 26, "#dff0e6", 13.5);

  const lx1 = rx + 26, lx2 = rx + 132;
  const yE1 = ry + 136, yE2 = ry + 62;
  simLine(g, lx1, yE1, lx2, yE1, "#8fd6b4", 3);
  simLine(g, lx1, yE2, lx2, yE2, "#ffd982", 3);
  simText(g, "基态 E₁", lx1, yE1 + 16, "#8fd6b4", 11);
  simText(g, "第一激发态 E₂", lx1, yE2 - 8, "#ffd982", 11);

  const mx = (lx1 + lx2) / 2;
  const excited = numInelastic > 0;
  simLine(g, mx - 12, yE1 - 3, mx - 12, yE2 + 4, excited ? "#ff9f76" : "#51706a", 2.2);
  if (excited) {
    simLine(g, mx - 12, yE2 + 4, mx - 17, yE2 + 12, "#ff9f76", 2.2);
    simLine(g, mx - 12, yE2 + 4, mx - 7, yE2 + 12, "#ff9f76", 2.2);
    simLine(g, mx + 14, yE2 + 4, mx + 14, yE1 - 3, "#b99eff", 2, [4, 3]);
    simText(g, "hν", mx + 24, (yE1 + yE2) / 2 + 4, "#cbb5ff", 11.5);
  }
  simText(g, "ΔE = 11.55 eV", rx + 150, ry + 102, "#ffdc8c", 12, "left", "700");
  simText(g, `碰撞次数 k = ${numInelastic}`, rx + 150, ry + 124, "#b8dfd1", 11.5);

  const bx = rx + 20, by = ry + 174, bw = rw - 40, bh = 22;
  simText(g, `到达 G₂ 电子余能：${residualE.toFixed(1)} eV（拒斥门槛 ${vp.toFixed(1)} eV）`, bx, by - 8, "#cfe6dc", 11);
  simRoundRect(g, bx, by, bw, bh, 5, "#0a1c20", "#456862");
  const fillW = Math.min(1, residualE / u0) * (bw - 4);
  simRoundRect(g, bx + 2, by + 2, Math.max(4, fillW), bh - 4, 4, reachesPlate ? "#59d68d" : "#e86e58", null);
  const barrierX = bx + Math.min(1, vp / u0) * bw;
  simLine(g, barrierX, by - 4, barrierX, by + bh + 4, "#ffdc8c", 2.2);

  simRoundRect(g, rx + 20, ry + 212, rw - 40, 36, 7, "#0b1e22", reachesPlate ? "#59d68d" : "#e86e58");
  const verdict = reachesPlate
    ? "余能 ≥ eV_P：电子到达板极 P → I_p 处于上升/波峰"
    : "余能 < eV_P：电子被拒斥回 G₂ → I_p 骤降形成波谷";
  simText(g, verdict, rx + rw / 2, ry + 235, reachesPlate ? "#c8f898" : "#ffaa96", 11, "center");
}

// ---------- 演示 02：FD-FH-I 面板调节与 Ip-VG2 实时扫描 ----------
function drawCurveScanSim(g, vg2, vf, vp, contactV) {
  const w = 880, h = 330;
  simGrid(g, w, h);
  simText(g, `FD-FH-I 面板读数与特性曲线扫描（V_F = ${vf.toFixed(2)} V，V_P = ${vp.toFixed(1)} V）`, 24, 28, "#dff0e6", 15.5);

  const fx = 22, fy = 44, fw = 322, fh = 264;
  simRoundRect(g, fx, fy, fw, fh, 12, "#162d33", "#4e726b");
  simText(g, "FD-FH-I 夫兰克-赫兹仪（模拟面板）", fx + fw / 2, fy + 24, "#cfe5dc", 12.5, "center");

  const ipNow = syntheticFHCurrent(vg2, vf, vp, contactV);
  const meterVg2 = vg2 / 10;

  simRoundRect(g, fx + 16, fy + 40, 136, 62, 6, "#091619", "#466862");
  simText(g, "I_P 显示 (×10 nA)", fx + 24, fy + 56, "#8db4a7", 10);
  simText(g, ipNow.toFixed(2), fx + 142, fy + 89, "#ff5e4d", 25, "right", "700");

  simRoundRect(g, fx + 170, fy + 40, 136, 62, 6, "#091619", vg2 > 85 ? "#e65045" : "#466862");
  simText(g, "V_G2 表头 (×10 V)", fx + 178, fy + 56, vg2 > 85 ? "#ff8c7a" : "#8db4a7", 10);
  simText(g, meterVg2.toFixed(2), fx + 296, fy + 89, vg2 > 85 ? "#ffaa5c" : "#ff5e4d", 25, "right", "700");

  simRoundRect(g, fx + 16, fy + 114, fw - 32, 34, 7, vg2 > 85 ? "rgba(210,66,54,0.28)" : "rgba(200,248,152,0.12)", vg2 > 85 ? "#e65045" : "#70a888");
  const warnText = vg2 > 85
    ? `⚠ 实际 V_G2 = ${vg2.toFixed(1)} V，切勿超过 90 V！`
    : `实际 V_G2 = ${meterVg2.toFixed(2)} × 10 = ${vg2.toFixed(1)} V`;
  simText(g, warnText, fx + fw / 2, fy + 136, vg2 > 85 ? "#ffb4a6" : "#c8f898", 12, "center");

  const knobs = [
    ["灯丝 V_F", `${vf.toFixed(2)} V`, "#ffaa80"],
    ["拒斥 V_P", `${vp.toFixed(1)} V`, "#79d8ff"],
    ["接触电势差", `${contactV >= 0 ? "+" : ""}${contactV.toFixed(1)} V`, "#ffdc8c"],
    ["相邻峰间距", `${VG_THEORY.toFixed(2)} V (不变)`, "#c8f898"]
  ];
  knobs.forEach(([k, v, col], idx) => {
    const yy = fy + 172 + idx * 22;
    simText(g, k, fx + 20, yy, "#b5d3c7", 11.5, "left", "500");
    simText(g, v, fx + fw - 20, yy, col, 12, "right", "700");
  });

  const rx = 360, ry = 44, rw = 498, rh = 264;
  simRoundRect(g, rx, ry, rw, rh, 12, "#0d2126", "#375a5e");

  const gx = rx + 50, gy = ry + rh - 38, gw = rw - 72, gh = rh - 72;
  const maxX = 90;
  let maxY = 55;
  for (let v = 0; v <= 90; v += 1) {
    const val = syntheticFHCurrent(v, vf, vp, contactV);
    if (val * 1.15 > maxY) maxY = Math.ceil((val * 1.15) / 10) * 10;
  }
  const sx = v => gx + (v / maxX) * gw;
  const sy = val => gy - (val / maxY) * gh;

  simLine(g, gx, gy, gx + gw, gy, "#6d948a", 1.5);
  simLine(g, gx, gy, gx, gy - gh, "#6d948a", 1.5);

  for (let v = 0; v <= 90; v += 15) {
    simLine(g, sx(v), gy - gh, sx(v), gy, "rgba(180,220,200,0.09)", 1);
    simText(g, String(v), sx(v), gy + 16, "#9abcb0", 10.5, "center");
  }
  simText(g, "V_G2 / V", gx + gw, gy + 30, "#c8e0d6", 11, "right");
  simText(g, "I_p (×10 nA)", gx - 4, ry + 20, "#c8e0d6", 11, "left");

  g.beginPath();
  for (let i = 0; i <= 180; i++) {
    const v = i * 0.5;
    const px = sx(v), py = sy(syntheticFHCurrent(v, vf, vp, contactV));
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = "rgba(108,255,173,0.28)"; g.lineWidth = 1.8; g.stroke();

  g.beginPath();
  const steps = Math.max(1, Math.round(vg2 * 2));
  for (let i = 0; i <= steps; i++) {
    const v = Math.min(vg2, i * 0.5);
    const px = sx(v), py = sy(syntheticFHCurrent(v, vf, vp, contactV));
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = "#6cffad"; g.lineWidth = 2.6; g.stroke();

  for (let k = 1; k <= 6; k++) {
    const pkV = k * VG_THEORY + contactV;
    if (pkV > 4 && pkV <= 89) {
      const py = sy(syntheticFHCurrent(pkV, vf, vp, contactV));
      simLine(g, sx(pkV), py, sx(pkV), gy, "rgba(255,220,140,0.35)", 1.1, [3, 3]);
      simText(g, `U${k}`, sx(pkV), Math.max(ry + 18, py - 8), "#ffdc8c", 10, "center");
    }
  }

  const curX = sx(vg2), curY = sy(ipNow);
  simLine(g, curX, gy, curX, curY, "#ff9f76", 1.3, [3, 3]);
  g.fillStyle = "#ff9f76"; g.beginPath(); g.arc(curX, curY, 5.2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 1.4; g.stroke();
}

// ---------- 演示 03：逐差法与接触电势差抵消 ----------
function drawSuccessiveDiffSim(g, contactV, highlightPair) {
  const w = 880, h = 330;
  simGrid(g, w, h);
  simText(g, `逐差法求第一激发电位：接触电势差平移 V_c = ${contactV >= 0 ? "+" : ""}${contactV.toFixed(1)} V`, 24, 28, "#dff0e6", 15.5);

  const fx = 22, fy = 44, fw = 518, fh = 264;
  simRoundRect(g, fx, fy, fw, fh, 10, "#0d2126", "#375a5e");

  const gx = fx + 44, gy = fy + fh - 38, gw = fw - 66, gh = fh - 74;
  const maxX = 90, maxY = 58;
  const sx = v => gx + (v / maxX) * gw;
  const sy = val => gy - (val / maxY) * gh;

  simLine(g, gx, gy, gx + gw, gy, "#6d948a", 1.4);
  simLine(g, gx, gy, gx, gy - gh, "#6d948a", 1.4);

  simLine(g, sx(VG_THEORY), gy - gh, sx(VG_THEORY), gy, "rgba(121,216,255,0.45)", 1.3, [4, 3]);
  simText(g, "11.55V", sx(VG_THEORY), gy - gh + 10, "#79d8ff", 9.5, "center");

  g.beginPath();
  for (let i = 0; i <= 180; i++) {
    const v = i * 0.5;
    const px = sx(v), py = sy(syntheticFHCurrent(v, 2.3, 7.5, contactV));
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.strokeStyle = "#6cffad"; g.lineWidth = 2.3; g.stroke();

  const jitter = [0.00, -0.05, 0.04, 0.06, -0.03, 0.08];
  const peaks = [1, 2, 3, 4, 5, 6].map((k, idx) => +(k * VG_THEORY + contactV + jitter[idx]).toFixed(2));
  peaks.forEach((pkV, idx) => {
    if (pkV < 0 || pkV > maxX) return;
    const px = sx(pkV), py = sy(syntheticFHCurrent(pkV, 2.3, 7.5, contactV));
    simLine(g, px, py, px, gy, "rgba(255,220,140,0.45)", 1.2, [3, 3]);
    g.fillStyle = "#ffdc8c"; g.beginPath(); g.arc(px, py, 4.5, 0, Math.PI * 2); g.fill();
    simText(g, `U${idx + 1}`, px, gy + 16, "#ffdc8c", 10.5, "center");
  });

  const pairColors = ["#79d8ff", "#ffaa80", "#c8f898"];
  [0, 1, 2].forEach(idx => {
    if (highlightPair !== -1 && highlightPair !== idx) return;
    const x1 = sx(peaks[idx]), x2 = sx(peaks[idx + 3]);
    const yB = fy + 24 + idx * 19;
    const col = pairColors[idx];
    simLine(g, x1, yB, x2, yB, col, 2.2);
    simLine(g, x1, yB, x1, yB + 6, col, 2);
    simLine(g, x2, yB, x2, yB + 6, col, 2);
    const diff = peaks[idx + 3] - peaks[idx];
    simText(g, `U${idx + 4}−U${idx + 1} = ${diff.toFixed(2)} V`, (x1 + x2) / 2, yB - 4, col, 10.5, "center");
  });
  simText(g, "V_G2 / V", gx + gw, gy + 30, "#9abcb0", 10.5, "right");

  const rx = 556, ry = 44, rw = 302, rh = 264;
  simRoundRect(g, rx, ry, rw, rh, 12, "#143137", "#4f746b");
  simText(g, "逐差法计算（n = 3，共 6 峰）", rx + 16, ry + 28, "#dff0e6", 13.5);
  simLine(g, rx + 16, ry + 40, rx + rw - 16, ry + 40, "#355853", 1);

  const d1 = peaks[3] - peaks[0];
  const d2 = peaks[4] - peaks[1];
  const d3 = peaks[5] - peaks[2];
  const vg = (d1 + d2 + d3) / 9;
  const er = Math.abs(vg - VG_THEORY) / VG_THEORY * 100;

  const rows = [
    ["第 1 峰位置 U₁", `${peaks[0].toFixed(2)} V（≠11.55 V）`, "#ffdc8c"],
    ["U₄ − U₁", `${d1.toFixed(2)} V`, "#79d8ff"],
    ["U₅ − U₂", `${d2.toFixed(2)} V`, "#ffaa80"],
    ["U₆ − U₃", `${d3.toFixed(2)} V`, "#c8f898"],
    ["V_g = ΣΔU / 9", `${vg.toFixed(2)} V`, "#6cffad"],
    ["相对误差 E_r", `${er.toFixed(2)} %`, "#c8f898"]
  ];
  rows.forEach(([k, v, c], idx) => {
    const yy = ry + 68 + idx * 29;
    simText(g, k, rx + 16, yy, "#b8d4c8", 12, "left", "500");
    simText(g, v, rx + rw - 16, yy, c, 12.5, "right", "700");
  });

  simText(g, "结论：U_{i+3} − U_i = 3U₀，接触电势差 V_c 完全抵消！", rx + 16, ry + 246, "#9fc4b6", 10.5);
}
