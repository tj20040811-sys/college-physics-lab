"use strict";

function calculationChecks(record) {
  const st = bridgeStats(record);
  const closeVal = (input, target, absTol, relTol) => {
    const v = parseNum(input);
    return Number.isFinite(v) && Number.isFinite(target) && Math.abs(v - target) <= Math.max(absTol, Math.abs(target) * relTol);
  };
  const w0 = st.wheatstone[0];
  return [
    !!w0 && Number.isFinite(w0.rx) && closeVal(record?.checkRx1, w0.rx, 0.5, 0.01),
    !!w0 && Number.isFinite(w0.s) && closeVal(record?.checkS1, w0.s, 15, 0.03),
    Number.isFinite(st.kelvin.rx) && closeVal(record?.checkKelvinRx, st.kelvin.rx, 0.00005, 0.02),
    Number.isFinite(st.rod.rho1e8) && closeVal(record?.checkRho, st.rod.rho1e8, 0.15, 0.03)
  ];
}

let measurementSnapshot = () => null;

function initLab4Measurement() {
  let data;
  const mode = () => by("mode").value;
  function persist() {
    if (draft.measurements) { draft.measurements[mode()] = data; save(); return; }
    try { localStorage.setItem(measurementKey(mode()), JSON.stringify(data)); showSaveStatus(true); }
    catch { showSaveStatus(false); }
  }

  function emptyRecord(demo) {
    return {
      instrument: demo ? "QJ23a 单臂电桥 / QJ44 双臂电桥 / 千分尺" : "",
      major: "",
      labDate: "",
      procedurePlan: "",
      work: "",
      note: "",
      wheatstone: demo
        ? lab4Demo.wheatstone.map(r => ({ ...r }))
        : WHEATSTONE_ROWS.map((_, idx) => ({
            rough: "",
            C: ["0.1", "1", "10"][idx],
            a: "0.2",
            R0: "",
            dR0: "",
            dn: "5.0"
          })),
      kelvin: demo
        ? { ...lab4Demo.kelvin }
        : { C: "0.1", coarse: "", fine: "" },
      rod: demo
        ? { dZeroMm: lab4Demo.rod.dZeroMm, lMm: lab4Demo.rod.lMm, dRaw: [...lab4Demo.rod.dRaw] }
        : { dZeroMm: "0.000", lMm: "", dRaw: Array(D_SAMPLE_COUNT).fill("") },
      checkRx1: "",
      checkS1: "",
      checkKelvinRx: "",
      checkRho: ""
    };
  }

  function validStored(obj) {
    return obj && Array.isArray(obj.wheatstone) && obj.wheatstone.length === 3
      && obj.kelvin && typeof obj.kelvin === "object"
      && obj.rod && Array.isArray(obj.rod.dRaw) && obj.rod.dRaw.length === D_SAMPLE_COUNT;
  }

  function makeNumInput(val, step, placeholder, labelText, minV, maxV, cls, onChange) {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = step;
    inp.placeholder = placeholder;
    inp.value = val ?? "";
    if (cls) inp.className = cls;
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

    for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "checkRx1", "checkS1", "checkKelvinRx", "checkRho"]) {
      const node = by(id);
      if (node) node.value = data[id] ?? "";
    }
    by("dZeroMm").value = data.rod.dZeroMm ?? "0.000";
    by("rodLenMm").value = data.rod.lMm ?? "";

    // Build 表 4-1: Wheatstone bridge
    const wBody = by("wheatstoneTable").querySelector("tbody");
    wBody.replaceChildren();
    WHEATSTONE_ROWS.forEach((meta, i) => {
      const row = data.wheatstone[i];
      const tr = wBody.insertRow();
      const tdName = tr.insertCell();
      tdName.textContent = meta.label;
      tdName.className = "row-label";

      tr.insertCell().append(makeNumInput(row.rough, "any", meta.nominal, `${meta.label} 粗测值`, 0, 1e7, "", v => { row.rough = v; }));

      const cSel = document.createElement("select");
      cSel.setAttribute("aria-label", `${meta.label} 倍率 C`);
      QJ23_MULTIPLIERS.forEach(opt => {
        const o = document.createElement("option");
        o.value = opt; o.textContent = opt;
        if (String(row.C) === opt) o.selected = true;
        cSel.append(o);
      });
      const aInput = makeNumInput(row.a, "0.1", "0.2", `${meta.label} 等级 a`, 0, 5, "narrow", v => { row.a = v; });
      cSel.onchange = () => {
        row.C = cSel.value;
        const defA = String(qj23DefaultClass(cSel.value));
        row.a = defA;
        aInput.value = defA;
        persist();
        render();
      };
      tr.insertCell().append(cSel);
      tr.insertCell().append(aInput);

      tr.insertCell().append(makeNumInput(row.R0, "1", "2400", `${meta.label} R0`, 0, 11110, "", v => { row.R0 = v; }));
      tr.insertCell().append(makeNumInput(row.dR0, "0.1", "12", `${meta.label} ΔR0`, 0, 5000, "narrow", v => { row.dR0 = v; }));
      tr.insertCell().append(makeNumInput(row.dn, "0.1", "5.0", `${meta.label} Δn`, 0, 30, "narrow", v => { row.dn = v; }));

      for (let k = 0; k < 4; k++) {
        const c = tr.insertCell();
        c.className = "computed";
      }
    });

    // Build 表 4-2: Kelvin double bridge
    const kBody = by("kelvinTable").querySelector("tbody");
    kBody.replaceChildren();
    const kr = kBody.insertRow();
    const kcSel = document.createElement("select");
    kcSel.setAttribute("aria-label", "开尔文电桥倍率 C");
    QJ44_MULTIPLIERS.forEach(opt => {
      const o = document.createElement("option");
      o.value = opt; o.textContent = opt;
      if (String(data.kelvin.C) === opt) o.selected = true;
      kcSel.append(o);
    });
    kcSel.onchange = () => {
      data.kelvin.C = kcSel.value;
      persist();
      render();
    };
    kr.insertCell().append(kcSel);
    kr.insertCell().append(makeNumInput(data.kelvin.coarse, "0.01", "0.02", "粗调值 Ω", 0, 0.11, "wide", v => { data.kelvin.coarse = v; }));
    kr.insertCell().append(makeNumInput(data.kelvin.fine, "0.00001", "0.00292", "细调值 Ω", 0, 0.011, "wide", v => { data.kelvin.fine = v; }));
    for (let k = 0; k < 4; k++) {
      const c = kr.insertCell();
      c.className = "computed";
    }

    // Build 表 4-3: Metal rod diameter
    const dBody = by("rodTable").querySelector("tbody");
    dBody.replaceChildren();
    const trRaw = dBody.insertRow();
    const lRaw = trRaw.insertCell(); lRaw.textContent = "读数 d'ᵢ / mm"; lRaw.className = "row-label";
    for (let i = 0; i < D_SAMPLE_COUNT; i++) {
      trRaw.insertCell().append(makeNumInput(data.rod.dRaw[i], "0.001", "3.942", `金属棒直径 第 ${i + 1} 次`, 0, 30, "", v => { data.rod.dRaw[i] = v; }));
    }
    const rawAvgCell = trRaw.insertCell(); rawAvgCell.className = "computed";

    const trCorr = dBody.insertRow();
    trCorr.className = "corrected-row";
    const lCorr = trCorr.insertCell(); lCorr.textContent = "dᵢ = d'ᵢ − d₀"; lCorr.className = "row-label";
    for (let i = 0; i < D_SAMPLE_COUNT; i++) {
      const c = trCorr.insertCell(); c.className = "computed";
    }
    const corrAvgCell = trCorr.insertCell(); corrAvgCell.className = "computed";

    render();
  }

  function render() {
    const { st } = bridgeSummary(data);

    // Update 表 4-1 computed cells
    const wRows = by("wheatstoneTable").querySelector("tbody").rows;
    const fourWarnings = [];
    st.wheatstone.forEach((w, i) => {
      const tr = wRows[i];
      tr.cells[7].textContent = Number.isFinite(w.s) ? w.s.toFixed(1) : "—";
      tr.cells[8].textContent = Number.isFinite(w.rx) ? formatResistanceValue(w.rx) : "—";
      tr.cells[9].textContent = w.uncRounded ? w.uncRounded.text : "—";
      tr.cells[10].textContent = w.resultText;
      if (w.fourDigitWarn) fourWarnings.push(w.label);
    });
    if (fourWarnings.length) {
      by("readingHint").textContent = `提示：${fourWarnings.join("、")} 的 R₀ 小于 1000（不足 4 位有效数字），建议适当调小倍率 C。`;
    }

    // Update 表 4-2 computed cells
    const kr = by("kelvinTable").querySelector("tbody").rows[0];
    kr.cells[3].textContent = Number.isFinite(st.kelvin.rx) ? st.kelvin.rx.toFixed(6) : "—";
    kr.cells[4].textContent = `${st.kelvin.spec.range} Ω`;
    kr.cells[5].textContent = `${st.kelvin.a}% (Rmax=${st.kelvin.rMax})`;
    kr.cells[6].textContent = Number.isFinite(st.kelvin.rx) ? `${st.kelvin.resultText} Ω` : "—";

    // Update 表 4-3 computed cells
    const dRows = by("rodTable").querySelector("tbody").rows;
    dRows[0].cells[D_SAMPLE_COUNT + 1].textContent = st.rod.n ? st.rod.rawMean.toFixed(3) : "—";
    for (let i = 0; i < D_SAMPLE_COUNT; i++) {
      const raw = parseNum(data.rod.dRaw[i]);
      dRows[1].cells[i + 1].textContent = Number.isFinite(raw) ? (raw - st.rod.d0Mm).toFixed(3) : "";
    }
    dRows[1].cells[D_SAMPLE_COUNT + 1].textContent = st.rod.n ? st.rod.mean.toFixed(3) : "—";

    // Render SVG plot
    drawBridgePlot(by("plot"), data);

    // Render summary cards
    const stats = by("stats");
    stats.replaceChildren();
    const grid = el("div"); grid.className = "lab4-stats-grid";

    const c1 = el("div"); c1.className = "lab4-stat-card";
    c1.append(el("h4", "表 4-1 惠斯通电桥结果汇总"));
    let hasW = false;
    st.wheatstone.forEach((w, idx) => {
      if (Number.isFinite(w.rx)) {
        hasW = true;
        c1.append(el("p", `电阻 ${idx + 1}：R̄ₓ = ${formatResistanceValue(w.rx)} Ω${Number.isFinite(w.s) ? `，s = ${w.s.toFixed(1)}` : ""}${w.resultText !== "—" ? `，Rₓ = (${w.resultText}) Ω` : ""}`));
      }
    });
    if (!hasW) c1.append(el("p", "请填写表 4-1 中的倍率 C、R₀、ΔR₀、Δn。"));
    grid.append(c1);

    const c2 = el("div"); c2.className = "lab4-stat-card";
    c2.append(el("h4", "表 4-2 / 4-3 开尔文电桥与电阻率汇总"));
    if (Number.isFinite(st.kelvin.rx)) {
      c2.append(
        el("p", `总电阻：R̄ₓ = ${st.kelvin.C} × (${st.kelvin.coarse} + ${st.kelvin.fine}) = ${st.kelvin.rx.toFixed(6)} Ω`),
        el("p", `不确定度：ΔRₓ = ${st.kelvin.a}% × ${st.kelvin.rMax} = ${st.kelvin.unc.toFixed(6)} → ${st.kelvin.uncRounded.text} Ω`),
        el("p", `最终电阻值：Rₓ = (${st.kelvin.resultText}) Ω`)
      );
    } else c2.append(el("p", "请填写表 4-2 的倍率、粗调值与细调值。"));
    if (Number.isFinite(st.rod.rho1e8)) {
      const pRho = el("p");
      pRho.append(el("strong", `金属棒电阻率：ρ = ${st.rod.rho1e8.toFixed(2)} × 10⁻⁸ Ω·m`));
      c2.append(pRho);
      c2.append(el("p", `（d̄ = ${st.rod.mean.toFixed(3)} mm，d₀ = ${st.rod.d0Mm.toFixed(3)} mm，l = ${st.rod.lMm} mm）`));
    } else c2.append(el("p", "填写金属棒长度 l 与直径读数后自动计算电阻率 ρ。"));
    grid.append(c2);
    stats.append(grid);
  }

  for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "checkRx1", "checkS1", "checkKelvinRx", "checkRho"]) {
    const node = by(id);
    if (!node) continue;
    node.oninput = () => {
      data[id] = node.value;
      persist();
      render();
    };
  }
  by("dZeroMm").oninput = () => {
    data.rod.dZeroMm = by("dZeroMm").value;
    persist();
    render();
  };
  by("rodLenMm").oninput = () => {
    data.rod.lMm = by("rodLenMm").value;
    persist();
    render();
  };

  by("check").onclick = () => {
    const st = bridgeStats(data);
    const w0 = st.wheatstone[0];
    if (!Number.isFinite(w0.rx) || !Number.isFinite(w0.s) || !Number.isFinite(st.kelvin.rx) || !Number.isFinite(st.rod.rho1e8)) {
      by("mathFeedback").textContent = "请先完整填写表 4-1 电阻 1、表 4-2 以及表 4-3（含长度 l），并填入全部 4 个计算核对值。";
      return;
    }
    const flags = calculationChecks(data);
    const labels = ["电阻 1 的 R̄ₓ₁", "电阻 1 的灵敏度 s₁", "开尔文电桥 R̄ₓ", "金属棒电阻率 ρ"];
    const wrong = labels.filter((_, i) => !flags[i]);
    by("mathFeedback").textContent = wrong.length === 0
      ? `核对通过！Rₓ₁ = (${w0.resultText}) Ω，开尔文 Rₓ = (${st.kelvin.resultText}) Ω，ρ = ${st.rod.rho1e8.toFixed(2)} × 10⁻⁸ Ω·m。`
      : `请再复核：${wrong.join("、")}。注意直径 d 要减去零点 d₀，并将 mm 换算为 m 后再算 ρ。`;
    updateReferenceGate();
  };

  by("mode").onchange = load;
  measurementSnapshot = targetMode => targetMode === mode() ? structuredClone(data) : storedMeasurement(targetMode);
  load();
}
