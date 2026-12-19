const sampleText = "我希望十年后的自己，依然愿意为喜欢的事认真投入。现在的我还在摸索，也会害怕走错路，但我想把这份好奇心和一点点勇气留给你。无论生活变成什么样，记得好好吃饭，也记得偶尔抬头看看天。";
const promptSets = [
  ["此刻最想留给未来的事是什么？", "这件事为什么值得留给十年后的你？", "十年后的你，最希望记得现在的什么印象？", "现在最想把哪种力量交给未来？", "还有没有画面或细节，希望未来不要忘记？"],
  ["现在最想实现的愿望是什么？", "这个愿望背后，真正牵动你的是什么？", "你希望未来回望今天时，看见一个怎样的自己？", "你想把哪一种勇气或信念留给未来？", "此刻身边有什么小场景值得一起封存？"],
  ["最近最想认真守住的事情是什么？", "它为什么对现在的你很重要？", "你希望十年后的自己还保留今天的哪种状态？", "遇到变化时，你希望自己记住哪句话？", "有没有一个声音、气味或画面想留给未来？"],
  ["如果十年后只能收到一份礼物，你想送给自己什么？", "这份礼物代表了你现在怎样的期待？", "你希望未来的自己记得今天的哪一面？", "你想把什么力量交给那个时候的自己？", "今天有哪些具体细节会让未来的你微笑？"],
  ["现在最想奔向的方向是什么？", "为什么你愿意为这个方向继续投入？", "你希望未来回头看时，记得今天怎样的心气？", "面对不确定时，你想留下什么提醒？", "有没有一处空间或一段日常想被未来记住？"],
  ["此刻最想对十年后的自己说什么？", "这句话里，最想被未来理解的是什么？", "你希望未来的自己记住现在的哪种关系或感受？", "你想把哪一种温柔、坚持或清醒交给未来？", "如果未来打开这张卡，你希望先想起哪个瞬间？"]
];
const state = { seconds: 180, timer: null, running: false, ended: false, promptSetIndex: Math.floor(Math.random() * promptSets.length), promptIndex: 1, answers: [], theme: "steady", themeLocked: false, visibility: "private", serverSlug: "", accessToken: "", saving: false };
const apiBase = window.location.protocol === "file:" || (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") && window.location.port !== "4173"
  ? "http://127.0.0.1:4173"
  : "";
const themeCatalog = {
  career: { label: "向上生长", elements: "王冠 · 鹰翼 · 盾徽", keywords: ["事业", "工作", "职业", "学校", "大学", "考试", "考上", "成绩", "赚钱", "收入", "目标", "成功", "成就", "升职", "理想"] },
  joy: { label: "明亮日常", elements: "碰杯 · 啤酒 · 欢聚", keywords: ["开心", "快乐", "幸福", "轻松", "笑", "欢聚", "朋友", "热闹", "甜", "自由自在"] },
  steady: { label: "安稳相守", elements: "窗光 · 茶杯 · 绿植", keywords: ["平淡", "安稳", "家庭", "家人", "家", "健康", "陪伴", "日常", "简单", "踏实", "稳定", "安心", "长久"] },
  explore: { label: "远方探索", elements: "眺望者 · 山脉 · 罗盘", keywords: ["远方", "旅行", "探索", "冒险", "好奇", "世界", "出发", "星空", "海", "新鲜"] }
};

const timerDisplay = document.querySelector("#timerDisplay");
const timerToggle = document.querySelector("#timerToggle");
const letterBody = document.querySelector("#letterBody");
const letterTitle = document.querySelector("#letterTitle");
const charCount = document.querySelector("#charCount");
const bodyHint = document.querySelector("#bodyHint");
const previewTitle = document.querySelector("#previewTitle");
const previewBody = document.querySelector("#previewBody");
const previewImage = document.querySelector("#previewImage");
const themeOptions = document.querySelectorAll(".theme-option");
const confirmOwnership = document.querySelector("#confirmOwnership");
const saveCapsule = document.querySelector("#saveCapsule");
const saveStateText = document.querySelector("#saveStateText");
const toast = document.querySelector("#toast");
const pageDialog = document.querySelector("#pageDialog");
const themeMatchNote = document.querySelector("#themeMatchNote");
const workflow = document.querySelector("#workflow");
const workflowSteps = document.querySelectorAll(".workflow-step");
const capsuleNext = document.querySelector("#capsuleNext");
const capsuleBack = document.querySelector("#capsuleBack");
const recordBack = document.querySelector("#recordBack");
const visibilityBadge = document.querySelector("#visibilityBadge");
const privacyStatus = document.querySelector("#privacyStatus");
const visibilityOptions = document.querySelectorAll(".visibility-option");
const visibilityHint = document.querySelector("#visibilityHint");
const previewLock = document.querySelector("#previewLock");
const dialogVisibility = document.querySelector("#dialogVisibility");
const pageVisibilityLabel = document.querySelector("#pageVisibilityLabel");
const builderVisibilityLabel = document.querySelector("#builderVisibilityLabel");
const today = new Date();
const currentYear = today.getFullYear();
const openYear = currentYear + 10;

function padDatePart(value) {
  return String(value).padStart(2, "0");
}

const todayStamp = `${currentYear}.${padDatePart(today.getMonth() + 1)}.${padDatePart(today.getDate())}`;
const openStamp = `${openYear}.${padDatePart(today.getMonth() + 1)}.${padDatePart(today.getDate())}`;
const openDateLabel = `${openYear} 年 ${today.getMonth() + 1} 月 ${today.getDate()} 日`;

function renderCapsuleDates() {
  document.querySelector("#heroOpenYear").textContent = openYear;
  document.querySelector("#yearNumber").textContent = openYear;
  document.querySelector("#todayDate").textContent = todayStamp;
  document.querySelector("#openDateTop").textContent = openStamp;
  document.querySelector("#builderOpenYear").textContent = openYear;
  document.querySelector("#openDate").textContent = openDateLabel;
  document.querySelector("#previewOpenYear").textContent = openYear;
  document.querySelector("#writtenDate").textContent = todayStamp;
  document.querySelector("#dialogOpenDate").textContent = openDateLabel;
}

function setWorkflowStep(step, { scroll = true } = {}) {
  const nextStep = Math.min(3, Math.max(1, Number(step)));
  workflow.dataset.workflowStep = String(nextStep);
  workflowSteps.forEach((item) => {
    const itemStep = Number(item.dataset.workflowStep);
    item.classList.toggle("active", itemStep === nextStep);
    item.classList.toggle("done", itemStep < nextStep);
  });
  const capsuleIndex = document.querySelector("#capsuleSectionIndex");
  const capsuleKicker = document.querySelector("#capsuleSectionKicker");
  const capsuleHeading = document.querySelector("#capsuleHeading");
  const capsuleDescription = document.querySelector("#capsuleDescription");
  const presentation = nextStep === 3;
  if (capsuleIndex) capsuleIndex.textContent = presentation ? "03" : "02";
  if (capsuleKicker) capsuleKicker.textContent = presentation ? "CARD PRESENTATION" : "CAPSULE BUILDER";
  if (capsuleHeading) capsuleHeading.textContent = presentation ? "确认这张卡，交给未来的你" : "把这一刻封存成一张卡";
  if (capsuleDescription) capsuleDescription.textContent = presentation ? "检查正文、卡面和开启日期，确认后保存。" : "编辑你的总结，配一张图，再决定什么时候打开。";
  if (scroll) {
    document.querySelector(nextStep === 1 ? "#record" : "#capsule").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  refreshIcons();
}

function getActivePromptSet() {
  return promptSets[state.promptSetIndex] || promptSets[0];
}

function renderWelcomeMessage() {
  const firstPrompt = getActivePromptSet()[0];
  document.querySelector("#chatMessages").innerHTML = '<div class="message assistant-message"><div class="message-avatar">M</div><div><p>你好呀，我是 Mark印。我们先从一个问题开始。' + escapeHtml(firstPrompt) + '</p><time>准备好了 · 最多 3 分钟</time></div></div><button class="prompt-note" id="promptNote" type="button" aria-expanded="false"><i data-lucide="info"></i><span>你的回答会被整理成一段总结</span><i class="prompt-chevron" data-lucide="chevron-down"></i></button><div class="prompt-disclosure" id="promptDisclosure">我会提炼你的核心意思，不把问题原文逐条搬进正文。保存前，你仍可以修改并确认可见范围。</div>';
  bindPromptDisclosure();
}

function updateVisibilityUI() {
  const isPublic = state.visibility === "public";
  visibilityOptions.forEach((option) => {
    option.classList.toggle("active", option.dataset.visibility === state.visibility);
    const input = option.querySelector("input");
    if (input) input.checked = option.dataset.visibility === state.visibility;
  });
  if (visibilityBadge) visibilityBadge.innerHTML = '<i data-lucide="' + (isPublic ? "globe-2" : "lock-keyhole") + '"></i>' + (isPublic ? "可公开" : "仅本人可见");
  if (privacyStatus) privacyStatus.textContent = isPublic ? "PUBLIC BY CONFIRMATION" : "PRIVATE BY DEFAULT";
  if (visibilityHint) visibilityHint.textContent = isPublic ? "确认后，持有页面地址的人可以查看。" : "内容只对你可见，公开前仍需再次确认。";
  if (previewLock) previewLock.innerHTML = '<i data-lucide="' + (isPublic ? "globe-2" : "lock") + '"></i> ' + (isPublic ? "PUBLIC" : "PRIVATE");
  if (dialogVisibility) dialogVisibility.innerHTML = '<i data-lucide="' + (isPublic ? "globe-2" : "lock-keyhole") + '"></i>' + (isPublic ? "可公开" : "仅本人可见");
  if (pageVisibilityLabel) pageVisibilityLabel.textContent = isPublic ? "PUBLIC PAGE" : "PRIVATE PAGE";
  if (builderVisibilityLabel) builderVisibilityLabel.textContent = isPublic ? "PUBLIC" : "PRIVATE";
  refreshIcons();
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function formatTime(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function renderTimer() {
  timerDisplay.textContent = formatTime(state.seconds);
  document.querySelector(".timer-ring").style.setProperty("--timer-progress", `${((180 - state.seconds) / 180) * 100}%`);
}

function toggleTimer() {
  if (state.running) {
    clearInterval(state.timer);
    state.running = false;
    timerToggle.innerHTML = '<i data-lucide="play"></i><span>继续记录</span>';
  } else {
    state.running = true;
    timerToggle.innerHTML = '<i data-lucide="pause"></i><span>暂停记录</span>';
    state.timer = setInterval(() => {
      state.seconds -= 1;
      renderTimer();
      if (state.seconds <= 0) {
        clearInterval(state.timer);
        state.running = false;
        timerToggle.innerHTML = '<i data-lucide="rotate-ccw"></i><span>重新开始</span>';
        finalizeConversation("timer");
        refreshIcons();
      }
    }, 1000);
  }
  refreshIcons();
}

document.querySelector("#timerReset").addEventListener("click", () => {
  clearInterval(state.timer);
  state.running = false;
  state.seconds = 180;
  timerToggle.innerHTML = '<i data-lucide="play"></i><span>开始记录</span>';
  renderTimer();
  refreshIcons();
});
timerToggle.addEventListener("click", () => {
  if (state.seconds === 0) {
    state.seconds = 180;
    renderTimer();
  }
  toggleTimer();
});

function updatePreview({ markDirty = true } = {}) {
  const title = letterTitle.value.trim() || "给十年后的我";
  const text = letterBody.value.trim();
  previewTitle.textContent = title;
  previewBody.textContent = text || "你的原话会显示在这里，确认后才会写入 NFC 页面。";
  charCount.textContent = letterBody.value.length;
  bodyHint.textContent = text ? `${letterBody.value.length} 字，已同步到卡片` : "还没有内容";
  if (markDirty) {
    saveStateText.textContent = "草稿有改动";
    document.querySelector(".state-dot").style.background = "var(--tech)";
  }
  updateThemeRecommendation();
}
letterBody.addEventListener("input", updatePreview);
letterTitle.addEventListener("input", updatePreview);

function appendChatMessage(text) {
  if (!text.trim()) return;
  if (state.ended) {
    showToast("这段对话已经整理好了，可以重新开始");
    return;
  }
  if (!state.running && state.seconds === 180) toggleTimer();
  const messages = document.querySelector("#chatMessages");
  const cleanText = text.trim();
  const answerIndex = state.answers.length;
  const activePromptSet = getActivePromptSet();
  const answerLabel = activePromptSet[Math.min(answerIndex, activePromptSet.length - 1)];
  state.answers.push({ label: answerLabel, text: cleanText });
  const user = document.createElement("div");
  user.className = "message user-message";
  user.innerHTML = `<div><p>${escapeHtml(cleanText)}</p><time>刚刚</time></div><div class="message-avatar">我</div>`;
  messages.appendChild(user);
  const response = buildEmpathyResponse(cleanText);
  const nextPrompt = state.promptIndex < activePromptSet.length ? activePromptSet[state.promptIndex] : "我已经听到 5 个重点了。你可以继续补充，也可以点击“结束并整理”。";
  const questionLabel = state.promptIndex < activePromptSet.length ? `问题 ${state.promptIndex + 1} / 5` : "可以继续补充";
  const assistant = document.createElement("div");
  assistant.className = "message assistant-message";
  assistant.innerHTML = `<div class="message-avatar">M</div><div><p><span class="empathy-line">${escapeHtml(response)}</span><br /><span class="next-question">${escapeHtml(nextPrompt)}</span></p><time>${questionLabel}</time></div>`;
  messages.appendChild(assistant);
  state.promptIndex += 1;
  updateJourney(state.answers.length);
  messages.scrollTop = messages.scrollHeight;
  const existing = letterBody.value.trim();
  letterBody.value = existing ? `${existing}\n${cleanText}` : cleanText;
  updatePreview();
}

function buildEmpathyResponse(text) {
  const normalized = text.toLowerCase();
  if (/怕|焦虑|累|难|迷茫|不安|压力|崩溃/.test(normalized)) {
    return "我听见了，这些不确定确实会让人辛苦。你还愿意把它说出来，本身就很有勇气。";
  }
  if (/想|希望|决定|开始|努力|坚持|做到|成为/.test(normalized)) {
    return "我了解了，你正在认真靠近一个对自己很重要的方向。这个愿望值得被记下来。";
  }
  if (text.length < 8) {
    return "我在听。哪怕只有几个字，也已经是一个真实的开始。";
  }
  return "好的，我明白你的意思了。你说的这个细节很真实，我们沿着它再往里走一点。";
}

function updateJourney(stepIndex) {
  const current = Math.min(4, Math.max(0, stepIndex));
  document.querySelectorAll(".track-item").forEach((step, index) => {
    step.classList.toggle("active", index === current);
    step.classList.toggle("done", index < current);
  });
  const trackProgress = document.querySelector(".track-line span");
  if (trackProgress) trackProgress.style.width = `${(current / 4) * 100}%`;
}

function buildCapsuleDraft() {
  const answers = state.answers.map((answer) => cleanSentence(answer.text)).filter(Boolean);
  if (!answers.length) return "";
  const [wish, reason, impression, strength, detail, ...extras] = answers;
  const summary = [];
  if (wish) {
    const wishText = removeLead(wish, ["此刻最想留给未来的事是", "此刻最想留给未来的是"]);
    summary.push(withPeriod(/^(我|希望|想|愿)/.test(wishText) ? wishText : "我希望十年后的自己，" + wishText));
  }
  if (reason) summary.push(withPeriod("这件事值得被留下，因为" + removeLead(reason, ["因为", "由于", "这件事为什么值得留给十年后的你"])));
  if (impression) summary.push(summarizeImpression(impression));
  if (strength) summary.push(summarizeStrength(strength));
  if (detail) summary.push(summarizeDetail(detail));
  extras.forEach((extra) => summary.push(withPeriod(extra)));
  return summary.join("").replace(/。+/g, "。");
}

function cleanSentence(text) {
  return text.trim().replace(/[。！？!?；;，,、]+$/g, "");
}

function withPeriod(text) {
  return cleanSentence(text) + "。";
}

function summarizeImpression(text) {
  const cleaned = cleanSentence(text);
  if (/^(我希望|我想|希望|想让)/.test(cleaned)) {
    return withPeriod(cleaned.startsWith("我") ? cleaned : "我" + cleaned);
  }
  if (/未来|十年后/.test(cleaned)) return withPeriod("我希望" + cleaned);
  return withPeriod("我想让未来的自己记得，现在的我" + cleaned);
}

function summarizeStrength(text) {
  const cleaned = cleanSentence(text);
  if (/^(我想|我希望|我要|愿)/.test(cleaned) && /把|交给|留给/.test(cleaned)) return withPeriod(cleaned);
  if (/^(把|将)/.test(cleaned) || /交给未来|留给未来|交给十年后/.test(cleaned)) return withPeriod("我也想" + cleaned);
  const core = removeLead(cleaned, ["我想把", "我希望把", "我想交给未来的是", "现在最想把哪种力量交给未来", "是"]);
  return withPeriod("我也想把" + core + "的力量交给未来");
}

function summarizeDetail(text) {
  const cleaned = cleanSentence(text);
  if (/^(请|不要|别|希望|我希望|记得|记住)/.test(cleaned)) return withPeriod(cleaned);
  return withPeriod("请别忘记" + removeLead(cleaned, ["我想记住", "希望不要忘记", "不要忘记", "还有没有画面或细节"]));
}

function removeLead(text, leads) {
  let result = text;
  leads.some((lead) => {
    if (!result.startsWith(lead)) return false;
    result = result.slice(lead.length).trim();
    return true;
  });
  return result || text;
}

function finalizeConversation(source = "manual") {
  if (!state.answers.length) {
    showToast("先写下一句，再帮你整理成时间胶囊");
    return;
  }
  clearInterval(state.timer);
  state.running = false;
  state.ended = true;
  letterBody.value = buildCapsuleDraft();
  updatePreview();
  timerToggle.disabled = true;
  document.querySelector("#finishConversation").disabled = true;
  const messages = document.querySelector("#chatMessages");
  const done = document.createElement("div");
  done.className = "message assistant-message done-message";
  done.innerHTML = `<div class="message-avatar">M</div><div><p>我已经听完了，也把你的重点浓缩成一段总结放到右侧。你可以继续修改，确认后再保存。</p><time>${source === "timer" ? "3 分钟结束 · 已整理" : "已提前结束 · 已整理"}</time></div>`;
  messages.appendChild(done);
  messages.scrollTop = messages.scrollHeight;
  updateJourney(6);
  setWorkflowStep(2);
  showToast(source === "timer" ? "3 分钟到了，内容已整理到右侧" : "内容已整理到右侧时间胶囊");
  refreshIcons();
}
window.markyinFinishConversation = () => finalizeConversation("manual");

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
}

document.querySelector("#chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.querySelector("#chatInput");
  appendChatMessage(input.value);
  input.value = "";
  input.focus();
});
document.querySelector("#finishConversation").addEventListener("click", window.markyinFinishConversation);
capsuleNext.addEventListener("click", () => {
  if (!letterBody.value.trim()) {
    showToast("先确认时间胶囊正文，再进入卡片呈现");
    letterBody.focus();
    return;
  }
  setWorkflowStep(3);
  showToast("卡片已准备好，请确认后保存");
});
capsuleBack.addEventListener("click", () => setWorkflowStep(2));
recordBack.addEventListener("click", () => {
  state.ended = false;
  timerToggle.disabled = false;
  document.querySelector("#finishConversation").disabled = false;
  letterBody.value = state.answers.map((answer) => answer.text).join("\n");
  updatePreview({ markDirty: false });
  setWorkflowStep(1);
  showToast("已返回先聊，可以继续补充或重新整理");
});
document.querySelector("#chatReset").addEventListener("click", () => {
  clearInterval(state.timer);
  state.seconds = 180;
  state.running = false;
  state.ended = false;
  state.promptSetIndex = Math.floor(Math.random() * promptSets.length);
  state.promptIndex = 1;
  state.answers = [];
  state.themeLocked = false;
  state.visibility = "private";
  state.serverSlug = "";
  state.accessToken = "";
  localStorage.removeItem("markyin-time-capsule");
  updatePageUrl("");
  applyTheme("steady", { animate: false });
  timerToggle.disabled = false;
  timerToggle.innerHTML = '<i data-lucide="play"></i><span>开始记录</span>';
  document.querySelector("#finishConversation").disabled = false;
  renderWelcomeMessage();
  letterBody.value = "";
  confirmOwnership.checked = false;
  saveCapsule.disabled = true;
  updateVisibilityUI();
  saveStateText.textContent = "草稿未保存";
  document.querySelector(".state-dot").style.background = "var(--tech)";
  updatePreview({ markDirty: false });
  renderTimer();
  updateJourney(0);
  setWorkflowStep(1);
  showToast("对话已重新开始");
  refreshIcons();
});
document.querySelector("#chatInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    document.querySelector("#chatForm").requestSubmit();
  }
});
document.querySelectorAll(".quick-prompts button").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.querySelector("#chatInput");
    input.value = `${button.dataset.prompt} `;
    input.focus();
  });
});
function bindPromptDisclosure() {
  document.querySelector("#promptNote").addEventListener("click", () => {
  const note = document.querySelector("#promptNote");
  const disclosure = document.querySelector("#promptDisclosure");
  const expanded = note.getAttribute("aria-expanded") === "true";
  note.setAttribute("aria-expanded", String(!expanded));
  disclosure.classList.toggle("open", !expanded);
  });
}
bindPromptDisclosure();
document.querySelector("#restoreSample").addEventListener("click", () => {
  letterBody.value = sampleText;
  updatePreview({ markDirty: true });
  showToast("示例已放入，仅用于参考，不会自动保存");
});

const themeToggle = document.querySelector("#themeToggle");
const savedTheme = localStorage.getItem("markyin-theme");
if (savedTheme === "dark") document.body.classList.add("dark-mode");
function renderThemeToggle() {
  const dark = document.body.classList.contains("dark-mode");
  themeToggle.setAttribute("aria-label", dark ? "切换到白天模式" : "切换到深色模式");
  themeToggle.innerHTML = `<i data-lucide="${dark ? "sun" : "moon"}"></i><span>${dark ? "白天" : "深色"}</span>`;
  refreshIcons();
}
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  localStorage.setItem("markyin-theme", document.body.classList.contains("dark-mode") ? "dark" : "light");
  renderThemeToggle();
});

function getThemeRecommendation(text) {
  const normalized = text.toLowerCase();
  let bestTheme = "steady";
  let bestScore = 0;
  Object.entries(themeCatalog).forEach(([theme, meta]) => {
    const score = meta.keywords.reduce((total, keyword) => total + (normalized.includes(keyword) ? 1 : 0), 0);
    const joyBoost = theme === "joy" && ["开开心心", "快快乐乐", "开心快乐", "欢欢喜喜"].some((phrase) => normalized.includes(phrase)) ? 6 : 0;
    const steadyBoost = theme === "steady" && ["平平淡淡", "安安稳稳", "慢慢生活"].some((phrase) => normalized.includes(phrase)) ? 2 : 0;
    if (score + joyBoost + steadyBoost > bestScore) {
      bestTheme = theme;
      bestScore = score + joyBoost + steadyBoost;
    }
  });
  return bestTheme;
}

function applyTheme(theme, { animate = true } = {}) {
  if (!themeCatalog[theme]) return;
  state.theme = theme;
  themeOptions.forEach((option) => option.classList.toggle("active", option.dataset.theme === theme));
  const className = `theme-${theme}`;
  previewImage.className = `preview-image ${className}`;
  if (animate) {
    previewImage.classList.add("theme-swap");
    setTimeout(() => previewImage.classList.remove("theme-swap"), 520);
  }
  document.querySelector("#dialogCover").className = `dialog-cover ${className}`;
}

function updateThemeRecommendation() {
  if (!themeMatchNote) return;
  const text = letterBody.value.trim();
  if (!text) {
    themeMatchNote.innerHTML = '<i data-lucide="sparkles"></i><span>写下正文后，我会为你推荐最贴合的陪伴图。</span>';
    refreshIcons();
    return;
  }
  const recommended = getThemeRecommendation(text);
  if (!state.themeLocked) applyTheme(recommended, { animate: false });
  const displayTheme = state.themeLocked ? state.theme : recommended;
  const meta = themeCatalog[displayTheme];
  themeOptions.forEach((option) => option.classList.toggle("recommended", option.dataset.theme === recommended));
  const prefix = state.themeLocked ? `你选择了${meta.label}` : `根据正文推荐 · ${meta.label}`;
  themeMatchNote.innerHTML = `<i data-lucide="sparkles"></i><span>${prefix} · ${meta.elements}</span>`;
  refreshIcons();
}

themeOptions.forEach((option) => {
  option.addEventListener("click", () => {
    state.themeLocked = true;
    applyTheme(option.dataset.theme);
    updateThemeRecommendation();
  });
});

document.querySelectorAll(".button, .icon-button, .send-button, .theme-option").forEach((button) => {
  button.addEventListener("click", (event) => {
    const rect = button.getBoundingClientRect();
    const ripple = document.createElement("span");
    const size = Math.max(rect.width, rect.height);
    ripple.className = "ripple";
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
    if (getComputedStyle(button).position === "static") button.style.position = "relative";
    button.style.overflow = "hidden";
    button.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
});

const manualDialog = document.querySelector("#manualDialog");
document.querySelector("#openManual").addEventListener("click", () => manualDialog.showModal());
document.querySelector("#closeManual").addEventListener("click", () => manualDialog.close());

confirmOwnership.addEventListener("change", () => {
  saveCapsule.disabled = !confirmOwnership.checked;
});

visibilityOptions.forEach((option) => {
  option.addEventListener("click", () => {
    state.visibility = option.dataset.visibility === "public" ? "public" : "private";
    updateVisibilityUI();
    saveStateText.textContent = "草稿有改动";
    document.querySelector(".state-dot").style.background = "var(--tech)";
  });
});

function showToast(message) {
  toast.querySelector("span").textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2600);
}

document.querySelector("#copyUrl").addEventListener("click", async () => {
  const pageUrl = document.querySelector("#pageUrl");
  const url = pageUrl.dataset.fullUrl || `https://${pageUrl.textContent}`;
  try { await navigator.clipboard.writeText(url); } catch { /* clipboard may be blocked in a local preview */ }
  showToast("页面地址已复制");
});

function capsuleApiUrl(path) {
  return `${apiBase}${path}`;
}

function capsulePageUrl(slug) {
  const origin = apiBase || window.location.origin;
  return `${origin}/capsule/${encodeURIComponent(slug)}`;
}

function updatePageUrl(slug) {
  const pageUrl = document.querySelector("#pageUrl");
  if (!slug) {
    pageUrl.textContent = "markyin.local/capsule/7F3K9A";
    delete pageUrl.dataset.fullUrl;
    return;
  }
  const fullUrl = capsulePageUrl(slug);
  const parsed = new URL(fullUrl);
  pageUrl.textContent = `${parsed.host}${parsed.pathname}`;
  pageUrl.dataset.fullUrl = fullUrl;
}

function applySavedCapsule(payload, accessToken = "") {
  if (!payload || typeof payload !== "object") return;
  if (typeof payload.title === "string") letterTitle.value = payload.title;
  if (typeof payload.body === "string") letterBody.value = payload.body;
  const legacyThemeMap = { desk: "steady", tide: "joy", night: "explore", signal: "career", orbit: "explore" };
  const savedTheme = legacyThemeMap[payload.theme] || payload.theme;
  if (typeof savedTheme === "string" && themeCatalog[savedTheme]) {
    state.themeLocked = true;
    applyTheme(savedTheme, { animate: false });
  }
  if (payload.visibility === "public" || payload.visibility === "private") state.visibility = payload.visibility;
  if (Array.isArray(payload.answers)) {
    state.answers = payload.answers.filter((answer) => answer && typeof answer.text === "string");
    state.promptIndex = Math.min(5, state.answers.length + 1);
  }
  if (typeof payload.slug === "string") state.serverSlug = payload.slug;
  if (accessToken) state.accessToken = accessToken;
  updatePageUrl(state.serverSlug);
  updatePreview({ markDirty: false });
  updateVisibilityUI();
  saveStateText.textContent = state.visibility === "public" ? "已保存 · 可公开" : "已保存 · 仅本人可见";
  document.querySelector(".state-dot").style.background = "#4f9a68";
}

function fillDialog() {
  document.querySelector("#dialogTitle").textContent = letterTitle.value.trim() || "给十年后的我";
  document.querySelector("#dialogBody").textContent = letterBody.value.trim() || "你的原话会显示在这里，确认后才会写入 NFC 页面。";
  document.querySelector("#dialogCover").className = `dialog-cover theme-${state.theme}`;
  updateVisibilityUI();
}
document.querySelector("#previewPage").addEventListener("click", () => { fillDialog(); pageDialog.showModal(); });
document.querySelector("#closeDialog").addEventListener("click", () => pageDialog.close());
document.querySelector("#dialogDone").addEventListener("click", () => pageDialog.close());

saveCapsule.addEventListener("click", async () => {
  if (!confirmOwnership.checked || state.saving) return;
  state.saving = true;
  saveCapsule.disabled = true;
  saveStateText.textContent = "正在写入 SQLite";
  const payload = {
    title: letterTitle.value.trim() || "给十年后的我",
    body: letterBody.value.trim(),
    theme: state.theme,
    visibility: state.visibility,
    openDate: openDateLabel,
    answers: state.answers,
    slug: state.serverSlug || undefined
  };
  const headers = { "Content-Type": "application/json" };
  if (state.accessToken) headers["X-Capsule-Token"] = state.accessToken;
  try {
    const response = await fetch(capsuleApiUrl("/api/capsules"), {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `服务器返回 ${response.status}`);
    const capsule = result.capsule || {};
    state.serverSlug = capsule.slug || state.serverSlug;
    state.accessToken = result.accessToken || state.accessToken;
    const stored = { ...payload, ...capsule, accessToken: state.accessToken, savedAt: capsule.updatedAt || new Date().toISOString() };
    localStorage.setItem("markyin-time-capsule", JSON.stringify(stored));
    updatePageUrl(state.serverSlug);
    saveStateText.textContent = state.visibility === "public" ? "已保存 · 可公开" : "已保存 · 仅本人可见";
    document.querySelector(".state-dot").style.background = "#4f9a68";
    showToast(state.visibility === "public" ? "时间胶囊已写入 SQLite，可公开访问" : "时间胶囊已写入 SQLite，只对你可见");
  } catch (error) {
    saveStateText.textContent = "保存失败 · 服务未启动";
    document.querySelector(".state-dot").style.background = "#b44b56";
    showToast(`无法写入数据库：${error.message || "请先启动 python server.py"}`);
  } finally {
    state.saving = false;
    saveCapsule.disabled = !confirmOwnership.checked;
  }
});

async function restoreSavedCapsule() {
  const raw = localStorage.getItem("markyin-time-capsule");
  if (!raw) return;
  let localPayload;
  try {
    localPayload = JSON.parse(raw);
    applySavedCapsule(localPayload, localPayload.accessToken || "");
  } catch {
    // Ignore an incomplete local draft and keep the clean starter state.
    return;
  }
  if (!localPayload.slug || !localPayload.accessToken) return;
  try {
    const response = await fetch(capsuleApiUrl(`/api/capsules/${encodeURIComponent(localPayload.slug)}`), {
      headers: { "X-Capsule-Token": localPayload.accessToken }
    });
    if (!response.ok) return;
    const result = await response.json();
    if (result.capsule) {
      applySavedCapsule(result.capsule, localPayload.accessToken);
      localStorage.setItem("markyin-time-capsule", JSON.stringify({ ...localPayload, ...result.capsule, accessToken: localPayload.accessToken }));
    }
  } catch {
    // Keep the local copy when the service is temporarily unavailable.
  }
}

renderCapsuleDates();
restoreSavedCapsule();
renderWelcomeMessage();
updateVisibilityUI();
renderTimer();
updatePreview({ markDirty: false });
renderThemeToggle();
refreshIcons();
