const { invoke } = window.__TAURI__.core;

export const RUSTOR_LOGO_SVG = `
<svg class="welcome-logo" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-label="Rustor Logo">
  <rect x="4" y="4" width="92" height="92" rx="22" fill="#ff6a00"/>
  <path d="M22 26 H60 C74 26 82 34 82 46 C82 55 76 62 66 64 L82 82 H64 L50 66 H40 L26 82 H18 L48 52 H58 C64 52 67 49 67 45 C67 41 64 38 58 38 H33 Z" fill="#111114"/>
  <polygon points="34,47 50,47 36,63 20,63" fill="#ffffff"/>
</svg>`;

const PROJECT_TEMPLATES = {
  Python: {
    id: "py-hello",
    label: "Python: Hello World",
    desc: "Clean starter script ready to run with F5.",
    mainFile: "main.py",
    files: {
      "main.py": `def main():\n    name = input("What is your name? ")\n    print(f"Hello, {name}! Welcome to Rustor.")\n\nif __name__ == "__main__":\n    main()\n`,
      "README.md": `# Python Project\n\nPress **F5** in Rustor to run \`main.py\`.\n`,
    },
  },
  JavaScript: {
    id: "js-web",
    label: "JavaScript: Interactive Webpage",
    desc: "HTML + JS counter app with click events.",
    mainFile: "script.js",
    files: {
      "index.html": `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>Interactive JS App</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <main class="card">\n    <h1>Counter: <span id="count">0</span></h1>\n    <button id="btn">Click Me</button>\n  </main>\n  <script src="script.js"></script>\n</body>\n</html>\n`,
      "style.css": `body { background: #0d0d10; color: #f4f4f5; font-family: system-ui, sans-serif; display: grid; place-items: center; height: 100vh; margin: 0; }\n.card { background: #16161d; padding: 32px; border-radius: 12px; text-align: center; border: 1px solid #2a2a35; }\nbutton { background: #ff6a00; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; font-size: 15px; cursor: pointer; }\n`,
      "script.js": `let count = 0;\nconst countEl = document.getElementById("count");\nconst btn = document.getElementById("btn");\n\nbtn.addEventListener("click", () => {\n    count++;\n    countEl.textContent = count;\n});\n`,
    },
  },
  "HTML/CSS": {
    id: "html-personal",
    label: "HTML/CSS: Personal Webpage",
    desc: "Minimal dark personal profile page.",
    mainFile: "index.html",
    files: {
      "index.html": `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>My Personal Page</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <section class="hero">\n    <h1>Hi, I'm a Builder</h1>\n    <p>Welcome to my personal webpage built in Rustor.</p>\n    <a class="cta" href="#projects">See My Work</a>\n  </section>\n</body>\n</html>\n`,
      "style.css": `* { box-sizing: border-box; margin: 0; padding: 0; }\nbody { background: #0d0d10; color: #f4f4f5; font-family: system-ui, sans-serif; display: grid; place-items: center; min-height: 100vh; }\n.hero { text-align: center; max-width: 520px; padding: 32px; }\nh1 { font-size: 2.2rem; margin-bottom: 12px; }\np { color: #a1a1aa; margin-bottom: 24px; line-height: 1.6; }\n.cta { display: inline-block; background: #ff6a00; color: #fff; text-decoration: none; padding: 10px 22px; border-radius: 6px; font-weight: 600; }\n`,
    },
  },
  "C++": {
    id: "cpp-first",
    label: "C++: First C++ Program",
    desc: "Standard C++ starter using iostream.",
    mainFile: "main.cpp",
    files: {
      "main.cpp": `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello from C++ in Rustor!" << endl;\n    return 0;\n}\n`,
    },
  },
  Rust: {
    id: "rs-first",
    label: "Rust: First Rust Application",
    desc: "Single-file Rust program compiled with rustc.",
    mainFile: "main.rs",
    files: {
      "main.rs": `fn main() {\n    println!("Hello from Rust in Rustor!");\n}\n`,
    },
  },
};

const EXAMPLE_PROMPTS = [
  "Build a simple calculator.",
  "Create a personal portfolio website.",
  "Explain how a Python loop works.",
  "Help me understand an error.",
];

const TOUR_STEPS = [
  {
    target: ".sidebar",
    title: "1/6 — File Explorer",
    body: "Browse your project folders, create new files or subfolders, and right-click any item for quick actions.",
  },
  {
    target: ".editor-pane",
    title: "2/6 — Code Editor",
    body: "Write code with syntax highlighting, auto-indentation, Find & Replace (Ctrl+F), and inline AI edits (Ctrl+K).",
  },
  {
    target: "#run-btn",
    title: "3/6 — Run & Integrated Terminal",
    body: "Press F5 (or click Run) to execute your code right inside Rustor's built-in terminal—with live input and a Stop button.",
  },
  {
    target: "#ai-pane",
    title: "4/6 — Rustor AI Sidebar",
    body: "Ask questions, generate code, or start a clean chat thread anytime. Review and Allow/Deny edits before they touch your file.",
  },
  {
    target: "#sb-cmd",
    title: "5/6 — Command Palette",
    body: "Press Ctrl+Shift+P (or click ⚡ Rustor in the bottom bar) to run any command, switch tabs, or change themes from your keyboard.",
  },
  {
    target: "#tab-extensions",
    title: "6/6 — Extensions Marketplace",
    body: "Install language snippet packs, formatters, live HTML preview, Zen Mode, and 12+ dark themes with one click.",
  },
];

function joinWinPath(dir, rel) {
  const d = dir.replace(/[\\/]+$/, "");
  const r = rel.replace(/^[\\/]+/, "").replace(/\//g, "\\");
  return `${d}\\${r}`;
}

function formatShortDate(iso) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "";
  }
}

export function initWelcome(api) {
  const screen = document.getElementById("welcome-screen");
  const logoSlot = document.getElementById("welcome-logo-slot");
  const recentList = document.getElementById("welcome-recent-list");
  const quickGrid = document.getElementById("welcome-quickstart-grid");
  const promptsWrap = document.getElementById("welcome-ai-prompts");
  const setupBanner = document.getElementById("welcome-setup-banner");

  // New Project Modal
  const npModal = document.getElementById("new-proj-modal");
  const npName = document.getElementById("np-name");
  const npLoc = document.getElementById("np-location");
  const npLang = document.getElementById("np-lang");
  const npErr = document.getElementById("np-err");

  // Start with AI Modal
  const aiProjModal = document.getElementById("ai-proj-modal");
  const aiProjPrompt = document.getElementById("ai-proj-prompt");
  const aiProjLang = document.getElementById("ai-proj-lang");
  const aiProjModel = document.getElementById("ai-proj-model");
  const aiProjLoc = document.getElementById("ai-proj-location");
  const aiProjStatus = document.getElementById("ai-proj-status");
  const aiProjPreview = document.getElementById("ai-proj-preview");
  const aiProjCreateBtn = document.getElementById("ai-proj-create");
  let proposedAIFiles = null;

  // Setup Wizard Modal
  const wizModal = document.getElementById("setup-wiz-modal");
  const wizProvider = document.getElementById("wiz-provider");
  const wizModel = document.getElementById("wiz-model");
  const wizKey = document.getElementById("wiz-key");
  const wizStatus = document.getElementById("wiz-status");

  // Interactive Tour Popover
  const tourOverlay = document.getElementById("tour-overlay");
  const tourTitle = document.getElementById("tour-title");
  const tourBody = document.getElementById("tour-body");
  const tourNextBtn = document.getElementById("tour-next");
  const tourBackBtn = document.getElementById("tour-back");
  let tourIndex = 0;
  let highlightedEl = null;

  let state = {
    onboardingCompleted: false,
    tourCompleted: false,
    lastProjectPath: "",
    recentProjects: [],
  };

  logoSlot.innerHTML = RUSTOR_LOGO_SVG;

  async function saveState() {
    try {
      const path = await invoke("get_config_file", { name: "onboarding.json" });
      await invoke("write_file", { path, content: JSON.stringify(state, null, 2) });
    } catch {}
  }

  async function loadState() {
    try {
      const path = await invoke("get_config_file", { name: "onboarding.json" });
      const parsed = JSON.parse(await invoke("read_file", { path }));
      if (parsed && typeof parsed === "object") {
        state = { ...state, ...parsed };
      }
    } catch {}
  }

  function hasAnyAIKey() {
    const keys = api.getAIConfig().keys || {};
    return Object.values(keys).some((v) => v && v.trim().length > 0);
  }

  function renderSetupBanner() {
    setupBanner.classList.toggle("hidden", hasAnyAIKey());
  }

  function renderRecentProjects() {
    recentList.innerHTML = "";
    if (!state.recentProjects || state.recentProjects.length === 0) {
      recentList.innerHTML = `<div class="welcome-empty">No recent projects yet. Create a new project or open an existing folder to get started.</div>`;
      return;
    }

    for (const proj of state.recentProjects.slice(0, 6)) {
      const row = document.createElement("button");
      row.className = "recent-row";
      row.innerHTML = `
        <div class="recent-main">
          <span class="recent-name">📁 ${proj.name}</span>
          <span class="recent-lang">${proj.language || "Project"}</span>
        </div>
        <div class="recent-sub">
          <span class="recent-path" title="${proj.path}">${proj.path}</span>
          <span class="recent-date">${formatShortDate(proj.lastOpened)}</span>
        </div>
      `;
      row.onclick = async () => {
        try {
          await invoke("list_dir", { path: proj.path });
          hideWelcome();
          await api.loadDir(proj.path);
          recordRecentProject(proj.path, proj.language);
        } catch {
          api.setStatus(`Folder not accessible: ${proj.name}`);
          state.recentProjects = state.recentProjects.filter((p) => p.path !== proj.path);
          await saveState();
          renderRecentProjects();
        }
      };
      recentList.appendChild(row);
    }
  }

  function renderQuickStart() {
    quickGrid.innerHTML = "";
    for (const [lang, tpl] of Object.entries(PROJECT_TEMPLATES)) {
      const btn = document.createElement("button");
      btn.className = "qs-chip";
      btn.innerHTML = `<span class="qs-title">${tpl.label}</span><span class="qs-desc">${tpl.desc}</span>`;
      btn.onclick = () => {
        npName.value = tpl.id;
        npLang.value = lang;
        npErr.textContent = "";
        npModal.classList.remove("hidden");
        npName.focus();
      };
      quickGrid.appendChild(btn);
    }
  }

  function renderExamplePrompts() {
    promptsWrap.innerHTML = "";
    for (const text of EXAMPLE_PROMPTS) {
      const btn = document.createElement("button");
      btn.className = "ai-prompt-chip";
      btn.textContent = `“${text}”`;
      btn.onclick = () => {
        hideWelcome();
        api.askAIWithPrompt(text);
      };
      promptsWrap.appendChild(btn);
    }
  }

  async function recordRecentProject(dirPath, language = "Project") {
    if (!dirPath) return;
    const name = dirPath.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || dirPath;
    state.lastProjectPath = dirPath;
    state.onboardingCompleted = true;
    state.recentProjects = [
      { name, path: dirPath, language, lastOpened: new Date().toISOString() },
      ...state.recentProjects.filter((p) => p.path !== dirPath),
    ].slice(0, 10);
    await saveState();
    renderRecentProjects();
  }

  function showWelcome() {
    renderSetupBanner();
    renderRecentProjects();
    screen.classList.remove("hidden");
  }

  function hideWelcome() {
    screen.classList.add("hidden");
    if (!state.onboardingCompleted) {
      state.onboardingCompleted = true;
      saveState();
    }
  }

  // --- A. CREATE NEW PROJECT ---
  document.getElementById("card-new-project").onclick = () => {
    npName.value = "my-first-project";
    npErr.textContent = "";
    npModal.classList.remove("hidden");
    npName.focus();
  };
  document.getElementById("np-browse").onclick = async () => {
    const dir = await invoke("pick_folder");
    if (dir) npLoc.value = dir;
  };
  document.getElementById("np-cancel").onclick = () => npModal.classList.add("hidden");
  document.getElementById("np-close").onclick = () => npModal.classList.add("hidden");

  document.getElementById("np-create").onclick = async () => {
    const name = npName.value.trim().replace(/[<>:"/\\|?*]/g, "");
    const baseDir = npLoc.value.trim();
    const lang = npLang.value;
    if (!name) return (npErr.textContent = "Please enter a project name.");
    if (!baseDir) return (npErr.textContent = "Please select a parent folder location.");

    const tpl = PROJECT_TEMPLATES[lang] || PROJECT_TEMPLATES.Python;
    const projDir = joinWinPath(baseDir, name);

    try {
      await invoke("create_folder", { path: projDir });
      for (const [rel, content] of Object.entries(tpl.files)) {
        const full = joinWinPath(projDir, rel);
        await invoke("create_file", { path: full });
        await invoke("write_file", { path: full, content });
      }
      npModal.classList.add("hidden");
      hideWelcome();
      await api.loadDir(projDir);
      await api.openFile(joinWinPath(projDir, tpl.mainFile));
      await recordRecentProject(projDir, lang);
      api.setStatus(`Created ${name} (${lang}) ✓`);
      if (!state.tourCompleted) startTour();
    } catch (err) {
      npErr.textContent = String(err);
    }
  };

  // --- B. OPEN EXISTING PROJECT & C. OPEN FILE ---
  document.getElementById("card-open-project").onclick = async () => {
    const dir = await invoke("pick_folder");
    if (!dir) return;
    hideWelcome();
    await api.loadDir(dir);
    await recordRecentProject(dir, "Workspace");
  };

  document.getElementById("card-open-file").onclick = async () => {
    const file = await invoke("pick_file");
    if (!file) return;
    hideWelcome();
    await api.openFile(file);
  };

  // --- D. START WITH AI (Preview + Safe Overwrite Protection) ---
  function populateAIProjModels() {
    aiProjModel.innerHTML = "";
    const cfg = api.getAIConfig();
    for (const m of api.getModels()) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      if (m.id === cfg.model) opt.selected = true;
      aiProjModel.appendChild(opt);
    }
  }

  document.getElementById("card-start-ai").onclick = () => {
    populateAIProjModels();
    proposedAIFiles = null;
    aiProjStatus.textContent = "";
    aiProjPreview.innerHTML = "";
    aiProjPreview.classList.add("hidden");
    aiProjCreateBtn.classList.add("hidden");
    aiProjModal.classList.remove("hidden");
    aiProjPrompt.focus();
  };

  document.getElementById("ai-proj-browse").onclick = async () => {
    const dir = await invoke("pick_folder");
    if (dir) aiProjLoc.value = dir;
  };
  document.getElementById("ai-proj-cancel").onclick = () => aiProjModal.classList.add("hidden");
  document.getElementById("ai-proj-close").onclick = () => aiProjModal.classList.add("hidden");

  document.getElementById("ai-proj-generate").onclick = async () => {
    const idea = aiProjPrompt.value.trim();
    const lang = aiProjLang.value;
    if (!idea) return (aiProjStatus.textContent = "Describe what you want to build first.");

    await api.setActiveModel(aiProjModel.value);
    if (!hasAnyAIKey()) {
      aiProjStatus.textContent = "No AI API key configured yet. Click 'Configure AI' on the welcome screen first.";
      return;
    }

    aiProjStatus.textContent = "⚡ Generating project structure...";
    aiProjPreview.classList.add("hidden");
    aiProjCreateBtn.classList.add("hidden");

    const prompt = `Generate a minimal, beginner-friendly starter project for: "${idea}".
Preferred language: ${lang}.
Return ONLY valid JSON (no markdown fences) in this exact shape:
{"projectName":"my-app","language":"${lang}","files":[{"path":"main.py","content":"..."}]}`;

    try {
      const raw = await api.callAI(prompt);
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("AI did not return a valid project structure.");
      const parsed = JSON.parse(jsonMatch[0]);
      if (!Array.isArray(parsed.files) || parsed.files.length === 0) {
        throw new Error("No files generated.");
      }
      proposedAIFiles = parsed;
      aiProjStatus.textContent = `Previewing ${parsed.files.length} proposed file(s) for "${parsed.projectName || "ai-project"}":`;
      aiProjPreview.innerHTML = "";
      for (const f of parsed.files) {
        const card = document.createElement("div");
        card.className = "ai-preview-item";
        card.innerHTML = `<div class="ai-preview-path">📄 ${f.path}</div><pre class="ai-preview-code"></pre>`;
        card.querySelector("pre").textContent = (f.content || "").slice(0, 600);
        aiProjPreview.appendChild(card);
      }
      aiProjPreview.classList.remove("hidden");
      aiProjCreateBtn.classList.remove("hidden");
    } catch (err) {
      aiProjStatus.textContent = "Error: " + err.message;
    }
  };

  aiProjCreateBtn.onclick = async () => {
    if (!proposedAIFiles) return;
    let baseDir = aiProjLoc.value.trim();
    if (!baseDir) {
      baseDir = await invoke("pick_folder");
      if (!baseDir) return;
      aiProjLoc.value = baseDir;
    }

    const folderName = (proposedAIFiles.projectName || "rustor-ai-project").replace(/[<>:"/\\|?*]/g, "");
    const projDir = joinWinPath(baseDir, folderName);

    try {
      try {
        await invoke("create_folder", { path: projDir });
      } catch {}

      let firstFile = null;
      for (const f of proposedAIFiles.files) {
        const full = joinWinPath(projDir, f.path);
        if (!firstFile) firstFile = full;
        let exists = false;
        try {
          await invoke("read_file", { path: full });
          exists = true;
        } catch {}

        if (exists) {
          const ok = await api.confirm(`File "${f.path}" already exists. Overwrite it?`, {
            title: "⚡ Rustor Says..",
            okText: "Overwrite",
          });
          if (!ok) continue;
          await invoke("write_file", { path: full, content: f.content || "" });
        } else {
          await invoke("create_file", { path: full });
          await invoke("write_file", { path: full, content: f.content || "" });
        }
      }

      aiProjModal.classList.add("hidden");
      hideWelcome();
      await api.loadDir(projDir);
      if (firstFile) await api.openFile(firstFile);
      await recordRecentProject(projDir, proposedAIFiles.language || aiProjLang.value);
      api.setStatus(`AI project "${folderName}" created ✓`);
    } catch (err) {
      aiProjStatus.textContent = "Create error: " + err;
    }
  };

  // --- OPTIONAL FIRST-TIME AI SETUP WIZARD ---
  function populateWizModels() {
    const prov = wizProvider.value;
    wizModel.innerHTML = "";
    for (const m of api.getModels().filter((x) => x.provider === prov)) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      wizModel.appendChild(opt);
    }
    wizKey.value = (api.getAIConfig().keys || {})[prov] || "";
  }

  document.getElementById("btn-open-setup-wiz").onclick = () => {
    wizStatus.textContent = "";
    populateWizModels();
    wizModal.classList.remove("hidden");
  };
  wizProvider.onchange = populateWizModels;
  document.getElementById("wiz-skip").onclick = () => wizModal.classList.add("hidden");
  document.getElementById("wiz-close").onclick = () => wizModal.classList.add("hidden");

  document.getElementById("wiz-save").onclick = async () => {
    const prov = wizProvider.value;
    const modelId = wizModel.value;
    const key = wizKey.value.trim();
    if (!key) return (wizStatus.textContent = "Please enter an API key, or click Skip.");

    wizStatus.textContent = "Validating API key...";
    await api.saveProviderKey(prov, modelId, key);

    try {
      await api.callAI("Reply with OK", undefined, true);
      wizStatus.textContent = "Verified and saved ✓";
      renderSetupBanner();
      setTimeout(() => wizModal.classList.add("hidden"), 600);
    } catch (err) {
      wizStatus.textContent = "Saved, but validation returned: " + err.message;
    }
  };

  // --- INTERACTIVE GUIDED TOUR ---
  function clearTourHighlight() {
    if (highlightedEl) {
      highlightedEl.classList.remove("tour-highlight");
      highlightedEl = null;
    }
  }

  function renderTourStep() {
    clearTourHighlight();
    const step = TOUR_STEPS[tourIndex];
    tourTitle.textContent = step.title;
    tourBody.textContent = step.body;
    tourBackBtn.disabled = tourIndex === 0;
    tourNextBtn.textContent = tourIndex === TOUR_STEPS.length - 1 ? "Finish ✓" : "Next →";

    const target = document.querySelector(step.target);
    if (target) {
      highlightedEl = target;
      target.classList.add("tour-highlight");
    }
  }

  function startTour() {
    hideWelcome();
    tourIndex = 0;
    tourOverlay.classList.remove("hidden");
    renderTourStep();
  }

  async function endTour() {
    clearTourHighlight();
    tourOverlay.classList.add("hidden");
    state.tourCompleted = true;
    await saveState();
  }

  tourNextBtn.onclick = () => {
    if (tourIndex < TOUR_STEPS.length - 1) {
      tourIndex++;
      renderTourStep();
    } else {
      endTour();
    }
  };
  tourBackBtn.onclick = () => {
    if (tourIndex > 0) {
      tourIndex--;
      renderTourStep();
    }
  };
  document.getElementById("tour-skip").onclick = endTour;

  // Welcome Footer Buttons
  document.getElementById("welcome-skip-btn").onclick = hideWelcome;
  document.getElementById("welcome-tour-btn").onclick = startTour;

  // Startup flow
  renderQuickStart();
  renderExamplePrompts();

  (async () => {
    await loadState();
    renderSetupBanner();
    renderRecentProjects();

    if (!state.onboardingCompleted) {
      showWelcome();
    } else if (state.lastProjectPath) {
      try {
        await invoke("list_dir", { path: state.lastProjectPath });
        await api.loadDir(state.lastProjectPath);
      } catch {
        showWelcome();
      }
    }
  })();

  return { showWelcome, startTour, recordRecentProject };
}
