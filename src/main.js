import { EXTENSIONS_CATALOG } from "./extensions.js";
import { initWelcome } from "./welcome.js";

const { invoke } = window.__TAURI__.core;
const { listen } = window.__TAURI__.event;

const fileList = document.getElementById("file-list");
const tabBar = document.getElementById("tab-bar");
const activeFileEl = document.getElementById("active-file");
const codeStatsEl = document.getElementById("code-stats");
const todoStatsEl = document.getElementById("todo-stats");
const editorPane = document.getElementById("editor-pane");
const editor = document.getElementById("editor");
const highlightEl = document.getElementById("highlight");
const lineNumbers = document.getElementById("line-numbers");
const statusEl = document.getElementById("status");
const workspace = document.getElementById("workspace");
const langGreetingEl = document.getElementById("lang-greeting");

const zenBtn = document.getElementById("zen-btn");
const previewBtn = document.getElementById("preview-btn");
const formatBtn = document.getElementById("format-btn");
const stopBtn = document.getElementById("stop-btn");
const termStopBtn = document.getElementById("term-stop");

// Resizer Handles
const resizerSidebar = document.getElementById("resizer-sidebar");
const resizerAi = document.getElementById("resizer-ai");
const resizerTerminal = document.getElementById("resizer-terminal");

const tabExplorerBtn = document.getElementById("tab-explorer");
const tabExtensionsBtn = document.getElementById("tab-extensions");
const explorerView = document.getElementById("explorer-view");
const extensionsView = document.getElementById("extensions-view");
const extSearchInput = document.getElementById("ext-search");
const extFiltersEl = document.getElementById("ext-filters");
const extListEl = document.getElementById("ext-list");

const acBar = document.getElementById("ac-bar");
const acLabel = document.getElementById("ac-label");
const acAllowBtn = document.getElementById("ac-allow");
const acDenyBtn = document.getElementById("ac-deny");
const acToggleChk = document.getElementById("ac-toggle");

// Right-Click Context Menu element
const ctxMenu = document.getElementById("ctx-menu");

// Thread elements
const threadSelect = document.getElementById("thread-select");
const newThreadBtn = document.getElementById("new-thread-btn");
const deleteThreadBtn = document.getElementById("delete-thread-btn");

// Bottom Status Bar elements
const sbCmdBtn = document.getElementById("sb-cmd");
const sbErrorsBtn = document.getElementById("sb-errors");
const sbRunningBtn = document.getElementById("sb-running");
const sbExtCountBtn = document.getElementById("sb-ext-count");
const sbCursorEl = document.getElementById("sb-cursor");
const sbIndentBtn = document.getElementById("sb-indent");
const sbLangEl = document.getElementById("sb-lang");

// Command Palette elements
const cmdModal = document.getElementById("cmd-modal");
const cmdInput = document.getElementById("cmd-input");
const cmdListEl = document.getElementById("cmd-list");

// Custom Confirm Modal ("Rustor Says..") elements
const confirmModal = document.getElementById("confirm-modal");
const confirmModalTitle = document.getElementById("confirm-modal-title");
const confirmModalMsg = document.getElementById("confirm-modal-msg");
const confirmOkBtn = document.getElementById("confirm-ok-btn");
const confirmCancelBtn = document.getElementById("confirm-cancel-btn");
const confirmCloseBtn = document.getElementById("confirm-close-btn");
let confirmResolver = null;

// Inline AI Edit (Ctrl+K) elements
const inlineAiBar = document.getElementById("inline-ai-bar");
const inlineAiScope = document.getElementById("inline-ai-scope");
const inlineAiInput = document.getElementById("inline-ai-input");
const inlineAiGoBtn = document.getElementById("inline-ai-go");
const inlineAiMsg = document.getElementById("inline-ai-msg");
const inlineAiDiffEl = document.getElementById("inline-ai-diff");
const inlineAiActions = document.getElementById("inline-ai-actions");
const inlineAiAcceptBtn = document.getElementById("inline-ai-accept");
const inlineAiRejectBtn = document.getElementById("inline-ai-reject");

// Find & Replace elements + state
const findBar = document.getElementById("find-bar");
const findInput = document.getElementById("find-input");
const replaceRow = document.getElementById("replace-row");
const replaceInput = document.getElementById("replace-input");
const findCountEl = document.getElementById("find-count");
const findCaseBtn = document.getElementById("find-case");

let findMatches = [];
let findIndex = -1;
let matchCase = false;

// File / Folder Modal elements
const fsModal = document.getElementById("fs-modal");
const fsModalTitle = document.getElementById("fs-modal-title");
const fsModalPath = document.getElementById("fs-modal-path");
const fsNameInput = document.getElementById("fs-name-input");
const fsModalErr = document.getElementById("fs-modal-err");
const fsConfirmBtn = document.getElementById("fs-confirm-btn");

let currentDir = "";
let openTabs = [];
let activeTabPath = null;
let currentUser = null;
let tabSize = 4;
let baseFontSize = 13;
let baseWordWrap = false;
let baseTheme = { bg: "#0d0d10", editorBg: "#0b0b0e", accent: "#1d4f77", text: "#f4f4f5" };
let expandedDirs = new Set();
let fsModalState = null;

// Extensions state
let installedExts = new Set();
let activeExtCategory = "All";
let autoSaveTimer = null;

// Session Restore + Hot Exit state
const SESSION_STORAGE_KEY = "rustor_session_v1";
let sessionSaveTimer = null;
let isRestoringSession = false;

// Whole-file AI Autocomplete state
let acSuggestion = null;
let acTimer = null;
let acAbort = null;
let lastScannedCode = "";

// Inline AI Edit state
let inlineEditState = null;
let inlineAiAbort = null;

// AI Chat Threads state
let chatThreads = [];
let activeThreadId = null;

// Command Palette state
let filteredCmds = [];
let cmdSelectedIdx = 0;

let welcomeCtrl = null;

let keybindings = {
  save: "ctrl+s",
  openFolder: "ctrl+shift+o",
  openFile: "ctrl+o",
  toggleAI: "ctrl+l",
  closeTab: "ctrl+w",
};

const LANG_MAP = {
  py: "Python",
  js: "JavaScript",
  mjs: "JavaScript",
  cjs: "JavaScript",
  jsx: "React JSX",
  ts: "TypeScript",
  tsx: "TypeScript JSX",
  html: "HTML",
  htm: "HTML",
  css: "CSS",
  scss: "SCSS",
  rs: "Rust",
  cpp: "C++",
  cc: "C++",
  cxx: "C++",
  hpp: "C++",
  c: "C",
  h: "C",
  java: "Java",
  cs: "C#",
  fsx: "F#",
  go: "Go",
  php: "PHP",
  rb: "Ruby",
  kt: "Kotlin",
  swift: "Swift",
  lua: "Lua",
  pl: "Perl",
  r: "R",
  dart: "Dart",
  jl: "Julia",
  zig: "Zig",
  ex: "Elixir",
  exs: "Elixir",
  hs: "Haskell",
  scala: "Scala",
  groovy: "Groovy",
  nim: "Nim",
  v: "V",
  cr: "Crystal",
  ml: "OCaml",
  d: "D",
  clj: "Clojure",
  rkt: "Racket",
  f90: "Fortran",
  f95: "Fortran",
  sql: "SQL",
  json: "JSON",
  xml: "XML",
  yaml: "YAML",
  yml: "YAML",
  toml: "TOML",
  md: "Markdown",
  sh: "Shell",
  bat: "Batch",
  cmd: "Batch",
  ps1: "PowerShell",
  txt: "Plain Text",
};

const PAIRS = {
  "(": ")",
  "{": "}",
  "[": "]",
  '"': '"',
  "'": "'",
  "`": "`",
};
const CLOSERS = new Set([")", "}", "]", '"', "'", "`"]);

function hasExt(id) {
  return installedExts.has(id);
}

// --- SESSION RESTORE + HOT EXIT (Saves open tabs, unsaved edits, cursor & folders) ---
function saveSessionNow() {
  if (isRestoringSession) return;
  try {
    const payload = {
      currentDir,
      expandedDirs: [...expandedDirs],
      activeTabPath,
      cursorPos: editor.selectionStart || 0,
      scrollTop: editor.scrollTop || 0,
      tabs: openTabs.map((t) => ({
        path: t.path,
        name: t.name,
        dirty: Boolean(t.dirty),
        unsavedContent: t.dirty ? t.content : null,
      })),
    };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {}
}

function scheduleSessionSave() {
  if (isRestoringSession) return;
  if (sessionSaveTimer) clearTimeout(sessionSaveTimer);
  sessionSaveTimer = setTimeout(saveSessionNow, 350);
}

async function restoreSession() {
  let saved = null;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch {}
  if (!saved) return;

  isRestoringSession = true;
  try {
    if (saved.currentDir) {
      try {
        await invoke("list_dir", { path: saved.currentDir });
        currentDir = saved.currentDir;
        expandedDirs = new Set(Array.isArray(saved.expandedDirs) ? saved.expandedDirs : [saved.currentDir]);
        if (!expandedDirs.size) expandedDirs.add(saved.currentDir);
        await renderExplorerTree();
      } catch {}
    }

    if (Array.isArray(saved.tabs) && saved.tabs.length > 0) {
      openTabs = [];
      for (const t of saved.tabs) {
        if (!t || !t.path) continue;
        if (t.dirty && typeof t.unsavedContent === "string") {
          openTabs.push({
            path: t.path,
            name: t.name || getFileName(t.path),
            content: t.unsavedContent,
            dirty: true,
          });
        } else {
          try {
            const diskContent = await invoke("read_file", { path: t.path });
            openTabs.push({
              path: t.path,
              name: t.name || getFileName(t.path),
              content: diskContent,
              dirty: false,
            });
          } catch {}
        }
      }

      if (openTabs.length > 0) {
        const target = openTabs.some((t) => t.path === saved.activeTabPath)
          ? saved.activeTabPath
          : openTabs[0].path;
        switchTab(target);

        const pos = Math.min(Number(saved.cursorPos) || 0, editor.value.length);
        editor.selectionStart = editor.selectionEnd = pos;
        editor.scrollTop = Number(saved.scrollTop) || 0;
        lineNumbers.scrollTop = editor.scrollTop;
        highlightEl.scrollTop = editor.scrollTop;
        updateStatusBar();
      }
    }
  } finally {
    isRestoringSession = false;
  }
}

window.addEventListener("beforeunload", saveSessionNow);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveSessionNow();
});

// --- MOUSE-RESIZABLE SPLIT PANES (Explorer, AI Assistant, Terminal) ---
const DEFAULT_LAYOUT = { sidebarW: 265, aiW: 330, termH: 220 };
let panelLayout = { ...DEFAULT_LAYOUT };
let activeDrag = null;

function applyPanelLayout() {
  const root = document.documentElement.style;
  root.setProperty("--sidebar-w", `${panelLayout.sidebarW}px`);
  root.setProperty("--ai-w", `${panelLayout.aiW}px`);
  root.setProperty("--term-h", `${panelLayout.termH}px`);
}

function savePanelLayout() {
  try {
    localStorage.setItem("rustor_layout", JSON.stringify(panelLayout));
  } catch {}
}

function loadPanelLayout() {
  try {
    const raw = localStorage.getItem("rustor_layout");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.sidebarW) panelLayout.sidebarW = Math.max(160, Math.min(540, Number(parsed.sidebarW)));
      if (parsed.aiW) panelLayout.aiW = Math.max(220, Math.min(620, Number(parsed.aiW)));
      if (parsed.termH) panelLayout.termH = Math.max(100, Math.min(520, Number(parsed.termH)));
    }
  } catch {}
  applyPanelLayout();
}

function resetPanelLayout(which = "all") {
  if (which === "all" || which === "sidebar") panelLayout.sidebarW = DEFAULT_LAYOUT.sidebarW;
  if (which === "all" || which === "ai") panelLayout.aiW = DEFAULT_LAYOUT.aiW;
  if (which === "all" || which === "terminal") panelLayout.termH = DEFAULT_LAYOUT.termH;
  applyPanelLayout();
  savePanelLayout();
  setStatus("Panel size reset ✓");
}

function startDrag(type, handleEl, e) {
  e.preventDefault();
  hideContextMenu();
  activeDrag = { type, handleEl };
  handleEl.classList.add("dragging");
  document.body.classList.add(type === "terminal" ? "resizing-row" : "resizing-col");
}

resizerSidebar?.addEventListener("mousedown", (e) => startDrag("sidebar", resizerSidebar, e));
resizerAi?.addEventListener("mousedown", (e) => startDrag("ai", resizerAi, e));
resizerTerminal?.addEventListener("mousedown", (e) => startDrag("terminal", resizerTerminal, e));

resizerSidebar?.addEventListener("dblclick", () => resetPanelLayout("sidebar"));
resizerAi?.addEventListener("dblclick", () => resetPanelLayout("ai"));
resizerTerminal?.addEventListener("dblclick", () => resetPanelLayout("terminal"));

window.addEventListener("mousemove", (e) => {
  if (!activeDrag) return;
  const minEditorW = 240;

  if (activeDrag.type === "sidebar") {
    const aiCurrent = workspace.classList.contains("hide-ai") ? 0 : panelLayout.aiW;
    const maxW = Math.max(180, Math.min(540, window.innerWidth - aiCurrent - minEditorW));
    panelLayout.sidebarW = Math.round(Math.max(160, Math.min(maxW, e.clientX)));
    applyPanelLayout();
  } else if (activeDrag.type === "ai") {
    const maxW = Math.max(240, Math.min(640, window.innerWidth - panelLayout.sidebarW - minEditorW));
    const widthFromRight = window.innerWidth - e.clientX;
    panelLayout.aiW = Math.round(Math.max(220, Math.min(maxW, widthFromRight)));
    applyPanelLayout();
  } else if (activeDrag.type === "terminal") {
    const paneRect = editorPane.getBoundingClientRect();
    const maxH = Math.max(120, paneRect.height - 150);
    const heightFromBottom = paneRect.bottom - e.clientY;
    panelLayout.termH = Math.round(Math.max(95, Math.min(maxH, heightFromBottom)));
    applyPanelLayout();
  }
});

window.addEventListener("mouseup", () => {
  if (!activeDrag) return;
  activeDrag.handleEl.classList.remove("dragging");
  document.body.classList.remove("resizing-col", "resizing-row");
  activeDrag = null;
  savePanelLayout();
});

const resetLayoutMenuBtn = document.getElementById("menu-reset-layout");
if (resetLayoutMenuBtn) resetLayoutMenuBtn.onclick = () => resetPanelLayout("all");
loadPanelLayout();

// --- CLIPBOARD & REUSABLE EDITOR ACTIONS ---
async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const tmp = document.createElement("textarea");
    tmp.value = text;
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand("copy");
    tmp.remove();
    return true;
  }
}

async function copyEditorSelection() {
  const s = editor.selectionStart;
  const end = editor.selectionEnd;
  if (s === end) return;
  await copyTextToClipboard(editor.value.slice(s, end));
  setStatus("Copied ✓");
}

async function cutEditorSelection() {
  const s = editor.selectionStart;
  const end = editor.selectionEnd;
  if (s === end) return;
  await copyTextToClipboard(editor.value.slice(s, end));
  editor.value = editor.value.slice(0, s) + editor.value.slice(end);
  editor.selectionStart = editor.selectionEnd = s;
  editor.dispatchEvent(new Event("input"));
  editor.focus();
  setStatus("Cut ✓");
}

async function pasteIntoEditor() {
  try {
    const clip = await navigator.clipboard.readText();
    if (clip === undefined || clip === null) return;
    const s = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.value = editor.value.slice(0, s) + clip + editor.value.slice(end);
    editor.selectionStart = editor.selectionEnd = s + clip.length;
    editor.dispatchEvent(new Event("input"));
    editor.focus();
  } catch {
    setStatus("Press Ctrl+V to paste");
  }
}

function duplicateCurrentLine() {
  const s = editor.selectionStart;
  const end = editor.selectionEnd;
  const val = editor.value;
  const lineStart = val.lastIndexOf("\n", s - 1) + 1;
  let lineEnd = val.indexOf("\n", end);
  if (lineEnd === -1) lineEnd = val.length;
  const lineText = val.slice(lineStart, lineEnd);
  editor.value = val.slice(0, lineEnd) + "\n" + lineText + val.slice(lineEnd);
  editor.selectionStart = editor.selectionEnd = lineEnd + 1 + lineText.length;
  editor.dispatchEvent(new Event("input"));
  editor.focus();
}

function toggleLineComment() {
  const s = editor.selectionStart;
  const val = editor.value;
  const ext = (activeTabPath || "").split(".").pop().toLowerCase();
  const prefix = ["py", "sh", "yaml", "yml", "toml", "rb", "pl", "r", "jl", "ex", "exs", "nim", "cr"].includes(ext) ? "# " : "// ";
  const lineStart = val.lastIndexOf("\n", s - 1) + 1;
  let lineEnd = val.indexOf("\n", s);
  if (lineEnd === -1) lineEnd = val.length;
  const lineText = val.slice(lineStart, lineEnd);
  const updated = lineText.trimStart().startsWith(prefix.trim())
    ? lineText.replace(new RegExp(`^(\\s*)${prefix.trim().replace("/", "\\/")} ?`), "$1")
    : lineText.replace(/^(\s*)/, `$1${prefix}`);
  editor.value = val.slice(0, lineStart) + updated + val.slice(lineEnd);
  editor.selectionStart = editor.selectionEnd = lineStart + updated.length;
  editor.dispatchEvent(new Event("input"));
  editor.focus();
}

function sortEditorLines() {
  const s = editor.selectionStart;
  const end = editor.selectionEnd;
  const val = editor.value;
  if (s !== end) {
    const sorted = val.slice(s, end).split("\n").sort((a, b) => a.localeCompare(b)).join("\n");
    editor.value = val.slice(0, s) + sorted + val.slice(end);
    editor.selectionStart = s;
    editor.selectionEnd = s + sorted.length;
  } else {
    editor.value = val.split("\n").sort((a, b) => a.localeCompare(b)).join("\n");
  }
  editor.dispatchEvent(new Event("input"));
  editor.focus();
  setStatus("Lines sorted ✓");
}

function toggleSelectionCase() {
  const s = editor.selectionStart;
  const end = editor.selectionEnd;
  if (s === end) return;
  const val = editor.value;
  const sel = val.slice(s, end);
  const swapped = sel === sel.toUpperCase() ? sel.toLowerCase() : sel.toUpperCase();
  editor.value = val.slice(0, s) + swapped + val.slice(end);
  editor.selectionStart = s;
  editor.selectionEnd = s + swapped.length;
  editor.dispatchEvent(new Event("input"));
  editor.focus();
}

function askAIAboutEditor(mode) {
  workspace.classList.remove("hide-ai");
  const sel = editor.value.slice(editor.selectionStart, editor.selectionEnd).trim();
  if (mode === "explain") {
    chatInput.value = sel
      ? `Explain what this selected code does:\n\`\`\`\n${sel}\n\`\`\``
      : "Explain how this file works step by step.";
  } else if (mode === "fix") {
    chatInput.value = sel
      ? `Fix bugs and optimize this selected code:\n\`\`\`\n${sel}\n\`\`\``
      : "Find any bugs in this file and optimize it.";
  }
  sendAI();
}

// --- VS CODE / CURSOR-STYLE RIGHT-CLICK CONTEXT MENU ---
function hideContextMenu() {
  ctxMenu.classList.add("hidden");
  ctxMenu.innerHTML = "";
}

function showContextMenu(x, y, items) {
  ctxMenu.innerHTML = "";

  for (const item of items) {
    if (item.sep) {
      const sep = document.createElement("div");
      sep.className = "ctx-sep";
      ctxMenu.appendChild(sep);
      continue;
    }

    const btn = document.createElement("button");
    btn.className = `ctx-item${item.danger ? " danger" : ""}${item.disabled ? " disabled" : ""}`;
    btn.disabled = Boolean(item.disabled);
    btn.innerHTML = `<span>${escapeHtml(item.label)}</span>${
      item.shortcut ? `<span class="ctx-key">${escapeHtml(item.shortcut)}</span>` : ""
    }`;

    btn.onmousedown = (e) => e.preventDefault();
    btn.onclick = (e) => {
      e.stopPropagation();
      hideContextMenu();
      if (!item.disabled && item.action) item.action();
    };
    ctxMenu.appendChild(btn);
  }

  ctxMenu.style.left = "0px";
  ctxMenu.style.top = "0px";
  ctxMenu.classList.remove("hidden");

  const rect = ctxMenu.getBoundingClientRect();
  const clampedX = Math.max(6, Math.min(x, window.innerWidth - rect.width - 8));
  const clampedY = Math.max(6, Math.min(y, window.innerHeight - rect.height - 8));
  ctxMenu.style.left = `${clampedX}px`;
  ctxMenu.style.top = `${clampedY}px`;
}

document.addEventListener("click", (e) => {
  if (!ctxMenu.contains(e.target)) hideContextMenu();
});
window.addEventListener("blur", hideContextMenu);
window.addEventListener("resize", hideContextMenu);

document.addEventListener("contextmenu", (e) => {
  if (e.target === editor) return;
  const tag = e.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  e.preventDefault();
  hideContextMenu();
});

// Editor Right-Click Menu
editor.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  e.stopPropagation();
  const hasSel = editor.selectionStart !== editor.selectionEnd;
  const hasFile = Boolean(activeTabPath);

  showContextMenu(e.clientX, e.clientY, [
    { label: "✨ Inline AI Edit", shortcut: "Ctrl+K", disabled: !hasFile, action: () => openInlineAIEdit() },
    { label: hasSel ? "💬 Explain Selection with AI" : "💬 Explain File with AI", disabled: !hasFile, action: () => askAIAboutEditor("explain") },
    { label: hasSel ? "🔧 Fix / Optimize Selection" : "🔧 Fix / Optimize File", disabled: !hasFile, action: () => askAIAboutEditor("fix") },
    { sep: true },
    { label: "✂ Cut", shortcut: "Ctrl+X", disabled: !hasSel, action: () => cutEditorSelection() },
    { label: "📋 Copy", shortcut: "Ctrl+C", disabled: !hasSel, action: () => copyEditorSelection() },
    { label: "📥 Paste", shortcut: "Ctrl+V", action: () => pasteIntoEditor() },
    { label: "Select All", shortcut: "Ctrl+A", action: () => { editor.focus(); editor.select(); } },
    { sep: true },
    { label: "🔍 Find", shortcut: "Ctrl+F", action: () => openFindBar(false) },
    { label: "⇄ Find & Replace", shortcut: "Ctrl+H", action: () => openFindBar(true) },
    { label: "✨ Format Document", shortcut: "Shift+Alt+F", disabled: !hasFile, action: () => formatActiveCode() },
    { label: "Toggle Line Comment", shortcut: "Ctrl+/", disabled: !hasFile, action: () => toggleLineComment() },
    { label: "Duplicate Line", shortcut: "Ctrl+D", disabled: !hasFile, action: () => duplicateCurrentLine() },
    { label: "Sort Lines Alphabetically", shortcut: "Alt+S", disabled: !hasFile, action: () => sortEditorLines() },
    { label: "Toggle UPPER / lower Case", shortcut: "Ctrl+Shift+U", disabled: !hasSel, action: () => toggleSelectionCase() },
    { sep: true },
    { label: "▶ Run Active File", shortcut: "F5", disabled: !hasFile, action: () => runActiveFile() },
    { label: "Command Palette...", shortcut: "Ctrl+Shift+P", action: () => openCommandPalette() },
  ]);
});

// Explorer Empty Space Right-Click Menu
fileList.addEventListener("contextmenu", (e) => {
  if (e.target.closest(".tree-row")) return;
  e.preventDefault();
  e.stopPropagation();
  showContextMenu(e.clientX, e.clientY, [
    { label: "+📄 New File...", shortcut: "Ctrl+N", action: () => openFsModal("file", currentDir) },
    { label: "+📁 New Folder...", action: () => openFsModal("folder", currentDir) },
    { sep: true },
    { label: "📂 Open Folder...", shortcut: "Ctrl+Shift+O", action: () => openFolderDialog() },
    { label: "↻ Refresh Explorer", disabled: !currentDir, action: () => renderExplorerTree() },
  ]);
});

// --- CUSTOM CONFIRM MODAL ("Rustor Says..") ---
function rustorConfirm(message, { title = "⚡ Rustor Says..", okText = "Delete" } = {}) {
  return new Promise((resolve) => {
    confirmResolver = resolve;
    confirmModalTitle.textContent = title;
    confirmModalMsg.textContent = message;
    confirmOkBtn.textContent = okText;
    confirmModal.classList.remove("hidden");
    confirmOkBtn.focus();
  });
}

function closeConfirmModal(result = false) {
  confirmModal.classList.add("hidden");
  if (confirmResolver) {
    const res = confirmResolver;
    confirmResolver = null;
    res(result);
  }
}

confirmOkBtn.onclick = () => closeConfirmModal(true);
confirmCancelBtn.onclick = () => closeConfirmModal(false);
confirmCloseBtn.onclick = () => closeConfirmModal(false);
confirmModal.addEventListener("click", (e) => {
  if (e.target === confirmModal) closeConfirmModal(false);
});
confirmModal.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    closeConfirmModal(true);
  } else if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    closeConfirmModal(false);
  }
});

// --- VS CODE-STYLE BOTTOM STATUS BAR ---
function updateStatusBar() {
  const pos = editor.selectionStart || 0;
  const before = editor.value.slice(0, pos);
  const lines = before.split("\n");
  const ln = lines.length;
  const col = lines[lines.length - 1].length + 1;

  sbCursorEl.textContent = `Ln ${ln}, Col ${col}`;
  sbIndentBtn.textContent = `Spaces: ${tabSize}`;
  sbLangEl.textContent = detectLanguage(activeTabPath) || "Plain Text";
  sbExtCountBtn.textContent = `🧩 ${installedExts.size} Ext`;

  const errs = activeTabPath ? detectLocalErrors(editor.value, activeTabPath) : [];
  if (errs.length > 0) {
    sbErrorsBtn.textContent = `⚠ ${errs.length} Error${errs.length === 1 ? "" : "s"}`;
    sbErrorsBtn.classList.add("has-err");
    sbErrorsBtn.title = errs.join("\n");
  } else {
    sbErrorsBtn.textContent = "✓ 0 Errors";
    sbErrorsBtn.classList.remove("has-err");
    sbErrorsBtn.title = "No syntax errors detected";
  }
}

sbCmdBtn.onclick = () => openCommandPalette();
sbExtCountBtn.onclick = () => switchSidebar("extensions");
sbIndentBtn.onclick = () => {
  tabSize = tabSize === 4 ? 2 : 4;
  editor.style.tabSize = tabSize;
  highlightEl.style.tabSize = tabSize;
  updateStatusBar();
  setStatus(`Indentation: ${tabSize} spaces`);
};
sbErrorsBtn.onclick = () => {
  if (!activeTabPath) return;
  const errs = detectLocalErrors(editor.value, activeTabPath);
  if (errs.length === 0) {
    setStatus("No syntax errors ✓");
    return;
  }
  openTerminal();
  appendTerm(`⚠ [Syntax Check] ${getFileName(activeTabPath)}:`);
  for (const err of errs) appendTerm(`   • ${err}`);
  appendTerm("");
};

function updateExtensionUI() {
  const ext = (activeTabPath || "").split(".").pop().toLowerCase();
  const isHtml = ext === "html" || ext === "htm";

  zenBtn.classList.toggle("hidden", !hasExt("rustor.zen-mode"));
  if (!hasExt("rustor.zen-mode")) workspace.classList.remove("zen-mode");

  previewBtn.classList.toggle("hidden", !(hasExt("rustor.html-preview") && activeTabPath && isHtml));
  formatBtn.classList.toggle("hidden", !hasExt("rustor.formatter"));

  if (hasExt("rustor.stats") && activeTabPath) {
    const val = editor.value;
    const lines = val ? val.split("\n").length : 0;
    const words = val.trim() ? val.trim().split(/\s+/).length : 0;
    codeStatsEl.textContent = `Ln ${lines} • ${words} words • ${val.length} chars`;
    codeStatsEl.classList.remove("hidden");
  } else {
    codeStatsEl.classList.add("hidden");
  }

  if (hasExt("rustor.todo-counter") && activeTabPath) {
    const matches = editor.value.match(/\b(TODO|FIXME)\b/gi);
    const count = matches ? matches.length : 0;
    todoStatsEl.textContent = `📌 ${count} TODO${count === 1 ? "" : "s"}`;
    todoStatsEl.classList.toggle("hidden", count === 0);
  } else {
    todoStatsEl.classList.add("hidden");
  }

  const wrap = hasExt("rustor.word-wrap") || baseWordWrap ? "pre-wrap" : "pre";
  editor.style.whiteSpace = wrap;
  highlightEl.style.whiteSpace = wrap;

  let fontSize = baseFontSize;
  if (hasExt("rustor.compact-mode")) fontSize = 12;
  if (hasExt("rustor.large-font")) fontSize = 16;
  editor.style.fontSize = fontSize + "px";
  highlightEl.style.fontSize = fontSize + "px";
  lineNumbers.style.fontSize = fontSize + "px";

  const activeThemeExt = EXTENSIONS_CATALOG.find((e) => e.theme && hasExt(e.id));
  const t = activeThemeExt ? activeThemeExt.theme : baseTheme;
  const root = document.documentElement.style;
  root.setProperty("--bg", t.bg);
  root.setProperty("--editor-bg", t.editorBg);
  root.setProperty("--accent", t.accent);
  root.setProperty("--text", t.text);

  const activeSyntaxExt = EXTENSIONS_CATALOG.find((e) => e.syntax && hasExt(e.id));
  const syn = activeSyntaxExt
    ? activeSyntaxExt.syntax
    : { kw: "#ff79c6", op: "#bd93f9", str: "#f1fa8c", num: "#ffb86c", com: "#6272a4", fn: "#50fa7b", bi: "#8be9fd", bool: "#bd93f9" };
  root.setProperty("--tok-kw", syn.kw);
  root.setProperty("--tok-op", syn.op);
  root.setProperty("--tok-str", syn.str);
  root.setProperty("--tok-num", syn.num);
  root.setProperty("--tok-com", syn.com);
  root.setProperty("--tok-fn", syn.fn);
  root.setProperty("--tok-bi", syn.bi);
  root.setProperty("--tok-bool", syn.bool);

  updateStatusBar();
}

function formatActiveCode() {
  if (!activeTabPath) return;
  const lines = editor.value.split("\n");
  const formatted = lines
    .map((line) => line.replace(/\t/g, " ".repeat(tabSize)).replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
  applyCodeToEditor(formatted);
  setStatus("Formatted ✓");
}

async function activateThemeExtension(themeId) {
  for (const item of EXTENSIONS_CATALOG) {
    if (item.theme) installedExts.delete(item.id);
  }
  if (themeId) installedExts.add(themeId);
  await saveExtensions();
  updateExtensionUI();
  renderExtensionsList();
}

function renderExtensionsList() {
  const q = extSearchInput.value.trim().toLowerCase();
  extListEl.innerHTML = "";

  const filtered = EXTENSIONS_CATALOG.filter((e) => {
    const matchesCat =
      activeExtCategory === "All" ||
      (activeExtCategory === "Installed" ? hasExt(e.id) : e.tag === activeExtCategory);
    const matchesSearch =
      !q ||
      e.name.toLowerCase().includes(q) ||
      e.desc.toLowerCase().includes(q) ||
      e.tag.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  if (filtered.length === 0) {
    extListEl.innerHTML = `<div class="empty-hint">No extensions found.</div>`;
    return;
  }

  for (const ext of filtered) {
    const installed = hasExt(ext.id);
    const card = document.createElement("div");
    card.className = "ext-card";

    card.innerHTML = `
      <div class="ext-card-top">
        <span class="ext-name">${ext.name}</span>
        <span class="ext-tag">${ext.tag}</span>
      </div>
      <div class="ext-desc">${ext.desc}</div>
      <div class="ext-meta">${ext.id}</div>
    `;

    const btn = document.createElement("button");
    btn.className = `ext-btn ${installed ? "uninstall" : "install"}`;
    btn.textContent = installed ? "Uninstall" : "Install";
    btn.onclick = async () => {
      if (installed) {
        installedExts.delete(ext.id);
        setStatus(`Uninstalled ${ext.name}`);
      } else {
        if (ext.theme) {
          for (const item of EXTENSIONS_CATALOG) {
            if (item.theme) installedExts.delete(item.id);
          }
        }
        if (ext.syntax) {
          for (const item of EXTENSIONS_CATALOG) {
            if (item.syntax) installedExts.delete(item.id);
          }
        }
        installedExts.add(ext.id);
        setStatus(`Installed ${ext.name} ✓`);
      }
      await saveExtensions();
      updateExtensionUI();
      renderExtensionsList();
    };
    card.appendChild(btn);
    extListEl.appendChild(card);
  }
}

async function saveExtensions() {
  const path = await invoke("get_config_file", { name: "extensions.json" });
  await invoke("write_file", { path, content: JSON.stringify({ installed: [...installedExts] }, null, 2) });
}

async function loadExtensions() {
  try {
    const path = await invoke("get_config_file", { name: "extensions.json" });
    const data = JSON.parse(await invoke("read_file", { path }));
    if (Array.isArray(data?.installed)) {
      installedExts = new Set(data.installed);
    }
  } catch {}
  updateExtensionUI();
  renderExtensionsList();
}

function switchSidebar(tab) {
  const isExt = tab === "extensions";
  tabExplorerBtn.classList.toggle("active", !isExt);
  tabExtensionsBtn.classList.toggle("active", isExt);
  explorerView.classList.toggle("hidden", isExt);
  extensionsView.classList.toggle("hidden", !isExt);
  if (isExt) renderExtensionsList();
}

function tryExpandSnippet() {
  const s = editor.selectionStart;
  if (s !== editor.selectionEnd) return false;
  const before = editor.value.slice(0, s);
  const wordMatch = before.match(/([a-zA-Z_]\w*)$/);
  if (!wordMatch) return false;

  const trigger = wordMatch[1];
  for (const ext of EXTENSIONS_CATALOG) {
    if (ext.snippets && hasExt(ext.id) && ext.snippets[trigger]) {
      const expansion = ext.snippets[trigger];
      const start = s - trigger.length;
      editor.value = editor.value.slice(0, start) + expansion + editor.value.slice(s);
      editor.selectionStart = editor.selectionEnd = start + expansion.length;
      editor.dispatchEvent(new Event("input"));
      setStatus(`Expanded '${trigger}' snippet ✓`);
      return true;
    }
  }
  return false;
}

tabExplorerBtn.onclick = () => switchSidebar("explorer");
tabExtensionsBtn.onclick = () => switchSidebar("extensions");
document.getElementById("menu-open-extensions").onclick = () => switchSidebar("extensions");
document.getElementById("menu-cmd-palette").onclick = () => openCommandPalette();
document.getElementById("menu-inline-ai").onclick = () => openInlineAIEdit();
document.getElementById("menu-new-thread").onclick = () => createNewThread(true);
extSearchInput.addEventListener("input", renderExtensionsList);

extFiltersEl.querySelectorAll(".ext-filter").forEach((btn) => {
  btn.onclick = () => {
    extFiltersEl.querySelectorAll(".ext-filter").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeExtCategory = btn.dataset.cat;
    renderExtensionsList();
  };
});

zenBtn.onclick = () => {
  workspace.classList.toggle("zen-mode");
  setStatus(workspace.classList.contains("zen-mode") ? "Zen Mode On" : "Zen Mode Off");
};

previewBtn.onclick = async () => {
  if (!activeTabPath) return;
  await saveFile();
  await invoke("open_browser", { url: activeTabPath });
  setStatus("Opened HTML preview ↗");
};
formatBtn.onclick = formatActiveCode;

function detectLanguage(path) {
  if (!path) return null;
  const name = getFileName(path);
  if (!name.includes(".")) return null;
  const ext = name.split(".").pop().toLowerCase();
  return LANG_MAP[ext] || ext.toUpperCase();
}

let greetingTimer = null;
let lastGreetingText = "";

function updateLangGreeting() {
  const lang = detectLanguage(activeTabPath);
  if (!lang) {
    if (greetingTimer) clearTimeout(greetingTimer);
    lastGreetingText = "";
    langGreetingEl.textContent = "";
    langGreetingEl.classList.remove("typing");
    langGreetingEl.classList.add("hidden");
    return;
  }

  const userName = currentUser?.name || "Guest";
  const fullText = `Hi, Seems Like You Are Working In ${lang} Language, ${userName}`;

  if (fullText === lastGreetingText && !langGreetingEl.classList.contains("hidden")) {
    return;
  }

  lastGreetingText = fullText;
  if (greetingTimer) clearTimeout(greetingTimer);

  langGreetingEl.title = fullText;
  langGreetingEl.textContent = "";
  langGreetingEl.classList.remove("hidden");
  langGreetingEl.classList.add("typing");

  let i = 0;
  function typeNext() {
    if (i < fullText.length) {
      const ch = fullText[i++];
      langGreetingEl.textContent += ch;
      const delay = ch === "," ? 160 : ch === " " ? 45 : 28 + Math.random() * 42;
      greetingTimer = setTimeout(typeNext, delay);
    } else {
      greetingTimer = setTimeout(() => {
        langGreetingEl.classList.remove("typing");
      }, 1800);
    }
  }

  typeNext();
}

function setStatus(text) {
  statusEl.textContent = text;
}

const FILE_ICONS = {
  py: { label: "PY", bg: "#3776ab", fg: "#ffd43b" },
  js: { label: "JS", bg: "#f7df1e", fg: "#111111" },
  mjs: { label: "JS", bg: "#f7df1e", fg: "#111111" },
  cjs: { label: "JS", bg: "#f7df1e", fg: "#111111" },
  jsx: { label: "JSX", bg: "#61dafb", fg: "#0b0b0e" },
  ts: { label: "TS", bg: "#3178c6", fg: "#ffffff" },
  tsx: { label: "TSX", bg: "#3178c6", fg: "#ffffff" },
  html: { label: "HTML", bg: "#e34f26", fg: "#ffffff" },
  htm: { label: "HTML", bg: "#e34f26", fg: "#ffffff" },
  css: { label: "CSS", bg: "#264de4", fg: "#ffffff" },
  scss: { label: "SCSS", bg: "#cc6699", fg: "#ffffff" },
  rs: { label: "RS", bg: "#dea584", fg: "#111111" },
  cpp: { label: "C++", bg: "#00599c", fg: "#ffffff" },
  cc: { label: "C++", bg: "#00599c", fg: "#ffffff" },
  cxx: { label: "C++", bg: "#00599c", fg: "#ffffff" },
  c: { label: "C", bg: "#555555", fg: "#ffffff" },
  h: { label: "H", bg: "#6b5b95", fg: "#ffffff" },
  go: { label: "GO", bg: "#00add8", fg: "#111111" },
  php: { label: "PHP", bg: "#777bb4", fg: "#ffffff" },
  java: { label: "JV", bg: "#e76f00", fg: "#ffffff" },
  kt: { label: "KT", bg: "#7f52ff", fg: "#ffffff" },
  cs: { label: "C#", bg: "#512bd4", fg: "#ffffff" },
  rb: { label: "RB", bg: "#cc342d", fg: "#ffffff" },
  swift: { label: "SW", bg: "#f05138", fg: "#ffffff" },
  dart: { label: "DT", bg: "#0175c2", fg: "#ffffff" },
  lua: { label: "LUA", bg: "#000080", fg: "#ffffff" },
  zig: { label: "ZIG", bg: "#f7a41d", fg: "#111111" },
  sql: { label: "SQL", bg: "#e38c00", fg: "#111111" },
  json: { label: "{}", bg: "#cbcb41", fg: "#111111" },
  md: { label: "MD", bg: "#42a5f5", fg: "#111111" },
  toml: { label: "TML", bg: "#9c4221", fg: "#ffffff" },
  yaml: { label: "YML", bg: "#cb171e", fg: "#ffffff" },
  yml: { label: "YML", bg: "#cb171e", fg: "#ffffff" },
  sh: { label: "SH", bg: "#4eaa25", fg: "#111111" },
  bat: { label: "BAT", bg: "#4d4d4d", fg: "#ffffff" },
  ps1: { label: "PS1", bg: "#012456", fg: "#ffffff" },
};

function createFileIconEl(fileName) {
  const ext = (fileName || "").includes(".") ? fileName.split(".").pop().toLowerCase() : "";
  const icon = FILE_ICONS[ext] || {
    label: (ext.slice(0, 3) || "TXT").toUpperCase(),
    bg: "#27272a",
    fg: "#a1a1aa",
  };
  const badge = document.createElement("span");
  badge.className = "file-icon";
  badge.style.backgroundColor = icon.bg;
  badge.style.color = icon.fg;
  badge.textContent = icon.label;
  return badge;
}

function getFileName(path) {
  const cleaned = path.replace(/[\\/]+$/, "");
  return cleaned.split(/[\\/]/).pop() || path;
}

function getParentDir(path) {
  const sep = path.includes("\\") ? "\\" : "/";
  const cleaned = path.replace(/[\\/]+$/, "");
  const parts = cleaned.split(/[\\/]/);
  parts.pop();
  if (sep === "/" && cleaned.startsWith("/")) {
    return "/" + parts.filter(Boolean).join("/");
  }
  return parts.join(sep);
}

function joinPath(dir, name) {
  const sep = dir.includes("\\") ? "\\" : "/";
  const cleanDir = dir.replace(/[\\/]+$/, "");
  const cleanName = name.replace(/^[\\/]+/, "").replace(/[\\/]/g, sep);
  if (!cleanDir && sep === "/") return `/${cleanName}`;
  return `${cleanDir}${sep}${cleanName}`;
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// --- 0ms LOCAL SYNTAX ERROR DETECTOR ---
function detectLocalErrors(code, filePath) {
  const errors = [];
  const ext = (filePath || "").split(".").pop().toLowerCase();
  const lines = code.split("\n");

  const stack = [];
  const openMap = { "(": ")", "[": "]", "{": "}" };
  const closeMap = { ")": "(", "]": "[", "}": "{" };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;
    let inQuote = null;

    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      const prev = j > 0 ? line[j - 1] : "";

      if (inQuote) {
        if (ch === inQuote && prev !== "\\") inQuote = null;
        continue;
      }
      if (ext === "py" && ch === "#") break;
      if (ext !== "py" && ch === "/" && line[j + 1] === "/") break;

      if (ch === '"' || ch === "'") {
        if (line.slice(j, j + 3) === ch.repeat(3)) {
          j += 2;
          continue;
        }
        inQuote = ch;
      } else if (openMap[ch]) {
        stack.push({ ch, line: lineNum });
      } else if (closeMap[ch]) {
        if (stack.length === 0 || stack[stack.length - 1].ch !== closeMap[ch]) {
          errors.push(`Line ${lineNum}: unexpected '${ch}'`);
        } else {
          stack.pop();
        }
      }
    }

    if (inQuote) {
      errors.push(`Line ${lineNum}: unclosed ${inQuote} quote`);
    }

    if (ext === "py") {
      const stripped = line.replace(/#.*$/, "").trim();
      if (
        /^(if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(stripped) &&
        !stripped.endsWith(":") &&
        !stripped.endsWith("\\") &&
        !/\bif\b.+\belse\b/.test(stripped)
      ) {
        errors.push(`Line ${lineNum}: missing ':'`);
      }
    }
  }

  for (const item of stack) {
    errors.push(`Line ${item.line}: unclosed '${item.ch}'`);
  }

  return errors;
}

function highlightCode(code, filePath) {
  const ext = (filePath || "").split(".").pop().toLowerCase();
  const safe = escapeHtml(code);

  const isPy = ext === "py";
  const regex = isPy
    ? /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(def|class|for|while|if|elif|else|return|import|from|as|try|except|finally|with|pass|break|continue|lambda|yield|async|await|raise|del|global|nonlocal)\b|\b(is|in|not|and|or)\b|\b(True|False|None|self)\b|\b(print|len|range|int|float|str|bool|list|dict|set|tuple|input|open|type|sum|min|max|abs|enumerate|zip|map|filter)\b|\b(\d+(?:\.\d+)?)\b|\b([a-zA-Z_]\w*)(?=\s*\()/g
    : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`[\s\S]*?`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(const|let|var|function|return|if|else|for|while|switch|case|break|continue|try|catch|finally|async|await|import|export|from|default|new|class|extends|fn|pub|use|mod|struct|enum|impl|match|mut|ref|where|int|float|double|char|void|bool|auto|namespace|using)\b|\b(typeof|instanceof|in|of|as)\b|\b(true|false|null|undefined|None|Some|Ok|Err|self|this)\b|\b(console|document|window|Math|JSON|String|Number|Array|Object|Vec|Option|Result|println)\b|\b(\d+(?:\.\d+)?)\b|\b([a-zA-Z_]\w*)(?=\s*\()/g;

  return safe.replace(regex, (m, com, str, kw, op, bool, bi, num, fn) => {
    if (com) return `<span class="tok-com">${com}</span>`;
    if (str) return `<span class="tok-str">${str}</span>`;
    if (kw) return `<span class="tok-kw">${kw}</span>`;
    if (op) return `<span class="tok-op">${op}</span>`;
    if (bool) return `<span class="tok-bool">${bool}</span>`;
    if (bi) return `<span class="tok-bi">${bi}</span>`;
    if (num) return `<span class="tok-num">${num}</span>`;
    if (fn) return `<span class="tok-fn">${fn}</span>`;
    return m;
  });
}

function applyFindHighlights(container, maxLen) {
  if (!findBar || findBar.classList.contains("hidden") || findMatches.length === 0) return;

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement && node.parentElement.classList.contains("ghost-text")) continue;
    textNodes.push(node);
  }

  let offset = 0;
  let matchIdx = 0;

  for (const textNode of textNodes) {
    const text = textNode.nodeValue;
    const nodeStart = offset;
    const nodeEnd = offset + text.length;
    offset = nodeEnd;

    if (nodeStart >= maxLen) break;

    while (matchIdx < findMatches.length && findMatches[matchIdx].end <= nodeStart) {
      matchIdx++;
    }
    if (matchIdx >= findMatches.length || findMatches[matchIdx].start >= nodeEnd) {
      continue;
    }

    const frag = document.createDocumentFragment();
    let cursor = nodeStart;
    let i = matchIdx;

    while (i < findMatches.length && findMatches[i].start < nodeEnd) {
      const m = findMatches[i];
      const hlStart = Math.max(m.start, nodeStart);
      const hlEnd = Math.min(m.end, nodeEnd);

      if (hlStart > cursor) {
        frag.appendChild(document.createTextNode(text.slice(cursor - nodeStart, hlStart - nodeStart)));
      }
      if (hlEnd > hlStart) {
        const mark = document.createElement("mark");
        mark.className = i === findIndex ? "find-match current" : "find-match";
        mark.textContent = text.slice(hlStart - nodeStart, hlEnd - nodeStart);
        frag.appendChild(mark);
      }
      cursor = hlEnd;

      if (m.end <= nodeEnd) {
        i++;
      } else {
        break;
      }
    }

    if (cursor < nodeEnd) {
      frag.appendChild(document.createTextNode(text.slice(cursor - nodeStart)));
    }
    textNode.parentNode.replaceChild(frag, textNode);
  }
}

function updateHighlight() {
  const val = editor.value;
  if (acSuggestion && acSuggestion.isAppend) {
    highlightEl.innerHTML =
      highlightCode(val, activeTabPath) +
      `<span class="ghost-text">${escapeHtml(acSuggestion.appendText)}</span>` +
      (val.endsWith("\n") ? "\n" : "");
  } else {
    highlightEl.innerHTML = highlightCode(val, activeTabPath) + (val.endsWith("\n") ? "\n" : "");
  }
  applyFindHighlights(highlightEl, val.length);
}

function clearAutocomplete() {
  if (acTimer) clearTimeout(acTimer);
  if (acAbort) {
    acAbort.abort();
    acAbort = null;
  }
  if (acSuggestion) {
    acSuggestion = null;
    acBar.classList.add("hidden");
    updateHighlight();
  }
}

function acceptAutocomplete() {
  if (!acSuggestion) return;
  const newCode = acSuggestion.code;
  acSuggestion = null;
  acBar.classList.add("hidden");
  lastScannedCode = newCode;

  editor.value = newCode;
  editor.selectionStart = editor.selectionEnd = newCode.length;
  editor.focus();

  const tab = openTabs.find((t) => t.path === activeTabPath);
  if (tab) {
    tab.content = newCode;
    tab.dirty = true;
    renderTabs();
  }
  updateLineNumbers();
  if (!findBar.classList.contains("hidden")) computeMatches();
  updateHighlight();
  updateExtensionUI();
  scheduleSessionSave();
  setStatus("AI suggestion applied ✓");
}

function updateLineNumbers() {
  const lines = editor.value.split("\n").length;
  lineNumbers.textContent = Array.from({ length: lines }, (_, i) => i + 1).join("\n");
}

function applyCodeToEditor(newCode) {
  clearAutocomplete();
  lastScannedCode = newCode;
  editor.value = newCode;
  const tab = openTabs.find((t) => t.path === activeTabPath);
  if (tab) {
    tab.content = newCode;
    tab.dirty = true;
    renderTabs();
  }
  updateLineNumbers();
  if (!findBar.classList.contains("hidden")) computeMatches();
  updateHighlight();
  updateExtensionUI();
  scheduleSessionSave();
  setStatus("AI edit applied (Unsaved*)");
}

function closeOtherTabs(keepPath) {
  openTabs = openTabs.filter((t) => t.path === keepPath);
  switchTab(keepPath);
  saveSessionNow();
}

function closeAllTabs() {
  openTabs = [];
  clearAutocomplete();
  closeInlineAIEdit(false);
  activeTabPath = null;
  activeFileEl.textContent = "No file open";
  editor.value = "";
  lastScannedCode = "";
  updateLineNumbers();
  if (!findBar.classList.contains("hidden")) computeMatches();
  updateHighlight();
  updateLangGreeting();
  updateExtensionUI();
  renderTabs();
  if (currentDir) renderExplorerTree();
  saveSessionNow();
  setStatus("Closed all tabs");
}

function renderTabs() {
  tabBar.innerHTML = "";
  for (const tab of openTabs) {
    const el = document.createElement("div");
    el.className = `tab ${tab.path === activeTabPath ? "active" : ""}`;
    el.title = tab.path;
    el.onclick = () => switchTab(tab.path);

    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
      showContextMenu(e.clientX, e.clientY, [
        { label: "Save Tab", shortcut: "Ctrl+S", action: () => { switchTab(tab.path); saveFile(); } },
        { label: "Close Tab", shortcut: "Ctrl+W", action: () => closeTab(tab.path) },
        { label: "Close Other Tabs", disabled: openTabs.length <= 1, action: () => closeOtherTabs(tab.path) },
        { label: "Close All Tabs", action: () => closeAllTabs() },
        { sep: true },
        { label: "📋 Copy File Path", action: () => { copyTextToClipboard(tab.path); setStatus("Path copied ✓"); } },
      ]);
    });

    el.appendChild(createFileIconEl(tab.name));
    const nameSpan = document.createElement("span");
    nameSpan.textContent = tab.name;
    el.appendChild(nameSpan);

    if (tab.dirty) {
      const dot = document.createElement("span");
      dot.className = "tab-dirty";
      dot.textContent = "●";
      el.appendChild(dot);
    }

    const closeBtn = document.createElement("button");
    closeBtn.className = "tab-close";
    closeBtn.textContent = "×";
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      closeTab(tab.path);
    };
    el.appendChild(closeBtn);

    tabBar.appendChild(el);
  }
}

function switchTab(path) {
  const tab = openTabs.find((t) => t.path === path);
  if (!tab) return;
  clearAutocomplete();
  closeInlineAIEdit(false);
  activeTabPath = path;
  activeFileEl.textContent = tab.path;
  editor.value = tab.content;
  lastScannedCode = tab.content;
  updateLineNumbers();
  if (!findBar.classList.contains("hidden")) computeMatches();
  updateHighlight();
  updateLangGreeting();
  updateExtensionUI();
  renderTabs();
  if (currentDir) renderExplorerTree();
  saveSessionNow();
  const errs = detectLocalErrors(tab.content, path);
  setStatus(errs.length ? `⚠ ${errs[0]}` : tab.dirty ? "Unsaved*" : "Ready");
}

function closeTab(path) {
  const idx = openTabs.findIndex((t) => t.path === path);
  if (idx === -1) return;
  openTabs.splice(idx, 1);

  if (activeTabPath === path) {
    clearAutocomplete();
    closeInlineAIEdit(false);
    if (openTabs.length > 0) {
      const next = openTabs[Math.max(0, idx - 1)];
      switchTab(next.path);
    } else {
      activeTabPath = null;
      activeFileEl.textContent = "No file open";
      editor.value = "";
      lastScannedCode = "";
      updateLineNumbers();
      if (!findBar.classList.contains("hidden")) computeMatches();
      updateHighlight();
      updateLangGreeting();
      updateExtensionUI();
      renderTabs();
      if (currentDir) renderExplorerTree();
      saveSessionNow();
      setStatus("Ready");
    }
  } else {
    renderTabs();
    saveSessionNow();
  }
}

async function applyConfigs() {
  try {
    const sPath = await invoke("get_config_file", { name: "settings.json" });
    const s = JSON.parse(await invoke("read_file", { path: sPath }));
    if (s.fontSize) baseFontSize = Number(s.fontSize) || 13;
    if (s.tabSize) {
      tabSize = Number(s.tabSize) || 4;
      editor.style.tabSize = tabSize;
      highlightEl.style.tabSize = tabSize;
    }
    baseWordWrap = Boolean(s.wordWrap);

    const kPath = await invoke("get_config_file", { name: "keybindings.json" });
    keybindings = { ...keybindings, ...JSON.parse(await invoke("read_file", { path: kPath })) };

    const tPath = await invoke("get_config_file", { name: "theme.json" });
    const t = JSON.parse(await invoke("read_file", { path: tPath }));
    baseTheme = {
      bg: t.background || "#0d0d10",
      editorBg: t.editorBg || "#0b0b0e",
      accent: t.accent || "#1d4f77",
      text: t.text || "#f4f4f5",
    };
    updateExtensionUI();
  } catch (err) {
    setStatus("Config JSON error: " + err);
  }
}

// --- COLLAPSIBLE TREE EXPLORER (With Collapsible Root Folder) ---
async function openFsModal(mode, targetDir, oldPath = null, isDir = false) {
  let dir = targetDir || currentDir;
  if (!dir) {
    const picked = await invoke("pick_folder");
    if (!picked) return;
    currentDir = picked;
    expandedDirs.clear();
    expandedDirs.add(picked);
    await renderExplorerTree();
    saveSessionNow();
    dir = picked;
  }

  fsModalState = { mode, parentDir: dir, oldPath, isDir };
  fsModalErr.textContent = "";

  if (mode === "file") {
    fsModalTitle.textContent = "New File";
    fsModalPath.textContent = `Inside: ${dir}`;
    fsNameInput.placeholder = "e.g. app.py or utils/helper.py";
    fsNameInput.value = "";
    fsConfirmBtn.textContent = "Create File";
  } else if (mode === "folder") {
    fsModalTitle.textContent = "New Folder";
    fsModalPath.textContent = `Inside: ${dir}`;
    fsNameInput.placeholder = "e.g. components or src/utils";
    fsNameInput.value = "";
    fsConfirmBtn.textContent = "Create Folder";
  } else if (mode === "rename") {
    fsModalTitle.textContent = isDir ? "Rename Folder" : "Rename File";
    fsModalPath.textContent = `Current: ${oldPath}`;
    fsNameInput.placeholder = "Enter new name...";
    fsNameInput.value = getFileName(oldPath);
    fsConfirmBtn.textContent = "Rename";
  }

  fsModal.classList.remove("hidden");
  fsNameInput.focus();
  fsNameInput.select();
}

function closeFsModal() {
  fsModal.classList.add("hidden");
  fsModalState = null;
}

async function confirmFsModal() {
  if (!fsModalState) return;
  const rawName = fsNameInput.value.trim();
  if (!rawName) {
    fsModalErr.textContent = "Please enter a name.";
    return;
  }

  try {
    if (fsModalState.mode === "file") {
      const fullPath = joinPath(fsModalState.parentDir, rawName);
      await invoke("create_file", { path: fullPath });
      expandedDirs.add(currentDir);
      expandedDirs.add(fsModalState.parentDir);
      closeFsModal();
      await renderExplorerTree();
      await openFile(fullPath);
      editor.focus();
      setStatus(`Created ${getFileName(fullPath)} ✓`);
    } else if (fsModalState.mode === "folder") {
      const fullPath = joinPath(fsModalState.parentDir, rawName);
      await invoke("create_folder", { path: fullPath });
      expandedDirs.add(currentDir);
      expandedDirs.add(fsModalState.parentDir);
      expandedDirs.add(fullPath);
      closeFsModal();
      await renderExplorerTree();
      saveSessionNow();
      setStatus(`Created folder ${getFileName(fullPath)} ✓`);
    } else if (fsModalState.mode === "rename") {
      const parent = getParentDir(fsModalState.oldPath);
      const newPath = joinPath(parent, rawName);
      if (newPath === fsModalState.oldPath) {
        closeFsModal();
        return;
      }
      await invoke("rename_entry", { oldPath: fsModalState.oldPath, newPath });

      const tab = openTabs.find((t) => t.path === fsModalState.oldPath);
      if (tab) {
        tab.path = newPath;
        tab.name = getFileName(newPath);
        if (activeTabPath === fsModalState.oldPath) {
          activeTabPath = newPath;
          activeFileEl.textContent = newPath;
          updateLangGreeting();
          updateExtensionUI();
        }
        renderTabs();
      }
      if (expandedDirs.has(fsModalState.oldPath)) {
        expandedDirs.delete(fsModalState.oldPath);
        expandedDirs.add(newPath);
      }

      closeFsModal();
      await renderExplorerTree();
      saveSessionNow();
      setStatus(`Renamed to ${getFileName(newPath)} ✓`);
    }
  } catch (err) {
    fsModalErr.textContent = String(err);
  }
}

async function deleteItem(entry) {
  const label = entry.is_dir ? `folder "${entry.name}" and everything inside it` : `file "${entry.name}"`;
  const ok = await rustorConfirm(`Delete ${label}?`, {
    title: "⚡ Rustor Says..",
    okText: "Delete",
  });
  if (!ok) return;
  try {
    await invoke("delete_entry", { path: entry.path });
    if (openTabs.some((t) => t.path === entry.path)) {
      closeTab(entry.path);
    }
    expandedDirs.delete(entry.path);
    await renderExplorerTree();
    saveSessionNow();
    setStatus(`Deleted ${entry.name}`);
  } catch (err) {
    setStatus("Delete error: " + err);
  }
}

async function buildTreeNodes(dirPath, container, depth = 1) {
  const entries = await invoke("list_dir", { path: dirPath });
  if (entries.length === 0 && dirPath === currentDir) {
    const empty = document.createElement("div");
    empty.className = "empty-hint";
    empty.style.paddingLeft = `${8 + depth * 14}px`;
    empty.textContent = "Empty folder — click +📄 or +📁 above";
    container.appendChild(empty);
    return;
  }

  for (const entry of entries) {
    const row = document.createElement("div");
    row.className = `tree-row ${entry.is_dir ? "dir" : "file"} ${entry.path === activeTabPath ? "active-row" : ""}`;
    row.style.paddingLeft = `${8 + depth * 14}px`;
    row.title = entry.path;

    const label = document.createElement("div");
    label.className = "tree-label";

    if (entry.is_dir) {
      const isOpen = expandedDirs.has(entry.path);
      const arrow = document.createElement("span");
      arrow.className = "tree-arrow";
      arrow.textContent = isOpen ? "▾" : "▸";
      label.appendChild(arrow);

      const text = document.createElement("span");
      text.textContent = `${isOpen ? "📂" : "📁"} ${entry.name}`;
      label.appendChild(text);

      row.onclick = async () => {
        if (expandedDirs.has(entry.path)) {
          expandedDirs.delete(entry.path);
        } else {
          expandedDirs.add(entry.path);
        }
        await renderExplorerTree();
        saveSessionNow();
      };

      row.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const openNow = expandedDirs.has(entry.path);
        showContextMenu(e.clientX, e.clientY, [
          { label: "+📄 New File Here...", action: () => openFsModal("file", entry.path) },
          { label: "+📁 New Folder Here...", action: () => openFsModal("folder", entry.path) },
          {
            label: openNow ? "Collapse Folder" : "Expand Folder",
            action: async () => {
              if (openNow) expandedDirs.delete(entry.path);
              else expandedDirs.add(entry.path);
              await renderExplorerTree();
              saveSessionNow();
            },
          },
          { sep: true },
          { label: "📋 Copy Path", action: () => { copyTextToClipboard(entry.path); setStatus("Path copied ✓"); } },
          { label: "✎ Rename...", action: () => openFsModal("rename", getParentDir(entry.path), entry.path, true) },
          { sep: true },
          { label: "🗑 Delete Folder", danger: true, action: () => deleteItem(entry) },
        ]);
      });
    } else {
      const spacer = document.createElement("span");
      spacer.className = "tree-arrow";
      label.appendChild(spacer);

      label.appendChild(createFileIconEl(entry.name));
      const text = document.createElement("span");
      text.textContent = entry.name;
      label.appendChild(text);

      row.onclick = () => openFile(entry.path);

      row.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        showContextMenu(e.clientX, e.clientY, [
          { label: "Open File", action: () => openFile(entry.path) },
          { label: "▶ Open & Run File", shortcut: "F5", action: async () => { await openFile(entry.path); runActiveFile(); } },
          { sep: true },
          { label: "📋 Copy Path", action: () => { copyTextToClipboard(entry.path); setStatus("Path copied ✓"); } },
          { label: "📋 Copy File Name", action: () => { copyTextToClipboard(entry.name); setStatus("Name copied ✓"); } },
          { label: "✎ Rename...", action: () => openFsModal("rename", getParentDir(entry.path), entry.path, false) },
          { sep: true },
          { label: "🗑 Delete File", danger: true, action: () => deleteItem(entry) },
        ]);
      });
    }

    row.appendChild(label);

    const actions = document.createElement("div");
    actions.className = "row-actions";

    if (entry.is_dir) {
      const addFileBtn = document.createElement("button");
      addFileBtn.className = "row-btn";
      addFileBtn.textContent = "+📄";
      addFileBtn.title = `New File in ${entry.name}`;
      addFileBtn.onclick = (e) => {
        e.stopPropagation();
        openFsModal("file", entry.path);
      };
      actions.appendChild(addFileBtn);

      const addFolderBtn = document.createElement("button");
      addFolderBtn.className = "row-btn";
      addFolderBtn.textContent = "+📁";
      addFolderBtn.title = `New Folder in ${entry.name}`;
      addFolderBtn.onclick = (e) => {
        e.stopPropagation();
        openFsModal("folder", entry.path);
      };
      actions.appendChild(addFolderBtn);
    }

    const renameBtn = document.createElement("button");
    renameBtn.className = "row-btn";
    renameBtn.textContent = "✎";
    renameBtn.title = "Rename";
    renameBtn.onclick = (e) => {
      e.stopPropagation();
      openFsModal("rename", getParentDir(entry.path), entry.path, entry.is_dir);
    };
    actions.appendChild(renameBtn);

    const delBtn = document.createElement("button");
    delBtn.className = "row-btn danger";
    delBtn.textContent = "🗑";
    delBtn.title = "Delete";
    delBtn.onclick = (e) => {
      e.stopPropagation();
      deleteItem(entry);
    };
    actions.appendChild(delBtn);

    row.appendChild(actions);
    container.appendChild(row);

    if (entry.is_dir && expandedDirs.has(entry.path)) {
      await buildTreeNodes(entry.path, container, depth + 1);
    }
  }
}

async function renderExplorerTree() {
  if (!currentDir) return;
  try {
    const frag = document.createDocumentFragment();
    const isRootOpen = expandedDirs.has(currentDir);
    const rootName = getFileName(currentDir);

    const rootRow = document.createElement("div");
    rootRow.className = "tree-row dir root-dir";
    rootRow.style.paddingLeft = "6px";
    rootRow.title = currentDir;

    const rootLabel = document.createElement("div");
    rootLabel.className = "tree-label";

    const rootArrow = document.createElement("span");
    rootArrow.className = "tree-arrow";
    rootArrow.textContent = isRootOpen ? "▾" : "▸";
    rootLabel.appendChild(rootArrow);

    const rootText = document.createElement("span");
    rootText.textContent = `${isRootOpen ? "📂" : "📁"} ${rootName}`;
    rootLabel.appendChild(rootText);

    rootRow.onclick = async () => {
      if (expandedDirs.has(currentDir)) {
        expandedDirs.delete(currentDir);
      } else {
        expandedDirs.add(currentDir);
      }
      await renderExplorerTree();
      saveSessionNow();
    };

    rootRow.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const openNow = expandedDirs.has(currentDir);
      showContextMenu(e.clientX, e.clientY, [
        { label: "+📄 New File Here...", shortcut: "Ctrl+N", action: () => openFsModal("file", currentDir) },
        { label: "+📁 New Folder Here...", action: () => openFsModal("folder", currentDir) },
        {
          label: openNow ? "Collapse Folder" : "Expand Folder",
          action: async () => {
            if (openNow) expandedDirs.delete(currentDir);
            else expandedDirs.add(currentDir);
            await renderExplorerTree();
            saveSessionNow();
          },
        },
        { sep: true },
        { label: "📋 Copy Folder Path", action: () => { copyTextToClipboard(currentDir); setStatus("Path copied ✓"); } },
        { label: "📂 Open Different Folder...", shortcut: "Ctrl+Shift+O", action: () => openFolderDialog() },
        { label: "↻ Refresh Explorer", action: () => renderExplorerTree() },
      ]);
    });

    rootRow.appendChild(rootLabel);

    const rootActions = document.createElement("div");
    rootActions.className = "row-actions";

    const addFileBtn = document.createElement("button");
    addFileBtn.className = "row-btn";
    addFileBtn.textContent = "+📄";
    addFileBtn.title = `New File in ${rootName}`;
    addFileBtn.onclick = (e) => {
      e.stopPropagation();
      openFsModal("file", currentDir);
    };
    rootActions.appendChild(addFileBtn);

    const addFolderBtn = document.createElement("button");
    addFolderBtn.className = "row-btn";
    addFolderBtn.textContent = "+📁";
    addFolderBtn.title = `New Folder in ${rootName}`;
    addFolderBtn.onclick = (e) => {
      e.stopPropagation();
      openFsModal("folder", currentDir);
    };
    rootActions.appendChild(addFolderBtn);

    rootRow.appendChild(rootActions);
    frag.appendChild(rootRow);

    if (isRootOpen) {
      await buildTreeNodes(currentDir, frag, 1);
    }

    fileList.innerHTML = "";
    fileList.appendChild(frag);
  } catch (err) {
    setStatus("Explorer error: " + err);
  }
}

async function loadDir(path) {
  if (!path) return;
  const isSameDir = path === currentDir && expandedDirs.size > 0;
  currentDir = path;
  if (!isSameDir) {
    expandedDirs.clear();
    expandedDirs.add(path);
  }
  switchSidebar("explorer");
  await renderExplorerTree();
  saveSessionNow();
  setStatus(`Opened ${getFileName(path)}`);
}

async function openFile(path) {
  const existing = openTabs.find((t) => t.path === path);
  if (existing) {
    switchTab(path);
    return;
  }
  try {
    const content = await invoke("read_file", { path });
    openTabs.push({ path, name: getFileName(path), content, dirty: false });
    switchTab(path);
    setStatus("Opened");
  } catch (err) {
    setStatus("Read error: " + err);
  }
}

async function saveFile() {
  const tab = openTabs.find((t) => t.path === activeTabPath);
  if (!tab) return setStatus("No file open");
  try {
    if (hasExt("rustor.trim-save")) {
      const trimmed = tab.content
        .split("\n")
        .map((l) => l.replace(/[ \t]+$/g, ""))
        .join("\n");
      if (trimmed !== tab.content) {
        const pos = editor.selectionStart;
        tab.content = trimmed;
        editor.value = trimmed;
        editor.selectionStart = editor.selectionEnd = Math.min(pos, trimmed.length);
        if (!findBar.classList.contains("hidden")) computeMatches();
        updateHighlight();
      }
    }
    await invoke("write_file", { path: tab.path, content: tab.content });
    tab.dirty = false;
    renderTabs();
    saveSessionNow();
    setStatus("Saved ✓");
    if (tab.path.includes(".rustor")) await applyConfigs();
  } catch (err) {
    setStatus("Save error: " + err);
  }
}

async function openFolderDialog() {
  const path = await invoke("pick_folder");
  if (path) {
    await loadDir(path);
    welcomeCtrl?.recordRecentProject(path, "Workspace");
  }
}

async function openFileDialog() {
  const path = await invoke("pick_file");
  if (path) openFile(path);
}

async function openConfig(name) {
  const path = await invoke("get_config_file", { name });
  openFile(path);
}

document.getElementById("menu-new-file").onclick = () => openFsModal("file", currentDir);
document.getElementById("menu-new-folder").onclick = () => openFsModal("folder", currentDir);
document.getElementById("btn-new-file").onclick = () => openFsModal("file", currentDir);
document.getElementById("btn-new-folder").onclick = () => openFsModal("folder", currentDir);
document.getElementById("btn-refresh-dir").onclick = () => renderExplorerTree();

document.getElementById("fs-close-btn").onclick = closeFsModal;
document.getElementById("fs-cancel-btn").onclick = closeFsModal;
fsConfirmBtn.onclick = confirmFsModal;
fsNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    confirmFsModal();
  } else if (e.key === "Escape") {
    e.stopPropagation();
    closeFsModal();
  }
});

document.getElementById("menu-open-folder").onclick = openFolderDialog;
document.getElementById("menu-open-file").onclick = openFileDialog;
document.getElementById("menu-save").onclick = saveFile;
document.getElementById("menu-close-tab").onclick = () => activeTabPath && closeTab(activeTabPath);
document.getElementById("save-btn").onclick = saveFile;
document.getElementById("menu-toggle-ai").onclick = () => workspace.classList.toggle("hide-ai");
document.getElementById("menu-up-dir").onclick = () => {
  if (!currentDir) return;
  const isWinPath = currentDir.includes("\\") || /^[a-zA-Z]:/.test(currentDir);
  if (isWinPath) {
    const parts = currentDir.replace(/\\+$/, "").split("\\");
    if (parts.length > 1) {
      parts.pop();
      loadDir(parts.join("\\") || "C:\\");
    }
  } else {
    const parent = getParentDir(currentDir);
    if (parent && parent !== currentDir) loadDir(parent);
  }
};

document.getElementById("cfg-settings").onclick = () => openConfig("settings.json");
document.getElementById("cfg-keybindings").onclick = () => openConfig("keybindings.json");
document.getElementById("cfg-theme").onclick = () => openConfig("theme.json");

acAllowBtn.onclick = acceptAutocomplete;
acDenyBtn.onclick = () => {
  lastScannedCode = editor.value;
  clearAutocomplete();
  editor.focus();
  setStatus("Suggestion dismissed");
};

editor.addEventListener("input", () => {
  clearAutocomplete();
  const tab = openTabs.find((t) => t.path === activeTabPath);
  if (tab) {
    tab.content = editor.value;
    if (!tab.dirty) {
      tab.dirty = true;
      renderTabs();
    }
  }
  updateLineNumbers();
  if (!findBar.classList.contains("hidden")) computeMatches();
  updateHighlight();
  updateExtensionUI();
  const localErrs = detectLocalErrors(editor.value, activeTabPath);
  setStatus(localErrs.length ? `⚠ ${localErrs[0]}` : "Unsaved*");
  scheduleAutocomplete();
  scheduleSessionSave();

  if (hasExt("rustor.auto-save") && activeTabPath) {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      const active = openTabs.find((t) => t.path === activeTabPath);
      if (active && active.dirty) saveFile();
    }, 1500);
  }
});

editor.addEventListener("keyup", () => {
  updateStatusBar();
  scheduleSessionSave();
});
editor.addEventListener("click", () => {
  updateStatusBar();
  scheduleSessionSave();
});
editor.addEventListener("focus", updateStatusBar);

editor.addEventListener("scroll", () => {
  hideContextMenu();
  lineNumbers.scrollTop = editor.scrollTop;
  highlightEl.scrollTop = editor.scrollTop;
  highlightEl.scrollLeft = editor.scrollLeft;
  scheduleSessionSave();
});

fileList.addEventListener("scroll", hideContextMenu);

// --- SMART EDITOR TYPING + EXTENSION SHORTCUTS ---
editor.addEventListener("keydown", (e) => {
  const s = editor.selectionStart;
  const end = editor.selectionEnd;
  const val = editor.value;
  const indentUnit = " ".repeat(tabSize);

  if (e.ctrlKey && e.key.toLowerCase() === "d" && hasExt("rustor.line-dup")) {
    e.preventDefault();
    duplicateCurrentLine();
    return;
  }

  if (e.ctrlKey && e.key === "/" && hasExt("rustor.comment-toggle")) {
    e.preventDefault();
    toggleLineComment();
    return;
  }

  if (e.altKey && e.key.toLowerCase() === "s" && hasExt("rustor.sort-lines")) {
    e.preventDefault();
    sortEditorLines();
    return;
  }

  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "u" && hasExt("rustor.case-toggle") && s !== end) {
    e.preventDefault();
    toggleSelectionCase();
    return;
  }

  if (e.key === "Tab") {
    e.preventDefault();
    if (acSuggestion && !e.shiftKey) {
      acceptAutocomplete();
      return;
    }
    if (!e.shiftKey && tryExpandSnippet()) {
      return;
    }
    if (e.shiftKey) {
      const lineStart = val.lastIndexOf("\n", s - 1) + 1;
      const lineText = val.slice(lineStart);
      let removeCount = 0;
      while (removeCount < tabSize && lineText[removeCount] === " ") removeCount++;
      if (removeCount > 0) {
        editor.value = val.slice(0, lineStart) + val.slice(lineStart + removeCount);
        editor.selectionStart = Math.max(lineStart, s - removeCount);
        editor.selectionEnd = Math.max(lineStart, end - removeCount);
        editor.dispatchEvent(new Event("input"));
      }
      return;
    }
    editor.value = val.slice(0, s) + indentUnit + val.slice(end);
    editor.selectionStart = editor.selectionEnd = s + tabSize;
    editor.dispatchEvent(new Event("input"));
    return;
  }

  if (e.key === ">" && s === end && hasExt("rustor.html-preview")) {
    const before = val.slice(0, s);
    const tagMatch = before.match(/<([a-zA-Z][\w-]*)[^<>\/]*$/);
    const voidTags = new Set(["img", "br", "hr", "input", "meta", "link"]);
    if (tagMatch && !voidTags.has(tagMatch[1].toLowerCase())) {
      e.preventDefault();
      const closeTag = `></${tagMatch[1]}>`;
      editor.value = val.slice(0, s) + closeTag + val.slice(end);
      editor.selectionStart = editor.selectionEnd = s + 1;
      editor.dispatchEvent(new Event("input"));
      return;
    }
  }

  if (e.key === "Enter" && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    const lineStart = val.lastIndexOf("\n", s - 1) + 1;
    const currentLineBefore = val.slice(lineStart, s);
    const baseIndent = (currentLineBefore.match(/^[ \t]*/) || [""])[0];
    const trimmedBefore = currentLineBefore.trimEnd();
    const prevChar = val[s - 1] || "";
    const nextChar = val[end] || "";

    if ((prevChar === "{" && nextChar === "}") || (prevChar === "(" && nextChar === ")") || (prevChar === "[" && nextChar === "]")) {
      const insert = "\n" + baseIndent + indentUnit + "\n" + baseIndent;
      editor.value = val.slice(0, s) + insert + val.slice(end);
      editor.selectionStart = editor.selectionEnd = s + 1 + baseIndent.length + indentUnit.length;
      editor.dispatchEvent(new Event("input"));
      return;
    }

    const shouldIndent = /[:{\[(]$/.test(trimmedBefore);
    const nextIndent = baseIndent + (shouldIndent ? indentUnit : "");
    editor.value = val.slice(0, s) + "\n" + nextIndent + val.slice(end);
    editor.selectionStart = editor.selectionEnd = s + 1 + nextIndent.length;
    editor.dispatchEvent(new Event("input"));
    return;
  }

  if (e.key === "Backspace" && s === end && s > 0) {
    const prevChar = val[s - 1];
    const nextChar = val[s];
    if (PAIRS[prevChar] && PAIRS[prevChar] === nextChar) {
      e.preventDefault();
      editor.value = val.slice(0, s - 1) + val.slice(s + 1);
      editor.selectionStart = editor.selectionEnd = s - 1;
      editor.dispatchEvent(new Event("input"));
      return;
    }
  }

  if (!e.ctrlKey && !e.altKey && s === end && CLOSERS.has(e.key) && val[s] === e.key) {
    e.preventDefault();
    editor.selectionStart = editor.selectionEnd = s + 1;
    return;
  }

  if (!e.ctrlKey && !e.altKey && PAIRS[e.key]) {
    const closeChar = PAIRS[e.key];
    const isQuote = e.key === '"' || e.key === "'" || e.key === "`";
    const prevChar = val[s - 1] || "";

    if (isQuote && /\w/.test(prevChar) && s === end) return;

    e.preventDefault();
    const selected = val.slice(s, end);
    editor.value = val.slice(0, s) + e.key + selected + closeChar + val.slice(end);
    editor.selectionStart = s + 1;
    editor.selectionEnd = end + 1;
    editor.dispatchEvent(new Event("input"));
  }
});

// --- CTRL+K INLINE AI EDIT WITH GREEN/RED LINE DIFF ---
function computeLineDiff(oldStr, newStr) {
  const a = oldStr.split("\n");
  const b = newStr.split("\n");
  const m = a.length;
  const n = b.length;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const diff = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      diff.push({ type: "ctx", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      diff.push({ type: "del", text: a[i] });
      i++;
    } else {
      diff.push({ type: "add", text: b[j] });
      j++;
    }
  }
  while (i < m) diff.push({ type: "del", text: a[i++] });
  while (j < n) diff.push({ type: "add", text: b[j++] });
  return diff;
}

function openInlineAIEdit() {
  if (!activeTabPath) {
    setStatus("Open a file first for Ctrl+K");
    return;
  }
  closeFindBar(false);
  clearAutocomplete();

  const val = editor.value;
  let start = 0;
  let end = val.length;
  let scopeLabel = "Entire file";

  if (editor.selectionStart !== editor.selectionEnd) {
    start = val.lastIndexOf("\n", editor.selectionStart - 1) + 1;
    const rawEnd = editor.selectionEnd;
    const nextNl = val.indexOf("\n", rawEnd);
    end = nextNl === -1 ? val.length : nextNl;

    const startLine = val.slice(0, start).split("\n").length;
    const endLine = val.slice(0, end).split("\n").length;
    scopeLabel = startLine === endLine ? `Line ${startLine}` : `Lines ${startLine}–${endLine}`;
  }

  inlineEditState = {
    start,
    end,
    originalText: val.slice(start, end),
    proposedText: null,
  };

  inlineAiScope.textContent = scopeLabel;
  inlineAiInput.value = "";
  inlineAiMsg.classList.add("hidden");
  inlineAiDiffEl.classList.add("hidden");
  inlineAiActions.classList.add("hidden");
  inlineAiDiffEl.innerHTML = "";
  inlineAiBar.classList.remove("hidden");
  inlineAiInput.focus();
}

function closeInlineAIEdit(refocus = true) {
  if (inlineAiAbort) {
    inlineAiAbort.abort();
    inlineAiAbort = null;
  }
  inlineEditState = null;
  inlineAiBar.classList.add("hidden");
  if (refocus) editor.focus();
}

async function runInlineAIEdit() {
  if (!inlineEditState) return;
  const instruction = inlineAiInput.value.trim();
  if (!instruction) return;

  const model = getActiveModel();
  if (!aiConfig.keys[model.provider]) {
    renderProviderGuide(true);
    inlineAiMsg.textContent = `Add your ${PROVIDERS[model.provider].name} API key in the AI sidebar first.`;
    inlineAiMsg.classList.remove("hidden");
    return;
  }

  if (inlineAiAbort) inlineAiAbort.abort();
  inlineAiAbort = new AbortController();

  inlineAiMsg.textContent = "⚡ Generating diff...";
  inlineAiMsg.classList.remove("hidden");
  inlineAiDiffEl.classList.add("hidden");
  inlineAiActions.classList.add("hidden");
  inlineAiGoBtn.disabled = true;

  const lang = detectLanguage(activeTabPath) || "code";
  const prompt = `You are a precise ${lang} inline code editor.
Apply the user's instruction to the TARGET CODE below. Preserve surrounding indentation and style.
Return ONLY the updated replacement code wrapped inside <<<CODE>>> and <<<END>>> markers. Do NOT add explanations or markdown fences.

Instruction: ${instruction}

<<<TARGET>>>
${inlineEditState.originalText}
<<<END_TARGET>>>`;

  try {
    const raw = await callAI(prompt, inlineAiAbort.signal, false);
    if (!inlineEditState) return;

    let proposed = "";
    const markerMatch = raw.match(/<<<CODE>>>\r?\n?([\s\S]*?)<<<END>>>/);
    const fenceMatch = raw.match(/```(?:\w*)\r?\n([\s\S]*?)```/);
    if (markerMatch) {
      proposed = markerMatch[1].replace(/\r?\n$/, "");
    } else if (fenceMatch) {
      proposed = fenceMatch[1].replace(/\r?\n$/, "");
    } else {
      proposed = raw.trim();
    }

    inlineEditState.proposedText = proposed;
    const diffLines = computeLineDiff(inlineEditState.originalText, proposed);
    const hasChanges = diffLines.some((d) => d.type !== "ctx");

    if (!hasChanges) {
      inlineAiMsg.textContent = "No changes suggested by AI.";
      inlineAiGoBtn.disabled = false;
      return;
    }

    inlineAiMsg.classList.add("hidden");
    inlineAiDiffEl.innerHTML = "";
    for (const d of diffLines) {
      const row = document.createElement("div");
      row.className = `diff-line ${d.type}`;
      const prefix = d.type === "add" ? "+ " : d.type === "del" ? "- " : "  ";
      row.textContent = prefix + d.text;
      inlineAiDiffEl.appendChild(row);
    }

    inlineAiDiffEl.classList.remove("hidden");
    inlineAiActions.classList.remove("hidden");
    inlineAiAcceptBtn.focus();
  } catch (err) {
    if (err.name !== "AbortError") {
      inlineAiMsg.textContent = "Error: " + err.message;
      inlineAiMsg.classList.remove("hidden");
    }
  } finally {
    inlineAiGoBtn.disabled = false;
  }
}

function acceptInlineAIEdit() {
  if (!inlineEditState || inlineEditState.proposedText === null) return;
  const val = editor.value;
  const updated =
    val.slice(0, inlineEditState.start) +
    inlineEditState.proposedText +
    val.slice(inlineEditState.end);
  const caretPos = inlineEditState.start + inlineEditState.proposedText.length;

  closeInlineAIEdit(false);
  applyCodeToEditor(updated);
  editor.selectionStart = editor.selectionEnd = caretPos;
  editor.focus();
  setStatus("Inline AI edit applied ✓");
}

inlineAiGoBtn.onclick = runInlineAIEdit;
inlineAiAcceptBtn.onclick = acceptInlineAIEdit;
inlineAiRejectBtn.onclick = () => closeInlineAIEdit(true);
document.getElementById("inline-ai-close").onclick = () => closeInlineAIEdit(true);

inlineAiInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    runInlineAIEdit();
  } else if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    closeInlineAIEdit(true);
  }
});

inlineAiAcceptBtn.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    acceptInlineAIEdit();
  }
});

// --- COMMAND PALETTE (Ctrl+Shift+P) ---
function getPaletteCommands() {
  const cmds = [
    { title: "Open Welcome Screen", category: "View", shortcut: "", run: () => welcomeCtrl?.showWelcome() },
    { title: "Start Interactive Guided Tour", category: "View", shortcut: "", run: () => welcomeCtrl?.startTour() },
    { title: "New AI Chat Thread", category: "AI", shortcut: "Ctrl+Shift+N", run: () => createNewThread(true) },
    { title: "Permanently Delete Current Thread", category: "AI", shortcut: "", run: () => deleteCurrentThread() },
    { title: "Inline AI Edit (Diff)", category: "AI", shortcut: "Ctrl+K", run: () => openInlineAIEdit() },
    { title: "Run Active File", category: "Run", shortcut: "F5", run: () => runActiveFile() },
    { title: "Stop Running Process", category: "Run", shortcut: "", run: () => stopRunningProcess() },
    { title: "Save File", category: "File", shortcut: "Ctrl+S", run: () => saveFile() },
    { title: "New File...", category: "File", shortcut: "Ctrl+N", run: () => openFsModal("file", currentDir) },
    { title: "New Folder...", category: "File", shortcut: "", run: () => openFsModal("folder", currentDir) },
    { title: "Open Folder...", category: "File", shortcut: "Ctrl+Shift+O", run: () => openFolderDialog() },
    { title: "Open File...", category: "File", shortcut: "Ctrl+O", run: () => openFileDialog() },
    { title: "Close Active Tab", category: "File", shortcut: "Ctrl+W", run: () => activeTabPath && closeTab(activeTabPath) },
    { title: "Close All Tabs", category: "File", shortcut: "", run: () => closeAllTabs() },
    { title: "Find in File", category: "Edit", shortcut: "Ctrl+F", run: () => openFindBar(false) },
    { title: "Find & Replace", category: "Edit", shortcut: "Ctrl+H", run: () => openFindBar(true) },
    { title: "Format Document", category: "Edit", shortcut: "Shift+Alt+F", run: () => formatActiveCode() },
    { title: "Toggle Line Comment", category: "Edit", shortcut: "Ctrl+/", run: () => toggleLineComment() },
    { title: "Duplicate Line", category: "Edit", shortcut: "Ctrl+D", run: () => duplicateCurrentLine() },
    { title: "Sort Lines Alphabetically", category: "Edit", shortcut: "Alt+S", run: () => sortEditorLines() },
    { title: "Toggle Terminal", category: "View", shortcut: "Ctrl+`", run: () => toggleTerminal() },
    { title: "Clear Terminal Output", category: "View", shortcut: "", run: () => (terminalOutput.textContent = "") },
    { title: "Toggle AI Sidebar", category: "View", shortcut: "Ctrl+L", run: () => workspace.classList.toggle("hide-ai") },
    { title: "Toggle Zen Focus Mode", category: "View", shortcut: "", run: () => workspace.classList.toggle("zen-mode") },
    { title: "Reset Panel Sizes", category: "View", shortcut: "", run: () => resetPanelLayout("all") },
    { title: "Show Explorer", category: "View", shortcut: "", run: () => switchSidebar("explorer") },
    { title: "Show Extensions Marketplace", category: "View", shortcut: "Ctrl+Shift+X", run: () => switchSidebar("extensions") },
    { title: "Open settings.json", category: "Settings", shortcut: "", run: () => openConfig("settings.json") },
    { title: "Open keybindings.json", category: "Settings", shortcut: "", run: () => openConfig("keybindings.json") },
    { title: "Open theme.json", category: "Settings", shortcut: "", run: () => openConfig("theme.json") },
    {
      title: "Switch Indentation (2 / 4 Spaces)",
      category: "Editor",
      shortcut: "",
      run: () => sbIndentBtn.click(),
    },
  ];

  for (const tab of openTabs) {
    cmds.push({
      title: `Switch to Tab: ${tab.name}`,
      category: "Tab",
      shortcut: "",
      run: () => switchTab(tab.path),
    });
  }

  cmds.push({
    title: "Theme: Default Steel Blue (#1d4f77)",
    category: "Theme",
    shortcut: "",
    run: () => {
      activateThemeExtension(null);
      setStatus("Theme: Steel Blue ✓");
    },
  });
  for (const ext of EXTENSIONS_CATALOG) {
    if (ext.theme) {
      cmds.push({
        title: `Theme: ${ext.name}`,
        category: "Theme",
        shortcut: hasExt(ext.id) ? "Active" : "",
        run: () => {
          activateThemeExtension(ext.id);
          setStatus(`Theme: ${ext.name} ✓`);
        },
      });
    }
  }

  return cmds;
}

function renderPaletteList() {
  const q = cmdInput.value.trim().toLowerCase();
  const all = getPaletteCommands();
  filteredCmds = all.filter(
    (c) => !q || c.title.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
  );
  if (cmdSelectedIdx >= filteredCmds.length) cmdSelectedIdx = 0;

  cmdListEl.innerHTML = "";
  if (filteredCmds.length === 0) {
    cmdListEl.innerHTML = `<div class="empty-hint">No matching commands</div>`;
    return;
  }

  filteredCmds.forEach((cmd, idx) => {
    const row = document.createElement("div");
    row.className = `cmd-item ${idx === cmdSelectedIdx ? "selected" : ""}`;
    row.innerHTML = `
      <div class="cmd-item-left">
        <span class="cmd-cat">${cmd.category}</span>
        <span>${escapeHtml(cmd.title)}</span>
      </div>
      <span class="cmd-key">${cmd.shortcut}</span>
    `;
    row.onmouseenter = () => {
      cmdSelectedIdx = idx;
      cmdListEl.querySelectorAll(".cmd-item").forEach((el, i) => el.classList.toggle("selected", i === idx));
    };
    row.onclick = () => {
      closeCommandPalette();
      cmd.run();
    };
    cmdListEl.appendChild(row);
  });

  const activeEl = cmdListEl.children[cmdSelectedIdx];
  if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
}

function openCommandPalette() {
  hideContextMenu();
  cmdInput.value = "";
  cmdSelectedIdx = 0;
  cmdModal.classList.remove("hidden");
  renderPaletteList();
  cmdInput.focus();
}

function closeCommandPalette() {
  cmdModal.classList.add("hidden");
}

cmdInput.addEventListener("input", () => {
  cmdSelectedIdx = 0;
  renderPaletteList();
});

cmdInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (filteredCmds.length) {
      cmdSelectedIdx = (cmdSelectedIdx + 1) % filteredCmds.length;
      renderPaletteList();
    }
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (filteredCmds.length) {
      cmdSelectedIdx = (cmdSelectedIdx - 1 + filteredCmds.length) % filteredCmds.length;
      renderPaletteList();
    }
  } else if (e.key === "Enter") {
    e.preventDefault();
    const chosen = filteredCmds[cmdSelectedIdx];
    if (chosen) {
      closeCommandPalette();
      chosen.run();
    }
  } else if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    closeCommandPalette();
    editor.focus();
  }
});

cmdModal.addEventListener("click", (e) => {
  if (e.target === cmdModal) closeCommandPalette();
});

// --- FIND & REPLACE (Ctrl+F / Ctrl+H + Bright Match Highlighting) ---
function computeMatches() {
  const query = findInput.value;
  findMatches = [];
  if (!query) {
    findIndex = -1;
    findCountEl.textContent = "0/0";
    return;
  }

  const hay = matchCase ? editor.value : editor.value.toLowerCase();
  const needle = matchCase ? query : query.toLowerCase();
  let pos = 0;

  while ((pos = hay.indexOf(needle, pos)) !== -1) {
    findMatches.push({ start: pos, end: pos + query.length });
    pos += query.length || 1;
  }

  if (findMatches.length === 0) {
    findIndex = -1;
    findCountEl.textContent = "0/0";
  } else {
    if (findIndex < 0 || findIndex >= findMatches.length) findIndex = 0;
    findCountEl.textContent = `${findIndex + 1}/${findMatches.length}`;
  }
}

function jumpToMatch(idx) {
  if (findMatches.length === 0) {
    updateHighlight();
    return;
  }
  findIndex = (idx + findMatches.length) % findMatches.length;
  const m = findMatches[findIndex];
  findCountEl.textContent = `${findIndex + 1}/${findMatches.length}`;

  const lineBefore = editor.value.slice(0, m.start).split("\n").length - 1;
  const lineHeight = parseFloat(getComputedStyle(editor).lineHeight) || 20;
  editor.scrollTop = Math.max(0, lineBefore * lineHeight - editor.clientHeight / 3);
  lineNumbers.scrollTop = editor.scrollTop;
  highlightEl.scrollTop = editor.scrollTop;
  editor.setSelectionRange(m.start, m.end);
  updateHighlight();
  updateStatusBar();
}

function openFindBar(showReplace = false) {
  closeInlineAIEdit(false);
  findBar.classList.remove("hidden");
  replaceRow.classList.toggle("hidden", !showReplace);

  const sel = editor.value.slice(editor.selectionStart, editor.selectionEnd);
  if (sel && !sel.includes("\n")) findInput.value = sel;

  computeMatches();
  updateHighlight();
  findInput.focus();
  findInput.select();
}

function closeFindBar(refocus = true) {
  findBar.classList.add("hidden");
  updateHighlight();
  if (refocus) editor.focus();
}

findInput.addEventListener("input", () => {
  findIndex = 0;
  computeMatches();
  if (findMatches.length > 0) {
    jumpToMatch(0);
  } else {
    updateHighlight();
  }
});

findInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    computeMatches();
    jumpToMatch(e.shiftKey ? findIndex - 1 : findIndex + 1);
  } else if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    closeFindBar(true);
  }
});

replaceInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    document.getElementById("replace-one").click();
  } else if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    closeFindBar(true);
  }
});

findCaseBtn.onclick = () => {
  matchCase = !matchCase;
  findCaseBtn.classList.toggle("active", matchCase);
  computeMatches();
  if (findMatches.length > 0) {
    jumpToMatch(0);
  } else {
    updateHighlight();
  }
};

document.getElementById("find-prev").onclick = () => {
  computeMatches();
  jumpToMatch(findIndex - 1);
};
document.getElementById("find-next").onclick = () => {
  computeMatches();
  jumpToMatch(findIndex + 1);
};
document.getElementById("find-toggle-rep").onclick = () => {
  replaceRow.classList.toggle("hidden");
  if (!replaceRow.classList.contains("hidden")) replaceInput.focus();
};
document.getElementById("find-close").onclick = () => closeFindBar(true);

document.getElementById("replace-one").onclick = () => {
  computeMatches();
  if (findMatches.length === 0) return;
  const m = findMatches[findIndex >= 0 ? findIndex : 0];
  const rep = replaceInput.value;
  editor.value = editor.value.slice(0, m.start) + rep + editor.value.slice(m.end);
  editor.dispatchEvent(new Event("input"));
  computeMatches();
  if (findMatches.length > 0) {
    jumpToMatch(findIndex);
  } else {
    updateHighlight();
  }
  setStatus("Replaced 1 match ✓");
};

document.getElementById("replace-all").onclick = () => {
  const query = findInput.value;
  if (!query) return;
  computeMatches();
  const count = findMatches.length;
  if (count === 0) return;

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, matchCase ? "g" : "gi");
  editor.value = editor.value.replace(regex, () => replaceInput.value);
  editor.dispatchEvent(new Event("input"));
  computeMatches();
  updateHighlight();
  setStatus(`Replaced ${count} match${count === 1 ? "" : "es"} ✓`);
};

// --- GLOBAL KEYBOARD SHORTCUTS (Priority Ordered) ---
window.addEventListener("keydown", (e) => {
  const combo = `${e.ctrlKey ? "ctrl+" : ""}${e.shiftKey ? "shift+" : ""}${e.altKey ? "alt+" : ""}${e.key.toLowerCase()}`;

  if (combo === "ctrl+shift+p") {
    e.preventDefault();
    openCommandPalette();
    return;
  }
  if (combo === "ctrl+shift+n") {
    e.preventDefault();
    createNewThread(true);
    return;
  }
  if (combo === "ctrl+k") {
    e.preventDefault();
    openInlineAIEdit();
    return;
  }
  if (combo === "ctrl+f") {
    e.preventDefault();
    openFindBar(false);
    return;
  }
  if (combo === "ctrl+h") {
    e.preventDefault();
    openFindBar(true);
    return;
  }
  if (combo === keybindings.save) {
    e.preventDefault();
    saveFile();
    return;
  }
  if (combo === "ctrl+n") {
    e.preventDefault();
    openFsModal("file", currentDir);
    return;
  }
  if (combo === "ctrl+shift+x") {
    e.preventDefault();
    switchSidebar("extensions");
    return;
  }
  if (combo === "ctrl+shift+o" || (combo === keybindings.openFolder && combo !== "ctrl+k")) {
    e.preventDefault();
    openFolderDialog();
    return;
  }
  if (combo === keybindings.openFile) {
    e.preventDefault();
    openFileDialog();
    return;
  }
  if (combo === keybindings.toggleAI) {
    e.preventDefault();
    workspace.classList.toggle("hide-ai");
    return;
  }
  if (combo === keybindings.closeTab) {
    e.preventDefault();
    if (activeTabPath) closeTab(activeTabPath);
    return;
  }
  if (combo === "shift+alt+f" && hasExt("rustor.formatter")) {
    e.preventDefault();
    formatActiveCode();
    return;
  }
  if (e.key === "F5") {
    e.preventDefault();
    runActiveFile();
    return;
  }
  if (e.ctrlKey && e.key === "`") {
    e.preventDefault();
    toggleTerminal();
    return;
  }

  if (e.key === "Escape") {
    if (!ctxMenu.classList.contains("hidden")) {
      e.preventDefault();
      hideContextMenu();
    } else if (!confirmModal.classList.contains("hidden")) {
      e.preventDefault();
      closeConfirmModal(false);
    } else if (!cmdModal.classList.contains("hidden")) {
      e.preventDefault();
      closeCommandPalette();
    } else if (!fsModal.classList.contains("hidden")) {
      e.preventDefault();
      closeFsModal();
    } else if (!authModal.classList.contains("hidden")) {
      e.preventDefault();
      authModal.classList.add("hidden");
    } else if (!inlineAiBar.classList.contains("hidden")) {
      e.preventDefault();
      closeInlineAIEdit(true);
    } else if (!findBar.classList.contains("hidden")) {
      e.preventDefault();
      closeFindBar(true);
    } else if (acSuggestion) {
      e.preventDefault();
      lastScannedCode = editor.value;
      clearAutocomplete();
      setStatus("Suggestion dismissed");
    } else if (!terminalPanel.classList.contains("hidden")) {
      e.preventDefault();
      terminalPanel.classList.add("hidden");
    }
  }
});

// --- AUTH (GitHub & Google via Supabase + Localhost OAuth) ---
const SUPABASE_URL = "https://kmqlvorgvkwjmsjtqrff.supabase.co";

const accountBtn = document.getElementById("account-btn");
const authModal = document.getElementById("auth-modal");
const closeModalBtn = document.getElementById("close-modal");
const loggedOutView = document.getElementById("auth-logged-out");
const loggedInView = document.getElementById("auth-logged-in");
const authMsg = document.getElementById("auth-msg");

function renderAccountUI() {
  if (currentUser) {
    accountBtn.textContent = `👤 ${currentUser.name}`;
    loggedOutView.classList.add("hidden");
    loggedInView.classList.remove("hidden");
    document.getElementById("profile-name").textContent = currentUser.name;
    document.getElementById("profile-email").textContent = currentUser.email || "";
    document.getElementById("profile-provider").textContent = `Signed in via ${currentUser.provider}`;
    document.getElementById("profile-avatar").src =
      currentUser.avatar || "https://avatars.githubusercontent.com/u/0?v=4";
  } else {
    accountBtn.textContent = "Sign In";
    loggedOutView.classList.remove("hidden");
    loggedInView.classList.add("hidden");
  }
  updateLangGreeting();
}

async function saveUser(user) {
  currentUser = user;
  const path = await invoke("get_config_file", { name: "user.json" });
  await invoke("write_file", { path, content: JSON.stringify(user, null, 2) });
  renderAccountUI();
}

async function loadSavedUser() {
  try {
    const path = await invoke("get_config_file", { name: "user.json" });
    const raw = await invoke("read_file", { path });
    currentUser = JSON.parse(raw);
    renderAccountUI();
  } catch {
    currentUser = null;
    updateLangGreeting();
  }
}

async function loginWithProvider(provider) {
  try {
    authMsg.textContent = `Opening ${provider} in your browser...`;
    const listenerPromise = invoke("start_oauth_listener");
    const authUrl = `${SUPABASE_URL}/auth/v1/authorize?provider=${provider}&redirect_to=http://localhost:54321/callback`;
    await invoke("open_browser", { url: authUrl });

    const query = await listenerPromise;
    const params = new URLSearchParams(query);
    if (params.get("error")) {
      throw new Error(params.get("error_description") || params.get("error"));
    }
    const accessToken = params.get("access_token");
    if (!accessToken) throw new Error("No access token returned");

    const base64 = accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const data = JSON.parse(atob(base64));
    const meta = data.user_metadata || {};

    await saveUser({
      name: meta.full_name || meta.user_name || data.email,
      email: data.email,
      avatar: meta.avatar_url || "",
      provider,
    });
    authMsg.textContent = "";
    authModal.classList.add("hidden");
    setStatus(`Welcome, ${currentUser.name}`);
  } catch (err) {
    authMsg.textContent = "Sign-in failed: " + err;
  }
}

accountBtn.onclick = () => {
  authMsg.textContent = "";
  authModal.classList.remove("hidden");
};
closeModalBtn.onclick = () => authModal.classList.add("hidden");
document.getElementById("btn-github").onclick = () => loginWithProvider("github");
document.getElementById("btn-google").onclick = () => loginWithProvider("google");

document.getElementById("btn-demo").onclick = async () => {
  await saveUser({
    name: "SudoVrytas",
    email: "local@rustor.dev",
    avatar: "https://avatars.githubusercontent.com/u/9919?v=4",
    provider: "Local Preview",
  });
  authModal.classList.add("hidden");
  setStatus("Signed in (Local Preview)");
};

document.getElementById("btn-signout").onclick = async () => {
  await saveUser(null);
  authModal.classList.add("hidden");
  setStatus("Signed out");
};

loadSavedUser();

// --- INTERACTIVE TERMINAL / OUTPUT (F5 to Run, Stop Button, Missing Runtime Detector + Language Guard) ---
const terminalPanel = document.getElementById("terminal-panel");
const terminalOutput = document.getElementById("terminal-output");
const terminalInput = document.getElementById("terminal-input");

let isProcessRunning = false;

const RUNTIME_REQUIREMENTS = {
  py: { name: "Python", tools: ["python", "py", "python3"], install: "winget install -e --id Python.Python.3.12" },
  js: { name: "Node.js", tools: ["node"], install: "winget install -e --id OpenJS.NodeJS.LTS" },
  mjs: { name: "Node.js", tools: ["node"], install: "winget install -e --id OpenJS.NodeJS.LTS" },
  cjs: { name: "Node.js", tools: ["node"], install: "winget install -e --id OpenJS.NodeJS.LTS" },
  ts: { name: "Node.js / TypeScript (npx)", tools: ["npx", "node"], install: "winget install -e --id OpenJS.NodeJS.LTS" },
  tsx: { name: "Node.js / TypeScript (npx)", tools: ["npx", "node"], install: "winget install -e --id OpenJS.NodeJS.LTS" },
  php: { name: "PHP", tools: ["php"], install: "winget install -e --id PHP.PHP.8.3" },
  rb: { name: "Ruby", tools: ["ruby"], install: "winget install -e --id RubyInstallerTeam.Ruby.3.3" },
  dart: { name: "Dart SDK", tools: ["dart"], install: "winget install -e --id Google.DartSDK" },
  cpp: { name: "C++ Compiler (g++)", tools: ["g++"], install: "winget install -e --id BrechtSanders.WinLibs.POSIX.UCRT" },
  cc: { name: "C++ Compiler (g++)", tools: ["g++"], install: "winget install -e --id BrechtSanders.WinLibs.POSIX.UCRT" },
  cxx: { name: "C++ Compiler (g++)", tools: ["g++"], install: "winget install -e --id BrechtSanders.WinLibs.POSIX.UCRT" },
  c: { name: "C Compiler (gcc)", tools: ["gcc"], install: "winget install -e --id BrechtSanders.WinLibs.POSIX.UCRT" },
  rs: { name: "Rust Compiler (rustc)", tools: ["rustc"], install: "winget install -e --id Rustlang.Rustup" },
  go: { name: "Go", tools: ["go"], install: "winget install -e --id GoLang.Go" },
  zig: { name: "Zig", tools: ["zig"], install: "winget install -e --id zig.zig" },
  nim: { name: "Nim", tools: ["nim"], install: "winget install -e --id Nim.Nim" },
  v: { name: "V", tools: ["v"], install: "Download from https://vlang.io" },
  d: { name: "D Compiler (rdmd)", tools: ["rdmd"], install: "winget install -e --id DLang.DMD" },
  cr: { name: "Crystal", tools: ["crystal"], install: "Download from https://crystal-lang.org" },
  f90: { name: "Fortran (gfortran)", tools: ["gfortran"], install: "winget install -e --id BrechtSanders.WinLibs.POSIX.UCRT" },
  f95: { name: "Fortran (gfortran)", tools: ["gfortran"], install: "winget install -e --id BrechtSanders.WinLibs.POSIX.UCRT" },
  java: { name: "Java JDK (java)", tools: ["java"], install: "winget install -e --id Microsoft.OpenJDK.21" },
  kt: { name: "Kotlin Compiler (kotlinc)", tools: ["kotlinc"], install: "winget install -e --id JetBrains.Kotlin.Compiler" },
  scala: { name: "Scala", tools: ["scala"], install: "winget install -e --id Scala.Scala" },
  groovy: { name: "Apache Groovy", tools: ["groovy"], install: "Download from https://groovy-lang.org" },
  clj: { name: "Clojure", tools: ["clojure"], install: "Download from https://clojure.org" },
  cs: { name: ".NET SDK (dotnet)", tools: ["dotnet"], install: "winget install -e --id Microsoft.DotNet.SDK.8" },
  fsx: { name: ".NET SDK (dotnet)", tools: ["dotnet"], install: "winget install -e --id Microsoft.DotNet.SDK.8" },
  swift: { name: "Swift", tools: ["swift"], install: "winget install -e --id Swift.Toolchain" },
  lua: { name: "Lua", tools: ["lua"], install: "winget install -e --id DEVCOM.Lua" },
  pl: { name: "Perl", tools: ["perl"], install: "winget install -e --id StrawberryPerl.StrawberryPerl" },
  r: { name: "R (Rscript)", tools: ["Rscript"], install: "winget install -e --id RProject.R" },
  jl: { name: "Julia", tools: ["julia"], install: "winget install -e --id Julialang.Julia" },
  ex: { name: "Elixir", tools: ["elixir"], install: "winget install -e --id ElixirLang.Elixir" },
  exs: { name: "Elixir", tools: ["elixir"], install: "winget install -e --id ElixirLang.Elixir" },
  hs: { name: "Haskell (GHC)", tools: ["runghc"], install: "winget install -e --id Haskell.GHCup" },
  ml: { name: "OCaml", tools: ["ocaml"], install: "Download from https://ocaml.org" },
  rkt: { name: "Racket", tools: ["racket"], install: "winget install -e --id Racket.Racket" },
  sh: { name: "Bash Shell (Git Bash / WSL)", tools: ["bash"], install: "winget install -e --id Git.Git" },
};

async function checkRuntimeForFile(filePath) {
  const ext = (filePath || "").split(".").pop().toLowerCase();
  const req = RUNTIME_REQUIREMENTS[ext];
  if (!req) return { ok: true };

  const isWindows = /Win/i.test(navigator.platform || navigator.userAgent);

  for (const tool of req.tools) {
    try {
      const checkCmd = isWindows ? `where ${tool}` : `command -v ${tool}`;
      const res = await invoke("run_command", { cmd: checkCmd, cwd: currentDir || "" });
      if (res?.stdout && res.stdout.trim().length > 0) {
        return { ok: true };
      }
    } catch {}
  }

  return { ok: false, req };
}

terminalOutput.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  e.stopPropagation();
  const sel = window.getSelection()?.toString() || "";
  const items = [
    {
      label: sel ? "📋 Copy Selection" : "📋 Copy All Output",
      disabled: !terminalOutput.textContent,
      action: () => {
        copyTextToClipboard(sel || terminalOutput.textContent);
        setStatus("Terminal copied ✓");
      },
    },
    { label: "Clear Terminal", action: () => (terminalOutput.textContent = "") },
  ];
  if (isProcessRunning) {
    items.push({ sep: true });
    items.push({ label: "■ Stop Running Process", danger: true, action: () => stopRunningProcess() });
  }
  items.push({ sep: true });
  items.push({ label: "Close Terminal", shortcut: "Esc", action: () => terminalPanel.classList.add("hidden") });
  showContextMenu(e.clientX, e.clientY, items);
});

function setRunningUI(running) {
  isProcessRunning = running;
  stopBtn.classList.toggle("hidden", !running);
  termStopBtn.classList.toggle("hidden", !running);
  sbRunningBtn.classList.toggle("hidden", !running);
  terminalInput.placeholder = running
    ? "Type input for running program and press Enter..."
    : "Run a command (e.g. python --version, dir) and press Enter...";
}

async function stopRunningProcess() {
  try {
    const killed = await invoke("stop_process");
    setRunningUI(false);
    setStatus(killed ? "Stopped ■" : "Ready");
  } catch (err) {
    appendTerm("[Stop error] " + err);
  }
}

stopBtn.onclick = stopRunningProcess;
termStopBtn.onclick = stopRunningProcess;
sbRunningBtn.onclick = stopRunningProcess;

function appendTermRaw(text) {
  terminalOutput.textContent += text;
  terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

function appendTerm(text) {
  appendTermRaw(text + "\n");
}

function openTerminal() {
  terminalPanel.classList.remove("hidden");
}

function toggleTerminal() {
  terminalPanel.classList.toggle("hidden");
  if (!terminalPanel.classList.contains("hidden")) terminalInput.focus();
}

(async () => {
  try {
    await listen("term-output", (event) => {
      appendTermRaw(event.payload);
    });
    await listen("term-exit", (event) => {
      setRunningUI(false);
      const code = event.payload;
      appendTerm(`\n[Finished with exit code ${code}]\n`);
      setStatus(code === 0 ? "Run ✓" : `Exit ${code}`);
    });
  } catch (err) {
    appendTerm("[Listener error] " + err);
  }
})();

function detectCodeLanguage(code) {
  const scores = { Python: 0, JavaScript: 0, "C++": 0, C: 0, Rust: 0, Java: 0 };

  if (/^\s*def\s+\w+\s*\(.*\)\s*:/m.test(code)) scores.Python += 3;
  if (/^\s*(elif\b|except\b|from\s+\w+\s+import\b)/m.test(code)) scores.Python += 3;
  if (/\bprint\s*\(/.test(code) && !/\bconsole\.log\b/.test(code)) scores.Python += 2;
  if (/\b(range|len|input)\s*\(/.test(code)) scores.Python += 1;
  if (/^\s*(if|for|while)\b.*:\s*$/m.test(code)) scores.Python += 2;
  if (/\b(True|False|None)\b/.test(code)) scores.Python += 1;

  if (/\bconsole\.log\s*\(/.test(code)) scores.JavaScript += 3;
  if (/\b(const|let|var)\s+\w+\s*=/.test(code)) scores.JavaScript += 2;
  if (/\bfunction\s+\w*\s*\(.*\)\s*\{/.test(code) || /=>\s*\{/.test(code)) scores.JavaScript += 3;
  if (/\b(document|window)\./.test(code)) scores.JavaScript += 2;
  if (/===|!==/.test(code)) scores.JavaScript += 1;

  if (/#include\s*<(iostream|vector|bits\/stdc\+\+\.h)>/.test(code)) scores["C++"] += 4;
  if (/\b(std::|cout\s*<<|cin\s*>>|using\s+namespace\s+std)/.test(code)) scores["C++"] += 3;

  if (/#include\s*<stdio\.h>/.test(code)) scores.C += 4;
  if (/\b(printf|scanf)\s*\(/.test(code)) scores.C += 2;

  if (/\bfn\s+main\s*\(\s*\)/.test(code)) scores.Rust += 4;
  if (/\bprintln!\s*\(/.test(code) || /\blet\s+mut\s+/.test(code)) scores.Rust += 3;

  if (/\bpublic\s+class\s+\w+/.test(code) || /\bpublic\s+static\s+void\s+main\b/.test(code)) scores.Java += 4;
  if (/\bSystem\.out\.println\s*\(/.test(code)) scores.Java += 3;

  let bestLang = null;
  let bestScore = 0;
  for (const [lang, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score;
      bestLang = lang;
    }
  }
  return bestScore >= 2 ? { lang: bestLang, score: bestScore, scores } : null;
}

async function runActiveFile() {
  if (!activeTabPath) {
    openTerminal();
    appendTerm("[Rustor] No file open to run.");
    return;
  }

  const expectedLang = detectLanguage(activeTabPath);
  const detected = detectCodeLanguage(editor.value);

  const isCompatible =
    !detected ||
    !expectedLang ||
    detected.lang === expectedLang ||
    (expectedLang === "C++" && detected.lang === "C") ||
    (["TypeScript", "React JSX", "TypeScript JSX"].includes(expectedLang) && detected.lang === "JavaScript");

  if (!isCompatible && detected.score > (detected.scores[expectedLang] || 0)) {
    const extHints = { Python: ".py", JavaScript: ".js", "C++": ".cpp", C: ".c", Rust: ".rs", Java: ".java" };
    const neededExt = extHints[detected.lang] || detected.lang;
    openTerminal();
    appendTerm(`⛔ [Language Guard] Blocked execution of ${getFileName(activeTabPath)}.`);
    appendTerm(`   This is a ${expectedLang} file, but the code looks like ${detected.lang}.`);
    appendTerm(`   Move this code to a ${neededExt} file (or rename this file) to run it.\n`);
    setStatus(`⛔ ${detected.lang} code in ${expectedLang} file`);
    return;
  }

  // Check if the required compiler/runtime is installed on this system
  const runtimeCheck = await checkRuntimeForFile(activeTabPath);
  if (!runtimeCheck.ok) {
    const { name, tools, install } = runtimeCheck.req;
    const isWindows = /Win/i.test(navigator.platform || navigator.userAgent);
    openTerminal();
    appendTerm(`⚠ [Missing Runtime] ${name} (${tools[0]}) is not installed on your system.`);
    if (isWindows) {
      appendTerm(`   Install it in Command Prompt, then restart Rustor:`);
      appendTerm(`   ${install}\n`);
    } else {
      appendTerm(`   Install ${name} using your system package manager (Homebrew/apt/dnf), then restart Rustor.\n`);
    }
    setStatus(`⚠ ${tools[0]} not installed`);
    return;
  }

  await saveFile();
  openTerminal();
  setRunningUI(true);
  terminalInput.focus();
  appendTerm(`▶ Running ${getFileName(activeTabPath)}...`);
  setStatus("Running...");

  try {
    await invoke("run_file", { path: activeTabPath });
  } catch (err) {
    setRunningUI(false);
    const msg = String(err);
    if (msg.toLowerCase().includes("program not found")) {
      appendTerm(`⚠ [Missing Runtime] The supporting compiler/runtime for ${getFileName(activeTabPath)} is not installed on your system.\n`);
      setStatus("⚠ Runtime missing");
    } else {
      appendTerm("[Error] " + err + "\n");
      setStatus("Run failed");
    }
  }
}

document.getElementById("run-btn").onclick = runActiveFile;
document.getElementById("menu-toggle-terminal").onclick = toggleTerminal;
document.getElementById("term-clear").onclick = () => (terminalOutput.textContent = "");
document.getElementById("term-close").onclick = () => terminalPanel.classList.add("hidden");

terminalInput.addEventListener("keydown", async (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    e.stopPropagation();
    const val = terminalInput.value;
    terminalInput.value = "";

    if (isProcessRunning) {
      appendTerm(val);
      try {
        await invoke("send_stdin", { input: val });
      } catch (err) {
        appendTerm("[stdin error] " + err);
      }
      return;
    }

    if (!val.trim()) return;
    const cmd = val.trim();
    appendTerm(`> ${cmd}`);
    try {
      const res = await invoke("run_command", { cmd, cwd: currentDir || "" });
      if (res.stdout) appendTerm(res.stdout.trimEnd());
      if (res.stderr) appendTerm(res.stderr.trimEnd());
    } catch (err) {
      appendTerm("[Error] " + err);
    }
  }
});

// --- RUSTOR AI (Groq Ultra-Fast + Chat Threads + Delimiter Scanner + Allow/Deny Edits + BYOK) ---
const PROVIDERS = {
  groq: {
    name: "Groq (Ultra-Fast ~200ms)",
    url: "https://console.groq.com/keys",
    placeholder: "gsk_...",
    steps: [
      "Click the button below to open Groq Console.",
      "Sign in (Free) and click 'Create API Key'.",
      "Copy the gsk_... key and paste it below for Cursor-speed autocomplete.",
    ],
  },
  gemini: {
    name: "Google Gemini",
    url: "https://aistudio.google.com/apikey",
    placeholder: "AIza...",
    steps: [
      "Click the button below to open Google AI Studio.",
      "Sign in with your Google account and click 'Create API key'.",
      "Copy the key (starts with AIza) and paste it below.",
    ],
  },
  openrouter: {
    name: "OpenRouter (Free & Paid Models)",
    url: "https://openrouter.ai/keys",
    placeholder: "sk-or-...",
    steps: [
      "Click the button below to open OpenRouter Keys.",
      "Sign in and click 'Create Key' (free models need $0 balance).",
      "Copy the sk-or-... key and paste it below.",
    ],
  },
  openai: {
    name: "OpenAI (ChatGPT)",
    url: "https://platform.openai.com/api-keys",
    placeholder: "sk-proj-...",
    steps: [
      "Click the button below to open OpenAI Platform.",
      "Sign in and click '+ Create new secret key'.",
      "Copy the sk-... key and paste it below.",
    ],
  },
  anthropic: {
    name: "Anthropic (Claude)",
    url: "https://console.anthropic.com/settings/keys",
    placeholder: "sk-ant-...",
    steps: [
      "Click the button below to open Anthropic Console.",
      "Go to API Keys and click '+ Create Key'.",
      "Copy the sk-ant-... key and paste it below.",
    ],
  },
  deepseek: {
    name: "DeepSeek",
    url: "https://platform.deepseek.com/api_keys",
    placeholder: "sk-...",
    steps: [
      "Click the button below to open DeepSeek Platform.",
      "Sign in and click 'Create new API key'.",
      "Copy the key and paste it below.",
    ],
  },
  xai: {
    name: "xAI (Grok)",
    url: "https://console.x.ai/",
    placeholder: "xai-...",
    steps: [
      "Click the button below to open xAI Console.",
      "Go to API Keys and create a new key.",
      "Copy the xai-... key and paste it below.",
    ],
  },
};

const MODELS = [
  // --- FREE & FAST TIER (5) ---
  { id: "openai/gpt-oss-20b", label: "⚡ Groq: GPT-OSS 20B (Fastest / Free)", provider: "groq" },
  { id: "openai/gpt-oss-120b", label: "⚡ Groq: GPT-OSS 120B (Smart / Free)", provider: "groq" },
  { id: "qwen/qwen3.8-27b", label: "⚡ Groq: Qwen 3.8 27B (Fast / Free)", provider: "groq" },
  { id: "gemini-3.5-flash-lite", label: "✨ Google: Gemini 3.5 Flash-Lite (Free Tier)", provider: "gemini" },
  { id: "gemini-3.8-flash", label: "✨ Google: Gemini 3.8 Flash (Latest)", provider: "gemini" },

  // --- PAID / PRO TIER (8) ---
  { id: "gpt-6.2-sol", label: "💎 OpenAI: GPT-6.2 Sol (Coding)", provider: "openai" },
  { id: "gpt-6-luna", label: "💎 OpenAI: GPT-6 Luna (Fast & Cheap)", provider: "openai" },
  { id: "gpt-6.2-astra", label: "💎 OpenAI: GPT-6.2 Astra (Flagship)", provider: "openai" },
  { id: "claude-sonnet-5-5", label: "💎 Anthropic: Claude Sonnet 5.5 (Best Coder)", provider: "anthropic" },
  { id: "claude-haiku-5-5", label: "💎 Anthropic: Claude Haiku 5.5 (Fast)", provider: "anthropic" },
  { id: "deepseek-flash", label: "💎 DeepSeek: V4.1 Flash (Ultra-Cheap)", provider: "deepseek" },
  { id: "deepseek-v4-pro", label: "💎 DeepSeek: V4 Pro (Deep Think)", provider: "deepseek" },
  { id: "grok-4.7", label: "💎 xAI: Grok 4.7 (Code & Chat)", provider: "xai" },
];

let aiConfig = { model: "openai/gpt-oss-20b", keys: {} };

const modelSelect = document.getElementById("model-select");
const aiDrawer = document.getElementById("ai-settings-drawer");
const guideTitle = document.getElementById("guide-title");
const guideStatus = document.getElementById("guide-status");
const guideSteps = document.getElementById("guide-steps");
const guideLinkBtn = document.getElementById("guide-link-btn");
const providerKeyInput = document.getElementById("provider-key-input");
const chatLog = document.getElementById("chat-log");
const chatInput = document.getElementById("chat-input");
const sendBtn = document.getElementById("send-btn");
const includeFileChk = document.getElementById("include-file");

function getActiveModel() {
  return MODELS.find((m) => m.id === aiConfig.model) || MODELS[0];
}

// --- AI CHAT THREADS (New Thread, Switcher, Persistence) ---
function getActiveThread() {
  let thread = chatThreads.find((t) => t.id === activeThreadId);
  if (!thread) {
    thread = {
      id: `t_${Date.now()}`,
      title: "New Thread",
      messages: [],
    };
    chatThreads.unshift(thread);
    activeThreadId = thread.id;
  }
  return thread;
}

function renderThreadSelect() {
  threadSelect.innerHTML = "";
  for (const t of chatThreads) {
    const opt = document.createElement("option");
    opt.value = t.id;
    const count = t.messages.length ? ` (${t.messages.length})` : "";
    opt.textContent = `💬 ${t.title}${count}`;
    if (t.id === activeThreadId) opt.selected = true;
    threadSelect.appendChild(opt);
  }
}

function renderActiveThread() {
  const thread = getActiveThread();
  chatLog.innerHTML = "";

  if (thread.messages.length === 0) {
    addChatMsg(
      "ai",
      "Clean thread ready! Ask Rustor AI anything, press Ctrl+K for inline diffs, or right-click code for quick AI actions."
    );
  } else {
    for (const msg of thread.messages) {
      if (msg.role === "user") {
        addChatMsg("user", msg.text);
      } else {
        const div = addChatMsg("ai", "");
        renderAIReply(div, msg.text);
      }
    }
  }
  renderThreadSelect();
  chatLog.scrollTop = chatLog.scrollHeight;
}

async function saveThreads() {
  try {
    const path = await invoke("get_config_file", { name: "threads.json" });
    await invoke("write_file", {
      path,
      content: JSON.stringify({ activeThreadId, threads: chatThreads.slice(0, 30) }, null, 2),
    });
  } catch {}
}

async function loadThreads() {
  try {
    const path = await invoke("get_config_file", { name: "threads.json" });
    const data = JSON.parse(await invoke("read_file", { path }));
    if (Array.isArray(data?.threads) && data.threads.length > 0) {
      chatThreads = data.threads;
      activeThreadId = data.activeThreadId || chatThreads[0].id;
    }
  } catch {}
  if (chatThreads.length === 0) {
    chatThreads = [{ id: `t_${Date.now()}`, title: "New Thread", messages: [] }];
    activeThreadId = chatThreads[0].id;
  }
  renderActiveThread();
}

async function createNewThread(focusInput = true) {
  workspace.classList.remove("hide-ai");
  const current = getActiveThread();
  if (current.messages.length === 0) {
    setStatus("Already on a clean thread");
    if (focusInput) chatInput.focus();
    return;
  }
  const fresh = {
    id: `t_${Date.now()}`,
    title: "New Thread",
    messages: [],
  };
  chatThreads.unshift(fresh);
  activeThreadId = fresh.id;
  renderActiveThread();
  await saveThreads();
  setStatus("New AI thread started ✓");
  if (focusInput) chatInput.focus();
}

async function deleteCurrentThread() {
  const current = getActiveThread();
  const label = current?.title ? `"${current.title}"` : "the current thread";
  const ok = await rustorConfirm(
    `Are you sure you want to permanently delete ${label}? This cannot be undone.`,
    {
      title: "⚡ Rustor Says..",
      okText: "Permanently Delete",
    }
  );
  if (!ok) return;

  const idx = chatThreads.findIndex((t) => t.id === activeThreadId);
  if (idx !== -1) chatThreads.splice(idx, 1);

  if (chatThreads.length === 0) {
    chatThreads.push({ id: `t_${Date.now()}`, title: "New Thread", messages: [] });
  }
  activeThreadId = chatThreads[0].id;
  renderActiveThread();
  await saveThreads();
  setStatus("Thread permanently deleted");
  chatInput.focus();
}

threadSelect.onchange = async () => {
  activeThreadId = threadSelect.value;
  renderActiveThread();
  await saveThreads();
  chatInput.focus();
};
newThreadBtn.onclick = () => createNewThread(true);
if (deleteThreadBtn) {
  deleteThreadBtn.title = "Permanently Delete Current Thread";
  deleteThreadBtn.setAttribute("aria-label", "Permanently Delete Current Thread");
  deleteThreadBtn.onclick = () => deleteCurrentThread();
}

async function callAI(promptText, signal, fast = false) {
  const model = getActiveModel();
  const key = aiConfig.keys[model.provider];
  if (!key) throw new Error(`Missing ${PROVIDERS[model.provider].name} API key.`);

  if (model.provider === "gemini") {
    const body = { contents: [{ parts: [{ text: promptText }] }] };
    if (fast) {
      body.generationConfig = { maxOutputTokens: 320, temperature: 0.1 };
    }
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model.id}:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
      }
    );
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  }

  if (model.provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: model.id,
        max_tokens: fast ? 320 : 2048,
        temperature: fast ? 0.1 : 0.7,
        messages: [{ role: "user", content: promptText }],
      }),
      signal,
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    return data.content?.[0]?.text || "";
  }

  const endpoints = {
    groq: "https://api.groq.com/openai/v1/chat/completions",
    openai: "https://api.openai.com/v1/chat/completions",
    deepseek: "https://api.deepseek.com/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions",
    xai: "https://api.x.ai/v1/chat/completions",
  };
  const body = {
    model: model.id,
    messages: [{ role: "user", content: promptText }],
  };
  if (fast && !model.id.startsWith("o3")) {
    body.max_tokens = 320;
    body.temperature = 0.1;
  }
  const res = await fetch(endpoints[model.provider], {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
    signal,
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || JSON.stringify(data.error));
  return data.choices?.[0]?.message?.content || "";
}

function scheduleAutocomplete() {
  if (!acToggleChk.checked) return;
  const model = getActiveModel();
  if (!aiConfig.keys[model.provider]) return;

  acTimer = setTimeout(triggerAutocomplete, 250);
}

async function triggerAutocomplete() {
  const snapshot = editor.value;
  if (snapshot.trim().length < 3 || snapshot === lastScannedCode) return;

  const lang = detectLanguage(activeTabPath) || "code";
  const cursorPos = editor.selectionStart;
  const codeWithCursor = snapshot.slice(0, cursorPos) + "<CURSOR>" + snapshot.slice(cursorPos);
  const localErrs = detectLocalErrors(snapshot, activeTabPath);
  const errHint = localErrs.length ? `\nDetected syntax issues:\n- ${localErrs.join("\n- ")}` : "";

  const scanPrompt = `You are a fast ${lang} IDE autocomplete & bug-fix engine.
Inspect the code (cursor is at <CURSOR>) for:
1. Unanswered # or // prompts/questions
2. Incomplete lines or statements
3. Syntax/logic errors${errHint}

Respond using ONLY ONE of these exact formats (no markdown fences):

If nothing needs fixing or completing:
ACTION: NONE

To append code at the end of the file:
ACTION: APPEND
REASON: <3-5 word summary>
<<<CODE>>>
<exact text to append>
<<<END>>>

To fix/update the file:
ACTION: FULL
REASON: <3-5 word summary>
<<<CODE>>>
<complete fixed file without <CURSOR>>
<<<END>>>

--- FILE ---
${codeWithCursor.slice(0, 3000)}`;

  acAbort = new AbortController();
  if (!localErrs.length) setStatus("⚡ AI scanning...");

  try {
    const raw = await callAI(scanPrompt, acAbort.signal, true);
    if (!raw || editor.value !== snapshot) return;

    const actionMatch = raw.match(/ACTION:\s*(NONE|APPEND|FULL)/i);
    if (!actionMatch || actionMatch[1].toUpperCase() === "NONE") {
      lastScannedCode = snapshot;
      setStatus(localErrs.length ? `⚠ ${localErrs[0]}` : "Ready");
      return;
    }

    const action = actionMatch[1].toUpperCase();
    const reasonMatch = raw.match(/REASON:\s*([^\n]+)/i);
    const reason = reasonMatch ? reasonMatch[1].trim() : "AI Suggestion";

    const codeMatch = raw.match(/<<<CODE>>>\r?\n?([\s\S]*?)<<<END>>>/);
    if (!codeMatch) {
      setStatus(localErrs.length ? `⚠ ${localErrs[0]}` : "Ready");
      return;
    }

    let payload = codeMatch[1].replace(/\r?\n$/, "").replace(/<CURSOR>/g, "");
    if (!payload.trim()) {
      setStatus(localErrs.length ? `⚠ ${localErrs[0]}` : "Ready");
      return;
    }

    let newCode = snapshot;
    let isAppend = false;
    let appendText = "";

    if (action === "APPEND") {
      isAppend = true;
      appendText = payload;
      newCode = snapshot + payload;
    } else {
      newCode = payload;
      if (newCode.startsWith(snapshot)) {
        isAppend = true;
        appendText = newCode.slice(snapshot.length);
      }
    }

    if (newCode.trim() === snapshot.trim()) {
      lastScannedCode = snapshot;
      setStatus(localErrs.length ? `⚠ ${localErrs[0]}` : "Ready");
      return;
    }

    acSuggestion = {
      code: newCode,
      reason,
      isAppend,
      appendText,
    };

    acLabel.textContent = `⚡ ${acSuggestion.reason}`;
    acBar.classList.remove("hidden");
    updateHighlight();
    setStatus("Tab to Allow • Esc to Deny");
  } catch (err) {
    if (err.name !== "AbortError") setStatus(localErrs.length ? `⚠ ${localErrs[0]}` : "Ready");
  }
}

function renderProviderGuide(autoOpenIfMissing = false) {
  const model = getActiveModel();
  const prov = PROVIDERS[model.provider];
  const savedKey = aiConfig.keys[model.provider] || "";

  guideTitle.textContent = `${prov.name} API Key`;
  guideStatus.textContent = savedKey ? "Key Saved ✓" : "Key Required";
  guideStatus.className = `guide-status ${savedKey ? "saved" : ""}`;

  guideSteps.innerHTML = "";
  for (const step of prov.steps) {
    const li = document.createElement("li");
    li.textContent = step;
    guideSteps.appendChild(li);
  }

  guideLinkBtn.textContent = `Get ${prov.name} API Key ↗`;
  guideLinkBtn.onclick = () => invoke("open_browser", { url: prov.url });

  providerKeyInput.placeholder = prov.placeholder;
  providerKeyInput.value = savedKey;

  if (autoOpenIfMissing && !savedKey) {
    aiDrawer.classList.remove("hidden");
  }
}

function populateModels() {
  modelSelect.innerHTML = "";
  for (const m of MODELS) {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = m.label;
    if (m.id === aiConfig.model) opt.selected = true;
    modelSelect.appendChild(opt);
  }
}

async function saveAIConfig() {
  const path = await invoke("get_config_file", { name: "ai.json" });
  await invoke("write_file", { path, content: JSON.stringify(aiConfig, null, 2) });
}

async function loadAIConfig() {
  try {
    const path = await invoke("get_config_file", { name: "ai.json" });
    const saved = JSON.parse(await invoke("read_file", { path }));
    if (saved) {
      if (saved.model && MODELS.some((m) => m.id === saved.model)) aiConfig.model = saved.model;
      aiConfig.keys = saved.keys || {};
      if (saved.geminiKey && !aiConfig.keys.gemini) aiConfig.keys.gemini = saved.geminiKey;
      if (saved.openrouterKey && !aiConfig.keys.openrouter) aiConfig.keys.openrouter = saved.openrouterKey;
    }
  } catch {}
  populateModels();
  renderProviderGuide(true);
}

function addChatMsg(role, text) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
  return div;
}

function getExtForLang(lang) {
  const map = {
    python: ".py", py: ".py",
    javascript: ".js", js: ".js",
    typescript: ".ts", ts: ".ts",
    html: ".html", htm: ".html",
    css: ".css",
    php: ".php",
    ruby: ".rb", rb: ".rb",
    dart: ".dart",
    cpp: ".cpp", "c++": ".cpp", cc: ".cpp",
    c: ".c",
    rust: ".rs", rs: ".rs",
    go: ".go", golang: ".go",
    zig: ".zig",
    nim: ".nim",
    java: ".java",
    kotlin: ".kt", kt: ".kt",
    scala: ".scala",
    groovy: ".groovy",
    csharp: ".cs", "c#": ".cs", cs: ".cs",
    fsharp: ".fsx", "f#": ".fsx",
    swift: ".swift",
    lua: ".lua",
    perl: ".pl",
    r: ".r",
    julia: ".jl",
    elixir: ".exs",
    haskell: ".hs",
    ocaml: ".ml",
    racket: ".rkt",
    fortran: ".f90",
    json: ".json",
    sh: ".sh", bash: ".sh",
    bat: ".bat", batch: ".bat",
    powershell: ".ps1", ps1: ".ps1",
  };
  return map[(lang || "").toLowerCase()] || "";
}

function renderAIReply(msgDiv, reply) {
  msgDiv.textContent = "";
  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(reply)) !== null) {
    const textBefore = reply.slice(lastIndex, match.index).trim();
    if (textBefore) {
      const p = document.createElement("div");
      p.textContent = textBefore;
      msgDiv.appendChild(p);
    }

    const lang = match[1] || "code";
    const proposedCode = match[2].replace(/\n$/, "");

    const card = document.createElement("div");
    card.className = "edit-card";

    const header = document.createElement("div");
    header.className = "edit-card-header";
    header.textContent = `⚡ Proposed Edit (${activeTabPath ? getFileName(activeTabPath) : lang})`;
    card.appendChild(header);

    const pre = document.createElement("pre");
    pre.className = "edit-code";
    pre.textContent = proposedCode;
    card.appendChild(pre);

    const actions = document.createElement("div");
    actions.className = "edit-actions";

    const allowBtn = document.createElement("button");
    allowBtn.className = "btn-allow";
    allowBtn.textContent = "✓ Allow";

    const denyBtn = document.createElement("button");
    denyBtn.className = "btn-deny";
    denyBtn.textContent = "✕ Deny";

    allowBtn.onclick = async () => {
      const neededExt = getExtForLang(lang);
      const currentExt =
        activeTabPath && activeTabPath.includes(".")
          ? "." + activeTabPath.split(".").pop().toLowerCase()
          : "";

      if (!activeTabPath) {
        const extLabel = neededExt || "source";
        const ok = await rustorConfirm(
          `No ${extLabel} file is open! Please create or open a ${extLabel} file (e.g. main${neededExt || ".txt"}) first before applying this code.`,
          { title: "⚡ Rustor Says..", okText: `Create ${extLabel} File` }
        );
        if (ok) {
          await openFsModal("file", currentDir);
          if (neededExt) {
            fsNameInput.value = `main${neededExt}`;
            fsNameInput.focus();
            fsNameInput.setSelectionRange(0, 4);
          }
        }
        return;
      }

      if (neededExt && currentExt && currentExt !== neededExt) {
        const ok = await rustorConfirm(
          `You currently have "${getFileName(activeTabPath)}" open, but this code is ${lang} (${neededExt}). Create a new ${neededExt} file first?`,
          { title: "⚡ Rustor Says..", okText: `Create ${neededExt} File` }
        );
        if (ok) {
          await openFsModal("file", currentDir);
          fsNameInput.value = `main${neededExt}`;
          fsNameInput.focus();
          fsNameInput.setSelectionRange(0, 4);
        }
        return;
      }

      const previousCode = editor.value;
      applyCodeToEditor(proposedCode);
      actions.innerHTML = "";
      const st = document.createElement("div");
      st.className = "edit-status allowed";
      const label = document.createElement("span");
      label.textContent = "✓ Applied to editor";
      const undoBtn = document.createElement("button");
      undoBtn.className = "btn-undo";
      undoBtn.textContent = "Undo";
      undoBtn.onclick = () => {
        applyCodeToEditor(previousCode);
        label.textContent = "↩ Reverted";
        undoBtn.remove();
      };
      st.appendChild(label);
      st.appendChild(undoBtn);
      actions.appendChild(st);
    };

    denyBtn.onclick = () => {
      actions.innerHTML = `<div class="edit-status denied"><span>✕ Edit denied</span></div>`;
      setStatus("AI edit denied");
    };

    actions.appendChild(allowBtn);
    actions.appendChild(denyBtn);
    card.appendChild(actions);
    msgDiv.appendChild(card);

    lastIndex = codeBlockRegex.lastIndex;
  }

  const textAfter = reply.slice(lastIndex).trim();
  if (textAfter) {
    const p = document.createElement("div");
    p.style.marginTop = lastIndex > 0 ? "8px" : "0";
    p.textContent = textAfter;
    msgDiv.appendChild(p);
  }

  chatLog.scrollTop = chatLog.scrollHeight;
}

async function sendAI() {
  const prompt = chatInput.value.trim();
  if (!prompt) return;

  const model = getActiveModel();
  if (!aiConfig.keys[model.provider]) {
    renderProviderGuide(true);
    addChatMsg("ai", `Please add your ${PROVIDERS[model.provider].name} API key in the setup box above first.`);
    return;
  }

  const thread = getActiveThread();
  const isFirstMessage = thread.messages.length === 0;
  if (isFirstMessage) {
    chatLog.innerHTML = "";
    thread.title = prompt.length > 30 ? prompt.slice(0, 30) + "…" : prompt;
  }

  chatInput.value = "";
  const recentHistory = thread.messages.slice(-8);
  thread.messages.push({ role: "user", text: prompt });
  addChatMsg("user", prompt);
  renderThreadSelect();

  const noFileHint = !activeTabPath
    ? " Note: The user currently has NO file open in the editor. Before or right after giving code, clearly tell them to create or open a file with the matching extension (e.g., main.py, index.html, main.cpp) before clicking Allow."
    : "";

  const systemHint =
    "You are Rustor AI, an IDE coding assistant. When the user asks to write, edit, or fix code, always provide the complete updated file code inside a single fenced markdown code block (```language\\n...\\n```) so the user can review and apply it directly to the editor." +
    noFileHint;

  let fullPrompt = `${systemHint}\n\n`;
  if (includeFileChk.checked && activeTabPath) {
    fullPrompt += `Current file (${getFileName(activeTabPath)}):\n\`\`\`\n${editor.value}\n\`\`\`\n\n`;
  }
  if (recentHistory.length > 0) {
    fullPrompt += "Conversation history in this thread:\n";
    for (const m of recentHistory) {
      const who = m.role === "user" ? "User" : "Assistant";
      fullPrompt += `${who}: ${m.text.slice(0, 1200)}\n`;
    }
    fullPrompt += "\n";
  }
  fullPrompt += `User request: ${prompt}`;

  const thinkingMsg = addChatMsg("ai", "Thinking...");
  const threadIdAtSend = thread.id;

  try {
    const reply = (await callAI(fullPrompt)) || "No response.";
    thread.messages.push({ role: "ai", text: reply });
    await saveThreads();
    renderThreadSelect();
    if (activeThreadId === threadIdAtSend) {
      renderAIReply(thinkingMsg, reply);
    }
  } catch (err) {
    const errText = "Error: " + err.message;
    if (activeThreadId === threadIdAtSend) {
      thinkingMsg.textContent = errText;
    }
  }
}

modelSelect.onchange = async () => {
  aiConfig.model = modelSelect.value;
  await saveAIConfig();
  const hasKey = Boolean(aiConfig.keys[getActiveModel().provider]);
  renderProviderGuide(true);
  if (hasKey) aiDrawer.classList.add("hidden");
};

document.getElementById("ai-settings-btn").onclick = () => {
  renderProviderGuide(false);
  aiDrawer.classList.toggle("hidden");
};

document.getElementById("close-ai-drawer").onclick = () => aiDrawer.classList.add("hidden");

document.getElementById("save-ai-keys").onclick = async () => {
  const model = getActiveModel();
  aiConfig.keys[model.provider] = providerKeyInput.value.trim();
  await saveAIConfig();
  renderProviderGuide(false);
  aiDrawer.classList.add("hidden");
  setStatus(`${PROVIDERS[model.provider].name} key saved ✓`);
};

sendBtn.onclick = sendAI;
chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendAI();
  }
});

applyConfigs();
loadExtensions();
loadAIConfig();
loadThreads();
updateLineNumbers();
updateHighlight();
updateStatusBar();

(async () => {
  await restoreSession();
  try {
    const startupFile = await invoke("get_startup_file");
    if (startupFile) {
      await openFile(startupFile);
      editor.focus();
    }
  } catch {}
})();

// --- FIRST-LAUNCH WELCOME SCREEN & GUIDED TOUR ---
welcomeCtrl = initWelcome({
  loadDir,
  openFile,
  setStatus,
  confirm: rustorConfirm,
  callAI,
  getAIConfig: () => aiConfig,
  getModels: () => MODELS,
  setActiveModel: async (modelId) => {
    aiConfig.model = modelId;
    modelSelect.value = modelId;
    await saveAIConfig();
  },
  saveProviderKey: async (provider, modelId, key) => {
    aiConfig.model = modelId;
    aiConfig.keys[provider] = key;
    modelSelect.value = modelId;
    await saveAIConfig();
    renderProviderGuide(false);
  },
  askAIWithPrompt: (text) => {
    workspace.classList.remove("hide-ai");
    chatInput.value = text;
    sendAI();
  },
});

const menuWelcomeBtn = document.getElementById("menu-welcome");
const menuTourBtn = document.getElementById("menu-tour");
if (menuWelcomeBtn) menuWelcomeBtn.onclick = () => welcomeCtrl.showWelcome();
if (menuTourBtn) menuTourBtn.onclick = () => welcomeCtrl.startTour();

// --- BOTTOM-LEFT CIRCULAR PROFILE AVATAR ---
(() => {
  const sbAvatarBtn = document.getElementById("sb-avatar-btn");
  const sbAvatarImg = document.getElementById("sb-avatar-img");
  const sbAvatarFallback = document.getElementById("sb-avatar-fallback");
  const profileAvatar = document.getElementById("profile-avatar");

  if (!sbAvatarBtn || !sbAvatarImg || !sbAvatarFallback) return;

  function syncBottomAvatar() {
    if (currentUser) {
      sbAvatarImg.src =
        currentUser.avatar ||
        profileAvatar?.src ||
        "https://avatars.githubusercontent.com/u/0?v=4";
      sbAvatarImg.classList.remove("hidden");
      sbAvatarFallback.classList.add("hidden");
      sbAvatarBtn.title = `${currentUser.name} — Click to manage account`;
    } else {
      sbAvatarImg.src = "";
      sbAvatarImg.classList.add("hidden");
      sbAvatarFallback.classList.remove("hidden");
      sbAvatarBtn.title = "Sign in to Rustor";
    }
  }

  sbAvatarBtn.onclick = () => accountBtn.click();

  const obs = new MutationObserver(syncBottomAvatar);
  obs.observe(accountBtn, { childList: true, characterData: true, subtree: true });
  if (profileAvatar) obs.observe(profileAvatar, { attributes: true, attributeFilter: ["src"] });
  syncBottomAvatar();
})();

// --- AUTO ERROR & FIX DIAGNOSER IN OUTPUT PANEL ---
(() => {
  let runOutputBuffer = "";

  function offlineDiagnose(errText) {
    const t = errText || "";
    if (/SyntaxError:.*expected ':'/i.test(t) || /missing ':'/i.test(t)) {
      return {
        mistake: "Missing colon ':' at the end of an if, for, while, def, or class statement.",
        fix: "Add ':' at the end of the line shown in the error.",
      };
    }
    if (/SyntaxError/i.test(t)) {
      return {
        mistake: "Syntax error — likely a missing bracket, quote, comma, or typo.",
        fix: "Check the line number above for unclosed quotes, (), {}, [], or typos.",
      };
    }
    if (/IndentationError/i.test(t)) {
      return {
        mistake: "Inconsistent spaces/tabs indentation.",
        fix: "Align the indented block using consistent spaces (4 spaces per level).",
      };
    }
    if (/NameError:\s*name '([^']+)' is not defined/i.test(t)) {
      const m = t.match(/NameError:\s*name '([^']+)' is not defined/i);
      return {
        mistake: `'${m[1]}' is used before being defined (or misspelled).`,
        fix: `Define '${m[1]}' first, check its spelling/capitalization, or import it.`,
      };
    }
    if (/ReferenceError:\s*([^\n]+)/i.test(t)) {
      const m = t.match(/ReferenceError:\s*([^\n]+)/i);
      return {
        mistake: `Undefined variable or function (${m[1].trim()}).`,
        fix: "Declare it with let/const/function before using it, or fix the spelling.",
      };
    }
    if (/expected ';'/i.test(t)) {
      return {
        mistake: "Missing semicolon ';' at the end of a statement.",
        fix: "Add ';' at the end of the line (or the line right above it).",
      };
    }
    if (/ZeroDivisionError/i.test(t)) {
      return {
        mistake: "Your code tried to divide a number by zero.",
        fix: "Check that the divisor is not 0 before dividing (e.g. if b != 0:).",
      };
    }
    return {
      mistake: "Your program exited with an error (see output above).",
      fix: "Add a free Groq/Gemini API key in Rustor AI to get exact line-by-line fixes here.",
    };
  }

  (async () => {
    try {
      await listen("term-output", (event) => {
        runOutputBuffer += event.payload || "";
        if (runOutputBuffer.length > 6000) {
          runOutputBuffer = runOutputBuffer.slice(-6000);
        }
      });

      await listen("term-exit", async (event) => {
        const exitCode = event.payload;
        const captured = runOutputBuffer.trim();
        runOutputBuffer = "";

        if (exitCode === 0 || !activeTabPath || !captured || captured.includes("[Stopped by user]")) {
          return;
        }

        const model = getActiveModel();
        const hasKey = Boolean(aiConfig.keys[model.provider]);

        if (!hasKey) {
          const diag = offlineDiagnose(captured);
          appendTerm("────────────────────────────────────────────");
          appendTerm("⚡ [Rustor Auto-Fixer] Mistake Detected");
          appendTerm(`❌ Mistake: ${diag.mistake}`);
          appendTerm(`✅ Fix: ${diag.fix}`);
          appendTerm("────────────────────────────────────────────\n");
          return;
        }

        appendTerm("⚡ [Rustor Auto-Fixer] Analyzing mistake...");
        setStatus("⚡ Diagnosing error...");

        const numberedCode = editor.value
          .split("\n")
          .map((line, i) => `${i + 1}: ${line}`)
          .join("\n")
          .slice(0, 3500);

        const lang = detectLanguage(activeTabPath) || "code";
        const prompt = `You are a concise ${lang} debugger inside an IDE output panel.
The user ran "${getFileName(activeTabPath)}" and got this error:
--- ERROR OUTPUT ---
${captured.slice(-1800)}

--- CODE (with line numbers) ---
${numberedCode}

Reply in plain text (NO markdown fences) using ONLY these exact 2 sections:
MISTAKE: <1-2 short sentences explaining the exact mistake and line number>
FIX: <exact corrected line(s) of code and what to change>`;

        try {
          const reply = (await callAI(prompt, undefined, true)).trim();
          if (!reply) return;
          appendTerm("────────────────────────────────────────────");
          appendTerm("⚡ [Rustor Auto-Fixer]");
          appendTerm(reply);
          appendTerm("────────────────────────────────────────────\n");
          setStatus("Error diagnosed ✓");
        } catch {
          const diag = offlineDiagnose(captured);
          appendTerm(`❌ Mistake: ${diag.mistake}`);
          appendTerm(`✅ Fix: ${diag.fix}\n`);
        }
      });
    } catch {}
  })();
})();

// --- DELETED FILES (TRASH & RESTORE) ---
(() => {
  const modal = document.createElement("div");
  modal.id = "trash-modal";
  modal.className = "trash-modal hidden";
  modal.innerHTML = `
    <div class="trash-box">
      <div class="trash-header">
        <span>🗑 Deleted Files</span>
        <div class="trash-header-actions">
          <button id="trash-empty-btn" class="trash-btn danger">Empty Trash</button>
          <button id="trash-close-btn" class="trash-btn ghost">✕</button>
        </div>
      </div>
      <div id="trash-list" class="trash-list"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const trashListEl = modal.querySelector("#trash-list");
  const emptyBtn = modal.querySelector("#trash-empty-btn");
  const closeBtn = modal.querySelector("#trash-close-btn");

  async function renderTrashList() {
    try {
      const items = await invoke("list_deleted_files");
      trashListEl.innerHTML = "";
      emptyBtn.disabled = items.length === 0;

      if (items.length === 0) {
        trashListEl.innerHTML = `<div class="empty-hint">No deleted files. Deleted files will appear here so you can restore them anytime.</div>`;
        return;
      }

      for (const item of items) {
        const row = document.createElement("div");
        row.className = "trash-item";

        const info = document.createElement("div");
        info.className = "trash-info";

        const nameEl = document.createElement("div");
        nameEl.className = "trash-name";
        if (item.is_dir) {
          nameEl.textContent = `📁 ${item.name}`;
        } else {
          nameEl.appendChild(createFileIconEl(item.name));
          const span = document.createElement("span");
          span.textContent = item.name;
          nameEl.appendChild(span);
        }

        const pathEl = document.createElement("div");
        pathEl.className = "trash-path";
        pathEl.title = item.original_path;
        pathEl.textContent = item.original_path;

        info.appendChild(nameEl);
        info.appendChild(pathEl);

        const btns = document.createElement("div");
        btns.className = "trash-btns";

        const restoreBtn = document.createElement("button");
        restoreBtn.className = "trash-btn";
        restoreBtn.textContent = "↩ Restore";
        restoreBtn.onclick = async () => {
          try {
            await invoke("restore_deleted_file", { id: item.id });
            setStatus(`Restored ${item.name} ✓`);
            await renderTrashList();
            if (currentDir) await renderExplorerTree();
          } catch (err) {
            setStatus("Restore error: " + err);
          }
        };

        const delBtn = document.createElement("button");
        delBtn.className = "trash-btn danger";
        delBtn.textContent = "Delete Forever";
        delBtn.onclick = async () => {
          const ok = await rustorConfirm(`Permanently delete "${item.name}"? This cannot be undone.`, {
            title: "⚡ Rustor Says..",
            okText: "Delete Forever",
          });
          if (!ok) return;
          await invoke("permanently_delete_file", { id: item.id });
          setStatus(`Permanently deleted ${item.name}`);
          await renderTrashList();
        };

        btns.appendChild(restoreBtn);
        btns.appendChild(delBtn);
        row.appendChild(info);
        row.appendChild(btns);
        trashListEl.appendChild(row);
      }
    } catch (err) {
      trashListEl.innerHTML = `<div class="empty-hint">Error loading deleted files: ${err}</div>`;
    }
  }

  async function openTrashModal() {
    modal.classList.remove("hidden");
    await renderTrashList();
  }

  closeBtn.onclick = () => modal.classList.add("hidden");
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });

  emptyBtn.onclick = async () => {
    const ok = await rustorConfirm("Permanently delete ALL files in Deleted Files? This cannot be undone.", {
      title: "⚡ Rustor Says..",
      okText: "Empty Trash",
    });
    if (!ok) return;
    await invoke("empty_deleted_files");
    setStatus("Deleted Files emptied");
    await renderTrashList();
  };

  // Add a 🗑 button right next to the Explorer Refresh button
  const refreshBtn = document.getElementById("btn-refresh-dir");
  if (refreshBtn && refreshBtn.parentElement) {
    const trashBtn = document.createElement("button");
    trashBtn.id = "btn-deleted-files";
    trashBtn.className = refreshBtn.className;
    trashBtn.textContent = "🗑";
    trashBtn.title = "Deleted Files (Restore deleted files)";
    trashBtn.onclick = openTrashModal;
    refreshBtn.parentElement.appendChild(trashBtn);
  }
})();

// --- AI CHAT HISTORY PANEL ---
(() => {
  const modal = document.createElement("div");
  modal.id = "history-modal";
  modal.className = "history-modal hidden";
  modal.innerHTML = `
    <div class="history-box">
      <div class="history-header">
        <span>🕒 AI Chat History</span>
        <div class="trash-header-actions">
          <button id="history-new-btn" class="trash-btn">+ New Chat</button>
          <button id="history-close-btn" class="trash-btn ghost">✕</button>
        </div>
      </div>
      <div class="history-search-wrap">
        <input id="history-search" class="history-search" type="text" placeholder="Search past chats or messages..." />
      </div>
      <div id="history-list" class="history-list"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const listEl = modal.querySelector("#history-list");
  const searchInput = modal.querySelector("#history-search");
  const closeBtn = modal.querySelector("#history-close-btn");
  const newChatBtn = modal.querySelector("#history-new-btn");

  function renderHistoryList() {
    const q = searchInput.value.trim().toLowerCase();
    listEl.innerHTML = "";

    const matches = chatThreads.filter((t) => {
      if (!q) return true;
      if ((t.title || "").toLowerCase().includes(q)) return true;
      return (t.messages || []).some((m) => (m.text || "").toLowerCase().includes(q));
    });

    if (matches.length === 0) {
      listEl.innerHTML = `<div class="empty-hint">No matching chats found.</div>`;
      return;
    }

    for (const thread of matches) {
      const row = document.createElement("div");
      row.className = `history-item${thread.id === activeThreadId ? " active" : ""}`;

      const info = document.createElement("div");
      info.className = "history-info";

      const msgCount = thread.messages?.length || 0;
      const lastMsg = msgCount > 0 ? thread.messages[msgCount - 1].text : "Empty chat thread";
      const previewText = lastMsg.replace(/\s+/g, " ").trim().slice(0, 90);

      info.innerHTML = `
        <div class="history-title">
          <span>💬 ${escapeHtml(thread.title || "New Thread")}</span>
          <span class="history-badge">${msgCount} msg${msgCount === 1 ? "" : "s"}</span>
        </div>
        <div class="history-preview">${escapeHtml(previewText)}</div>
      `;

      row.onclick = async () => {
        activeThreadId = thread.id;
        renderActiveThread();
        await saveThreads();
        modal.classList.add("hidden");
        setStatus(`Loaded chat: ${thread.title}`);
        chatInput.focus();
      };

      const delBtn = document.createElement("button");
      delBtn.className = "trash-btn danger";
      delBtn.textContent = "🗑";
      delBtn.title = "Delete chat";
      delBtn.onclick = async (e) => {
        e.stopPropagation();
        const ok = await rustorConfirm(`Delete chat "${thread.title}" from history?`, {
          title: "⚡ Rustor Says..",
          okText: "Delete",
        });
        if (!ok) return;
        const idx = chatThreads.findIndex((t) => t.id === thread.id);
        if (idx !== -1) chatThreads.splice(idx, 1);
        if (chatThreads.length === 0) {
          chatThreads.push({ id: `t_${Date.now()}`, title: "New Thread", messages: [] });
        }
        if (activeThreadId === thread.id) {
          activeThreadId = chatThreads[0].id;
        }
        renderActiveThread();
        await saveThreads();
        renderHistoryList();
        setStatus("Chat deleted from history");
      };

      row.appendChild(info);
      row.appendChild(delBtn);
      listEl.appendChild(row);
    }
  }

  function openHistoryModal() {
    searchInput.value = "";
    renderHistoryList();
    modal.classList.remove("hidden");
    searchInput.focus();
  }

  closeBtn.onclick = () => modal.classList.add("hidden");
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });
  searchInput.addEventListener("input", renderHistoryList);
  newChatBtn.onclick = async () => {
    modal.classList.add("hidden");
    await createNewThread(true);
  };

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.classList.contains("hidden")) {
      modal.classList.add("hidden");
    }
  });

  // Add a 🕒 History button next to "+ New" in the AI sidebar
  if (newThreadBtn && newThreadBtn.parentElement) {
    const histBtn = document.createElement("button");
    histBtn.id = "history-btn";
    histBtn.className = deleteThreadBtn?.className || newThreadBtn.className;
    histBtn.textContent = "🕒";
    histBtn.title = "View AI Chat History";
    histBtn.onclick = openHistoryModal;
    newThreadBtn.parentElement.insertBefore(histBtn, newThreadBtn);
  }
})();

// Hide duplicate top-right login/profile button
(() => {
  const saveBtn =
    document.getElementById("btn-save") ||
    document.getElementById("save-btn") ||
    Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent.trim() === "Save"
    );
  if (saveBtn?.nextElementSibling) {
    saveBtn.nextElementSibling.style.display = "none";
  }
})();

// --- PRO SVG LANGUAGE ICONS UPGRADE ---
(() => {
  const SVG_ICONS = {
    PY: `<svg viewBox="0 0 24 24" fill="none"><path d="M11.9 2C7.8 2 8.1 3.8 8.1 3.8v1.9h4v.6H6.5S4 6 4 10c0 4 2.2 3.8 2.2 3.8h1.3v-2s-.1-2.2 2.2-2.2h3.8s2.1 0 2.1-2V4.1S16 2 11.9 2zm-2 1.2a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5z" fill="#3776AB"/><path d="M12.1 22c4.1 0 3.8-1.8 3.8-1.8v-1.9h-4v-.6h5.6s2.5.3 2.5-3.7c0-4-2.2-3.8-2.2-3.8h-1.3v2s.1 2.2-2.2 2.2h-3.8s-2.1 0-2.1 2v3.5S8 22 12.1 22zm2-1.2a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5z" fill="#FFD43B"/></svg>`,
    "C++": `<svg viewBox="0 0 24 24" fill="none"><path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" fill="#00599C" fill-opacity="0.25" stroke="#38BDF8" stroke-width="1.6" stroke-linejoin="round"/><path d="M11.2 14.3a3.2 3.2 0 1 1 0-4.6" stroke="#E0F2FE" stroke-width="1.7" stroke-linecap="round"/><path d="M14.2 10.7v2.6M12.9 12h2.6M17.8 10.7v2.6M16.5 12h2.6" stroke="#38BDF8" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    C: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" fill="#3B82F6" fill-opacity="0.22" stroke="#60A5FA" stroke-width="1.6" stroke-linejoin="round"/><path d="M14.5 14.8a4 4 0 1 1 0-5.6" stroke="#EFF6FF" stroke-width="2" stroke-linecap="round"/></svg>`,
    JS: `<svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="#F7DF1E"/><path d="M11.3 10.5v5.6c0 1.3-.7 2-2 2-.9 0-1.5-.4-1.9-1l1.1-.8c.2.4.5.6.8.6.4 0 .6-.2.6-.9v-5.5h1.4zm5.9 1.3c-.4-.6-1-.9-1.8-.9-1.2 0-2 .7-2 1.8 0 1 .6 1.5 1.7 1.9l.5.2c.6.2.9.4.9.8 0 .4-.4.7-1 .7-.6 0-1.1-.3-1.4-.9l-1.1.7c.4.9 1.3 1.5 2.5 1.5 1.5 0 2.5-.8 2.5-2 0-1.1-.7-1.6-1.9-2l-.5-.2c-.5-.2-.8-.4-.8-.7 0-.3.3-.6.7-.6.4 0 .7.2 1 .6l.7-.9z" fill="#18181B"/></svg>`,
    TS: `<svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="#3178C6"/><path d="M6.8 11.4h4.8v1.2H9.9V18H8.5v-5.4H6.8v-1.2zm10.4.6c-.4-.5-1-.8-1.8-.8-1.2 0-2 .7-2 1.7 0 1 .6 1.5 1.7 1.9l.5.2c.6.2.9.4.9.8 0 .4-.4.7-1 .7-.6 0-1.1-.3-1.4-.9l-1.1.7c.4.9 1.3 1.5 2.5 1.5 1.5 0 2.4-.8 2.4-2 0-1.1-.7-1.6-1.8-2l-.5-.2c-.5-.2-.8-.3-.8-.7 0-.3.3-.5.7-.5.4 0 .7.2 1 .6l.7-.8z" fill="#FFFFFF"/></svg>`,
    JSX: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="2.1" fill="#61DAFB"/><ellipse cx="12" cy="12" rx="9" ry="3.6" stroke="#61DAFB" stroke-width="1.4"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" stroke="#61DAFB" stroke-width="1.4"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" stroke="#61DAFB" stroke-width="1.4"/></svg>`,
    RS: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7.2" stroke="#F97316" stroke-width="2" stroke-dasharray="2.6 1.9"/><circle cx="12" cy="12" r="3.4" fill="#F97316" fill-opacity="0.25" stroke="#FB923C" stroke-width="1.6"/></svg>`,
    GO: `<svg viewBox="0 0 24 24" fill="none"><path d="M3 9.5h3.5M2 12h4.2M3.5 14.5h3" stroke="#00ADD8" stroke-width="1.6" stroke-linecap="round"/><path d="M13.5 9.2a3.3 3.3 0 1 0 0 5.6v-2.4h-2" stroke="#22D3EE" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18.2" cy="12" r="2.8" stroke="#00ADD8" stroke-width="1.8"/></svg>`,
    HTML: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 3l1.5 16.5L12 21.5l6.5-2L20 3H4z" fill="#E34F26" fill-opacity="0.2" stroke="#F97316" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.5 9.5L7 12l2.5 2.5M14.5 9.5L17 12l-2.5 2.5" stroke="#FB923C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    CSS: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 3l1.5 16.5L12 21.5l6.5-2L20 3H4z" fill="#264DE4" fill-opacity="0.22" stroke="#38BDF8" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.2 8.5h7.6l-.5 3.5H9.5m5.6 0l-.4 3.4-2.7.8-2.7-.8-.2-1.5" stroke="#BAE6FD" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    JSON: `<svg viewBox="0 0 24 24" fill="none"><path d="M8.5 4.5C6.8 4.5 6.5 5.6 6.5 7v2.8c0 1.2-.8 2.2-2 2.2 1.2 0 2 1 2 2.2V17c0 1.4.3 2.5 2 2.5M15.5 4.5c1.7 0 2 1.1 2 2.5v2.8c0 1.2.8 2.2 2 2.2-1.2 0-2 1-2 2.2V17c0 1.4-.3 2.5-2 2.5" stroke="#FBBF24" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    MD: `<svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="#93C5FD" stroke-width="1.6"/><path d="M6 15V9l2.5 3L11 9v6M16.5 9v5.5m0 0l-2-2m2 2l2-2" stroke="#E0F2FE" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    JAVA: `<svg viewBox="0 0 24 24" fill="none"><path d="M6 11h10v4a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4v-4zm10 1h1.5a2 2 0 0 1 0 4H16" stroke="#F87171" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 7.5c0-1 .8-1.5.8-2.5M12.5 7.5c0-1 .8-1.5.8-2.5" stroke="#FCA5A5" stroke-width="1.5" stroke-linecap="round"/></svg>`,
    SH: `<svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="4" width="19" height="16" rx="3" fill="#22C55E" fill-opacity="0.14" stroke="#4ADE80" stroke-width="1.6"/><path d="M7 9.5l3 2.5-3 2.5M12.5 14.5h4.5" stroke="#86EFAC" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };

  // Map aliases to the same crisp SVG
  SVG_ICONS.CPP = SVG_ICONS["C++"];
  SVG_ICONS.TSX = SVG_ICONS.JSX;
  SVG_ICONS.HTM = SVG_ICONS.HTML;
  SVG_ICONS.SCSS = SVG_ICONS.CSS;
  SVG_ICONS.BAT = SVG_ICONS.SH;
  SVG_ICONS.PS1 = SVG_ICONS.SH;

  function upgradeIcons(root = document) {
    root.querySelectorAll(".file-icon:not([data-pro-icon])").forEach((el) => {
      const label = (el.textContent || "").trim().toUpperCase();
      el.dataset.proIcon = "1";
      if (SVG_ICONS[label]) {
        el.innerHTML = SVG_ICONS[label];
        el.title = label;
      } else {
        // Sleek tinted glass pill for any other language
        el.classList.add("file-icon-glass");
      }
    });
  }

  upgradeIcons();
  new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeType === 1) {
          if (node.classList?.contains("file-icon")) upgradeIcons(node.parentElement || document);
          else if (node.querySelector?.(".file-icon")) upgradeIcons(node);
        }
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
})();
