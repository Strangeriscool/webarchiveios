const builds = window.FORTNITE_BUILDS;
const siteContent = window.FORTNITE_SITE_CONTENT || {};
const androidBuilds = window.FORTNITE_ANDROID_BUILDS || [];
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
function initBackgroundParticles() {
  const canvas = document.querySelector("#background-particles");
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return;

  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = motionPreference.matches;
  let particles = [];
  let width = 0;
  let height = 0;
  let lastFrame = 0;
  let animationFrame = 0;

  const resize = () => {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const count = Math.min(46, Math.max(14, Math.round((width * height) / 26000)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.55 + Math.random() * 1.1,
      opacity: 0.24 + Math.random() * 0.48,
      vx: (Math.random() - 0.5) * 2.2,
      vy: (Math.random() - 0.5) * 1.5,
      phase: Math.random() * Math.PI * 2,
    }));
  };

  const draw = (time) => {
    if (document.hidden) return;
    if (time - lastFrame < 32) {
      animationFrame = requestAnimationFrame(draw);
      return;
    }
    const elapsed = lastFrame ? Math.min((time - lastFrame) / 1000, 0.05) : 0;
    lastFrame = time;
    context.clearRect(0, 0, width, height);
    for (const particle of particles) {
      if (!reducedMotion) {
        particle.x += particle.vx * elapsed;
        particle.y += particle.vy * elapsed;
        if (particle.x < -2) particle.x = width + 2;
        if (particle.x > width + 2) particle.x = -2;
        if (particle.y < -2) particle.y = height + 2;
        if (particle.y > height + 2) particle.y = -2;
      }
      const twinkle = reducedMotion ? 1 : 0.78 + Math.sin(time * 0.0007 + particle.phase) * 0.22;
      context.globalAlpha = particle.opacity * twinkle;
      context.fillStyle = "#f2f5fa";
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    animationFrame = requestAnimationFrame(draw);
  };

  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(animationFrame);
      return;
    }
    lastFrame = 0;
    animationFrame = requestAnimationFrame(draw);
  });
  motionPreference.addEventListener?.("change", (event) => { reducedMotion = event.matches; });
  resize();
  animationFrame = requestAnimationFrame(draw);
}
initBackgroundParticles();
const downloadCounterBaseUrl = "https://countapi.mileshilliard.com/api/v1";
const downloadCounterPrefix = "strangeriscool-webarchiveios-v2";
const downloadCounterKey = (key) => `${downloadCounterPrefix}-${key}`;
const downloadCounterUrl = `${downloadCounterBaseUrl}/get/${downloadCounterKey("total")}`;
const downloadCounterHitUrl = `${downloadCounterBaseUrl}/hit/${downloadCounterKey("total")}`;
const totalDownloadElement = document.querySelector("#total-download-count");
const combinedDownloadElement = document.querySelector("#combined-download-count");
const combinedBuildCountElement = document.querySelector("#combined-build-count");
if (combinedBuildCountElement) combinedBuildCountElement.textContent = (builds.length + androidBuilds.length).toLocaleString();
let iosTotalDownloads = null;
let androidTotalDownloads = null;
let combinedAnimationFrame = 0;
function animateCombinedDownloadCount() {
  if (!combinedDownloadElement || iosTotalDownloads === null || androidTotalDownloads === null) return;
  const target = iosTotalDownloads + androidTotalDownloads + historicalDownloadBaselineTotal;
  cancelAnimationFrame(combinedAnimationFrame);
  const current = Number(combinedDownloadElement.dataset.value || 0);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || current === target) {
    combinedDownloadElement.textContent = target.toLocaleString();
    combinedDownloadElement.dataset.value = String(target);
    return;
  }
  const start = performance.now();
  const duration = 3000;
  const tick = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = progress ** 2;
    const value = Math.round(current + (target - current) * eased);
    combinedDownloadElement.textContent = value.toLocaleString();
    combinedDownloadElement.dataset.value = String(value);
    if (progress < 1) combinedAnimationFrame = requestAnimationFrame(tick);
  };
  combinedAnimationFrame = requestAnimationFrame(tick);
}
const buildDownloadCounts = new Map();
const seasonDownloadCounts = new Map();
const buildCounterKey = (build) => downloadCounterKey(`build-${String(build.version).replace(/[^a-z0-9]/gi, "-")}-${String(build.cl).replace(/[^a-z0-9]/gi, "-")}`);
const seasonCounterKey = (chapter, season) => downloadCounterKey(`season-${`${chapter}-${season}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`);
const historicalCountsByVersion = new Map([["5.41.0",36],["12.00",32],["13.00",30],["7.00.0",24],["4.0.0",22],["3.6.0",18],["6.21.0",16],["9.00.0",10],["10.00",7],["32.00",5]]);
const historicalBuildCounts = new Map();
const historicalSeasonCounts = new Map();
for (const build of builds) {
  const baseline = build.season === "Chapter 2 Remix" ? historicalCountsByVersion.get("32.00") || 0 : historicalCountsByVersion.get(build.version) || 0;
  if (!baseline) continue;
  historicalBuildCounts.set(buildCounterKey(build), baseline);
  const counterChapter = build.season === "Chapter 2 Remix" ? "Chapter 5" : build.chapter;
  const key = seasonCounterKey(counterChapter, build.season);
  historicalSeasonCounts.set(key, (historicalSeasonCounts.get(key) || 0) + baseline);
}
const historicalDownloadBaselineTotal = [...historicalBuildCounts.values()].reduce((total, count) => total + count, 0);
const historicalBuildCount = (key) => historicalBuildCounts.get(key) || 0;
const historicalSeasonCount = (key) => historicalSeasonCounts.get(key) || 0;
const buildCounterUrl = (key) => `${downloadCounterBaseUrl}/get/${key}`;
const buildCounterHitUrl = (key) => `${downloadCounterBaseUrl}/hit/${key}`;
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
function readCounter(url) {
  return fetch(freshCounterUrl(url), { cache: "no-store" })
    .then((response) => response.status === 404 ? { value: 0 } : response.ok ? response.json() : null)
    .then(counterValue)
    .catch(() => null);
}
function showBuildDownloadCount(key, value) {
  document.querySelectorAll(".build-download-count").forEach((element) => {
    if (element.dataset.buildCount === key) element.textContent = `${(Number(value) + historicalBuildCount(key)).toLocaleString()} downloads`;
  });
}
function loadBuildDownloadCount(key) {
  if (!buildDownloadCounts.has(key)) {
    const request = readCounter(buildCounterUrl(key));
    buildDownloadCounts.set(key, request);
    request.then((value) => {
      // Ignore a read that started before a download click and finished afterward.
      if (buildDownloadCounts.get(key) === request && value !== null) showBuildDownloadCount(key, value);
    });
  }
}
function loadSeasonDownloadCount(key) {
  if (!seasonDownloadCounts.has(key)) {
    const request = readCounter(buildCounterUrl(key));
    seasonDownloadCounts.set(key, request);
    request.then((value) => {
      // A delayed read must not replace the newer value returned by a click.
      if (seasonDownloadCounts.get(key) === request && value !== null) {
        document.querySelectorAll(".season-download-total").forEach((element) => {
          if (element.dataset.seasonCount === key) element.textContent = (value + historicalSeasonCount(key)).toLocaleString();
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
const androidDownloadCountElement = document.querySelector("#android-download-count");
const androidTotalCounterKey = downloadCounterKey("android-total");
const androidTotalCounterUrl = buildCounterUrl(androidTotalCounterKey);
const androidBuildCounterKey = (build) => downloadCounterKey(`android-build-${String(build.version).replace(/[^a-z0-9]/gi, "-")}-${String(build.cl).replace(/[^a-z0-9]/gi, "-")}`);
const androidSeasonCounterKey = (chapter, season) => downloadCounterKey(`android-season-${`${chapter}-${season}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`);
function refreshAndroidDownloadCount() {
  readCounter(androidTotalCounterUrl).then((value) => {
    androidTotalDownloads = value;
    androidDownloadCountElement.textContent = value === null ? "—" : value.toLocaleString();
    animateCombinedDownloadCount();
  });
}
function recordAndroidDownload(buildKey, seasonKey) {
  incrementCounter(buildCounterHitUrl(androidTotalCounterKey)).then((value) => {
    if (value !== null) {
      androidTotalDownloads = value;
      androidDownloadCountElement.textContent = value.toLocaleString();
      animateCombinedDownloadCount();
    }
  });
  const buildRequest = incrementCounter(buildCounterHitUrl(buildKey));
  buildDownloadCounts.set(buildKey, buildRequest);
  buildRequest.then((value) => {
    if (buildDownloadCounts.get(buildKey) === buildRequest && value !== null) showBuildDownloadCount(buildKey, value);
  });
  const seasonRequest = incrementCounter(buildCounterHitUrl(seasonKey));
  seasonDownloadCounts.set(seasonKey, seasonRequest);
  seasonRequest.then((value) => {
    if (seasonDownloadCounts.get(seasonKey) !== seasonRequest || value === null) return;
    document.querySelectorAll(".season-download-total").forEach((element) => {
      if (element.dataset.seasonCount === seasonKey) element.textContent = (value + historicalSeasonCount(seasonKey)).toLocaleString();
    });
  });
}
async function refreshSharedDownloadCount() {
  try {
    const value = await readCounter(downloadCounterUrl);
    if (value === null) throw new Error("Counter request failed");
    iosTotalDownloads = value;
    totalDownloadElement.textContent = (value + historicalDownloadBaselineTotal).toLocaleString();
    animateCombinedDownloadCount();
  } catch {
    iosTotalDownloads = null;
    totalDownloadElement.textContent = "—";
    if (combinedDownloadElement) combinedDownloadElement.textContent = "—";
  }
}
function recordSharedDownload(key, seasonKey) {
  const totalRequest = incrementCounter(downloadCounterHitUrl);
  const buildRequest = incrementCounter(buildCounterHitUrl(key));
  const seasonRequest = incrementCounter(buildCounterHitUrl(seasonKey));

  totalRequest.then((value) => {
    if (value !== null) {
      iosTotalDownloads = value;
      totalDownloadElement.textContent = (value + historicalDownloadBaselineTotal).toLocaleString();
      animateCombinedDownloadCount();
    }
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
      if (element.dataset.seasonCount === seasonKey) element.textContent = (value + historicalSeasonCount(seasonKey)).toLocaleString();
    });
  });
}
function animateArchiveView(element) {
  element.classList.remove("archive-view-enter");
  void element.offsetWidth;
  element.classList.add("archive-view-enter");
  element.addEventListener("animationend", () => element.classList.remove("archive-view-enter"), { once: true });
}
let activeView = "seasons";
const chapterOrder = ["Chapter 1", "Chapter 2", "Chapter 5", "Chapter 6"];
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
function platformPreviewArt(platform) {
  const source = platform === "android"
    ? androidBuilds.filter((build) => build.chapter !== "Chapter 1" && !(build.chapter === "Chapter 2" && ["Season 1", "Season 2", "Season 3"].includes(build.season)))
    : platform === "ios" ? builds : [...builds, ...androidBuilds];
  const bySeason = new Map();
  source.forEach((build) => {
    const chapter = platform === "ios" ? chapterForBuild(build) : build.season === "Chapter 2 Remix" ? "Chapter 2" : build.chapter;
    const key = `${chapter}|${build.season}`;
    const artChapter = build.season === "Chapter 2 Remix" ? "Chapter 2" : chapter;
    const image = seasonArtwork[`${artChapter}|${build.season}`];
    if (!bySeason.has(key) && image) bySeason.set(key, { key, chapter, season: build.season, image });
  });
  return [...bySeason.values()].sort((a, b) => Number(a.chapter.match(/\d+/)?.[0] || 0) - Number(b.chapter.match(/\d+/)?.[0] || 0) || seasonOrder(a.season) - seasonOrder(b.season));
}
function initPlatformSeasonPreviews() {
  const previews = { ios: platformPreviewArt("ios"), android: platformPreviewArt("android") };
  const heroImage = document.querySelector(".home-feature-main>img");
  const heroItems = platformPreviewArt("all");
  [...Object.values(previews).flat(), ...heroItems].forEach(({ image }) => { const preload = new Image(); preload.src = image; });
  const cycleImage = (image, items, interval) => {
    let timer = 0;
    let swapTimer = 0;
    let index = -1;
    const advance = () => {
      index = (index + 1) % items.length;
      window.clearTimeout(swapTimer);
      image.classList.add("preview-changing");
      swapTimer = window.setTimeout(() => {
        image.src = items[index].image;
        image.alt = `${items[index].chapter} ${items[index].season} Fortnite artwork`;
        image.classList.remove("preview-changing");
      }, 250);
    };
    const start = () => {
      window.clearInterval(timer);
      if (!items.length) return;
      advance();
      timer = window.setInterval(advance, interval);
    };
    const stop = (src, alt) => {
      window.clearInterval(timer);
      window.clearTimeout(swapTimer);
      image.src = src;
      image.alt = alt;
      image.classList.remove("preview-changing");
      index = -1;
    };
    return { start, stop };
  };
  if (heroImage && heroItems.length) cycleImage(heroImage, heroItems, 4500).start();
  document.querySelectorAll('[data-season-preview="ios"], [data-season-preview="android"]').forEach((control) => {
    const previewImage = control.querySelector("img");
    if (!previewImage) return;
    const list = previews[control.dataset.seasonPreview] || [];
    if (!list.length) return;
    const defaultImage = previewImage.getAttribute("src");
    const defaultAlt = previewImage.getAttribute("alt");
    const loop = cycleImage(previewImage, list, 2800);
    control.addEventListener("pointerenter", loop.start);
    control.addEventListener("pointerleave", () => loop.stop(defaultImage, defaultAlt));
    control.addEventListener("focus", loop.start);
    control.addEventListener("blur", () => loop.stop(defaultImage, defaultAlt));
    control.addEventListener("click", () => loop.stop(defaultImage, defaultAlt));
  });
}
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));
function applySiteContent() {
  document.title = textAt("documentTitle", document.title);
  document.querySelector("#meta-description").content = textAt("metaDescription", "");
  document.querySelector("#brand-copy").innerHTML = `${escapeHtml(textAt("brand.main", "MOBILE FORTNITE"))}<span>${escapeHtml(textAt("brand.tagline", "ARCHIVE"))}</span>`;
  const brandImage = document.querySelector(".brand-mark");
  if (textAt("brand.image")) brandImage.innerHTML = `<img src="${escapeHtml(textAt("brand.image"))}" alt=""/>`;
  for (const [id, key, fallback] of [["nav-builds", "builds", "iOS Builds"], ["nav-android", "android", "Android Builds"], ["nav-projects", "projects", "Projects"], ["nav-about", "about", "About"]]) {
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
    <div class="download-actions"><a class="download-button download-icon-button" data-build-counter="${counterKey}" data-season-counter="${seasonKey}" href="${escapeHtml(build.url)}" target="_blank" rel="noreferrer" aria-label="Download ${escapeHtml(build.name)}" title="Download"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg></a>
    <span class="build-download-count" data-build-count="${counterKey}" aria-label="Build download count">${historicalBuildCount(counterKey).toLocaleString()} downloads</span></div>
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
      return `<div class="season-card" role="button" aria-label="${escapeHtml(title)} downloads" tabindex="0" data-index="${index % 9}" data-chapter="${escapeHtml(dataChapter)}" data-season="${escapeHtml(season)}"${artwork ? ` style="--season-art: url('${escapeHtml(artwork)}')"` : ""}>
        <span class="season-card-download" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg></span>
        <span class="card-copy"><strong>${escapeHtml(title)}</strong><span class="card-meta"><span><b>${seasonBuilds.length}</b> ${escapeHtml(textAt("archive.buildsSuffix", "builds"))}</span><span class="season-downloads"><b class="season-download-total" data-season-count="${counterKey}">${historicalSeasonCount(counterKey).toLocaleString()}</b> downloads</span></span></span>
      </div>`;
    }).join("");
    if (!cards) return "";
    return `<section class="chapter-section"><div class="chapter-heading"><h2>${chapterName}</h2><span>${seasons.filter((season) => chapterBuilds.some((build) => build.season === season)).length} ${escapeHtml(textAt("archive.seasonsSuffix", "seasons"))}</span></div><div class="season-grid">${cards}</div></section>`;
  }).join("");

  groups.querySelectorAll(".season-card").forEach((card) => {
    const open = () => openSeason(card.dataset.chapter, card.dataset.season);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.target === card && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        open();
      }
    });
  });
}

function openSeason(chapterName, season) {
  const items = builds.filter((build) => chapterForBuild(build) === chapterName && build.season === season && isMatch(build));
  document.querySelector("#dialog-kicker").textContent = "FORTNITE · iOS ARCHIVE";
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
  if (activeView === "seasons") {
    groups.hidden = false;
    versionPanel.hidden = true;
    renderSeasons(filtered);
  } else {
    groups.hidden = true;
    versionPanel.hidden = false;
    versionPanel.innerHTML = `<div class="panel-heading"><h2>${escapeHtml(textAt("archive.versionsTitle", "All iOS versions"))}</h2><span>${filtered.length} ${escapeHtml(textAt("archive.buildsSuffix", "builds"))}</span></div><div class="version-list">${renderRows(filtered)}</div>`;
    bindDownloadCounts(versionPanel);
  }
}

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => {
  activeView = button.dataset.view;
  document.querySelectorAll("[data-view]").forEach((item) => item.classList.toggle("active", item === button));
  render();
  animateArchiveView(activeView === "seasons" ? groups : versionPanel);
}));
search.addEventListener("input", render);
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    (document.querySelector("#android-page").hidden ? search : document.querySelector("#android-search")).focus();
  }
  if (event.key === "Escape" && document.activeElement === search) search.blur();
  if (event.key === "Escape" && !buildModal.hidden) closeSeason();
  if (event.key === "Escape" && !welcomeModal.hidden) closeWelcome();
});
applySiteContent();
const androidGroups = document.querySelector("#android-groups");
const androidVersionPanel = document.querySelector("#android-version-panel");
const androidSearch = document.querySelector("#android-search");

const androidChapterOrder = [...new Set(
  androidBuilds.map(build => build.chapter).filter(Boolean)
)].sort((a, b) => {
  const chapterA = Number(a.match(/\d+/)?.[0] || 0);
  const chapterB = Number(b.match(/\d+/)?.[0] || 0);
  return chapterA - chapterB;
});

const androidSeasonOrder = (season) => season === "Season X" ? 10 : Number(season.replace("Season ", "")) || 0;
const androidVersionCompare = (a, b) => {
  const left = a.version.split(".").map(Number);
  const right = b.version.split(".").map(Number);
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const difference = (left[index] || 0) - (right[index] || 0);
    if (difference) return difference;
  }
  return a.name.localeCompare(b.name);
};
const androidFiltered = () => {
  const query = androidSearch.value.trim().toLowerCase();
  return androidBuilds.filter((build) => `${build.name} ${build.version} ${build.cl} ${build.fileName} ${build.chapter} ${build.season}`.toLowerCase().includes(query));
};
function renderAndroidRows(items) {
  return [...items].sort((a, b) => androidVersionCompare(b, a)).map((build) => {
    const buildKey = androidBuildCounterKey(build);
    const seasonKey = androidSeasonCounterKey(build.chapter, build.season);
    const matchingIosEvent = builds.find((iosBuild) => iosBuild.version === build.version && iosBuild.event && iosBuild.event !== "Archive build" && iosBuild.event !== "—")?.event;
    loadBuildDownloadCount(buildKey);
    return `<article class="version-row android-version-row">
    <div class="version-name">${escapeHtml(build.name)}<small>Version ${escapeHtml(build.version)} · CL ${escapeHtml(build.cl)} · ${escapeHtml(build.fileName)}</small></div>
    <div class="version-event">${escapeHtml(matchingIosEvent || "Android APK")}</div>
    <div class="version-chapter">${escapeHtml(build.chapter)} · ${escapeHtml(build.season)}</div>
    <div class="download-actions"><a class="download-button android-download-button" data-android-build-counter="${buildKey}" data-android-season-counter="${seasonKey}" href="${escapeHtml(build.url)}" target="_blank" rel="noopener noreferrer" aria-label="Download ${escapeHtml(build.name)} APK" title="Download APK"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg></a>
    <span class="build-download-count" data-build-count="${buildKey}" aria-label="Android build download count">— downloads</span></div>
  </article>`;
  }).join("");
}
function bindAndroidDownloadCounts(container) {
  container.querySelectorAll(".android-version-row .android-download-button").forEach((link) => {
    const buildKey = link.dataset.androidBuildCounter;
    const seasonKey = link.dataset.androidSeasonCounter;
    loadBuildDownloadCount(buildKey);
    loadSeasonDownloadCount(seasonKey);
    link.addEventListener("click", () => recordAndroidDownload(buildKey, seasonKey));
  });
}
function renderAndroidSeasons(filtered) {
  const query = androidSearch.value.trim().toLowerCase();
  androidGroups.innerHTML = androidChapterOrder.map((chapter) => {
    const chapterBuilds = filtered.filter((build) => build.chapter === chapter);
    const seasons = [...new Set(androidBuilds.filter((build) => build.chapter === chapter).map((build) => build.season))]
      .sort((a, b) => androidSeasonOrder(a) - androidSeasonOrder(b));
    const cards = seasons.map((season, index) => {
      const items = chapterBuilds.filter((build) => build.season === season);
      if (!items.length) return "";
      const artwork = seasonArtwork[`${chapter}|${season}`];
      const seasonKey = androidSeasonCounterKey(chapter, season);
      loadSeasonDownloadCount(seasonKey);
      return `<div class="season-card" role="button" aria-label="${escapeHtml(season)} downloads" tabindex="0" data-index="${index % 9}" data-chapter="${escapeHtml(chapter)}" data-season="${escapeHtml(season)}"${artwork ? ` style="--season-art: url('${escapeHtml(artwork)}')"` : ""}>
        <span class="season-card-download" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg></span>
        <span class="card-copy"><strong>${escapeHtml(season)}</strong><span class="card-meta"><span><b>${items.length}</b> ${items.length === 1 ? "build" : "builds"}</span><span class="season-downloads"><b class="season-download-total" data-season-count="${seasonKey}">—</b> downloads</span></span></span>
      </div>`;
    }).join("");
    if (!cards) return "";
    return `<section class="chapter-section"><div class="chapter-heading"><h2>${escapeHtml(chapter)}</h2><span>${seasons.filter((season) => chapterBuilds.some((build) => build.season === season)).length} seasons</span></div><div class="season-grid">${cards}</div></section>`;
  }).join("");
  androidGroups.querySelectorAll(".season-card").forEach((card) => {
    const open = () => openAndroidSeason(card.dataset.chapter, card.dataset.season);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.target === card && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        open();
      }
    });
  });
  if (!androidGroups.innerHTML && query) androidGroups.innerHTML = `<div class="empty-state">No Android builds match your search.</div>`;
}
function openAndroidSeason(chapter, season) {
  const items = androidFiltered().filter((build) => build.chapter === chapter && build.season === season);
  document.querySelector("#dialog-kicker").textContent = "FORTNITE · ANDROID ARCHIVE";
  dialogTitle.textContent = `${chapter} · ${season}`;
  buildDialog.dataset.chapter = chapter;
  buildDialog.dataset.season = season;
  dialogSubtitle.textContent = `${items.length} ${items.length === 1 ? "APK build" : "APK builds"}`;
  dialogBuilds.innerHTML = items.length ? `<div class="version-list">${renderAndroidRows(items)}</div>` : `<div class="empty-state">No builds match your search.</div>`;
  bindAndroidDownloadCounts(dialogBuilds);
  buildModal.hidden = false;
  document.body.classList.add("modal-open");
  buildModal.querySelector(".dialog-close").focus();
}
function renderAndroidVersions() {
  const items = androidFiltered().sort((a, b) => androidVersionCompare(b, a));
  androidVersionPanel.innerHTML = `<div class="panel-heading"><h2>All Android versions</h2><span>${items.length} builds</span></div>${items.length ? `<div class="version-list">${renderAndroidRows(items)}</div>` : `<div class="empty-state">No Android builds match your search.</div>`}`;
  bindAndroidDownloadCounts(androidVersionPanel);
}
function renderAndroid() {
  const filtered = androidFiltered();
  document.querySelector("#android-build-count").textContent = androidBuilds.length;
  const versionsView = document.querySelector('[data-android-view="versions"]').classList.contains("active");
  androidGroups.hidden = versionsView;
  androidVersionPanel.hidden = !versionsView;
  if (versionsView) renderAndroidVersions();
  else renderAndroidSeasons(filtered);
}
document.querySelectorAll("[data-android-view]").forEach((button) => button.addEventListener("click", () => {
  document.querySelectorAll("[data-android-view]").forEach((item) => item.classList.toggle("active", item === button));
  renderAndroid();
  const versionsView = button.dataset.androidView === "versions";
  animateArchiveView(versionsView ? androidVersionPanel : androidGroups);
}));
androidSearch.addEventListener("input", renderAndroid);
renderAndroid();
refreshAndroidDownloadCount();
render();
refreshSharedDownloadCount();

const buildsPage = document.querySelector("#builds-page");
const homePage = document.querySelector("#home-page");
const androidPage = document.querySelector("#android-page");
const projectsPage = document.querySelector("#projects-page");
const aboutPage = document.querySelector("#about-page");
const projectDetailPage = document.querySelector("#project-detail-page");
const projectDetailTitle = document.querySelector("#project-detail-title");
const projectDetailSubtitle = document.querySelector("#project-detail-subtitle");
const projectDetailContent = document.querySelector("#project-detail-content");
const showPage = (page) => {
  homePage.hidden = page !== "home";
  buildsPage.hidden = page !== "builds";
  androidPage.hidden = page !== "android";
  projectsPage.hidden = page !== "projects";
  aboutPage.hidden = page !== "about";
  projectDetailPage.hidden = !page.startsWith("project:");
  document.querySelectorAll(".site-header nav [data-page]").forEach((item) => item.classList.toggle("nav-current", item.dataset.page === (page.startsWith("project:") ? "projects" : page)));
  const pageHash = page.startsWith("project:") ? `project-${encodeURIComponent(page.slice(8).toLowerCase())}` : page === "builds" ? "archive" : page;
  history.replaceState(null, "", `#${pageHash}`);
  window.scrollTo(0, 0);
};
document.querySelectorAll("[data-page]").forEach((link) => link.addEventListener("click", (event) => {
  event.preventDefault();
  if (!welcomeModal.hidden) closeWelcome();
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
const initialPage = projectHash ? `project:${projectHash[1]}` : location.hash === "#archive" ? "builds" : location.hash === "#android" ? "android" : location.hash === "#projects" ? "projects" : location.hash === "#about" ? "about" : "home";
if (projectHash) openProject(projectHash[1][0].toUpperCase() + projectHash[1].slice(1));
initPlatformSeasonPreviews();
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
