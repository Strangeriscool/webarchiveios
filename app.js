const builds = window.FORTNITE_BUILDS;
const siteContent = window.FORTNITE_SITE_CONTENT || {};
const search = document.querySelector("#search");
const groups = document.querySelector("#archive-groups");
const versionPanel = document.querySelector("#version-panel");
const buildModal = document.querySelector("#build-modal");
const welcomeModal = document.querySelector("#welcome-modal");
const welcomeSeenKey = "fortnite-archive-help-welcome-seen-this-session-v4";
const textAt = (path, fallback = "") => path.split(".").reduce((value, key) => value?.[key], siteContent) ?? fallback;
const buildDialog = document.querySelector(".build-dialog");
const dialogTitle = document.querySelector("#dialog-title");
const dialogSubtitle = document.querySelector("#dialog-subtitle");
const dialogBuilds = document.querySelector("#dialog-builds");
const downloadCounterBaseUrl = "https://counterapi.com/api/strangeriscool.github.io/download";
const downloadCounterUrl = `${downloadCounterBaseUrl}/webarchiveios-total`;
const totalDownloadElement = document.querySelector("#total-download-count");
const buildDownloadCounts = new Map();
const seasonDownloadCounts = new Map();
const buildCounterKey = (build) => `webarchiveios-build-${String(build.version).replace(/[^a-z0-9]/gi, "-")}-${build.cl}`;
const seasonCounterKey = (chapter, season) => `webarchiveios-season-${`${chapter}-${season}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
const buildCounterUrl = (key) => `${downloadCounterBaseUrl}/${key}`;
const freshCounterUrl = (url, options = {}) => {
  const query = new URLSearchParams({ ...options, _refresh: `${Date.now()}-${Math.random().toString(36).slice(2)}` });
  return `${url}?${query}`;
};
const counterValue = (data) => {
  const value = data?.value;
  return value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value))
    ? Number(value)
    : null;
};
function showBuildDownloadCount(key, value) {
  document.querySelectorAll(".build-download-count").forEach((element) => {
    if (element.dataset.buildCount === key) element.textContent = `${Number(value).toLocaleString()} downloads`;
  });
}
function loadBuildDownloadCount(key) {
  if (!buildDownloadCounts.has(key)) {
    const request = fetch(freshCounterUrl(buildCounterUrl(key), { readOnly: "true" }), { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then(counterValue)
      .catch(() => null);
    buildDownloadCounts.set(key, request);
    request.then((value) => {
      // Ignore a read that started before a download click and finished afterward.
      if (buildDownloadCounts.get(key) === request && value !== null) showBuildDownloadCount(key, value);
    });
  }
}
function loadSeasonDownloadCount(key) {
  if (!seasonDownloadCounts.has(key)) {
    const request = fetch(freshCounterUrl(buildCounterUrl(key), { readOnly: "true" }), { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then(counterValue)
      .catch(() => null);
    seasonDownloadCounts.set(key, request);
    request.then((value) => {
      // A delayed read must not replace the newer value returned by a click.
      if (seasonDownloadCounts.get(key) === request && value !== null) {
        document.querySelectorAll(".season-download-total").forEach((element) => {
          if (element.dataset.seasonCount === key) element.textContent = value.toLocaleString();
        });
      }
    });
  }
}
function incrementCounter(url) {
  return fetch(freshCounterUrl(url), { cache: "no-store", keepalive: true })
    .then((response) => response.ok ? response.json() : null)
    .then(counterValue)
    .catch(() => null);
}
async function refreshSharedDownloadCount() {
  try {
    const response = await fetch(freshCounterUrl(downloadCounterUrl, { readOnly: "true" }), { cache: "no-store" });
    if (!response.ok) throw new Error("Counter request failed");
    const data = await response.json();
    const value = counterValue(data);
    if (value !== null) totalDownloadElement.textContent = value.toLocaleString();
  } catch {
    totalDownloadElement.textContent = "—";
  }
}
function recordSharedDownload(key, seasonKey) {
  const totalRequest = incrementCounter(downloadCounterUrl);
  const buildRequest = incrementCounter(buildCounterUrl(key));
  const seasonRequest = incrementCounter(buildCounterUrl(seasonKey));

  totalRequest.then((value) => {
    if (value !== null) totalDownloadElement.textContent = value.toLocaleString();
  });
  buildDownloadCounts.set(key, buildRequest);
  buildRequest.then((value) => {
    if (buildDownloadCounts.get(key) === buildRequest && value !== null) {
      showBuildDownloadCount(key, value);
    }
  });
  seasonDownloadCounts.set(seasonKey, seasonRequest);
  seasonRequest.then((value) => {
    if (seasonDownloadCounts.get(seasonKey) !== seasonRequest || value === null) return;
    document.querySelectorAll(".season-download-total").forEach((element) => {
      if (element.dataset.seasonCount === seasonKey) element.textContent = value.toLocaleString();
    });
  });
}
let activeView = "seasons";
let visibleCount = 36;

const chapterOrder = ["Chapter 1", "Chapter 2", "Chapter 5"];
const chapterForBuild = (build) => build.season === "Chapter 2 Remix" ? "Chapter 5" : build.chapter;
const defaultSeasonArtwork = {
  "Chapter 1|Season 3": "assets/seasons/Season_3_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 4": "assets/seasons/Season_4_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 5": "assets/seasons/Season_5_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 6": "assets/seasons/Season_6_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 7": "assets/seasons/Season_7_-_Key_Art_-_Fortnite.webp",
  "Chapter 1|Season 8": "assets/seasons/Season_8_29_-_Loading_Screen_-_Fortnite.webp",
  "Chapter 1|Season 9": "assets/seasons/Key_Art_Season_9_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 10": "assets/seasons/Key_Art_-_Battle_Pass_Season_10_-_Fortnite.webp",
  "Chapter 2|Season 1": "assets/seasons/Chapter_2_Season_1_-_Keyart_-_Fortnite.webp",
  "Chapter 2|Season 2": "assets/seasons/Chapter_2-_Season_2.webp",
  "Chapter 2|Season 3": "assets/seasons/Chapter_2_Season_3_-_Key_Art_-_Fortnite.webp",
  "Chapter 2|Chapter 2 Remix": "assets/seasons/Chapter_2_Remix_(News_Tab)_-_Promo_-_Fortnite.webp",
  "Chapter 5|Season 4": "assets/seasons/Chapter_5_Season_4_29_-_Keyart_-_Fortnite.webp",
};
const seasonArtwork = { ...defaultSeasonArtwork, ...(siteContent.images?.seasons || {}) };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));
function applySiteContent() {
  document.title = textAt("documentTitle", document.title);
  document.querySelector("#meta-description").content = textAt("metaDescription", "");
  document.querySelector("#brand-copy").innerHTML = `${escapeHtml(textAt("brand.main", "iOS FORTNITE"))}<span>${escapeHtml(textAt("brand.tagline", "ARCHIVE"))}</span>`;
  const brandImage = document.querySelector(".brand-mark");
  if (textAt("brand.image")) brandImage.innerHTML = `<img src="${escapeHtml(textAt("brand.image"))}" alt=""/>`;
  for (const [id, key, fallback] of [["nav-builds", "builds", "iOS Builds"], ["nav-projects", "projects", "Projects"], ["nav-about", "about", "About"]]) {
    document.querySelector(`#${id}`).textContent = textAt(`nav.${key}`, fallback);
  }
  for (const [id, key, fallback] of [["archive-title", "title", "Fortnite Build Archive"], ["archive-description", "description", "Fortnite iOS builds from Chapter 1, Chapter 2, and Chapter 5."], ["summary-label", "summaryLabel", "Builds"], ["downloads-label", "totalDownloadsLabel", "Total downloads"], ["seasons-tab", "seasonsTab", "Seasons"], ["versions-tab", "versionsTab", "Versions"], ["archive-legal", "legal", "An unofficial community archive."]]) {
    document.querySelector(`#${id}`).textContent = textAt(`archive.${key}`, fallback);
  }
  const searchLabel = textAt("archive.searchLabel", "Search iOS builds");
  document.querySelector("#archive-help-description").textContent = textAt("about.archiveHelpDescription", "Need help redirecting a build or found a bug? Join the Discord.");
  document.querySelector("#archive-discord-link").textContent = textAt("about.archiveHelpButton", "Join the Discord ↗");
  document.querySelector("#archive-discord-link").href = textAt("about.issuesUrl", "https://discord.gg/ZHp6ZxVt53");
  search.placeholder = textAt("archive.searchPlaceholder", `${searchLabel}...`);
  search.setAttribute("aria-label", searchLabel);
  document.querySelector("#projects-title").textContent = textAt("projectsPage.title", "Projects");
  document.querySelector("#projects-description").textContent = textAt("projectsPage.description", "iOS projects will appear here.");
  for (const card of document.querySelectorAll("#projects-page .project-card[data-project]")) {
    const id = card.dataset.project;
    const entry = siteContent.projectsPage?.cards?.[id];
    if (!entry) continue;
    const image = card.querySelector("img");
    const title = card.querySelector(".project-card-copy > strong, .project-card-copy > h2");
    const platforms = card.querySelector(".project-platforms") || card.querySelector(".project-card-copy span");
    if (image) {
      image.src = entry.image || "";
      image.alt = entry.alt || entry.title || id;
    }
    if (title) title.textContent = entry.title || id;
    if (platforms) platforms.textContent = entry.platforms || "";
    card.setAttribute("aria-label", `Open ${entry.title || id} project`);
  }
  for (const [id, key, fallback] of [["about-title", "title", "About"], ["about-description", "description", "Credits, help, and information about this archive."], ["credits-title", "creditsTitle", "Credits"], ["credits-intro", "creditsIntro", "Credits to all of the people who helped find these IPAs:"], ["issues-title", "issuesTitle", "Questions / Issues"], ["issues-description", "issuesDescription", "If you have a question or find a problem, contact us on Discord."], ["support-title", "supportTitle", "Support"], ["support-description", "supportDescription", "Need help redirecting the IPAs?"], ["support-prompt", "supportPrompt", "DM me on Discord:"], ["support-handle", "supportHandle", "@strangeriscool"], ["other-title", "otherTitle", "Other Platform Builds"], ["other-description", "otherDescription", "Looking for PC, Android, Switch, or PS4 builds?"], ["about-disclaimer", "disclaimer", "This is an unofficial community archive."]]) {
    document.querySelector(`#${id}`).textContent = textAt(`about.${key}`, fallback);
  }
  document.querySelector("#credits-list").innerHTML = (siteContent.about?.credits || []).map((credit) => `<li><strong>${escapeHtml(credit.name || "")}</strong><span>${escapeHtml(credit.builds || "")}</span></li>`).join("");
  for (const [id, key, fallback] of [["issues-link", "issuesButton", "Join the Discord ↗"], ["other-link", "otherButton", "Browse The Archive ↗"]]) document.querySelector(`#${id}`).textContent = textAt(`about.${key}`, fallback);
  document.querySelector("#issues-link").href = textAt("about.issuesUrl", "https://discord.gg/ZHp6ZxVt53");
  document.querySelector("#other-link").href = textAt("about.otherUrl", "#");
  document.querySelector("#welcome-kicker").textContent = textAt("popup.kicker", "HELP");
  document.querySelector("#welcome-title").textContent = textAt("popup.title", "Need help?");
  document.querySelector("#welcome-description").textContent = textAt("popup.description", "Need help redirecting a build or found a bug? Join the Discord below.");
  document.querySelector("#welcome-primary").textContent = textAt("popup.primaryLabel", "Join the Discord ↗");
  document.querySelector("#welcome-primary").href = textAt("popup.primaryUrl", "https://discord.gg/ZHp6ZxVt53");
  document.querySelector("#welcome-dismiss").textContent = textAt("popup.dismissLabel", "Maybe later");
  document.querySelector(".welcome-dialog").style.backgroundImage = textAt("popup.image") ? `url("${textAt("popup.image")}")` : "none";
  welcomeModal.dataset.enabled = String(siteContent.popup?.enabled !== false);
  document.querySelector("#dialog-kicker").textContent = textAt("archive.dialogKicker", "FORTNITE · iOS ARCHIVE");
}
const seasonOrder = (season) => season === "Chapter 2 Remix" ? 100 : Number(season.replace("Season ", "")) || 0;
const isMatch = (build) => {
  const query = search.value.trim().toLowerCase();
  return `${build.name} ${build.version} ${build.cl} ${build.event} ${build.chapter} ${build.season}`.toLowerCase().includes(query);
};
const ordered = (items) => {
  return [...items];
};

function renderRows(items, limit = items.length) {
  return ordered(items).slice(0, limit).map((build) => {
    const counterKey = buildCounterKey(build);
    const seasonKey = seasonCounterKey(chapterForBuild(build), build.season);
    return `<article class="version-row">
    <div class="version-name">${escapeHtml(build.name)}<small>Version ${escapeHtml(build.version)} · CL ${escapeHtml(build.cl)}</small></div>
    <div class="version-event">${!build.event || build.event === "Archive build" || build.event === "—" ? escapeHtml(textAt("archive.noEvent", "No event")) : escapeHtml(build.event)}</div>
    <div class="version-chapter">${escapeHtml(build.chapter)} · ${escapeHtml(build.season)}</div>
    <a class="download-button" data-build-counter="${counterKey}" data-season-counter="${seasonKey}" href="${escapeHtml(build.url)}" target="_blank" rel="noreferrer">↓ ${escapeHtml(textAt("archive.downloadButton", "Download"))}</a>
    <span class="build-download-count" data-build-count="${counterKey}" aria-label="Build download count">— downloads</span>
  </article>`;
  }).join("");
}

function bindDownloadCounts(container) {
  container.querySelectorAll(".download-button").forEach((link) => {
    const key = link.dataset.buildCounter;
    const seasonKey = link.dataset.seasonCounter;
    loadBuildDownloadCount(key);
    link.addEventListener("click", () => recordSharedDownload(key, seasonKey));
  });
}

function renderSeasons(filtered) {
  const query = search.value.trim().toLowerCase();
  groups.innerHTML = chapterOrder.map((chapterName) => {
    const chapterBuilds = filtered.filter((build) => chapterForBuild(build) === chapterName);
    const seasons = [...new Set(builds.filter((build) => chapterForBuild(build) === chapterName).map((build) => build.season))]
      .sort((a, b) => seasonOrder(a) - seasonOrder(b));
    const cards = seasons.filter((season) => {
      const seasonBuilds = chapterBuilds.filter((build) => build.season === season);
      return seasonBuilds.length > 0 || !query;
    }).map((season, index) => {
      const seasonBuilds = chapterBuilds.filter((build) => build.season === season);
      if (!seasonBuilds.length) return "";
      const title = season === "Chapter 2 Remix" ? "Remix" : season.replace("Chapter 2 ", "");
      const artwork = seasonArtwork[`${season === "Chapter 2 Remix" ? "Chapter 2" : chapterName}|${season}`];
      const dataChapter = chapterName;
      const counterKey = seasonCounterKey(dataChapter, season);
      loadSeasonDownloadCount(counterKey);
      return `<button class="season-card" data-index="${index % 9}" data-chapter="${escapeHtml(dataChapter)}" data-season="${escapeHtml(season)}"${artwork ? ` style="--season-art: url('${escapeHtml(artwork)}')"` : ""}>
        <span class="card-copy"><strong>${escapeHtml(title)}</strong><span class="card-meta"><span>↓ <b>${seasonBuilds.length}</b> ${escapeHtml(textAt("archive.buildsSuffix", "builds"))}</span><span class="season-downloads">↗ <b class="season-download-total" data-season-count="${counterKey}">—</b> downloads</span></span></span>
      </button>`;
    }).join("");
    if (!cards) return "";
    return `<section class="chapter-section"><div class="chapter-heading"><h2>${chapterName}</h2><span>${seasons.filter((season) => chapterBuilds.some((build) => build.season === season)).length} ${escapeHtml(textAt("archive.seasonsSuffix", "seasons"))}</span></div><div class="season-grid">${cards}</div></section>`;
  }).join("");

  groups.querySelectorAll(".season-card").forEach((card) => card.addEventListener("click", () => {
    openSeason(card.dataset.chapter, card.dataset.season);
  }));
}

function openSeason(chapterName, season) {
  const items = builds.filter((build) => chapterForBuild(build) === chapterName && build.season === season && isMatch(build));
  dialogTitle.textContent = `${chapterName} · ${season === "Chapter 2 Remix" ? "Remix" : season.replace("Chapter 2 ", "")}`;
  buildDialog.dataset.chapter = chapterName;
  buildDialog.dataset.season = season;
  dialogSubtitle.textContent = `${items.length} ${textAt(items.length === 1 ? "archive.archivedOne" : "archive.archivedMany", items.length === 1 ? "archived build" : "archived builds")}`;
  dialogBuilds.innerHTML = items.length
    ? `<div class="version-list">${renderRows(items)}</div>`
    : `<div class="empty-state">${escapeHtml(textAt("archive.emptySearch", "No builds match the current filters."))}</div>`;
  bindDownloadCounts(dialogBuilds);
  buildModal.hidden = false;
  document.body.classList.add("modal-open");
  buildModal.querySelector(".dialog-close").focus();
}

function closeSeason() {
  buildModal.hidden = true;
  document.body.classList.remove("modal-open");
}

buildModal.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeSeason));

function closeWelcome() {
  welcomeModal.hidden = true;
  document.body.classList.remove("modal-open");
  try { sessionStorage.setItem(welcomeSeenKey, "1"); } catch {}
}

welcomeModal.querySelectorAll("[data-close-welcome]").forEach((button) => button.addEventListener("click", closeWelcome));

function render() {
  const filtered = builds.filter(isMatch);
  document.querySelector("#build-count").textContent = builds.length;
  document.querySelector("#result-count").textContent = filtered.length;
  if (activeView === "seasons") {
    groups.hidden = false;
    versionPanel.hidden = true;
    renderSeasons(filtered);
  } else {
    groups.hidden = true;
    versionPanel.hidden = false;
    const page = filtered.slice(0, visibleCount);
    versionPanel.innerHTML = `<div class="panel-heading"><h2>${escapeHtml(textAt("archive.versionsTitle", "All iOS versions"))}</h2><span>${filtered.length} ${escapeHtml(textAt("archive.buildsSuffix", "builds"))}</span></div><div class="version-list">${renderRows(page)}</div>${filtered.length > visibleCount ? `<button class="load-more" id="load-more">${escapeHtml(textAt("archive.loadMoreButton", "Load more builds"))}</button>` : ""}`;
    bindDownloadCounts(versionPanel);
    document.querySelector("#load-more")?.addEventListener("click", () => { visibleCount += 36; render(); });
  }
}

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => {
  activeView = button.dataset.view;
  visibleCount = 36;
  document.querySelectorAll("[data-view]").forEach((item) => item.classList.toggle("active", item === button));
  render();
}));
search.addEventListener("input", render);
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    search.focus();
  }
  if (event.key === "Escape" && document.activeElement === search) search.blur();
  if (event.key === "Escape" && !buildModal.hidden) closeSeason();
  if (event.key === "Escape" && !welcomeModal.hidden) closeWelcome();
});
applySiteContent();
render();
refreshSharedDownloadCount();

const buildsPage = document.querySelector("#builds-page");
const projectsPage = document.querySelector("#projects-page");
const aboutPage = document.querySelector("#about-page");
const projectDetailPage = document.querySelector("#project-detail-page");
const projectDetailTitle = document.querySelector("#project-detail-title");
const projectDetailSubtitle = document.querySelector("#project-detail-subtitle");
const projectDetailContent = document.querySelector("#project-detail-content");
const showPage = (page) => {
  buildsPage.hidden = page !== "builds";
  projectsPage.hidden = page !== "projects";
  aboutPage.hidden = page !== "about";
  projectDetailPage.hidden = !page.startsWith("project:");
  document.querySelectorAll(".site-header nav [data-page]").forEach((item) => item.classList.toggle("nav-current", item.dataset.page === (page.startsWith("project:") ? "projects" : page)));
  location.hash = page.startsWith("project:") ? `project-${encodeURIComponent(page.slice(8).toLowerCase())}` : page === "builds" ? "archive" : page;
  window.scrollTo(0, 0);
};
document.querySelectorAll(".site-header nav [data-page]").forEach((link) => link.addEventListener("click", (event) => {
  event.preventDefault();
  showPage(link.dataset.page);
}));

projectsPage.querySelectorAll(".project-card[data-project]").forEach((card) => card.addEventListener("click", () => {
  openProject(card.dataset.project);
}));
function openProject(project) {
  const details = siteContent.projectsPage?.cards?.[project];
  projectDetailTitle.textContent = details?.title || project;
  projectDetailSubtitle.textContent = details?.platforms || "iOS Project";
  const body = details ? [
    `<img class="project-info-art" src="${escapeHtml(details.image || "")}" alt="${escapeHtml(details.alt || details.title || project)}"/>`,
    `<div class="project-info-copy">${details.detailTitle ? `<h2>${escapeHtml(details.detailTitle)}</h2>` : ""}${details.detailDescription ? `<p>${escapeHtml(details.detailDescription)}</p>` : ""}${details.buttonLabel && details.buttonUrl ? `<a class="about-action" href="${escapeHtml(details.buttonUrl)}" target="_blank" rel="noreferrer">${escapeHtml(details.buttonLabel)}</a>` : ""}</div>`,
  ].filter(Boolean).join("") : "";
  projectDetailContent.innerHTML = body ? `<article class="about-card project-info">${body}</article>` : "";
  showPage(`project:${project}`);
}
document.querySelector("#project-back").addEventListener("click", () => showPage("projects"));

const projectHash = location.hash.match(/^#project-(apex|lyra|ezfn|era)$/i);
const initialPage = projectHash ? `project:${projectHash[1]}` : location.hash === "#projects" ? "projects" : location.hash === "#about" ? "about" : "builds";
if (projectHash) openProject(projectHash[1][0].toUpperCase() + projectHash[1].slice(1));
showPage(initialPage);
try {
  if (welcomeModal.dataset.enabled === "true" && sessionStorage.getItem(welcomeSeenKey) !== "1") {
    welcomeModal.hidden = false;
    document.body.classList.add("modal-open");
    welcomeModal.querySelector(".welcome-close").focus();
  }
} catch {
  if (welcomeModal.dataset.enabled === "true") {
    welcomeModal.hidden = false;
    document.body.classList.add("modal-open");
  }
}
