const APPS = [
  { name: "Brave", group: "work", meta: "brave.exe" },
  { name: "VS Code", group: "work", meta: "Code.exe" },
  { name: "Windows Terminal", group: "work", meta: "wt.exe" },
  { name: "Figma", group: "work", meta: "Figma.exe" },
  { name: "Spotify", group: "media", meta: "Spotify.exe" },
  { name: "VLC", group: "media", meta: "vlc.exe" },
  { name: "Steam", group: "games", meta: "steam.exe" },
  { name: "Obsidian", group: "work", meta: "Obsidian.exe" },
];

const POLICY_TEXT = {
  soft: "Brave only · Soft",
  guard: "Brave only · Guard",
  strict: "Brave only · Strict (Planned)",
};

const STORAGE_KEYS = {
  theme: "intrepid.theme",
  accent: "intrepid.accent",
  previewTab: "intrepid.preview-tab",
};

const root = document.documentElement;
const searchInput = document.getElementById("preview-search-input");
const appGrid = document.getElementById("preview-grid");
const policyChip = document.getElementById("policy-chip");
const policyChipLabel = document.getElementById("policy-chip-label");
const themeToggle = document.getElementById("theme-toggle");

let activeGroup = "all";
let activePolicy = "guard";
let toastTimer = null;

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

function showToast(message) {
  let toast = document.getElementById("intrepid-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "intrepid-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.style.cssText = [
      "position: fixed",
      "bottom: 20px",
      "right: 20px",
      "z-index: 9999",
      "padding: 6px 10px",
      "border-radius: var(--radius-sm, 6px)",
      "background: var(--bg-raised, #17171a)",
      "border: 1px solid var(--border-default, #26262b)",
      "color: var(--text-secondary, #9a9892)",
      "font-family: var(--font-mono, ui-monospace, monospace)",
      "font-size: 12px",
      "pointer-events: none",
      "opacity: 0",
      "transition: opacity 140ms ease-out",
    ].join(";");
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.style.opacity = "1";

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.style.opacity = "0";
  }, 1200);
}

// --- Theme persistence ---
function applyTheme(theme) {
  const resolved = theme === "light" ? "light" : "dark";
  root.setAttribute("data-theme", resolved);
  if (themeToggle) {
    themeToggle.setAttribute("aria-pressed", String(resolved === "light"));
    if (!themeToggle.querySelector("svg")) {
      themeToggle.textContent = resolved === "dark" ? "Light" : "Dark";
    }
  }
}

const savedTheme = readStorage(STORAGE_KEYS.theme);
const preferredTheme = window.matchMedia?.("(prefers-color-scheme: light)").matches
  ? "light"
  : "dark";
applyTheme(savedTheme || preferredTheme);

themeToggle?.addEventListener("click", () => {
  const current = root.getAttribute("data-theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  writeStorage(STORAGE_KEYS.theme, next);
});

// --- Accent dots persistence & active state ---
const accentDots = document.querySelectorAll("[data-set-accent]");

function applyAccent(accent) {
  const resolved = accent || "ember";
  root.setAttribute("data-accent", resolved);
  accentDots.forEach((dot) => {
    const isActive = dot.getAttribute("data-set-accent") === resolved;
    dot.setAttribute("aria-pressed", String(isActive));
    if (dot.getAttribute("role") === "radio") {
      dot.setAttribute("aria-checked", String(isActive));
    }
    dot.classList.toggle("active", isActive);
  });
}

applyAccent(readStorage(STORAGE_KEYS.accent) || root.getAttribute("data-accent") || "ember");

accentDots.forEach((btn) => {
  btn.addEventListener("click", () => {
    const accent = btn.getAttribute("data-set-accent") || "ember";
    applyAccent(accent);
    writeStorage(STORAGE_KEYS.accent, accent);
  });
});

// --- 7-tab interactive preview ---
const previewTabs = document.querySelectorAll('.preview-tabs [role="tab"]');
const previewPanels = document.querySelectorAll('.preview-body [role="tabpanel"]');

function selectPreviewTab(tabId) {
  if (!previewTabs.length) return;
  const targetTab =
    Array.from(previewTabs).find(
      (t) =>
        t.id === `tab-btn-${tabId}` ||
        t.getAttribute("aria-controls") === `tab-${tabId}` ||
        t.getAttribute("data-tab") === tabId
    ) || previewTabs[0];

  const controlsId = targetTab.getAttribute("aria-controls");
  previewTabs.forEach((t) => t.setAttribute("aria-selected", String(t === targetTab)));
  previewPanels.forEach((p) => {
    p.hidden = p.id !== controlsId;
  });

  const normalized = targetTab.id.replace(/^tab-btn-/, "");
  writeStorage(STORAGE_KEYS.previewTab, normalized);
}

if (previewTabs.length) {
  const savedTab = readStorage(STORAGE_KEYS.previewTab) || "library";
  selectPreviewTab(savedTab);

  previewTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const tabId = tab.id.replace(/^tab-btn-/, "");
      selectPreviewTab(tabId);
    });
  });
}

document.querySelectorAll("[data-open-tab]").forEach((trigger) => {
  trigger.addEventListener("click", (e) => {
    e.preventDefault();
    const tabId = trigger.getAttribute("data-open-tab");
    if (tabId) selectPreviewTab(tabId);
    document.querySelector(".preview-window")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
});

// --- Library tab: group counts, filtering, demo launch toast ---
function updateGroupCounts(query) {
  document.querySelectorAll("[data-group]").forEach((btn) => {
    const group = btn.getAttribute("data-group") || "all";
    const countEl = btn.querySelector(".group-count, .mono");
    if (!countEl) return;
    const count = APPS.filter((app) => {
      const groupMatch = group === "all" || app.group === group;
      const queryMatch =
        !query ||
        app.name.toLowerCase().includes(query) ||
        app.meta.toLowerCase().includes(query);
      return groupMatch && queryMatch;
    }).length;
    countEl.textContent = String(count);
  });
}

function renderApps() {
  if (!appGrid) return;
  const query = (searchInput?.value || "").trim().toLowerCase();
  updateGroupCounts(query);

  const filtered = APPS.filter((app) => {
    const groupMatch = activeGroup === "all" || app.group === activeGroup;
    const queryMatch =
      !query ||
      app.name.toLowerCase().includes(query) ||
      app.meta.toLowerCase().includes(query);
    return groupMatch && queryMatch;
  });

  if (filtered.length === 0) {
    appGrid.innerHTML =
      '<div style="grid-column: 1 / -1; color: var(--text-tertiary); font-size: 13px;">No matching apps in this group.</div>';
    return;
  }

  appGrid.innerHTML = filtered
    .map(
      (app) => `
      <button type="button" class="app-tile" title="Launch in Intrepid (demo)">
        <div class="app-monogram">${app.name.slice(0, 2).toUpperCase()}</div>
        <div class="app-name">${app.name}</div>
        <div class="app-meta">${app.meta}</div>
      </button>`
    )
    .join("");
}

appGrid?.addEventListener("click", (e) => {
  if (e.target.closest(".app-tile")) {
    showToast("Demo only");
  }
});

document.querySelectorAll("[data-group]").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeGroup = btn.getAttribute("data-group") || "all";
    document.querySelectorAll("[data-group]").forEach((el) => el.classList.remove("active"));
    btn.classList.add("active");
    renderApps();
  });
});

searchInput?.addEventListener("input", renderApps);

document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== searchInput) {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    e.preventDefault();
    searchInput?.focus();
  }
});

// --- Policy chip cycle + 200ms status-dot pulse ---
policyChip?.addEventListener("click", () => {
  const order = ["guard", "soft", "strict"];
  const next = order[(order.indexOf(activePolicy) + 1) % order.length];
  activePolicy = next;
  if (policyChipLabel) {
    policyChipLabel.textContent = POLICY_TEXT[next];
  }

  const dot = policyChip.querySelector(".status-dot");
  if (dot) {
    dot.classList.remove("is-pulsing");
    void dot.offsetWidth;
    dot.classList.add("is-pulsing");
    setTimeout(() => {
      dot.classList.remove("is-pulsing");
    }, 200);
  }
});

// --- AI tab: approval buttons ---
document.querySelectorAll(".ai-tool-actions button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".ai-tool-call");
    if (!card) return;
    const status = card.querySelector(".ai-tool-status");
    const actions = card.querySelector(".ai-tool-actions");
    const isDeny = btn.textContent?.trim().toLowerCase().includes("deny");

    if (status) {
      status.textContent = isDeny ? "denied" : "approved";
      status.classList.remove("pending", "approved", "denied");
      status.classList.add(isDeny ? "denied" : "approved");
    }
    if (actions) {
      actions.style.opacity = "0.45";
      actions.querySelectorAll("button").forEach((b) => {
        b.disabled = true;
      });
    }
  });
});

// --- Copy buttons + toast ---
document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = btn.getAttribute("data-copy");
    if (!text) return;
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Fallback: still show feedback if clipboard API is unavailable.
    }
    showToast("Copied");
  });
});

renderApps();
