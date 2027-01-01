"use strict";
const by = id => document.getElementById(id);
const prepPanels = [...document.querySelectorAll("[data-panel]")];
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
const action = (text, fn) => { const button = el("button", text); button.onclick = fn; return button; };
function writeText(parent, tag, text) { const n = el(tag, text); parent.append(n); return n; }

const lessons = [
  {
    title: "电子–氩原子碰撞与能级跃迁微观图像",
    page: 63,
    ref: "实验原理 · 玻尔假设与能量交换（课件第 4、8–11 页）",
    steps: [
      "阴极 K 热发射出的电子经 K–G₁ 加速进入 G₁–G₂ 碰撞区，在加速电场 U_G2K 下不断获得动能 eU。",
      "当电子动能 eU 小于氩原子第一激发能 ΔE = E₂ − E₁ = 11.55 eV 时，与质量大得多的 Ar 原子仅发生弹性碰撞，几乎无能量转移。",
      "当 eU ≥ 11.55 eV 时发生非弹性碰撞，Ar 原子吸收 11.55 eV 跃迁至第一激发态（随后辐射 107.3 nm 紫外光子），电子失去大部分动能。",
      "失去能量的电子到达 G₂ 后无法克服反向拒斥电场 eV_P，被 G₂ 吸收，板极电流 I_p 急剧下降形成波谷。拖动下方滑块切换 V_G2 观察。"
    ],
    q: "当电子在加速电场中获得的动能 eU 小于氩原子第一激发能 ΔE = E₂ − E₁ 时，电子与氩原子之间主要发生什么碰撞？",
    choices: ["弹性碰撞，二者之间几乎没有能量转移", "非弹性碰撞，电子把全部动能传给氩原子", "电离碰撞，氩原子立即失去外层电子"],
    answer: 0,
    hint: "原子能量是量子化的，当电子能量低于最小激发能 ΔE 时无法激发原子，只能发生弹性碰撞。"
  },
  {
    title: "FD-FH-I 面板读数与灯丝电压的影响",
    page: 64,
    ref: "实验仪器与内容 · 面板操作与参数影响（课件第 13–15 页）",
    steps: [
      "FD-FH-I 实验仪面板左侧显示板极电流 I_p（配 1 μA / 100 nA / 10 nA / 1 nA 放大档位），右侧显示电压示数。",
      "特别注意：V_G2 的实际电压等于表头示数 × 10，且设定终止值严禁超过 90 V；手动测完后应尽快将 V_G2 减为零。",
      "增大灯丝电压 V_F 会提高阴极温度与热电子发射量，使 I_p 曲线整体抬高、峰谷幅值增大；但相邻峰间距始终保持 ~11.55 V。",
      "尝试拖动下方 V_G2、V_F、V_P 滑块和接触电势差开关，观察曲线幅值与水平位置的变化规律。"
    ],
    q: "在 FD-FH-I 面板手动读取加速电压 V_G2 时，若表头显示 5.28（单位 ×10 V），则实际的加速电压 V_G2 为多少 V？",
    answer: "52.8",
    hint: "注意面板与表 9-1 的倍率说明：V_G2 实际电压 = 表头示数 × 10。"
  },
  {
    title: "逐差法求第一激发电位与接触电势差抵消",
    page: 66,
    ref: "数据处理 · 逐差法与思考题 3（课件第 17 页、报告第 66–67 页）",
    steps: [
      "由于阴极 K 与栅极 G₂ 材料不同，存在恒定的接触电势差 V_c，使得第 1 个电流峰通常不出现在 11.55 V（例如出现在 18.0 V）。",
      "但整个 I_p–V_G2 曲线上的全部波峰发生等量平移：U_k = k U₀ + V_c，因此任意两峰作差均可消去 V_c。",
      "选取 6 个连续波峰 U₁–U₆，用逐差法计算：V_g = (1/9)[(U₄ − U₁) + (U₅ − U₂) + (U₆ − U₃)]，充分利用全部数据并减小偶然误差。",
      "拖动下方接触电势差滑块 V_c（−3 V 至 +8 V），观察 U₁ 大幅移动时各逐差跨度与最终 V_g 是否保持不变。"
    ],
    q: "由于存在接触电势差使得第一个电流峰值不在 11.55 V，它会影响用逐差法测得的氩原子第一激发电位的值吗？",
    choices: ["会显著偏大", "不会，恒定的接触电势差在作差计算时完全相互抵消", "会使相邻两峰间距减半"],
    answer: 1,
    hint: "设平移量为 V_c，则 U_{i+3} − U_i = [(i+3)U₀ + V_c] − (iU₀ + V_c) = 3U₀，V_c 自动消去。"
  }
];

const profile = JSON.parse(sessionStorage.getItem("newton-login") || "null");
const suffix = profile ? ":" + profile.number : ":guest";
const draftKey = "franck-hertz-class-draft-v1" + suffix;
const measurementKey = mode => "franck-hertz-measure-v1-" + mode + suffix;
const draft = JSON.parse(localStorage.getItem(draftKey) || "null") || {
  id: crypto.randomUUID(), version: 0, attempts: [[], [], []], student: "", analysis: "", figure: "", material: ""
};
if (profile) {
  draft.student = profile.student;
  draft.identity = { ...draft.identity, number: profile.number };
}

function storedMeasurement(mode) {
  if (draft.measurements) return draft.measurements[mode];
  return JSON.parse(localStorage.getItem(measurementKey(mode)) || "null");
}
function showSaveStatus(ok) {
  const status = by("saveStatus");
  if (status) {
    status.textContent = ok ? "已自动保存 · 本浏览器" : "保存失败，请保留当前页面并检查浏览器存储空间";
    status.dataset.state = ok ? "saved" : "error";
  }
}
function save() {
  try { localStorage.setItem(draftKey, JSON.stringify(draft)); showSaveStatus(true); return true; }
  catch { showSaveStatus(false); return false; }
}

const canvas = by("scene"), ctx = canvas.getContext("2d");
let lesson = 0, progress = 20, timer = null;
let simVg2 = 18.0, simVp = 7.5, simVf = 2.30, simContactV = 6.45, simHighlightPair = -1;

function rebuildSimTools() {
  by("simTools")?.remove();
  const bar = el("div"); bar.id = "simTools"; bar.className = "sim-tool-row";
  if (lesson === 0) {
    const vLbl = el("label", "加速电压 V_G2：");
    const vRange = el("input"); vRange.type = "range"; vRange.min = "0"; vRange.max = "85"; vRange.step = "0.5"; vRange.value = String(simVg2);
    const vVal = el("span", `${simVg2.toFixed(1)} V`);
    vRange.oninput = () => {
      stop(); simVg2 = Number(vRange.value); vVal.textContent = `${simVg2.toFixed(1)} V`;
      progress = (simVg2 / 85) * 100; draw();
    };
    vLbl.append(vRange, vVal);

    const pLbl = el("label", "拒斥 V_P：");
    const pRange = el("input"); pRange.type = "range"; pRange.min = "1.5"; pRange.max = "8.5"; pRange.step = "0.5"; pRange.value = String(simVp);
    const pVal = el("span", `${simVp.toFixed(1)} V`);
    pRange.oninput = () => { simVp = Number(pRange.value); pVal.textContent = `${simVp.toFixed(1)} V`; draw(); };
    pLbl.append(pRange, pVal);

    const presets = el("div"); presets.style.display = "flex"; presets.style.gap = "6px"; presets.style.flexWrap = "wrap";
    for (const [lbl, val] of [["8V 弹性", 8], ["18V 第1峰", 18], ["23.5V 第1谷", 23.5], ["53V 多重碰撞", 53]]) {
      presets.append(action(lbl, () => {
        stop(); simVg2 = val; vRange.value = String(val); vVal.textContent = `${val.toFixed(1)} V`;
        progress = (val / 85) * 100; draw();
      }));
    }
    bar.append(vLbl, pLbl, presets);
  } else if (lesson === 1) {
    const vLbl = el("label", "V_G2：");
    const vRange = el("input"); vRange.type = "range"; vRange.min = "0"; vRange.max = "90"; vRange.step = "0.5"; vRange.value = String(simVg2);
    const vVal = el("span", `${simVg2.toFixed(1)} V`);
    vRange.oninput = () => {
      stop(); simVg2 = Number(vRange.value); vVal.textContent = `${simVg2.toFixed(1)} V`;
      progress = (simVg2 / 90) * 100; draw();
    };
    vLbl.append(vRange, vVal);

    const fLbl = el("label", "灯丝 V_F：");
    const fRange = el("input"); fRange.type = "range"; fRange.min = "1.6"; fRange.max = "3.0"; fRange.step = "0.05"; fRange.value = String(simVf);
    const fVal = el("span", `${simVf.toFixed(2)} V`);
    fRange.oninput = () => { simVf = Number(fRange.value); fVal.textContent = `${simVf.toFixed(2)} V`; draw(); };
    fLbl.append(fRange, fVal);

    const pLbl = el("label", "拒斥 V_P：");
    const pRange = el("input"); pRange.type = "range"; pRange.min = "1.5"; pRange.max = "8.5"; pRange.step = "0.5"; pRange.value = String(simVp);
    const pVal = el("span", `${simVp.toFixed(1)} V`);
    pRange.oninput = () => { simVp = Number(pRange.value); pVal.textContent = `${simVp.toFixed(1)} V`; draw(); };
    pLbl.append(pRange, pVal);

    const cBtn = action(simContactV > 0.1 ? "接触电势差：+6.45 V" : "接触电势差：0 V", () => {
      simContactV = simContactV > 0.1 ? 0 : 6.45;
      cBtn.textContent = simContactV > 0.1 ? "接触电势差：+6.45 V" : "接触电势差：0 V";
      cBtn.setAttribute("aria-pressed", String(simContactV > 0.1));
      draw();
    });
    cBtn.setAttribute("aria-pressed", String(simContactV > 0.1));
    bar.append(vLbl, fLbl, pLbl, cBtn);
  } else {
    const cLbl = el("label", "接触电势差 V_c：");
    const cRange = el("input"); cRange.type = "range"; cRange.min = "-3"; cRange.max = "8"; cRange.step = "0.2"; cRange.value = String(simContactV);
    const cVal = el("span", `${simContactV >= 0 ? "+" : ""}${simContactV.toFixed(1)} V`);
    cRange.oninput = () => {
      stop(); simContactV = Number(cRange.value); cVal.textContent = `${simContactV >= 0 ? "+" : ""}${simContactV.toFixed(1)} V`;
      progress = ((simContactV + 3) / 11) * 100; draw();
    };
    cLbl.append(cRange, cVal);

    const pWrap = el("div"); pWrap.style.display = "flex"; pWrap.style.gap = "6px"; pWrap.style.flexWrap = "wrap";
    for (const [lbl, idx] of [["全部 3 组", -1], ["U₄−U₁", 0], ["U₅−U₂", 1], ["U₆−U₃", 2]]) {
      const b = action(lbl, () => {
        simHighlightPair = idx;
        [...pWrap.children].forEach(ch => ch.setAttribute("aria-pressed", String(ch === b)));
        draw();
      });
      b.setAttribute("aria-pressed", String(idx === simHighlightPair));
      pWrap.append(b);
    }
    bar.append(cLbl, pWrap);
  }
  canvas.after(bar);
}

function draw() {
  by("timeline").value = String(progress);
  const t = progress / 100;
  if (lesson === 0) {
    drawCollisionSim(ctx, simVg2, simVp, t * Math.PI * 6);
  } else if (lesson === 1) {
    drawCurveScanSim(ctx, simVg2, simVf, simVp, simContactV);
  } else {
    drawSuccessiveDiffSim(ctx, simContactV, simHighlightPair);
  }
  const steps = lessons[lesson].steps;
  by("caption").textContent = steps[Math.min(steps.length - 1, Math.floor(t * steps.length))];
}

function stop() {
  if (timer) { cancelAnimationFrame(timer); timer = null; }
  by("play").textContent = "播放演示";
}

function answer(value) {
  const unit = lessons[lesson];
  let ok = false;
  if ("choices" in unit) ok = String(value) === String(unit.answer);
  else {
    const num = Number(String(value).trim());
    ok = Number.isFinite(num) && Math.abs(num - Number(unit.answer)) <= 0.2;
  }
  draft.attempts[lesson].push({ value: String(value), ok });
  save();
  by("feedback").textContent = ok ? "判断正确。" + unit.steps.at(-1) : "再核对一次。" + unit.hint;
}

function select(i) {
  stop();
  lesson = i;
  progress = i === 0 ? (simVg2 / 85) * 100 : i === 1 ? (simVg2 / 90) * 100 : ((simContactV + 3) / 11) * 100;
  const unit = lessons[i];
  by("number").textContent = `演示 0${i + 1}`;
  by("title").textContent = unit.title;
  by("pageName").textContent = unit.ref;
  by("guide").textContent = unit.steps.join(" ");
  by("feedback").textContent = "";

  const list = by("lessons"); list.replaceChildren();
  lessons.forEach((item, idx) => {
    const b = action(`0${idx + 1} · ${item.title}`, () => select(idx));
    b.setAttribute("aria-current", idx === i ? "true" : "false");
    list.append(b);
  });

  const ans = by("answers"); ans.replaceChildren();
  by("question").textContent = unit.q;
  if ("choices" in unit) {
    unit.choices.forEach((choice, idx) => ans.append(action(choice, () => answer(idx))));
  } else {
    const lbl = el("label", "实际加速电压 V_G2 / V ");
    const inp = el("input"); inp.type = "number"; inp.step = "0.1"; inp.required = true; inp.placeholder = "例如 52.8";
    lbl.append(inp);
    const btn = action("检查计算", () => { if (inp.reportValidity()) answer(inp.value); });
    ans.append(lbl, btn);
  }
  rebuildSimTools();
  draw();
}

function seek(v) {
  stop();
  progress = Math.min(100, Math.max(0, Number(v)));
  if (lesson === 0) simVg2 = Math.round((progress / 100) * 170) / 2;
  else if (lesson === 1) simVg2 = Math.round((progress / 100) * 180) / 2;
  else simContactV = Math.round((-3 + (progress / 100) * 11) * 5) / 5;
  draw();
}
function moveStep(dir) {
  stop();
  seek(Math.round(progress / 25) * 25 + dir * 25);
}

by("play").onclick = () => {
  if (timer) { stop(); return; }
  if (progress >= 100) progress = 0;
  by("play").textContent = "暂停";
  let last = performance.now();
  function tick(now) {
    progress = Math.min(100, progress + ((now - last) / 7200) * 100);
    last = now;
    if (lesson === 0) simVg2 = (progress / 100) * 85;
    else if (lesson === 1) simVg2 = (progress / 100) * 90;
    else simContactV = -3 + (progress / 100) * 11;
    draw();
    if (progress < 100) timer = requestAnimationFrame(tick);
    else stop();
  }
  timer = requestAnimationFrame(tick);
};
by("back").onclick = () => moveStep(-1);
by("next").onclick = () => moveStep(1);
by("timeline").oninput = e => seek(e.target.value);

// ---------- Apparatus & Principle accordions ----------
const spectrum = document.querySelector(".spectrum");
if (spectrum) {
  spectrum.append(action("暂停演示", e => {
    const paused = spectrum.classList.toggle("paused");
    e.target.textContent = paused ? "继续演示" : "暂停演示";
  }));
}
const instruments = document.querySelector(".instruments");
const figures = document.querySelectorAll(".apparatus-gallery figure");
if (instruments) {
  instruments.querySelectorAll("dt").forEach((term, i) => {
    const details = el("details");
    details.append(el("summary", term.textContent), el("p", term.nextElementSibling.textContent));
    if (figures[i]) { figures[i].before(details); details.append(figures[i]); }
  });
  instruments.remove();
}
for (const i of [2, 3]) {
  const headings = [...prepPanels[i].querySelectorAll(":scope > h3")];
  for (const h of headings) {
    const details = el("details"); details.className = "principle-step"; details.append(el("summary", h.textContent)); h.before(details);
    while (h.nextElementSibling && h.nextElementSibling.tagName !== "H3") details.append(h.nextElementSibling);
    h.remove();
  }
}

// ---------- Interactive sketch pad ----------
const drawing = el("section"); drawing.className = "card";
drawing.append(
  el("h3", "画出弗兰克-赫兹实验电学原理图与预测的 Iₚ–V_G2 曲线"),
  el("p", "按实验报告第 64 页要求，标出充氩管电极（F、K、G₁、G₂、P）、各直流电源（U_F、U_G1K、U_G2K、U_G2P）、微电流表 I_p，并画出预测的周期起伏 I_p–V_G2 曲线。可用鼠标、触控笔或手指绘制，也可上传手绘图照片。")
);
const pad = el("canvas"); pad.width = 880; pad.height = 300; pad.className = "sketch-pad"; pad.setAttribute("aria-label", "弗兰克-赫兹实验电学原理图与预测曲线绘图区");
drawing.append(pad); prepPanels[2].append(drawing);
const ink = pad.getContext("2d");
let pointer = null, brush = "#145845", imageLoading = false, sketchFormat = "image/png";
const undo = [];
function resizePad(w, h) { pad.width = w; pad.height = h; pad.style.maxWidth = (w / h * 65) + "vh"; }
function rememberSketch() { undo.push({ pixels: ink.getImageData(0, 0, pad.width, pad.height), format: sketchFormat }); if (undo.length > 8) undo.shift(); }
function saveSketch() { draft.sketch = pad.toDataURL(sketchFormat, 0.84); save(); }
function whiteBackground() { ink.fillStyle = "white"; ink.fillRect(0, 0, pad.width, pad.height); }
whiteBackground();
if (draft.sketch) {
  imageLoading = true;
  const restored = new Image();
  restored.onload = () => {
    resizePad(restored.naturalWidth, restored.naturalHeight); whiteBackground();
    ink.drawImage(restored, 0, 0); imageLoading = false;
    sketchFormat = draft.sketch.startsWith("data:image/jpeg") ? "image/jpeg" : "image/png";
  };
  restored.onerror = () => { imageLoading = false; };
  restored.src = draft.sketch;
}
function padPos(e) {
  const box = pad.getBoundingClientRect();
  return [(e.clientX - box.left) * pad.width / box.width, (e.clientY - box.top) * pad.height / box.height];
}
pad.onpointerdown = e => {
  if (pointer !== null || imageLoading || e.button !== 0) return;
  pointer = e.pointerId; pad.setPointerCapture(pointer); rememberSketch();
  ink.lineWidth = (brush === "white" ? 18 : 3) * pad.width / pad.getBoundingClientRect().width;
  ink.lineCap = "round"; ink.lineJoin = "round"; ink.strokeStyle = brush;
  const [x, y] = padPos(e); ink.beginPath(); ink.moveTo(x, y); ink.lineTo(x + 0.01, y); ink.stroke();
};
pad.onpointermove = e => { if (e.pointerId === pointer) { ink.lineTo(...padPos(e)); ink.stroke(); } };
pad.onpointerup = pad.onpointercancel = e => { if (e.pointerId === pointer) { pointer = null; saveSketch(); } };
const toolbar = el("div"); toolbar.className = "sketch-tools"; drawing.append(toolbar);
const palette = el("div"); palette.className = "palette"; toolbar.append(palette);
for (const [name, color] of [["深绿", "#145845"], ["黑色", "#1d2b28"], ["红色", "#c83e37"], ["蓝色", "#2563eb"], ["橡皮擦", "white"]]) {
  const button = action(name, () => {
    brush = color;
    for (const item of palette.children) item.setAttribute("aria-pressed", String(item === button));
  });
  button.style.setProperty("--ink", color); button.setAttribute("aria-pressed", String(color === brush));
  palette.append(button);
}
toolbar.append(action("撤销", () => {
  if (!undo.length) return;
  const { pixels, format } = undo.pop();
  resizePad(pixels.width, pixels.height);
  ink.putImageData(pixels, 0, 0); sketchFormat = format; saveSketch();
}), action("清空", () => {
  if (!confirm("确定清空原理图与预测曲线？")) return;
  rememberSketch(); resizePad(880, 300); whiteBackground(); sketchFormat = "image/png"; draft.sketch = ""; save();
}));
const photoPicker = el("input"); photoPicker.type = "file"; photoPicker.accept = "image/jpeg,image/png,image/webp"; photoPicker.hidden = true;
const uploadLbl = action("上传原理手绘图", () => photoPicker.click());
toolbar.append(uploadLbl, photoPicker);
photoPicker.onchange = async () => {
  const file = photoPicker.files[0]; photoPicker.value = ""; if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 15e6) { alert("请选择小于 15 MB 的 JPG、PNG 或 WebP 图片。"); return; }
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    rememberSketch(); resizePad(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
    whiteBackground(); ink.drawImage(bitmap, 0, 0, pad.width, pad.height); bitmap.close();
    sketchFormat = "image/jpeg"; saveSketch();
  } catch { alert("图片无法读取，请重试。"); }
};

// ---------- Report tables & helpers ----------
function renderIdentity(parent, r) { writeText(parent, "p", "姓名　" + r.student + "　　 学号　" + (r.identity?.number || "—")); }
function renderSketch(parent, data) { if (typeof data === "string" && /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(data)) { const img = el("img"); img.src = data; img.alt = "学生绘图"; parent.append(img); } }
function renderResponses(parent, report, index) {
  parent.append(el("h2", stageNames[index]));
  rubrics[index].forEach(([prompt], j) => {
    const item = el("div"); item.className = "written-answer";
    item.append(el("strong", prompt), el("p", report.responses?.[index]?.[j] || "—"));
    parent.append(item);
  });
}

function buildTable91ReportTable(m) {
  const table = el("table"); table.className = "lab9-table compact";
  const body = table.createTBody();
  const isRawX10 = !m || m.vg2Unit !== "v";
  const vgLbl = isRawX10 ? "V_G2/(×10 V)" : "V_G2 / V";
  const ipLbl = `I_p/(${ipUnitLabel(m)})`;
  for (let b = 0; b < TABLE_BLOCKS; b++) {
    const trV = body.insertRow(); trV.className = "vg-row";
    const thV = el("th", vgLbl); thV.className = "row-vg"; trV.append(thV);
    const trI = body.insertRow(); trI.className = "ip-row";
    const thI = el("th", ipLbl); thI.className = "row-ip"; trI.append(thI);
    for (let c = 0; c < COLS_PER_BLOCK; c++) {
      const idx = b * COLS_PER_BLOCK + c;
      trV.insertCell().textContent = m?.vg2?.[idx] || "";
      trI.insertCell().textContent = m?.ip?.[idx] || "";
    }
  }
  return table;
}

function buildPeaksReportTable(m) {
  const st = m ? fhStats(m) : null;
  const table = el("table"); table.className = "peak-table compact";
  const head = table.createTHead().insertRow();
  head.append(el("th", "波峰序号"));
  for (let i = 1; i <= PEAK_COUNT; i++) head.append(el("th", `U${i} / V`));
  const body = table.createTBody();
  const trVal = body.insertRow();
  trVal.append(el("th", "峰值电压"));
  for (let i = 0; i < PEAK_COUNT; i++) {
    const v = st?.activePeaks?.[i];
    trVal.insertCell().textContent = m && Number.isFinite(v) ? v.toFixed(1) : "";
  }
  const trDiff = body.insertRow();
  trDiff.append(el("th", "逐差项 (Uᵢ₊₃−Uᵢ)"));
  const diffNames = ["U₄−U₁", "U₅−U₂", "U₆−U₃"];
  for (let i = 0; i < 3; i++) {
    const td = trDiff.insertCell();
    td.colSpan = 2;
    const d = st?.diffs3?.[i];
    td.textContent = m && Number.isFinite(d) ? `${diffNames[i]} = ${d.toFixed(2)} V` : `${diffNames[i]} = `;
  }
  return table;
}

function rawDataSheet() {
  const sheet = el("section"); sheet.className = "raw-sheet";
  sheet.append(el("h1", "物理实验原始数据记录"), el("p", "实验九　弗兰克-赫兹实验"));
  const info = el("div"); info.className = "sheet-info";
  for (const name of ["实验日期", "仪器组号", "专业", "学号", "姓名"]) {
    const field = el("span", name); field.append(el("i")); info.append(field);
  }
  const space = el("div"); space.className = "handwriting-space";
  sheet.append(
    info,
    el("h2", "表 9-1　氩的 Iₚ–V_G2 数据表（仪器编号 ______ 号；V_f = ______；V_p = ______；V_G1 = ______；V_G2 = ______）"),
    buildTable91ReportTable(),
    el("p", "注：用手机视频功能辅助实验记录，把 V_G2 对应的电流波峰波谷值摘取出来，每个波峰波谷的极值附近保留 2–3 个数据点。"),
    el("h2", "数据处理与备注（注意物理量单位及有效位数，原始数据勿用铅笔）"),
    space,
    el("p", "教师签字 __________________　　______ 年 ____ 月 ____ 日")
  );
  return sheet;
}

// ---------- Reports / Teacher / Materials ----------
const readMeasurements = () => storedMeasurement("real");
by("analysis").value = draft.analysis || "";
by("analysis").oninput = () => { draft.analysis = by("analysis").value; save(); };

function displayPhoto(id, url) {
  const img = by(id + "View");
  img.hidden = !url;
  if (url) img.src = url; else img.removeAttribute("src");
}
for (const id of ["figure", "material"]) {
  displayPhoto(id, draft[id]);
  by(id).onchange = async () => {
    try {
      const f = by(id).files[0]; if (!f) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 15e6) throw Error("请选择小于 15 MB 的 JPG、PNG 或 WebP 图片。");
      const bmp = await createImageBitmap(f), ratio = Math.min(1, 1200 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * ratio)); c.height = Math.max(1, Math.round(bmp.height * ratio));
      const g = c.getContext("2d"); g.fillStyle = "white"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
      draft[id] = c.toDataURL("image/jpeg", 0.76); displayPhoto(id, draft[id]); save();
    } catch (e) { alert(e.message); }
  };
}
function download(data, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const thoughtPrompts = thoughtReferences.map(([prompt]) => prompt);
thoughtPrompts.forEach((prompt, i) => {
  const label = el("label", "（" + (i + 1) + "）" + prompt);
  const input = el("textarea");
  input.value = draft.reflections?.[i] || "";
  input.oninput = () => { draft.reflections ??= {}; draft.reflections[i] = input.value; save(); };
  label.append(input); by("thinking").append(label);
});

function currentReport() {
  const m = readMeasurements() || {
    instrument: "", instrumentId: "", major: "", labDate: "",
    vf: "", vp: "", vg1: "", vg2Max: "85", ipRange: "10 nA", vg2Unit: "x10v",
    vg2: Array(TABLE_SLOTS).fill(""),
    ip: Array(TABLE_SLOTS).fill(""),
    peaks: Array(PEAK_COUNT).fill("")
  };
  return {
    format: "franck-hertz-report-1",
    id: draft.id,
    version: draft.version + 1,
    student: draft.student.trim(),
    responses: draft.responses || {},
    identity: draft.identity || {},
    sketch: draft.sketch || "",
    discussion: draft.analysis || "",
    figure: draft.figure || "",
    attempts: draft.attempts,
    prepChecks: draft.prepChecks || {},
    measurement: m,
    reflections: draft.reflections || {},
    submitted: new Date().toISOString()
  };
}

function previewReport() {
  const report = currentReport(), m = report.measurement;
  const paper = el("article"); paper.className = "paper";
  paper.append(el("h1", "大学物理实验报告"), el("h2", "实验九　弗兰克-赫兹实验"));
  renderIdentity(paper, report);
  paper.append(el("p", "专业　" + (m.major || "________") + "　　 实验日期　" + (m.labDate || "________") + "　　 仪器组号　" + (m.instrument || "________")));
  for (const i of [0, 1, 3, 2]) {
    renderResponses(paper, report, i);
    if (i === 3) renderSketch(paper, report.sketch);
  }
  renderResponses(paper, report, 4);
  lessons.forEach((unit, i) => paper.append(el("p", unit.title + " · 自测　" + (report.attempts[i]?.at(-1)?.value ?? "尚未作答"))));
  const hasAny = [...(m.vg2 || []), ...(m.ip || []), ...(m.peaks || [])].some(Boolean);
  if (hasAny) {
    const { lines } = fhSummary(m);
    paper.append(
      el("h2", "表 9-1　氩的 Iₚ–V_G2 数据表"),
      el("p", `仪器编号：${m.instrumentId || "—"} 号；电压参数：V_f = ${m.vf || "—"} V，V_p = ${m.vp || "—"} V，V_G1 = ${m.vg1 || "—"} V，V_G2 = 0–${m.vg2Max || "90"} V`),
      buildTable91ReportTable(m),
      el("h2", "波峰提取与逐差法结果"),
      buildPeaksReportTable(m)
    );
    const chart = el("div"); drawFHCurvePlot(chart, m); paper.append(chart);
    lines.forEach(t => writeText(paper, "p", t));
  }
  [report.responses[5]?.[0], m.procedurePlan, m.work, m.note].filter(Boolean).forEach(t => writeText(paper, "p", t));
  paper.append(el("h2", "思考题"));
  thoughtPrompts.forEach((q, i) => paper.append(el("strong", "（" + (i + 1) + "）" + q), el("p", report.reflections[i] || "—")));
  paper.append(el("h2", "分析与讨论"), el("p", report.discussion || "—"));
  renderSketch(paper, report.figure);
  paper.append(by("processingTemplate").content.cloneNode(true), rawDataSheet());
  by("report").querySelector(".paper")?.remove();
  by("report").append(paper);
  return paper;
}

by("submit").onclick = () => {
  try {
    const report = currentReport();
    download(report, report.student + "-弗兰克赫兹实验报告-v" + report.version + ".json");
    draft.version = report.version; save();
    by("submitStatus").textContent = "已生成第 " + report.version + " 版作业，请通过课程约定渠道发给教师。";
  } catch (e) { by("submitStatus").textContent = e.message; }
};

function validReport(r) {
  return r?.format === "franck-hertz-report-1" && typeof r.id === "string" && Number.isInteger(r.version) && r.version > 0
    && typeof r.student === "string" && typeof r.discussion === "string"
    && Array.isArray(r.measurement?.vg2) && r.measurement.vg2.length === TABLE_SLOTS
    && Array.isArray(r.measurement?.ip) && r.measurement.ip.length === TABLE_SLOTS
    && Array.isArray(r.measurement?.peaks) && r.measurement.peaks.length === PEAK_COUNT
    && Array.isArray(r.attempts) && r.attempts.length === 3
    && r.attempts.every(a => Array.isArray(a) && a.every(x => typeof x?.value === "string" && typeof x.ok === "boolean"))
    && (!r.figure || /^data:image\/jpeg;base64,[\w+/=]+$/.test(r.figure));
}
async function loadFile(input) {
  const f = input.files[0];
  if (!f || f.size > 6e6) throw Error("请选择小于 6 MB 的课堂作业文件。");
  try { return JSON.parse(await f.text()); } catch { throw Error("文件格式无法识别，请选择本平台导出的 JSON 文件。"); }
}
let incoming = null;
by("incoming").onchange = async e => {
  incoming = null; by("grading").hidden = true;
  try {
    const r = await loadFile(e.target);
    if (!validReport(r)) throw Error("请选择学生导出的弗兰克-赫兹实验报告。");
    incoming = r; by("grading").hidden = false;
    by("teacherMessage").textContent = "已打开报告，第 " + r.version + " 版。";
    by("studentName").textContent = r.student;
    const panel = by("evidence"); panel.replaceChildren();
    renderIdentity(panel, r);
    for (const i of [0, 1, 3, 2]) {
      renderResponses(panel, r, i);
      if (i === 3) renderSketch(panel, r.sketch);
    }
    renderResponses(panel, r, 4);
    r.attempts.forEach((history, i) => {
      const last = history.at(-1);
      writeText(panel, "p", lessons[i].title + "　" + (last ? "首次：" + history[0].value + "；末次：" + last.value + "（" + (last.ok ? "正确" : "需复习") + "），共 " + history.length + " 次" : "尚无作答"));
    });
    if (r.responses?.[5]?.[0]) writeText(panel, "p", r.responses[5][0]);
    writeText(panel, "h3", "表 9-1 · 氩的 Iₚ–V_G2 原始数据");
    const w1 = el("div"); w1.className = "scroll"; w1.append(buildTable91ReportTable(r.measurement)); panel.append(w1);
    writeText(panel, "h3", "波峰电压与逐差法结果");
    const w2 = el("div"); w2.className = "scroll"; w2.append(buildPeaksReportTable(r.measurement)); panel.append(w2);
    writeText(panel, "h3", "Iₚ–V_G2 特性曲线与统计汇总");
    const ch = el("div"); panel.append(ch); drawFHCurvePlot(ch, r.measurement);
    const { lines } = fhSummary(r.measurement);
    lines.forEach(s => writeText(panel, "p", s));
    if (r.measurement.procedurePlan) { writeText(panel, "strong", "测量方案与注意事项"); writeText(panel, "p", r.measurement.procedurePlan); }
    writeText(panel, "p", r.measurement.work || ""); writeText(panel, "p", r.measurement.note || "");
    writeText(panel, "h3", "教材思考题");
    thoughtPrompts.forEach((prompt, i) => { writeText(panel, "strong", "（" + (i + 1) + "）" + prompt); writeText(panel, "p", r.reflections?.[i] || "未作答"); });
    writeText(panel, "h3", "分析与讨论"); writeText(panel, "p", r.discussion);
    if (r.figure) { const img = el("img"); img.src = r.figure; img.alt = "学生绘图或推导"; panel.append(img); }
    by("score").value = by("comment").value = "";
  } catch (err) { by("teacherMessage").textContent = err.message; }
};
by("grade").onclick = () => {
  if (!incoming) return;
  const score = by("score"), comment = by("comment").value.trim();
  if (!score.value || !score.checkValidity() || !comment) { by("teacherMessage").textContent = "请填写 0–100 分的成绩以及批注。"; return; }
  const review = { format: "franck-hertz-review-1", id: incoming.id, version: incoming.version, student: incoming.student, score: +score.value, comment, target: by("target").value, decision: by("decision").value };
  download(review, incoming.student + "-弗兰克赫兹教师批改-v" + incoming.version + ".json");
  by("teacherMessage").textContent = "批改文件已生成，可以发回学生。";
};
function showReview(r) { by("returned").textContent = "第 " + r.version + " 版 · " + r.decision + " · " + r.score + " 分　" + r.target + "：" + r.comment; }
if (draft.review) showReview(draft.review);
by("receive").onchange = async e => {
  try {
    const r = await loadFile(e.target);
    if (r.format !== "franck-hertz-review-1" || r.id !== draft.id || typeof r.comment !== "string" || !Number.isInteger(r.version) || r.version > draft.version)
      throw Error("该文件与当前浏览器中的作业不匹配。请在生成作业的浏览器中打开对应批改文件。");
    draft.review = r; save(); showReview(r);
  } catch (err) { by("returned").textContent = err.message; }
};
by("materialText").value = draft.materialText || "";
by("materialText").oninput = () => { draft.materialText = by("materialText").value; save(); };
by("exportLesson").onclick = () => {
  if (!draft.material) { by("packStatus").textContent = "请先添加一张教学图。"; return; }
  download({ format: "franck-hertz-lesson-1", image: draft.material, text: draft.materialText || "" }, "弗兰克赫兹实验-补充教学图.json");
  by("packStatus").textContent = "教学包已导出，可发给学生在此打开。";
};
by("importLesson").onchange = async e => {
  try {
    const pack = await loadFile(e.target);
    if (pack.format !== "franck-hertz-lesson-1" || typeof pack.text !== "string" || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(pack.image))
      throw Error("请选择教师导出的图文教学包。");
    draft.material = pack.image; draft.materialText = pack.text; by("materialText").value = pack.text;
    displayPhoto("material", pack.image); save(); by("packStatus").textContent = "已载入老师的教学图片和观察任务。";
  } catch (err) { by("packStatus").textContent = err.message; }
};

// ---------- Journey & Routing ----------
const stageNames = ["实验目的", "实验仪器", "实验步骤与注意事项", "实验原理", "仿真与自测", "实测记录（表9-1）", "导出实验报告", "扩展"];
const journeyOrder = [0, 1, 3, 2, 4, 5, 7, 6];
const stepHash = id => "#step-" + (journeyOrder.indexOf(id) + 1);
draft.responses ??= {};
const observations = draft.responses[4] ??= [];
while (observations.length < 3) observations.push("");
let stage = 0;
const nav = by("journey"), advance = by("advance"), form = by("entryForm");
const topButtons = journeyOrder.map((id, i) => {
  const labelText = id === 7 ? (i + 1) + " 扩展（未开放）" : (i + 1) + " " + stageNames[id];
  const b = action(labelText, () => location.hash = stepHash(id));
  if (id === 7) b.classList.add("muted-step");
  nav.append(b);
  return b;
});

function refresh() {
  topButtons.forEach((b, i) => b.setAttribute("aria-current", journeyOrder[i] === stage ? "step" : "false"));
  by("continue").hidden = stage === 6;
  advance.hidden = stage === 6;
}
function dirty() {
  save();
  document.querySelector(".paper")?.remove();
  updateReferenceGate();
  refresh();
}
function stageChecks(id) {
  if (id === 5) return calculationChecks(measurementSnapshot(by("mode").value));
  if (id === 6) return writingChecks(thoughtReferences, draft.reflections);
  if (id === 7) return [];
  return writingChecks(rubrics[id], draft.responses[id]);
}
function referenceBox() {
  const box = el("section"); box.id = "references";
  const toggle = action("查看参考答案", () => {
    if (!updateReferenceGate()) return;
    const content = by("referenceContent");
    if (content.hidden) {
      const entries = stage === 6 ? thoughtReferences : rubrics[stage];
      for (const [prompt, reference] of entries) content.append(el("h3", prompt), el("p", reference));
      (draft.referenceViews ??= {})[stage] = true;
      save(); updatePrintGate();
    } else content.replaceChildren();
    content.hidden = !content.hidden;
    toggle.setAttribute("aria-expanded", String(!content.hidden));
    toggle.textContent = content.hidden ? "查看参考答案" : "收起参考答案";
  });
  toggle.id = "showReferences"; toggle.setAttribute("aria-controls", "referenceContent");
  toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-describedby", "referenceScore");
  const score = el("p"); score.id = "referenceScore"; score.setAttribute("role", "status");
  const content = el("div"); content.id = "referenceContent"; content.hidden = true;
  box.append(toggle, score, content); return box;
}
function updateReferenceGate() {
  const toggle = by("showReferences"); if (!toggle) return false;
  const checks = stageChecks(stage), hits = checks.filter(Boolean).length, passed = checks.length > 0 && 2 * hits > checks.length;
  const unit = stage === 5 ? "计算项" : "作答要点";
  const rate = checks.length ? Math.round(1000 * hits / checks.length) / 10 : 0;
  const hint = stage === 5 ? "请在「数据处理与核对」填写逐差项 (U₄−U₁)、(U₅−U₂)、第一激发电位 V_g 与相对误差 E_r（可用实测或模拟数据）。" : "";
  by("referenceScore").textContent = unit + "符合 " + hits + " / " + checks.length + "（" + rate + "%）。" +
    (passed ? "可以查看参考答案。" : "须超过 50% 才能查看。" + hint);
  toggle.disabled = !passed;
  if (!passed) {
    by("referenceContent").hidden = true; by("referenceContent").replaceChildren();
    toggle.setAttribute("aria-expanded", "false"); toggle.textContent = "查看参考答案";
  }
  return passed;
}
function written() {
  form.replaceChildren();
  by("thinking").querySelector("#references")?.remove();
  if (stage === 6) by("thinking").append(referenceBox());
  const entries = rubrics[stage]; if (!entries || stage >= 6) return;
  if (stage === 5) { form.append(referenceBox()); return; }
  const card = el("article"); card.className = "card";
  card.append(el("h2", stageNames[stage]), el("p", "按条用自己的话填写。本环节按作答要点核对，正确率超过 50% 后可查看参考答案。"));
  const answers = draft.responses[stage] ??= entries.map(() => "");
  entries.forEach(([prompt], i) => {
    const label = el("label", prompt), area = el("textarea");
    area.value = answers[i] || ""; area.rows = 2;
    area.oninput = () => { answers[i] = area.value; dirty(); };
    label.append(area); card.append(label);
  });
  card.append(referenceBox()); form.append(card);
  const reviewIndices = [[0], [1], [2], [3], [], []][stage];
  for (const i of reviewIndices) {
    const [question, options, correct, reason] = prepChecks[i];
    const practice = el("details"); practice.className = "card"; practice.append(el("summary", "随堂练习 · " + question));
    const result = el("p", draft.prepChecks?.[i]?.at(-1)?.value || "");
    options.forEach((option, j) => practice.append(action(option, () => {
      draft.prepChecks ??= {};
      (draft.prepChecks[i] ??= []).push({ value: option, ok: j === correct });
      save(); result.textContent = (j === correct ? "正确。" : "再想想。") + reason;
    })));
    practice.append(result); form.append(practice);
  }
}

const submitted = by("submit"), outputs = el("div"); outputs.id = "reportActions"; submitted.before(outputs);
const printButton = action("打印 / 导出 PDF", async () => {
  if (!updatePrintGate()) return;
  const paper = previewReport();
  await Promise.all([...paper.querySelectorAll("img")].map(im => im.decode().catch(() => {})));
  if (!by("report").hidden && updatePrintGate()) window.print();
});
const printProgress = el("p"); printProgress.id = "printProgress";
printButton.setAttribute("aria-describedby", "printProgress");
outputs.append(action("预览报告", () => previewReport().scrollIntoView({ block: "start" })), printButton, submitted, printProgress);

// 扩展部分暂未开放：不纳入打印与导出门槛
function updatePrintGate() {
  const referenceStages = journeyOrder.filter(id => id !== 7);
  const missing = referenceStages.filter(id => draft.referenceViews?.[id] !== true);
  printButton.disabled = missing.length > 0;
  document.body.classList.toggle("report-locked", !by("report").hidden && printButton.disabled);
  printProgress.replaceChildren();
  printProgress.append("参考答案已查看 " + (referenceStages.length - missing.length) + " / " + referenceStages.length + " 个环节（扩展部分暂未开放，不影响打印与导出）。");
  if (!printButton.disabled) { printProgress.append(" 可以打印或导出 PDF。"); return true; }
  printProgress.append(" 还需查看参考答案：");
  for (const id of missing) {
    const link = el("a", (journeyOrder.indexOf(id) + 1) + " " + stageNames[id]);
    link.href = stepHash(id);
    printProgress.append(" ", link);
  }
  return false;
}
window.addEventListener("beforeprint", () => {
  if (!profile || by("report").hidden || !updatePrintGate()) return;
  if (!by("report").querySelector(".paper")) previewReport();
  document.body.classList.add("print-report");
});
window.addEventListener("afterprint", () => document.body.classList.remove("print-report"));
by("report").addEventListener("input", dirty);
by("measure").addEventListener("input", e => { if (stage === 5 && e.target.id !== "mode") updateReferenceGate(); });
by("mode").addEventListener("change", () => { if (stage === 5) updateReferenceGate(); });

const studentPage = () => location.hash !== "#teacher";
function route() {
  stop();
  const teacher = location.hash === "#teacher";
  const active = studentPage() && !!profile;
  by("teacher").hidden = !teacher;
  document.querySelector(".mast").hidden = !active;
  nav.hidden = advance.hidden = !active;
  by("logout").hidden = !profile;
  by("learn").hidden = by("measure").hidden = by("report").hidden = by("extension").hidden = true;
  if (!active) {
    updatePrintGate();
    if (studentPage() && !by("login").open) by("login").showModal();
    return;
  }
  const hash = location.hash.slice(1);
  const requested = /^step-[1-8]$/.test(hash) ? journeyOrder[Number(hash.slice(5)) - 1]
    : ({ learn: draft.lastStage ?? 0, report: 6, sim: 4, quiz: 4, data: 5, review: 6 })[hash] ?? 0;
  stage = requested; draft.lastStage = stage; save();
  history.replaceState(null, "", stepHash(stage));
  by("who").textContent = profile.student + " · " + profile.number;
  by("learn").hidden = stage >= 6;
  by("measure").hidden = stage !== 5;
  by("report").hidden = stage !== 6;
  by("extension").hidden = stage !== 7;
  const visiblePanels = [[0], [1], [], [2, 3], [4], [], [], []][stage];
  prepPanels.forEach((panel, i) => panel.hidden = !visiblePanels.includes(i));
  by("materials").hidden = stage > 3;
  written();
  if (stage === 5) by("measure").append(form); else by("learn").prepend(form);
  form.hidden = stage >= 6;
  updateReferenceGate(); updatePrintGate(); refresh();
  if (stage === 6) previewReport();
  window.scrollTo(0, 0);
}
by("continue").onclick = () => {
  const next = journeyOrder[journeyOrder.indexOf(stage) + 1];
  if (next !== undefined) location.hash = stepHash(next);
};
const login = by("login");
login.querySelector("form").onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements, name = f.student.value.trim(), id = f.number.value.trim();
  if (!name || !id || f.password.value !== courseConfig.password) {
    login.querySelector("p").textContent = "请检查姓名、学号与课堂密码。";
    return;
  }
  sessionStorage.setItem("newton-login", JSON.stringify({ student: name, number: id }));
  location.reload();
};
by("cancelLogin").onclick = () => { login.close(); location.href = "index.html#shelf"; };
login.addEventListener("cancel", e => { e.preventDefault(); location.href = "index.html#shelf"; });
by("logout").onclick = () => { sessionStorage.removeItem("newton-login"); location.href = "index.html#shelf"; };

let pasteNoticeTimer;
function discouragePaste(event) {
  if (!event.target.closest("#entryForm,#thinking,#analysis,#measure textarea,#measure input:not([type=file]),#answers input")) return;
  if (event.type === "keydown" && !(event.key.toLowerCase() === "v" && (event.ctrlKey || event.metaKey))) return;
  event.preventDefault();
  const status = by("pasteNotice");
  status.textContent = "请用自己的话手动输入，暂不支持直接粘贴";
  status.hidden = false;
  clearTimeout(pasteNoticeTimer); pasteNoticeTimer = setTimeout(() => status.hidden = true, 3000);
}
for (const type of ["keydown", "paste", "drop"]) document.addEventListener(type, discouragePaste);

document.addEventListener("change", event => {
  const input = event.target;
  if (input.matches("textarea,input:not([type=file]):not([type=password]),select") && typeof input.oninput === "function") {
    input.oninput(event);
  }
});

// ---------- Draft backup & restore ----------
(() => {
  if (!profile) return;
  const format = "franck-hertz-draft-backup-1";
  const status = by("draftStatus");
  const picker = by("draftFile");
  const noticeKey = "franck-hertz-restored:" + profile.number;
  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const isText = v => typeof v === "string";
  const isHistory = list => Array.isArray(list) && list.every(it => isObject(it) && isText(it.value) && typeof it.ok === "boolean");
  const indexedValues = (v, check) => v == null || ((isObject(v) || Array.isArray(v)) && Object.entries(v).every(([k, it]) => /^\d+$/.test(k) && (it === null || check(it))));
  const validMeas = m => m === null || (isObject(m) && Array.isArray(m.vg2) && m.vg2.length === TABLE_SLOTS && Array.isArray(m.ip) && m.ip.length === TABLE_SLOTS && Array.isArray(m.peaks) && m.peaks.length === PEAK_COUNT);
  const validDraft = d => isObject(d) && isText(d.id) && d.id.length > 0 && Number.isSafeInteger(d.version) && d.version >= 0
    && isText(d.student) && isObject(d.identity) && isText(d.identity.number) && isText(d.analysis)
    && Array.isArray(d.attempts) && d.attempts.length === lessons.length && d.attempts.every(isHistory)
    && indexedValues(d.responses, arr => Array.isArray(arr) && arr.every(v => v === null || isText(v)))
    && indexedValues(d.reflections, isText) && indexedValues(d.prepChecks, isHistory);

  by("backupDraft").onclick = () => {
    try {
      const { measurements, restoreId, ...work } = draft;
      const savedAt = new Date().toISOString();
      const backup = { format, savedAt, draft: work, measurements: { real: measurementSnapshot("real"), demo: measurementSnapshot("demo") } };
      download(backup, profile.number + "-弗兰克赫兹草稿-" + savedAt.replace(/[:.]/g, "-") + ".json");
      status.textContent = "已生成草稿备份。换设备后用同一学号登录，选择「恢复草稿」打开此文件。";
    } catch { status.textContent = "读取草稿失败，请保留当前页面后重试。"; }
  };
  by("restoreDraft").onclick = () => picker.click();
  picker.onchange = async () => {
    const file = picker.files[0]; if (!file) return; picker.value = "";
    try {
      let backup;
      try { backup = JSON.parse(await file.text()); } catch { throw Error("文件无法读取，请重新选择下载的草稿备份 JSON。"); }
      if (backup?.format !== format) throw Error("请选择用「备份草稿」下载的 JSON 文件。");
      if (!validDraft(backup.draft) || !isObject(backup.measurements) || !validMeas(backup.measurements.real) || !validMeas(backup.measurements.demo)) {
        throw Error("备份内容不完整，请重新选择完整的草稿备份。");
      }
      if (backup.draft.identity.number !== profile.number) throw Error("备份学号与当前学号不符，请登录备份所属学号后恢复。");
      const savedAt = new Date(backup.savedAt).toLocaleString("zh-CN");
      if (!window.confirm("恢复学号 " + profile.number + " 于 " + savedAt + " 备份的草稿？\n本机该学号的作答、图像和测量记录将被替换。")) {
        status.textContent = "已取消恢复。"; return;
      }
      const restored = { ...backup.draft, student: profile.student, measurements: backup.measurements, restoreId: crypto.randomUUID() };
      localStorage.setItem(draftKey, JSON.stringify(restored));
      try { sessionStorage.setItem(noticeKey, "1"); } catch {}
      history.replaceState(null, "", stepHash(backup.draft.lastStage ?? 0));
      location.reload();
    } catch (error) { status.textContent = error.message; }
  };
  window.addEventListener("storage", event => {
    if (event.key === draftKey && event.newValue && JSON.parse(event.newValue).restoreId !== draft.restoreId) location.reload();
  });
  if (sessionStorage.getItem(noticeKey)) { status.textContent = "草稿已恢复，可以继续填写。"; sessionStorage.removeItem(noticeKey); }
})();

// Initialize measurement tables, simulation lesson 0, and router
initLab9Measurement();
select(0);
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", route);
route();
