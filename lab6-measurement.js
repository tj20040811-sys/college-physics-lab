"use strict";

function calculationChecks(record) {
  const st = magneticStats(record);
  const a = st.axial, h = st.helmholtz;
  const closeVal = (input, target, absTol, relTol) => {
    const v = parseNum(input);
    return Number.isFinite(v) && Number.isFinite(target) && Math.abs(v - target) <= Math.max(absTol, Math.abs(target) * relTol);
  };
  const r0 = a.rows[0], r5 = a.rows[5];
  return [
    !!r0 && Number.isFinite(r0.bmMeas1e5) && closeVal(record?.checkBmMeas0, r0.bmMeas1e5, 0.08, 0.025),
    !!r0 && Number.isFinite(r0.bmCalc1e5) && closeVal(record?.checkBmCalc0, r0.bmCalc1e5, 0.08, 0.025),
    !!r5 && Number.isFinite(r5.bmMeas1e5) && closeVal(record?.checkBmMeas5, r5.bmMeas1e5, 0.08, 0.025),
    !!h && h.count > 0 && Number.isFinite(h.halfDiffPct) && closeVal(record?.checkUniformityPct, h.halfDiffPct, 0.15, 0.08)
  ];
}

let measurementSnapshot = () => null;

function initLab6Measurement() {
  let data;
  const mode = () => by("mode").value;
  function persist() {
    if (draft.measurements) { draft.measurements[mode()] = data; save(); return; }
    try { localStorage.setItem(measurementKey(mode()), JSON.stringify(data)); showSaveStatus(true); }
    catch { showSaveStatus(false); }
  }

  function emptyGrid(demo) {
    if (demo) return lab6Demo.gridUm.map(row => [...row]);
    return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(""));
  }

  function emptyRecord(demo) {
    return {
      instrument: demo ? "ZE-1A / ZE-2 / 探测线圈 (N=6100)" : "",
      major: "",
      labDate: "",
      procedurePlan: "",
      work: "",
      note: "",
      N: demo ? lab6Demo.N : String(DEFAULT_N),
      d0Mm: demo ? lab6Demo.d0Mm : String(DEFAULT_D0_MM.toFixed(1)),
      N0: demo ? lab6Demo.N0 : String(DEFAULT_N0),
      Rm: demo ? lab6Demo.Rm : DEFAULT_R_M.toFixed(3),
      Rs: demo ? lab6Demo.Rs : DEFAULT_RS_OHM.toFixed(1),
      uRs1Mv: demo ? lab6Demo.uRs1Mv : DEFAULT_URS1_MV.toFixed(1),
      uRs2Mv: demo ? lab6Demo.uRs2Mv : DEFAULT_URS2_MV.toFixed(1),
      axialUm: demo ? [...lab6Demo.axialUm] : Array(AXIAL_XS_CM.length).fill(""),
      gridUm: emptyGrid(demo),
      checkBmMeas0: "",
      checkBmCalc0: "",
      checkBmMeas5: "",
      checkUniformityPct: ""
    };
  }

  function validStored(obj) {
    return obj && Array.isArray(obj.axialUm) && obj.axialUm.length === AXIAL_XS_CM.length
      && Array.isArray(obj.gridUm) && obj.gridUm.length === GRID_SIZE
      && obj.gridUm.every(row => Array.isArray(row) && row.length === GRID_SIZE);
  }

  function makeNumInput(val, step, ph, labelText, minV, maxV, onChange) {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = step;
    inp.placeholder = ph;
    inp.value = val ?? "";
    inp.setAttribute("aria-label", labelText);
    inp.oninput = () => {
      const hint = by("readingHint");
      const v = inp.value.trim();
      if (v !== "" && (Number.isNaN(Number(v)) || Number(v) < minV || Number(v) > maxV)) {
        hint.textContent = `${labelText} 应在 ${minV}–${maxV} 范围内。`;
        return;
      }
      hint.textContent = "";
      onChange(v);
      persist();
      render();
    };
    return inp;
  }

  function load() {
    by("readingHint").textContent = "";
    const demo = mode() === "demo";
    const stored = storedMeasurement(mode());
    data = validStored(stored) ? stored : emptyRecord(demo);

    const fieldMap = {
      instrument: "instrument", major: "major", labDate: "labDate",
      procedurePlan: "procedurePlan", work: "work", note: "note",
      paramN: "N", paramD0Mm: "d0Mm", paramN0: "N0", paramRm: "Rm",
      paramRs: "Rs", paramURs1Mv: "uRs1Mv", paramURs2Mv: "uRs2Mv",
      checkBmMeas0: "checkBmMeas0", checkBmCalc0: "checkBmCalc0",
      checkBmMeas5: "checkBmMeas5", checkUniformityPct: "checkUniformityPct"
    };
    for (const [id, key] of Object.entries(fieldMap)) {
      const node = by(id);
      if (node) node.value = data[key] ?? "";
    }

    // 表 6-1: axial 10 positions
    const aBody = by("axialTable").querySelector("tbody");
    aBody.replaceChildren();
    const rowUm = aBody.insertRow();
    const lblUm = rowUm.insertCell(); lblUm.textContent = "毫伏表读数 Uₘ / mV"; lblUm.className = "row-label";
    AXIAL_XS_CM.forEach((xCm, i) => {
      rowUm.insertCell().append(makeNumInput(data.axialUm[i], "0.1", "0.0", `x=${xCm.toFixed(2)} cm 处 U_m / mV`, 0, 500, v => { data.axialUm[i] = v; }));
    });
    const rowMeas = aBody.insertRow();
    const lblM = rowMeas.insertCell(); lblM.textContent = "Bₘ测 / (10⁻⁵ T)"; lblM.className = "row-label";
    AXIAL_XS_CM.forEach(() => { const c = rowMeas.insertCell(); c.className = "computed"; });

    const rowCalc = aBody.insertRow();
    const lblC = rowCalc.insertCell(); lblC.textContent = "Bₘ计 / (10⁻⁵ T)"; lblC.className = "row-label";
    AXIAL_XS_CM.forEach(() => { const c = rowCalc.insertCell(); c.className = "computed"; });

    const rowEr = aBody.insertRow(); rowEr.className = "error-row";
    const lblE = rowEr.insertCell(); lblE.textContent = "相对误差 Eᵣ / %"; lblE.className = "row-label";
    AXIAL_XS_CM.forEach(() => { const c = rowEr.insertCell(); c.className = "computed"; });

    // 表 6-2: 7x7 Helmholtz grid
    const hBody = by("helmholtzTable").querySelector("tbody");
    hBody.replaceChildren();
    for (let r = 0; r < GRID_SIZE; r++) {
      const tr = hBody.insertRow();
      tr.append(el("th", String(r + 1)));
      for (let c = 0; c < GRID_SIZE; c++) {
        const td = tr.insertCell();
        td.append(makeNumInput(data.gridUm[r][c], "0.1", "0.0", `网格 (${r + 1},${c + 1}) U_m / mV`, 0, 500, v => { data.gridUm[r][c] = v; }));
      }
    }

    render();
  }

  function render() {
    const { st } = magneticSummary(data);
    const p = st.params, a = st.axial, h = st.helmholtz;

    if (by("Nd02Out")) by("Nd02Out").textContent = `${p.nd02.toFixed(4)} m²`;
    if (by("I1Out")) by("I1Out").textContent = `${(p.I1 * 1000).toFixed(2)} mA`;
    if (by("I2Out")) by("I2Out").textContent = `${(p.I2 * 1000).toFixed(2)} mA`;

    // Update 表 6-1 computed rows
    const aRows = by("axialTable").querySelector("tbody").rows;
    a.rows.forEach((r, i) => {
      aRows[1].cells[i + 1].textContent = Number.isFinite(r.bmMeas1e5) ? r.bmMeas1e5.toFixed(3) : "";
      aRows[2].cells[i + 1].textContent = Number.isFinite(r.bmCalc1e5) ? r.bmCalc1e5.toFixed(3) : "";
      aRows[3].cells[i + 1].textContent = Number.isFinite(r.erPct) ? r.erPct.toFixed(2) : "";
    });

    // Update 表 6-2 cell heatmap tints
    const hRows = by("helmholtzTable").querySelector("tbody").rows;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const td = hRows[r].cells[c + 1];
        td.classList.remove("cell-uniform", "cell-edge");
        const val = h.matrix[r][c];
        if (Number.isFinite(val) && Number.isFinite(h.mean) && h.mean > 0) {
          const devPct = Math.abs(val - h.mean) / h.mean * 100;
          td.classList.add(devPct <= UNIFORM_LIMIT_PCT ? "cell-uniform" : "cell-edge");
        }
      }
    }

    drawAxialPlot(by("plot"), data);
    drawHelmholtzMap(by("helmholtzPlot"), data);

    // Summary stat cards
    const stats = by("stats");
    stats.replaceChildren();
    const grid = el("div"); grid.className = "lab6-stats-grid";

    const c1 = el("div"); c1.className = "lab6-stat-card";
    c1.append(
      el("h4", "探测与励磁线圈参数"),
      el("p", `探测线圈：N = ${p.N} 匝，d₀ = ${p.d0Mm.toFixed(1)} mm`),
      el("p", `常数 Nd₀² = ${p.nd02.toFixed(4)} m²`),
      el("p", `励磁电流：I₁ = ${(p.I1 * 1000).toFixed(2)} mA（单），I₂ = ${(p.I2 * 1000).toFixed(2)} mA（双）`)
    );
    grid.append(c1);

    const c2 = el("div"); c2.className = "lab6-stat-card";
    c2.append(el("h4", "表 6-1 · 轴线误差汇总"));
    if (a.validCount) {
      c2.append(
        el("p", `有效测点：${a.validCount} / 10`),
        el("p", `平均相对误差 Ēᵣ = ${a.meanErPct.toFixed(2)}%`),
        el("p", `最大相对误差 Eᵣ,ₘₐₓ = ${a.maxErPct.toFixed(2)}%（x = ${a.maxErX.toFixed(2)} cm）`)
      );
    } else c2.append(el("p", "请填写表 6-1 至少一组 U_m 读数。"));
    grid.append(c2);

    const c3 = el("div"); c3.className = "lab6-stat-card";
    c3.append(el("h4", "表 6-2 · 中心 49 点均匀性判定"));
    if (h.count) {
      c3.append(
        el("p", `有效测点：${h.count} / 49，Ū = ${h.mean.toFixed(2)} mV`),
        el("p", `Uₘₐₓ = ${h.max.toFixed(1)} mV (${h.maxPos[0]},${h.maxPos[1]})，Uₘᵢₙ = ${h.min.toFixed(1)} mV (${h.minPos[0]},${h.minPos[1]})`)
      );
      const vp = el("p");
      const vspan = el("span", `相对偏差 ±${h.halfDiffPct.toFixed(2)}%（${h.isUniform ? "满足 ±2.0% 均匀条件" : "超出 ±2.0% 范围"}）`);
      vspan.className = h.isUniform ? "verdict-ok" : "verdict-warn";
      vp.append(vspan); c3.append(vp);
    } else c3.append(el("p", "请填写表 6-2 的 7×7 网格读数。"));
    grid.append(c3);

    stats.append(grid);
  }

  const inputBindings = {
    instrument: "instrument", major: "major", labDate: "labDate",
    procedurePlan: "procedurePlan", work: "work", note: "note",
    paramN: "N", paramD0Mm: "d0Mm", paramN0: "N0", paramRm: "Rm",
    paramRs: "Rs", paramURs1Mv: "uRs1Mv", paramURs2Mv: "uRs2Mv",
    checkBmMeas0: "checkBmMeas0", checkBmCalc0: "checkBmCalc0",
    checkBmMeas5: "checkBmMeas5", checkUniformityPct: "checkUniformityPct"
  };
  for (const [id, key] of Object.entries(inputBindings)) {
    const node = by(id);
    if (!node) continue;
    node.oninput = () => {
      data[key] = node.value;
      persist();
      render();
    };
  }

  const inferBtn = by("inferD0Btn");
  if (inferBtn) {
    inferBtn.onclick = () => {
      const p = magneticStats(data).params;
      const u0 = parseNum(data.axialUm[0]);
      const est = inferD0FromX0(u0, p.N, p.N0, p.Rm, p.I1);
      if (!Number.isFinite(est)) {
        by("readingHint").textContent = "请先在表 6-1 填写 x = 0.00 cm 处的有效 U_m 读数。";
        return;
      }
      const rounded = est.toFixed(2);
      data.d0Mm = rounded;
      by("paramD0Mm").value = rounded;
      by("readingHint").textContent = `已由 x = 0 处读数 ${u0.toFixed(1)} mV 反推等效外径 d₀ = ${rounded} mm。`;
      persist();
      render();
    };
  }

  by("check").onclick = () => {
    const st = magneticStats(data);
    if (!st.axial.validCount || !st.helmholtz.count) {
      by("mathFeedback").textContent = "请先填写表 6-1（至少包含 x=0 与 x=5 cm）和表 6-2，再填入 4 个核对值。";
      return;
    }
    const flags = calculationChecks(data);
    const labels = ["Bₘ测(0)", "Bₘ计(0)", "Bₘ测(5 cm)", "49 点相对差值 ±%"];
    const wrong = labels.filter((_, i) => !flags[i]);
    by("mathFeedback").textContent = wrong.length === 0
      ? `核对通过！x=0 处 Bₘ测 = ${st.axial.rows[0].bmMeas1e5.toFixed(3)}×10⁻⁵ T，均匀性 ±${st.helmholtz.halfDiffPct.toFixed(2)}%。`
      : `请再复核：${wrong.join("、")}。注意 MKS 单位换算（mV→V，mm→m，cm→m）。`;
    updateReferenceGate();
  };

  by("mode").onchange = load;
  measurementSnapshot = targetMode => targetMode === mode() ? structuredClone(data) : storedMeasurement(targetMode);
  load();
}
