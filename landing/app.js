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

const root = document.documentElement;
const searchInput = document.getElementById("preview-search-input");
const appGrid = document.getElementById("preview-grid");
const policyChipLabel = document.getElementById("policy-chip-label");
const themeToggle = document.getElementById("theme-toggle");

let activeGroup = "all";
let activePolicy = "guard";

function renderApps() {
  if (!appGrid) return;
  const query = (searchInput?.value || "").trim().toLowerCase();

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
      <div class="app-tile">
        <div class="app-monogram">${app.name.slice(0, 2).toUpperCase()}</div>
        <div class="app-name">${app.name}</div>
        <div class="app-meta">${app.meta}</div>
      </div>`
    )
    .join("");
}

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
    e.preventDefault();
    searchInput?.focus();
  }
});

document.getElementById("policy-chip")?.addEventListener("click", () => {
  const order = ["guard", "soft", "strict"];
  const next = order[(order.indexOf(activePolicy) + 1) % order.length];
  activePolicy = next;
  if (policyChipLabel) {
    policyChipLabel.textContent = POLICY_TEXT[next];
  }
});

themeToggle?.addEventListener("click", () => {
  const current = root.getAttribute("data-theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  themeToggle.textContent = next === "dark" ? "Light" : "Dark";
});

document.querySelectorAll("[data-set-accent]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const accent = btn.getAttribute("data-set-accent") || "ember";
    root.setAttribute("data-accent", accent);
  });
});

renderApps();
