"use strict";
const by = id => document.getElementById(id);
const prepPanels = [...document.querySelectorAll("[data-panel]")];
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
const action = (text, fn) => { const button = el("button", text); button.onclick = fn; return button; };
function writeText(parent, tag, text) { const n = el(tag, text); parent.append(n); return n; }

const lessons = [
  {
    title: "正弦波与锯齿波扫描同步",
    page: 35,
    ref: "实验原理 · 显示波形与同步（PPT 第 5–7 页）",
    steps: [
      "将被测正弦电压 uᵧ(t) 加到垂直偏转板，扫描发生器产生的锯齿波电压 uₓ(t) 加到水平偏转板，电子束在荧光屏上绘出电压随时间变化的图形。",
      "当扫描周期 Tₓ 恰好是信号周期 Tᵧ 的整数倍（1、2、3…）且开启触发同步时，每次扫描都从同一相位起跑，屏幕呈现静止稳定的完整波形。",
      "若 Tₓ / Tᵧ 不是整数倍，每次扫描起始相位不断漂移，屏幕上的波形会持续向左或向右移动（对应思考题 3、4）。",
      "拖动下方滑块切换 Tₓ / Tᵧ（如 1.0、2.0、3.0 或 2.35 失步）并开关触发同步，观察波形锁定与漂移。"
    ],
    q: "若正弦电压周期为 0.2 ms，要在示波屏上显示 3 个完整而稳定的正弦波，扫描电压的周期应为多少？",
    choices: ["0.2 ms", "0.6 ms", "1.5 ms"],
    answer: 1,
    hint: "稳定显示 n 个完整周期需满足同步条件 Tₓ = n · Tᵧ。"
  },
  {
    title: "面板测量交流电压与周期",
    page: 36,
    ref: "实验内容 5.1 / 5.2 · 面板分度读数（PPT 第 14–15、18–19 页）",
    steps: [
      "测量前务必确认垂直与水平通道的 VARIABLE 微调旋钮均旋至 CAL 校准位置，否则标称分度值失效。",
      "读取正弦波峰–峰值垂直格数 Y_P-P，乘以 VOLTS/DIV 与探头衰减因子（×1 或 ×10）得 U_P-P，再除以 2√2 得有效值 U_测。",
      "读取一个完整周期的水平格数 X，乘以 TIME/DIV 得 T_测，并与信号发生器理论值 T_理 = 1/f 对照。",
      "尝试切换下方 VOLTS/DIV、TIME/DIV、探头倍率与 CAL 状态，观察荧光屏缩放及读数变化。"
    ],
    q: "某正弦波在示波器上测得垂直峰–峰值占 5.0 格，VOLTS/DIV = 1 V/格，使用 ×1 探头（已校准），其有效值 U_测 约为多少 V？（保留 2 位小数）",
    answer: "1.77",
    hint: "先求 U_P-P = 1 × 5.0 × 1 = 5.0 V，再代入 U_测 = U_P-P / (2√2)。"
  },
  {
    title: "X–Y 模式与李萨如图形测频",
    page: 37,
    ref: "实验内容 5.3 · 李萨如图形测频（PPT 第 9–12、20 页）",
    steps: [
      "按下 CS-4125 面板的 X-Y 按键，横向偏转板从内部锯齿波切换为通道 2（CH2）输入信号。",
      "固定 X 通道待测频率 fₓ，调节 Y 通道标准频率 fᵧ，使屏上出现闭合稳定的李萨如图形。",
      "画水平线数最多交点数 Nₓ，画竖直线数最多交点数 Nᵧ，由 fᵧ / fₓ = Nₓ / Nᵧ 反推 fₓ = fᵧ · (Nᵧ / Nₓ)。",
      "可点击「近似 1:1 失稳椭圆 Δf=0.4Hz」预设，观察思考题 5 描述的动态旋转椭圆现象。"
    ],
    q: "稳定李萨如图形中水平线最多交点数 Nₓ = 6、竖直线最多交点数 Nᵧ = 4，已知 fᵧ = 300 Hz，则未知频率 fₓ 为多少 Hz？",
    answer: "200",
    hint: "根据 fₓ = fᵧ × (Nᵧ / Nₓ) = 300 × (4 / 6) 计算。"
  }
];

const profile = JSON.parse(sessionStorage.getItem("newton-login") || "null");
const suffix = profile ? ":" + profile.number : ":guest";
const draftKey = "oscilloscope-class-draft-v1" + suffix;
const measurementKey = mode => "oscilloscope-measure-v1-" + mode + suffix;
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
// Sim interactive states
let simRatio = 3.0, simTrigger = true;
let simVDiv = 1, simTDivMs = 0.2, simProbe = 1, simCal = true;
let simFy = 100, simFx = 200, simPhase = 0, simLines = true, simDrift = false;

function rebuildSimTools() {
  by("simTools")?.remove();
  const bar = el("div"); bar.id = "simTools"; bar.className = "sim-tool-row";
  if (lesson === 0) {
    const rLbl = el("label", "Tₓ / Tᵧ：");
    const rRange = el("input"); rRange.type = "range"; rRange.min = "0.5"; rRange.max = "4.0"; rRange.step = "0.05"; rRange.value = String(simRatio);
    const rVal = el("span", simRatio.toFixed(2));
    rRange.oninput = () => { simRatio = Number(rRange.value); rVal.textContent = simRatio.toFixed(2); draw(); };
    rLbl.append(rRange, rVal);
    bar.append(rLbl);
    const presets = [[1.0, "1.0"], [2.0, "2.0"], [3.0, "3.0"], [2.35, "2.35(失步)"]];
    presets.forEach(([val, lbl]) => {
      bar.append(action(lbl, () => { simRatio = val; rRange.value = String(val); rVal.textContent = val.toFixed(2); draw(); }));
    });
    const tLbl = el("label");
    const tChk = el("input"); tChk.type = "checkbox"; tChk.checked = simTrigger;
    tChk.onchange = () => { simTrigger = tChk.checked; draw(); };
    tLbl.append(tChk, "触发同步");
    bar.append(tLbl);
  } else if (lesson === 1) {
    const vSel = el("select");
    [0.5, 1, 2, 5].forEach(v => { const o = el("option", `${v} V/格`); o.value = String(v); vSel.append(o); });
    vSel.value = String(simVDiv);
    vSel.onchange = () => { simVDiv = Number(vSel.value); draw(); };
    const vLbl = el("label", "VOLTS/DIV "); vLbl.append(vSel);

    const tSel = el("select");
    [[0.1, "0.1 ms/格"], [0.2, "0.2 ms/格"], [0.5, "0.5 ms/格"], [1, "1 ms/格"]].forEach(([v, txt]) => {
      const o = el("option", txt); o.value = String(v); tSel.append(o);
    });
    tSel.value = String(simTDivMs);
    tSel.onchange = () => { simTDivMs = Number(tSel.value); draw(); };
    const tLbl = el("label", "TIME/DIV "); tLbl.append(tSel);

    const pSel = el("select");
    [["1", "×1"], ["10", "×10"]].forEach(([v, txt]) => { const o = el("option", txt); o.value = v; pSel.append(o); });
    pSel.value = String(simProbe);
    pSel.onchange = () => { simProbe = Number(pSel.value); draw(); };
    const pLbl = el("label", "探头 "); pLbl.append(pSel);

    const cLbl = el("label");
    const cChk = el("input"); cChk.type = "checkbox"; cChk.checked = simCal;
    cChk.onchange = () => { simCal = cChk.checked; draw(); };
    cLbl.append(cChk, "CAL 已校准");

    bar.append(vLbl, tLbl, pLbl, cLbl);
  } else {
    const presets = [
      ["1:2", 100, 200, 0, false],
      ["1:1", 200, 200, 90, false],
      ["3:2", 300, 200, 0, false],
      ["2:1", 400, 200, 0, false],
      ["3:1", 600, 200, 30, false],
      ["近似1:1 失稳椭圆 Δf=0.4Hz", 200, 200, 0, true]
    ];
    presets.forEach(([txt, fy, fx, ph, dr]) => {
      const btn = action(txt, () => {
        simFy = fy; simFx = fx; simPhase = ph; simDrift = dr;
        phRange.value = String(ph); phVal.textContent = `${ph}°`;
        draw();
      });
      bar.append(btn);
    });
    const phLbl = el("label", "相位差 ");
    const phRange = el("input"); phRange.type = "range"; phRange.min = "0"; phRange.max = "180"; phRange.step = "15"; phRange.value = String(simPhase);
    const phVal = el("span", `${simPhase}°`);
    phRange.oninput = () => { simPhase = Number(phRange.value); phVal.textContent = `${simPhase}°`; draw(); };
    phLbl.append(phRange, phVal);

    const lLbl = el("label");
    const lChk = el("input"); lChk.type = "checkbox"; lChk.checked = simLines;
    lChk.onchange = () => { simLines = lChk.checked; draw(); };
    lLbl.append(lChk, "叠加交点计数线");
    bar.append(phLbl, lLbl);
  }
  canvas.after(bar);
}

function draw() {
  by("timeline").value = String(progress);
  const t = progress / 100;
  if (lesson === 0) drawSweepSyncSim(ctx, t, simRatio, simTrigger);
  else if (lesson === 1) drawMeasureScopeSim(ctx, t, simVDiv, simTDivMs, simProbe, simCal);
  else drawLissajousSim(ctx, t, simFy, simFx, simPhase, simLines, simDrift);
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
    ok = Number.isFinite(num) && Math.abs(num - Number(unit.answer)) <= Math.max(0.05, Math.abs(Number(unit.answer)) * 0.02);
  }
  draft.attempts[lesson].push({ value: String(value), ok });
  save();
  by("feedback").textContent = ok ? "判断正确。" + unit.steps.at(-1) : "再核对一次。" + unit.hint;
}

function select(i) {
  stop();
  lesson = i;
  progress = 0;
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
    const lbl = el("label", i === 1 ? "U_测 / V " : "fₓ / Hz ");
    const inp = el("input"); inp.type = "number"; inp.step = "any"; inp.required = true; inp.placeholder = i === 1 ? "例如 1.77" : "例如 200";
    lbl.append(inp);
    const btn = action("检查计算", () => { if (inp.reportValidity()) answer(inp.value); });
    ans.append(lbl, btn);
  }
  rebuildSimTools();
  draw();
}

function seek(v) { stop(); progress = Math.min(100, Math.max(0, Number(v))); draw(); }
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

// ---------- Populate Lissajous matrix in panel 3 ----------
const matrixEl = by("lissajousMatrix");
if (matrixEl) {
  [[1, 1, 90, "1 : 1 · 圆 (Δφ=π/2)"], [1, 2, 0, "1 : 2 · 竖立 8 字"], [2, 1, 0, "2 : 1 · 水平 ∞"], [3, 2, 0, "3 : 2 · 三叶结"], [3, 1, 30, "3 : 1 · 三环曲线"]].forEach(([p, q, ph, cap]) => {
    const fig = el("figure");
    fig.append(createLissajousSvg(p, q, ph, 92, true), el("figcaption", cap));
    matrixEl.append(fig);
  });
}

// ---------- Interactive sketch pad ----------
const drawing = el("section"); drawing.className = "card";
drawing.append(el("h3", "画出模拟示波器原理框图或示波管结构简图"), el("p", "标出 Y 放大器、触发同步、扫描发生器、X 放大器、直流电源与 CRT 示波管（或电子枪、垂直/水平偏转板及荧光屏）。可用鼠标、触控笔或手指绘制，也可直接上传手绘图照片。"));
const pad = el("canvas"); pad.width = 880; pad.height = 300; pad.className = "sketch-pad"; pad.setAttribute("aria-label", "示波器原理框图绘图区");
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
  if (!confirm("确定清空示波器原理框图？")) return;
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

// ---------- Report tables & raw data sheet ----------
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

function buildVoltageReportTable(m) {
  const st = m ? oscilloscopeStats(m) : null;
  const table = el("table"); table.className = "lab5-table compact";
  const body = table.createTBody();
  const rows = [
    ["“VOLTS / DIV” 旋钮选定值 / (V / 格)", m?.voltsDiv ? `${m.voltsDiv}（探头 ×${m.probeFactor || 1}）` : ""],
    ["正弦波幅度（峰–峰值）Yₚ₋ₚ / 格", m?.yppDiv || ""],
    ["峰值电压 Uₚ₋ₚ / V", m && st.voltage.valid ? st.voltage.uppV.toFixed(3) : ""],
    ["电压有效值 U测 = Uₚ₋ₚ / (2√2) / V", m && st.voltage.valid ? st.voltage.urmsV.toFixed(3) : ""]
  ];
  rows.forEach(([k, v]) => {
    const tr = body.insertRow();
    const th = el("th", k); th.className = "row-label"; tr.append(th);
    tr.insertCell().textContent = v;
  });
  return table;
}

function buildPeriodReportTable(m) {
  const st = m ? oscilloscopeStats(m) : null;
  const table = el("table"); table.className = "lab5-table compact";
  const head = table.createTHead().insertRow();
  head.append(el("th", "信号源频率 f / Hz"));
  FREQ_LIST.forEach(f => head.append(el("th", f.toLocaleString("en-US"))));
  const body = table.createTBody();
  const rDiv = body.insertRow(); rDiv.append(el("th", "“TIME / DIV” 选定值 / (s / 格)")); rDiv.lastChild.className = "row-label";
  const rX = body.insertRow(); rX.append(el("th", "一个周期长度 X / 格")); rX.lastChild.className = "row-label";
  const rTm = body.insertRow(); rTm.append(el("th", "周期测量值 T测 / s")); rTm.lastChild.className = "row-label";
  const rTt = body.insertRow(); rTt.append(el("th", "周期理论值 T理 / s")); rTt.lastChild.className = "row-label";
  FREQ_LIST.forEach((f, i) => {
    const p = st?.periods[i];
    rDiv.insertCell().textContent = m && m.timeDivVal?.[i] ? `${m.timeDivVal[i]} ${UNIT_LABEL[m.timeDivUnit?.[i] || "ms"]}/格` : "";
    rX.insertCell().textContent = m?.xDiv?.[i] || "";
    rTm.insertCell().textContent = m && p?.valid ? formatPeriodSec(p.tMeasSec) : "";
    rTt.insertCell().textContent = formatPeriodSec(1 / f);
  });
  return table;
}

function buildLissajousReportTable(m, blank = false) {
  const st = m ? oscilloscopeStats(m) : null;
  const table = el("table"); table.className = "lab5-table compact";
  const body = table.createTBody();
  const rImg = body.insertRow(); if (blank) rImg.className = "sketch-row";
  rImg.append(el("th", "李萨如图形")); rImg.lastChild.className = "row-label";
  const rFy = body.insertRow(); rFy.append(el("th", "fᵧ / Hz")); rFy.lastChild.className = "row-label";
  const rNx = body.insertRow(); rNx.append(el("th", "Nₓ")); rNx.lastChild.className = "row-label";
  const rNy = body.insertRow(); rNy.append(el("th", "Nᵧ")); rNy.lastChild.className = "row-label";
  const rRat = body.insertRow(); rRat.append(el("th", "fᵧ / fₓ")); rRat.lastChild.className = "row-label";
  const rFx = body.insertRow(); rFx.append(el("th", "fₓᵢ / Hz")); rFx.lastChild.className = "row-label";
  for (let i = 0; i < LISSAJOUS_COUNT; i++) {
    const row = st?.lissajous[i];
    const imgCell = rImg.insertCell();
    if (!blank && row && Number.isInteger(row.nx) && Number.isInteger(row.ny)) {
      const box = el("div"); box.className = "lissajous-cell";
      box.append(createLissajousSvg(row.nx, row.ny, Number(m.previewPhase || 0) || null, 68, false));
      imgCell.append(box);
    }
    rFy.insertCell().textContent = (!blank && m?.fy?.[i]) ? m.fy[i] : "";
    rNx.insertCell().textContent = (!blank && m?.nx?.[i]) ? m.nx[i] : "";
    rNy.insertCell().textContent = (!blank && m?.ny?.[i]) ? m.ny[i] : "";
    rRat.insertCell().textContent = (!blank && row?.ratioText) ? row.ratioText : "";
    rFx.insertCell().textContent = (!blank && row?.valid) ? row.fxi.toFixed(2) : "";
  }
  const foot = body.insertRow(); foot.className = "summary-row";
  const fl = foot.insertCell(); fl.colSpan = 5; fl.style.textAlign = "right";
  fl.textContent = "计算 fₓ 的平均值：f̄ₓ = (1/5) ∑ fₓᵢ =";
  foot.insertCell().textContent = (!blank && st?.lisCount) ? `${st.fxMean.toFixed(2)} Hz` : "";
  return table;
}

function rawDataSheet() {
  const sheet = el("section"); sheet.className = "raw-sheet";
  sheet.append(el("h1", "物理实验原始数据记录"), el("p", "实验五　示波器的原理和使用"));
  const info = el("div"); info.className = "sheet-info";
  for (const name of ["实验项目名称", "仪器组号", "实验日期", "专业", "学号", "姓名"]) {
    const field = el("span", name); field.append(el("i")); info.append(field);
  }
  const space = el("div"); space.className = "handwriting-space";
  sheet.append(
    info,
    el("h2", "表 5-1　测量信号发生器的输出电压"),
    buildVoltageReportTable(null),
    el("h2", "表 5-2　测量交流信号的周期（注：T测 = TIME/DIV × X，T理 = 1/f）"),
    buildPeriodReportTable(null),
    el("h2", "表 5-3　观察李萨如图形并测量频率（固定 fₓ 不变，测 5 组）"),
    buildLissajousReportTable(null, true),
    el("h2", "数据记录与备注（物理量应标注单位，记录原始数据不要用铅笔，注意有效位数）"),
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
  const label = el("label", (i + 1) + "）" + prompt);
  const input = el("textarea");
  input.value = draft.reflections?.[i] || "";
  input.oninput = () => { draft.reflections ??= {}; draft.reflections[i] = input.value; save(); };
  label.append(input); by("thinking").append(label);
});

function currentReport() {
  const m = readMeasurements() || {
    voltsDiv: "", probeFactor: "1", yppDiv: "",
    timeDivVal: Array(FREQ_LIST.length).fill(""), timeDivUnit: ["ms", "ms", "us", "us"], xDiv: Array(FREQ_LIST.length).fill(""),
    fy: Array(LISSAJOUS_COUNT).fill(""), nx: Array(LISSAJOUS_COUNT).fill(""), ny: Array(LISSAJOUS_COUNT).fill("")
  };
  return {
    format: "oscilloscope-report-1",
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
  paper.append(el("h1", "大学物理实验报告"), el("h2", "实验五　示波器的原理和使用"));
  renderIdentity(paper, report);
  paper.append(el("p", "专业　" + (m.major || "________") + "　　 实验日期　" + (m.labDate || "________") + "　　 仪器组号　" + (m.instrument || "________")));
  for (const i of [0, 1, 3, 2]) {
    renderResponses(paper, report, i);
    if (i === 3) renderSketch(paper, report.sketch);
  }
  renderResponses(paper, report, 4);
  lessons.forEach((unit, i) => paper.append(el("p", unit.title + " · 自测　" + (report.attempts[i]?.at(-1)?.value ?? "尚未作答"))));
  const hasAny = Boolean(m.yppDiv) || (m.xDiv || []).some(Boolean) || (m.fy || []).some(Boolean);
  if (hasAny) {
    paper.append(
      el("h2", "表 5-1　测量信号发生器的输出电压"),
      buildVoltageReportTable(m),
      el("h2", "表 5-2　测量交流信号的周期"),
      buildPeriodReportTable(m),
      el("h2", "表 5-3　观察李萨如图形并测量频率"),
      buildLissajousReportTable(m)
    );
    const chart = el("div"); drawOscilloscopePlot(chart, m); paper.append(chart);
    const { lines } = oscilloscopeSummary(m);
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
    download(report, report.student + "-示波器实验报告-v" + report.version + ".json");
    draft.version = report.version; save();
    by("submitStatus").textContent = "已生成第 " + report.version + " 版作业，请通过课程约定渠道发给教师。";
  } catch (e) { by("submitStatus").textContent = e.message; }
};

function validReport(r) {
  return r?.format === "oscilloscope-report-1" && typeof r.id === "string" && Number.isInteger(r.version) && r.version > 0
    && typeof r.student === "string" && typeof r.discussion === "string"
    && Array.isArray(r.measurement?.timeDivVal) && r.measurement.timeDivVal.length === FREQ_LIST.length
    && Array.isArray(r.measurement?.fy) && r.measurement.fy.length === LISSAJOUS_COUNT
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
    if (!validReport(r)) throw Error("请选择学生导出的示波器实验报告。");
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
    writeText(panel, "h3", "表 5-1 · 交流输出电压测量");
    const w1 = el("div"); w1.className = "scroll"; w1.append(buildVoltageReportTable(r.measurement)); panel.append(w1);
    writeText(panel, "h3", "表 5-2 · 交流信号周期测量");
    const w2 = el("div"); w2.className = "scroll"; w2.append(buildPeriodReportTable(r.measurement)); panel.append(w2);
    writeText(panel, "h3", "表 5-3 · 李萨如图形测频");
    const w3 = el("div"); w3.className = "scroll"; w3.append(buildLissajousReportTable(r.measurement)); panel.append(w3);
    writeText(panel, "h3", "验证图与数据处理汇总");
    const chart = el("div"); panel.append(chart); drawOscilloscopePlot(chart, r.measurement);
    const { lines } = oscilloscopeSummary(r.measurement);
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
  const review = { format: "oscilloscope-review-1", id: incoming.id, version: incoming.version, student: incoming.student, score: +score.value, comment, target: by("target").value, decision: by("decision").value };
  download(review, incoming.student + "-示波器实验教师批改-v" + incoming.version + ".json");
  by("teacherMessage").textContent = "批改文件已生成，可以发回学生。";
};
function showReview(r) { by("returned").textContent = "第 " + r.version + " 版 · " + r.decision + " · " + r.score + " 分　" + r.target + "：" + r.comment; }
if (draft.review) showReview(draft.review);
by("receive").onchange = async e => {
  try {
    const r = await loadFile(e.target);
    if (r.format !== "oscilloscope-review-1" || r.id !== draft.id || typeof r.comment !== "string" || !Number.isInteger(r.version) || r.version > draft.version)
      throw Error("该文件与当前浏览器中的作业不匹配。请在生成作业的浏览器中打开对应批改文件。");
    draft.review = r; save(); showReview(r);
  } catch (err) { by("returned").textContent = err.message; }
};
by("materialText").value = draft.materialText || "";
by("materialText").oninput = () => { draft.materialText = by("materialText").value; save(); };
by("exportLesson").onclick = () => {
  if (!draft.material) { by("packStatus").textContent = "请先添加一张教学图。"; return; }
  download({ format: "oscilloscope-lesson-1", image: draft.material, text: draft.materialText || "" }, "示波器实验-补充教学图.json");
  by("packStatus").textContent = "教学包已导出，可发给学生在此打开。";
};
by("importLesson").onchange = async e => {
  try {
    const pack = await loadFile(e.target);
    if (pack.format !== "oscilloscope-lesson-1" || typeof pack.text !== "string" || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(pack.image))
      throw Error("请选择教师导出的图文教学包。");
    draft.material = pack.image; draft.materialText = pack.text; by("materialText").value = pack.text;
    displayPhoto("material", pack.image); save(); by("packStatus").textContent = "已载入老师的教学图片和观察任务。";
  } catch (err) { by("packStatus").textContent = err.message; }
};

// ---------- Journey & Routing ----------
const stageNames = ["实验目的", "实验仪器", "实验步骤与注意事项", "实验原理", "仿真与自测", "实测记录（表5-1~5-3）", "导出实验报告", "扩展"];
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
  const hint = stage === 5 ? "请在「数据处理与核对」填写 U_P-P、U_测、选定频率档 T_测 与李萨如均值 f̄ₓ（可用实测或模拟数据）。" : "";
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
  const format = "oscilloscope-draft-backup-1";
  const status = by("draftStatus");
  const picker = by("draftFile");
  const noticeKey = "oscilloscope-restored:" + profile.number;
  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const isText = v => typeof v === "string";
  const isHistory = list => Array.isArray(list) && list.every(it => isObject(it) && isText(it.value) && typeof it.ok === "boolean");
  const indexedValues = (v, check) => v == null || ((isObject(v) || Array.isArray(v)) && Object.entries(v).every(([k, it]) => /^\d+$/.test(k) && (it === null || check(it))));
  const validMeas = m => m === null || (isObject(m) && Array.isArray(m.timeDivVal) && m.timeDivVal.length === FREQ_LIST.length && Array.isArray(m.fy) && m.fy.length === LISSAJOUS_COUNT);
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
      download(backup, profile.number + "-示波器实验草稿-" + savedAt.replace(/[:.]/g, "-") + ".json");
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
initLab5Measurement();
select(0);
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", route);
route();
