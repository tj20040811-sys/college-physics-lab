"use strict";

function calculationChecks(record) {
  const st = torsionStats(record);
  const closeVal = (input, target, absTol, relTol, scale = 1) => {
    const raw = parseNum(input);
    if (!Number.isFinite(raw) || !Number.isFinite(target)) return false;
    // Allow either scaled input (e.g. 5.081 for ×10^-4) or full SI scientific input (e.g. 5.081e-4)
    const directOk = Math.abs(raw - target) <= Math.max(absTol, Math.abs(target) * relTol);
    const scaledVal = raw * scale;
    const scaledOk = Math.abs(scaledVal - target) <= Math.max(absTol, Math.abs(target) * relTol);
    return directOk || scaledOk;
  };
  return [
    closeVal(record?.checkK, st.K, 0.001, 0.015, 1),
    closeVal(record?.checkI0, st.I0, 1.5e-5, 0.02, 1e-4),
    closeVal(record?.checkI2, st.I2Exp, 4e-5, 0.02, 1e-3),
    closeVal(record?.checkI4, st.I4Exp, 8e-5, 0.02, 1e-3)
  ];
}

let measurementSnapshot = () => null;

function initLab3Measurement() {
  let data;
  const mode = () => by("mode").value;

  function persist() {
    if (draft.measurements) { draft.measurements[mode()] = data; save(); return; }
    try { localStorage.setItem(measurementKey(mode()), JSON.stringify(data)); showSaveStatus(true); }
    catch { showSaveStatus(false); }
  }

  function emptyRecord(demo) {
    return {
      instrument: demo ? "TH-2 型扭摆仪" : "",
      major: "",
      labDate: "",
      procedurePlan: "",
      work: "",
      note: "",
      caliperDiv: demo ? lab3Demo.caliperDiv : "0.02",
      caliperZero: demo ? lab3Demo.caliperZero : "0.00",
      bracketI1e5: demo ? lab3Demo.bracketI1e5 : "2.32",
      t0: demo ? [...lab3Demo.t0] : ["", "", ""],
      m1: demo ? lab3Demo.m1 : "",
      d1: demo ? [...lab3Demo.d1] : ["", "", ""],
      t1: demo ? [...lab3Demo.t1] : ["", "", ""],
      m2: demo ? lab3Demo.m2 : "",
      d2Out: demo ? [...lab3Demo.d2Out] : ["", "", ""],
      d2In: demo ? [...lab3Demo.d2In] : ["", "", ""],
      t2: demo ? [...lab3Demo.t2] : ["", "", ""],
      m4: demo ? lab3Demo.m4 : "",
      l4: demo ? lab3Demo.l4 : "",
      t4: demo ? [...lab3Demo.t4] : ["", "", ""],
      checkK: "",
      checkI0: "",
      checkI2: "",
      checkI4: ""
    };
  }

  function validStored(obj) {
    return obj && Array.isArray(obj.t0) && obj.t0.length === TRIAL_COUNT
      && Array.isArray(obj.t1) && obj.t1.length === TRIAL_COUNT
      && Array.isArray(obj.t2) && obj.t2.length === TRIAL_COUNT
      && Array.isArray(obj.t4) && obj.t4.length === TRIAL_COUNT
      && Array.isArray(obj.d1) && obj.d1.length === TRIAL_COUNT;
  }

  function makeInput(key, idx, step, labelText) {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.step = step;
    inp.placeholder = step === "0.001" ? "0.000" : step === "0.01" ? "0.00" : "0";
    inp.value = idx === null ? (data[key] ?? "") : (data[key][idx] ?? "");
    inp.setAttribute("aria-label", labelText);
    inp.oninput = () => {
      const hint = by("readingHint");
      const v = inp.value.trim();
      if (v !== "" && (Number.isNaN(Number(v)) || Number(v) < 0)) {
        hint.textContent = labelText + " 应为非负有效数值。";
        return;
      }
      hint.textContent = "";
      if (idx === null) data[key] = v;
      else data[key][idx] = v;
      persist();
      render();
    };
    return inp;
  }

  function buildTable() {
    const body = by("torsionTable").querySelector("tbody");
    body.replaceChildren();

    const td = (text, cls, rs = 1, cs = 1) => {
      const cell = el("td", text);
      if (cls) cell.className = cls;
      if (rs > 1) cell.rowSpan = rs;
      if (cs > 1) cell.colSpan = cs;
      return cell;
    };
    const th = (text, cls, rs = 1) => {
      const cell = el("th", text);
      if (cls) cell.className = cls;
      if (rs > 1) cell.rowSpan = rs;
      return cell;
    };

    // Group 1: 金属载物盘 (4 rows)
    for (let r = 0; r < 4; r++) {
      const tr = body.insertRow();
      if (r === 0) {
        tr.append(th("金属载物盘", "obj-cell", 4));
        tr.append(td("", "diag-blank", 4));
        tr.append(td("", "diag-blank", 4, 2));
        tr.append(td("T₀", "sub-lbl", 3));
      }
      if (r < 3) {
        const c = tr.insertCell(); c.append(makeInput("t0", r, "0.001", `载物盘 T₀ 第 ${r + 1} 次`));
      } else {
        tr.append(td("T̄₀", "sub-lbl"));
        tr.append(td("—", "mean-cell")); tr.lastChild.id = "cell_T0bar";
      }
      if (r === 0) {
        tr.append(td("", "diag-blank", 4));
        const i0Cell = td("—", "computed", 4); i0Cell.id = "cell_I0"; tr.append(i0Cell);
        tr.append(td("", "diag-blank", 4));
      }
    }

    // Group 2: 塑料圆柱 (4 rows)
    for (let r = 0; r < 4; r++) {
      const tr = body.insertRow();
      if (r === 0) {
        tr.append(th("塑料圆柱", "obj-cell", 4));
        const mCell = td("", "", 4); mCell.append(makeInput("m1", null, "0.001", "塑料圆柱质量 m₁ / kg")); tr.append(mCell);
        tr.append(td("D₁", "sub-lbl", 3));
      }
      if (r < 3) {
        const cd = tr.insertCell(); cd.append(makeInput("d1", r, "0.01", `塑料圆柱 D₁ 第 ${r + 1} 次`));
      } else {
        tr.append(td("D̄₁", "sub-lbl"));
        const c = td("—", "mean-cell"); c.id = "cell_D1bar"; tr.append(c);
      }
      if (r === 0) tr.append(td("T₁", "sub-lbl", 3));
      if (r < 3) {
        const ct = tr.insertCell(); ct.append(makeInput("t1", r, "0.001", `塑料圆柱 T₁ 第 ${r + 1} 次`));
      } else {
        tr.append(td("T̄₁", "sub-lbl"));
        const c = td("—", "mean-cell"); c.id = "cell_T1bar"; tr.append(c);
      }
      if (r === 0) {
        const tCell = td("—", "computed", 4); tCell.id = "cell_I1t"; tr.append(tCell);
        const eCell = td("—", "computed", 4); eCell.id = "cell_I1e"; tr.append(eCell);
        const rCell = td("—", "computed", 4); rCell.id = "cell_Er1"; tr.append(rCell);
      }
    }

    // Group 3: 金属圆筒 (8 rows: D外 × 3 + D外bar + D内 × 3 + D内bar)
    for (let r = 0; r < 8; r++) {
      const tr = body.insertRow();
      if (r === 0) {
        tr.append(th("金属圆筒", "obj-cell", 8));
        const mCell = td("", "", 8); mCell.append(makeInput("m2", null, "0.001", "金属圆筒质量 m₂ / kg")); tr.append(mCell);
        tr.append(td("D外", "sub-lbl", 3));
      }
      if (r < 3) {
        const cd = tr.insertCell(); cd.append(makeInput("d2Out", r, "0.01", `金属圆筒 D外 第 ${r + 1} 次`));
      } else if (r === 3) {
        tr.append(td("D̄外", "sub-lbl"));
        const c = td("—", "mean-cell"); c.id = "cell_D2Outbar"; tr.append(c);
      } else if (r === 4) {
        tr.append(td("D内", "sub-lbl", 3));
        const cd = tr.insertCell(); cd.append(makeInput("d2In", 0, "0.01", "金属圆筒 D内 第 1 次"));
      } else if (r < 7) {
        const cd = tr.insertCell(); cd.append(makeInput("d2In", r - 4, "0.01", `金属圆筒 D内 第 ${r - 3} 次`));
      } else {
        tr.append(td("D̄内", "sub-lbl"));
        const c = td("—", "mean-cell"); c.id = "cell_D2Inbar"; tr.append(c);
      }

      if (r === 0) {
        tr.append(td("T₂", "sub-lbl", 6));
      }
      if (r === 0) {
        const c = td("", "", 2); c.append(makeInput("t2", 0, "0.001", "金属圆筒 T₂ 第 1 次")); tr.append(c);
      } else if (r === 2) {
        const c = td("", "", 2); c.append(makeInput("t2", 1, "0.001", "金属圆筒 T₂ 第 2 次")); tr.append(c);
      } else if (r === 4) {
        const c = td("", "", 2); c.append(makeInput("t2", 2, "0.001", "金属圆筒 T₂ 第 3 次")); tr.append(c);
      } else if (r === 6) {
        tr.append(td("T̄₂", "sub-lbl", 2));
        const c = td("—", "mean-cell", 2); c.id = "cell_T2bar"; tr.append(c);
      }

      if (r === 0) {
        const tCell = td("—", "computed", 8); tCell.id = "cell_I2t"; tr.append(tCell);
        const eCell = td("—", "computed", 8); eCell.id = "cell_I2e"; tr.append(eCell);
        const rCell = td("—", "computed", 8); rCell.id = "cell_Er2"; tr.append(rCell);
      }
    }

    // Group 4: 金属细杆 (4 rows)
    for (let r = 0; r < 4; r++) {
      const tr = body.insertRow();
      if (r === 0) {
        tr.append(th("金属细杆", "obj-cell", 4));
        const mCell = td("", "", 4); mCell.append(makeInput("m4", null, "0.001", "金属细杆质量 m₄ / kg")); tr.append(mCell);
        const lLbl = td("l (mm)", "sub-lbl", 4); tr.append(lLbl);
        const lCell = td("", "", 4); lCell.append(makeInput("l4", null, "0.5", "金属细杆长度 l / mm")); tr.append(lCell);
        tr.append(td("T₄", "sub-lbl", 3));
      }
      if (r < 3) {
        const ct = tr.insertCell(); ct.append(makeInput("t4", r, "0.001", `金属细杆 T₄ 第 ${r + 1} 次`));
      } else {
        tr.append(td("T̄₄", "sub-lbl"));
        const c = td("—", "mean-cell"); c.id = "cell_T4bar"; tr.append(c);
      }
      if (r === 0) {
        const tCell = td("—", "computed", 4); tCell.id = "cell_I4t"; tr.append(tCell);
        const eCell = td("—", "computed", 4); eCell.id = "cell_I4e"; tr.append(eCell);
        const rCell = td("—", "computed", 4); rCell.id = "cell_Er4"; tr.append(rCell);
      }
    }
  }

  function load() {
    by("readingHint").textContent = "";
    const demo = mode() === "demo";
    const stored = storedMeasurement(mode());
    data = validStored(stored) ? stored : emptyRecord(demo);
    for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "caliperDiv", "caliperZero", "bracketI1e5", "checkK", "checkI0", "checkI2", "checkI4"]) {
      const node = by(id);
      if (node) node.value = data[id] ?? "";
    }
    buildTable();
    render();
  }

  function render() {
    by("mathFeedback").textContent = "";
    const st = torsionStats(data);
    by("cell_T0bar").textContent = st.t0.n ? st.t0.mean.toFixed(3) : "—";
    by("cell_I0").textContent = fmtSci(st.I0);
    by("cell_D1bar").textContent = st.d1.n ? st.d1.mean.toFixed(2) : "—";
    by("cell_T1bar").textContent = st.t1.n ? st.t1.mean.toFixed(3) : "—";
    by("cell_I1t").textContent = fmtSci(st.I1Theo);
    by("cell_I1e").textContent = fmtSci(st.I1Exp);
    by("cell_Er1").textContent = Number.isFinite(st.er1) ? st.er1.toFixed(1) + "%" : "—";

    by("cell_D2Outbar").textContent = st.d2Out.n ? st.d2Out.mean.toFixed(2) : "—";
    by("cell_D2Inbar").textContent = st.d2In.n ? st.d2In.mean.toFixed(2) : "—";
    by("cell_T2bar").textContent = st.t2.n ? st.t2.mean.toFixed(3) : "—";
    by("cell_I2t").textContent = fmtSci(st.I2Theo);
    by("cell_I2e").textContent = fmtSci(st.I2Exp);
    by("cell_Er2").textContent = Number.isFinite(st.er2) ? st.er2.toFixed(1) + "%" : "—";

    by("cell_T4bar").textContent = st.t4.n ? st.t4.mean.toFixed(3) : "—";
    by("cell_I4t").textContent = fmtSci(st.I4Theo);
    by("cell_I4e").textContent = fmtSci(st.I4Exp);
    by("cell_Er4").textContent = Number.isFinite(st.er4) ? st.er4.toFixed(1) + "%" : "—";

    drawTorsionPlot(by("plot"), data);
    const { calibLines, bodiesLines, uncLines } = torsionSummary(data);
    const stats = by("stats");
    stats.replaceChildren();
    const grid = el("div"); grid.className = "lab3-stats-grid";
    const mkCard = (title, lines) => {
      const card = el("div"); card.className = "lab3-stat-card";
      card.append(el("h4", title));
      lines.forEach(s => card.append(el("p", s)));
      return card;
    };
    grid.append(
      mkCard("扭摆仪定标（K 与 I₀）", calibLines),
      mkCard("各物体转动惯量与相对误差", bodiesLines),
      mkCard("金属细杆不确定度估算", uncLines)
    );
    stats.append(grid);
  }

  by("check").onclick = () => {
    const st = torsionStats(data);
    if (!Number.isFinite(st.K)) {
      by("mathFeedback").textContent = "请先填完载物盘 T₀ 与塑料圆柱 m₁、D₁、T₁ 数据。";
      return;
    }
    const checks = calculationChecks(data);
    const labels = ["扭转常数 K", "载物盘 I₀", "金属圆筒 I₂", "金属细杆 I₄"];
    const missed = labels.filter((_, i) => !checks[i]);
    by("mathFeedback").textContent = missed.length === 0
      ? "全部 4 项核对吻合！单位换算与扣减处理正确。"
      : `当前吻合 ${4 - missed.length} / 4。请再核对：${missed.join("、")}（注意直径 mm→m，细杆减 I₄支）。`;
  };

  for (const id of ["instrument", "major", "labDate", "procedurePlan", "work", "note", "caliperDiv", "caliperZero", "bracketI1e5", "checkK", "checkI0", "checkI2", "checkI4"]) {
    const node = by(id);
    if (node) node.oninput = () => { data[id] = node.value; persist(); render(); };
  }

  by("mode").value = draft.measurementMode || "real";
  by("mode").onchange = () => { draft.measurementMode = by("mode").value; save(); load(); };
  load();

  measurementSnapshot = source => source === mode() ? data : storedMeasurement(source);
}
