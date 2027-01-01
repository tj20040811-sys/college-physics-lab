"use strict";
const by = id => document.getElementById(id);
const prepPanels = [...document.querySelectorAll("[data-panel]")];
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
const action = (text, fn) => { const button = el("button", text); button.onclick = fn; return button; };
function writeText(parent, tag, text) { const n = el(tag, text); parent.append(n); return n; }

const lessons = [
  {
    title: "QJ23 单臂电桥调平衡与反向区间逐次逼近",
    page: 27,
    ref: "惠斯通电桥原理与操作（PPT 第 5–7、11 页）",
    steps: [
      "第 1 步 · 粗测与选倍率：先用万用表欧姆档粗测待测电阻，据此选定倍率 C = R₁/R₂ 使比较臂 R₀ 的 ×1000 位不为零。",
      "第 2 步 · 调零与最小灵敏度：检流计拨至“内接”并机械调零，灵敏度旋钮置最小，防止初次接通时指针剧烈过载。",
      "第 3 步 · 反向区间逐次逼近：一手按住 B，一手跃按 G。例如 R₀=3000 左偏、4000 右偏，说明平衡点必在 3000–4000 之间，由高位向低位逐级缩小。",
      "第 4 步 · 精确平衡读数：接近平衡时逐步提高灵敏度并微调 ×10、×1 旋钮，使跃按 G 时检流计指针稳定指零。"
    ],
    q: "粗测某待测电阻约 240 Ω，为使 QJ23a 四位比较臂 R₀ 读出满 4 位有效数字，应选择哪个倍率 C = R₁/R₂？",
    choices: ["C = 1（R₀ ≈ 240 Ω）", "C = 0.1（R₀ ≈ 2400 Ω）", "C = 0.01（R₀ ≈ 24000 Ω，超出量程）"],
    answer: 1,
    hint: "比较臂 R₀ 最大为 11110 Ω（四位十进旋钮），应使 1000 ≤ R₀ ≤ 9999。"
  },
  {
    title: "电桥灵敏度 s 与不确定度分解",
    page: 28,
    ref: "单臂电桥灵敏度与误差（PPT 第 5、8–9 页）",
    steps: [
      "第 1 步 · 在平衡位置附近测量：保持检流计灵敏度与倍率不变，微调比较臂 R₀ 改变 ΔR₀。",
      "第 2 步 · 记录稳定偏格 Δn：通常使检流计指针稳定偏离零位 Δn = 5.0 格，记录对应的 ΔR₀。",
      "第 3 步 · 计算灵敏度 s：代入 s = Δn / (ΔR₀ / R₀)。灵敏度越高，说明相对阻值微变引起的偏格越明显。",
      "第 4 步 · 合成不确定度：ΔRₓ = Rₓ·a% + Rₓ·0.2/s，其中 0.2 格为人眼最小分辨极限。"
    ],
    q: "若 R₀ = 2402 Ω 平衡，增大 ΔR₀ = 12 Ω 时检流计偏离 Δn = 5.0 格，电桥灵敏度 s 约为多少？",
    answer: "1001",
    hint: "代入 s = 5.0 / (12 / 2402) ≈ 1000.8。"
  },
  {
    title: "开尔文四端钮接入与 QJ44 双臂电桥",
    page: 29,
    ref: "双臂电桥原理与操作（PPT 第 13–22 页）",
    steps: [
      "第 1 步 · 低值电阻的痛点：当 Rₓ < 1 Ω 时，导线与接触附加电阻（10⁻⁴–10⁻² Ω）与待测电阻相当，二端接法误差极大。",
      "第 2 步 · 四端钮分离电流与电位端：外侧 C₁、C₂ 接电流回路（把 r₁、r₂ 移出被测段），内侧 P₁、P₂ 接高阻比率臂（忽略 r₁'、r₂'）。",
      "第 3 步 · 同步比率臂条件：满足 R₁/R₂ = R₃/R₄ 后，跨线电阻 r 项归零，平衡式简化为 Rₓ = (R₁/R₂)·R₀。",
      "第 4 步 · QJ44 读数与不确定度：R̄ₓ = C×(粗调 + 细调)，ΔRₓ = a% × R_max；注意 B、G 按钮严禁锁住！"
    ],
    q: "切换上方模拟器的接线方式对比可知：对于阻值约 0.0023 Ω 的铜棒，应采用哪种接线方式才能消除接触电阻 r₁、r₂ 的影响？",
    choices: ["二端接入法（简单省导线）", "四端钮接入法（外侧 C₁、C₂，内侧 P₁、P₂）", "把两根导线并在一起接两端"],
    answer: 1,
    hint: "只有四端钮接入配合双比率臂才能将 r₁、r₂ 转移出待测段 Rₓ。"
  }
];

const profile = JSON.parse(sessionStorage.getItem("newton-login") || "null");
const suffix = profile ? ":" + profile.number : ":guest";
const draftKey = "bridge-class-draft-v1" + suffix;
const measurementKey = mode => "bridge-measure-v1-" + mode + suffix;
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
const simOpts = {
  rxTarget: 240.2, mult: 0.1, r0: 2402,
  dR0: 12, sensGain: 1.0, aClass: 0.2,
  wiring: "four", rLead: 0.005
};

function rebuildSimTools() {
  by("simTools")?.remove();
  const bar = el("div"); bar.id = "simTools"; bar.className = "sim-tool-row";
  if (lesson === 0) {
    const mLbl = el("label", "倍率 C：");
    const sel = document.createElement("select");
    [["0.01", "×0.01"], ["0.1", "×0.1（推荐）"], ["1", "×1"], ["10", "×10"]].forEach(([v, txt]) => {
      const o = el("option", txt); o.value = v;
      if (Number(v) === simOpts.mult) o.selected = true;
      sel.append(o);
    });
    sel.onchange = () => {
      stop(); simOpts.mult = Number(sel.value);
      simOpts.r0 = Math.min(9999, Math.max(100, Math.round(simOpts.rxTarget / simOpts.mult)));
      rRange.value = String(Math.max(1800, Math.min(3000, simOpts.r0)));
      rVal.textContent = `${simOpts.r0} Ω`;
      draw();
    };
    mLbl.append(sel);

    const rLbl = el("label", "调节 R₀：");
    const rRange = el("input"); rRange.type = "range"; rRange.min = "2000"; rRange.max = "2800"; rRange.step = "2"; rRange.value = String(simOpts.r0);
    const rVal = el("span", `${simOpts.r0} Ω`);
    rRange.oninput = () => {
      stop(); simOpts.r0 = Number(rRange.value); rVal.textContent = `${simOpts.r0} Ω`; draw();
    };
    rLbl.append(rRange, rVal);
    bar.append(mLbl, rLbl);
  } else if (lesson === 1) {
    const dLbl = el("label", "微调 ΔR₀：");
    const dRange = el("input"); dRange.type = "range"; dRange.min = "2"; dRange.max = "30"; dRange.step = "1"; dRange.value = String(simOpts.dR0);
    const dVal = el("span", `${simOpts.dR0} Ω`);
    dRange.oninput = () => {
      stop(); simOpts.dR0 = Number(dRange.value); dVal.textContent = `${simOpts.dR0} Ω`; draw();
    };
    dLbl.append(dRange, dVal);

    const gLbl = el("label", "灵敏度档位：");
    const gRange = el("input"); gRange.type = "range"; gRange.min = "0.4"; gRange.max = "2.2"; gRange.step = "0.1"; gRange.value = String(simOpts.sensGain);
    const gVal = el("span", `${simOpts.sensGain.toFixed(1)}×`);
    gRange.oninput = () => {
      stop(); simOpts.sensGain = Number(gRange.value); gVal.textContent = `${simOpts.sensGain.toFixed(1)}×`; draw();
    };
    gLbl.append(gRange, gVal);
    bar.append(dLbl, gLbl);
  } else {
    const btnWrap = el("div"); btnWrap.style.display = "flex"; btnWrap.style.gap = "6px";
    [["two", "二端接入（有附加电阻误差）"], ["four", "开尔文四端钮接入"]].forEach(([key, txt]) => {
      const b = action(txt, () => {
        simOpts.wiring = key;
        [...btnWrap.children].forEach(c => c.setAttribute("aria-pressed", String(c === b)));
        draw();
      });
      b.setAttribute("aria-pressed", String(simOpts.wiring === key));
      btnWrap.append(b);
    });
    const lLbl = el("label", "接触/导线电阻 r：");
    const lRange = el("input"); lRange.type = "range"; lRange.min = "0.0005"; lRange.max = "0.015"; lRange.step = "0.0005"; lRange.value = String(simOpts.rLead);
    const lVal = el("span", `${simOpts.rLead.toFixed(4)} Ω`);
    lRange.oninput = () => {
      simOpts.rLead = Number(lRange.value); lVal.textContent = `${simOpts.rLead.toFixed(4)} Ω`; draw();
    };
    lLbl.append(lRange, lVal);
    bar.append(btnWrap, lLbl);
  }
  canvas.after(bar);
}

function draw() {
  by("timeline").value = String(progress);
  const t = progress / 100;
  if (lesson === 0) {
    if (timer) {
      const osc = Math.round(Math.sin(t * Math.PI * 3.5) * (1 - t) * 400);
      simOpts.mult = 0.1;
      simOpts.r0 = Math.max(0, Math.round(2402 + osc));
    }
    drawWheatstoneSim(ctx, t, simOpts);
  } else if (lesson === 1) {
    if (timer) {
      simOpts.dR0 = Math.round(4 + t * 18);
    }
    drawSensitivitySim(ctx, t, simOpts);
  } else {
    drawKelvinSim(ctx, t, simOpts);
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
    ok = Number.isFinite(num) && Math.abs(num - Number(unit.answer)) <= 20;
  }
  draft.attempts[lesson].push({ value: String(value), ok });
  save();
  by("feedback").textContent = ok ? "判断正确。" + unit.steps.at(-1) : "再核对一次。" + unit.hint;
}

function select(i) {
  stop();
  lesson = i;
  progress = i === 0 ? 100 : 50;
  if (i === 0) { simOpts.mult = 0.1; simOpts.r0 = 2402; }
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
    const lbl = el("label", "s = ");
    const inp = el("input"); inp.type = "number"; inp.step = "0.1"; inp.required = true; inp.placeholder = "例如 1001";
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
  if (lesson === 0) simOpts.r0 = Math.round(2402 + (progress / 100 - 1) * 400);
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
    progress = Math.min(100, progress + ((now - last) / 6000) * 100);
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

// ---------- Interactive sketch pad (Bridge circuit diagram) ----------
const drawing = el("section"); drawing.className = "card";
drawing.append(el("h3", "画出惠斯通电桥与开尔文电桥电路原理图"), el("p", "标出惠斯通电桥四个桥臂（R₁、R₂、R₀、Rₓ）、检流计 G、开关 B/G，以及开尔文四端钮（C₁、C₂、P₁、P₂）接线位置。可用鼠标、触控笔或手指绘制，也可直接上传手绘图照片。"));
const pad = el("canvas"); pad.width = 880; pad.height = 300; pad.className = "sketch-pad"; pad.setAttribute("aria-label", "电桥电路图绘图区");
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
  if (!confirm("确定清空电路原理图？")) return;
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

function buildWheatstoneReportTable(m) {
  const st = m ? bridgeStats(m) : null;
  const table = el("table"); table.className = "lab4-table compact";
  const head = table.createTHead().insertRow();
  ["待测电阻", "粗测/Ω", "C=R₁/R₂", "R₀/Ω", "ΔR₀/Ω", "Δn/格", "s", "Rₓ/Ω", "ΔRₓ/Ω", "Rₓ±ΔRₓ/Ω"].forEach(h => head.append(el("th", h)));
  const body = table.createTBody();
  WHEATSTONE_ROWS.forEach((meta, i) => {
    const r = body.insertRow();
    const raw = m?.wheatstone?.[i] || {};
    const w = st?.wheatstone?.[i];
    const th = el("th", meta.label); r.append(th);
    const vals = m ? [
      raw.rough || "", raw.C || "", raw.R0 || "", raw.dR0 || "", raw.dn || "",
      Number.isFinite(w.s) ? w.s.toFixed(1) : "",
      Number.isFinite(w.rx) ? formatResistanceValue(w.rx) : "",
      w.uncRounded ? w.uncRounded.text : "",
      w.resultText !== "—" ? w.resultText : ""
    ] : ["", "", "", "", "", "", "", "", ""];
    vals.forEach(v => r.insertCell().textContent = v);
  });
  return table;
}

function buildKelvinReportTable(m) {
  const st = m ? bridgeStats(m) : null;
  const table = el("table"); table.className = "lab4-table compact";
  const head = table.createTHead().insertRow();
  ["倍率 C", "粗调值/Ω", "细调值/Ω", "总电阻 R̄ₓ/Ω", "等级 a / Rmax", "ΔRₓ/Ω"].forEach(h => head.append(el("th", h)));
  const r = table.createTBody().insertRow();
  const vals = m ? [
    m.kelvin?.C || "", m.kelvin?.coarse || "", m.kelvin?.fine || "",
    Number.isFinite(st.kelvin.rx) ? st.kelvin.rx.toFixed(6) : "",
    `${st.kelvin.a} / ${st.kelvin.rMax} Ω`,
    st.kelvin.uncRounded.text
  ] : ["", "", "", "", "", ""];
  vals.forEach(v => r.insertCell().textContent = v);
  return table;
}

function buildRodReportTable(m) {
  const st = m ? bridgeStats(m) : null;
  const table = el("table"); table.className = "lab4-table compact";
  const head = table.createTHead().insertRow();
  head.append(el("th", "测量次数"));
  for (let i = 1; i <= D_SAMPLE_COUNT; i++) head.append(el("th", String(i)));
  head.append(el("th", "平均值"));
  const body = table.createTBody();
  const r1 = body.insertRow(); r1.append(el("th", "读数 d'ᵢ/mm"));
  for (let i = 0; i < D_SAMPLE_COUNT; i++) r1.insertCell().textContent = m?.rod?.dRaw?.[i] || "";
  r1.insertCell().textContent = m && st.rod.n ? st.rod.rawMean.toFixed(3) : "";
  const r2 = body.insertRow(); r2.append(el("th", "修正 dᵢ/mm"));
  for (let i = 0; i < D_SAMPLE_COUNT; i++) {
    const raw = m ? parseNum(m.rod?.dRaw?.[i]) : NaN;
    r2.insertCell().textContent = m && Number.isFinite(raw) ? (raw - st.rod.d0Mm).toFixed(3) : "";
  }
  r2.insertCell().textContent = m && st.rod.n ? st.rod.mean.toFixed(3) : "";
  return table;
}

function rawDataSheet() {
  const sheet = el("section"); sheet.className = "raw-sheet";
  sheet.append(el("h1", "物理实验原始数据记录"), el("p", "实验四　惠斯通电桥测中值电阻和开尔文电桥测低值电阻"));
  const info = el("div"); info.className = "sheet-info";
  for (const name of ["实验项目名称", "实验日期", "仪器组号", "专业", "学号", "姓名"]) {
    const field = el("span", name); field.append(el("i")); info.append(field);
  }
  const space = el("div"); space.className = "handwriting-space";
  sheet.append(
    info,
    el("h2", "表 4-1　惠斯通电桥测中值电阻"),
    buildWheatstoneReportTable(),
    el("h2", "表 4-2　开尔文电桥测低值电阻"),
    buildKelvinReportTable(),
    el("h2", "表 4-3　测量金属棒的直径（零点值 d₀ = ______ mm，长度 l = ______ mm）"),
    buildRodReportTable(),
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
    wheatstone: WHEATSTONE_ROWS.map((_, idx) => ({ rough: "", C: ["0.1", "1", "10"][idx], a: "0.2", R0: "", dR0: "", dn: "" })),
    kelvin: { C: "0.1", coarse: "", fine: "" },
    rod: { dZeroMm: "0.000", lMm: "", dRaw: Array(D_SAMPLE_COUNT).fill("") }
  };
  return {
    format: "bridge-report-1",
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
  paper.append(el("h1", "大学物理实验报告"), el("h2", "实验四　惠斯通电桥测中值电阻和开尔文电桥测低值电阻"));
  renderIdentity(paper, report);
  paper.append(el("p", "专业　" + (m.major || "________") + "　　 实验日期　" + (m.labDate || "________") + "　　 仪器组号　" + (m.instrument || "________")));
  for (const i of [0, 1, 3, 2]) {
    renderResponses(paper, report, i);
    if (i === 3) renderSketch(paper, report.sketch);
  }
  renderResponses(paper, report, 4);
  lessons.forEach((unit, i) => paper.append(el("p", unit.title + " · 自测　" + (report.attempts[i]?.at(-1)?.value ?? "尚未作答"))));
  const hasAny = m.wheatstone?.some(w => w.R0) || m.kelvin?.coarse || m.rod?.dRaw?.some(Boolean);
  if (hasAny) {
    paper.append(
      el("h2", "表 4-1　惠斯通电桥测中值电阻"),
      buildWheatstoneReportTable(m),
      el("h2", "表 4-2　开尔文电桥测低值电阻"),
      buildKelvinReportTable(m),
      el("h2", `表 4-3　测量金属棒的直径（零点值 d₀ = ${m.rod?.dZeroMm || "0.000"} mm，长度 l = ${m.rod?.lMm || "—"} mm）`),
      buildRodReportTable(m)
    );
    const chart = el("div"); drawBridgePlot(chart, m); paper.append(chart);
    const { lines } = bridgeSummary(m);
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
    download(report, report.student + "-电桥实验报告-v" + report.version + ".json");
    draft.version = report.version; save();
    by("submitStatus").textContent = "已生成第 " + report.version + " 版作业，请通过课程约定渠道发给教师。";
  } catch (e) { by("submitStatus").textContent = e.message; }
};

function validReport(r) {
  return r?.format === "bridge-report-1" && typeof r.id === "string" && Number.isInteger(r.version) && r.version > 0
    && typeof r.student === "string" && typeof r.discussion === "string"
    && Array.isArray(r.measurement?.wheatstone) && r.measurement.wheatstone.length === 3
    && r.measurement?.kelvin && Array.isArray(r.measurement?.rod?.dRaw) && r.measurement.rod.dRaw.length === D_SAMPLE_COUNT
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
    if (!validReport(r)) throw Error("请选择学生导出的电桥实验报告。");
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
    writeText(panel, "h3", "表 4-1 · 惠斯通电桥测中值电阻");
    const w1 = el("div"); w1.className = "scroll"; w1.append(buildWheatstoneReportTable(r.measurement)); panel.append(w1);
    writeText(panel, "h3", "表 4-2 · 开尔文电桥测低值电阻");
    const w2 = el("div"); w2.className = "scroll"; w2.append(buildKelvinReportTable(r.measurement)); panel.append(w2);
    writeText(panel, "h3", "表 4-3 · 测量金属棒的直径");
    const w3 = el("div"); w3.className = "scroll"; w3.append(buildRodReportTable(r.measurement)); panel.append(w3);
    writeText(panel, "h3", "数据处理、误差分解与电阻率对照");
    const chart = el("div"); panel.append(chart); drawBridgePlot(chart, r.measurement);
    const { lines } = bridgeSummary(r.measurement);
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
  const review = { format: "bridge-review-1", id: incoming.id, version: incoming.version, student: incoming.student, score: +score.value, comment, target: by("target").value, decision: by("decision").value };
  download(review, incoming.student + "-电桥实验教师批改-v" + incoming.version + ".json");
  by("teacherMessage").textContent = "批改文件已生成，可以发回学生。";
};
function showReview(r) { by("returned").textContent = "第 " + r.version + " 版 · " + r.decision + " · " + r.score + " 分　" + r.target + "：" + r.comment; }
if (draft.review) showReview(draft.review);
by("receive").onchange = async e => {
  try {
    const r = await loadFile(e.target);
    if (r.format !== "bridge-review-1" || r.id !== draft.id || typeof r.comment !== "string" || !Number.isInteger(r.version) || r.version > draft.version)
      throw Error("该文件与当前浏览器中的作业不匹配。请在生成作业的浏览器中打开对应批改文件。");
    draft.review = r; save(); showReview(r);
  } catch (err) { by("returned").textContent = err.message; }
};
by("materialText").value = draft.materialText || "";
by("materialText").oninput = () => { draft.materialText = by("materialText").value; save(); };
by("exportLesson").onclick = () => {
  if (!draft.material) { by("packStatus").textContent = "请先添加一张教学图。"; return; }
  download({ format: "bridge-lesson-1", image: draft.material, text: draft.materialText || "" }, "电桥实验-补充教学图.json");
  by("packStatus").textContent = "教学包已导出，可发给学生在此打开。";
};
by("importLesson").onchange = async e => {
  try {
    const pack = await loadFile(e.target);
    if (pack.format !== "bridge-lesson-1" || typeof pack.text !== "string" || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(pack.image))
      throw Error("请选择教师导出的图文教学包。");
    draft.material = pack.image; draft.materialText = pack.text; by("materialText").value = pack.text;
    displayPhoto("material", pack.image); save(); by("packStatus").textContent = "已载入老师的教学图片和观察任务。";
  } catch (err) { by("packStatus").textContent = err.message; }
};

// ---------- Journey & Routing ----------
const stageNames = ["实验目的", "实验仪器", "实验步骤与注意事项", "实验原理", "仿真与自测", "实测记录（表4-1~4-3）", "导出实验报告", "扩展"];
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
  const hint = stage === 5 ? "请在「数据处理与核对」填写电阻 1 的 R̄ₓ₁、灵敏度 s₁、开尔文 R̄ₓ 与金属棒电阻率 ρ（可用实测或模拟数据）。" : "";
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
  const format = "bridge-draft-backup-1";
  const status = by("draftStatus");
  const picker = by("draftFile");
  const noticeKey = "bridge-restored:" + profile.number;
  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const isText = v => typeof v === "string";
  const isHistory = list => Array.isArray(list) && list.every(it => isObject(it) && isText(it.value) && typeof it.ok === "boolean");
  const indexedValues = (v, check) => v == null || ((isObject(v) || Array.isArray(v)) && Object.entries(v).every(([k, it]) => /^\d+$/.test(k) && (it === null || check(it))));
  const validMeas = m => m === null || (isObject(m) && Array.isArray(m.wheatstone) && m.wheatstone.length === 3 && isObject(m.kelvin) && isObject(m.rod) && Array.isArray(m.rod.dRaw) && m.rod.dRaw.length === D_SAMPLE_COUNT);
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
      download(backup, profile.number + "-电桥实验草稿-" + savedAt.replace(/[:.]/g, "-") + ".json");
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
initLab4Measurement();
select(0);
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", route);
route();
