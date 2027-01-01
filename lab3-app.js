"use strict";
const by = id => document.getElementById(id);
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
const action = (text, fn) => { const button = el("button", text); button.onclick = fn; return button; };
function writeText(parent, tag, text) { const n = el(tag, text); parent.append(n); return n; }

const lessons = [
  {
    title: "扭摆结构与简谐角振动",
    page: 0,
    ref: "实验原理 · M = −Kθ 与周期公式",
    steps: [
      "扭摆仪由垂直轴、螺旋弹簧（蜗卷游丝）、气泡水平仪和载物盘组成，起初需沿箭头（拉紧）方向转动弹簧。",
      "物体转过一定角度 θ 后，螺旋弹簧产生与角位移成正比、方向相反的恢复力矩 M = −Kθ。",
      "结合刚体转动定律 M = Iβ，得到简谐角振动方程 d²θ/dt² + (K/I)θ = 0，周期 T = 2π√(I/K)。",
      "由于 K 与摆角略有关联，实验要求初始摆角控制在 90°–120° 左右；过大可能损坏弹簧，过小则摩擦占比增大。"
    ],
    q: "保持扭摆弹簧扭转常数 K 不变，若换上转动惯量 I 更大的刚体（如金属细杆），扭摆的振动周期 T 将如何变化？",
    choices: ["变大（T ∝ √I）", "保持不变", "变小（T ∝ 1/√I）"],
    answer: 0,
    hint: "根据周期公式 T = 2π√(I/K)，I 越大，物体转动惯性越大，摆动越慢。"
  },
  {
    title: "光电门计时与 10T 累积放大法",
    page: 1,
    ref: "实验仪器 · TH-2 型测试仪",
    steps: [
      "光电门探头应安装在挡光杆静止的平衡位置（θ = 0）处，并确保挡光杆穿过时不与探头接触。",
      "挡光杆每次往返经过平衡位置时，角速度最大，触发脉冲边沿最陡峭，且只有同向经过才计作一个完整周期。",
      "TH-2 型转动惯量测试仪预设测量 10T（连续 10 个完整周期的总时间），再除以 10 得到单周期 T。",
      "累积放大法把单次触发误差 Δt 平均分摊到 10 个周期上（ΔT = Δt/10），使相对误差减小约 10 倍。"
    ],
    q: "若单次测量金属载物盘 10 个周期（10T₀）的总时间为 7.234 s，则单周期 T₀ 为？",
    answer: "0.723",
    hint: "单周期 T₀ = (10T₀) / 10 = 0.7234 s，保留三位小数为 0.723 s。"
  },
  {
    title: "比较法定标与支架转动惯量扣减",
    page: 2,
    ref: "实验原理 · 定标 K、I₀ 与扣除 I₄支",
    steps: [
      "先测空载物盘周期 T₀，此时总转动惯量仅为载物盘的 I₀（未知）。",
      "放上已知质量 m₁ 和直径 D₁ 的实心塑料圆柱（理论值 I₁' = m₁D₁²/8），测周期 T₁，利用 T₀²/T₁² = I₀/(I₀+I₁') 定标出 K 与 I₀。",
      "测金属圆筒时仍放在金属载物盘上，因此实验值须减去载物盘转动惯量：I₂ = KT₂²/(4π²) − I₀。",
      "测金属细杆时必须拆下载物盘、换装专用支架，因此实验值应减去支架转动惯量：I₄ = KT₄²/(4π²) − I₄支（2.32×10⁻⁵ kg·m²）。"
    ],
    q: "使用扭摆仪测定金属细杆转动惯量 I₄ 时，需要从总转动惯量 KT₄²/(4π²) 中减去哪一项？",
    choices: ["金属细杆专用支架的转动惯量 I₄支", "空金属载物盘的转动惯量 I₀", "塑料圆柱的转动惯量 I₁'"],
    answer: 0,
    hint: "安装细杆时已经拆除了金属载物盘，转轴上仅带有专用支架 I₄支。"
  }
];

const profile = JSON.parse(sessionStorage.getItem("newton-login") || "null");
const suffix = profile ? ":" + profile.number : ":guest";
const draftKey = "torsion-class-draft-v1" + suffix;
const measurementKey = mode => "torsion-measure-v1-" + mode + suffix;
const draft = JSON.parse(localStorage.getItem(draftKey) || "null") || {
  id: crypto.randomUUID(),
  version: 0,
  attempts: [[], [], []],
  student: "",
  analysis: "",
  figure: "",
  material: ""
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

// ---------- Simulation stage ----------
const canvas = by("scene"), ctx = canvas.getContext("2d");
let lesson = 0, progress = 0, timer = null, stepFrame = null, stepTarget = null;
let simSpec = "plastic", simAmp = 105, gateSpec = "disk";
let extensionLab = null;

// Build interactive tool bar below canvas
const simTools = el("div"); simTools.className = "sim-tools-box"; simTools.id = "lab3SimTools";
const simBtns = el("div"); simBtns.className = "btn-row";
const ampLabel = el("label", "初始摆角 ");
const ampOut = el("span", "105°");
const ampSlider = el("input"); ampSlider.type = "range"; ampSlider.min = 35; ampSlider.max = 155; ampSlider.step = 5; ampSlider.value = 105;
ampSlider.oninput = () => { simAmp = Number(ampSlider.value); ampOut.textContent = simAmp + "°"; draw(); };
ampLabel.append(ampSlider, ampOut);
simTools.append(simBtns, ampLabel);
by("scene").after(simTools);

function rebuildSimTools() {
  simBtns.replaceChildren();
  simTools.hidden = lesson === 2;
  ampLabel.hidden = lesson !== 0;
  const activeKey = lesson === 0 ? simSpec : gateSpec;
  const list = [
    ["disk", "空载物盘 (0.723s)"],
    ["plastic", "塑料圆柱 (0.991s)"],
    ["cylinder", "金属圆筒 (1.475s)"],
    ["rod", "金属细杆 (2.081s)"]
  ];
  list.forEach(([k, label]) => {
    const b = action(label, () => {
      if (lesson === 0) simSpec = k; else gateSpec = k;
      rebuildSimTools();
      draw();
    });
    b.setAttribute("aria-pressed", String(k === activeKey));
    simBtns.append(b);
  });
}

function draw() {
  if (lesson === 0) drawTorsionPrincipleSim(ctx, progress, simSpec, simAmp);
  else if (lesson === 1) drawPhotogateSim(ctx, progress, gateSpec);
  else drawCalibrationSim(ctx, progress);
  const step = Math.min(3, Math.floor(progress / 25));
  by("caption").textContent = lessons[lesson].steps[step];
  by("timeline").value = progress;
}

function stop() {
  cancelAnimationFrame(stepFrame); stepFrame = null; stepTarget = null;
  clearInterval(timer); timer = null;
  by("play").textContent = progress >= 100 ? "重播演示" : "播放演示";
}

function answer(value) {
  const unit = lessons[lesson];
  const ok = lesson === 1
    ? (Number.isFinite(Number(value)) && Math.abs(Number(value) - 0.723) <= 0.002)
    : value === unit.answer;
  draft.attempts[lesson].push({ value: unit.choices ? unit.choices[value] : String(value) + " s", ok });
  save();
  by("feedback").textContent = ok ? "判断正确。" + unit.steps.at(-1) : "再核对一次。" + unit.hint;
}

function select(i) {
  stop(); lesson = i; progress = 0;
  rebuildSimTools();
  const u = lessons[i];
  by("number").textContent = "0" + (i + 1) + " / 03";
  by("title").textContent = u.title;
  by("pageName").textContent = u.ref;
  by("guide").textContent = [
    "实验目标：切换不同刚体和初始摆角，理解 M = −Kθ、T = 2π√(I/K) 以及为何摆角宜选 90°–120°。",
    "实验操作：观察挡光杆往返经过光电门平衡位置的计数脉冲，理解测 10T 累积放大法减小相对误差的原理。",
    "数据处理：看清定标流程与载物盘 I₀ / 细杆支架 I₄支 的扣减关系，避免把细杆误减 I₀。"
  ][i];
  by("question").textContent = u.q;
  by("answers").replaceChildren();
  by("feedback").textContent = draft.attempts[i].length ? "上次作答：" + draft.attempts[i].at(-1).value : "";
  for (const [j, b] of [...by("lessons").children].entries()) b.classList.toggle("active", i === j);

  if (u.choices) {
    u.choices.forEach((c, j) => by("answers").append(action(c, () => answer(j))));
  } else {
    const lbl = el("label", "单周期 T₀（s）");
    const inp = el("input");
    inp.type = "number"; inp.step = "0.001"; inp.min = "0"; inp.max = "10"; inp.required = true;
    inp.value = draft.quizInputs?.[i] ?? "";
    inp.oninput = () => { (draft.quizInputs ??= {})[i] = inp.value; save(); };
    lbl.append(inp); by("answers").append(lbl);
    by("answers").append(action("检查计算", () => { if (inp.reportValidity()) answer(inp.value); }));
  }
  draw();
}

lessons.forEach((u, i) => by("lessons").append(action("0" + (i + 1) + "　" + u.title, () => select(i))));
by("play").onclick = () => {
  if (timer) { stop(); return; }
  stop();
  if (progress >= 100) progress = 0;
  by("play").textContent = "暂停";
  timer = setInterval(() => {
    progress = Math.min(100, progress + (lesson === 2 ? 0.5 : 0.75));
    draw();
    if (progress === 100) stop();
  }, 60);
};
function seek(v) { stop(); progress = Math.min(100, Math.max(0, v)); draw(); }
function moveStep(direction) {
  const from = stepTarget ?? progress;
  const target = direction > 0 ? Math.min(100, (Math.floor(from / 25) + 1) * 25) : Math.max(0, (Math.ceil(from / 25) - 1) * 25);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { seek(target); return; }
  stop(); stepTarget = target;
  const start = performance.now(), initial = progress;
  function tick(now) {
    const fraction = Math.min(1, (now - start) / 480);
    progress = initial + (target - initial) * fraction;
    draw();
    if (fraction < 1) stepFrame = requestAnimationFrame(tick); else stop();
  }
  stepFrame = requestAnimationFrame(tick);
}
by("next").onclick = () => moveStep(1);
by("back").onclick = () => moveStep(-1);
by("timeline").oninput = e => seek(+e.target.value);

// ---------- Workbook UI enhancements ----------
const prepPanels = [...document.querySelectorAll("[data-panel]")];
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
    figures[i].before(details); details.append(figures[i]);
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

// ---------- Drawing pad in Principle 1 ----------
const drawing = el("section"); drawing.className = "card";
drawing.append(el("h3", "画出扭摆仪结构示意图"), el("p", "按实验报告第 19 页要求，标出垂直轴、螺旋弹簧、气泡水平仪、金属载物盘、挡光杆和调平底脚螺钉。可用鼠标、触控笔或手指绘制。"));
const pad = el("canvas"); pad.width = 880; pad.height = 300; pad.className = "sketch-pad"; pad.setAttribute("aria-label", "扭摆仪结构示意图绘图区");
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
  const b = action(name, () => {
    brush = color;
    for (const item of palette.children) item.setAttribute("aria-pressed", String(item === b));
  });
  b.style.setProperty("--ink", color); b.setAttribute("aria-pressed", String(color === brush)); palette.append(b);
}
toolbar.append(action("撤销一笔", () => {
  if (!undo.length || imageLoading || pointer !== null) return;
  const { pixels, format } = undo.pop(); resizePad(pixels.width, pixels.height);
  ink.putImageData(pixels, 0, 0); sketchFormat = format; saveSketch();
}), action("清空画板", () => {
  if (imageLoading || pointer !== null) return;
  rememberSketch(); resizePad(880, 300); whiteBackground(); sketchFormat = "image/png"; draft.sketch = ""; save();
}));
const uploadLabel = el("label", "上传自绘示意图"), upload = el("input");
upload.type = "file"; upload.accept = "image/jpeg,image/png,image/webp"; uploadLabel.append(upload); drawing.append(uploadLabel);
upload.onchange = async () => {
  const file = upload.files[0]; if (!file || imageLoading || pointer !== null) return;
  imageLoading = true; upload.disabled = true;
  try {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 15e6) throw Error("请选择小于 15 MB 的 JPG、PNG 或 WebP 图片。");
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    rememberSketch(); resizePad(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
    whiteBackground(); ink.drawImage(bitmap, 0, 0, pad.width, pad.height); bitmap.close();
    sketchFormat = "image/jpeg"; saveSketch();
  } catch (error) { alert(error.message); } finally { imageLoading = false; upload.disabled = false; upload.value = ""; }
};

// ---------- Report Table Builder ----------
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

function buildReportTable31(m) {
  const st = m ? torsionStats(m) : null;
  const table = el("table"); table.className = "lab3-table";
  const head = table.createTHead().insertRow();
  ["物体名称", "质量 / kg", "几何尺寸 / mm", "周期 / s", "理论值 / (kg·m²)", "实验值 / (kg·m²)", "Eᵣ / %"].forEach(t => head.append(el("th", t)));
  const body = table.createTBody();
  const rows = [
    ["金属载物盘", "—", "—", m && st.t0.n ? `T̄₀ = ${st.t0.mean.toFixed(3)} (${m.t0.join(", ")})` : "T₀: ___ / ___ / ___", "—", m && Number.isFinite(st.I0) ? fmtSci(st.I0) : "I₀ = ___", "—"],
    ["塑料圆柱", m?.m1 || "", m && st.d1.n ? `D̄₁ = ${st.d1.mean.toFixed(2)}` : "D₁: ___ / ___ / ___", m && st.t1.n ? `T̄₁ = ${st.t1.mean.toFixed(3)}` : "T₁: ___ / ___ / ___", m && Number.isFinite(st.I1Theo) ? fmtSci(st.I1Theo) : "I₁' = ___", m && Number.isFinite(st.I1Exp) ? fmtSci(st.I1Exp) : "I₁ = ___", m && Number.isFinite(st.er1) ? st.er1.toFixed(1) + "%" : ""],
    ["金属圆筒", m?.m2 || "", m && (st.d2Out.n || st.d2In.n) ? `D̄外=${st.d2Out.n ? st.d2Out.mean.toFixed(2) : "—"} / D̄内=${st.d2In.n ? st.d2In.mean.toFixed(2) : "—"}` : "D外/D内: ___", m && st.t2.n ? `T̄₂ = ${st.t2.mean.toFixed(3)}` : "T₂: ___ / ___ / ___", m && Number.isFinite(st.I2Theo) ? fmtSci(st.I2Theo) : "I₂' = ___", m && Number.isFinite(st.I2Exp) ? fmtSci(st.I2Exp) : "I₂ = ___", m && Number.isFinite(st.er2) ? st.er2.toFixed(1) + "%" : ""],
    ["金属细杆", m?.m4 || "", m?.l4 ? `l = ${m.l4}` : "l = ___", m && st.t4.n ? `T̄₄ = ${st.t4.mean.toFixed(3)}` : "T₄: ___ / ___ / ___", m && Number.isFinite(st.I4Theo) ? fmtSci(st.I4Theo) : "I₄' = ___", m && Number.isFinite(st.I4Exp) ? fmtSci(st.I4Exp) : "I₄ = ___", m && Number.isFinite(st.er4) ? st.er4.toFixed(1) + "%" : ""]
  ];
  rows.forEach(r => {
    const tr = body.insertRow();
    r.forEach((v, idx) => {
      if (idx === 0) tr.append(el("th", v));
      else tr.insertCell().textContent = v;
    });
  });
  return table;
}

function rawDataSheet() {
  const sheet = el("section"); sheet.className = "raw-sheet";
  sheet.append(el("h1", "物理实验原始数据记录"), el("p", "实验三　用扭摆法测定物体的转动惯量"));
  const info = el("div"); info.className = "sheet-info";
  for (const name of ["实验日期", "仪器组号", "专业", "学号", "姓名"]) {
    const field = el("span", name); field.append(el("i")); info.append(field);
  }
  const space = el("div"); space.className = "handwriting-space";
  sheet.append(
    info,
    el("h2", "表 3-1　扭摆数据处理表"),
    el("p", "卡尺分度值：______ mm； 零点值：______ mm； I₄支 = ____________ kg·m²"),
    buildReportTable31(),
    el("h2", "原始数据记录与计算草稿（注意有效位数）"),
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
  const label = el("label", (i + 1) + "　" + prompt);
  const input = el("textarea");
  input.value = draft.reflections?.[i] || "";
  input.oninput = () => { draft.reflections ??= {}; draft.reflections[i] = input.value; save(); };
  label.append(input); by("thinking").append(label);
});

function currentReport() {
  const m = readMeasurements() || {
    t0: ["", "", ""], t1: ["", "", ""], t2: ["", "", ""], t4: ["", "", ""],
    d1: ["", "", ""], d2Out: ["", "", ""], d2In: ["", "", ""]
  };
  return {
    format: "torsion-report-1",
    id: draft.id,
    version: draft.version + 1,
    student: draft.student.trim(),
    responses: draft.responses || {},
    identity: draft.identity || {},
    sketch: draft.sketch || "",
    discussion: draft.analysis || "",
    extensionDiscussion: draft.extensionDiscussion || "",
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
  paper.append(el("h1", "大学物理实验报告"), el("h2", "实验三　用扭摆法测定物体的转动惯量"));
  renderIdentity(paper, report);
  paper.append(el("p", "专业　" + (m.major || "________") + "　　 实验日期　" + (m.labDate || "________") + "　　 仪器组号　" + (m.instrument || "________")));
  for (const i of [0, 1, 3, 2]) {
    renderResponses(paper, report, i);
    if (i === 3) renderSketch(paper, report.sketch);
  }
  renderResponses(paper, report, 4);
  lessons.forEach((unit, i) => paper.append(el("p", unit.title + " · 自测　" + (report.attempts[i]?.at(-1)?.value ?? "尚未作答"))));
  const hasAny = [...(m.t0 || []), ...(m.t1 || []), ...(m.t2 || []), ...(m.t4 || []), m.m1, m.m2, m.m4].some(Boolean);
  if (hasAny) {
    paper.append(
      el("h2", "表 3-1　扭摆数据处理表"),
      el("p", `卡尺分度值 ${m.caliperDiv || "0.02"} mm，零点值 ${m.caliperZero || "0.00"} mm，支架 I₄支 = ${m.bracketI1e5 || "2.32"}×10⁻⁵ kg·m²`),
      buildReportTable31(m)
    );
    const chart = el("div"); drawTorsionPlot(chart, m); paper.append(chart);
    const { calibLines, bodiesLines, uncLines } = torsionSummary(m);
    [...calibLines, ...bodiesLines, ...uncLines].forEach(t => writeText(paper, "p", t));
  }
  [report.responses[5]?.[0], m.procedurePlan, m.work, m.note].filter(Boolean).forEach(t => writeText(paper, "p", t));
  paper.append(el("h2", "思考题"));
  thoughtPrompts.forEach((q, i) => paper.append(el("strong", (i + 1) + "）" + q), el("p", report.reflections[i] || "—")));
  paper.append(el("h2", "分析与讨论"), el("p", report.discussion || "—"));
  renderSketch(paper, report.figure);
  if (report.extensionDiscussion) paper.append(el("h2", "扩展分析与讨论"), el("p", report.extensionDiscussion));
  paper.append(by("processingTemplate").content.cloneNode(true), rawDataSheet());
  by("report").querySelector(".paper")?.remove();
  by("report").append(paper);
  return paper;
}

by("submit").onclick = () => {
  try {
    const report = currentReport();
    download(report, report.student + "-扭摆法转动惯量报告-v" + report.version + ".json");
    draft.version = report.version; save();
    by("submitStatus").textContent = "已生成第 " + report.version + " 版作业，请通过课程约定渠道发给教师。";
  } catch (e) { by("submitStatus").textContent = e.message; }
};

function validReport(r) {
  return r?.format === "torsion-report-1" && typeof r.id === "string" && Number.isInteger(r.version) && r.version > 0
    && typeof r.student === "string" && typeof r.discussion === "string"
    && Array.isArray(r.measurement?.t0) && r.measurement.t0.length === TRIAL_COUNT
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
    if (!validReport(r)) throw Error("请选择学生导出的扭摆法转动惯量报告。");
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
    writeText(panel, "h3", "表 3-1 · 扭摆数据处理表");
    const w1 = el("div"); w1.className = "scroll"; w1.append(buildReportTable31(r.measurement)); panel.append(w1);
    writeText(panel, "h3", "数据处理与不确定度");
    const chart = el("div"); panel.append(chart); drawTorsionPlot(chart, r.measurement);
    const { calibLines, bodiesLines, uncLines } = torsionSummary(r.measurement);
    [...calibLines, ...bodiesLines, ...uncLines].forEach(s => writeText(panel, "p", s));
    if (r.measurement.procedurePlan) { writeText(panel, "strong", "测量方案与注意事项"); writeText(panel, "p", r.measurement.procedurePlan); }
    writeText(panel, "p", r.measurement.work || ""); writeText(panel, "p", r.measurement.note || "");
    writeText(panel, "h3", "教材思考题");
    thoughtPrompts.forEach((prompt, i) => { writeText(panel, "strong", prompt); writeText(panel, "p", r.reflections?.[i] || "未作答"); });
    writeText(panel, "h3", "分析与讨论"); writeText(panel, "p", r.discussion);
    if (r.extensionDiscussion?.trim()) { writeText(panel, "h3", "扩展分析与讨论"); writeText(panel, "p", r.extensionDiscussion); }
    if (r.figure) { const img = el("img"); img.src = r.figure; img.alt = "学生绘图或推导"; panel.append(img); }
    by("score").value = by("comment").value = "";
  } catch (err) { by("teacherMessage").textContent = err.message; }
};
by("grade").onclick = () => {
  if (!incoming) return;
  const score = by("score"), comment = by("comment").value.trim();
  if (!score.value || !score.checkValidity() || !comment) { by("teacherMessage").textContent = "请填写 0–100 分的成绩以及批注。"; return; }
  const review = { format: "torsion-review-1", id: incoming.id, version: incoming.version, student: incoming.student, score: +score.value, comment, target: by("target").value, decision: by("decision").value };
  download(review, incoming.student + "-扭摆法教师批改-v" + incoming.version + ".json");
  by("teacherMessage").textContent = "批改文件已生成，可以发回学生。";
};
function showReview(r) { by("returned").textContent = "第 " + r.version + " 版 · " + r.decision + " · " + r.score + " 分　" + r.target + "：" + r.comment; }
if (draft.review) showReview(draft.review);
by("receive").onchange = async e => {
  try {
    const r = await loadFile(e.target);
    if (r.format !== "torsion-review-1" || r.id !== draft.id || typeof r.comment !== "string" || !Number.isInteger(r.version) || r.version > draft.version)
      throw Error("该文件与当前浏览器中的作业不匹配。请在生成作业的浏览器中打开对应批改文件。");
    draft.review = r; save(); showReview(r);
  } catch (err) { by("returned").textContent = err.message; }
};
by("materialText").value = draft.materialText || "";
by("materialText").oninput = () => { draft.materialText = by("materialText").value; save(); };
by("exportLesson").onclick = () => {
  if (!draft.material) { by("packStatus").textContent = "请先添加一张教学图。"; return; }
  download({ format: "torsion-lesson-1", image: draft.material, text: draft.materialText || "" }, "扭摆法实验-补充教学图.json");
  by("packStatus").textContent = "教学包已导出，可发给学生在此打开。";
};
by("importLesson").onchange = async e => {
  try {
    const pack = await loadFile(e.target);
    if (pack.format !== "torsion-lesson-1" || typeof pack.text !== "string" || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(pack.image))
      throw Error("请选择教师导出的图文教学包。");
    draft.material = pack.image; draft.materialText = pack.text; by("materialText").value = pack.text;
    displayPhoto("material", pack.image); save(); by("packStatus").textContent = "已载入老师的教学图片和观察任务。";
  } catch (err) { by("packStatus").textContent = err.message; }
};

// ---------- Journey & Routing ----------
const stageNames = ["实验目的", "实验仪器", "实验步骤与注意事项", "实验原理", "仿真与自测", "实测记录（表3-1）", "导出实验报告", "扩展"];
const journeyOrder = [0, 1, 3, 2, 4, 5, 7, 6];
const stepHash = id => "#step-" + (journeyOrder.indexOf(id) + 1);
draft.responses ??= {};
const observations = draft.responses[4] ??= [];
while (observations.length < 3) observations.push("");
let stage = 0;
const nav = by("journey"), advance = by("advance"), form = by("entryForm");
const topButtons = journeyOrder.map((id, i) => {
  const b = action((i + 1) + " " + stageNames[id], () => location.hash = stepHash(id));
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
  const hint = stage === 5 ? "请在「数据处理与核对」填写扭转常数 K、载物盘 I₀、金属圆筒 I₂ 与细杆 I₄（可用实测或模拟数据）。" : "";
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
  const reviewIndices = [[0], [1], [], [2, 3], [], []][stage];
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

// 与牛顿环实验一致：需查看全部 7 处参考答案并看完 2 段扩展演示
function updatePrintGate() {
  const referenceStages = journeyOrder.filter(id => id !== 7);
  const missing = referenceStages.filter(id => draft.referenceViews?.[id] !== true);
  const pendingDemos = extensionLab ? Object.keys(extensionLab.names).filter(key => !extensionLab.completed(key)) : ["axisShift", "axisOrient"];
  printButton.disabled = missing.length > 0 || pendingDemos.length > 0;
  document.body.classList.toggle("report-locked", !by("report").hidden && printButton.disabled);
  printProgress.replaceChildren();
  printProgress.append("参考答案已查看 " + (referenceStages.length - missing.length) + " / " + referenceStages.length + " 个环节，扩展演示已看完 " + (2 - pendingDemos.length) + " / 2 段。");
  if (!printButton.disabled) { printProgress.append("可以打印或导出 PDF。"); return true; }
  if (missing.length) printProgress.append("还需查看参考答案：");
  for (const id of missing) {
    const link = el("a", (journeyOrder.indexOf(id) + 1) + " " + stageNames[id]);
    link.href = stepHash(id);
    printProgress.append(" ", link);
  }
  if (pendingDemos.length && extensionLab) {
    printProgress.append("还需看完：");
    for (const key of pendingDemos) {
      const link = el("a", extensionLab.names[key]);
      link.href = stepHash(7);
      link.onclick = () => extensionLab.select(key);
      printProgress.append(" ", link);
    }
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
  if (extensionLab) extensionLab.pause();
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
  if (!event.target.matches("#entryForm textarea,#thinking textarea,#analysis,#extensionDiscussion,#measure textarea,#measure input:not([type=file]),#answers input")) return;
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
  const format = "torsion-draft-backup-1";
  const status = by("draftStatus");
  const picker = by("draftFile");
  const noticeKey = "torsion-restored:" + profile.number;
  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const isText = v => typeof v === "string";
  const isHistory = list => Array.isArray(list) && list.every(it => isObject(it) && isText(it.value) && typeof it.ok === "boolean");
  const indexedValues = (v, check) => v == null || ((isObject(v) || Array.isArray(v)) && Object.entries(v).every(([k, it]) => /^\d+$/.test(k) && (it === null || check(it))));
  const validMeas = m => m === null || (isObject(m) && Array.isArray(m.t0) && m.t0.length === TRIAL_COUNT && Array.isArray(m.t4) && m.t4.length === TRIAL_COUNT);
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
      download(backup, profile.number + "-扭摆法草稿-" + savedAt.replace(/[:.]/g, "-") + ".json");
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

// Initialize measurement table, extension animations, simulation lesson 0, and router
initLab3Measurement();
extensionLab = initLab3Extension();
select(0);
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", route);
route();
