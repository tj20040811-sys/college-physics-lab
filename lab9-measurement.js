"use strict";

function calculationChecks(record) {
  const st = fhStats(record);
  const closeVal = (input, target, absTol, relTol) => {
    const v = parseNum(input);
    return Number.isFinite(v) && Number.isFinite(target) && Math.abs(v - target) <= Math.max(absTol, Math.abs(target) * relTol);
  };
  return [
    st.n === 3 && closeVal(record?.checkDiff1, st.diffs3[0], 0.15, 0.02),
    st.n === 3 && closeVal(record?.checkDiff2, st.diffs3[1], 0.15, 0.02),
    Number.isFinite(st.vgMean) && closeVal(record?.checkVg, st.vgMean, 0.08, 0.015),
    Number.isFinite(st.erPct) && closeVal(record?.checkEr, st.erPct, 0.15, 0.08)
  ];
}

let measurementSnapshot = () => null;

function initLab9Measurement() {
  let data;
  const mode = () => by("mode").value;

  function persist() {
    if (draft.measurements) { draft.measurements[mode()] = data; save(); return; }
    try { localStorage.setItem(measurementKey(mode()), JSON.stringify(data)); showSaveStatus(true); }
    catch { showSaveStatus(false); }
  }

  function emptyRecord(demo) {
    return {
      instrument: demo ? "FD-FH-I / CS-4125A" : "",
      instrumentId: demo ? lab9Demo.instrumentId : "",
      major: "",
      labDate: "",
      procedurePlan: "",
      work: "",
      note: "",
      vf: demo ? lab9Demo.vf : "",
      vp: demo ? lab9Demo.vp : "",
      vg1: demo ? lab9Demo.vg1 : "",
      vg2Max: demo ? lab9Demo.vg2Max : "85",
      ipRange: demo ? lab9Demo.ipRange : "10 nA",
      vg2Unit: demo ? lab9Demo.vg2Unit : "x10v",
      vg2: demo ? [...lab9Demo.vg2] : Array(TABLE_SLOTS).fill(""),
      ip: demo ? [...lab9Demo.ip] : Array(TABLE_SLOTS).fill(""),
      peaks: demo ? [...lab9Demo.peaks] : Array(PEAK_COUNT).fill(""),
      checkDiff1: "",
      checkDiff2: "",
      checkVg: "",
      checkEr: ""
    };
  }

  function validStored(obj) {
    return obj && Array.isArray(obj.vg2) && obj.vg2.length === TABLE_SLOTS
      && Array.isArray(obj.ip) && obj.ip.length === TABLE_SLOTS
      && Array.isArray(obj.peaks) && obj.peaks.length === PEAK_COUNT;
  }

  function makeCellInput(val, step, ph, labelText, minV, maxV, onChange, checkLimit) {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = step;
    inp.placeholder = ph;
    inp.value = val ?? "";
    inp.setAttribute("aria-label", labelText);
    const updateLimitClass = () => {
      if (!checkLimit) return;
      const n = parseNum(inp.value);
      inp.classList.toggle("over-limit", Number.isFinite(n) && checkLimit(n));
    };
    updateLimitClass();
    inp.oninput = () => {
      const hint = by("readingHint");
      const v = inp.value.trim();
      if (v !== "" && (Number.isNaN(Number(v)) || Number(v) < minV || Number(v) > maxV)) {
        hint.textContent = `${labelText} 应在 ${minV}–${maxV} 范围内。`;
        return;
      }
      updateLimitClass();
      if (checkLimit && v !== "" && checkLimit(Number(v))) {
        hint.textContent = "注意：V_G2 实际电压设定终止值严禁超过 90 V！";
      } else {
        hint.textContent = "";
      }
      onChange(v);
      persist();
      render();
    };
    return inp;
  }

  function buildDataTable() {
    const tBody = by("fhDataTable").querySelector("tbody");
    tBody.replaceChildren();
    const isRawX10 = data.vg2Unit !== "v";
    const vgLabel = isRawX10 ? "V_G2 / (×10 V)" : "V_G2 / V";
    const ipLabel = `I_p / (${ipUnitLabel(data)})`;
    const maxInputV = isRawX10 ? 9.5 : 95;
    const limitFn = n => (isRawX10 ? n * 10 : n) > VG2_MAX_SAFE;

    for (let b = 0; b < TABLE_BLOCKS; b++) {
      const trV = tBody.insertRow();
      trV.className = "vg-row";
      const thV = el("th", vgLabel); thV.className = "row-vg";
      trV.append(thV);

      const trI = tBody.insertRow();
      trI.className = "ip-row";
      const thI = el("th", ipLabel); thI.className = "row-ip";
      trI.append(thI);

      for (let c = 0; c < COLS_PER_BLOCK; c++) {
        const idx = b * COLS_PER_BLOCK + c;
        trV.insertCell().append(
          makeCellInput(data.vg2[idx], isRawX10 ? "0.01" : "0.1", isRawX10 ? "0.00" : "0.0",
            `第 ${idx + 1} 点 ${vgLabel}`, 0, maxInputV, v => { data.vg2[idx] = v; }, limitFn)
        );
        trI.insertCell().append(
          makeCellInput(data.ip[idx], "0.1", "0.0",
            `第 ${idx + 1} 点 ${ipLabel}`, 0, 1000, v => { data.ip[idx] = v; })
        );
      }
    }
  }

  function buildPeaksTable() {
    const pBody = by("peaksTable").querySelector("tbody");
    pBody.replaceChildren();

    const trAuto = pBody.insertRow();
    trAuto.append(el("th", "曲线自动识别峰值 / V"));
    for (let i = 0; i < PEAK_COUNT; i++) {
      const td = trAuto.insertCell();
      td.className = "computed";
      td.id = `autoPeak${i}`;
    }

    const trMan = pBody.insertRow();
    trMan.append(el("th", "确认波峰电压 Uᵢ / V"));
    for (let i = 0; i < PEAK_COUNT; i++) {
      const td = trMan.insertCell();
      td.append(makeCellInput(data.peaks[i], "0.1", "0.0", `第 ${i + 1} 个波峰电压 U${i + 1} / V`, 0, 95, v => {
        data.peaks[i] = v;
      }, n => n > VG2_MAX_SAFE));
    }

    const trDiff = pBody.insertRow();
    trDiff.append(el("th", "逐差项 (Uᵢ₊₃ − Uᵢ) / V"));
    for (let i = 0; i < 3; i++) {
      const td = trDiff.insertCell();
      td.colSpan = 2;
      td.className = "computed";
      td.id = `diffCell${i}`;
    }
  }

  function load() {
    by("readingHint").textContent = "";
    const demo = mode() === "demo";
    const stored = storedMeasurement(mode());
    data = validStored(stored) ? stored : emptyRecord(demo);

    const fieldMap = {
      instrument: "instrument", instrumentId: "instrumentId", major: "major", labDate: "labDate",
      procedurePlan: "procedurePlan", work: "work", note: "note",
      paramVf: "vf", paramVp: "vp", paramVg1: "vg1", paramVg2Max: "vg2Max",
      paramIpRange: "ipRange", paramVg2Unit: "vg2Unit",
      checkDiff1: "checkDiff1", checkDiff2: "checkDiff2", checkVg: "checkVg", checkEr: "checkEr"
    };
    for (const [id, key] of Object.entries(fieldMap)) {
      const node = by(id);
      if (node) node.value = data[key] ?? "";
    }

    buildDataTable();
    buildPeaksTable();
    render();
  }

  function render() {
    const { st } = fhSummary(data);

    for (let i = 0; i < PEAK_COUNT; i++) {
      const cell = by(`autoPeak${i}`);
      if (cell) cell.textContent = st.autoPeaks[i] ? st.autoPeaks[i].vg2V.toFixed(1) : "—";
    }
    const diffNames = ["U₄ − U₁", "U₅ − U₂", "U₆ − U₃"];
    for (let i = 0; i < 3; i++) {
      const cell = by(`diffCell${i}`);
      if (cell) {
        cell.textContent = Number.isFinite(st.diffs3[i])
          ? `${diffNames[i]} = ${st.diffs3[i].toFixed(2)} V`
          : `${diffNames[i]} = —`;
      }
    }
    if (by("peakStatus")) {
      by("peakStatus").textContent = st.autoPeaks.length
        ? `已从表 9-1 自动识别 ${st.autoPeaks.length} 个波峰（${st.autoPeaks.map(p => p.vg2V.toFixed(1) + " V").join("，")}）`
        : "填写表 9-1 数据后可自动识别波峰位置。";
    }

    drawFHCurvePlot(by("plot"), data);

    const stats = by("stats");
    stats.replaceChildren();
    const grid = el("div"); grid.className = "lab9-stats-grid";

    const c1 = el("div"); c1.className = "lab9-stat-card";
    c1.append(
      el("h4", "表 9-1 采样与参数"),
      el("p", `有效数据点：${st.pointCount} / ${TABLE_SLOTS}`),
      el("p", `电压参数：V_f = ${data.vf || "—"} V，V_p = ${data.vp || "—"} V，V_G1 = ${data.vg1 || "—"} V`),
      el("p", `电流档位：${ipUnitLabel(data)}；V_G2 最大值：${Number.isFinite(st.maxVg2V) ? st.maxVg2V.toFixed(1) + " V" : "—"}`)
    );
    grid.append(c1);

    const c2 = el("div"); c2.className = "lab9-stat-card";
    c2.append(el("h4", "逐差法求第一激发电位 V_g"));
    if (Number.isFinite(st.vgMean)) {
      if (st.n === 3) {
        c2.append(
          el("p", `U₄−U₁ = ${st.diffs3[0].toFixed(2)} V，U₅−U₂ = ${st.diffs3[1].toFixed(2)} V，U₆−U₃ = ${st.diffs3[2].toFixed(2)} V`),
          el("p", `V_g = (1/9) × Σ(Uᵢ₊₃ − Uᵢ) = ${st.vgMean.toFixed(2)} V`)
        );
      } else {
        c2.append(el("p", `（当前 4 峰，n = 2）V_g = ${st.vgMean.toFixed(2)} V`));
      }
      if (Number.isFinite(st.sdEst)) c2.append(el("p", `各组逐差均值标准差 s ≈ ${st.sdEst.toFixed(2)} V`));
    } else {
      c2.append(el("p", "请填写或自动提取至少 4–6 个电流波峰电压。"));
    }
    grid.append(c2);

    const c3 = el("div"); c3.className = "lab9-stat-card";
    c3.append(el("h4", "相对误差与辐射波长"));
    if (Number.isFinite(st.erPct)) {
      const ep = el("p");
      const espan = el("span", `E_r = |${st.vgMean.toFixed(2)} − ${VG_THEORY}| / ${VG_THEORY} × 100% = ${st.erPct.toFixed(2)}%`);
      espan.className = st.erPct <= 3.0 ? "verdict-ok" : "verdict-warn";
      ep.append(espan);
      c3.append(
        el("p", `理论值 V_G理 = ${VG_THEORY.toFixed(2)} V`),
        ep,
        el("p", `对应辐射光子波长 λ = hc/(eV_g) ≈ ${st.lambdaNm.toFixed(1)} nm（真空紫外）`)
      );
    } else {
      c3.append(el("p", "完成逐差计算后自动给出相对误差与辐射波长。"));
    }
    grid.append(c3);

    stats.append(grid);
  }

  const inputBindings = {
    instrument: "instrument", instrumentId: "instrumentId", major: "major", labDate: "labDate",
    procedurePlan: "procedurePlan", work: "work", note: "note",
    paramVf: "vf", paramVp: "vp", paramVg1: "vg1", paramVg2Max: "vg2Max",
    checkDiff1: "checkDiff1", checkDiff2: "checkDiff2", checkVg: "checkVg", checkEr: "checkEr"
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

  const ipRangeNode = by("paramIpRange");
  if (ipRangeNode) {
    ipRangeNode.onchange = () => {
      data.ipRange = ipRangeNode.value;
      persist();
      buildDataTable();
      render();
    };
  }
  const vg2UnitNode = by("paramVg2Unit");
  if (vg2UnitNode) {
    vg2UnitNode.onchange = () => {
      data.vg2Unit = vg2UnitNode.value;
      persist();
      buildDataTable();
      render();
    };
  }

  const extractBtn = by("extractPeaksBtn");
  if (extractBtn) {
    extractBtn.onclick = () => {
      const st = fhStats(data);
      if (!st.autoPeaks.length) {
        by("readingHint").textContent = "表 9-1 暂无足够数据识别波峰，请先录入包含波峰和波谷的 (V_G2, I_p) 测量值。";
        return;
      }
      data.peaks = Array.from({ length: PEAK_COUNT }, (_, i) => st.autoPeaks[i] ? st.autoPeaks[i].vg2V.toFixed(1) : "");
      by("readingHint").textContent = `已从表 9-1 自动提取 ${st.autoPeaks.length} 个波峰电压，可继续按曲线微调。`;
      persist();
      buildPeaksTable();
      render();
      if (typeof updateReferenceGate === "function") updateReferenceGate();
    };
  }

  by("check").onclick = () => {
    const st = fhStats(data);
    if (st.n < 3) {
      by("mathFeedback").textContent = "请先在表 9-1 录入数据并提取/确认 6 个波峰电压 U₁–U₆，再填写 4 个核对值。";
      return;
    }
    const flags = calculationChecks(data);
    const labels = ["逐差项 (U₄ − U₁)", "逐差项 (U₅ − U₂)", "第一激发电位 V_g", "相对误差 E_r"];
    const wrong = labels.filter((_, i) => !flags[i]);
    by("mathFeedback").textContent = wrong.length === 0
      ? `核对通过！V_g = ${st.vgMean.toFixed(2)} V，相对误差 E_r = ${st.erPct.toFixed(2)}%（理论值 ${VG_THEORY} V）。`
      : `请再复核：${wrong.join("、")}。注意 V_g = (1/9)[(U₄−U₁)+(U₅−U₂)+(U₆−U₃)]，E_r = |V_g − 11.55|/11.55 × 100%。`;
    updateReferenceGate();
  };

  by("mode").onchange = load;
  measurementSnapshot = targetMode => targetMode === mode() ? structuredClone(data) : storedMeasurement(targetMode);
  load();
}
