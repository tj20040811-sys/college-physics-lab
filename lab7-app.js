"use strict";
const by = id => document.getElementById(id);
const prepPanels = [...document.querySelectorAll("[data-panel]")];
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
const action = (text, fn) => { const button = el("button", text); button.onclick = fn; return button; };
function writeText(parent, tag, text) { const n = el(tag, text); parent.append(n); return n; }

const lessons = [
  {
    title: "调焦视差与“各调 1/2 法”",
    page: 48,
    ref: "实验原理 2.1 & 步骤 4.1（PPT 第 6、11 页）",
    steps: [
      "先打开光源，调目镜使分划板刻线清晰；再放双面平面反射镜，调物镜使反射回的绿色小十字像清晰。",
      "开启「左右晃动观察」检验视差：若绿十字与分划板有相对移动，说明像不在分划板平面上，需继续调节物镜焦距直至无视差。",
      "利用「旋转 180° 换面」查看两面绿十字偏移：当一面偏上、一面偏下时，点击「一键演示各调 1/2 法」或手动各调一半，即可令主光轴垂直于转轴。",
      "调节完成后，望远镜仰角顶丝即作为测量基准锁定，后续换放三棱镜时绝不能再动！"
    ],
    q: "双面镜第 1 面绿十字已对准上方交点，转 180° 看第 2 面时绿十字偏离交点 4 格，使用“各调 1/2 法”应如何调节？",
    choices: ["只调望远镜顶丝消除全部 4 格", "只调载物台螺钉消除全部 4 格", "载物台螺钉和望远镜顶丝各调一半（各 2 格）"],
    answer: 2,
    hint: "两面偏差之和反映了 α 与 β 的叠加，各调 1/2 才能同时把望远镜光轴倾角 α 和镜面倾角 β 趋近于 0。"
  },
  {
    title: "三棱镜放置与 D₂/D₃ 解耦调平",
    page: 49,
    ref: "实验内容 4.2（PPT 第 12、20–21 页）",
    steps: [
      "把三棱镜放到载物台中央，使其毛面底边 BC 以及两个光学面 AB、AC 分别与下方三个调平螺钉 D₁、D₂、D₃ 的两两连线相互垂直。",
      "此时红色虚线 D₁D₂ 平行于 AB 面，故调节 D₃ 仅改变 AB 面倾斜而对 AC 面无影响；蓝色虚线 D₁D₃ 平行于 AC 面，故调节 D₂ 仅改变 AC 面倾斜。",
      "切记：此时望远镜仰角顶丝已锁定，只能调节载物台上的 D₃（看 AB 面）和 D₂（看 AC 面）螺钉！",
      "依次切换观察 AB 面与 AC 面，分别将两面绿十字调至上方交点重合。"
    ],
    q: "按标准方位放好三棱镜后，当望远镜对准 AB 面观察反射绿十字时，应调节哪个螺钉且不破坏 AC 面倾斜？",
    choices: ["D₃ 螺钉", "D₂ 螺钉", "望远镜仰角顶丝"],
    answer: 0,
    hint: "D₁–D₂ 连线平行于 AB 面，因此绕 D₁–D₂ 转动（调节 D₃）对 AC 面没有影响。"
  },
  {
    title: "1' 角游标读数与跨零点计算",
    page: 50,
    ref: "3.4 角游标的读数方法（PPT 第 13、15、18 页）",
    steps: [
      "分光计主刻度盘每小格为 30'（0.5°），角游标共 30 格对应主盘 29 格，因此读数精度（分度值）为 1'。",
      "读数规则：总读数 = 游标 0 刻线左侧最近的主盘整度/半度值 + 游标上与主盘对齐那条刻线的格数 × 1'。",
      "例如 PPT 第 13 页示例：0 刻线在 22°30' 之后，游标第 9 格对齐主盘刻线，总读数为 22°39'。",
      "点击「跨零点演示」观察：若转动望远镜时经过了 0°/360° 零点，需用 360° − |θ − θ'| 求实际补角 φ。"
    ],
    q: "某次测量测得补角平均值 φ̄ = 120° 1'，则三棱镜顶角 Ā = 180° − φ̄ = 59° ___'？（填入分的整数值）",
    answer: "59",
    hint: "注意 1° = 60'，180° 0' − 120° 1' = 179° 60' − 120° 1' = 59° 59'。"
  }
];

const profile = JSON.parse(sessionStorage.getItem("newton-login") || "null");
const suffix = profile ? ":" + profile.number : ":guest";
const draftKey = "spectrometer-class-draft-v1" + suffix;
const measurementKey = mode => "spectrometer-measure-v1-" + mode + suffix;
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

// Sim states
let simFocus = 0, simEyeShake = false, simFace = 1, simAlpha = 1.6, simBeta = -2.2;
let simPrismFace = "AB", simD3 = 2.0, simD2 = -1.8, simShowOrth = true;
let simVernierMin = 22 * 60 + 39, simZeroCross = false;

function rebuildSimTools() {
  by("simTools")?.remove();
  const bar = el("div"); bar.id = "simTools"; bar.className = "sim-tool-row";

  if (lesson === 0) {
    const fLbl = el("label", "物镜离焦 ");
    const fRng = el("input"); fRng.type = "range"; fRng.min = "-10"; fRng.max = "10"; fRng.step = "0.5"; fRng.value = String(simFocus);
    const fVal = el("span", simFocus.toFixed(1));
    fRng.oninput = () => { simFocus = Number(fRng.value); fVal.textContent = simFocus.toFixed(1); draw(); };
    fLbl.append(fRng, fVal);

    const shLbl = el("label");
    const shChk = el("input"); shChk.type = "checkbox"; shChk.checked = simEyeShake;
    shChk.onchange = () => { simEyeShake = shChk.checked; draw(); };
    shLbl.append(shChk, "左右晃头(验视差)");

    const flipBtn = action(`旋转180° (当前第${simFace}面)`, () => {
      simFace = simFace === 1 ? 2 : 1;
      flipBtn.textContent = `旋转180° (当前第${simFace}面)`;
      draw();
    });

    const aLbl = el("label", "望远镜顶丝 α ");
    const aRng = el("input"); aRng.type = "range"; aRng.min = "-4"; aRng.max = "4"; aRng.step = "0.2"; aRng.value = String(simAlpha);
    aRng.oninput = () => { simAlpha = Number(aRng.value); draw(); };
    aLbl.append(aRng);

    const bLbl = el("label", "平台顶丝 β ");
    const bRng = el("input"); bRng.type = "range"; bRng.min = "-4"; bRng.max = "4"; bRng.step = "0.2"; bRng.value = String(simBeta);
    bRng.oninput = () => { simBeta = Number(bRng.value); draw(); };
    bLbl.append(bRng);

    const halfBtn = action("一键执行各调 1/2", () => {
      const effB = simFace === 1 ? simBeta : -simBeta;
      const err = simAlpha + effB; // each adjusts half of total misalignment
      simBeta = simFace === 1 ? simBeta - err * 0.5 : simBeta + err * 0.5;
      simAlpha = simAlpha - err * 0.5;
      simFocus = 0;
      fRng.value = "0"; fVal.textContent = "0.0";
      aRng.value = String(simAlpha);
      bRng.value = String(simBeta);
      draw();
    });

    const rstBtn = action("重置偏差", () => {
      simAlpha = 1.6; simBeta = -2.2; simFocus = 3.0; simFace = 1;
      fRng.value = "3"; fVal.textContent = "3.0";
      aRng.value = "1.6"; bRng.value = "-2.2";
      flipBtn.textContent = "旋转180° (当前第1面)";
      draw();
    });

    bar.append(fLbl, shLbl, flipBtn, aLbl, bLbl, halfBtn, rstBtn);
  } else if (lesson === 1) {
    const abBtn = action("观察 AB 面", () => {
      simPrismFace = "AB";
      abBtn.setAttribute("aria-pressed", "true");
      acBtn.setAttribute("aria-pressed", "false");
      draw();
    });
    abBtn.setAttribute("aria-pressed", String(simPrismFace === "AB"));
    const acBtn = action("观察 AC 面", () => {
      simPrismFace = "AC";
      abBtn.setAttribute("aria-pressed", "false");
      acBtn.setAttribute("aria-pressed", "true");
      draw();
    });
    acBtn.setAttribute("aria-pressed", String(simPrismFace === "AC"));

    const d3Lbl = el("label", "螺钉 D₃(调AB) ");
    const d3Rng = el("input"); d3Rng.type = "range"; d3Rng.min = "-4"; d3Rng.max = "4"; d3Rng.step = "0.2"; d3Rng.value = String(simD3);
    d3Rng.oninput = () => { simD3 = Number(d3Rng.value); draw(); };
    d3Lbl.append(d3Rng);

    const d2Lbl = el("label", "螺钉 D₂(调AC) ");
    const d2Rng = el("input"); d2Rng.type = "range"; d2Rng.min = "-4"; d2Rng.max = "4"; d2Rng.step = "0.2"; d2Rng.value = String(simD2);
    d2Rng.oninput = () => { simD2 = Number(d2Rng.value); draw(); };
    d2Lbl.append(d2Rng);

    const orthLbl = el("label");
    const orthChk = el("input"); orthChk.type = "checkbox"; orthChk.checked = simShowOrth;
    orthChk.onchange = () => { simShowOrth = orthChk.checked; draw(); };
    orthLbl.append(orthChk, "显示正交连线");

    const rstBtn = action("重置偏斜", () => {
      simD3 = 2.0; simD2 = -1.8;
      d3Rng.value = "2"; d2Rng.value = "-1.8";
      draw();
    });

    bar.append(abBtn, acBtn, d3Lbl, d2Lbl, orthLbl, rstBtn);
  } else {
    const presets = [
      ["22°39' (PPT示例)", 22 * 60 + 39, false],
      ["330°3' (表7-1)", 330 * 60 + 3, false],
      ["209°59'", 209 * 60 + 59, false],
      ["跨零点演示", 350 * 60 + 12, true]
    ];
    const angLbl = el("label", "细调游标 ");
    const angRng = el("input"); angRng.type = "range"; angRng.min = "0"; angRng.max = "60"; angRng.step = "1"; angRng.value = String(simVernierMin % 60);
    const baseBaseDeg = () => Math.floor(simVernierMin / 60) * 60;
    angRng.oninput = () => {
      simVernierMin = baseBaseDeg() + Number(angRng.value);
      draw();
    };
    angLbl.append(angRng);

    presets.forEach(([txt, mins, zc]) => {
      bar.append(action(txt, () => {
        simVernierMin = mins; simZeroCross = zc;
        angRng.value = String(mins % 60);
        draw();
      }));
    });
    bar.append(angLbl);
  }

  canvas.after(bar);
}

function draw() {
  by("timeline").value = String(progress);
  const t = progress / 100;
  if (lesson === 0) drawAbbeHalfSim(ctx, t, { focusOffset: simFocus, eyeShake: simEyeShake, face: simFace, alpha: simAlpha, beta: simBeta });
  else if (lesson === 1) drawPrismLevelSim(ctx, t, { activeFace: simPrismFace, d3: simD3, d2: simD2, showOrth: simShowOrth });
  else drawVernierReadSim(ctx, t, { totalMin: simVernierMin, zeroCross: simZeroCross });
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
    ok = Number.isFinite(num) && Math.abs(num - Number(unit.answer)) < 1e-6;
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
    const lbl = el("label", "分值（'） ");
    const inp = el("input"); inp.type = "number"; inp.step = "1"; inp.required = true; inp.placeholder = "例如 59";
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

// ---------- Interactive sketch pad ----------
const drawing = el("section"); drawing.className = "card";
drawing.append(el("h3", "画出阿贝式自准直望远镜光路图或三棱镜测顶角光路图"), el("p", "标出目镜、分划板、上方交点与透光小十字、物镜、平面反射镜（或三棱镜主截面 ABC、法线方向 θ/θ' 及顶角 A 与补角 φ）。可用鼠标、触控笔或手指绘制，也可直接上传手绘图照片。"));
const pad = el("canvas"); pad.width = 880; pad.height = 300; pad.className = "sketch-pad"; pad.setAttribute("aria-label", "分光计原理光路图绘图区");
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
  if (!confirm("确定清空光路图？")) return;
  rememberSketch(); resizePad(880, 300); whiteBackground(); sketchFormat = "image/png"; draft.sketch = ""; save();
}));
const photoPicker = el("input"); photoPicker.type = "file"; photoPicker.accept = "image/jpeg,image/png,image/webp"; photoPicker.hidden = true;
const uploadLbl = action("上传光路手绘图", () => photoPicker.click());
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

function fmtRowDms(r, dKey, mKey) {
  if (!r || (r[dKey] === "" && r[mKey] === "")) return "";
  return `${r[dKey] || "0"}° ${r[mKey] || "0"}'`;
}

function buildSpectrometerReportTable(m, blank = false) {
  const st = (!blank && m) ? spectrometerStats(m) : null;
  const table = el("table"); table.className = "lab7-table";
  const thead = table.createTHead();
  const h1 = thead.insertRow();
  const thC = el("th", "测量内容"); thC.rowSpan = 2; thC.colSpan = 2; h1.append(thC);
  const thAB = el("th", "AB 面的法线方向 θ"); thAB.colSpan = 2; h1.append(thAB);
  const thAC = el("th", "AC 面的法线方向 θ'"); thAC.colSpan = 2; h1.append(thAC);
  const thPhi = el("th", "A 的补角 φ"); thPhi.colSpan = 3; h1.append(thPhi);

  const h2 = thead.insertRow();
  ["游标 I", "游标 II", "游标 I", "游标 II", "φⅠ", "φⅡ", "φ = (φⅠ+φⅡ)/2"].forEach(t => h2.append(el("th", t)));

  const body = table.createTBody();
  for (let i = 0; i < RUN_COUNT; i++) {
    const tr = body.insertRow();
    if (i === 0) {
      const side = el("th", "测量次数"); side.rowSpan = RUN_COUNT; side.className = "row-label"; tr.append(side);
    }
    const idxTh = el("th", String(i + 1)); idxTh.className = "row-label"; tr.append(idxTh);
    const raw = (!blank && m?.rows?.[i]) ? m.rows[i] : null;
    const sr = st?.rows[i];
    [
      raw ? fmtRowDms(raw, "t1d", "t1m") : "",
      raw ? fmtRowDms(raw, "t2d", "t2m") : "",
      raw ? fmtRowDms(raw, "p1d", "p1m") : "",
      raw ? fmtRowDms(raw, "p2d", "p2m") : "",
      sr?.valid1 ? formatDms(sr.phi1Min, 0) : "",
      sr?.valid2 ? formatDms(sr.phi2Min, 0) : "",
      sr?.valid ? formatDms(sr.phiMin, sr.phiMin % 1 === 0 ? 0 : 1) : ""
    ].forEach((val, idx) => {
      const td = tr.insertCell();
      td.textContent = val;
      if (idx >= 4) td.className = "computed";
    });
  }
  const foot = body.insertRow(); foot.className = "summary-row";
  const fl = el("th", "平均值"); fl.colSpan = 2; foot.append(fl);
  for (let k = 0; k < 6; k++) {
    const td = foot.insertCell(); td.className = "diag-dash"; td.textContent = "—";
  }
  const fVal = foot.insertCell(); fVal.className = "computed";
  fVal.textContent = (!blank && st && st.count > 0) ? st.phiRoundText : "";
  return table;
}

function rawDataSheet() {
  const sheet = el("section"); sheet.className = "raw-sheet";
  sheet.append(el("h1", "物理实验原始数据记录"), el("p", "实验七　分光计的调节和使用"));
  const info = el("div"); info.className = "sheet-info";
  for (const name of ["实验项目名称", "仪器组号", "实验日期", "专业", "学号", "姓名", "三棱镜编号"]) {
    const field = el("span", name); field.append(el("i")); info.append(field);
  }
  const space = el("div"); space.className = "handwriting-space";
  sheet.append(
    info,
    el("h2", "表 7-1　用自准直法测三棱镜的顶角（(Δ_φ)_B = Δ_仪 = 1'）"),
    buildSpectrometerReportTable(null, true),
    el("h2", "数据处理与结果记录（物理量应标注单位，记录原始数据不要用铅笔，注意有效位数）"),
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
    instrument: "", prismId: "", major: "", labDate: "", procedurePlan: "", work: "", note: "",
    rows: Array.from({ length: RUN_COUNT }, () => emptyLab7Row())
  };
  return {
    format: "spectrometer-report-1",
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
  paper.append(el("h1", "大学物理实验报告"), el("h2", "实验七　分光计的调节和使用"));
  renderIdentity(paper, report);
  paper.append(el("p", "专业　" + (m.major || "________") + "　　 实验日期　" + (m.labDate || "________") + "　　 仪器组号　" + (m.instrument || "________") + "　　 三棱镜编号　" + (m.prismId || "________")));
  for (const i of [0, 1, 3, 2]) {
    renderResponses(paper, report, i);
    if (i === 3) renderSketch(paper, report.sketch);
  }
  renderResponses(paper, report, 4);
  lessons.forEach((unit, i) => paper.append(el("p", unit.title + " · 自测　" + (report.attempts[i]?.at(-1)?.value ?? "尚未作答"))));
  const hasAny = (m.rows || []).some(r => r && Object.values(r).some(Boolean));
  if (hasAny) {
    paper.append(el("h2", "表 7-1　用自准直法测三棱镜的顶角"), buildSpectrometerReportTable(m, false));
    const chart = el("div"); drawSpectrometerPlot(chart, m); paper.append(chart);
    const { lines } = spectrometerSummary(m);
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
    download(report, report.student + "-分光计实验报告-v" + report.version + ".json");
    draft.version = report.version; save();
    by("submitStatus").textContent = "已生成第 " + report.version + " 版作业，请通过课程约定渠道发给教师。";
  } catch (e) { by("submitStatus").textContent = e.message; }
};

function validReport(r) {
  return r?.format === "spectrometer-report-1" && typeof r.id === "string" && Number.isInteger(r.version) && r.version > 0
    && typeof r.student === "string" && typeof r.discussion === "string"
    && Array.isArray(r.measurement?.rows) && r.measurement.rows.length === RUN_COUNT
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
    if (!validReport(r)) throw Error("请选择学生导出的分光计实验报告。");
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
    writeText(panel, "h3", "表 7-1 · 用自准直法测三棱镜的顶角");
    const w1 = el("div"); w1.className = "scroll"; w1.append(buildSpectrometerReportTable(r.measurement, false)); panel.append(w1);
    writeText(panel, "h3", "双游标补角与顶角不确定度汇总");
    const chart = el("div"); panel.append(chart); drawSpectrometerPlot(chart, r.measurement);
    const { lines } = spectrometerSummary(r.measurement);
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
  const review = { format: "spectrometer-review-1", id: incoming.id, version: incoming.version, student: incoming.student, score: +score.value, comment, target: by("target").value, decision: by("decision").value };
  download(review, incoming.student + "-分光计实验教师批改-v" + incoming.version + ".json");
  by("teacherMessage").textContent = "批改文件已生成，可以发回学生。";
};
function showReview(r) { by("returned").textContent = "第 " + r.version + " 版 · " + r.decision + " · " + r.score + " 分　" + r.target + "：" + r.comment; }
if (draft.review) showReview(draft.review);
by("receive").onchange = async e => {
  try {
    const r = await loadFile(e.target);
    if (r.format !== "spectrometer-review-1" || r.id !== draft.id || typeof r.comment !== "string" || !Number.isInteger(r.version) || r.version > draft.version)
      throw Error("该文件与当前浏览器中的作业不匹配。请在生成作业的浏览器中打开对应批改文件。");
    draft.review = r; save(); showReview(r);
  } catch (err) { by("returned").textContent = err.message; }
};
by("materialText").value = draft.materialText || "";
by("materialText").oninput = () => { draft.materialText = by("materialText").value; save(); };
by("exportLesson").onclick = () => {
  if (!draft.material) { by("packStatus").textContent = "请先添加一张教学图。"; return; }
  download({ format: "spectrometer-lesson-1", image: draft.material, text: draft.materialText || "" }, "分光计实验-补充教学图.json");
  by("packStatus").textContent = "教学包已导出，可发给学生在此打开。";
};
by("importLesson").onchange = async e => {
  try {
    const pack = await loadFile(e.target);
    if (pack.format !== "spectrometer-lesson-1" || typeof pack.text !== "string" || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(pack.image))
      throw Error("请选择教师导出的图文教学包。");
    draft.material = pack.image; draft.materialText = pack.text; by("materialText").value = pack.text;
    displayPhoto("material", pack.image); save(); by("packStatus").textContent = "已载入老师的教学图片和观察任务。";
  } catch (err) { by("packStatus").textContent = err.message; }
};

// ---------- Journey & Routing ----------
const stageNames = ["实验目的", "实验仪器", "实验步骤与注意事项", "实验原理", "仿真与自测", "实测记录（表7-1）", "导出实验报告", "扩展"];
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
  const hint = stage === 5 ? "请在「数据处理与核对」填写 φ̄、Ā、S_φ 与 Δ_A（可用实测或模拟数据）。" : "";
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
  const format = "spectrometer-draft-backup-1";
  const status = by("draftStatus");
  const picker = by("draftFile");
  const noticeKey = "spectrometer-restored:" + profile.number;
  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const isText = v => typeof v === "string";
  const isHistory = list => Array.isArray(list) && list.every(it => isObject(it) && isText(it.value) && typeof it.ok === "boolean");
  const indexedValues = (v, check) => v == null || ((isObject(v) || Array.isArray(v)) && Object.entries(v).every(([k, it]) => /^\d+$/.test(k) && (it === null || check(it))));
  const validMeas = m => m === null || (isObject(m) && Array.isArray(m.rows) && m.rows.length === RUN_COUNT);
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
      download(backup, profile.number + "-分光计实验草稿-" + savedAt.replace(/[:.]/g, "-") + ".json");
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
initLab7Measurement();
select(0);
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", route);
route();
