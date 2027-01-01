"use strict";

// 实验三 · 三组 Canvas 880×330 教学演示
const simSpecimens = {
  disk:     { name: "空金属载物盘", I: 5.081e-4, T: 0.723, color: "#9ad0df" },
  plastic:  { name: "载物盘 + 塑料圆柱", I: 9.531e-4, T: 0.991, color: "#9ce3a5" },
  cylinder: { name: "载物盘 + 金属圆筒", I: 2.112e-3, T: 1.475, color: "#ffcf6b" },
  rod:      { name: "支架 + 金属细杆", I: 4.207e-3, T: 2.081, color: "#ff9d7a" }
};

function drawGridBg(ctx, w = 880, h = 330) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#0f282d";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#1b3a40";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
}

// 演示 01：扭摆仪简谐角振动与回复力矩
function drawTorsionPrincipleSim(ctx, progress, specKey = "plastic", ampDeg = 105) {
  drawGridBg(ctx);
  const spec = simSpecimens[specKey] || simSpecimens.plastic;
  const K = 0.03834;
  const T = spec.T;
  const omega = (2 * Math.PI) / T;
  const simTime = (progress / 100) * 6.0; // 0..6 s
  const ampRad = (ampDeg * Math.PI) / 180;
  const theta = ampRad * Math.cos(omega * simTime);
  const torque = -K * theta;

  // Left: Top-down schematic of torsion pendulum + spring
  const cx = 195, cy = 165;
  ctx.fillStyle = "#cfe4dc";
  ctx.font = "600 13.5px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("俯视简谐角振动（" + spec.name + "）", 24, 28);

  // Reference equilibrium dashed line
  ctx.strokeStyle = "rgba(255,220,140,0.45)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(cx, cy - 108); ctx.lineTo(cx, cy + 108); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 108, cy); ctx.lineTo(cx + 108, cy); ctx.stroke();
  ctx.setLineDash([]);

  // Photogate at bottom equilibrium (theta = 0 -> right +x)
  ctx.fillStyle = "#26383b";
  ctx.strokeStyle = "#9ad0df";
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx + 76, cy - 18, 22, 10); ctx.strokeRect(cx + 76, cy - 18, 22, 10);
  ctx.fillRect(cx + 76, cy + 8, 22, 10);  ctx.strokeRect(cx + 76, cy + 8, 22, 10);
  const nearGate = Math.abs(theta) < 0.14;
  ctx.strokeStyle = nearGate ? "#63f59a" : "#ff6d5e";
  ctx.lineWidth = nearGate ? 3 : 2;
  ctx.beginPath(); ctx.moveTo(cx + 87, cy - 8); ctx.lineTo(cx + 87, cy + 8); ctx.stroke();
  ctx.fillStyle = nearGate ? "#63f59a" : "#b8d5c9";
  ctx.font = "11px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText(nearGate ? "遮光触发!" : "光电门 θ=0", cx + 64, cy + 36);

  // Amplitude arc
  ctx.strokeStyle = "rgba(198,248,148,0.35)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, -ampRad, ampRad);
  ctx.stroke();

  // Draw rotating body
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(theta);
  if (specKey === "rod") {
    ctx.fillStyle = "#dceef2";
    ctx.strokeStyle = "#4d6d75";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-102, -5, 204, 10);
    ctx.strokeRect(-102, -5, 204, 10);
    ctx.fillStyle = "#ffcf6b";
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = "#244348";
    ctx.strokeStyle = "#85adb5";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (specKey === "plastic") {
      ctx.fillStyle = "rgba(220,240,232,0.85)";
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
    } else if (specKey === "cylinder") {
      ctx.strokeStyle = "#ffcf6b";
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
    }
    // Pin marker pointing along +x
    ctx.fillStyle = "#ffdc8c";
    ctx.fillRect(48, -3.5, 48, 7);
    // Radial line to visualize rotation angle
    ctx.strokeStyle = "#173035";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(44, 0); ctx.stroke();
  }

  // Spiral spring coils at center
  ctx.strokeStyle = "#ffcf6b";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 6; a += 0.2) {
    const r = 4 + a * 1.1;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  // Torque arrow indicator
  if (Math.abs(theta) > 0.08) {
    const dir = torque > 0 ? 1 : -1;
    ctx.strokeStyle = "#ff9d7a";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 70, theta - dir * 0.45, theta, dir < 0);
    ctx.stroke();
    ctx.fillStyle = "#ff9d7a";
    ctx.font = "600 11.5px system-ui,Microsoft YaHei,sans-serif";
    ctx.fillText("回复力矩 M = −Kθ", 24, 306);
  }

  // Amplitude status badge
  const opt = ampDeg >= 85 && ampDeg <= 125;
  ctx.fillStyle = opt ? "#1b4437" : "#442818";
  ctx.strokeStyle = opt ? "#9ce3a5" : "#ff9d7a";
  ctx.lineWidth = 1.2;
  ctx.fillRect(190, 286, 174, 28); ctx.strokeRect(190, 286, 174, 28);
  ctx.fillStyle = opt ? "#9ce3a5" : "#ffdc8c";
  ctx.font = "12px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText(opt ? "✓ 理想摆角区间 90°–120°" : (ampDeg > 125 ? "⚠ 摆角偏大：非线性误差" : "⚠ 摆角偏小：摩擦占比增"), 200, 305);

  // Right: Real-time theta(t) waveform
  const gx = 408, gy = 148, gw = 442, gh = 92;
  ctx.fillStyle = "#10272d";
  ctx.strokeStyle = "#355c62";
  ctx.lineWidth = 1.4;
  ctx.fillRect(gx, gy - gh - 12, gw, gh * 2 + 24);
  ctx.strokeRect(gx, gy - gh - 12, gw, gh * 2 + 24);

  // Axes
  ctx.strokeStyle = "#5c8580";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(gx + 16, gy); ctx.lineTo(gx + gw - 14, gy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(gx + 16, gy - gh); ctx.lineTo(gx + 16, gy + gh); ctx.stroke();

  // Cosine curve
  ctx.strokeStyle = spec.color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const t = (i / 200) * 6.0;
    const x = gx + 16 + (i / 200) * (gw - 30);
    const y = gy - (ampDeg / 160) * gh * 0.85 * Math.cos(omega * t);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Current time cursor
  const curX = gx + 16 + (simTime / 6.0) * (gw - 30);
  const curY = gy - (ampDeg / 160) * gh * 0.85 * Math.cos(omega * simTime);
  ctx.strokeStyle = "rgba(255,220,140,0.45)";
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(curX, gy - gh); ctx.lineTo(curX, gy + gh); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ffdc8c";
  ctx.beginPath(); ctx.arc(curX, curY, 5.5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#eaf4ed";
  ctx.font = "600 13px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("角位移曲线 θ(t) = A cos(ωt)　　t = " + simTime.toFixed(2) + " s", gx, 28);
  ctx.fillStyle = "#ffdc8c";
  ctx.font = "12.5px monospace";
  ctx.fillText(`θ = ${((theta * 180) / Math.PI).toFixed(1)}°   M = ${(torque * 1000).toFixed(2)} mN·m`, gx + 6, 274);
  ctx.fillStyle = "#9ce3a5";
  ctx.fillText(`I总 = ${(spec.I * 1e4).toFixed(2)}×10⁻⁴ kg·m²   T = 2π√(I/K) = ${T.toFixed(3)} s`, gx + 6, 298);
  ctx.fillStyle = "#c7e4d5";
  ctx.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("0 s", gx + 10, gy + gh + 8);
  ctx.fillText("3 s", gx + gw / 2 - 8, gy + gh + 8);
  ctx.fillText("6 s", gx + gw - 30, gy + gh + 8);
}

// 演示 02：光电门计时与 10T 累积放大法
function drawPhotogateSim(ctx, progress, specKey = "disk") {
  drawGridBg(ctx);
  const spec = simSpecimens[specKey] || simSpecimens.disk;
  const totalCycles = 10;
  const curCycleFloat = (progress / 100) * totalCycles;
  const curCycle = Math.min(totalCycles, Math.floor(curCycleFloat));
  const elapsedT = curCycleFloat * spec.T;
  const theta = 1.65 * Math.cos(2 * Math.PI * curCycleFloat);

  // Left: Top-down photogate trigger
  const cx = 190, cy = 166;
  ctx.fillStyle = "#eaf4ed";
  ctx.font = "600 13.5px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("挡光杆往返经过平衡位置（" + spec.name + "）", 24, 28);

  ctx.fillStyle = "#1c3c42";
  ctx.strokeStyle = "#76a3a9";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 70, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Equilibrium + photogate
  const beamHit = Math.abs(theta) < 0.2;
  ctx.fillStyle = "#26383b";
  ctx.strokeStyle = "#9ad0df";
  ctx.fillRect(cx + 88, cy - 20, 26, 12); ctx.strokeRect(cx + 88, cy - 20, 26, 12);
  ctx.fillRect(cx + 88, cy + 8, 26, 12);  ctx.strokeRect(cx + 88, cy + 8, 26, 12);
  ctx.strokeStyle = beamHit ? "#63f59a" : "#ff6d5e";
  ctx.lineWidth = beamHit ? 3.5 : 2;
  ctx.beginPath(); ctx.moveTo(cx + 101, cy - 8); ctx.lineTo(cx + 101, cy + 8); ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(theta);
  ctx.fillStyle = "#ffdc8c";
  ctx.fillRect(58, -4, 52, 8);
  ctx.fillStyle = "#9ad0df";
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Pulse indicator
  ctx.fillStyle = beamHit ? "#194f39" : "#223438";
  ctx.strokeStyle = beamHit ? "#63f59a" : "#4a666b";
  ctx.fillRect(56, 274, 268, 34); ctx.strokeRect(56, 274, 268, 34);
  ctx.fillStyle = beamHit ? "#63f59a" : "#bbd8cb";
  ctx.font = "12.5px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText(beamHit ? "● 光束被遮挡 → 产生计时触发脉冲" : "○ 等待挡光杆再次同向经过平衡位置", 72, 296);

  // Right: TH-2 LED console
  const px = 374, py = 46, pw = 472, ph = 200;
  ctx.fillStyle = "#ccd4cf";
  ctx.strokeStyle = "#5f7570";
  ctx.lineWidth = 2;
  ctx.fillRect(px, py, pw, ph); ctx.strokeRect(px, py, pw, ph);

  ctx.fillStyle = "#1d332f";
  ctx.font = "700 15px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("TH-2 型转动惯量测试仪（累积放大法 N = 10）", px + 18, py + 28);

  // Cycle count screen
  ctx.fillStyle = "#0e1f1b";
  ctx.strokeStyle = "#3c544d";
  ctx.fillRect(px + 22, py + 46, 118, 62); ctx.strokeRect(px + 22, py + 46, 118, 62);
  ctx.fillStyle = "#63f59a";
  ctx.font = "700 34px monospace";
  ctx.fillText(String(curCycle).padStart(2, "0") + "/10", px + 31, py + 89);
  ctx.fillStyle = "#334742";
  ctx.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("已完成周期数", px + 44, py + 125);

  // Accumulated 10T screen
  ctx.fillStyle = "#0e1f1b";
  ctx.fillRect(px + 158, py + 46, 146, 62); ctx.strokeRect(px + 158, py + 46, 146, 62);
  ctx.fillStyle = "#ffdc8c";
  ctx.font = "700 32px monospace";
  ctx.fillText(elapsedT.toFixed(3), px + 172, py + 89);
  ctx.fillStyle = "#334742";
  ctx.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("累计总时间 Σt (s)", px + 182, py + 125);

  // Single period T screen
  ctx.fillStyle = "#0e1f1b";
  ctx.fillRect(px + 322, py + 46, 128, 62); ctx.strokeRect(px + 322, py + 46, 128, 62);
  ctx.fillStyle = "#63f59a";
  ctx.font = "700 32px monospace";
  const singleT = curCycle > 0 ? (curCycle * spec.T / curCycle).toFixed(3) : "---";
  ctx.fillText(singleT, px + 334, py + 89);
  ctx.fillStyle = "#334742";
  ctx.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("计算周期 T (s)", px + 344, py + 125);

  // 10 cycle progress blocks
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < curCycle ? "#248f60" : "#aab7b1";
    ctx.fillRect(px + 22 + i * 43, py + 148, 36, 22);
    ctx.fillStyle = "#fff";
    ctx.font = "700 11px monospace";
    ctx.fillText(String(i + 1), px + 36 + i * 43, py + 163);
  }
  ctx.fillStyle = "#263a35";
  ctx.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("注：每次往返同向遮光 1 次计为 1 个完整周期 T（反向经过不计数）", px + 22, py + 189);

  // Bottom right error comparison bar
  ctx.fillStyle = "#17383e";
  ctx.strokeStyle = "#4d7973";
  ctx.fillRect(px, 262, pw, 50); ctx.strokeRect(px, 262, pw, 50);
  ctx.fillStyle = "#dcebe3";
  ctx.font = "12px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("单次测量触发误差 Δt = 0.005 s：", px + 14, 282);
  ctx.fillStyle = "#ff7d6e";
  ctx.fillRect(px + 215, 272, 200, 12);
  ctx.fillStyle = "#ffd0c9";
  ctx.fillText("1T: ±0.005 s", px + 422, 282);

  ctx.fillStyle = "#dcebe3";
  ctx.fillText("累积测量 10T 再除以 10：", px + 14, 302);
  ctx.fillStyle = "#63f59a";
  ctx.fillRect(px + 215, 292, 20, 12);
  ctx.fillStyle = "#9ce3a5";
  ctx.fillText("10T/10: ±0.0005 s（误差减小 10 倍）", px + 243, 302);
}

// 演示 03：比较法定标与支架/载物盘扣减
function drawCalibrationSim(ctx, progress) {
  drawGridBg(ctx);
  const phase = Math.min(3, Math.floor(progress / 25));

  ctx.fillStyle = "#eaf4ed";
  ctx.font = "600 14.5px system-ui,Microsoft YaHei,sans-serif";
  ctx.fillText("比较法定标与系统转动惯量扣减（I总 ∝ T²）", 24, 30);

  const cards = [
    {
      title: "① 空金属载物盘",
      sub: "测 T₀ = 0.723 s",
      eq: "I₀ = ?",
      t2: 0.523, iTotal: 5.081e-4, base: 5.081e-4, baseLbl: "I₀", objLbl: "",
      color: "#7a9599", activeColor: "#9ad0df"
    },
    {
      title: "② 盘 + 塑料圆柱（定标）",
      sub: "T₁ = 0.991 s, I₁' = 4.450E-4",
      eq: "K = 4π²I₁'/(T₁²−T₀²)",
      t2: 0.982, iTotal: 9.531e-4, base: 5.081e-4, baseLbl: "I₀", objLbl: "I₁'",
      color: "#528c74", activeColor: "#9ce3a5"
    },
    {
      title: "③ 盘 + 金属圆筒",
      sub: "T₂ = 1.475 s",
      eq: "I₂ = KT₂²/4π² − I₀",
      t2: 2.176, iTotal: 2.112e-3, base: 5.081e-4, baseLbl: "I₀", objLbl: "I₂",
      color: "#a87a3b", activeColor: "#ffcf6b"
    },
    {
      title: "④ 支架 + 金属细杆",
      sub: "T₄ = 2.081 s, 拆去载物盘!",
      eq: "I₄ = KT₄²/4π² − I₄支",
      t2: 4.331, iTotal: 4.207e-3, base: 0.232e-4, baseLbl: "支", objLbl: "I₄",
      color: "#9e5c4e", activeColor: "#ff9d7a"
    }
  ];

  const baseLine = 266;
  const maxBarH = 148;
  const maxI = 4.5e-3;

  cards.forEach((c, idx) => {
    const x = 24 + idx * 212;
    const isCurrent = idx === phase;
    const isShown = idx <= phase;

    ctx.fillStyle = isCurrent ? "#194047" : "#122e34";
    ctx.strokeStyle = isCurrent ? c.activeColor : "#35585e";
    ctx.lineWidth = isCurrent ? 2.4 : 1.2;
    ctx.fillRect(x, 48, 198, 258);
    ctx.strokeRect(x, 48, 198, 258);

    ctx.fillStyle = isCurrent ? c.activeColor : "#cde2da";
    ctx.font = "700 13px system-ui,Microsoft YaHei,sans-serif";
    ctx.fillText(c.title, x + 12, 72);
    ctx.fillStyle = "#b8d5c9";
    ctx.font = "11px system-ui,Microsoft YaHei,sans-serif";
    ctx.fillText(c.sub, x + 12, 91);

    if (isShown) {
      const totalH = (c.iTotal / maxI) * maxBarH;
      const baseH = Math.max(8, (c.base / maxI) * maxBarH);
      const objH = Math.max(0, totalH - baseH);
      const bx = x + 66, bw = 66;

      // Base inertia (I0 or I4支)
      ctx.fillStyle = idx === 3 ? "#8a6cd6" : "#4b7480";
      ctx.fillRect(bx, baseLine - baseH, bw, baseH);
      ctx.fillStyle = "#fff";
      ctx.font = "600 11px system-ui,Microsoft YaHei,sans-serif";
      if (baseH >= 15) ctx.fillText(c.baseLbl, bx + 26, baseLine - baseH / 2 + 4);
      else ctx.fillText("I₄支", bx - 28, baseLine - 2);

      // Object inertia stacked on top
      if (objH > 2) {
        ctx.fillStyle = c.activeColor;
        ctx.fillRect(bx, baseLine - baseH - objH, bw, objH);
        ctx.fillStyle = "#122624";
        ctx.font = "700 12px system-ui,Microsoft YaHei,sans-serif";
        ctx.fillText(c.objLbl, bx + 25, baseLine - baseH - objH / 2 + 4);
      }

      // Dashed ground
      ctx.strokeStyle = "#628b85";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x + 20, baseLine); ctx.lineTo(x + 178, baseLine); ctx.stroke();

      // Formula highlight at bottom
      ctx.fillStyle = isCurrent ? "#ffdc8c" : "#cfe4dc";
      ctx.font = "600 11.5px monospace";
      ctx.fillText(c.eq, x + 12, 290);
    } else {
      ctx.fillStyle = "#486b6f";
      ctx.font = "12px system-ui,Microsoft YaHei,sans-serif";
      ctx.fillText("点击“下一步”查看", x + 44, 182);
    }
  });
}
