"use strict";

function calculationChecks(record) {
  const st = oscilloscopeStats(record);
  const closeVal = (input, target, absTol, relTol) => {
    const v = parseNum(input);
    return Number.isFinite(v) && Number.isFinite(target) && Math.abs(v - target) <= Math.max(absTol, Math.abs(target) * relTol);
  };
  const pickIdx = FREQ_LIST.indexOf(Number(record?.tCheckPick || 1000));
  const pRow = st.periods[pickIdx >= 0 ? pickIdx : 1];
  // tCheckInput unit: 100/1000 Hz use ms, 10000/100000 Hz use μs
  const targetScaled = pRow?.valid
    ? (pRow.freq >= 10000 ? pRow.tMeasSec * 1e6 : pRow.tMeasSec * 1e3)
    : NaN;

  return [
    st.voltage.valid && closeVal(record?.uppInput, st.voltage.uppV, 0.05, 0.02),
    st.voltage.valid && closeVal(record?.urmsInput, st.voltage.urmsV, 0.03, 0.02),
    Boolean(pRow?.valid) && closeVal(record?.tCheckInput, targetScaled, 0.02, 0.02),
    st.lisCount > 0 && closeVal(record?.fxMeanInput, st.fxMean, 0.5, 0.02)
  ];
}

let measurementSnapshot = () => null;

function initLab5Measurement() {
  let data;
  const mode = () => by("mode").value;
  function persist() {
    if (draft.measurements) { draft.measurements[mode()] = data; save(); return; }
    try { localStorage.setItem(measurementKey(mode()), JSON.stringify(data)); showSaveStatus(true); }
    catch { showSaveStatus(false); }
  }

  function emptyRecord(demo) {
    return {
      instrument: demo ? "KENWOOD CS-4125 / AFG-2225" : "",
      major: "",
      labDate: "",
      procedurePlan: "",
      work: "",
      note: "",
      voltsDiv: demo ? lab5Demo.voltsDiv : "",
      probeFactor: demo ? lab5Demo.probeFactor : "1",
      yppDiv: demo ? lab5Demo.yppDiv : "",
      timeDivVal: demo ? [...lab5Demo.timeDivVal] : Array(FREQ_LIST.length).fill(""),
      timeDivUnit: demo ? [...lab5Demo.timeDivUnit] : ["ms", "ms", "us", "us"],
      xDiv: demo ? [...lab5Demo.xDiv] : Array(FREQ_LIST.length).fill(""),
      fy: demo ? [...lab5Demo.fy] : Array(LISSAJOUS_COUNT).fill(""),
      nx: demo ? [...lab5Demo.nx] : Array(LISSAJOUS_COUNT).fill(""),
      ny: demo ? [...lab5Demo.ny] : Array(LISSAJOUS_COUNT).fill(""),
      previewPhase: 0,
      uppInput: "",
      urmsInput: "",
      tCheckPick: "1000",
      tCheckInput: "",
      fxMeanInput: ""
    };
  }

  function validStored(obj) {
    return obj && Array.isArray(obj.timeDivVal) && obj.timeDivVal.length === FREQ_LIST.length
      && Array.isArray(obj.timeDivUnit) && obj.timeDivUnit.length === FREQ_LIST.length
      && Array.isArray(obj.xDiv) && obj.xDiv.length === FREQ_LIST.length
      && Array.isArray(obj.fy) && obj.fy.length === LISSAJOUS_COUNT
      && Array.isArray(obj.nx) && obj.nx.length === LISSAJOUS_COUNT
      && Array.isArray(obj.ny) && obj.ny.length === LISSAJOUS_COUNT;
  }

  function makeNumInput(val, step, placeholder, labelText, minV, maxV, onChange, extraAttrs = {}) {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = step;
    inp.placeholder = placeholder;
    inp.value = val ?? "";
    inp.setAttribute("aria-label", labelText);
    for (const [k, v] of Object.entries(extraAttrs)) inp.setAttribute(k, v);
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

  function updateCheckUnitLabel() {
    const pick = Number(by("tCheckPick")?.value || 1000);
    const lbl = by("tCheckUnitLabel");
    if (lbl) lbl.textContent = pick >= 10000 ? "μs" : "ms";
  }

  function load() {
    by("readingHint").textContent = "";
    const demo = mode() === "demo";
    const stored = storedMeasurement(mode());
    data = validStored(stored) ? stored : emptyRecord(demo);

    for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "uppInput", "urmsInput", "tCheckPick", "tCheckInput", "fxMeanInput"]) {
      const node = by(id);
      if (node) node.value = data[id] ?? (id === "tCheckPick" ? "1000" : "");
    }
    updateCheckUnitLabel();

    const phaseSlider = by("lissajousPhase");
    if (phaseSlider) phaseSlider.value = String(data.previewPhase ?? 0);

    // Table 5-1: Voltage measurement
    const vBody = by("voltageTable").querySelector("tbody");
    vBody.replaceChildren();
    const rVdiv = vBody.insertRow();
    rVdiv.append(el("th", "“VOLTS / DIV” 旋钮选定值 / (V / 格)")); rVdiv.lastChild.className = "row-label";
    const vInp = makeNumInput(data.voltsDiv, "any", "1", "VOLTS/DIV 旋钮选定值 (V/格)", 0.001, 50, v => { data.voltsDiv = v; }, { list: "voltsDivList" });
    rVdiv.insertCell().append(vInp);

    const rProbe = vBody.insertRow();
    rProbe.append(el("th", "探头衰减因子（×1 或 ×10）")); rProbe.lastChild.className = "row-label";
    const pSel = document.createElement("select");
    pSel.setAttribute("aria-label", "探头衰减因子");
    [["1", "×1"], ["10", "×10"]].forEach(([val, txt]) => {
      const opt = el("option", txt); opt.value = val; pSel.append(opt);
    });
    pSel.value = String(data.probeFactor || "1");
    pSel.onchange = () => { data.probeFactor = pSel.value; persist(); render(); };
    rProbe.insertCell().append(pSel);

    const rYpp = vBody.insertRow();
    rYpp.append(el("th", "正弦波幅度（峰–峰值）Yₚ₋ₚ / 格")); rYpp.lastChild.className = "row-label";
    rYpp.insertCell().append(makeNumInput(data.yppDiv, "0.01", "5.00", "正弦波幅度 Y_P-P / 格", 0.1, 10, v => { data.yppDiv = v; }));

    const rUpp = vBody.insertRow();
    rUpp.append(el("th", "峰值电压（峰–峰值）Uₚ₋ₚ / V")); rUpp.lastChild.className = "row-label";
    const cUpp = rUpp.insertCell(); cUpp.className = "computed"; cUpp.id = "cellUpp";

    const rUrms = vBody.insertRow();
    rUrms.append(el("th", "电压有效值 U测 = Uₚ₋ₚ / (2√2) / V")); rUrms.lastChild.className = "row-label";
    const cUrms = rUrms.insertCell(); cUrms.className = "computed"; cUrms.id = "cellUrms";

    // Table 5-2: Period measurement
    const pBody = by("periodTable").querySelector("tbody");
    pBody.replaceChildren();
    const rTdiv = pBody.insertRow();
    rTdiv.append(el("th", "“TIME / DIV” 选定值 / (s / 格)")); rTdiv.lastChild.className = "row-label";
    const rX = pBody.insertRow();
    rX.append(el("th", "一个周期长度 X / 格")); rX.lastChild.className = "row-label";
    const rTm = pBody.insertRow();
    rTm.append(el("th", "周期测量值 T测 / s")); rTm.lastChild.className = "row-label";
    const rTt = pBody.insertRow();
    rTt.append(el("th", "周期理论值 T理 = 1/f / s")); rTt.lastChild.className = "row-label";

    FREQ_LIST.forEach((freq, i) => {
      const wrap = el("div"); wrap.className = "unit-input";
      const valInp = makeNumInput(data.timeDivVal[i], "any", "2", `${freq} Hz 档 TIME/DIV`, 0.001, 500, v => { data.timeDivVal[i] = v; });
      const uSel = document.createElement("select");
      uSel.setAttribute("aria-label", `${freq} Hz 档时间单位`);
      ["s", "ms", "us"].forEach(u => { const o = el("option", UNIT_LABEL[u]); o.value = u; uSel.append(o); });
      uSel.value = data.timeDivUnit[i] || (freq >= 10000 ? "us" : "ms");
      uSel.onchange = () => { data.timeDivUnit[i] = uSel.value; persist(); render(); };
      wrap.append(valInp, uSel);
      const tdDiv = rTdiv.insertCell();
      const sub = el("span"); sub.className = "sub-hint"; sub.id = `tDivSec_${i}`;
      tdDiv.append(wrap, sub);

      rX.insertCell().append(makeNumInput(data.xDiv[i], "0.01", "5.00", `${freq} Hz 档一个周期格数 X`, 0.1, 12, v => { data.xDiv[i] = v; }));

      const cTm = rTm.insertCell(); cTm.className = "computed"; cTm.id = `tMeas_${i}`;
      const cTt = rTt.insertCell(); cTt.className = "computed"; cTt.textContent = formatPeriodSec(1 / freq);
    });

    // Table 5-3: Lissajous figures (5 cols)
    const lBody = by("lissajousTable").querySelector("tbody");
    lBody.replaceChildren();
    const rSvg = lBody.insertRow();
    rSvg.append(el("th", "李萨如图形")); rSvg.lastChild.className = "row-label";
    const rFy = lBody.insertRow();
    rFy.append(el("th", "fᵧ / Hz")); rFy.lastChild.className = "row-label";
    const rNx = lBody.insertRow();
    rNx.append(el("th", "Nₓ（水平线最多交点）")); rNx.lastChild.className = "row-label";
    const rNy = lBody.insertRow();
    rNy.append(el("th", "Nᵧ（竖直线最多交点）")); rNy.lastChild.className = "row-label";
    const rRatio = lBody.insertRow();
    rRatio.append(el("th", "fᵧ / fₓ")); rRatio.lastChild.className = "row-label";
    const rFx = lBody.insertRow();
    rFx.append(el("th", "fₓᵢ / Hz")); rFx.lastChild.className = "row-label";

    for (let i = 0; i < LISSAJOUS_COUNT; i++) {
      const box = el("div"); box.className = "lissajous-cell"; box.id = `lisSvg_${i}`;
      rSvg.insertCell().append(box);
      rFy.insertCell().append(makeNumInput(data.fy[i], "0.1", "100.0", `第 ${i + 1} 组 f_y / Hz`, 1, 200000, v => { data.fy[i] = v; }));
      rNx.insertCell().append(makeNumInput(data.nx[i], "1", "2", `第 ${i + 1} 组 N_x`, 1, 20, v => { data.nx[i] = v; }));
      rNy.insertCell().append(makeNumInput(data.ny[i], "1", "4", `第 ${i + 1} 组 N_y`, 1, 20, v => { data.ny[i] = v; }));
      const cRat = rRatio.insertCell(); cRat.className = "computed"; cRat.id = `lisRat_${i}`;
      const cFx = rFx.insertCell(); cFx.className = "computed"; cFx.id = `lisFx_${i}`;
    }

    const rFoot = lBody.insertRow();
    rFoot.className = "summary-row";
    const fLbl = rFoot.insertCell(); fLbl.colSpan = 5; fLbl.style.textAlign = "right";
    fLbl.textContent = "计算 fₓ 的平均值：f̄ₓ = (1/5) ∑ fₓᵢ =";
    const fVal = rFoot.insertCell(); fVal.className = "computed"; fVal.id = "fxMeanCell";

    render();
  }

  function render() {
    const st = oscilloscopeStats(data);
    // Table 5-1 outputs
    by("cellUpp").textContent = st.voltage.valid ? `${st.voltage.uppV.toFixed(3)} V` : "—";
    by("cellUrms").textContent = st.voltage.valid ? `${st.voltage.urmsV.toFixed(3)} V` : "—";

    // Table 5-2 outputs
    st.periods.forEach((p, i) => {
      const sub = by(`tDivSec_${i}`);
      if (sub) sub.textContent = Number.isFinite(p.timeDivSec) ? `= ${p.timeDivSec.toExponential(2)} s/格` : "";
      const cTm = by(`tMeas_${i}`);
      if (cTm) {
        cTm.textContent = p.valid ? formatPeriodSec(p.tMeasSec) : "—";
        if (p.valid) {
          const err = el("span", `误差 ${p.relErrPct >= 0 ? "+" : ""}${p.relErrPct.toFixed(2)}%`);
          err.className = "sub-hint";
          cTm.append(err);
        }
      }
    });

    // Table 5-3 outputs & SVG shapes
    const useCustomPhase = Number(data.previewPhase || 0) !== 0;
    const phaseOut = by("lissajousPhaseOut");
    if (phaseOut) phaseOut.textContent = useCustomPhase ? `${data.previewPhase}°` : "自动展开";
    st.lissajous.forEach((row, i) => {
      const holder = by(`lisSvg_${i}`);
      if (holder) {
        holder.replaceChildren(createLissajousSvg(row.nx, row.ny, useCustomPhase ? Number(data.previewPhase) : null, 82, false));
      }
      const cRat = by(`lisRat_${i}`);
      if (cRat) cRat.textContent = row.ratioText ? `${row.ratioText} (${row.ratioVal.toFixed(2)})` : "—";
      const cFx = by(`lisFx_${i}`);
      if (cFx) cFx.textContent = row.valid ? `${row.fxi.toFixed(2)} Hz` : "—";
    });
    by("fxMeanCell").textContent = st.lisCount ? `${st.fxMean.toFixed(2)} Hz` : "—";

    // Dual SVG chart
    drawOscilloscopePlot(by("plot"), data);

    // Stats cards
    const stats = by("stats");
    stats.replaceChildren();
    const grid = el("div"); grid.className = "lab5-stats-grid";

    const c1 = el("div"); c1.className = "lab5-stat-card";
    c1.append(el("h4", "表 5-1 · 交流电压"));
    if (st.voltage.valid) {
      c1.append(
        el("p", `峰–峰值 U_P-P = ${st.voltage.uppV.toFixed(3)} V`),
        el("p", `有效值 U_测 = ${st.voltage.urmsV.toFixed(3)} V`),
        el("p", `探头倍率 ×${st.voltage.probeFactor}，VOLTS/DIV = ${st.voltage.voltsDiv} V/格`)
      );
    } else c1.append(el("p", "请填写表 5-1 的格数与分度值。"));
    grid.append(c1);

    const c2 = el("div"); c2.className = "lab5-stat-card";
    c2.append(el("h4", "表 5-2 · 交流周期"));
    if (st.periodCount) {
      c2.append(
        el("p", `已填 ${st.periodCount} / 4 个频率档`),
        el("p", `平均绝对相对误差 = ${st.meanAbsRelErr.toFixed(2)}%`)
      );
      st.periods.filter(p => p.valid).forEach(p => {
        c2.append(el("p", `${p.freq} Hz：${formatPeriodShort(p.tMeasSec)}（理论 ${formatPeriodShort(p.tTheoSec)}）`));
      });
    } else c2.append(el("p", "请填写表 5-2 的扫描时间与周期格数。"));
    grid.append(c2);

    const c3 = el("div"); c3.className = "lab5-stat-card";
    c3.append(el("h4", "表 5-3 · 李萨如测频"));
    if (st.lisCount) {
      c3.append(el("p", `有效组数：${st.lisCount} / 5 组`));
      const strong = el("p"); strong.append(el("strong", `f̄ₓ = ${st.fxMean.toFixed(2)} Hz`));
      c3.append(strong);
      if (Number.isFinite(st.fxSd)) {
        c3.append(el("p", `样本标准差 S = ${st.fxSd.toFixed(2)} Hz（${st.fxRelSdPct.toFixed(2)}%）`));
      }
    } else c3.append(el("p", "请填写表 5-3 的 f_y、N_x 与 N_y。"));
    grid.append(c3);

    stats.append(grid);
  }

  for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "uppInput", "urmsInput", "tCheckInput", "fxMeanInput"]) {
    const node = by(id);
    if (!node) continue;
    node.oninput = () => { data[id] = node.value; persist(); render(); };
  }
  const tPick = by("tCheckPick");
  if (tPick) {
    tPick.onchange = () => {
      data.tCheckPick = tPick.value;
      updateCheckUnitLabel();
      persist();
      if (stage === 5) updateReferenceGate();
    };
  }
  const phaseSlider = by("lissajousPhase");
  if (phaseSlider) {
    phaseSlider.oninput = () => { data.previewPhase = Number(phaseSlider.value); persist(); render(); };
  }

  by("check").onclick = () => {
    const st = oscilloscopeStats(data);
    const flags = calculationChecks(data);
    const labels = ["峰–峰值电压 U_P-P", "有效值 U_测", `${data.tCheckPick || 1000} Hz 档周期 T_测`, "李萨如均值 f̄ₓ"];
    const wrong = labels.filter((_, i) => !flags[i]);
    by("mathFeedback").textContent = wrong.length === 0
      ? `核对通过！U_P-P = ${st.voltage.uppV.toFixed(2)} V，U_测 = ${st.voltage.urmsV.toFixed(3)} V，f̄ₓ = ${st.fxMean.toFixed(2)} Hz。`
      : `请再复核：${wrong.join("、")}。注意探头衰减因子、时间单位（ms/μs）及公式 fₓ = fᵧ·(Nᵧ/Nₓ)。`;
    updateReferenceGate();
  };

  by("mode").onchange = load;
  measurementSnapshot = targetMode => targetMode === mode() ? structuredClone(data) : storedMeasurement(targetMode);
  load();
}
