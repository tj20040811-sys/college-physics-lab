"use strict";

function calculationChecks(record) {
  const st = lengthStats(record);
  const closeVal = (input, target, absTol, relTol) => {
    const v = parseNum(input);
    return Number.isFinite(v) && Number.isFinite(target) && Math.abs(v - target) <= Math.max(absTol, Math.abs(target) * relTol);
  };
  const closeUnc = (input, rawUnc, roundedUnc, absTol) => {
    const v = parseNum(input);
    if (!Number.isFinite(v) || v <= 0) return false;
    return Math.abs(v - rawUnc) <= Math.max(absTol, rawUnc * 0.12)
      || Math.abs(v - roundedUnc) <= Math.max(absTol, roundedUnc * 0.12);
  };
  return [
    !!st.ring && closeVal(record?.ringVolInput, st.ring.vol, 0.05, 0.005),
    !!st.ring && closeUnc(record?.ringUncInput, st.ring.unc, st.ring.roundedUnc.value, 0.006),
    !!st.ball && closeVal(record?.ballVolInput, st.ball.vol, 0.02, 0.005),
    !!st.ball && closeUnc(record?.ballUncInput, st.ball.unc, st.ball.roundedUnc.value, 0.003)
  ];
}

let measurementSnapshot = () => null;

function initLab1Measurement() {
  let data;
  const mode = () => by("mode").value;
  function persist() {
    if (draft.measurements) { draft.measurements[mode()] = data; save(); return; }
    try { localStorage.setItem(measurementKey(mode()), JSON.stringify(data)); showSaveStatus(true); }
    catch { showSaveStatus(false); }
  }

  function emptyRecord(demo) {
    return {
      instrument: demo ? "50分度游标卡尺 / 0.01mm千分尺" : "",
      major: "",
      labDate: "",
      procedurePlan: "",
      work: "",
      note: "",
      ringZeroMm: demo ? lab1Demo.ringZeroMm : "0.00",
      d1Raw: demo ? [...lab1Demo.d1Raw] : Array(SAMPLE_COUNT).fill(""),
      d2Raw: demo ? [...lab1Demo.d2Raw] : Array(SAMPLE_COUNT).fill(""),
      hRaw:  demo ? [...lab1Demo.hRaw]  : Array(SAMPLE_COUNT).fill(""),
      ballZeroMm: demo ? lab1Demo.ballZeroMm : "0.000",
      ballRaw: demo ? [...lab1Demo.ballRaw] : Array(SAMPLE_COUNT).fill(""),
      ringVolInput: "",
      ringUncInput: "",
      ballVolInput: "",
      ballUncInput: ""
    };
  }

  function buildInput(key, idx, step, labelText) {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = step;
    inp.placeholder = step === "0.001" ? "0.000" : "0.000";
    inp.value = data[key][idx] ?? "";
    inp.setAttribute("aria-label", `${labelText} 第 ${idx + 1} 次`);
    inp.oninput = () => {
      const hint = by("readingHint");
      const v = inp.value.trim();
      if (v !== "" && (Number.isNaN(Number(v)) || Number(v) < 0 || Number(v) > 200)) {
        hint.textContent = `${labelText} 第 ${idx + 1} 次读数应在 0–200 范围内。`;
        return;
      }
      hint.textContent = "";
      data[key][idx] = v;
      persist();
      render();
    };
    return inp;
  }

  function validStored(obj) {
    return obj && Array.isArray(obj.d1Raw) && obj.d1Raw.length === SAMPLE_COUNT
      && Array.isArray(obj.d2Raw) && obj.d2Raw.length === SAMPLE_COUNT
      && Array.isArray(obj.hRaw) && obj.hRaw.length === SAMPLE_COUNT
      && Array.isArray(obj.ballRaw) && obj.ballRaw.length === SAMPLE_COUNT;
  }

  function load() {
    by("readingHint").textContent = "";
    const demo = mode() === "demo";
    const stored = storedMeasurement(mode());
    data = validStored(stored) ? stored : emptyRecord(demo);

    for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "ringZeroMm", "ballZeroMm", "ringVolInput", "ringUncInput", "ballVolInput", "ballUncInput"]) {
      const node = by(id);
      if (node) node.value = data[id] ?? "";
    }

    // Build Table 1-1: Copper ring (6 cols)
    const ringBody = by("ringTable").querySelector("tbody");
    ringBody.replaceChildren();
    const ringRows = [
      ["d1Raw", "内径读数 D'₁ᵢ", "内径 D₁ᵢ = D'₁ᵢ − d₀"],
      ["d2Raw", "外径读数 D'₂ᵢ", "外径 D₂ᵢ = D'₂ᵢ − d₀"],
      ["hRaw",  "高度读数 H'ᵢ",  "高 Hᵢ = H'ᵢ − d₀"]
    ];
    ringRows.forEach(([key, rawLabel, corrLabel]) => {
      const trRaw = ringBody.insertRow();
      trRaw.insertCell().textContent = rawLabel;
      for (let i = 0; i < SAMPLE_COUNT; i++) trRaw.insertCell().append(buildInput(key, i, "0.002", rawLabel));
      const dash = trRaw.insertCell(); dash.textContent = "—";

      const trCorr = ringBody.insertRow();
      trCorr.className = "corrected-row";
      trCorr.insertCell().textContent = corrLabel;
      for (let i = 0; i < SAMPLE_COUNT; i++) { const c = trCorr.insertCell(); c.className = "computed"; }
      const avg = trCorr.insertCell(); avg.className = "computed";
    });

    // Build Table 1-2: Steel ball (6 cols)
    const ballBody = by("ballTable").querySelector("tbody");
    ballBody.replaceChildren();
    const bRaw = ballBody.insertRow();
    bRaw.insertCell().textContent = "直径读数 d'ᵢ";
    for (let i = 0; i < SAMPLE_COUNT; i++) bRaw.insertCell().append(buildInput("ballRaw", i, "0.001", "直径读数 d'ᵢ"));
    bRaw.insertCell().textContent = "—";

    const bCorr = ballBody.insertRow();
    bCorr.className = "corrected-row";
    bCorr.insertCell().textContent = "直径 dᵢ = d'ᵢ − d₀";
    for (let i = 0; i < SAMPLE_COUNT; i++) { const c = bCorr.insertCell(); c.className = "computed"; }
    const bAvg = bCorr.insertCell(); bAvg.className = "computed";

    render();
  }

  function render() {
    by("mathFeedback").textContent = "";
    const { ringLines, ballLines, stats: st } = lengthSummary(data);
    const ringCmNode = by("ringZeroCm");
    if (ringCmNode) ringCmNode.textContent = st.ringD0Cm.toFixed(3);

    // Fill Table 1-1 corrected values
    const rRows = by("ringTable").querySelector("tbody").rows;
    const fillSeriesRow = (rowDom, rawArr, series, d0, decimals) => {
      for (let i = 0; i < SAMPLE_COUNT; i++) {
        const v = parseNum(rawArr[i]);
        rowDom.cells[i + 1].textContent = Number.isNaN(v) ? "—" : (v - d0).toFixed(decimals);
      }
      rowDom.cells[SAMPLE_COUNT + 1].textContent = series.n ? series.mean.toFixed(decimals) : "—";
    };
    fillSeriesRow(rRows[1], data.d1Raw, st.d1, st.ringD0Cm, 3);
    fillSeriesRow(rRows[3], data.d2Raw, st.d2, st.ringD0Cm, 3);
    fillSeriesRow(rRows[5], data.hRaw,  st.h,  st.ringD0Cm, 3);

    // Fill Table 1-2 corrected values
    const bRows = by("ballTable").querySelector("tbody").rows;
    fillSeriesRow(bRows[1], data.ballRaw, st.d, st.ballD0Mm, 3);

    drawLengthPlot(by("plot"), data);

    const grid = document.createElement("div");
    grid.className = "lab1-stats-grid";
    const mkCard = (title, lines) => {
      const card = document.createElement("div");
      card.className = "lab1-stat-card";
      const h4 = document.createElement("h4"); h4.textContent = title; card.append(h4);
      lines.forEach(t => { const p = document.createElement("p"); p.textContent = t; card.append(p); });
      return card;
    };
    grid.append(mkCard("表 1-1 · 紫铜环汇总", ringLines), mkCard("表 1-2 · 小钢球汇总", ballLines));
    by("stats").replaceChildren(grid);
  }

  by("check").onclick = () => {
    const st = lengthStats(data);
    if (!st.ring || !st.ball) {
      by("mathFeedback").textContent = "请先在表 1-1 和表 1-2 中各填入至少 2 次有效读数（且紫铜环满足外径 > 内径）。";
      return;
    }
    const checks = calculationChecks(data);
    const names = ["紫铜环 V̄", "紫铜环 ΔV", "小钢球 V̄", "小钢球 ΔV"];
    const wrong = names.filter((_, i) => !checks[i]);
    if (!wrong.length) {
      by("mathFeedback").textContent = `全部 4 项核对吻合！紫铜环 ${st.ring.result}；小钢球 ${st.ball.result}`;
    } else {
      by("mathFeedback").textContent = `以下项目尚未吻合：${wrong.join("、")}。提示：紫铜环 V̄ ≈ ${st.ring.vol.toFixed(3)} cm³（ΔV 修约 ${st.ring.roundedUnc.text}），小钢球 V̄ ≈ ${st.ball.vol.toFixed(3)} mm³（ΔV 修约 ${st.ball.roundedUnc.text}）。`;
    }
  };

  for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "ringZeroMm", "ballZeroMm", "ringVolInput", "ringUncInput", "ballVolInput", "ballUncInput"]) {
    const node = by(id);
    if (node) node.oninput = () => { data[id] = node.value; persist(); render(); };
  }

  by("mode").value = draft.measurementMode || "real";
  by("mode").onchange = () => { draft.measurementMode = by("mode").value; save(); load(); };
  load();

  measurementSnapshot = source => source === mode() ? data : storedMeasurement(source);
}
