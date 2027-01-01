"use strict";

function calculationChecks(record) {
  const st = spectrometerStats(record);
  const closeVal = (input, target, absTol, relTol) => {
    const v = parseNum(input);
    return Number.isFinite(v) && Number.isFinite(target) && Math.abs(v - target) <= Math.max(absTol, Math.abs(target) * relTol);
  };
  const phiIn = dmsToMin(record?.phiMeanDeg, record?.phiMeanMin);
  const apexIn = dmsToMin(record?.apexMeanDeg, record?.apexMeanMin);
  const sPhiIn = parseNum(record?.sPhiInput);
  const deltaAIn = parseNum(record?.deltaAInput);

  const sPhiOk = Number.isFinite(st.sPhiMin) && Number.isFinite(sPhiIn)
    && (closeVal(sPhiIn, st.sPhiMin, 0.15, 0.08) || Math.abs(sPhiIn - Math.round(st.sPhiMin)) < 1e-6);
  const deltaAOk = Number.isFinite(st.deltaAMin) && Number.isFinite(deltaAIn)
    && (closeVal(deltaAIn, st.deltaAMin, 0.15, 0.08) || Math.abs(deltaAIn - Math.ceil(st.deltaAMin)) < 1e-6);

  return [
    st.count > 0 && Number.isFinite(phiIn) && Math.abs(phiIn - st.phiMeanMin) <= 0.6,
    st.count > 0 && Number.isFinite(apexIn) && Math.abs(apexIn - st.apexMeanMin) <= 0.6,
    sPhiOk,
    deltaAOk
  ];
}

let measurementSnapshot = () => null;

function initLab7Measurement() {
  let data;
  const mode = () => by("mode").value;
  function persist() {
    if (draft.measurements) { draft.measurements[mode()] = data; save(); return; }
    try { localStorage.setItem(measurementKey(mode()), JSON.stringify(data)); showSaveStatus(true); }
    catch { showSaveStatus(false); }
  }

  function emptyRecord(demo) {
    return {
      instrument: demo ? "分光计（Δ_仪 = 1'）" : "",
      prismId: demo ? "PPT 18页示范三棱镜" : "",
      major: "",
      labDate: "",
      procedurePlan: "",
      work: "",
      note: "",
      rows: demo
        ? lab7Demo.map(r => ({ ...r }))
        : Array.from({ length: RUN_COUNT }, () => emptyLab7Row()),
      phiMeanDeg: "",
      phiMeanMin: "",
      apexMeanDeg: "",
      apexMeanMin: "",
      sPhiInput: "",
      deltaAInput: ""
    };
  }

  function validStored(obj) {
    return obj && Array.isArray(obj.rows) && obj.rows.length === RUN_COUNT
      && obj.rows.every(r => r && typeof r === "object");
  }

  function makeDmsPair(rowIdx, degKey, minKey, labelBase) {
    const wrap = el("div");
    wrap.className = "dms-input";

    const dInp = document.createElement("input");
    dInp.type = "number";
    dInp.step = "1";
    dInp.min = "0";
    dInp.max = "359";
    dInp.className = "deg";
    dInp.placeholder = "度";
    dInp.value = data.rows[rowIdx][degKey] ?? "";
    dInp.setAttribute("aria-label", `第 ${rowIdx + 1} 次 ${labelBase} 度`);

    const mInp = document.createElement("input");
    mInp.type = "number";
    mInp.step = "1";
    mInp.min = "0";
    mInp.max = "59";
    mInp.className = "min";
    mInp.placeholder = "分";
    mInp.value = data.rows[rowIdx][minKey] ?? "";
    mInp.setAttribute("aria-label", `第 ${rowIdx + 1} 次 ${labelBase} 分`);

    const validateAndSave = (inp, lo, hi, unitName) => {
      const hint = by("readingHint");
      const v = inp.value.trim();
      if (v !== "") {
        const n = Number(v);
        if (!Number.isInteger(n) || n < lo || n > hi) {
          hint.textContent = `第 ${rowIdx + 1} 次 ${labelBase} 的${unitName}应为 ${lo}–${hi} 之间的整数。`;
          return false;
        }
      }
      hint.textContent = "";
      return true;
    };

    dInp.oninput = () => {
      if (!validateAndSave(dInp, 0, 359, "度")) return;
      data.rows[rowIdx][degKey] = dInp.value.trim();
      persist(); render();
    };
    mInp.oninput = () => {
      if (!validateAndSave(mInp, 0, 59, "分")) return;
      data.rows[rowIdx][minKey] = mInp.value.trim();
      persist(); render();
    };

    wrap.append(dInp, Object.assign(el("span", "°"), { className: "dms-unit" }), mInp, Object.assign(el("span", "'"), { className: "dms-unit" }));
    return wrap;
  }

  function load() {
    by("readingHint").textContent = "";
    const demo = mode() === "demo";
    const stored = storedMeasurement(mode());
    data = validStored(stored) ? stored : emptyRecord(demo);

    for (const id of ["instrument", "prismId", "major", "labDate", "procedurePlan", "work", "note",
      "phiMeanDeg", "phiMeanMin", "apexMeanDeg", "apexMeanMin", "sPhiInput", "deltaAInput"]) {
      const node = by(id);
      if (node) node.value = data[id] ?? "";
    }

    const body = by("angleTable").querySelector("tbody");
    body.replaceChildren();
    for (let i = 0; i < RUN_COUNT; i++) {
      const tr = body.insertRow();
      if (i === 0) {
        const side = el("th", "测量次数");
        side.rowSpan = RUN_COUNT;
        side.className = "row-label";
        tr.append(side);
      }
      const idxCell = el("th", String(i + 1));
      idxCell.className = "row-label";
      tr.append(idxCell);
      tr.insertCell().append(makeDmsPair(i, "t1d", "t1m", "AB面 游标I"));
      tr.insertCell().append(makeDmsPair(i, "t2d", "t2m", "AB面 游标II"));
      tr.insertCell().append(makeDmsPair(i, "p1d", "p1m", "AC面 游标I"));
      tr.insertCell().append(makeDmsPair(i, "p2d", "p2m", "AC面 游标II"));

      const c1 = tr.insertCell(); c1.className = "computed"; c1.id = `phi1Cell_${i}`;
      const c2 = tr.insertCell(); c2.className = "computed"; c2.id = `phi2Cell_${i}`;
      const cm = tr.insertCell(); cm.className = "computed"; cm.id = `phiMeanCell_${i}`;
    }

    const foot = body.insertRow();
    foot.className = "summary-row";
    const fLbl = el("th", "平均值");
    fLbl.colSpan = 2;
    foot.append(fLbl);
    for (let k = 0; k < 6; k++) {
      const td = foot.insertCell();
      td.className = "diag-dash";
      td.textContent = "—";
    }
    const fVal = foot.insertCell();
    fVal.className = "computed";
    fVal.id = "phiGrandMeanCell";
    fVal.textContent = "—";

    render();
  }

  function render() {
    const st = spectrometerStats(data);
    st.rows.forEach((r, i) => {
      const c1 = by(`phi1Cell_${i}`);
      const c2 = by(`phi2Cell_${i}`);
      const cm = by(`phiMeanCell_${i}`);
      if (c1) {
        c1.replaceChildren(r.valid1 ? formatDms(r.phi1Min, 0) : "—");
        if (r.valid1 && r.crossed1) {
          const z = el("span", "跨零点"); z.className = "zero-flag"; c1.append(z);
        }
      }
      if (c2) {
        c2.replaceChildren(r.valid2 ? formatDms(r.phi2Min, 0) : "—");
        if (r.valid2 && r.crossed2) {
          const z = el("span", "跨零点"); z.className = "zero-flag"; c2.append(z);
        }
      }
      if (cm) {
        cm.replaceChildren(r.valid ? formatDms(r.phiMin, r.phiMin % 1 === 0 ? 0 : 1) : "—");
        if (r.valid && r.vernierDiffMin > 10) {
          const w = el("span", `两游标差 ${r.vernierDiffMin.toFixed(0)}'`);
          w.className = "warn-flag";
          cm.append(w);
        }
      }
    });

    const grand = by("phiGrandMeanCell");
    if (grand) grand.textContent = st.count > 0 ? st.phiRoundText : "—";

    const hint = by("readingHint");
    if (st.anyCrossed && !hint.textContent) {
      hint.textContent = "已自动检测到跨 0°/360° 零点的测次，并按 360° − |θ − θ'| 计算补角 φ。";
    }

    drawSpectrometerPlot(by("plot"), data);

    const stats = by("stats");
    stats.replaceChildren();
    const grid = el("div"); grid.className = "lab7-stats-grid";

    const c1 = el("div"); c1.className = "lab7-stat-card";
    c1.append(el("h4", "补角与顶角平均值"));
    if (st.count > 0) {
      c1.append(
        el("p", `有效组数：${st.count} / ${RUN_COUNT} 组`),
        el("p", `φ̄ = ${st.phiRoundText}（精确 ${formatDms(st.phiMeanMin, 2)}）`),
        el("p", `Ā = 180° − φ̄ = ${st.apexRoundText}（精确 ${formatDms(st.apexMeanMin, 2)}）`)
      );
      if (Number.isFinite(st.maxVernierDiff)) {
        c1.append(el("p", `最大双游标差 |φⅠ − φⅡ| = ${st.maxVernierDiff.toFixed(0)}'`));
      }
    } else {
      c1.append(el("p", "请先填写表 7-1 的双游标度、分读数。"));
    }
    grid.append(c1);

    const c2 = el("div"); c2.className = "lab7-stat-card";
    c2.append(el("h4", "不确定度评定（A 类 + B 类）"));
    if (st.count >= 2) {
      c2.append(
        el("p", `贝塞尔标准偏差 S_φ = ${st.sPhiMin.toFixed(2)}'（四舍五入 ${Math.round(st.sPhiMin)}'）`),
        el("p", `仪器误差 (Δ_φ)_B = Δ_仪 = ${st.deltaInstMin}'`),
        el("p", `合成不确定度 Δ_A = Δ_φ = √(S_φ² + 1²) = ${st.deltaAMin.toFixed(2)}'（进位取 ${st.deltaARoundMin}'）`)
      );
    } else {
      c2.append(el("p", "至少完成 2 组完整测量后计算标准偏差与合成不确定度。"));
    }
    grid.append(c2);

    const c3 = el("div"); c3.className = "lab7-stat-card";
    c3.append(el("h4", "最终测量结果表示"));
    if (st.count >= 2) {
      const strong = el("p");
      strong.append(el("strong", `A = ${st.apexRoundText} ± ${st.deltaARoundMin}'`));
      c3.append(
        strong,
        el("p", `（对应补角 φ = ${st.phiRoundText} ± ${st.deltaARoundMin}'）`),
        el("p", "注：按实验册规则，不确定度 Δ_A 只进不舍取整分。")
      );
    } else {
      c3.append(el("p", "完成至少 2 组测量后给出 A = Ā ± Δ_A。"));
    }
    grid.append(c3);

    stats.append(grid);
  }

  for (const id of ["instrument", "prismId", "major", "labDate", "procedurePlan", "work", "note",
    "phiMeanDeg", "phiMeanMin", "apexMeanDeg", "apexMeanMin", "sPhiInput", "deltaAInput"]) {
    const node = by(id);
    if (!node) continue;
    node.oninput = () => { data[id] = node.value; persist(); render(); };
  }

  by("check").onclick = () => {
    const st = spectrometerStats(data);
    if (st.count < 2) {
      by("mathFeedback").textContent = "请先在表 7-1 至少填写 2 组完整双游标数据（或切换至「模拟练习」体验 PPT 第 18 页示范算例）。";
      return;
    }
    const flags = calculationChecks(data);
    const labels = ["补角平均值 φ̄", "顶角平均值 Ā", "标准偏差 S_φ", "合成不确定度 Δ_A"];
    const wrong = labels.filter((_, i) => !flags[i]);
    by("mathFeedback").textContent = wrong.length === 0
      ? `核对通过！φ̄ = ${st.phiRoundText}，Ā = ${st.apexRoundText}，S_φ = ${st.sPhiMin.toFixed(2)}'，Δ_A = ${st.deltaAMin.toFixed(2)}'（进位取 ${st.deltaARoundMin}'）。`
      : `请再复核：${wrong.join("、")}。提醒：1° = 60'，A = 180° − φ̄，S_φ 用 n−1 作分母，Δ_A = √(S_φ² + 1²)。`;
    updateReferenceGate();
  };

  by("mode").onchange = load;
  measurementSnapshot = targetMode => targetMode === mode() ? structuredClone(data) : storedMeasurement(targetMode);
  load();
}
