"use strict";

// 实验三扩展：物体绕自身不同位置转动，转动惯量是否相同？
// 双实时动画演示：
// 1) axisShift: 绕平行偏移轴转动（平行轴定理 I = I_C + m d²）
// 2) axisOrient: 过质心不同方向轴与质量分布（主轴各向异性 + 双滑块芭蕾舞者效应）
function initLab3Extension() {
  const names = {
    axisShift: "绕平行偏移轴转动（平行轴定理）",
    axisOrient: "过质心不同轴向与质量分布"
  };
  const duration = 15;
  const watched = draft.extensionWatched ??= {};
  const completed = key => watched[key] === duration;
  let selected = completed("axisShift") && !completed("axisOrient") ? "axisOrient" : "axisShift";
  let elapsed = watched[selected] || 0;
  let playing = false, lastTick = 0, rafTour = 0;

  // Continuous physics animation phases (always alive when section is visible)
  let animRaf = 0, animLast = 0;
  let phiA = 0, phiB = 0, oscTime = 0, spinAngle = 0;

  const shapes = {
    rod:  { label: "均质细长杆", L: 0.60, coef: 1 / 12, maxRatio: 0.5, unitLabel: "L/2", maxMult: 4, formula: "I_C = mL²/12" },
    disk: { label: "均质圆盘",   L: 0.30, coef: 1 / 2,  maxRatio: 1.0, unitLabel: "R",   maxMult: 3, formula: "I_C = mR²/2" },
    ring: { label: "薄壁圆筒",   L: 0.30, coef: 1.0,    maxRatio: 1.0, unitLabel: "R",   maxMult: 2, formula: "I_C = mR²" }
  };

  const K_SPRING = 0.04; // N·m

  function shiftParams() {
    const shapeKey = by("shiftShape").value;
    const sh = shapes[shapeKey] || shapes.rod;
    const offsetPct = Number(by("shiftOffset").value) / 100; // 0..1
    const mass = Number(by("shiftMass").value); // 0.1..0.6 kg
    const showHeat = by("showHeat").checked;
    const dMax = sh.L * sh.maxRatio; // L/2 for rod, R for disk/ring
    const d = offsetPct * dMax;
    const IC = sh.coef * mass * sh.L * sh.L;
    const Ishift = mass * d * d;
    const Itot = IC + Ishift;
    const T0 = 2 * Math.PI * Math.sqrt(IC / K_SPRING);
    const Td = 2 * Math.PI * Math.sqrt(Itot / K_SPRING);
    return { shapeKey, sh, offsetPct, mass, showHeat, dMax, d, IC, Ishift, Itot, ratio: Itot / IC, T0, Td, Tratio: Td / T0 };
  }

  function heatColor(norm) {
    // 0 (cool blue-teal) -> 0.5 (yellow) -> 1 (hot coral-red)
    const t = Math.max(0, Math.min(1, norm));
    if (t < 0.5) {
      const u = t * 2;
      return `rgb(${Math.round(45 + 210 * u)},${Math.round(165 + 65 * u)},${Math.round(215 - 125 * u)})`;
    }
    const u = (t - 0.5) * 2;
    return `rgb(${Math.round(255)},${Math.round(230 - 155 * u)},${Math.round(90 - 30 * u)})`;
  }

  function drawShift() {
    const p = shiftParams();
    by("shiftOffsetValue").value = Math.round(p.offsetPct * 100) + "% (" + (p.d * 100).toFixed(1) + " cm)";
    by("shiftMassValue").value = p.mass.toFixed(2) + " kg";

    // Left Canvas: Real-time dual torsion oscillation
    const c = by("shiftSimCanvas"), g = c.getContext("2d");
    const w = c.width, h = c.height;
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#0d252a"; g.fillRect(0, 0, w, h);

    // Subtle divider
    g.strokeStyle = "#2b4d53"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(w / 2, 16); g.lineTo(w / 2, h - 16); g.stroke();

    // Normalized visual frequencies so oscillation looks crisp & clear
    const w0Vis = 2.6;
    const wdVis = w0Vis / p.Tratio;
    const thetaA = 0.62 * Math.sin(w0Vis * oscTime);
    const thetaB = 0.62 * Math.sin(wdVis * oscTime);

    const drawBody = (cx, cy, theta, dFrac, label, sub, isRef) => {
      g.fillStyle = isRef ? "#9ce3a5" : "#ffdc8c";
      g.font = "600 12.5px system-ui,Microsoft YaHei,sans-serif";
      g.fillText(label, cx - 96, 26);
      g.fillStyle = "#b8d5c9";
      g.font = "11px monospace";
      g.fillText(sub, cx - 96, 44);

      g.save();
      g.translate(cx, cy);
      g.rotate(theta);

      if (p.shapeKey === "rod") {
        const len = 128; // total px length
        const shiftPx = dFrac * (len / 2); // pivot at local x=0, body center at +shiftPx
        const segs = 24;
        for (let i = 0; i < segs; i++) {
          const x0 = shiftPx - len / 2 + (i / segs) * len;
          const xMid = x0 + len / (2 * segs);
          const rNorm = Math.abs(xMid) / len;
          g.fillStyle = p.showHeat ? heatColor(rNorm) : (isRef ? "#9ce3a5" : "#ffcf6b");
          g.fillRect(x0, -7, len / segs + 0.6, 14);
        }
        g.strokeStyle = "#173035"; g.lineWidth = 1;
        g.strokeRect(shiftPx - len / 2, -7, len, 14);
        // Center of mass marker
        g.fillStyle = "#223438"; g.strokeStyle = "#eaf4ed"; g.lineWidth = 1.5;
        g.beginPath(); g.arc(shiftPx, 0, 5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = "#eaf4ed"; g.font = "10px system-ui";
        g.fillText("C", shiftPx - 3.5, -12);
      } else {
        const R = 48;
        const shiftPx = dFrac * R;
        if (p.shapeKey === "disk") {
          if (p.showHeat) {
            const grad = g.createRadialGradient(0, 0, 2, 0, 0, shiftPx + R);
            grad.addColorStop(0, heatColor(0));
            grad.addColorStop(0.5, heatColor(0.5));
            grad.addColorStop(1, heatColor(1));
            g.fillStyle = grad;
          } else {
            g.fillStyle = isRef ? "rgba(156,227,165,0.65)" : "rgba(255,207,107,0.65)";
          }
          g.beginPath(); g.arc(shiftPx, 0, R, 0, Math.PI * 2); g.fill();
          g.strokeStyle = "#eaf4ed"; g.lineWidth = 1.6; g.stroke();
        } else {
          // Hollow ring
          g.strokeStyle = p.showHeat ? heatColor(Math.min(1, 0.35 + dFrac * 0.65)) : (isRef ? "#9ce3a5" : "#ffcf6b");
          g.lineWidth = 10;
          g.beginPath(); g.arc(shiftPx, 0, R, 0, Math.PI * 2); g.stroke();
        }
        // Center marker
        g.fillStyle = "#eaf4ed";
        g.beginPath(); g.arc(shiftPx, 0, 4, 0, Math.PI * 2); g.fill();
        g.font = "10px system-ui"; g.fillText("C", shiftPx - 3.5, -9);
      }

      // Offset line d between pivot (0,0) and CM
      if (dFrac > 0.03) {
        const shiftPx = dFrac * (p.shapeKey === "rod" ? 64 : 48);
        g.strokeStyle = "#ff7d6e"; g.lineWidth = 2; g.setLineDash([3, 2]);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(shiftPx, 0); g.stroke();
        g.setLineDash([]);
      }
      g.restore();

      // Fixed pivot pin (rotation axis)
      g.fillStyle = "#ff5b4f"; g.strokeStyle = "#fff"; g.lineWidth = 1.8;
      g.beginPath(); g.arc(cx, cy, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
    };

    drawBody(115, 146, thetaA, 0, "A · 过质心轴 (d = 0)", `I_C = ${(p.IC * 1e3).toFixed(2)}E-3  T₀`, true);
    drawBody(340, 146, thetaB, p.offsetPct, "B · 平行偏移轴 (d > 0)", `I = ${p.ratio.toFixed(2)}·I_C  T = ${p.Tratio.toFixed(2)}T₀`, false);

    // Phase comparison footer
    g.fillStyle = "#17373d"; g.fillRect(14, h - 46, w - 28, 34);
    g.strokeStyle = "#3a6168"; g.strokeRect(14, h - 46, w - 28, 34);
    g.fillStyle = "#dcebe3"; g.font = "12px system-ui,Microsoft YaHei,sans-serif";
    g.fillText(`结论：${p.ratio > 1.02 ? "不相同！转轴偏离质心越远，I 越大、摆动越慢" : "当前 d = 0（重合于质心轴），转动惯量达到最小值 I_C"}`, 24, h - 25);

    // Right Canvas: Parabola I(d) = I_C + m d^2 + Stacked Bar
    const c2 = by("shiftCurveCanvas"), g2 = c2.getContext("2d");
    const w2 = c2.width, h2 = c2.height;
    g2.clearRect(0, 0, w2, h2);
    g2.fillStyle = "#0d252a"; g2.fillRect(0, 0, w2, h2);

    const ox = 52, oy = h2 - 52, gw = 232, gh = 166;
    const maxI = p.IC * p.sh.maxMult * 1.12;
    g2.strokeStyle = "#5c8580"; g2.lineWidth = 1.4;
    g2.beginPath(); g2.moveTo(ox, oy - gh); g2.lineTo(ox, oy); g2.lineTo(ox + gw, oy); g2.stroke();
    g2.fillStyle = "#b8d5c9"; g2.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
    g2.fillText("I(d) / I_C", ox - 40, oy - gh - 8);
    g2.fillText("偏移距离 d / (" + p.sh.unitLabel + ")", ox + gw / 2 - 48, oy + 26);

    // Y ticks (1..maxMult)
    for (let m = 1; m <= p.sh.maxMult; m++) {
      const y = oy - ((m * p.IC) / maxI) * gh;
      g2.strokeStyle = "rgba(92,133,128,0.28)";
      g2.beginPath(); g2.moveTo(ox, y); g2.lineTo(ox + gw, y); g2.stroke();
      g2.fillStyle = "#b8d5c9"; g2.fillText(m + "×", ox - 28, y + 4);
    }

    // Parabola curve
    g2.strokeStyle = "#ffcf6b"; g2.lineWidth = 2.6;
    g2.beginPath();
    for (let i = 0; i <= 80; i++) {
      const frac = i / 80;
      const d = frac * p.dMax;
      const val = p.IC + p.mass * d * d;
      const px = ox + frac * gw;
      const py = oy - (val / maxI) * gh;
      if (i === 0) g2.moveTo(px, py); else g2.lineTo(px, py);
    }
    g2.stroke();

    // Minimum dot at CM
    const yMin = oy - (p.IC / maxI) * gh;
    g2.fillStyle = "#9ce3a5";
    g2.beginPath(); g2.arc(ox, yMin, 5, 0, Math.PI * 2); g2.fill();
    g2.fillText("最小值 I_C", ox + 8, yMin + 14);

    // Current cursor dot
    const curX = ox + p.offsetPct * gw;
    const curY = oy - (p.Itot / maxI) * gh;
    g2.strokeStyle = "rgba(255,125,110,0.5)"; g2.setLineDash([4, 3]);
    g2.beginPath(); g2.moveTo(curX, oy); g2.lineTo(curX, curY); g2.stroke();
    g2.setLineDash([]);
    g2.fillStyle = "#ff6d5e";
    g2.beginPath(); g2.arc(curX, curY, 6, 0, Math.PI * 2); g2.fill();

    // Stacked bar breakdown on right side of chart canvas
    const bx = 326, bw = 82, barBase = oy;
    const hC = (p.IC / maxI) * gh;
    const hS = (p.Ishift / maxI) * gh;
    g2.fillStyle = "#9ce3a5";
    g2.fillRect(bx, barBase - hC, bw, hC);
    g2.fillStyle = "#ff9d7a";
    g2.fillRect(bx, barBase - hC - hS, bw, hS);
    g2.strokeStyle = "#cfe4dc"; g2.lineWidth = 1;
    g2.strokeRect(bx, barBase - hC - hS, bw, hC + hS);

    g2.fillStyle = "#122624"; g2.font = "700 11.5px system-ui";
    if (hC >= 18) g2.fillText("I_C", bx + 31, barBase - hC / 2 + 4);
    if (hS >= 18) g2.fillText("m·d²", bx + 26, barBase - hC - hS / 2 + 4);

    g2.fillStyle = "#ffdc8c"; g2.font = "600 12px monospace";
    g2.fillText(`${p.ratio.toFixed(2)}× I_C`, bx + 12, barBase - hC - hS - 8);
    g2.fillStyle = "#b8d5c9"; g2.font = "11px system-ui,Microsoft YaHei,sans-serif";
    g2.fillText("平行轴分解", bx + 12, barBase + 18);
    g2.fillText(`${p.sh.formula} + md²`, ox, h2 - 10);

    by("shiftCaption").textContent = playing
      ? (elapsed < 5 ? "第一步：均质细长杆转轴从质心缓缓移向端点，观察 B 杆摆动周期逐渐拉长！"
        : elapsed < 9.5 ? "第二步：转轴到达细杆端点（d = L/2）时，I = mL²/12 + m(L/2)² = mL²/3，恰好是质心轴的 4 倍，周期变为 2 倍！"
        : "第三步：切换为均质圆盘并移至边缘（d = R），I = mR²/2 + mR² = 3/2 mR²（质心轴的 3 倍）。")
      : `当前${p.sh.label}：I(d) = I_C + md² = ${(p.Itot * 1e3).toFixed(3)}×10⁻³ kg·m²，为质心最小值的 ${p.ratio.toFixed(2)} 倍。`;
  }

  function orientParams() {
    const mode = by("orientMode").value;
    const angleDeg = Number(by("axisAngleSlider").value); // 0..90 deg (or slider x% in sliders mode)
    const aspect = Number(by("aspectSlider").value) / 10; // 1.0..3.5
    const keepL = by("keepAngularMomentum").checked;
    const b = 0.22; // short side m
    const a = b * aspect; // long side m
    const m = 0.40;
    const alpha = (angleDeg * Math.PI) / 180;

    if (mode === "plate") {
      // Axis in plane of plate passing through CM at angle alpha from long axis (a)
      // About axis parallel to long side (a): mass dist is along b -> I_min = m b^2 / 12
      // About axis parallel to short side (b): mass dist is along a -> I_max = m a^2 / 12
      const Imin = (m * b * b) / 12;
      const Imax = (m * a * a) / 12;
      const Iz = Imin + Imax;
      const Icur = Imin * Math.cos(alpha) * Math.cos(alpha) + Imax * Math.sin(alpha) * Math.sin(alpha);
      const omega = keepL ? (Imin * 3.8) / Icur : 2.2;
      return { mode, angleDeg, alpha, aspect, a, b, m, Imin, Imax, Iz, Icur, omega, keepL };
    }

    // Sliders mode: thin rod (m_rod=0.10, L=0.60) + two symmetric sliders (m_s=0.15 each) at x in [0.03, 0.285] m
    const xFrac = 0.1 + (angleDeg / 90) * 0.85; // map 0..90 slider to 10%..95% of L/2
    const xPos = xFrac * 0.30;
    const Irod = (0.10 * 0.60 * 0.60) / 12;
    const Imin = Irod + 2 * 0.15 * Math.pow(0.03, 2);
    const Imax = Irod + 2 * 0.15 * Math.pow(0.285, 2);
    const Icur = Irod + 2 * 0.15 * xPos * xPos;
    const omega = keepL ? (Imin * 5.2) / Icur : 2.0;
    return { mode, angleDeg, xFrac, xPos, Irod, Imin, Imax, Icur, omega, keepL };
  }

  function drawOrient() {
    const p = orientParams();
    by("axisAngleLabel").textContent = p.mode === "plate" ? "转轴与长边夹角 α" : "滑块距转轴距离 x";
    by("axisAngleValue").value = p.mode === "plate" ? p.angleDeg + "°" : `${(p.xPos * 100).toFixed(1)} cm`;
    by("aspectValue").value = p.aspect.toFixed(1);
    by("aspectWrap").hidden = p.mode !== "plate";

    // Left Canvas: 3D Projected spinning plate OR dual-slider rod
    const c = by("orientSimCanvas"), g = c.getContext("2d");
    const w = c.width, h = c.height;
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#0d252a"; g.fillRect(0, 0, w, h);

    const cx = w / 2, cy = h / 2 - 4;
    if (p.mode === "plate") {
      // Draw fixed vertical rotation axis through CM
      g.strokeStyle = "#ff6d5e"; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(cx, 24); g.lineTo(cx, h - 48); g.stroke();
      g.fillStyle = "#ff9d7a"; g.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
      g.fillText("过质心固定转轴", cx + 10, 34);

      // Plate corners in body frame: u along long side a, v along short side b
      const ha = 44 * p.aspect * 0.72; // half-length px
      const hb = 44; // half-width px
      const ca = Math.cos(p.alpha), sa = Math.sin(p.alpha);
      const cSpin = Math.cos(spinAngle), sSpin = Math.sin(spinAngle);

      // Rotate in plate plane so chosen axis aligns with screen Y, then spin around Y
      const project = (u, v) => {
        // Coordinates relative to spin axis (y_axis along axis angle alpha from u)
        const yAx = u * ca + v * sa;
        const xPerp = -u * sa + v * ca;
        const x3 = xPerp * cSpin;
        const z3 = xPerp * sSpin;
        const persp = 360 / (360 + z3);
        return [cx + x3 * persp, cy - yAx * persp, z3];
      };
      const pts = [
        project(-ha, -hb), project(ha, -hb),
        project(ha, hb), project(-ha, hb)
      ];

      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      pts.slice(1).forEach(pt => g.lineTo(pt[0], pt[1]));
      g.closePath();
      g.fillStyle = cSpin >= 0 ? "rgba(154,208,223,0.48)" : "rgba(255,207,107,0.42)";
      g.fill();
      g.strokeStyle = "#eaf4ed"; g.lineWidth = 2; g.stroke();

      // Draw body symmetry cross-axes
      const u1 = project(-ha, 0), u2 = project(ha, 0);
      const v1 = project(0, -hb), v2 = project(0, hb);
      g.strokeStyle = "#9ce3a5"; g.lineWidth = 1.6; g.setLineDash([4, 3]);
      g.beginPath(); g.moveTo(u1[0], u1[1]); g.lineTo(u2[0], u2[1]); g.stroke();
      g.strokeStyle = "#ffdc8c";
      g.beginPath(); g.moveTo(v1[0], v1[1]); g.lineTo(v2[0], v2[1]); g.stroke();
      g.setLineDash([]);

      // CM dot
      g.fillStyle = "#ffdc8c"; g.beginPath(); g.arc(cx, cy, 4.5, 0, Math.PI * 2); g.fill();
    } else {
      // 3D perspective spinning rod with 2 symmetric sliding masses
      g.strokeStyle = "#ff6d5e"; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(cx, 24); g.lineTo(cx, h - 48); g.stroke();
      g.fillStyle = "#ff9d7a"; g.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
      g.fillText("竖直转轴（类似芭蕾舞者）", cx + 10, 34);

      const cSpin = Math.cos(spinAngle), sSpin = Math.sin(spinAngle);
      const halfLen = 152;
      const proj = x => {
        const x3 = x * cSpin, z3 = x * sSpin * 0.55;
        const persp = 380 / (380 + z3);
        return [cx + x3 * persp, cy + z3 * 0.35, persp];
      };
      const Lpt = proj(-halfLen), Rpt = proj(halfLen);
      g.strokeStyle = "#dceef2"; g.lineWidth = 6; g.lineCap = "round";
      g.beginPath(); g.moveTo(Lpt[0], Lpt[1]); g.lineTo(Rpt[0], Rpt[1]); g.stroke();

      // Sliding mass blocks
      const sx = p.xFrac * (halfLen - 12);
      [-sx, sx].forEach(pos => {
        const mp = proj(pos);
        const r = 13 * mp[2];
        g.fillStyle = "#ffcf6b"; g.strokeStyle = "#223438"; g.lineWidth = 2;
        g.beginPath(); g.arc(mp[0], mp[1], r, 0, Math.PI * 2); g.fill(); g.stroke();
      });
      g.fillStyle = "#9ce3a5";
      g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill();
    }

    // Bottom readout bar
    g.fillStyle = "#17373d"; g.fillRect(14, h - 42, w - 28, 30);
    g.strokeStyle = "#3a6168"; g.strokeRect(14, h - 42, w - 28, 30);
    g.fillStyle = "#ffdc8c"; g.font = "600 12px monospace";
    g.fillText(`I = ${(p.Icur * 1e3).toFixed(2)}×10⁻³ kg·m²   角速度 ω = ${p.omega.toFixed(2)} rad/s`, 26, h - 22);

    // Right Canvas: Polar Anisotropy Curve (plate) OR I(x) & omega(x) curves (sliders)
    const c2 = by("orientChartCanvas"), g2 = c2.getContext("2d");
    const w2 = c2.width, h2 = c2.height;
    g2.clearRect(0, 0, w2, h2);
    g2.fillStyle = "#0d252a"; g2.fillRect(0, 0, w2, h2);

    if (p.mode === "plate") {
      const pcx = 148, pcy = 136, maxR = 92;
      g2.strokeStyle = "rgba(92,133,128,0.35)"; g2.lineWidth = 1;
      for (const rr of [0.33, 0.66, 1]) {
        g2.beginPath(); g2.arc(pcx, pcy, maxR * rr, 0, Math.PI * 2); g2.stroke();
      }
      g2.beginPath(); g2.moveTo(pcx - maxR - 14, pcy); g2.lineTo(pcx + maxR + 14, pcy); g2.stroke();
      g2.beginPath(); g2.moveTo(pcx, pcy - maxR - 14); g2.lineTo(pcx, pcy + maxR + 14); g2.stroke();

      // Polar plot I(theta)
      g2.strokeStyle = "#ffcf6b"; g2.lineWidth = 2.4;
      g2.beginPath();
      for (let i = 0; i <= 120; i++) {
        const th = (i / 120) * Math.PI * 2;
        const val = p.Imin * Math.cos(th) ** 2 + p.Imax * Math.sin(th) ** 2;
        const r = (val / p.Imax) * maxR;
        const x = pcx + r * Math.cos(th), y = pcy - r * Math.sin(th);
        if (i === 0) g2.moveTo(x, y); else g2.lineTo(x, y);
      }
      g2.closePath();
      g2.fillStyle = "rgba(255,207,107,0.14)"; g2.fill(); g2.stroke();

      // Active angle ray
      const rCur = (p.Icur / p.Imax) * maxR;
      const rx = pcx + rCur * Math.cos(p.alpha), ry = pcy - rCur * Math.sin(p.alpha);
      g2.strokeStyle = "#ff6d5e"; g2.lineWidth = 2.2;
      g2.beginPath(); g2.moveTo(pcx, pcy); g2.lineTo(rx, ry); g2.stroke();
      g2.fillStyle = "#ff6d5e"; g2.beginPath(); g2.arc(rx, ry, 5.5, 0, Math.PI * 2); g2.fill();

      g2.fillStyle = "#dcebe3"; g2.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
      g2.fillText("极坐标 I(α) 各向异性轮廓", 26, 22);
      g2.fillText(p.aspect <= 1.05 ? "正方对称：圆（各方向相等）" : `长宽比 ${p.aspect.toFixed(1)}：花生形（方向差异显著）`, 22, h2 - 14);

      // Right bar summary
      const bx = 292, bw = 136;
      const bar = (y, label, val, color) => {
        const len = Math.max(4, (val / p.Iz) * bw);
        g2.fillStyle = "#b8d5c9"; g2.font = "11.5px system-ui";
        g2.fillText(`${label}: ${(val * 1e3).toFixed(2)}E-3`, bx, y - 5);
        g2.fillStyle = "#193a40"; g2.fillRect(bx, y, bw, 14);
        g2.fillStyle = color; g2.fillRect(bx, y, len, 14);
      };
      bar(66, "I_min (沿长轴)", p.Imin, "#9ce3a5");
      bar(114, "当前 I(α)", p.Icur, "#ff6d5e");
      bar(162, "I_max (沿短轴)", p.Imax, "#ffcf6b");
      bar(210, "I_z (垂直板面)", p.Iz, "#9ad0df");
    } else {
      // Dual plot: I(x) parabola & omega(x) = L / I(x)
      const ox = 48, oy = h2 - 44, gw = w2 - 84, gh = 178;
      g2.strokeStyle = "#5c8580"; g2.lineWidth = 1.4;
      g2.beginPath(); g2.moveTo(ox, oy - gh); g2.lineTo(ox, oy); g2.lineTo(ox + gw, oy); g2.stroke();
      g2.fillStyle = "#b8d5c9"; g2.font = "11.5px system-ui,Microsoft YaHei,sans-serif";
      g2.fillText("质量距离 x 改变 I(x) 与角速度 ω(x)", ox, 24);
      g2.fillText("滑块距转轴距离 x / cm", ox + gw / 2 - 58, oy + 26);

      // I(x) curve (yellow)
      g2.strokeStyle = "#ffcf6b"; g2.lineWidth = 2.4;
      g2.beginPath();
      for (let i = 0; i <= 80; i++) {
        const xf = 0.1 + (i / 80) * 0.85;
        const xp = xf * 0.30;
        const val = p.Irod + 2 * 0.15 * xp * xp;
        const px = ox + (i / 80) * gw;
        const py = oy - (val / (p.Imax * 1.1)) * gh;
        if (i === 0) g2.moveTo(px, py); else g2.lineTo(px, py);
      }
      g2.stroke();

      // omega(x) curve (green)
      const maxOmega = (p.Imin * 5.2) / p.Imin;
      g2.strokeStyle = "#9ce3a5"; g2.lineWidth = 2.4;
      g2.beginPath();
      for (let i = 0; i <= 80; i++) {
        const xf = 0.1 + (i / 80) * 0.85;
        const xp = xf * 0.30;
        const val = p.Irod + 2 * 0.15 * xp * xp;
        const om = p.keepL ? (p.Imin * 5.2) / val : 2.0;
        const px = ox + (i / 80) * gw;
        const py = oy - (om / (maxOmega * 1.1)) * gh;
        if (i === 0) g2.moveTo(px, py); else g2.lineTo(px, py);
      }
      g2.stroke();

      const tCur = p.angleDeg / 90;
      const cx2 = ox + tCur * gw;
      g2.strokeStyle = "rgba(255,109,94,0.55)"; g2.setLineDash([4, 3]);
      g2.beginPath(); g2.moveTo(cx2, oy); g2.lineTo(cx2, oy - gh); g2.stroke();
      g2.setLineDash([]);
      g2.fillStyle = "#ffcf6b"; g2.fillText("— I(x) 转动惯量", ox + 10, 44);
      g2.fillStyle = "#9ce3a5"; g2.fillText("— ω(x) 角速度 (L恒定)", ox + 130, 44);
    }

    by("orientCaption").textContent = playing
      ? (elapsed < 5.5 ? "第一步：长方形薄板过质心转轴从长边（α=0°）转到短边（α=90°），转动惯量明显增大、转速变慢！"
        : elapsed < 9.5 ? "第二步：将薄板改为正方形（a/b=1.0），极坐标轮廓变成正圆——此时面内各方向转动惯量相同！"
        : "第三步：切换为细杆双滑块（芭蕾舞者效应）——质量向转轴收缩时 I 减小、转速 ω 显著加快！")
      : (p.mode === "plate"
        ? `薄板绕过质心轴（α=${p.angleDeg}°）：I = ${(p.Icur * 1e3).toFixed(2)}×10⁻³ kg·m²。只有高度对称（如正方形/球体）时才各向同性！`
        : `细杆双滑块（x=${(p.xPos * 100).toFixed(1)} cm）：把质量移向转轴，I 减小、ω = L/I 迅速增大。`);
  }

  function applyTour() {
    const ramp = (start, len) => Math.max(0, Math.min(1, (elapsed - start) / len));
    if (selected === "axisShift") {
      by("showHeat").checked = true;
      if (elapsed < 9.5) {
        by("shiftShape").value = "rod";
        by("shiftOffset").value = Math.round(100 * ramp(0.4, 8.2));
      } else {
        by("shiftShape").value = "disk";
        by("shiftOffset").value = Math.round(100 * ramp(9.5, 5.0));
      }
      drawShift();
    } else {
      by("keepAngularMomentum").checked = true;
      if (elapsed < 5.5) {
        by("orientMode").value = "plate";
        by("aspectSlider").value = 28;
        by("axisAngleSlider").value = Math.round(90 * ramp(0.4, 4.8));
      } else if (elapsed < 9.5) {
        by("orientMode").value = "plate";
        by("aspectSlider").value = Math.round(28 - 18 * ramp(5.5, 3.0));
        by("axisAngleSlider").value = Math.round(90 * (1 - ramp(5.5, 3.5)));
      } else {
        by("orientMode").value = "sliders";
        by("axisAngleSlider").value = Math.round(90 * (1 - ramp(9.5, 5.0)));
      }
      drawOrient();
    }
  }

  const choices = { axisShift: by("chooseShift"), axisOrient: by("chooseOrient") };
  function updateControls() {
    for (const key of Object.keys(names)) {
      choices[key].setAttribute("aria-pressed", String(key === selected));
      choices[key].textContent = names[key] + (completed(key) ? " ✓" : "");
      by(key + "Panel").hidden = by(key + "Notes").hidden = key !== selected;
    }
    by("extensionCount").textContent = "已看完 " + Object.keys(names).filter(completed).length + " / 2 段";
    by("extensionPlay").textContent = playing ? "暂停" : elapsed >= duration ? "重播演示" : elapsed > 0 ? "继续播放" : "播放演示";
    for (const input of by(selected + "Panel").querySelectorAll("input, select")) input.disabled = playing;
    by("extensionProgress").value = elapsed;
    by("extensionTime").textContent = Math.floor(elapsed) + " / " + duration + " 秒";
  }

  function remember() {
    const seconds = elapsed === duration ? duration : Math.floor(elapsed);
    if (seconds > (watched[selected] || 0)) { watched[selected] = seconds; save(); }
  }

  function pause() {
    if (!playing) return;
    cancelAnimationFrame(rafTour); playing = false; remember(); updateControls();
  }

  function tourTick(now) {
    if (!playing) return;
    if (document.hidden || by("extension").hidden) { pause(); return; }
    if (now - lastTick >= 90) {
      elapsed = Math.min(duration, elapsed + Math.min(now - lastTick, 250) / 1000);
      lastTick = now;
      applyTour();
      if (elapsed >= duration) { pause(); updatePrintGate(); return; }
      remember();
      by("extensionProgress").value = elapsed;
      by("extensionTime").textContent = Math.floor(elapsed) + " / " + duration + " 秒";
    }
    rafTour = requestAnimationFrame(tourTick);
  }

  // Background physics loop so rigid bodies always visibly oscillate/rotate
  function animLoop(now) {
    const dt = animLast ? Math.min(0.05, (now - animLast) / 1000) : 0.016;
    animLast = now;
    if (!document.hidden && !by("extension").hidden) {
      oscTime += dt;
      if (selected === "axisShift") {
        drawShift();
      } else {
        const p = orientParams();
        spinAngle += p.omega * dt;
        drawOrient();
      }
    }
    animRaf = requestAnimationFrame(animLoop);
  }

  function select(key) {
    pause(); selected = key;
    elapsed = watched[key] || 0;
    if (elapsed) applyTour();
    updateControls();
    if (key === "axisShift") drawShift(); else drawOrient();
  }

  for (const [key, button] of Object.entries(choices)) button.onclick = () => select(key);
  by("extensionPlay").onclick = () => {
    if (playing) { pause(); return; }
    if (elapsed >= duration) elapsed = 0;
    playing = true;
    const scene = by(selected + "Scene");
    const rect = scene.getBoundingClientRect();
    if (rect.bottom < 110 || rect.top > innerHeight - 60) scene.scrollIntoView({ block: "center" });
    applyTour(); updateControls(); lastTick = performance.now(); rafTour = requestAnimationFrame(tourTick);
  };

  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (playing && entry.target === by(selected + "Scene") && !entry.isIntersecting) pause();
    }
  });
  for (const key of Object.keys(names)) visibility.observe(by(key + "Scene"));
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  window.addEventListener("pagehide", pause);

  for (const id of ["shiftShape", "shiftOffset", "shiftMass", "showHeat"]) {
    by(id).addEventListener("input", drawShift);
    by(id).addEventListener("change", drawShift);
  }
  for (const id of ["orientMode", "axisAngleSlider", "aspectSlider", "keepAngularMomentum"]) {
    by(id).addEventListener("input", drawOrient);
    by(id).addEventListener("change", drawOrient);
  }

  by("extensionDiscussion").value = draft.extensionDiscussion || "";
  by("extensionDiscussion").oninput = () => { draft.extensionDiscussion = by("extensionDiscussion").value; save(); };

  drawShift();
  drawOrient();
  select(selected);
  animRaf = requestAnimationFrame(animLoop);
  return { names, duration, completed, pause, select };
}
