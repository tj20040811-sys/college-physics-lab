"use strict";

function calculationChecks(record) {
  const st = youngsStats(record);
  const m = st.modulus, f = st.fit;
  const closeVal = (input, target, absTol, relTol) => {
    const v = parseNum(input);
    return Number.isFinite(v) && Number.isFinite(target) && Math.abs(v - target) <= Math.max(absTol, Math.abs(target) * relTol);
  };
  const closeUnc = (input, rawUnc, roundedUnc, absTol) => {
    const v = parseNum(input);
    if (!Number.isFinite(v) || v <= 0) return false;
    return Math.abs(v - rawUnc) <= Math.max(absTol, rawUnc * 0.15)
      || Math.abs(v - roundedUnc) <= Math.max(absTol, roundedUnc * 0.15);
  };
  return [
    !!m && closeVal(record?.eMeanInput, m.e11, 0.03, 0.015),
    !!m && closeUnc(record?.eUncInput, m.unc11, m.roundedUnc11.value, 0.015),
    !!f && Number.isFinite(f.slope) && closeVal(record?.slopeInput, f.slope, 0.01, 0.02),
    !!f && Number.isFinite(f.eFit11) && closeVal(record?.eFitInput, f.eFit11, 0.03, 0.02)
  ];
}

let measurementSnapshot = () => null;

function initLab2Measurement() {
  let data;
  const mode = () => by("mode").value;
  function persist() {
    if (draft.measurements) { draft.measurements[mode()] = data; save(); return; }
    try { localStorage.setItem(measurementKey(mode()), JSON.stringify(data)); showSaveStatus(true); }
    catch { showSaveStatus(false); }
  }

  function emptyRecord(demo) {
    return {
      instrument: demo ? "金属弹性模量测定仪 / 镜尺组 / 千分尺" : "",
      major: "",
      labDate: "",
      procedurePlan: "",
      work: "",
      note: "",
      dZeroMm: demo ? lab2Demo.dZeroMm : "0.000",
      dRaw: demo ? [...lab2Demo.dRaw] : Array(D_SAMPLE_COUNT).fill(""),
      caliperZeroMm: demo ? lab2Demo.caliperZeroMm : "0.00",
      L: demo ? lab2Demo.L : "",
      dL: demo ? lab2Demo.dL : String(DEFAULT_DL_MM),
      x1: demo ? lab2Demo.x1 : "",
      x2: demo ? lab2Demo.x2 : "",
      R: demo ? lab2Demo.R : "",
      dR: demo ? lab2Demo.dR : String(DEFAULT_DR_MM),
      b: demo ? lab2Demo.b : "",
      db: demo ? lab2Demo.db : String(DEFAULT_DB_MM),
      m: demo ? lab2Demo.m : String(DEFAULT_M_G),
      relDmPct: demo ? lab2Demo.relDmPct : String(DEFAULT_REL_DM_PCT),
      nUp: demo ? [...lab2Demo.nUp] : Array(LOAD_COUNT).fill(""),
      nDown: demo ? [...lab2Demo.nDown] : Array(LOAD_COUNT).fill(""),
      eMeanInput: "",
      eUncInput: "",
      slopeInput: "",
      eFitInput: ""
    };
  }

  function validStored(obj) {
    return obj && Array.isArray(obj.dRaw) && obj.dRaw.length === D_SAMPLE_COUNT
      && Array.isArray(obj.nUp) && obj.nUp.length === LOAD_COUNT
      && Array.isArray(obj.nDown) && obj.nDown.length === LOAD_COUNT;
  }

  function makeNumInput(val, step, placeholder, labelText, minV, maxV, onChange) {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = step;
    inp.placeholder = placeholder;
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

    for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "dZeroMm", "caliperZeroMm", "x1", "x2", "eMeanInput", "eUncInput", "slopeInput", "eFitInput"]) {
      const node = by(id);
      if (node) node.value = data[id] ?? "";
    }

    // Build Table 2-1: wire diameter d (6 cols)
    const dBody = by("diameterTable").querySelector("tbody");
    dBody.replaceChildren();
    const trRaw = dBody.insertRow();
    trRaw.append(el("td", "d'ᵢ / mm"));
    trRaw.lastChild.className = "row-label";
    for (let i = 0; i < D_SAMPLE_COUNT; i++) {
      trRaw.insertCell().append(makeNumInput(data.dRaw[i], "0.001", "0.000", `金属丝直径读数 第 ${i + 1} 次`, 0, 10, v => { data.dRaw[i] = v; }));
    }
    const dash = trRaw.insertCell(); dash.textContent = "—";

    const trCorr = dBody.insertRow();
    trCorr.className = "corrected-row";
    const lblC = trCorr.insertCell(); lblC.textContent = "dᵢ = d'ᵢ − d₀"; lblC.className = "row-label";
    for (let i = 0; i < D_SAMPLE_COUNT; i++) { const c = trCorr.insertCell(); c.className = "computed"; }
    const avgC = trCorr.insertCell(); avgC.className = "computed";

    // Build Table 2-2: L, dL, R, dR, b, db, m, relDmPct
    const pBody = by("paramTable").querySelector("tbody");
    pBody.replaceChildren();
    const pRow = pBody.insertRow();
    const pDefs = [
      ["L", "0.5", "655", "金属丝长度 L / mm", 50, 2000],
      ["dL", "0.5", "5", "ΔL / mm", 0, 100],
      ["R", "1", "1400", "镜尺距 R / mm", 100, 5000],
      ["dR", "1", "20", "ΔR / mm", 0, 500],
      ["b", "0.02", "73.90", "光杠杆臂长 b / mm", 10, 300],
      ["db", "0.05", "0.5", "Δb / mm", 0, 20],
      ["m", "1", "1000", "单块砝码质量 m / g", 50, 5000],
      ["relDmPct", "0.1", "3.0", "Δm/m (%)", 0, 20]
    ];
    pDefs.forEach(([key, step, ph, lbl, minV, maxV]) => {
      const inp = makeNumInput(data[key], step, ph, lbl, minV, maxV, v => { data[key] = v; });
      inp.id = "param_" + key;
      pRow.insertCell().append(inp);
    });

    // Build Table 2-3: paired 5 rows (1..5 left, 6..10 right)
    const sBody = by("scaleTable").querySelector("tbody");
    sBody.replaceChildren();
    for (let i = 0; i < LOAD_PAIRS; i++) {
      const j = i + LOAD_PAIRS;
      const tr = sBody.insertRow();
      tr.insertCell().textContent = String(i + 1);
      tr.insertCell().textContent = (i * (parseNum(data.m) || DEFAULT_M_G) / 1000).toFixed(3);
      tr.insertCell().append(makeNumInput(data.nUp[i], "0.01", "0.00", `加力读数 n_${i + 1}`, 0, 30, v => { data.nUp[i] = v; }));
      tr.insertCell().append(makeNumInput(data.nDown[i], "0.01", "0.00", `减力读数 n_${i + 1}#`, 0, 30, v => { data.nDown[i] = v; }));
      const avgL = tr.insertCell(); avgL.className = "computed";

      const idxR = tr.insertCell(); idxR.textContent = String(j + 1); idxR.className = "pair-sep";
      tr.insertCell().textContent = (j * (parseNum(data.m) || DEFAULT_M_G) / 1000).toFixed(3);
      tr.insertCell().append(makeNumInput(data.nUp[j], "0.01", "0.00", `加力读数 n_${j + 1}`, 0, 30, v => { data.nUp[j] = v; }));
      tr.insertCell().append(makeNumInput(data.nDown[j], "0.01", "0.00", `减力读数 n_${j + 1}#`, 0, 30, v => { data.nDown[j] = v; }));
      const avgR = tr.insertCell(); avgR.className = "computed";
      const diffC = tr.insertCell(); diffC.className = "computed";
    }
    const foot = sBody.insertRow();
    foot.className = "summary-row";
    const fLabel = foot.insertCell(); fLabel.colSpan = 10; fLabel.style.textAlign = "right";
    fLabel.textContent = "平均逐差值 δn'̄ (cm) / 单块砝码伸长读数 δn = δn'̄/5 (cm)：";
    const fVal = foot.insertCell(); fVal.className = "computed";

    render();
  }

  function render() {
    const { st } = youngsSummary(data);

    // Update Table 2-1 computed row
    const dCorrRow = by("diameterTable").querySelector("tbody").rows[1];
    for (let i = 0; i < D_SAMPLE_COUNT; i++) {
      const raw = parseNum(data.dRaw[i]);
      dCorrRow.cells[i + 1].textContent = Number.isNaN(raw) ? "" : (raw - st.diameter.d0Mm).toFixed(3);
    }
    dCorrRow.cells[D_SAMPLE_COUNT + 1].textContent = st.diameter.n ? st.diameter.mean.toFixed(3) : "";

    // Stadia R helper output
    const stadiaOut = by("stadiaOut");
    if (stadiaOut) {
      stadiaOut.textContent = Number.isFinite(st.params.rStadiaMm)
        ? `${st.params.rStadiaCm.toFixed(1)} cm (${st.params.rStadiaMm.toFixed(0)} mm)`
        : "—";
    }
    const caliperOut = by("caliperNote");
    if (caliperOut) {
      caliperOut.textContent = st.params.caliperZeroMm !== 0 && Number.isFinite(st.params.b)
        ? `修正后 b = ${st.params.b.toFixed(2)} mm`
        : "Δb = 0.5 mm";
    }

    // Update Table 2-3 mass labels, averages, diffs & summary
    const sRows = by("scaleTable").querySelector("tbody").rows;
    const stepKg = st.params.mKg;
    for (let i = 0; i < LOAD_PAIRS; i++) {
      const j = i + LOAD_PAIRS;
      const tr = sRows[i];
      tr.cells[1].textContent = (i * stepKg).toFixed(3);
      tr.cells[4].textContent = Number.isFinite(st.scale.rows[i].avg) ? st.scale.rows[i].avg.toFixed(3) : "";
      tr.cells[6].textContent = (j * stepKg).toFixed(3);
      tr.cells[9].textContent = Number.isFinite(st.scale.rows[j].avg) ? st.scale.rows[j].avg.toFixed(3) : "";
      tr.cells[10].textContent = Number.isFinite(st.scale.diffs[i].diff) ? st.scale.diffs[i].diff.toFixed(3) : "";
    }
    const footCell = sRows[LOAD_PAIRS].cells[1];
    footCell.textContent = st.scale.nDiff
      ? `${st.scale.diffMean.toFixed(3)} / ${st.scale.deltaN.toFixed(4)}`
      : "—";

    // Render SVG plot
    drawYoungsPlot(by("plot"), data);

    // Render summary & uncertainty breakdown cards
    const stats = by("stats");
    stats.replaceChildren();
    const grid = el("div"); grid.className = "lab2-stats-grid";

    const c1 = el("div"); c1.className = "lab2-stat-card";
    c1.append(el("h4", "直接测量量与逐差统计"));
    if (st.diameter.n) {
      c1.append(el("p", `直径 d̄ = ${st.diameter.mean.toFixed(3)} mm（d₀ = ${st.diameter.d0Mm.toFixed(3)} mm）`));
      if (Number.isFinite(st.diameter.sd)) {
        c1.append(el("p", `S_d = ${st.diameter.sd.toFixed(5)} mm，Δ_d = ${st.diameter.delta.toFixed(4)} mm`));
      }
    } else c1.append(el("p", "请填写表 2-1 的金属丝直径读数。"));
    if (st.scale.nDiff) {
      c1.append(el("p", `δn'̄ = ${st.scale.diffMean.toFixed(3)} cm，δn = ${st.scale.deltaN.toFixed(4)} cm`));
      if (Number.isFinite(st.scale.diffSd)) {
        c1.append(el("p", `S_δn' = ${st.scale.diffSd.toFixed(4)} cm，Δ_δn' = ${st.scale.diffDelta.toFixed(4)} cm`));
      }
    } else c1.append(el("p", "请填写表 2-3 的增减砝码读数。"));
    grid.append(c1);

    const c2 = el("div"); c2.className = "lab2-stat-card";
    c2.append(el("h4", "弹性模量 E 计算结果"));
    if (st.modulus) {
      c2.append(
        el("p", `逐差法 Ē = ${st.modulus.e11.toFixed(3)} × 10¹¹ Pa`),
        el("p", `相对不确定度 Δ_E / E = ${(st.modulus.relE * 100).toFixed(2)}%`),
        el("p", `绝对不确定度 Δ_E = ${st.modulus.unc11.toFixed(3)} → ${st.modulus.roundedUnc11.text} × 10¹¹ Pa`)
      );
      const res = el("p"); res.append(el("strong", `最终结果：E = ${st.modulus.resultText}`));
      c2.append(res);
    } else c2.append(el("p", "请完整填写表 2-1、表 2-2（L, R, b）与表 2-3。"));
    if (st.fit && Number.isFinite(st.fit.slope)) {
      c2.append(el("p", `作图法斜率 k = ${st.fit.slope.toFixed(4)} cm/kg（R² = ${st.fit.r2.toFixed(5)}）`));
      if (Number.isFinite(st.fit.eFit11)) c2.append(el("p", `作图法 E_图解 = ${st.fit.eFit11.toFixed(3)} × 10¹¹ Pa`));
    }
    grid.append(c2);
    stats.append(grid);

    if (st.modulus) {
      const c3 = el("div"); c3.className = "lab2-stat-card";
      c3.append(el("h4", "6 项相对不确定度平方贡献占比（辅助回答思考题 2）"));
      const wrap = el("div"); wrap.className = "unc-breakdown";
      st.modulus.terms.forEach(t => {
        const row = el("div"); row.className = "unc-item";
        row.append(el("span", `${t.label} (${(t.rel * 100).toFixed(2)}%)`));
        const track = el("div"); track.className = "unc-track";
        const bar = el("div"); bar.className = "unc-bar" + (t.share >= 0.2 ? " major" : "");
        bar.style.width = `${Math.max(2, t.share * 100).toFixed(1)}%`;
        track.append(bar);
        row.append(track, el("strong", `${(t.share * 100).toFixed(1)}%`));
        wrap.append(row);
      });
      c3.append(wrap);
      stats.append(c3);
    }
  }

  for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "dZeroMm", "caliperZeroMm", "x1", "x2", "eMeanInput", "eUncInput", "slopeInput", "eFitInput"]) {
    const node = by(id);
    if (!node) continue;
    node.oninput = () => {
      data[id] = node.value;
      persist();
      render();
    };
  }

  const applyStadia = by("applyStadia");
  if (applyStadia) {
    applyStadia.onclick = () => {
      const { st } = youngsSummary(data);
      if (!Number.isFinite(st.params.rStadiaMm)) {
        by("readingHint").textContent = "请先填写有效的视距丝读数 x₁、x₂（且 x₂ > x₁）。";
        return;
      }
      const rRounded = String(Math.round(st.params.rStadiaMm));
      data.R = rRounded;
      const rInput = by("param_R");
      if (rInput) rInput.value = rRounded;
      by("readingHint").textContent = "";
      persist();
      render();
    };
  }

  by("check").onclick = () => {
    const st = youngsStats(data);
    if (!st.modulus || !st.fit || !Number.isFinite(st.fit.eFit11)) {
      by("mathFeedback").textContent = "请先完整填写表 2-1、表 2-2（L, R, b）和表 2-3，并填入全部 4 个计算值。";
      return;
    }
    const flags = calculationChecks(data);
    const labels = ["逐差法 Ē", "不确定度 Δ_E", "拟合斜率 k", "作图法 E"];
    const wrong = labels.filter((_, i) => !flags[i]);
    by("mathFeedback").textContent = wrong.length === 0
      ? `核对通过！E = ${st.modulus.resultText}，作图法 E_图解 = ${st.fit.eFit11.toFixed(3)} × 10¹¹ Pa。`
      : `请再复核：${wrong.join("、")}。注意单位换算（mm→m，cm→m）与系数 16。`;
    updateReferenceGate();
  };

  by("mode").onchange = load;
  measurementSnapshot = targetMode => targetMode === mode() ? structuredClone(data) : storedMeasurement(targetMode);
  load();
}
