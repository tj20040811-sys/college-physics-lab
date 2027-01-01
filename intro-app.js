"use strict";
const by = id => document.getElementById(id);
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
const action = (text, fn) => { const button = el("button", text); button.onclick = fn; return button; };
function writeText(parent, tag, text) { const n = el(tag, text); parent.append(n); return n; }

const lessons = [
  {
    title: "有效数字与四舍六入五凑偶",
    ref: "数字修约规则 · P23 第 7 题练习",
    q: "按“四舍六入五凑偶”规则，把 1.799 501 修约为 4 位有效数字，正确写法是？",
    choices: ["1.8", "1.800", "1.799"],
    answer: 1,
    hint: "第 5 位是 5 且后面有非零数字 01，必须进一；连续进位后末尾的两个 0 表示有效位数，不能省！"
  },
  {
    title: "不确定度方差传递与误差分配",
    ref: "间接测量误差合成 · P23 第 8 题单摆模型",
    q: "在单摆公式 g = 4π² l / T² 中，若相对不确定度 Δl/l 与 ΔT/T 相等，哪个量对总不确定度 (Δg/g)² 的贡献更大？",
    choices: ["摆长 l 贡献更大", "周期 T 贡献更大（为摆长的 4 倍）", "两者贡献完全一样"],
    answer: 1,
    hint: "传递公式中周期项是 (2ΔT/T)² = 4(ΔT/T)²，平方后权重是摆长项的 4 倍！"
  }
];

const profile = JSON.parse(sessionStorage.getItem("newton-login") || "null");
const suffix = profile ? ":" + profile.number : ":guest";
const draftKey = "intro-class-draft-v1" + suffix;
const draft = JSON.parse(localStorage.getItem(draftKey) || "null") || {
  id: crypto.randomUUID(),
  version: 0,
  student: "",
  major: "",
  labDate: "",
  attempts: [[], []],
  q3_1: "",
  q3_2: "",
  q7: ["", "", "", ""],
  q8Deriv: "",
  q8RelPct: "",
  q8G: "",
  q8Dg: "",
  q8Work: "",
  figure: "",
  refViewed: false
};
if (profile) {
  draft.student = profile.student;
  draft.identity = { ...draft.identity, number: profile.number };
}
if (!Array.isArray(draft.q7) || draft.q7.length !== 4) draft.q7 = ["", "", "", ""];

function showSaveStatus(ok) {
  const status = by("saveStatus");
  if (status) {
    status.textContent = ok ? "已自动保存 · 本浏览器" : "保存失败，请检查浏览器存储空间";
    status.dataset.state = ok ? "saved" : "error";
  }
}
function save() {
  try { localStorage.setItem(draftKey, JSON.stringify(draft)); showSaveStatus(true); return true; }
  catch { showSaveStatus(false); return false; }
}
function download(data, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------- 互动演示台 ----------
const canvas = by("scene"), ctx = canvas.getContext("2d");
let lesson = 0;
const simOpts = { q7Index: 0, lCm: Q8_DATA.lCm, dlCm: Q8_DATA.dlCm, T: Q8_DATA.T, dT: Q8_DATA.dT };

function rebuildSimTools() {
  by("simTools")?.remove();
  const bar = el("div"); bar.id = "simTools"; bar.className = "sim-tool-row";
  if (lesson === 0) {
    const lbl = el("span", "选择第 7 题示例：");
    bar.append(lbl);
    Q7_ITEMS.forEach((it, idx) => {
      const b = action(`(${idx + 1}) ${it.raw}`, () => {
        simOpts.q7Index = idx;
        [...bar.querySelectorAll("button")].forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        drawSim();
      });
      b.setAttribute("aria-pressed", String(idx === simOpts.q7Index));
      bar.append(b);
    });
  } else {
    const lLbl = el("label", "Δl (cm)：");
    const lRange = el("input"); lRange.type = "range"; lRange.min = "0.005"; lRange.max = "0.300"; lRange.step = "0.005"; lRange.value = String(simOpts.dlCm);
    const lVal = el("span", simOpts.dlCm.toFixed(3));
    lRange.oninput = () => { simOpts.dlCm = Number(lRange.value); lVal.textContent = simOpts.dlCm.toFixed(3); drawSim(); };
    lLbl.append(lRange, lVal);

    const tLbl = el("label", "ΔT (s)：");
    const tRange = el("input"); tRange.type = "range"; tRange.min = "0.0005"; tRange.max = "0.0100"; tRange.step = "0.0005"; tRange.value = String(simOpts.dT);
    const tVal = el("span", simOpts.dT.toFixed(4));
    tRange.oninput = () => { simOpts.dT = Number(tRange.value); tVal.textContent = simOpts.dT.toFixed(4); drawSim(); };
    tLbl.append(tRange, tVal);

    const resetBtn = action("还原 P23 第 8 题数值", () => {
      simOpts.lCm = Q8_DATA.lCm; simOpts.dlCm = Q8_DATA.dlCm; simOpts.T = Q8_DATA.T; simOpts.dT = Q8_DATA.dT;
      lRange.value = String(simOpts.dlCm); lVal.textContent = simOpts.dlCm.toFixed(3);
      tRange.value = String(simOpts.dT); tVal.textContent = simOpts.dT.toFixed(4);
      drawSim();
    });
    bar.append(lLbl, tLbl, resetBtn);
  }
  canvas.after(bar);
}

function drawSim() {
  if (lesson === 0) drawRoundingSim(ctx, simOpts);
  else drawPropagationSim(ctx, simOpts);
}

function selectLesson(i) {
  lesson = i;
  const unit = lessons[i];
  by("number").textContent = `演示 0${i + 1}`;
  by("title").textContent = unit.title;
  by("pageName").textContent = unit.ref;
  by("feedback").textContent = "";

  const list = by("lessons"); list.replaceChildren();
  lessons.forEach((it, idx) => {
    const b = action(`0${idx + 1} · ${it.title}`, () => selectLesson(idx));
    b.setAttribute("aria-current", idx === i ? "true" : "false");
    list.append(b);
  });

  const ans = by("answers"); ans.replaceChildren();
  by("question").textContent = unit.q;
  unit.choices.forEach((choice, idx) => ans.append(action(choice, () => {
    const ok = idx === unit.answer;
    draft.attempts[i].push({ value: String(idx), ok });
    save();
    by("feedback").textContent = ok ? "判断正确！" + unit.hint : "再想一想：" + unit.hint;
  })));
  rebuildSimTools();
  drawSim();
}

const spectrum = document.querySelector(".spectrum");
if (spectrum) {
  spectrum.append(action("暂停演示", e => {
    const paused = spectrum.classList.toggle("paused");
    e.target.textContent = paused ? "继续演示" : "暂停演示";
  }));
}

// ---------- 数学符号快捷输入 ----------
const SYMBOLS = ["Δ", "√", "²", "⁴", "±", "∂", "π", "×", "÷", "≈"];
function attachSymbolBar(targetEl) {
  const bar = el("div"); bar.className = "sym-bar";
  bar.append(el("span", "常用符号："));
  SYMBOLS.forEach(sym => {
    const b = action(sym, () => {
      const start = targetEl.selectionStart ?? targetEl.value.length;
      const end = targetEl.selectionEnd ?? targetEl.value.length;
      const next = targetEl.value.slice(0, start) + sym + targetEl.value.slice(end);
      targetEl.value = next;
      targetEl.focus();
      targetEl.setSelectionRange(start + sym.length, start + sym.length);
      targetEl.dispatchEvent(new Event("input", { bubbles: true }));
    });
    b.type = "button";
    bar.append(b);
  });
  targetEl.before(bar);
}

// ---------- 作业表单绑定 ----------
function bindField(id, getter, setter, extra) {
  const node = by(id);
  if (!node) return;
  node.value = getter() ?? "";
  node.oninput = () => {
    setter(node.value);
    save();
    if (extra) extra();
    updateRefGate();
  };
}

bindField("hwMajor", () => draft.major, v => { draft.major = v; });
bindField("hwDate", () => draft.labDate, v => { draft.labDate = v; });
bindField("ansQ3_1", () => draft.q3_1, v => { draft.q3_1 = v; });
bindField("ansQ3_2", () => draft.q3_2, v => { draft.q3_2 = v; });
bindField("ansQ8Deriv", () => draft.q8Deriv, v => { draft.q8Deriv = v; });
bindField("ansQ8RelPct", () => draft.q8RelPct, v => { draft.q8RelPct = v; });
bindField("ansQ8G", () => draft.q8G, v => { draft.q8G = v; });
bindField("ansQ8Dg", () => draft.q8Dg, v => { draft.q8Dg = v; });
bindField("ansQ8Work", () => draft.q8Work, v => { draft.q8Work = v; });

["ansQ3_1", "ansQ3_2", "ansQ8Deriv", "ansQ8Work"].forEach(id => {
  const node = by(id);
  if (node) attachSymbolBar(node);
});

// Build Q7 inputs
const q7Grid = by("q7Grid");
q7Grid.replaceChildren();
const q7Statuses = [];
Q7_ITEMS.forEach((item, i) => {
  const lbl = el("label");
  lbl.append(el("strong", `(${i + 1}) ${item.raw} → `));
  const inp = el("input");
  inp.type = "text";
  inp.placeholder = "保留4位有效数字";
  inp.value = draft.q7[i] || "";
  inp.setAttribute("aria-label", `第7题第${i + 1}小题修约结果`);
  const st = el("span"); st.className = "q7-status";
  q7Statuses.push(st);
  inp.oninput = () => {
    draft.q7[i] = inp.value;
    save();
    refreshQ7Status();
    updateRefGate();
  };
  lbl.append(inp, st);
  q7Grid.append(lbl);
});

function refreshQ7Status() {
  const results = checkQ7(draft.q7);
  results.forEach((r, i) => {
    q7Statuses[i].textContent = draft.q7[i].trim() ? r.msg : "";
    q7Statuses[i].className = "q7-status " + (r.ok ? "ok" : "warn");
  });
}

by("checkQ7Btn").onclick = () => {
  refreshQ7Status();
  const res = checkQ7(draft.q7);
  const okCount = res.filter(x => x.ok).length;
  by("q7Feedback").textContent = okCount === 4
    ? "第 7 题全部 4 小题修约正确！"
    : `已答对 ${okCount} / 4 小题，请重点留意末尾 0 的保留以及“奇进偶舍”。`;
  updateRefGate();
};

by("checkQ8Btn").onclick = () => {
  const r = checkQ8(draft);
  const miss = [];
  if (!r.hasDeriv) miss.push("方差传递公式（须含 √、l、T 及系数 2）");
  if (!r.okRel) miss.push("相对不确定度 Δg/g (%)");
  if (!r.okG) miss.push("重力加速度均值 ḡ (m/s²)");
  if (!r.okDg) miss.push("不确定度 Δg (m/s²)");
  by("q8Feedback").textContent = r.allOk
    ? "核对通过！g = (9.850 ± 0.020) m/s²（Δg/g ≈ 0.20%）。"
    : `请继续完善：${miss.join("、")}。注意单位换算为 m/s²，Δg 首位 1 保留 2 位有效数字（0.020）。`;
  updateRefGate();
};

// Photo upload for handwritten derivation
function displayPhoto(id, url) {
  const img = by(id + "View");
  img.hidden = !url;
  if (url) img.src = url; else img.removeAttribute("src");
}
displayPhoto("figure", draft.figure);
by("figure").onchange = async () => {
  try {
    const f = by("figure").files[0]; if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 15e6) throw Error("请选择小于 15 MB 的 JPG、PNG 或 WebP 图片。");
    const bmp = await createImageBitmap(f), ratio = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * ratio)); c.height = Math.max(1, Math.round(bmp.height * ratio));
    const g = c.getContext("2d"); g.fillStyle = "white"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    draft.figure = c.toDataURL("image/jpeg", 0.78); displayPhoto("figure", draft.figure); save();
  } catch (e) { alert(e.message); }
};

// ---------- 参考答案门禁（>50% 解锁）----------
function updateRefGate() {
  const checks = homeworkChecks(draft);
  const hits = checks.filter(Boolean).length;
  const passed = 2 * hits > checks.length;
  const rate = Math.round((hits / checks.length) * 100);
  by("referenceScore").textContent = `已完成并符合 ${hits} / ${checks.length} 题（${rate}%）。` +
    (passed ? "可以查看完整参考答案与评分标准。" : "须完成超过 50%（至少 3 题）才能查看参考答案。");
  const btn = by("showReferences");
  btn.disabled = !passed;
  if (!passed) {
    by("referenceContent").hidden = true;
    by("referenceContent").replaceChildren();
    btn.textContent = "查看参考答案";
    btn.setAttribute("aria-expanded", "false");
  }
  updatePrintGate();
  return passed;
}

by("showReferences").onclick = () => {
  if (!updateRefGate()) return;
  const content = by("referenceContent");
  if (content.hidden) {
    content.replaceChildren();
    homeworkReferences.forEach(([title, body]) => {
      const box = el("div"); box.className = "hw-solution";
      box.append(el("strong", title + "\n"), document.createTextNode(body));
      content.append(box);
    });
    draft.refViewed = true;
    save();
    updatePrintGate();
  }
  content.hidden = !content.hidden;
  by("showReferences").setAttribute("aria-expanded", String(!content.hidden));
  by("showReferences").textContent = content.hidden ? "查看参考答案" : "收起参考答案";
};

function updatePrintGate() {
  const btn = by("printHomework");
  const prog = by("printProgress");
  if (!btn || !prog) return false;
  const unlocked = draft.refViewed === true;
  btn.disabled = !unlocked;
  document.body.classList.toggle("report-locked", !by("report").hidden && !unlocked);
  prog.textContent = unlocked
    ? "已核对并查看参考答案，可以打印 A4 作业纸或导出 PDF（下一次上课时交给任课老师）。"
    : "请先在「3 绪论作业（P22–23）」完成超过 50% 并查看参考答案后，即可解锁打印 / 导出 PDF。";
  return unlocked;
}

// ---------- 作业预览与导出 ----------
function buildScoreTable() {
  const table = el("table"); table.className = "score-table";
  const h = table.createTHead().insertRow();
  ["题号", "3 (1)", "3 (2)", "7", "8", "总分（满分 8 分）"].forEach(t => h.append(el("th", t)));
  const r1 = table.createTBody().insertRow();
  ["满分", "2 分", "2 分", "2 分", "2 分", "8 分"].forEach(t => r1.insertCell().textContent = t);
  const r2 = table.tBodies[0].insertRow();
  ["得分", "", "", "", "", ""].forEach(t => r2.insertCell().textContent = t);
  return table;
}

function currentHomework() {
  return {
    format: "intro-homework-1",
    id: draft.id,
    version: draft.version + 1,
    student: draft.student.trim(),
    identity: draft.identity || {},
    major: draft.major || "",
    labDate: draft.labDate || "",
    attempts: draft.attempts,
    q3_1: draft.q3_1 || "",
    q3_2: draft.q3_2 || "",
    q7: [...draft.q7],
    q8Deriv: draft.q8Deriv || "",
    q8RelPct: draft.q8RelPct || "",
    q8G: draft.q8G || "",
    q8Dg: draft.q8Dg || "",
    q8Work: draft.q8Work || "",
    figure: draft.figure || "",
    submitted: new Date().toISOString()
  };
}

function previewHomework() {
  const r = currentHomework();
  const paper = el("article"); paper.className = "paper";
  paper.append(
    el("h1", "大学物理实验绪论作业"),
    el("h2", "P22 ~ 23：3 (1)、3 (2)、7、8 题（每题 2 分，共 8 分）"),
    el("p", `姓名　${r.student || "________"}　　学号　${r.identity?.number || "________"}　　专业　${r.major || "________"}　　日期　${r.labDate || "________"}`),
    el("p", "说明：绪论作业在下一次上课时交给实验任课老师，由各实验班任课老师批改并记录成绩。"),
    buildScoreTable()
  );

  const addBlock = (title, stem, body) => {
    const s = el("div"); s.className = "written-answer";
    s.append(el("strong", title), el("p", stem));
    const ans = el("div"); ans.className = "hw-solution"; ans.textContent = body || "（未填写）";
    s.append(ans);
    paper.append(s);
  };

  addBlock("一、P22 第 3 (1) 题（2 分）", "写出函数 N = x + y + 2z 的不确定度传递公式。", r.q3_1);
  addBlock("二、P22 第 3 (2) 题（2 分）", "写出函数 f = ab / (a − b) (a ≠ b) 的不确定度传递公式。", r.q3_2);

  const q7Text = Q7_ITEMS.map((it, i) => `(${i + 1}) ${it.raw}  →  ${r.q7[i] || "—"}`).join("\n");
  addBlock("三、P23 第 7 题（2 分）", "把下列各数按数字修约规则取为 4 位有效数字。", q7Text);

  const q8Body = [
    `方差传递公式：${r.q8Deriv || "—"}`,
    `相对不确定度 Δg/g：${r.q8RelPct ? r.q8RelPct + " %" : "—"}`,
    `平均值与不确定度：ḡ = ${r.q8G || "—"} m/s²，Δg = ${r.q8Dg || "—"} m/s²`,
    `最终表达：g = (${r.q8G || "—"} ± ${r.q8Dg || "—"}) m/s²`,
    r.q8Work ? `详细过程：\n${r.q8Work}` : ""
  ].filter(Boolean).join("\n");
  addBlock("四、P23 第 8 题（2 分）", "单摆测重力加速度：g = 4π² l / T²，l = (100.010 ± 0.010) cm，T = (2.0021 ± 0.0020) s。推导 Δg/g，计算 Δg 并写出 g = ḡ ± Δg。", q8Body);

  if (r.figure && /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(r.figure)) {
    paper.append(el("h3", "附：手写推导过程照片"));
    const img = el("img"); img.src = r.figure; img.alt = "手写推导照片"; paper.append(img);
  }
  paper.append(el("p", "教师签字 __________________　　______ 年 ____ 月 ____ 日"));
  by("report").querySelector(".paper")?.remove();
  by("report").append(paper);
  return paper;
}

by("previewHomework").onclick = () => previewHomework().scrollIntoView({ block: "start" });
by("printHomework").onclick = async () => {
  if (!updatePrintGate()) return;
  const paper = previewHomework();
  await Promise.all([...paper.querySelectorAll("img")].map(im => im.decode().catch(() => {})));
  if (!by("report").hidden && updatePrintGate()) window.print();
};
by("submit").onclick = () => {
  const hw = currentHomework();
  download(hw, `${hw.student || "学生"}-绪论作业-v${hw.version}.json`);
  draft.version = hw.version; save();
  by("submitStatus").textContent = `已生成第 ${hw.version} 版作业文件，请通过课程约定渠道交给任课老师。`;
};

window.addEventListener("beforeprint", () => {
  if (!profile || by("report").hidden || !updatePrintGate()) return;
  if (!by("report").querySelector(".paper")) previewHomework();
  document.body.classList.add("print-report");
});
window.addEventListener("afterprint", () => document.body.classList.remove("print-report"));

// ---------- 教师批改工作台（满分 8 分）----------
async function loadFile(input) {
  const f = input.files[0];
  if (!f || f.size > 6e6) throw Error("请选择小于 6 MB 的 JSON 文件。");
  try { return JSON.parse(await f.text()); } catch { throw Error("文件格式无法识别。"); }
}
let incoming = null;
by("incoming").onchange = async e => {
  incoming = null; by("grading").hidden = true;
  try {
    const r = await loadFile(e.target);
    if (r?.format !== "intro-homework-1" || typeof r.id !== "string" || !Array.isArray(r.q7)) {
      throw Error("请选择学生导出的绪论作业文件（intro-homework-1）。");
    }
    incoming = r; by("grading").hidden = false;
    by("teacherMessage").textContent = `已打开绪论作业，第 ${r.version} 版。`;
    by("studentName").textContent = `${r.student}（学号：${r.identity?.number || "—"}）`;
    const ev = by("evidence"); ev.replaceChildren();
    writeText(ev, "p", `专业：${r.major || "—"}　日期：${r.labDate || "—"}`);
    writeText(ev, "h4", "第 3 (1) 题 · N = x + y + 2z");
    writeText(ev, "pre", r.q3_1 || "（未作答）");
    writeText(ev, "h4", "第 3 (2) 题 · f = ab / (a − b)");
    writeText(ev, "pre", r.q3_2 || "（未作答）");
    writeText(ev, "h4", "第 7 题 · 修约结果（参考：21.50 / 43.46 / 8.131 / 1.800）");
    writeText(ev, "pre", Q7_ITEMS.map((it, i) => `(${i + 1}) ${it.raw} → ${r.q7[i] || "—"}`).join("\n"));
    writeText(ev, "h4", "第 8 题 · 单摆测 g（参考：Δg/g=0.20%, g=(9.850±0.020) m/s²）");
    writeText(ev, "pre", `公式：${r.q8Deriv || "—"}\nΔg/g=${r.q8RelPct || "—"}%，ḡ=${r.q8G || "—"}，Δg=${r.q8Dg || "—"}\n${r.q8Work || ""}`);
    if (r.figure) { const img = el("img"); img.src = r.figure; img.alt = "手写推导照片"; ev.append(img); }
    for (const sid of ["s_q31", "s_q32", "s_q7", "s_q8"]) by(sid).value = "";
    by("comment").value = "";
  } catch (err) { by("teacherMessage").textContent = err.message; }
};
by("grade").onclick = () => {
  if (!incoming) return;
  const scores = ["s_q31", "s_q32", "s_q7", "s_q8"].map(id => Number(by(id).value));
  if (scores.some(v => !Number.isFinite(v) || v < 0 || v > 2)) {
    by("teacherMessage").textContent = "请为每道题填写 0–2 分。";
    return;
  }
  const total = scores.reduce((a, b) => a + b, 0);
  const comment = by("comment").value.trim();
  if (!comment) { by("teacherMessage").textContent = "请填写批注。"; return; }
  const review = {
    format: "intro-review-1",
    id: incoming.id,
    version: incoming.version,
    student: incoming.student,
    scores,
    total,
    comment,
    decision: by("decision").value
  };
  download(review, `${incoming.student}-绪论教师批改-v${incoming.version}.json`);
  by("teacherMessage").textContent = `批改文件已生成（总分 ${total} / 8 分）。`;
};
function showReview(r) {
  by("returned").textContent = `第 ${r.version} 版 · ${r.decision} · 总分 ${r.total} / 8 分（3(1):${r.scores?.[0]}，3(2):${r.scores?.[1]}，7:${r.scores?.[2]}，8:${r.scores?.[3]}）— ${r.comment}`;
}
if (draft.review) showReview(draft.review);
by("receive").onchange = async e => {
  try {
    const r = await loadFile(e.target);
    if (r.format !== "intro-review-1" || r.id !== draft.id) throw Error("批改文件与当前作业不匹配。");
    draft.review = r; save(); showReview(r);
  } catch (err) { by("returned").textContent = err.message; }
};

// ---------- 4 步导航与路由 ----------
const stageNames = ["绪论要点", "互动演示与练习", "绪论作业（P22–23）", "导出与打印作业"];
let stage = 0;
const nav = by("journey"), advance = by("advance");
const topButtons = stageNames.map((name, i) => {
  const b = action(`${i + 1} ${name}`, () => location.hash = `#step-${i + 1}`);
  nav.append(b);
  return b;
});

function refreshNav() {
  topButtons.forEach((b, i) => b.setAttribute("aria-current", i === stage ? "step" : "false"));
  by("continue").hidden = stage === 3;
  advance.hidden = stage === 3;
}

const studentPage = () => location.hash !== "#teacher";
function route() {
  const teacher = location.hash === "#teacher";
  const active = studentPage() && !!profile;
  by("teacher").hidden = !teacher;
  document.querySelector(".mast").hidden = !active;
  nav.hidden = advance.hidden = !active;
  by("logout").hidden = !profile;
  by("overview").hidden = by("practice").hidden = by("homework").hidden = by("report").hidden = true;
  if (!active) {
    if (studentPage() && !by("login").open) by("login").showModal();
    return;
  }
  const hash = location.hash.slice(1);
  stage = /^step-[1-4]$/.test(hash) ? Number(hash.slice(5)) - 1
    : ({ learn: draft.lastStage ?? 0, homework: 2, report: 3 })[hash] ?? 0;
  draft.lastStage = stage; save();
  history.replaceState(null, "", `#step-${stage + 1}`);
  by("who").textContent = `${profile.student} · ${profile.number}`;
  by("overview").hidden = stage !== 0;
  by("practice").hidden = stage !== 1;
  by("homework").hidden = stage !== 2;
  by("report").hidden = stage !== 3;
  if (stage === 2) refreshQ7Status();
  if (stage === 3) previewHomework();
  updateRefGate();
  refreshNav();
  window.scrollTo(0, 0);
}
by("continue").onclick = () => { if (stage < 3) location.hash = `#step-${stage + 2}`; };

// ---------- 登录 ----------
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

// ---------- 手动输入提醒 ----------
let pasteNoticeTimer;
function discouragePaste(event) {
  if (!event.target.closest("#homework textarea,#homework input:not([type=file]),#answers input")) return;
  if (event.type === "keydown" && !(event.key.toLowerCase() === "v" && (event.ctrlKey || event.metaKey))) return;
  event.preventDefault();
  const status = by("pasteNotice");
  status.textContent = "请手动完成绪论作业，暂不支持直接粘贴（可使用上方符号按钮）";
  status.hidden = false;
  clearTimeout(pasteNoticeTimer); pasteNoticeTimer = setTimeout(() => status.hidden = true, 3000);
}
for (const type of ["keydown", "paste", "drop"]) document.addEventListener(type, discouragePaste);

// ---------- 草稿备份与恢复 ----------
(() => {
  if (!profile) return;
  const format = "intro-draft-backup-1";
  const status = by("draftStatus");
  const picker = by("draftFile");
  by("backupDraft").onclick = () => {
    const savedAt = new Date().toISOString();
    download({ format, savedAt, draft }, `${profile.number}-绪论作业草稿-${savedAt.replace(/[:.]/g, "-")}.json`);
    status.textContent = "已生成草稿备份，换设备后可用同一学号登录恢复。";
  };
  by("restoreDraft").onclick = () => picker.click();
  picker.onchange = async () => {
    const file = picker.files[0]; if (!file) return; picker.value = "";
    try {
      const backup = JSON.parse(await file.text());
      if (backup?.format !== format || !backup.draft) throw Error("请选择有效的绪论草稿备份文件。");
      if (backup.draft.identity?.number !== profile.number) throw Error("备份学号与当前学号不符。");
      if (!confirm("确定用该备份覆盖当前绪论作业草稿？")) return;
      localStorage.setItem(draftKey, JSON.stringify({ ...backup.draft, student: profile.student }));
      location.reload();
    } catch (err) { status.textContent = err.message; }
  };
})();

selectLesson(0);
window.addEventListener("hashchange", route);
window.addEventListener("pageshow", route);
route();
