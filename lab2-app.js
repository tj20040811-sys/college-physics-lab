"use strict";
const by = id => document.getElementById(id);
const prepPanels = [...document.querySelectorAll("[data-panel]")];
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
const action = (text, fn) => { const button = el("button", text); button.onclick = fn; return button; };
function writeText(parent, tag, text) { const n = el(tag, text); parent.append(n); return n; }

const lessons = [
  {
    title: "光杠杆双反射放大原理",
    page: 11,
    ref: "实验原理 · 光杠杆放大法（PPT 第 5–7 页）",
    steps: [
      "对长约 65.5 cm、直径约 0.83 mm 的钢丝，悬挂 1 kg（9.8 N）砝码时，真实伸长量 ΔL 仅约 0.2 mm（单次增量极小）。",
      "光杠杆前两足置于固定槽内，后足轻放在金属丝下夹头平面上。钢丝伸长 ΔL 时，平面镜绕前足连线转动微角 θ ≈ ΔL / b。",
      "本实验采用双反射光路（光杠杆镜 + 望远镜旁调节反射镜）：光线总偏转角为 4θ，标尺读数变化 δn ≈ 4Rθ。",
      "放大率高达 4R / b（约 76 倍），故 δL = (b / 4R)·δn，导出 E = 16FLR / (πbd²δn)。拖动下方滑块切换材料与载荷感受变化。"
    ],
    q: "当保持 L、R、b、d 不变时，若采用双反射光路，光杠杆平面镜转过小角度 θ，光线最终偏转的角度及放大率分别是多少？",
    choices: ["偏转 2θ，放大率 2R/b", "偏转 4θ，放大率 4R/b", "偏转 θ，放大率 R/b"],
    answer: 1,
    hint: "光线两次入射到可转动的平面镜（经调节反射镜折返），每次偏转 2θ，共 4θ。"
  },
  {
    title: "望远镜调焦消视差与视距法测 R",
    page: 12,
    ref: "仪器调节与测量 · 望远镜视距法（PPT 第 9–10、19 页）",
    steps: [
      "第 1 步 · 调节目镜：对准明亮背景，前后调节目镜使分划板上的十字叉丝和上下视距丝清晰锐利。",
      "第 2 步 · 调节物镜：将望远镜对准光杠杆平面镜中标尺的像，转动侧面物镜调焦轮使标尺刻度清晰。",
      "第 3 步 · 消除视差：眼睛在目镜前上下微微晃动，若叉丝与标尺刻度有相对移动，须反复微调目镜和物镜直至无相对位移。",
      "第 4 步 · 视距法测 R：读出上视距丝 x₂ 和下视距丝 x₁（单位 cm），按 R = (1/3)(x₂ − x₁) × 100 计算镜尺距。"
    ],
    q: "若在望远镜中读得上视距丝 x₂ = 13.70 cm、下视距丝 x₁ = 9.50 cm，则镜尺距 R 为多少 cm？",
    answer: "140",
    hint: "代入 R = (1/3)(13.70 − 9.50) × 100，保留整数或一位小数均可。"
  },
  {
    title: "增减砝码循环与逐差法处理",
    page: 13,
    ref: "表 2-3 · 逐差法与注意事项（PPT 第 15–16、18 页）",
    steps: [
      "第 1 步 · 逐块增力测量：从 0.000 kg 加至 9.000 kg，每次等待约 30 s 系统平衡后再记录 nᵢ。",
      "第 2 步 · 越过峰值平衡：开始减力前多加 1.000 kg 砝码（达 10.000 kg），平衡约 2 分钟后再减掉该 1.000 kg。",
      "第 3 步 · 逐块减力测量：依次减至 0.000 kg 记录 nᵢ#，并取增减平均值 n̄ᵢ = (nᵢ + nᵢ#)/2 以消除弹性滞后。",
      "第 4 步 · 逐差法配对计算：令 δn'ᵢ = n̄_{i+5} − n̄ᵢ（i = 1..5），求平均逐差值 δn'̄，再得 δn = δn'̄ / 5。"
    ],
    q: "从增力测量转为减力测量前，应按以下哪种操作减小弹性滞后和蠕变影响？",
    choices: ["直接快速减完所有砝码再重测", "多加 1.000 kg 砝码平衡约 2 分钟后再减掉，然后逐块减力读数", "立即取下光杠杆重新放置"],
    answer: 1,
    hint: "PPT 第 16 页注意事项明确要求在最大载荷基础上多加 1.000 kg 平衡 2 分钟。"
  }
];

const profile = JSON.parse(sessionStorage.getItem("newton-login") || "null");
const suffix = profile ? ":" + profile.number : ":guest";
const draftKey = "youngs-class-draft-v1" + suffix;
const measurementKey = mode => "youngs-measure-v1-" + mode + suffix;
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
let lesson = 0, progress = 0, timer = null;
let simMassKg = 4, simMat = "steel", simRcm = 140;

function rebuildSimTools() {
  by("simTools")?.remove();
  if (lesson === 2) return;
  const bar = el("div"); bar.id = "simTools"; bar.className = "sim-tool-row";
  if (lesson === 0) {
    const mLbl = el("label", "砝码质量：");
    const mRange = el("input"); mRange.type = "range"; mRange.min = "0"; mRange.max = "9"; mRange.step = "1"; mRange.value = String(simMassKg);
    const mVal = el("span", `${simMassKg.toFixed(0)} kg`);
    mRange.oninput = () => {
      stop(); simMassKg = Number(mRange.value); mVal.textContent = `${simMassKg.toFixed(0)} kg`;
      progress = (simMassKg / 9) * 100; by("timeline").value = String(progress); draw();
    };
    mLbl.append(mRange, mVal);
    bar.append(mLbl);
    const matWrap = el("div"); matWrap.style.display = "flex"; matWrap.style.gap = "6px";
    Object.entries(SIM_MATERIALS).forEach(([key, info]) => {
      const btn = action(info.name, () => {
        simMat = key;
        [...matWrap.children].forEach(c => c.setAttribute("aria-pressed", String(c === btn)));
        draw();
      });
      btn.setAttribute("aria-pressed", String(key === simMat));
      matWrap.append(btn);
    });
    bar.append(matWrap);
  } else if (lesson === 1) {
    const rLbl = el("label", "模拟镜尺距 R：");
    const rRange = el("input"); rRange.type = "range"; rRange.min = "100"; rRange.max = "160"; rRange.step = "5"; rRange.value = String(simRcm);
    const rVal = el("span", `${simRcm} cm`);
    rRange.oninput = () => {
      simRcm = Number(rRange.value); rVal.textContent = `${simRcm} cm`;
      if (progress < 75) { progress = 85; by("timeline").value = "85"; }
      draw();
    };
    rLbl.append(rRange, rVal);
    bar.append(rLbl);
  }
  canvas.after(bar);
}

function draw() {
  by("timeline").value = String(progress);
  const t = progress / 100;
  if (lesson === 0) {
    const activeMass = timer ? t * 9 : simMassKg;
    drawOpticalLeverSim(ctx, activeMass, simMat);
  } else if (lesson === 1) {
    drawTelescopeSim(ctx, t, simRcm);
  } else {
    drawLoadCycleSim(ctx, t);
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
    ok = Number.isFinite(num) && Math.abs(num - Number(unit.answer)) <= 1.5;
  }
  draft.attempts[lesson].push({ value: String(value), ok });
  save();
  by("feedback").textContent = ok ? "判断正确。" + unit.steps.at(-1) : "再核对一次。" + unit.hint;
}

function select(i) {
  stop();
  lesson = i;
  progress = i === 0 ? (simMassKg / 9) * 100 : i === 1 ? 85 : 0;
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
    const lbl = el("label", "R / cm ");
    const inp = el("input"); inp.type = "number"; inp.step = "0.1"; inp.required = true; inp.placeholder = "例如 140";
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
  if (lesson === 0) simMassKg = (progress / 100) * 9;
  draw();
}
function moveStep(dir) {
  stop();
  const next = Math.min(100, Math.max(0, Math.round(progress / 25) * 25 + dir * 25));
  seek(next);
}

by("play").onclick = () => {
  if (timer) { stop(); return; }
  if (progress >= 100) progress = 0;
  by("play").textContent = "暂停";
  let last = performance.now();
  function tick(now) {
    progress = Math.min(100, progress + ((now - last) / 6500) * 100);
    last = now;
    if (lesson === 0) simMassKg = (progress / 100) * 9;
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

// ---------- Interactive sketch pad (Optical lever principle diagram) ----------
const drawing = el("section"); drawing.className = "card";
drawing.append(el("h3", "画出光杠杆放大法测量原理示意图"), el("p", "标出金属丝伸长量 ΔL、光杠杆臂长 b、反射镜转角 θ、辅助调节反射镜、镜尺距 R 及标尺读数变化 δn（总偏转 4θ）。可用鼠标、触控笔或手指绘制，也可直接上传手绘图照片。"));
const pad = el("canvas"); pad.width = 880; pad.height = 300; pad.className = "sketch-pad"; pad.setAttribute("aria-label", "光杠杆原理示意图绘图区");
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
  if (!confirm("确定清空光杠杆原理示意图？")) return;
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

function buildDiameterReportTable(m) {
  const st = m ? youngsStats(m) : null;
  const table = el("table"); table.className = "lab2-table compact";
  const head = table.createTHead().insertRow();
  head.append(el("th", "测量量 / mm"));
  for (let i = 1; i <= D_SAMPLE_COUNT; i++) head.append(el("th", String(i)));
  head.append(el("th", "d̄ / mm"));
  const body = table.createTBody();
  const r1 = body.insertRow(); r1.append(el("th", "d'ᵢ"));
  for (let i = 0; i < D_SAMPLE_COUNT; i++) r1.insertCell().textContent = m?.dRaw?.[i] || "";
  r1.insertCell().textContent = "—";
  const r2 = body.insertRow(); r2.append(el("th", "dᵢ = d'ᵢ − d₀"));
  for (let i = 0; i < D_SAMPLE_COUNT; i++) {
    const raw = m ? parseNum(m.dRaw?.[i]) : NaN;
    r2.insertCell().textContent = m && !Number.isNaN(raw) ? (raw - st.diameter.d0Mm).toFixed(3) : "";
  }
  r2.insertCell().textContent = m && st.diameter.n ? st.diameter.mean.toFixed(3) : "";
  return table;
}

function buildParamReportTable(m) {
  const st = m ? youngsStats(m) : null;
  const p = st?.params;
  const table = el("table"); table.className = "lab2-table compact";
  const head = table.createTHead().insertRow();
  ["L/mm", "ΔL/mm", "R/mm", "ΔR/mm", "b/mm", "Δb/mm", "m/g", "Δm/m"].forEach(h => head.append(el("th", h)));
  const r = table.createTBody().insertRow();
  const vals = m ? [
    m.L || "", m.dL || "5", m.R || "", m.dR || "20",
    Number.isFinite(p.b) ? p.b.toFixed(2) : (m.b || ""), m.db || "0.5",
    m.m || "1000", (m.relDmPct || "3.0") + "%"
  ] : ["", "5", "", "20", "", "0.5", "", "3.0%"];
  vals.forEach(v => r.insertCell().textContent = v);
  return table;
}

function buildScaleReportTable(m) {
  const st = m ? youngsStats(m) : null;
  const table = el("table"); table.className = "lab2-table compact";
  const thead = table.createTHead();
  const h1 = thead.insertRow();
  ["次 i", "m/kg", "nᵢ", "nᵢ#", "n̄ᵢ", "i+5", "m/kg", "nᵢ₊₅", "nᵢ₊₅#", "n̄ᵢ₊₅", "δn'ᵢ/cm"].forEach((t, idx) => {
    const th = el("th", t); if (idx === 5) th.className = "pair-sep"; h1.append(th);
  });
  const body = table.createTBody();
  const stepKg = st ? st.params.mKg : 1;
  for (let i = 0; i < LOAD_PAIRS; i++) {
    const j = i + LOAD_PAIRS;
    const tr = body.insertRow();
    tr.insertCell().textContent = String(i + 1);
    tr.insertCell().textContent = (i * stepKg).toFixed(3);
    tr.insertCell().textContent = m?.nUp?.[i] || "";
    tr.insertCell().textContent = m?.nDown?.[i] || "";
    tr.insertCell().textContent = m && Number.isFinite(st.scale.rows[i].avg) ? st.scale.rows[i].avg.toFixed(3) : "";
    const cSep = tr.insertCell(); cSep.textContent = String(j + 1); cSep.className = "pair-sep";
    tr.insertCell().textContent = (j * stepKg).toFixed(3);
    tr.insertCell().textContent = m?.nUp?.[j] || "";
    tr.insertCell().textContent = m?.nDown?.[j] || "";
    tr.insertCell().textContent = m && Number.isFinite(st.scale.rows[j].avg) ? st.scale.rows[j].avg.toFixed(3) : "";
    tr.insertCell().textContent = m && Number.isFinite(st.scale.diffs[i].diff) ? st.scale.diffs[i].diff.toFixed(3) : "";
  }
  const foot = body.insertRow();
  const fl = foot.insertCell(); fl.colSpan = 10; fl.style.textAlign = "right"; fl.textContent = "平均逐差值 δn'̄ (cm) / δn = δn'̄/5 (cm)";
  foot.insertCell().textContent = m && st.scale.nDiff ? `${st.scale.diffMean.toFixed(3)} / ${st.scale.deltaN.toFixed(4)}` : "";
  return table;
}

function rawDataSheet() {
  const sheet = el("section"); sheet.className = "raw-sheet";
  sheet.append(el("h1", "物理实验原始数据记录"), el("p", "实验二　金属弹性模量的测量"));
  const info = el("div"); info.className = "sheet-info";
  for (const name of ["实验日期", "仪器组号", "专业", "学号", "姓名"]) {
    const field = el("span", name); field.append(el("i")); info.append(field);
  }
  const space = el("div"); space.className = "handwriting-space";
  sheet.append(
    info,
    el("h2", "表 2-1　用螺旋测微器测金属丝直径 d（单位：mm）"),
    el("p", "分度值：0.01 mm；零点值 d₀ = _______ mm；Δ仪 = 0.004 mm"),
    buildDiameterReportTable(),
    el("h2", "表 2-2　测量 L、R、b 与砝码质量（游标卡尺 d₀ = _______ mm）"),
    buildParamReportTable(),
    el("h2", "表 2-3　增减砝码时望远镜中标尺相应的读数（单位：cm）"),
    buildScaleReportTable(),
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
  const label = el("label", (i + 1) + "　" + prompt);
  const input = el("textarea");
  input.value = draft.reflections?.[i] || "";
  input.oninput = () => { draft.reflections ??= {}; draft.reflections[i] = input.value; save(); };
  label.append(input); by("thinking").append(label);
});

function currentReport() {
  const m = readMeasurements() || {
    dZeroMm: "0.000", dRaw: Array(D_SAMPLE_COUNT).fill(""), caliperZeroMm: "0.00",
    L: "", dL: "5", R: "", dR: "20", b: "", db: "0.5", m: "1000", relDmPct: "3.0",
    nUp: Array(LOAD_COUNT).fill(""), nDown: Array(LOAD_COUNT).fill("")
  };
  return {
    format: "youngs-report-1",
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
  paper.append(el("h1", "大学物理实验报告"), el("h2", "实验二　金属弹性模量的测量"));
  renderIdentity(paper, report);
  paper.append(el("p", "专业　" + (m.major || "________") + "　　 实验日期　" + (m.labDate || "________") + "　　 仪器组号　" + (m.instrument || "________")));
  for (const i of [0, 1, 3, 2]) {
    renderResponses(paper, report, i);
    if (i === 3) renderSketch(paper, report.sketch);
  }
  renderResponses(paper, report, 4);
  lessons.forEach((unit, i) => paper.append(el("p", unit.title + " · 自测　" + (report.attempts[i]?.at(-1)?.value ?? "尚未作答"))));
  const hasAny = [...(m.dRaw || []), ...(m.nUp || []), ...(m.nDown || [])].some(Boolean);
  if (hasAny) {
    paper.append(
      el("h2", "表 2-1　用螺旋测微器测金属丝直径 d（单位：mm）"),
      el("p", `分度值：0.01 mm；零点值 d₀ = ${m.dZeroMm || "0.000"} mm；Δ仪 = 0.004 mm`),
      buildDiameterReportTable(m),
      el("h2", "表 2-2　测量 L、R、b 与砝码质量（游标卡尺 d₀ = " + (m.caliperZeroMm || "0.00") + " mm）"),
      buildParamReportTable(m),
      el("h2", "表 2-3　增减砝码时望远镜中标尺相应的读数（单位：cm）"),
      buildScaleReportTable(m)
    );
    const chart = el("div"); drawYoungsPlot(chart, m); paper.append(chart);
    const { lines } = youngsSummary(m);
    lines.forEach(t => writeText(paper, "p", t));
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
    download(report, report.student + "-金属弹性模量报告-v" + report.version + ".json");
    draft.version = report.version; save();
    by("submitStatus").textContent = "已生成第 " + report.version + " 版作业，请通过课程约定渠道发给教师。";
  } catch (e) { by("submitStatus").textContent = e.message; }
};

function validReport(r) {
  return r?.format === "youngs-report-1" && typeof r.id === "string" && Number.isInteger(r.version) && r.version > 0
    && typeof r.student === "string" && typeof r.discussion === "string"
    && Array.isArray(r.measurement?.dRaw) && r.measurement.dRaw.length === D_SAMPLE_COUNT
    && Array.isArray(r.measurement?.nUp) && r.measurement.nUp.length === LOAD_COUNT
    && Array.isArray(r.measurement?.nDown) && r.measurement.nDown.length === LOAD_COUNT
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
    if (!validReport(r)) throw Error("请选择学生导出的金属弹性模量报告。");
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
    writeText(panel, "h3", "表 2-1 · 金属丝直径 d（单位：mm）");
    const w1 = el("div"); w1.className = "scroll"; w1.append(buildDiameterReportTable(r.measurement)); panel.append(w1);
    writeText(panel, "h3", "表 2-2 · 几何参数与砝码质量");
    const w2 = el("div"); w2.className = "scroll"; w2.append(buildParamReportTable(r.measurement)); panel.append(w2);
    writeText(panel, "h3", "表 2-3 · 增减砝码标尺读数（单位：cm）");
    const w3 = el("div"); w3.className = "scroll"; w3.append(buildScaleReportTable(r.measurement)); panel.append(w3);
    writeText(panel, "h3", "数据处理、线性拟合与不确定度");
    const chart = el("div"); panel.append(chart); drawYoungsPlot(chart, r.measurement);
    const { lines } = youngsSummary(r.measurement);
    lines.forEach(s => writeText(panel, "p", s));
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
  const review = { format: "youngs-review-1", id: incoming.id, version: incoming.version, student: incoming.student, score: +score.value, comment, target: by("target").value, decision: by("decision").value };
  download(review, incoming.student + "-金属弹性模量教师批改-v" + incoming.version + ".json");
  by("teacherMessage").textContent = "批改文件已生成，可以发回学生。";
};
function showReview(r) { by("returned").textContent = "第 " + r.version + " 版 · " + r.decision + " · " + r.score + " 分　" + r.target + "：" + r.comment; }
if (draft.review) showReview(draft.review);
by("receive").onchange = async e => {
  try {
    const r = await loadFile(e.target);
    if (r.format !== "youngs-review-1" || r.id !== draft.id || typeof r.comment !== "string" || !Number.isInteger(r.version) || r.version > draft.version)
      throw Error("该文件与当前浏览器中的作业不匹配。请在生成作业的浏览器中打开对应批改文件。");
    draft.review = r; save(); showReview(r);
  } catch (err) { by("returned").textContent = err.message; }
};
by("materialText").value = draft.materialText || "";
by("materialText").oninput = () => { draft.materialText = by("materialText").value; save(); };
by("exportLesson").onclick = () => {
  if (!draft.material) { by("packStatus").textContent = "请先添加一张教学图。"; return; }
  download({ format: "youngs-lesson-1", image: draft.material, text: draft.materialText || "" }, "金属弹性模量实验-补充教学图.json");
  by("packStatus").textContent = "教学包已导出，可发给学生在此打开。";
};
by("importLesson").onchange = async e => {
  try {
    const pack = await loadFile(e.target);
    if (pack.format !== "youngs-lesson-1" || typeof pack.text !== "string" || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(pack.image))
      throw Error("请选择教师导出的图文教学包。");
    draft.material = pack.image; draft.materialText = pack.text; by("materialText").value = pack.text;
    displayPhoto("material", pack.image); save(); by("packStatus").textContent = "已载入老师的教学图片和观察任务。";
  } catch (err) { by("packStatus").textContent = err.message; }
};

// ---------- Journey & Routing ----------
const stageNames = ["实验目的", "实验仪器", "实验步骤与注意事项", "实验原理", "仿真与自测", "实测记录（表2-1~2-3）", "导出实验报告", "扩展"];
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
  const hint = stage === 5 ? "请在「数据处理与核对」填写逐差法 Ē、Δ_E、拟合斜率 k 与作图法 E（可用实测或模拟数据）。" : "";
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
  const format = "youngs-draft-backup-1";
  const status = by("draftStatus");
  const picker = by("draftFile");
  const noticeKey = "youngs-restored:" + profile.number;
  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const isText = v => typeof v === "string";
  const isHistory = list => Array.isArray(list) && list.every(it => isObject(it) && isText(it.value) && typeof it.ok === "boolean");
  const indexedValues = (v, check) => v == null || ((isObject(v) || Array.isArray(v)) && Object.entries(v).every(([k, it]) => /^\d+$/.test(k) && (it === null || check(it))));
  const validMeas = m => m === null || (isObject(m) && Array.isArray(m.dRaw) && m.dRaw.length === D_SAMPLE_COUNT && Array.isArray(m.nUp) && m.nUp.length === LOAD_COUNT && Array.isArray(m.nDown) && m.nDown.length === LOAD_COUNT);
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
      download(backup, profile.number + "-金属弹性模量草稿-" + savedAt.replace(/[:.]/g, "-") + ".json");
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
initLab2Measurement();
select(0);
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", route);
route();
