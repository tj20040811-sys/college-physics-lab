"use strict";
const by = id => document.getElementById(id);
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
const action = (text, fn) => { const button = el("button", text); button.onclick = fn; return button; };
function writeText(parent, tag, text) { const n = el(tag, text); parent.append(n); return n; }

const lessons = [
  {
    title: "游标卡尺读数与分度原理",
    page: 0,
    ref: "实验原理 · 50 分度游标卡尺",
    steps: [
      "50 分度游标卡尺主尺最小分度为 1 mm，游标上有 50 个等分度，总长等于主尺上的 49 mm。",
      "主尺 1 格与游标 1 格相差 1 − 49/50 = 0.02 mm，这就是游标卡尺的分度值，也是仪器误差 Δ仪 = 0.02 mm（0.002 cm）。",
      "读数步骤：先读游标零线左侧主尺整数，再找游标上第 k 条与主尺对齐的刻线，读数 = 整数 + k × 0.02 mm（不估读）。",
      "测量前务必合拢外量爪检查零点读数 d₀；实际长度 = 读数 − d₀。"
    ],
    q: "50 分度游标卡尺主尺每格 1 mm，游标 50 格总长 49 mm。它的分度值是多少？读数时需要估读吗？",
    choices: ["0.02 mm，不需要估读", "0.02 mm，需要估读到 0.001 mm", "0.05 mm，不需要估读"],
    answer: 0,
    hint: "分度值 = 1 mm / 50 = 0.02 mm；游标卡尺直接读对齐格数，不估读。"
  },
  {
    title: "螺旋测微器读数与零点修正",
    page: 1,
    ref: "实验原理 · 千分尺读数与估读",
    steps: [
      "螺旋测微器内部螺距为 0.5 mm，微分筒旋转一周前进或后退 0.5 mm。",
      "微分筒圆周上有 50 个等分格，每格对应 0.5 / 50 = 0.01 mm（最小分度值），估读到 1/10 即 0.001 mm。",
      "先读固定套筒前沿露出的半毫米整数（如 2.0 mm 或 5.5 mm），再以水平准线读出微分筒格数并估读一位。",
      "最后作零点修正：真实值 d = 读数 d' − 零点读数 d₀（本例演示 d₀ = +0.008 mm）。"
    ],
    q: "若螺旋测微器的某次读数 d' = 2.003 mm，其零点读数 d₀ = +0.008 mm，则修正后的真实直径 d 是多少 mm？",
    answer: "1.995",
    hint: "按公式 d = d' − d₀ = 2.003 − 0.008 计算，保留三位小数。"
  },
  {
    title: "正负零点误差与修约规则",
    page: 2,
    ref: "数据处理 · 零点修正与修约",
    steps: [
      "负零点（如图 a）：合拢测微面时微分筒 0 线在读数准线上方，第 48 格对齐 → d₀ = −0.020 mm。",
      "正零点（如图 b）：微分筒 0 线在读数准线下方约 2.3 格 → d₀ = +0.023 mm。",
      "不论正负，统一用「测量值 = 读数 − 零点读数」：负零点相当于减负得加，正零点相当于减正得减。",
      "不确定度修约：首位 1、2、3 取两位有效数字，4–9 取一位；后一位只进不舍、隔零不进；测量值末位与不确定度对齐。"
    ],
    q: "用一台负零点 d₀ = −0.020 mm 的螺旋测微器测某物体厚度，读数为 5.737 mm，则真实厚度是？",
    choices: ["5.717 mm", "5.757 mm", "5.737 mm"],
    answer: 1,
    hint: "测量值 = 读数 − d₀ = 5.737 − (−0.020)。"
  }
];

const profile = JSON.parse(sessionStorage.getItem("newton-login") || "null");
const suffix = profile ? ":" + profile.number : ":guest";
const draftKey = "length-class-draft-v1" + suffix;
const measurementKey = mode => "length-measure-v1-" + mode + suffix;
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
let manualCaliperPos = null, manualMicroPos = null;
const caliperStops = [0, 33, 66, 100];
const microStops = [0, 25, 50, 75, 100];

function lerpKeyframes(keys, p) {
  const n = keys.length - 1;
  const u = Math.max(0, Math.min(1, p / 100)) * n;
  const i = Math.min(n - 1, Math.floor(u));
  const f = u - i;
  const s = f * f * (3 - 2 * f);
  return keys[i] + (keys[i + 1] - keys[i]) * s;
}

function caliperAnimPos() { return lerpKeyframes([0.00, 6.96, 21.44, 36.00], progress); }
function microAnimPos() { return lerpKeyframes([0.008, 2.003, 5.737, 7.297, 9.865], progress); }

function resetManualSim() { manualCaliperPos = null; manualMicroPos = null; }

const simTools = el("div");
simTools.id = "simTools";
simTools.style.display = "grid";
simTools.style.gridTemplateColumns = "minmax(0,7fr) minmax(180px,3fr)";
simTools.style.gap = "10px";
simTools.style.alignItems = "center";
simTools.style.borderBlock = "1px solid #355356";
simTools.style.padding = "10px 0";
simTools.style.margin = "12px 0";
const simSliderLabel = el("label", "调整读数（mm）");
simSliderLabel.style.display = "grid";
simSliderLabel.style.gap = ".35em";
simSliderLabel.style.margin = "0";
simSliderLabel.style.color = "#cee3d8";
const simRange = el("input");
simRange.type = "range";
simRange.style.maxWidth = "95%";
simRange.style.width = "260px";
simSliderLabel.append(simRange);
const simFine = el("div");
simFine.className = "dial-fine";
const simPresets = el("div");
simPresets.className = "mic-presets";
simTools.append(simSliderLabel, simFine, simPresets);
by("scene").after(simTools);
simTools.hidden = true;

function moveSimValue(val) {
  stop();
  if (lesson === 0) {
    manualCaliperPos = Math.max(0, Math.min(40, Math.round(val / 0.02) * 0.02));
  } else if (lesson === 1) {
    manualMicroPos = Math.max(0, Math.min(12, Math.round(val * 1000) / 1000));
  }
  draw();
}

function rebuildSimTools() {
  simTools.hidden = lesson === 2;
  simFine.replaceChildren();
  simPresets.replaceChildren();
  if (lesson === 0) {
    simSliderLabel.firstChild.textContent = "滑动游标尺（mm）";
    simRange.min = 0; simRange.max = 4000; simRange.step = 2;
    for (const [txt, d] of [["−1.00 mm", -1], ["+1.00 mm", 1], ["−0.02 mm", -0.02], ["+0.02 mm", 0.02]]) {
      simFine.append(action(txt, () => moveSimValue((manualCaliperPos ?? caliperAnimPos()) + d)));
    }
    for (const [txt, v] of [["零点 0.00", 0], ["PPT 图例 6.96", 6.96], ["读数示例 21.44", 21.44], ["紫铜环外径 36.00", 36.00]]) {
      simPresets.append(action(txt, () => moveSimValue(v)));
    }
  } else if (lesson === 1) {
    simSliderLabel.firstChild.textContent = "旋转微分筒（mm）";
    simRange.min = 0; simRange.max = 12000; simRange.step = 1;
    for (const [txt, d] of [["−0.01 mm", -0.01], ["+0.01 mm", 0.01], ["−0.001 mm", -0.001], ["+0.001 mm", 0.001]]) {
      simFine.append(action(txt, () => moveSimValue((manualMicroPos ?? microAnimPos()) + d)));
    }
    for (const [txt, v] of [["零点 0.008", 0.008], ["小钢球 2.003", 2.003], ["PPT 例1 5.737", 5.737], ["PPT 例2 7.297", 7.297], ["PPT 例3 9.865", 9.865]]) {
      simPresets.append(action(txt, () => moveSimValue(v)));
    }
  }
}

simRange.oninput = () => {
  if (lesson === 0) moveSimValue(Number(simRange.value) / 100);
  else if (lesson === 1) moveSimValue(Number(simRange.value) / 1000);
};

let dragX = null, dragPos = null;
canvas.addEventListener("pointerdown", e => {
  if (lesson > 1) return;
  canvas.setPointerCapture(e.pointerId);
  dragX = e.clientX;
  dragPos = lesson === 0 ? (manualCaliperPos ?? caliperAnimPos()) : (manualMicroPos ?? microAnimPos());
});
canvas.addEventListener("pointermove", e => {
  if (lesson > 1 || !canvas.hasPointerCapture(e.pointerId) || dragX === null) return;
  const dx = e.clientX - dragX;
  if (lesson === 0) moveSimValue(dragPos + dx * 0.04);
  else moveSimValue(dragPos - dx * 0.015);
});

function draw() {
  const t = progress / 100;
  let caption = lessons[lesson].steps[Math.min(3, Math.floor(progress / 25))];
  if (lesson === 0) {
    const pos = manualCaliperPos ?? caliperAnimPos();
    drawCaliperSim(ctx, pos, progress);
    simRange.value = Math.round(pos * 100);
    if (manualCaliperPos !== null) caption = `手动模式 · 当前游标卡尺读数 ${pos.toFixed(2)} mm（注意：直接找对齐刻线，不估读）。`;
  } else if (lesson === 1) {
    const pos = manualMicroPos ?? microAnimPos();
    drawMicrometerSim(ctx, pos, progress, 0.008);
    simRange.value = Math.round(pos * 1000);
    if (manualMicroPos !== null) caption = `手动模式 · 读数 ${pos.toFixed(3)} mm，扣除示例零点 +0.008 mm 后为 ${(pos - 0.008).toFixed(3)} mm。`;
  } else {
    drawZeroAndRoundingSim(ctx, t);
    caption = t < 0.5
      ? "当前高亮 (a) 负零点 d₀ = −0.020 mm：读数偏小，修正时减去负值相当于加上 0.020 mm。"
      : "当前高亮 (b) 正零点 d₀ = +0.023 mm：读数偏大，修正时需减去 0.023 mm。右侧为不确定度修约规则。";
  }
  by("caption").textContent = caption;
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
    ? (Number.isFinite(Number(value)) && Math.abs(Number(value) - 1.995) <= 0.001)
    : value === unit.answer;
  draft.attempts[lesson].push({ value: unit.choices ? unit.choices[value] : String(value) + " mm", ok });
  save();
  by("feedback").textContent = ok ? "判断正确。" + unit.steps.at(-1) : "再核对一次。" + unit.hint;
}

function select(i) {
  resetManualSim(); stop(); lesson = i; progress = 0;
  rebuildSimTools();
  canvas.style.touchAction = i <= 1 ? "none" : "auto";
  const u = lessons[i];
  by("number").textContent = "0" + (i + 1) + " / 03";
  by("title").textContent = u.title;
  by("pageName").textContent = u.ref;
  by("guide").textContent = [
    "实验目标：理解 50 分度游标卡尺的分度公式（0.02 mm），练习识别对齐刻线与零点修正。",
    "实验操作：观察固定套筒半毫米刻线与微分筒估读位，理解千分尺读数 d' 与真实值 d = d' − d₀ 的关系。",
    "修约规范：熟悉正负零点判断，掌握不确定度「首位 1/2/3 取两位，4–9 取一位，只进不舍隔零不进」。"
  ][i];
  by("question").textContent = u.q;
  by("answers").replaceChildren();
  by("feedback").textContent = draft.attempts[i].length ? "上次作答：" + draft.attempts[i].at(-1).value : "";
  for (const [j, b] of [...by("lessons").children].entries()) b.classList.toggle("active", i === j);

  if (u.choices) {
    u.choices.forEach((c, j) => { const b = action(c, () => answer(j)); by("answers").append(b); });
  } else {
    const lbl = el("label", "真实直径 d（mm）");
    const inp = el("input");
    inp.type = "number"; inp.step = "0.001"; inp.min = "0"; inp.max = "25"; inp.required = true;
    inp.value = draft.quizInputs?.[i] ?? "";
    inp.oninput = () => { (draft.quizInputs ??= {})[i] = inp.value; save(); };
    lbl.append(inp); by("answers").append(lbl);
    const b = action("检查计算", () => { if (inp.reportValidity()) answer(inp.value); });
    by("answers").append(b);
  }
  draw();
}

lessons.forEach((u, i) => by("lessons").append(action("0" + (i + 1) + "　" + u.title, () => select(i))));
by("play").onclick = () => {
  if (timer) { stop(); return; }
  stop(); resetManualSim();
  if (progress >= 100) progress = 0;
  by("play").textContent = "暂停";
  timer = setInterval(() => { progress = Math.min(100, progress + 0.65); draw(); if (progress === 100) stop(); }, 80);
};
function seek(v) { resetManualSim(); stop(); progress = Math.min(100, Math.max(0, v)); draw(); }
function moveStep(direction) {
  const stops = lesson === 0 ? caliperStops : lesson === 1 ? microStops : [0, 50, 100];
  const from = stepTarget ?? progress;
  const target = direction > 0 ? stops.find(n => n > from) ?? 100 : stops.filter(n => n < from).at(-1) ?? 0;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { seek(target); return; }
  stop(); resetManualSim(); stepTarget = target;
  const start = performance.now(), initial = progress;
  function tick(now) {
    const fraction = Math.min(1, (now - start) / 600);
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
drawing.append(el("h3", "画出游标卡尺或螺旋测微器读数方法示意图"), el("p", "按实验报告要求，标出主尺/固定套筒刻度、游标对齐线/微分筒准线及读数示例。可用鼠标、触控笔或手指绘制。"));
const pad = el("canvas"); pad.width = 880; pad.height = 300; pad.className = "sketch-pad"; pad.setAttribute("aria-label", "读数方法示意图绘图区");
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

// ---------- Report rendering & helpers ----------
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

function buildRingReportTable(m) {
  const st = m ? lengthStats(m) : null;
  const table = el("table"); table.className = "lab1-table";
  const head = table.createTHead().insertRow();
  head.append(el("th", "测量量"));
  for (let i = 1; i <= SAMPLE_COUNT; i++) head.append(el("th", String(i)));
  head.append(el("th", "平均值"));
  const body = table.createTBody();
  const defs = [
    ["d1Raw", "内径读数 D'₁ᵢ", "内径 D₁ᵢ = D'₁ᵢ − d₀", st?.d1],
    ["d2Raw", "外径读数 D'₂ᵢ", "外径 D₂ᵢ = D'₂ᵢ − d₀", st?.d2],
    ["hRaw",  "高度读数 H'ᵢ",  "高 Hᵢ = H'ᵢ − d₀",     st?.h]
  ];
  defs.forEach(([key, rLbl, cLbl, ser]) => {
    const trR = body.insertRow();
    trR.append(el("th", rLbl));
    for (let i = 0; i < SAMPLE_COUNT; i++) trR.insertCell().textContent = m?.[key]?.[i] || "";
    trR.insertCell().textContent = "—";
    const trC = body.insertRow();
    trC.append(el("th", cLbl));
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const v = m ? parseNum(m[key]?.[i]) : NaN;
      trC.insertCell().textContent = m && !Number.isNaN(v) ? (v - st.ringD0Cm).toFixed(3) : "";
    }
    trC.insertCell().textContent = m && ser?.n ? ser.mean.toFixed(3) : "";
  });
  return table;
}

function buildBallReportTable(m) {
  const st = m ? lengthStats(m) : null;
  const table = el("table"); table.className = "lab1-table";
  const head = table.createTHead().insertRow();
  head.append(el("th", "测量量"));
  for (let i = 1; i <= SAMPLE_COUNT; i++) head.append(el("th", String(i)));
  head.append(el("th", "d̄"));
  const body = table.createTBody();
  const trR = body.insertRow();
  trR.append(el("th", "直径读数 d'ᵢ"));
  for (let i = 0; i < SAMPLE_COUNT; i++) trR.insertCell().textContent = m?.ballRaw?.[i] || "";
  trR.insertCell().textContent = "—";
  const trC = body.insertRow();
  trC.append(el("th", "直径 dᵢ = d'ᵢ − d₀"));
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const v = m ? parseNum(m.ballRaw?.[i]) : NaN;
    trC.insertCell().textContent = m && !Number.isNaN(v) ? (v - st.ballD0Mm).toFixed(3) : "";
  }
  trC.insertCell().textContent = m && st.d.n ? st.d.mean.toFixed(3) : "";
  return table;
}

function rawDataSheet() {
  const sheet = el("section"); sheet.className = "raw-sheet";
  sheet.append(el("h1", "物理实验原始数据记录"), el("p", "实验一　长度的测量"));
  const info = el("div"); info.className = "sheet-info";
  for (const name of ["实验日期", "仪器组号", "专业", "学号", "姓名"]) {
    const field = el("span", name); field.append(el("i")); info.append(field);
  }
  const space = el("div"); space.className = "handwriting-space";
  sheet.append(
    info,
    el("h2", "表 1-1　紫铜环测量实验记录表（单位：cm）"),
    el("p", "零点值：d₀ = _______ mm = _______ cm； Δ仪 = 0.02 mm = 0.002 cm"),
    buildRingReportTable(),
    el("h2", "表 1-2　小钢球测量实验记录表（单位：mm）"),
    el("p", "零点值：d₀ = _______ mm； Δ仪 = 0.004 mm"),
    buildBallReportTable(),
    el("h2", "数据处理与备注（注意有效位数）"),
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
    ringZeroMm: "0.00", d1Raw: Array(SAMPLE_COUNT).fill(""), d2Raw: Array(SAMPLE_COUNT).fill(""), hRaw: Array(SAMPLE_COUNT).fill(""),
    ballZeroMm: "0.000", ballRaw: Array(SAMPLE_COUNT).fill("")
  };
  return {
    format: "length-report-1",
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
  paper.append(el("h1", "大学物理实验报告"), el("h2", "实验一　长度的测量"));
  renderIdentity(paper, report);
  paper.append(el("p", "专业　" + (m.major || "________") + "　　 实验日期　" + (m.labDate || "________") + "　　 仪器组号　" + (m.instrument || "________")));
  for (const i of [0, 1, 3, 2]) {
    renderResponses(paper, report, i);
    if (i === 3) renderSketch(paper, report.sketch);
  }
  renderResponses(paper, report, 4);
  lessons.forEach((unit, i) => paper.append(el("p", unit.title + " · 自测　" + (report.attempts[i]?.at(-1)?.value ?? "尚未作答"))));
  const hasAny = [...(m.d1Raw || []), ...(m.d2Raw || []), ...(m.hRaw || []), ...(m.ballRaw || [])].some(Boolean);
  if (hasAny) {
    paper.append(
      el("h2", "表 1-1　紫铜环测量实验记录表（单位：cm）"),
      el("p", `零点值 d₀ = ${m.ringZeroMm || "0.00"} mm = ${((parseNum(m.ringZeroMm) || 0) / 10).toFixed(3)} cm，Δ仪 = 0.002 cm`),
      buildRingReportTable(m),
      el("h2", "表 1-2　小钢球测量实验记录表（单位：mm）"),
      el("p", `零点值 d₀ = ${m.ballZeroMm || "0.000"} mm，Δ仪 = 0.004 mm`),
      buildBallReportTable(m)
    );
    const chart = el("div"); drawLengthPlot(chart, m); paper.append(chart);
    const { ringLines, ballLines } = lengthSummary(m);
    ringLines.forEach(t => writeText(paper, "p", t));
    ballLines.forEach(t => writeText(paper, "p", t));
  }
  [report.responses[5]?.[0], m.procedurePlan, m.work, m.note].filter(Boolean).forEach(t => writeText(paper, "p", t));
  paper.append(el("h2", "思考题"));
  thoughtPrompts.forEach((q, i) => paper.append(el("strong", (i + 1) + "）" + q), el("p", report.reflections[i] || "—")));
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
    download(report, report.student + "-长度测量报告-v" + report.version + ".json");
    draft.version = report.version; save();
    by("submitStatus").textContent = "已生成第 " + report.version + " 版作业，请通过课程约定渠道发给教师。";
  } catch (e) { by("submitStatus").textContent = e.message; }
};

function validReport(r) {
  return r?.format === "length-report-1" && typeof r.id === "string" && Number.isInteger(r.version) && r.version > 0
    && typeof r.student === "string" && typeof r.discussion === "string"
    && Array.isArray(r.measurement?.d1Raw) && r.measurement.d1Raw.length === SAMPLE_COUNT
    && Array.isArray(r.measurement?.ballRaw) && r.measurement.ballRaw.length === SAMPLE_COUNT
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
    if (!validReport(r)) throw Error("请选择学生导出的长度测量报告。");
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
    writeText(panel, "h3", "表 1-1 · 紫铜环测量记录（单位：cm）");
    const w1 = el("div"); w1.className = "scroll"; w1.append(buildRingReportTable(r.measurement)); panel.append(w1);
    writeText(panel, "h3", "表 1-2 · 小钢球测量记录（单位：mm）");
    const w2 = el("div"); w2.className = "scroll"; w2.append(buildBallReportTable(r.measurement)); panel.append(w2);
    writeText(panel, "h3", "数据处理与不确定度");
    const chart = el("div"); panel.append(chart); drawLengthPlot(chart, r.measurement);
    const { ringLines, ballLines } = lengthSummary(r.measurement);
    ringLines.forEach(s => writeText(panel, "p", s));
    ballLines.forEach(s => writeText(panel, "p", s));
    if (r.measurement.procedurePlan) { writeText(panel, "strong", "测量方案与注意事项"); writeText(panel, "p", r.measurement.procedurePlan); }
    writeText(panel, "p", r.measurement.work || ""); writeText(panel, "p", r.measurement.note || "");
    writeText(panel, "h3", "教材思考题");
    thoughtPrompts.forEach((prompt, i) => { writeText(panel, "strong", prompt); writeText(panel, "p", r.reflections?.[i] || "未作答"); });
    writeText(panel, "h3", "分析与讨论"); writeText(panel, "p", r.discussion);
    if (r.figure) { const img = el("img"); img.src = r.figure; img.alt = "学生绘图或推导"; panel.append(img); }
    by("score").value = by("comment").value = "";
  } catch (err) { by("teacherMessage").textContent = err.message; }
};
by("grade").onclick = () => {
  if (!incoming) return;
  const score = by("score"), comment = by("comment").value.trim();
  if (!score.value || !score.checkValidity() || !comment) { by("teacherMessage").textContent = "请填写 0–100 分的成绩以及批注。"; return; }
  const review = { format: "length-review-1", id: incoming.id, version: incoming.version, student: incoming.student, score: +score.value, comment, target: by("target").value, decision: by("decision").value };
  download(review, incoming.student + "-长度测量教师批改-v" + incoming.version + ".json");
  by("teacherMessage").textContent = "批改文件已生成，可以发回学生。";
};
function showReview(r) { by("returned").textContent = "第 " + r.version + " 版 · " + r.decision + " · " + r.score + " 分　" + r.target + "：" + r.comment; }
if (draft.review) showReview(draft.review);
by("receive").onchange = async e => {
  try {
    const r = await loadFile(e.target);
    if (r.format !== "length-review-1" || r.id !== draft.id || typeof r.comment !== "string" || !Number.isInteger(r.version) || r.version > draft.version)
      throw Error("该文件与当前浏览器中的作业不匹配。请在生成作业的浏览器中打开对应批改文件。");
    draft.review = r; save(); showReview(r);
  } catch (err) { by("returned").textContent = err.message; }
};
by("materialText").value = draft.materialText || "";
by("materialText").oninput = () => { draft.materialText = by("materialText").value; save(); };
by("exportLesson").onclick = () => {
  if (!draft.material) { by("packStatus").textContent = "请先添加一张教学图。"; return; }
  download({ format: "length-lesson-1", image: draft.material, text: draft.materialText || "" }, "长度测量实验-补充教学图.json");
  by("packStatus").textContent = "教学包已导出，可发给学生在此打开。";
};
by("importLesson").onchange = async e => {
  try {
    const pack = await loadFile(e.target);
    if (pack.format !== "length-lesson-1" || typeof pack.text !== "string" || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(pack.image))
      throw Error("请选择教师导出的图文教学包。");
    draft.material = pack.image; draft.materialText = pack.text; by("materialText").value = pack.text;
    displayPhoto("material", pack.image); save(); by("packStatus").textContent = "已载入老师的教学图片和观察任务。";
  } catch (err) { by("packStatus").textContent = err.message; }
};

// ---------- Journey & Routing ----------
const stageNames = ["实验目的", "实验仪器", "实验步骤与注意事项", "实验原理", "仿真与自测", "实测记录（表1-1、1-2）", "导出实验报告", "扩展"];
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
  const hint = stage === 5 ? "请在「数据处理与核对」填写紫铜环与小钢球的体积和不确定度（可用实测或模拟数据）。" : "";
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
  if (!event.target.matches("#entryForm textarea,#thinking textarea,#analysis,#measure textarea,#measure input:not([type=file]),#answers input")) return;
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
  const format = "length-draft-backup-1";
  const status = by("draftStatus");
  const picker = by("draftFile");
  const noticeKey = "length-restored:" + profile.number;
  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const isText = v => typeof v === "string";
  const isHistory = list => Array.isArray(list) && list.every(it => isObject(it) && isText(it.value) && typeof it.ok === "boolean");
  const indexedValues = (v, check) => v == null || ((isObject(v) || Array.isArray(v)) && Object.entries(v).every(([k, it]) => /^\d+$/.test(k) && (it === null || check(it))));
  const validMeas = m => m === null || (isObject(m) && Array.isArray(m.d1Raw) && m.d1Raw.length === SAMPLE_COUNT && Array.isArray(m.ballRaw) && m.ballRaw.length === SAMPLE_COUNT);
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
      download(backup, profile.number + "-长度测量草稿-" + savedAt.replace(/[:.]/g, "-") + ".json");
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
initLab1Measurement();
select(0);
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", route);
route();
