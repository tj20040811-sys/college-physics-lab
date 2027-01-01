"use strict";
const by = id => document.getElementById(id);
const prepPanels = [...document.querySelectorAll("[data-panel]")];
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
const action = (text, fn) => { const button = el("button", text); button.onclick = fn; return button; };
function writeText(parent, tag, text) { const n = el(tag, text); parent.append(n); return n; }

const lessons = [
  {
    title: "均匀交变磁场中探测线圈旋转判定",
    page: 41,
    ref: "实验原理 · 电磁感应法与探测线圈（课件第 7–9 页）",
    steps: [
      "交变电流在空间产生正弦交变磁场 B(t) = Bₘ sin(ωt)，穿过探测线圈的磁通量随时间周期性变化。",
      "根据法拉第电磁感应定律，感应电动势有效值满足 U(θ) = Uₘ |cos θ|，θ 为线圈轴线（箭头）与磁场 B 的夹角。",
      "缓慢左右转动探测线圈，当毫伏表示数达到极大值 Uₘ 时，θ = 0° 或 180°，此时箭头方向即磁场方向。",
      "当 θ = ±90° 时，磁感线与线圈平面平行、磁通量恒为零，毫伏表示数为 0。点击下方按钮可叠加查看非均匀探测线圈优化截面。"
    ],
    q: "在交变磁场中缓慢转动探测线圈寻找磁感应强度时，应以哪一种状态读取毫伏表示数和判定磁场方向？",
    choices: ["读数最小（接近 0 mV）时，法线方向即磁场方向", "读数达到极大值 Uₘ 时，线圈轴线箭头方向即磁场方向", "任意角度读数乘以 2 即可"],
    answer: 1,
    hint: "由 U = Uₘ |cos θ| 可知，仅当线圈轴线与磁场平行（|cos θ| = 1）时感应电动势达到极大值 Uₘ。"
  },
  {
    title: "ZE-1A 接线与 K₂ 切换测轴线分布",
    page: 42,
    ref: "实验内容 · 单/双线圈接线与测量（课件第 12–15 页）",
    steps: [
      "第 1 步 · 断电接线：单线圈时将 ZE-2 输出接接线柱 1 与 5，2–6 短接使线圈 I 与标准电阻 R_s 串联。",
      "第 2 步 · 调定电流：把 K₂ 拨向 5–6，用信号源电压旋钮调至 R_s 两端电压为 10 mV（对应 I = 10 mA）。",
      "第 3 步 · 测轴线 Uₘ：把 K₂ 拨向 9–10，沿 x = 0.00–9.00 cm 逐点缓慢转动探测线圈记录极大值 Uₘ。",
      "第 4 步 · 双线圈测量：断电改线使线圈 I 与 II 同向串联，将 R_s 电压调为 5 mV（I = 5 mA），测量中心 7×7 网格共 49 点。"
    ],
    q: "单线圈测量时标准电阻 R_s = 1.0 Ω，保持 K₂=5–6 处毫伏表示数为 10.0 mV，则大线圈中的有效电流 I 为多少 mA？",
    answer: "10",
    hint: "由欧姆定律 I = U_Rs / R_s = 10.0 mV / 1.0 Ω = 10.0 mA。"
  },
  {
    title: "亥姆霍兹线圈间距效应与均匀平台",
    page: 43,
    ref: "实验原理 · 亥姆霍兹线圈磁场（课件第 10–11、16 页）",
    steps: [
      "两个相同的共轴圆形线圈（各 N₀ = 500 匝、半径 R = 0.100 m）通以同向等大电流时，中心磁场为两者叠加。",
      "当间距 d < R 时，两线圈靠得太近，中心 P 点磁场明显高于两侧，呈现“中间单峰隆起”。",
      "当间距 d = R（亥姆霍兹条件）时，中心 P 点二阶导数为零：B_O = 0.677、B_Q = 0.712、B_P = 0.716 μ₀N₀I/R，平台最宽广。",
      "当间距 d > R 时，中心 P 点磁场下陷，呈现“双峰凹陷”。拖动下方间距滑块观察 ±2.0% 均匀区宽度变化。"
    ],
    q: "构成亥姆霍兹线圈时，两个相同共轴圆形线圈的间距 d 与其平均半径 R 应满足什么关系？",
    choices: ["d = R / 2", "d = R", "d = 2R"],
    answer: 1,
    hint: "只有间距恰好等于平均半径 d = R 时，中心点二阶导数才为零，形成最宽的均匀磁场区域。"
  }
];

const profile = JSON.parse(sessionStorage.getItem("newton-login") || "null");
const suffix = profile ? ":" + profile.number : ":guest";
const draftKey = "magnetic-class-draft-v1" + suffix;
const measurementKey = mode => "magnetic-measure-v1-" + mode + suffix;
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
let simAngleDeg = 0, simShowCoil = false, simXcm = 0, simWiring = "single", simK2 = "probe", simSpacing = 1.0;

function rebuildSimTools() {
  by("simTools")?.remove();
  const bar = el("div"); bar.id = "simTools"; bar.className = "sim-tool-row";
  if (lesson === 0) {
    const aLbl = el("label", "线圈转角 θ：");
    const aRange = el("input"); aRange.type = "range"; aRange.min = "-180"; aRange.max = "180"; aRange.step = "1"; aRange.value = String(simAngleDeg);
    const aVal = el("span", `${simAngleDeg}°`);
    aRange.oninput = () => {
      stop(); simAngleDeg = Number(aRange.value); aVal.textContent = `${simAngleDeg}°`;
      progress = ((simAngleDeg + 180) / 360) * 100; by("timeline").value = String(progress); draw();
    };
    aLbl.append(aRange, aVal); bar.append(aLbl);
    const presets = el("div"); presets.style.display = "flex"; presets.style.gap = "6px"; presets.style.flexWrap = "wrap";
    for (const [labelText, deg] of [["0° 极大", 0], ["45°", 45], ["90° 零点", 90]]) {
      presets.append(action(labelText, () => {
        stop(); simAngleDeg = deg; aRange.value = String(deg); aVal.textContent = `${deg}°`;
        progress = ((deg + 180) / 360) * 100; draw();
      }));
    }
    const toggleBtn = action("显示探测线圈设计截面", () => {
      simShowCoil = !simShowCoil;
      toggleBtn.setAttribute("aria-pressed", String(simShowCoil));
      draw();
    });
    toggleBtn.setAttribute("aria-pressed", String(simShowCoil));
    bar.append(presets, toggleBtn);
  } else if (lesson === 1) {
    const wWrap = el("div"); wWrap.style.display = "flex"; wWrap.style.gap = "6px";
    for (const [lbl, key] of [["单线圈 (10 mV)", "single"], ["共轴双线圈 (5 mV)", "helmholtz"]]) {
      const b = action(lbl, () => {
        simWiring = key;
        [...wWrap.children].forEach(c => c.setAttribute("aria-pressed", String(c === b)));
        draw();
      });
      b.setAttribute("aria-pressed", String(key === simWiring)); wWrap.append(b);
    }
    const kWrap = el("div"); kWrap.style.display = "flex"; kWrap.style.gap = "6px";
    for (const [lbl, key] of [["K₂ → 5-6 (R_s)", "rs"], ["K₂ → 9-10 (探测)", "probe"]]) {
      const b = action(lbl, () => {
        simK2 = key;
        [...kWrap.children].forEach(c => c.setAttribute("aria-pressed", String(c === b)));
        draw();
      });
      b.setAttribute("aria-pressed", String(key === simK2)); kWrap.append(b);
    }
    const xLbl = el("label", "位置 x：");
    const xRange = el("input"); xRange.type = "range"; xRange.min = "0"; xRange.max = "9"; xRange.step = "0.5"; xRange.value = String(simXcm);
    const xVal = el("span", `${simXcm.toFixed(1)} cm`);
    xRange.oninput = () => {
      stop(); simXcm = Number(xRange.value); xVal.textContent = `${simXcm.toFixed(1)} cm`;
      progress = (simXcm / 9) * 100; draw();
    };
    xLbl.append(xRange, xVal);
    bar.append(wWrap, kWrap, xLbl);
  } else {
    const sLbl = el("label", "线圈间距 d / R：");
    const sRange = el("input"); sRange.type = "range"; sRange.min = "0.5"; sRange.max = "1.8"; sRange.step = "0.02"; sRange.value = String(simSpacing);
    const sVal = el("span", `${simSpacing.toFixed(2)} R`);
    sRange.oninput = () => {
      stop(); simSpacing = Number(sRange.value); sVal.textContent = `${simSpacing.toFixed(2)} R`;
      progress = ((simSpacing - 0.5) / 1.3) * 100; draw();
    };
    sLbl.append(sRange, sVal); bar.append(sLbl);
    const pWrap = el("div"); pWrap.style.display = "flex"; pWrap.style.gap = "6px";
    for (const [lbl, val] of [["0.6R 过近", 0.6], ["1.0R 亥姆霍兹", 1.0], ["1.5R 过远", 1.5]]) {
      pWrap.append(action(lbl, () => {
        stop(); simSpacing = val; sRange.value = String(val); sVal.textContent = `${val.toFixed(2)} R`;
        progress = ((val - 0.5) / 1.3) * 100; draw();
      }));
    }
    bar.append(pWrap);
  }
  canvas.after(bar);
}

function draw() {
  by("timeline").value = String(progress);
  const t = progress / 100;
  if (lesson === 0) {
    drawProbeRotationSim(ctx, simAngleDeg, t * Math.PI * 4, simShowCoil);
  } else if (lesson === 1) {
    drawWiringAxialSim(ctx, simXcm, simWiring, simK2);
  } else {
    drawHelmholtzSim(ctx, simSpacing);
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
    ok = Number.isFinite(num) && Math.abs(num - Number(unit.answer)) <= 0.5;
  }
  draft.attempts[lesson].push({ value: String(value), ok });
  save();
  by("feedback").textContent = ok ? "判断正确。" + unit.steps.at(-1) : "再核对一次。" + unit.hint;
}

function select(i) {
  stop();
  lesson = i;
  progress = i === 0 ? ((simAngleDeg + 180) / 360) * 100 : i === 1 ? (simXcm / 9) * 100 : ((simSpacing - 0.5) / 1.3) * 100;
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
    const lbl = el("label", "有效电流 I / mA ");
    const inp = el("input"); inp.type = "number"; inp.step = "0.1"; inp.required = true; inp.placeholder = "例如 10";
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
  if (lesson === 0) simAngleDeg = Math.round(-180 + (progress / 100) * 360);
  else if (lesson === 1) simXcm = Math.round((progress / 100) * 18) / 2;
  else simSpacing = 0.5 + (progress / 100) * 1.3;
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
    progress = Math.min(100, progress + ((now - last) / 6800) * 100);
    last = now;
    if (lesson === 0) simAngleDeg = Math.round(-180 + (progress / 100) * 360);
    else if (lesson === 1) simXcm = (progress / 100) * 9;
    else simSpacing = 0.5 + (progress / 100) * 1.3;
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
drawing.append(el("h3", "画出均匀交变磁场判定或非均匀磁场探测线圈设计示意图"), el("p", "按实验报告要求，画出交变磁场中探测线圈的法线方向、夹角 θ 或探测线圈外径 d₀ / 内径 d₁ / 长度 l 标注。可用鼠标、触控笔或手指绘制，也可上传手绘图照片。"));
const pad = el("canvas"); pad.width = 880; pad.height = 300; pad.className = "sketch-pad"; pad.setAttribute("aria-label", "磁场判定与探测线圈设计示意图绘图区");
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
  if (!confirm("确定清空原理示意图？")) return;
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

function buildAxialReportTable(m) {
  const st = m ? magneticStats(m) : null;
  const table = el("table"); table.className = "lab6-table compact";
  const head = table.createTHead().insertRow();
  head.append(el("th", "距原点距离 x / cm"));
  AXIAL_XS_CM.forEach(x => head.append(el("th", x.toFixed(2))));
  const body = table.createTBody();
  const rUm = body.insertRow(); rUm.append(el("th", "Uₘ / mV"));
  const rBm = body.insertRow(); rBm.append(el("th", "Bₘ测 / 10⁻⁵ T"));
  const rBc = body.insertRow(); rBc.append(el("th", "Bₘ计 / 10⁻⁵ T"));
  const rEr = body.insertRow(); rEr.append(el("th", "Eᵣ / %"));
  AXIAL_XS_CM.forEach((_, i) => {
    const row = st?.axial?.rows?.[i];
    rUm.insertCell().textContent = m?.axialUm?.[i] || "";
    rBm.insertCell().textContent = m && Number.isFinite(row?.bmMeas1e5) ? row.bmMeas1e5.toFixed(3) : "";
    rBc.insertCell().textContent = m && Number.isFinite(row?.bmCalc1e5) ? row.bmCalc1e5.toFixed(3) : "";
    rEr.insertCell().textContent = m && Number.isFinite(row?.erPct) ? row.erPct.toFixed(2) : "";
  });
  return table;
}

function buildHelmholtzReportTable(m) {
  const table = el("table"); table.className = "helmholtz-table compact";
  const head = table.createTHead().insertRow();
  head.append(el("th", "Uₘ / mV"));
  for (let c = 1; c <= GRID_SIZE; c++) head.append(el("th", String(c)));
  const body = table.createTBody();
  for (let r = 0; r < GRID_SIZE; r++) {
    const tr = body.insertRow();
    tr.append(el("th", String(r + 1)));
    for (let c = 0; c < GRID_SIZE; c++) {
      tr.insertCell().textContent = m?.gridUm?.[r]?.[c] || "";
    }
  }
  return table;
}

function rawDataSheet() {
  const sheet = el("section"); sheet.className = "raw-sheet";
  sheet.append(el("h1", "物理实验原始数据记录"), el("p", "实验六　非均匀磁场的测量"));
  const info = el("div"); info.className = "sheet-info";
  for (const name of ["实验日期", "仪器组号", "专业", "学号", "姓名"]) {
    const field = el("span", name); field.append(el("i")); info.append(field);
  }
  const space = el("div"); space.className = "handwriting-space";
  sheet.append(
    info,
    el("h2", "表 6-1　Bₘ测 与 Bₘ计 比较表（N = ______ 匝；d₀ = ______ mm；Nd₀² = ______ m²）"),
    buildAxialReportTable(),
    el("h2", "表 6-2　共轴线圈磁场分布（Uₘ / mV）"),
    buildHelmholtzReportTable(),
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
    N: String(DEFAULT_N), d0Mm: DEFAULT_D0_MM.toFixed(1), N0: String(DEFAULT_N0),
    Rm: DEFAULT_R_M.toFixed(3), Rs: DEFAULT_RS_OHM.toFixed(1),
    uRs1Mv: DEFAULT_URS1_MV.toFixed(1), uRs2Mv: DEFAULT_URS2_MV.toFixed(1),
    axialUm: Array(AXIAL_XS_CM.length).fill(""),
    gridUm: Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(""))
  };
  return {
    format: "magnetic-report-1",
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
  paper.append(el("h1", "大学物理实验报告"), el("h2", "实验六　非均匀磁场的测量"));
  renderIdentity(paper, report);
  paper.append(el("p", "专业　" + (m.major || "________") + "　　 实验日期　" + (m.labDate || "________") + "　　 仪器组号　" + (m.instrument || "________")));
  for (const i of [0, 1, 3, 2]) {
    renderResponses(paper, report, i);
    if (i === 3) renderSketch(paper, report.sketch);
  }
  renderResponses(paper, report, 4);
  lessons.forEach((unit, i) => paper.append(el("p", unit.title + " · 自测　" + (report.attempts[i]?.at(-1)?.value ?? "尚未作答"))));
  const hasAny = [...(m.axialUm || []), ...(m.gridUm || []).flat()].some(Boolean);
  if (hasAny) {
    const { st, lines } = magneticSummary(m);
    paper.append(
      el("h2", `表 6-1　Bₘ测 与 Bₘ计 比较表（N = ${st.params.N} 匝，d₀ = ${st.params.d0Mm.toFixed(1)} mm，Nd₀² = ${st.params.nd02.toFixed(4)} m²）`),
      buildAxialReportTable(m),
      el("h2", "表 6-2　共轴线圈磁场分布（Uₘ / mV）"),
      buildHelmholtzReportTable(m)
    );
    const chart1 = el("div"); drawAxialPlot(chart1, m); paper.append(chart1);
    const chart2 = el("div"); drawHelmholtzMap(chart2, m); paper.append(chart2);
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
    download(report, report.student + "-非均匀磁场报告-v" + report.version + ".json");
    draft.version = report.version; save();
    by("submitStatus").textContent = "已生成第 " + report.version + " 版作业，请通过课程约定渠道发给教师。";
  } catch (e) { by("submitStatus").textContent = e.message; }
};

function validReport(r) {
  return r?.format === "magnetic-report-1" && typeof r.id === "string" && Number.isInteger(r.version) && r.version > 0
    && typeof r.student === "string" && typeof r.discussion === "string"
    && Array.isArray(r.measurement?.axialUm) && r.measurement.axialUm.length === AXIAL_XS_CM.length
    && Array.isArray(r.measurement?.gridUm) && r.measurement.gridUm.length === GRID_SIZE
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
    if (!validReport(r)) throw Error("请选择学生导出的非均匀磁场报告。");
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
    writeText(panel, "h3", "表 6-1 · 圆形电流轴线磁场分布");
    const w1 = el("div"); w1.className = "scroll"; w1.append(buildAxialReportTable(r.measurement)); panel.append(w1);
    writeText(panel, "h3", "表 6-2 · 共轴线圈磁场分布（7×7 网格）");
    const w2 = el("div"); w2.className = "scroll"; w2.append(buildHelmholtzReportTable(r.measurement)); panel.append(w2);
    writeText(panel, "h3", "曲线对比与均匀性分析");
    const ch1 = el("div"); panel.append(ch1); drawAxialPlot(ch1, r.measurement);
    const ch2 = el("div"); panel.append(ch2); drawHelmholtzMap(ch2, r.measurement);
    const { lines } = magneticSummary(r.measurement);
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
  const review = { format: "magnetic-review-1", id: incoming.id, version: incoming.version, student: incoming.student, score: +score.value, comment, target: by("target").value, decision: by("decision").value };
  download(review, incoming.student + "-非均匀磁场教师批改-v" + incoming.version + ".json");
  by("teacherMessage").textContent = "批改文件已生成，可以发回学生。";
};
function showReview(r) { by("returned").textContent = "第 " + r.version + " 版 · " + r.decision + " · " + r.score + " 分　" + r.target + "：" + r.comment; }
if (draft.review) showReview(draft.review);
by("receive").onchange = async e => {
  try {
    const r = await loadFile(e.target);
    if (r.format !== "magnetic-review-1" || r.id !== draft.id || typeof r.comment !== "string" || !Number.isInteger(r.version) || r.version > draft.version)
      throw Error("该文件与当前浏览器中的作业不匹配。请在生成作业的浏览器中打开对应批改文件。");
    draft.review = r; save(); showReview(r);
  } catch (err) { by("returned").textContent = err.message; }
};
by("materialText").value = draft.materialText || "";
by("materialText").oninput = () => { draft.materialText = by("materialText").value; save(); };
by("exportLesson").onclick = () => {
  if (!draft.material) { by("packStatus").textContent = "请先添加一张教学图。"; return; }
  download({ format: "magnetic-lesson-1", image: draft.material, text: draft.materialText || "" }, "非均匀磁场实验-补充教学图.json");
  by("packStatus").textContent = "教学包已导出，可发给学生在此打开。";
};
by("importLesson").onchange = async e => {
  try {
    const pack = await loadFile(e.target);
    if (pack.format !== "magnetic-lesson-1" || typeof pack.text !== "string" || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(pack.image))
      throw Error("请选择教师导出的图文教学包。");
    draft.material = pack.image; draft.materialText = pack.text; by("materialText").value = pack.text;
    displayPhoto("material", pack.image); save(); by("packStatus").textContent = "已载入老师的教学图片和观察任务。";
  } catch (err) { by("packStatus").textContent = err.message; }
};

// ---------- Journey & Routing ----------
const stageNames = ["实验目的", "实验仪器", "实验步骤与注意事项", "实验原理", "仿真与自测", "实测记录（表6-1/2）", "导出实验报告", "扩展"];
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
  const hint = stage === 5 ? "请在「数据处理与核对」填写 Bₘ测(0)、Bₘ计(0)、Bₘ测(5 cm) 与 49 点相对差值（可用实测或模拟数据）。" : "";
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
  const format = "magnetic-draft-backup-1";
  const status = by("draftStatus");
  const picker = by("draftFile");
  const noticeKey = "magnetic-restored:" + profile.number;
  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const isText = v => typeof v === "string";
  const isHistory = list => Array.isArray(list) && list.every(it => isObject(it) && isText(it.value) && typeof it.ok === "boolean");
  const indexedValues = (v, check) => v == null || ((isObject(v) || Array.isArray(v)) && Object.entries(v).every(([k, it]) => /^\d+$/.test(k) && (it === null || check(it))));
  const validMeas = m => m === null || (isObject(m) && Array.isArray(m.axialUm) && m.axialUm.length === AXIAL_XS_CM.length && Array.isArray(m.gridUm) && m.gridUm.length === GRID_SIZE);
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
      download(backup, profile.number + "-非均匀磁场草稿-" + savedAt.replace(/[:.]/g, "-") + ".json");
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
initLab6Measurement();
select(0);
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", route);
route();
