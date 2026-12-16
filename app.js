(() => {
  const IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp)$/i;
  const PLATFORM_ALIASES = {
    facebook: "facebook",
    fb: "facebook",
    instagram: "instagram",
    insta: "instagram",
    ig: "instagram",
    tiktok: "tiktok",
    tiktoks: "tiktok",
  };

  const state = {
    entries: [],
    photos: [],
    assignments: new Map(),
    drawing: false,
    drawId: 0,
    abortCarousel: null,
    liveLocked: false,
    practice: false,
    randomising: false,
    scattered: false,
    bundled: false,
    fadeTimer: 0,
    fadeQueue: [],
    fadeShown: new Set(),
    confettiRaf: 0,
    confettiParts: [],
    scatterRaf: 0,
    fadeGen: 0,
    carouselPrefetch: new Set(),
  };

  let scatterResizeTimer = 0;

  const els = {
    setup: document.getElementById("setup"),
    reviewPage: document.getElementById("reviewPage"),
    reviewStatus: document.getElementById("reviewStatus"),
    reviewPhotoInput: document.getElementById("reviewPhotoInput"),
    reviewPhotoPick: document.getElementById("reviewPhotoPick"),
    reviewFolderPick: document.getElementById("reviewFolderPick"),
    reviewFolderInput: document.getElementById("reviewFolderInput"),
    dropZone: document.getElementById("dropZone"),
    csvInput: document.getElementById("csvInput"),
    folderInput: document.getElementById("folderInput"),
    loadStatus: document.getElementById("loadStatus"),
    bootLoading: document.getElementById("bootLoading"),
    bootBar: document.getElementById("bootBar"),
    bootCount: document.getElementById("bootCount"),
    review: document.getElementById("review"),
    stats: document.getElementById("stats"),
    entrySummary: document.getElementById("entrySummary"),
    matchWarning: document.getElementById("matchWarning"),
    randomiseBtn: document.getElementById("randomiseBtn"),
    liveBtn: document.getElementById("liveBtn"),
    stage: document.getElementById("stage"),
    backdrop: document.getElementById("backdrop"),
    swirlLayer: document.getElementById("swirlLayer"),
    titleBeat: document.getElementById("titleBeat"),
    titleCount: document.getElementById("titleCount"),
    countdown: document.getElementById("countdown"),
    drawLoading: document.getElementById("drawLoading"),
    drawLoadingBar: document.getElementById("drawLoadingBar"),
    rollCard: document.getElementById("rollCard"),
    rollProgress: document.getElementById("rollProgress"),
    carouselViewport: document.getElementById("carouselViewport"),
    carouselTrack: document.getElementById("carouselTrack"),
    rollName: document.getElementById("rollName"),
    rollMeta: document.getElementById("rollMeta"),
    rollAgent: document.getElementById("rollAgent"),
    rollAgentName: document.getElementById("rollAgentName"),
    winnerCard: document.getElementById("winnerCard"),
    winnerPhoto: document.getElementById("winnerPhoto"),
    winnerName: document.getElementById("winnerName"),
    winnerMeta: document.getElementById("winnerMeta"),
    winnerBonus: document.getElementById("winnerBonus"),
    winnerAgent: document.getElementById("winnerAgent"),
    winnerAgentName: document.getElementById("winnerAgentName"),
    modeBadge: document.getElementById("modeBadge"),
    exitBtn: document.getElementById("exitBtn"),
    confetti: document.getElementById("confetti"),
  };

  function normText(value) {
    return String(value || "")
      .replace(/\r/g, "")
      .replace(/\uFFFD/g, "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/['’`]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  }

  const AGENT_LOGOS = [
    { file: "armstrong-gordon.jpg", label: "Armstrong Gordon", keys: ["armstrong gordon", "armstrong gordon co", "armstrong and gordon"] },
    { file: "ashton-graham-estate-agents.jpg", label: "Ashton Graham", keys: ["ashton graham", "ashton graham estate agents"] },
    { file: "bensons.jpg", label: "Bensons", keys: ["bensons"] },
    { file: "best-lets-and-sales-ni.jpg", label: "Best Lets and Sales NI", keys: ["best lets and sales ni", "best lets and sales", "best lets sales ni", "best lets sales", "best lets"] },
    { file: "brian-todd.jpg", label: "Brian Todd", keys: ["brian todd"] },
    { file: "cps.jpg", label: "CPS", keys: ["cps"] },
    { file: "dalzell-property.jpg", label: "Dalzell Property", keys: ["dalzell", "dalzell property", "dalzell property lisburn"] },
    { file: "goc-estate-agents.jpg", label: "GOC Estate Agents", keys: ["goc", "goc estate agents"] },
    { file: "governor-rocks.jpg", label: "Governor Rocks", keys: ["governor rocks"] },
    { file: "henry-graham-estate-agents.jpg", label: "Henry Graham Estate Agents", keys: ["henry graham", "henry graham estate agents"] },
    { file: "hunter-campbell.jpg", label: "Hunter Campbell", keys: ["hunter campbell"] },
    { file: "john-minnis.jpg", label: "John Minnis", keys: ["john minnis"] },
    { file: "lindsay-graham.jpg", label: "Lindsay Graham", keys: ["lindsay graham"] },
    { file: "mcafee.jpg", label: "McAfee", keys: ["mcafee", "mcafee properties", "mcafee properties ballymoney"] },
    { file: "mcgranaghan-estate-agents.jpg", label: "McGranaghan Estate Agents", keys: ["mcgranaghan", "mcgranaghan estate agents"] },
    { file: "mclernon.jpg", label: "McLernon", keys: ["mclernon", "mclernon estate agents"] },
    { file: "mcmillan-mcclure.jpg", label: "McMillan McClure", keys: ["mcmillan mcclure"] },
    { file: "peter-rogers.jpg", label: "Peter Rogers", keys: ["peter rogers"] },
    { file: "philip-tweedie.jpg", label: "Philip Tweedie", keys: ["philip tweedie"] },
    { file: "pinpoint.jpg", label: "Pinpoint", keys: ["pinpoint"] },
    { file: "pooler-estate-agents.jpg", label: "Pooler", keys: ["pooler", "pooler estate agents"] },
    { file: "property-link.jpg", label: "Property Link", keys: ["property link", "propertylink"] },
    { file: "property-people.jpg", label: "Property People", keys: ["property people"] },
    { file: "rodgers-browne.jpg", label: "Rodgers & Browne", keys: ["rodgers browne", "rodgers and browne"] },
    { file: "shooter-property-services.jpg", label: "Shooter Property Services", keys: ["shooter", "shooter property services"] },
    { file: "simon-brien.jpg", label: "Simon Brien", keys: ["simon brien"] },
    { file: "thomas-orr-estate-agents.jpg", label: "Thomas Orr", keys: ["thomas orr", "thomas orr estate agents"] },
    { file: "ups.jpg", label: "UPS", keys: ["ups", "ulster property sales"] },
  ];

  function agentKey(value) {
    return normText(String(value || "").replace(/&/g, " and "));
  }

  function agentLogo(name) {
    const key = agentKey(name);
    if (!key) return null;
    const exact = AGENT_LOGOS.find((agent) => agent.keys.includes(key) || agentKey(agent.label) === key);
    if (exact) return exact;
    return AGENT_LOGOS.find((agent) => agent.keys.some((item) => key === item || key.startsWith(item + " ") || key.includes(" " + item + " ") || key.endsWith(" " + item))) || null;
  }

  function agentLogoSrc(name) {
    const agent = agentLogo(name);
    return agent ? `assets/agents/${agent.file}` : "";
  }

  function setAgentBadge(img, label, name) {
    const agent = agentLogo(name);
    const badge = img.parentElement;
    if (!agent) {
      badge.hidden = true;
      img.removeAttribute("src");
      label.textContent = name || "";
      return;
    }
    badge.hidden = false;
    img.src = `assets/agents/${agent.file}`;
    img.alt = agent.label;
    label.textContent = name || agent.label;
  }

  function platformKey(value) {
    const raw = normText(value).replace(/\s+/g, "");
    if (raw === "tiktok" || raw === "tik tok".replace(/\s+/g, "")) return "tiktok";
    return PLATFORM_ALIASES[raw] || PLATFORM_ALIASES[normText(value)] || raw;
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;
    const src = String(text || "").replace(/^\uFEFF/, "");
    for (let i = 0; i < src.length; i += 1) {
      const c = src[i];
      if (quoted) {
        if (c === '"') {
          if (src[i + 1] === '"') {
            cell += '"';
            i += 1;
          } else {
            quoted = false;
          }
        } else {
          cell += c;
        }
      } else if (c === '"') {
        quoted = true;
      } else if (c === ",") {
        row.push(cell);
        cell = "";
      } else if (c === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else if (c !== "\r") {
        cell += c;
      }
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }

  function entriesFromCsv(text) {
    const rows = parseCsv(text);
    const headerIndex = rows.findIndex((row) =>
      row.some((cell) => normText(cell) === "name") &&
      row.some((cell) => normText(cell).includes("num of entries"))
    );
    if (headerIndex < 0) throw new Error("Could not find the Date, Name, Num of Entries header.");
    const header = rows[headerIndex].map((cell) => normText(cell));
    const col = (label) => header.findIndex((cell) => cell === label || cell.includes(label));
    const dateI = col("date");
    const nameI = col("name");
    const numI = header.findIndex((cell) => cell.includes("num of entries"));
    const agentI = header.findIndex((cell) => cell.includes("estate agent"));
    const platformI = col("platform");
    const linkI = col("link");
    const entries = [];
    rows.slice(headerIndex + 1).forEach((row, index) => {
      const name = String(row[nameI] || "").replace(/\r/g, "").trim();
      if (!name) return;
      entries.push({
        id: `entry-${index + 1}`,
        date: String(row[dateI] || "").trim(),
        name,
        entryNo: String(row[numI] || "").trim(),
        agent: String(row[agentI] || "").trim(),
        platform: String(row[platformI] || "").trim(),
        link: String(row[linkI] || "").trim(),
        nameKey: normText(name),
        platformKey: platformKey(row[platformI]),
      });
    });
    return entries;
  }

  function parsePhotoName(fileName) {
    let base = String(fileName || "").replace(/^.*[\\/]/, "").replace(IMAGE_EXT, "");
    base = base
      .replace(/\s+-\s+Copy(?:\s*\(\d+\))?$/i, "")
      .replace(/\s+\(\d+\)$/i, "")
      .replace(/[_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!base) return null;

    const platforms = [];
    const platformRe = /\b(facebook|fb|instagram|insta|ig|tik\s*-?\s*tok|tiktok)\b/gi;
    let platformMatch;
    while ((platformMatch = platformRe.exec(base))) {
      platforms.push(platformKey(platformMatch[1].replace(/tik\s*-?\s*tok/i, "tiktok")));
    }

    const entryMatch = base.match(/\bentry\s*(\d+)\b/i)
      || base.match(/\b(\d+)\s+(?:facebook|fb|instagram|insta|ig|tik\s*-?\s*tok|tiktok)\b/i)
      || base.match(/\b(?:facebook|fb|instagram|insta|ig|tik\s*-?\s*tok|tiktok)\s+(\d+)\s*$/i)
      || base.match(/\b(\d+)\s*$/);
    if (!entryMatch) return null;

    const entryNo = String(Number(entryMatch[1]));
    const tokens = base
      .replace(/\b(facebook|fb|instagram|insta|ig|tik\s*-?\s*tok|tiktok)\b/gi, " ")
      .replace(/\bentry\b/gi, " ")
      .split(/\s+/)
      .filter(Boolean);
    const entryIndex = tokens.map((token) => token === entryNo || token === entryMatch[1]).lastIndexOf(true);
    if (entryIndex >= 0) tokens.splice(entryIndex, 1);
    const namePart = tokens.join(" ").trim();
    if (!namePart) return null;

    return {
      nameKey: normText(namePart),
      platformKey: platforms[0] || "",
      platforms,
      entryNo,
    };
  }

  function matchKey(nameKey, platform, entryNo) {
    return `${nameKey}|${platform}|${String(Number(entryNo) || entryNo)}`;
  }

  function revokePhotos() {
    state.photos.forEach((photo) => {
      if (String(photo.url || "").startsWith("blob:")) URL.revokeObjectURL(photo.url);
    });
  }

  function assetUrl(path) {
    return new URL(path, window.location.href).toString();
  }

  function photoUrlFromName(name) {
    return new URL(`data/photos/${name}`, window.location.href).href;
  }

  // Small copy (max 320px) used for the background fades and Randomise, so showing
  // every entry at once stays light. The full photo is still used for the draw itself.
  function thumbUrlFromName(name) {
    return new URL(`data/thumbs/${name}`, window.location.href).href;
  }

  // Mid-size copy (max 480px) the draw carousel loads instead of the full photo.
  function cardUrlFromName(name) {
    return new URL(`data/cards/${name}`, window.location.href).href;
  }

  function cardPhotoUrl(entry) {
    return entry.photo.card || entry.photo.url;
  }

  function smallPhotoUrl(entry) {
    return entry.photo.thumb || entry.photo.url;
  }

  // ---- Getting every photo before the draw ----------------------------------------------
  // The landing page shows a progress screen while ALL photos (small ones first, then the
  // carousel ones) are downloaded. By the time "Start the draw" is available, nothing is left
  // to fetch, so the draw goes straight to loading, 3, 2, 1.
  const keptImages = [];

  function setBootProgress(fraction) {
    const pct = Math.max(0, Math.min(1, fraction));
    if (els.bootBar) els.bootBar.style.transform = `scaleX(${pct})`;
    if (els.bootCount) els.bootCount.textContent = `Loading photos... ${Math.round(pct * 100)}%`;
  }

  function hideBootLoading() {
    if (els.bootLoading) els.bootLoading.hidden = true;
  }

  async function preloadBundledAssets() {
    const urls = [
      ...state.photos.map((photo) => photo.thumb),
      ...state.photos.map((photo) => photo.card),
    ].filter(Boolean);
    if (!urls.length) return;
    setBootProgress(0);
    const result = await preloadImages(urls, {
      concurrency: 8,
      retries: 2,
      timeoutMs: 45000,
      keep: keptImages,
      onProgress: (done, total) => setBootProgress(done / total),
    });
    // On a very slow connection we stop waiting after 45s, but keep fetching the rest quietly.
    const leftovers = [...result.failedUrls, ...result.pendingUrls];
    if (leftovers.length) {
      preloadImages(leftovers, { concurrency: 3, retries: 3, timeoutMs: 600000, keep: keptImages });
    }
  }

  // Loads image URLs with limited concurrency and retries. Resolves when everything has
  // finished, or when timeoutMs runs out, with { loaded, total, failedUrls, pendingUrls }.
  // Loaded images are kept referenced (options.keep) so the browser holds on to them.
  function preloadImages(urls, options = {}) {
    const concurrency = options.concurrency || 6;
    const retries = options.retries == null ? 2 : options.retries;
    const timeoutMs = options.timeoutMs || 20000;
    const onProgress = options.onProgress || null;
    const keep = options.keep || null;
    const queue = [...new Set(urls.filter(Boolean))];
    const total = queue.length;
    const finishedUrls = new Set();
    const failedUrls = [];
    let done = 0;
    let loaded = 0;
    let index = 0;
    let finished = false;

    const loadOne = (url) =>
      new Promise((resolve) => {
        let tries = 0;
        const attempt = () => {
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            if (keep) keep.push(img);
            resolve(true);
          };
          img.onerror = () => {
            tries += 1;
            if (tries > retries || finished) resolve(false);
            else setTimeout(attempt, 350 * tries);
          };
          img.src = tries >= 2 ? `${url}${url.includes("?") ? "&" : "?"}r=${tries}` : url;
        };
        attempt();
      });

    return new Promise((resolve) => {
      let timer = 0;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve({
          loaded,
          total,
          failedUrls,
          pendingUrls: queue.filter((url) => !finishedUrls.has(url)),
        });
      };
      timer = setTimeout(finish, timeoutMs);
      if (!total) {
        finish();
        return;
      }
      const worker = async () => {
        while (!finished && index < queue.length) {
          const url = queue[index];
          index += 1;
          const ok = await loadOne(url);
          if (finished && !ok) return;
          finishedUrls.add(url);
          done += 1;
          if (ok) loaded += 1;
          else failedUrls.push(url);
          if (onProgress) onProgress(done, total);
          if (done >= total) finish();
        }
      };
      for (let i = 0; i < Math.min(concurrency, total); i += 1) worker();
    });
  }
  // If any photo fails to load (a hiccup from the host, a dropped connection), try again
  // a few times instead of leaving it blank. Bound once per container, using capture.
  function onImageError(event) {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const current = img.getAttribute("src") || "";
    if (!current || current.startsWith("data:")) return;
    if (!img.dataset.origSrc) img.dataset.origSrc = current;
    const orig = img.dataset.origSrc;
    const tries = Number(img.dataset.tries || 0);
    if (tries >= 3) return;
    img.dataset.tries = String(tries + 1);
    window.setTimeout(() => {
      if (!img.isConnected || img.dataset.origSrc !== orig || !img.hasAttribute("src")) return;
      img.src = tries === 0 ? orig : `${orig}${orig.includes("?") ? "&" : "?"}r=${tries}`;
    }, 400 * (tries + 1));
  }

  async function loadBundledData() {
    const csvRes = await fetch(assetUrl("data/entries.csv"), { cache: "no-store" });
    if (!csvRes.ok) throw new Error("Could not load data/entries.csv");
    const text = await csvRes.text();
    const manifestRes = await fetch(assetUrl("data/photos.json"), { cache: "no-store" });
    if (!manifestRes.ok) throw new Error("Could not load data/photos.json");
    const manifest = await manifestRes.json();
    const names = Array.isArray(manifest.photos) ? manifest.photos : [];
    if (!names.length) throw new Error("No photos listed in data/photos.json");

    revokePhotos();
    state.entries = entriesFromCsv(text);
    state.photos = names.map((name, index) => ({
      id: `bundled-${index}-${name}`,
      name,
      url: photoUrlFromName(name),
      thumb: thumbUrlFromName(name),
      card: cardUrlFromName(name),
      parsed: parsePhotoName(name),
    }));
    state.bundled = true;
    state.stayOnLoad = false;
    state.assetsReady = false;
    autoMatch();
    await preloadBundledAssets();
    state.assetsReady = true;
    hideBootLoading();
    renderReview();
  }

  const logoImages = new Map();

  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (logoImages.has(src)) return logoImages.get(src);
    const promise = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    logoImages.set(src, promise);
    return promise;
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach((word) => {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    });
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }

  function platformLabel(entry) {
    if (entry.platformKey === "instagram") return "Instagram";
    if (entry.platformKey === "tiktok") return "TikTok";
    if (entry.platformKey === "facebook") return "Facebook";
    return entry.platform || "Entry";
  }

  function addPhotos(fileList) {
    const incoming = Array.from(fileList || []).filter((file) => IMAGE_EXT.test(file.name) || String(file.type || "").startsWith("image/"));
    incoming.forEach((file) => {
      const parsed = parsePhotoName(file.name);
      state.photos.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(16).slice(2)}`,
        name: file.name,
        url: URL.createObjectURL(file),
        parsed,
      });
    });
    if (incoming.length && state.entries.length) state.stayOnLoad = false;
    autoMatch();
    renderReview();
  }

  function photoFitsEntry(photo, entry, requirePlatform) {
    if (!photo.parsed) return false;
    if (photo.parsed.nameKey !== entry.nameKey) return false;
    if (String(Number(photo.parsed.entryNo)) !== String(Number(entry.entryNo))) return false;
    if (!requirePlatform) return true;
    const platforms = photo.parsed.platforms || (photo.parsed.platformKey ? [photo.parsed.platformKey] : []);
    if (!platforms.length) return false;
    return platforms.includes(entry.platformKey);
  }

  function autoMatch() {
    state.assignments = new Map();
    const used = new Set();

    state.entries.forEach((entry) => {
      const candidates = state.photos.filter((photo) => !used.has(photo.id) && photoFitsEntry(photo, entry, true));
      if (candidates[0]) {
        state.assignments.set(entry.id, candidates[0].id);
        used.add(candidates[0].id);
      }
    });

    state.entries.forEach((entry) => {
      if (state.assignments.has(entry.id)) return;
      const fallback = state.photos.filter((photo) => !used.has(photo.id) && photoFitsEntry(photo, entry, false));
      const sameSlot = state.entries.filter((item) =>
        !state.assignments.has(item.id) &&
        item.nameKey === entry.nameKey &&
        String(Number(item.entryNo)) === String(Number(entry.entryNo))
      );
      if (fallback.length === 1 && sameSlot.length === 1) {
        state.assignments.set(entry.id, fallback[0].id);
        used.add(fallback[0].id);
      }
    });
  }

  function duplicatePhotoNotes() {
    const groups = new Map();
    state.photos.forEach((photo) => {
      if (!photo.parsed) return;
      const key = `${photo.parsed.nameKey}|${(photo.parsed.platforms || []).join("+")}|${photo.parsed.entryNo}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(photo.name);
    });
    return [...groups.values()].filter((names) => names.length > 1);
  }

  function photoById(id) {
    return state.photos.find((photo) => photo.id === id) || null;
  }

  function matchedEntries() {
    return state.entries
      .filter((entry) => state.assignments.has(entry.id))
      .map((entry) => ({ ...entry, photo: photoById(state.assignments.get(entry.id)) }))
      .filter((entry) => entry.photo);
  }

  function unusedPhotos() {
    const used = new Set(state.assignments.values());
    return state.photos.filter((photo) => !used.has(photo.id));
  }

  function renderReview() {
    const hasEntries = state.entries.length > 0;
    const hasPhotos = state.photos.length > 0;
    const hasData = hasEntries || hasPhotos;
    els.review.hidden = !hasData;
    const showReview = hasEntries && hasPhotos && els.stage.hidden && !state.drawing;
    if (!state.stayOnLoad) {
      els.reviewPage.hidden = !showReview;
      els.setup.hidden = showReview || !els.stage.hidden;
    }

    if (!hasData) {
      els.loadStatus.textContent = "Waiting for the CSV and photos.";
      return;
    }

    if (!hasEntries) {
      els.loadStatus.textContent = `${state.photos.length} photos loaded. Add the CSV.`;
      return;
    }

    if (!hasPhotos) {
      els.loadStatus.textContent = `${state.entries.length} entries loaded. Add the entry photos.`;
      return;
    }

    const matched = matchedEntries();
    const unused = unusedPhotos();
    const missing = state.entries.length - matched.length;
    els.loadStatus.textContent = `${state.entries.length} entries loaded, ${state.photos.length} photos loaded.`;
    const entryCount = document.getElementById("entryCount");
    if (entryCount) entryCount.textContent = String(matched.length || state.entries.length);
    if (els.matchWarning) {
      const notes = [];
      if (missing > 0) notes.push(`${missing} unmatched entr${missing === 1 ? "y" : "ies"}`);
      if (unused.length > 0) notes.push(`${unused.length} unused photo${unused.length === 1 ? "" : "s"}`);
      els.matchWarning.hidden = notes.length === 0;
      els.matchWarning.textContent = notes.join(" · ");
    }

    const ready = matched.length > 0 && state.assetsReady !== false;
    if (els.randomiseBtn) els.randomiseBtn.disabled = !ready || state.drawing || state.randomising;
    els.liveBtn.disabled = !ready || state.drawing || state.liveLocked || state.randomising;
    syncStartFades();
    requestAnimationFrame(syncLiveBtnToEntrySummary);
  }

  function isCompactReviewLayout() {
    return window.matchMedia("(max-width: 820px), (orientation: landscape) and (max-height: 500px) and (max-width: 950px)").matches;
  }

  // On mobile, Start the draw should match the "N entries ready" pill width.
  function syncLiveBtnToEntrySummary() {
    if (!els.liveBtn || !els.entrySummary) return;
    if (!isCompactReviewLayout()) {
      els.liveBtn.style.width = "";
      return;
    }
    els.liveBtn.style.width = "";
    const width = els.entrySummary.getBoundingClientRect().width;
    if (width > 0) els.liveBtn.style.width = `${Math.round(width)}px`;
  }

  function scatterPoint(width, height, size, mode) {
    const pad = 8;
    const photoH = size;
    const maxX = Math.max(pad, width - size - pad);
    const maxY = Math.max(pad, height - photoH - pad);
    if (mode === "edge") {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) return { x: -size - 40 - Math.random() * 120, y: Math.random() * maxY };
      if (side === 1) return { x: width + 40 + Math.random() * 120, y: Math.random() * maxY };
      if (side === 2) return { x: Math.random() * maxX, y: -photoH - 40 - Math.random() * 120 };
      return { x: Math.random() * maxX, y: height + 40 + Math.random() * 120 };
    }
    return {
      x: pad + Math.random() * maxX,
      y: pad + Math.random() * maxY,
    };
  }

  function mildTilt() {
    return -22 + Math.random() * 44;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // One cell per entry on a jittered grid. Every entry gets its own cell, so all of them
  // are shown at once with no overlap, however many there are. Cells are picked in random
  // order, so which photo lands where is different every time.
  function layoutScatter(count, width, height) {
    const pad = 10;
    const availW = Math.max(40, width - pad * 2);
    const availH = Math.max(40, height - pad * 2);
    let best = { cols: 1, rows: Math.max(1, count), cell: 0 };
    for (let cols = 1; cols <= Math.max(1, count); cols += 1) {
      const rows = Math.ceil(count / cols);
      const cell = Math.min(availW / cols, availH / rows);
      if (cell > best.cell) best = { cols, rows, cell };
    }
    const cellW = availW / best.cols;
    const cellH = availH / best.rows;
    const minCell = Math.min(cellW, cellH);
    const slots = [];
    for (let i = 0; i < best.cols * best.rows; i += 1) slots.push(i);
    const picked = shuffle(slots).slice(0, count);

    return picked.map((slot) => {
      const col = slot % best.cols;
      const row = Math.floor(slot / best.cols);
      const size = Math.max(20, Math.round(Math.min(120, minCell * (0.7 + Math.random() * 0.14))));
      const margin = size * 0.12; // room for the tilt
      const slackX = Math.max(0, cellW - size - margin * 2);
      const slackY = Math.max(0, cellH - size - margin * 2);
      const x = pad + col * cellW + (slackX > 0 ? margin + Math.random() * slackX : (cellW - size) / 2);
      const y = pad + row * cellH + (slackY > 0 ? margin + Math.random() * slackY : (cellH - size) / 2);
      return { x, y, size, rot: -16 + Math.random() * 32 };
    });
  }
  function clearSwirlAnimation(img) {
    img.style.animation = "none";
    img.style.animationName = "";
    img.style.animationDuration = "";
    img.style.animationDelay = "";
    img.classList.remove("is-settled");
  }

  function snapshotVisiblePhotos() {
    const shots = new Map();
    const collect = (nodeList) => {
      [...nodeList].forEach((img) => {
        const id = img.dataset.entryId;
        if (!id) return;
        const rect = img.getBoundingClientRect();
        if (rect.width < 8 || rect.height < 8) return;
        const transform = window.getComputedStyle(img).transform;
        let rot = Number(img.dataset.rot || 0);
        if (transform && transform !== "none") {
          const match = transform.match(/matrix\(([^)]+)\)/);
          if (match) {
            const parts = match[1].split(",").map(Number);
            rot = Math.atan2(parts[1], parts[0]) * (180 / Math.PI);
          }
        }
        rot = Math.max(-28, Math.min(28, rot));
        // Frames are square: use the real width and keep the visual centre.
        const w = parseFloat(img.style.width) || rect.width;
        shots.set(id, {
          x: rect.left + rect.width / 2 - w / 2,
          y: rect.top + rect.height / 2 - w / 2,
          w,
          rot,
        });
      });
    };
    if (els.swirlLayer) collect(els.swirlLayer.querySelectorAll(".swirl-photo"));
    if (els.backdrop) collect(els.backdrop.querySelectorAll(".fade-photo"));
    return shots;
  }

  function setSwirlTransform(img, x, y, rot, scale) {
    img.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale})`;
  }

  // Draws a square photo whose layout box is `layoutSize` at a visual size of `size`,
  // keeping its visual top-left at (x, y). Transform-only: no layout while animating.
  function setSwirlPose(img, x, y, rot, size, layoutSize, extraScale) {
    const shift = (size - layoutSize) / 2;
    setSwirlTransform(img, x + shift, y + shift, rot, ((size / layoutSize) * extraScale).toFixed(4));
  }

  function setSwirlTransformViewport(img, xPct, yPct, rot, scale) {
    img.dataset.xPct = String(xPct);
    img.dataset.yPct = String(yPct);
    img.style.transform = `translate3d(${xPct.toFixed(3)}vw, ${yPct.toFixed(3)}vh, 0) rotate(${rot.toFixed(2)}deg) scale(${scale})`;
  }

  function readSwirlPose(img) {
    const rect = img.getBoundingClientRect();
    const size = parseFloat(img.style.width) || rect.width || 80;
    return {
      x: rect.left + rect.width / 2 - size / 2,
      y: rect.top + rect.height / 2 - size / 2,
      rot: Number(img.dataset.rot || 0),
      size,
    };
  }

  function createSwirlPhoto(entry, size) {
    const img = document.createElement("img");
    img.className = "swirl-photo is-live";
    img.src = smallPhotoUrl(entry);
    img.alt = "";
    img.dataset.entryId = entry.id;
    img.decoding = "async";
    img.loading = "eager";
    img.style.width = `${size}px`;
    img.style.opacity = "0.7";
    return img;
  }

  // Wait (briefly) until the new photos are loaded and decoded, so nothing pops in mid-move.
  function whenSwirlReady(imgs, maxWaitMs) {
    const jobs = imgs.map((img) =>
      typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve()
    );
    return Promise.race([
      Promise.all(jobs),
      new Promise((resolve) => setTimeout(resolve, maxWaitMs)),
    ]);
  }

  async function runRandomise() {
    const pool = matchedEntries();
    if (pool.length < 2 || state.drawing || state.randomising || !els.swirlLayer) return;

    state.randomising = true;
    state.scattered = false;
    state.fadeGen = (state.fadeGen || 0) + 1;
    clearTimeout(scatterResizeTimer);
    if (state.scatterRaf) {
      cancelAnimationFrame(state.scatterRaf);
      state.scatterRaf = 0;
    }
    if (els.randomiseBtn) els.randomiseBtn.disabled = true;
    els.liveBtn.disabled = true;

    const layer = els.swirlLayer;
    const existingList = [...layer.querySelectorAll(".swirl-photo")];
    const reusing = existingList.length > 0;
    const current = reusing ? null : snapshotVisiblePhotos();
    const width = window.innerWidth;
    const height = window.innerHeight;
    // Every matched entry takes part: nothing is capped or left out.
    const items = shuffle(pool);
    const keepIds = new Set(items.map((entry) => entry.id));
    existingList.forEach((img) => {
      if (!keepIds.has(img.dataset.entryId)) img.remove();
    });

    const existing = new Map(existingList.map((img) => [img.dataset.entryId, img]));
    // Fresh layout every run, so repeats never degrade.
    const finals = layoutScatter(items.length, width, height);
    const movers = [];
    const fresh = [];
    const used = new Set();

    items.forEach((entry, index) => {
      const end = finals[index];
      let img = existing.get(entry.id);
      let start;
      let startOpacity = 0.7;

      if (img) {
        used.add(entry.id);
        start = readSwirlPose(img);
        startOpacity = Number(window.getComputedStyle(img).opacity);
        if (!Number.isFinite(startOpacity)) startOpacity = 0.7;
        clearSwirlAnimation(img);
        img.classList.add("is-live");
      } else {
        const prev = current && current.get(entry.id);
        start = prev
          ? { x: prev.x, y: prev.y, rot: prev.rot, size: prev.w }
          : { ...scatterPoint(width, height, end.size, "edge"), rot: mildTilt(), size: end.size };
        img = createSwirlPhoto(entry, end.size);
        layer.appendChild(img);
        fresh.push(img);
      }

      // Layout size is the END size and never changes while moving; growing/shrinking is a
      // transform scale (GPU only), so 189 photos can move together without re-layout.
      const startSize = Math.max(8, start.size || end.size);
      img.style.width = `${end.size}px`;
      img.style.transition = "none";
      img.style.opacity = String(startOpacity);
      setSwirlPose(img, start.x, start.y, start.rot, startSize, end.size, 1);
      img.dataset.rot = String(start.rot);
      img.dataset.xPct = "";
      img.dataset.yPct = "";

      movers.push({
        img,
        sx: start.x,
        sy: start.y,
        sr: start.rot,
        ss: startSize,
        so: startOpacity,
        ex: end.x,
        ey: end.y,
        er: end.rot,
        es: end.size,
        wanderX: -120 + Math.random() * 240,
        wanderY: -90 + Math.random() * 180,
        wobble: -7 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
      });
    });

    existing.forEach((img, id) => {
      if (!used.has(id)) img.remove();
    });

    // New photos are small thumbnails (already cached), so this is near-instant. Waiting for
    // them to decode first means nothing pops in or stutters once the movement starts.
    if (fresh.length) await whenSwirlReady(fresh, 1500);
    if (!state.randomising) return;

    layer.hidden = false;
    layer.setAttribute("aria-hidden", "false");
    stopFades();

    if (!reusing) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }

    state.entries = shuffle(state.entries.slice());

    // Opacity eases on the compositor instead of being rewritten 189 times per frame.
    void layer.offsetWidth;
    movers.forEach((mover) => {
      if (Math.abs(mover.so - 0.7) > 0.01) {
        mover.img.style.transition = "opacity 450ms ease-out";
        mover.img.style.opacity = "0.7";
      } else {
        mover.img.style.transition = "";
      }
    });

    const duration = 2400;
    const started = performance.now();
    await new Promise((resolve) => {
      const tick = (now) => {
        if (!state.randomising) {
          resolve();
          return;
        }
        const raw = Math.min(1, (now - started) / duration);
        const t = easeInOutCubic(raw);
        const chaos = Math.sin(raw * Math.PI);
        for (let i = 0; i < movers.length; i += 1) {
          const mover = movers[i];
          const x =
            mover.sx +
            (mover.ex - mover.sx) * t +
            mover.wanderX * chaos * Math.sin(raw * Math.PI * 2 + mover.phase);
          const y =
            mover.sy +
            (mover.ey - mover.sy) * t +
            mover.wanderY * chaos * Math.cos(raw * Math.PI * 2.1 + mover.phase);
          const rot = mover.sr + (mover.er - mover.sr) * t + mover.wobble * chaos;
          const size = lerp(mover.ss, mover.es, t);
          setSwirlPose(mover.img, x, y, rot, size, mover.es, 1 + 0.035 * chaos);
        }
        if (raw < 1) state.scatterRaf = requestAnimationFrame(tick);
        else {
          state.scatterRaf = 0;
          resolve();
        }
      };
      state.scatterRaf = requestAnimationFrame(tick);
    });

    if (!state.randomising) return;

    const viewW = window.innerWidth || 1;
    const viewH = window.innerHeight || 1;
    for (let i = 0; i < movers.length; i += 1) {
      const mover = movers[i];
      const xPct = (mover.ex / viewW) * 100;
      const yPct = (mover.ey / viewH) * 100;
      mover.img.style.width = `${mover.es}px`;
      mover.img.style.transition = "";
      clearSwirlAnimation(mover.img);
      // Force a clean animation restart so repeats do not inherit old delays.
      void mover.img.offsetWidth;
      setSwirlTransformViewport(mover.img, xPct, yPct, mover.er, 1);
      mover.img.dataset.rot = String(mover.er);
      const breatheDuration = 6.5 + Math.random() * 3.5;
      // Positive stagger: backwards fill keeps every photo at 0.7 for the handoff,
      // then each one starts fading on its own clock — no synced full wipe-out.
      mover.img.style.animation = "";
      mover.img.style.animationDuration = `${breatheDuration.toFixed(2)}s`;
      mover.img.style.animationDelay = `${(Math.random() * breatheDuration * 0.9).toFixed(2)}s`;
      mover.img.style.opacity = "0.7";
      mover.img.classList.add("is-settled");
      mover.img.classList.remove("is-live");
    }
    state.scattered = true;
    state.randomising = false;
    renderReview();
  }

  function relayoutScatteredToViewport() {
    if (!state.scattered || state.randomising || !els.swirlLayer) return;
    const imgs = [...els.swirlLayer.querySelectorAll(".swirl-photo")];
    if (!imgs.length) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const finals = layoutScatter(imgs.length, width, height);
    imgs.forEach((img, index) => {
      const end = finals[index];
      const rot = Number(img.dataset.rot || mildTilt());
      img.style.width = `${end.size}px`;
      setSwirlTransformViewport(img, (end.x / width) * 100, (end.y / height) * 100, rot, 1);
      img.dataset.rot = String(rot);
    });
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function readDroppedFiles(dataTransfer) {
    const items = Array.from(dataTransfer.items || []);
    const files = [];
    const walk = async (entry) => {
      if (!entry) return;
      if (entry.isFile) {
        const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
        files.push(file);
        return;
      }
      if (entry.isDirectory) {
        const reader = entry.createReader();
        const readBatch = () => new Promise((resolve, reject) => reader.readEntries(resolve, reject));
        let batch = await readBatch();
        while (batch.length) {
          for (const child of batch) await walk(child);
          batch = await readBatch();
        }
      }
    };
    if (items.length && items[0].webkitGetAsEntry) {
      for (const item of items) await walk(item.webkitGetAsEntry());
    } else {
      files.push(...Array.from(dataTransfer.files || []));
    }
    return files;
  }

  async function ingestFiles(files) {
    const list = Array.from(files || []);
    const csv = list.find((file) => /\.csv$/i.test(file.name) || file.type === "text/csv");
    if (csv) {
      const text = await csv.text();
      state.entries = entriesFromCsv(text);
      if (state.photos.length) state.stayOnLoad = false;
    }
    const images = list.filter((file) => file !== csv && (IMAGE_EXT.test(file.name) || String(file.type || "").startsWith("image/")));
    if (images.length) addPhotos(images);
    else {
      autoMatch();
      renderReview();
    }
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function hideLoading() {
    cancelAnimationFrame(state.loadingRaf);
    state.loadingRaf = 0;
    clearTimeout(state.loadingTimer);
    state.loadingTimer = 0;
    if (state.loadingResolve) {
      const resolve = state.loadingResolve;
      state.loadingResolve = null;
      resolve();
    }
    if (els.drawLoading) els.drawLoading.hidden = true;
    if (els.drawLoadingBar) els.drawLoadingBar.style.transform = "scaleX(0)";
  }

  function showLoading(durationMs) {
    hideLoading();
    els.drawLoading.hidden = false;
    const track = els.drawLoading.querySelector(".draw-loading-track");
    const started = performance.now();
    return new Promise((resolve) => {
      state.loadingResolve = resolve;
      const finish = () => {
        if (state.loadingResolve !== resolve) return;
        state.loadingResolve = null;
        clearTimeout(state.loadingTimer);
        state.loadingTimer = 0;
        els.drawLoadingBar.style.transform = "scaleX(1)";
        if (track) track.setAttribute("aria-valuenow", "100");
        resolve();
      };
      const frame = (now) => {
        if (state.loadingResolve !== resolve) return;
        const t = Math.min(1, (now - started) / Math.max(durationMs, 1));
        els.drawLoadingBar.style.transform = `scaleX(${t})`;
        if (track) track.setAttribute("aria-valuenow", String(Math.round(t * 100)));
        if (t < 1) state.loadingRaf = requestAnimationFrame(frame);
        else finish();
      };
      state.loadingRaf = requestAnimationFrame(frame);
      state.loadingTimer = setTimeout(finish, durationMs + 80);
    });
  }

  function randomIndex(max) {
    if (max <= 1) return 0;
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  }

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = randomIndex(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function fadeCapacity() {
    const width = els.backdrop.clientWidth || window.innerWidth;
    const height = els.backdrop.clientHeight || window.innerHeight;
    const cell = 110;
    const cap = Math.max(18, Math.min(56, Math.floor((width * height) / (cell * cell * 1.35))));
    // Phones struggle when dozens of full-res photos decode at once.
    if (width <= 820) return Math.min(cap, 36);
    return cap;
  }


  function clearSwirl() {
    if (state.scatterRaf) {
      cancelAnimationFrame(state.scatterRaf);
      state.scatterRaf = 0;
    }
    state.randomising = false;
    if (!els.swirlLayer) return;
    els.swirlLayer.innerHTML = "";
    els.swirlLayer.hidden = true;
    els.swirlLayer.classList.remove("is-done", "is-settled");
    els.swirlLayer.setAttribute("aria-hidden", "true");
    state.scattered = false;
  }

  function stopFades() {
    state.fadeGen = (state.fadeGen || 0) + 1;
    clearTimeout(state.fadeTimer);
    state.fadeTimer = 0;
    if (els.backdrop) els.backdrop.innerHTML = "";
  }

  function nextFadePhoto(pool) {
    if (!state.fadeQueue.length) state.fadeQueue = shuffle(pool);
    return state.fadeQueue.shift();
  }

  function fadePhotoHeight(size) {
    return size;
  }

  function fadeSpot(size) {
    const width = els.backdrop.clientWidth || window.innerWidth;
    const height = els.backdrop.clientHeight || window.innerHeight;
    const photoW = size;
    const photoH = fadePhotoHeight(size);
    const gap = 8;
    const pad = 6;
    const placed = [...els.backdrop.querySelectorAll(".fade-photo")].map((img) => {
      const w = parseFloat(img.style.width) || size;
      const h = fadePhotoHeight(w);
      const left = ((parseFloat(img.style.left) || 0) / 100) * width;
      const top = ((parseFloat(img.style.top) || 0) / 100) * height;
      return { left, top, right: left + w, bottom: top + h };
    });
    const maxLeft = Math.max(0, width - photoW - pad * 2);
    const maxTop = Math.max(0, height - photoH - pad * 2);
    for (let attempt = 0; attempt < 90; attempt += 1) {
      const left = pad + Math.random() * maxLeft;
      const top = pad + Math.random() * maxTop;
      const right = left + photoW;
      const bottom = top + photoH;
      const clear = placed.every((spot) =>
        right + gap <= spot.left ||
        spot.right + gap <= left ||
        bottom + gap <= spot.top ||
        spot.bottom + gap <= top
      );
      if (clear) {
        return {
          left: (left / width) * 100,
          top: (top / height) * 100,
        };
      }
    }
    return null;
  }

  function spawnFade() {
    const pool = matchedEntries();
    if (!pool.length || els.reviewPage.hidden || !els.stage.hidden) return;
    const entry = nextFadePhoto(pool);
    if (!entry || !entry.photo) return;
    const size = 68 + Math.round(Math.random() * 52);
    const spot = fadeSpot(size);
    if (!spot) {
      // No free space right now: put this entry back at the front so it is never skipped.
      state.fadeQueue.unshift(entry);
      return;
    }
    state.fadeShown.add(entry.id);
    const img = document.createElement("img");
    img.className = "fade-photo";
    img.src = smallPhotoUrl(entry);
    img.alt = "";
    img.decoding = "async";
    img.loading = "lazy";
    img.dataset.entryId = entry.id;
    img.style.left = `${spot.left}%`;
    img.style.top = `${spot.top}%`;
    img.style.width = `${size}px`;
    img.style.setProperty("--tilt", `${(-5 + Math.random() * 10).toFixed(1)}deg`);
    els.backdrop.appendChild(img);
    requestAnimationFrame(() => img.classList.add("show"));
    const pulseAt = 500 + Math.round(Math.random() * 400);
    setTimeout(() => img.classList.add("pulse"), pulseAt);
    setTimeout(() => img.classList.remove("pulse"), pulseAt + 480);
    setTimeout(() => img.classList.add("pulse"), pulseAt + 900);
    const life = 4800 + Math.round(Math.random() * 3200);
    setTimeout(() => {
      img.classList.remove("show", "pulse");
      setTimeout(() => img.remove(), 800);
    }, life);
  }

  function startFades() {
    if (state.scattered || state.randomising) return;
    stopFades();
    const pool = matchedEntries();
    if (!pool.length || els.reviewPage.hidden || !els.stage.hidden) return;
    const fadeGen = state.fadeGen;
    state.fadeQueue = shuffle(pool);
    state.fadeShown = new Set();
    const loop = () => {
      if (
        fadeGen !== state.fadeGen ||
        els.reviewPage.hidden ||
        !els.stage.hidden ||
        state.scattered ||
        state.randomising
      ) {
        if (state.fadeTimer) {
          clearTimeout(state.fadeTimer);
          state.fadeTimer = 0;
        }
        return;
      }
      const visible = els.backdrop.querySelectorAll(".fade-photo.show").length;
      const target = fadeCapacity();
      const room = Math.max(0, target - visible);
      const batch = Math.min(room, visible < 18 ? 4 : 2);
      for (let i = 0; i < batch; i += 1) spawnFade();
      if (fadeGen !== state.fadeGen || state.scattered || state.randomising) {
        state.fadeTimer = 0;
        return;
      }
      state.fadeTimer = setTimeout(loop, 280);
    };
    loop();
  }

  function syncStartFades() {
    if (els.reviewPage.hidden || !els.stage.hidden) return;
    if (!matchedEntries().length) {
      stopFades();
      clearSwirl();
      return;
    }
    if (state.scattered || state.randomising) return;
    if (!state.fadeTimer) startFades();
  }

  function carouselOffset(index) {
    if (state.carouselOffsets && Number.isFinite(state.carouselOffsets[index])) {
      return state.carouselOffsets[index];
    }
    const card = els.carouselTrack.children[index] || els.carouselTrack.children[0];
    if (!card) return 0;
    return (els.carouselViewport.clientWidth / 2) - (card.offsetLeft + card.offsetWidth / 2);
  }

  function cacheCarouselMetrics() {
    const cards = [...els.carouselTrack.children];
    const center = els.carouselViewport.clientWidth / 2;
    state.carouselCards = cards;
    state.carouselOffsets = cards.map((card) => center - (card.offsetLeft + card.offsetWidth / 2));
    state.carouselFocus = -1;
  }

  function setCarouselX(x) {
    els.carouselTrack.style.transform = `translate3d(${x}px, 0, 0)`;
  }

  function focusCarousel(index) {
    const cards = state.carouselCards || [...els.carouselTrack.children];
    if (index === state.carouselFocus) return;
    if (cards[state.carouselFocus]) cards[state.carouselFocus].classList.remove("is-center");
    if (cards[index]) cards[index].classList.add("is-center");
    state.carouselFocus = index;
    els.rollCard.dataset.carouselIndex = String(index);
    hydrateCarouselPhotos(index);
  }

  function prefetchCarouselSrc(src) {
    if (!src || state.carouselPrefetch.has(src)) return;
    state.carouselPrefetch.add(src);
    const probe = new Image();
    probe.decoding = "async";
    probe.src = src;
  }

  // Keep a warm window ahead of the spin so cards are already decoded
  // before they enter view. Unload only well behind (hysteresis) to avoid flicker.
  function hydrateCarouselPhotos(centerIndex) {
    const cards = state.carouselCards || [...(els.carouselTrack?.children || [])];
    if (!cards.length) return;
    const narrow = (window.innerWidth || 0) <= 820;
    const keepBehind = narrow ? 8 : 12;
    const loadAhead = narrow ? 38 : 42;
    const unloadBehind = narrow ? 30 : 36;
    const warmStart = Math.max(0, centerIndex - keepBehind);
    const warmEnd = Math.min(cards.length - 1, centerIndex + loadAhead);
    const dropBefore = Math.max(0, centerIndex - unloadBehind);

    for (let i = 0; i < cards.length; i += 1) {
      const img = cards[i].querySelector(".carousel-photo");
      if (!img) continue;
      const src = img.dataset.src || "";
      if (!src) continue;

      if (i >= warmStart && i <= warmEnd) {
        prefetchCarouselSrc(src);
        if (img.dataset.origSrc !== src || !img.hasAttribute("src")) {
          img.decoding = "async";
          img.loading = "eager";
          img.dataset.origSrc = src;
          img.dataset.tries = "0";
          img.src = src;
          if (typeof img.decode === "function") img.decode().catch(() => {});
        }
      } else if (i < dropBefore && img.hasAttribute("src")) {
        img.removeAttribute("src");
        img.removeAttribute("srcset");
      }
    }

    // Prefetch a bit further than the warm window so the next hop is cached.
    const prefetchEnd = Math.min(cards.length - 1, warmEnd + (narrow ? 12 : 16));
    for (let i = warmEnd + 1; i <= prefetchEnd; i += 1) {
      const img = cards[i].querySelector(".carousel-photo");
      const src = img && img.dataset.src;
      if (src) prefetchCarouselSrc(src);
    }
  }

  function focusCarouselByPosition(x) {
    const offsets = state.carouselOffsets || [];
    if (!offsets.length) return 0;
    let nearest = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < offsets.length; i += 1) {
      const dist = Math.abs(x - offsets[i]);
      if (dist < nearestDist) {
        nearest = i;
        nearestDist = dist;
      }
    }
    focusCarousel(nearest);
    return nearest;
  }

  function buildCarousel(sequence) {
    state.carouselPrefetch = new Set();
    els.carouselTrack.innerHTML = sequence.map((entry) => carouselCardHtml(entry)).join("");
    els.carouselTrack.style.transition = "none";
    cacheCarouselMetrics();
    setCarouselX(carouselOffset(0));
    state.carouselFocus = -1;
    focusCarousel(0);
  }

  function moveCarousel(index, duration) {
    els.carouselTrack.style.transition = duration > 0
      ? `transform ${Math.max(80, duration)}ms linear`
      : "none";
    setCarouselX(carouselOffset(index));
    focusCarousel(index);
  }

  function showEntry(entry, index, total, duration, label) {
    if (duration > 0) moveCarousel(index, duration);
    else focusCarousel(index);
    els.rollName.textContent = entry.name;
    els.rollMeta.textContent = `Entry ${entry.entryNo} · ${entry.agent} · ${entry.platform}`;
    setAgentBadge(els.rollAgent, els.rollAgentName, entry.agent);
    els.rollProgress.textContent = label || `Entry ${index + 1} of ${total}`;
    els.rollCard.dataset.entryId = entry.id;
  }

  function alignWinner(index) {
    const card = els.carouselTrack.children[index];
    const photo = card && card.querySelector(".carousel-photo");
    const arrow = els.carouselViewport.parentElement.querySelector(".carousel-caret");
    if (!photo || !arrow) return;
    const photoBox = photo.getBoundingClientRect();
    const arrowBox = arrow.getBoundingClientRect();
    const photoCenter = photoBox.left + photoBox.width / 2;
    const arrowCenter = arrowBox.left + arrowBox.width / 2;
    const current = new DOMMatrixReadOnly(getComputedStyle(els.carouselTrack).transform).m41;
    setCarouselX(current + (arrowCenter - photoCenter));
    const aligned = photo.getBoundingClientRect();
    els.stage.dataset.rollAlign = String(Math.round((aligned.left + aligned.width / 2) - arrowCenter));
  }

  function playCarousel(sequence, durationMs) {
    return new Promise((resolve) => {
      cancelAnimationFrame(state.carouselRaf);
      cacheCarouselMetrics();
      const last = sequence.length - 1;
      const seen = new Set();
      const started = performance.now();
      let shown = -1;
      const startX = state.carouselOffsets[0] || 0;
      const endX = state.carouselOffsets[Math.max(0, last)] || 0;
      let finished = false;
      state.abortCarousel = () => {
        if (finished) return;
        finished = true;
        clearTimeout(state.carouselTimer);
        cancelAnimationFrame(state.carouselRaf);
        state.carouselRaf = 0;
        state.abortCarousel = null;
        resolve({ seen, elapsed: performance.now() - started, cancelled: true });
      };
      const finish = () => {
        if (finished) return;
        finished = true;
        state.abortCarousel = null;
        clearTimeout(state.carouselTimer);
        cancelAnimationFrame(state.carouselRaf);
        setCarouselX(endX);
        if (last >= 0) {
          focusCarousel(last);
          showEntry(sequence[last], last, sequence.length, 0, "Drawing");
          seen.add(sequence[last].id);
          alignWinner(last);
        }
        state.carouselRaf = 0;
        resolve({ seen, elapsed: performance.now() - started });
      };
      state.carouselTimer = setTimeout(finish, durationMs);
      const frame = (now) => {
        if (finished) return;
        const elapsed = now - started;
        const t = Math.min(1, elapsed / Math.max(durationMs, 1));
        const eased = last > 0 ? 1 - Math.pow(1 - t, 3) : 1;
        const x = startX + (endX - startX) * eased;
        if (elapsed >= durationMs || last < 1) {
          finish();
          return;
        }
        setCarouselX(x);
        const nearest = Math.min(last, focusCarouselByPosition(x));
        if (nearest !== shown && sequence[nearest]) {
          shown = nearest;
          showEntry(sequence[nearest], nearest, sequence.length, 0, "Drawing");
          seen.add(sequence[nearest].id);
        }
        state.carouselRaf = requestAnimationFrame(frame);
      };
      setCarouselX(startX);
      focusCarousel(0);
      if (sequence[0]) {
        showEntry(sequence[0], 0, sequence.length, 0, "Drawing");
        seen.add(sequence[0].id);
      }
      shown = 0;
      state.carouselRaf = requestAnimationFrame(frame);
    });
  }

  function crawlNearNext(last) {
    return new Promise((resolve) => {
      const from = state.carouselOffsets[last];
      const next = state.carouselOffsets[last + 1];
      if (!Number.isFinite(from) || !Number.isFinite(next)) {
        resolve();
        return;
      }
      const gap = next - from;
      const target = next - Math.sign(gap || -1) * 40;
      const started = performance.now();
      const outMs = 2400;
      const holdMs = 900;
      const backMs = 1200;
      const frame = (now) => {
        const elapsed = now - started;
        let x = from;
        if (elapsed < outMs) {
          const t = elapsed / outMs;
          const eased = 1 - Math.pow(1 - t, 3);
          x = from + (target - from) * eased;
        } else if (elapsed < outMs + holdMs) {
          x = target;
        } else if (elapsed < outMs + holdMs + backMs) {
          const t = (elapsed - outMs - holdMs) / backMs;
          const eased = 1 - Math.pow(1 - t, 3);
          x = target + (from - target) * eased;
        } else {
          setCarouselX(from);
          focusCarousel(last);
          resolve();
          return;
        }
        setCarouselX(x);
        focusCarouselByPosition(x);
        state.carouselRaf = requestAnimationFrame(frame);
      };
      state.carouselRaf = requestAnimationFrame(frame);
    });
  }

  function carouselCardHtml(entry) {
    const logo = agentLogoSrc(entry.agent);
    const photoUrl = escapeHtml(cardPhotoUrl(entry));
    return `<article class="carousel-card" data-entry-id="${escapeHtml(entry.id)}">
      <img class="carousel-photo" data-src="${photoUrl}" alt="" decoding="async">
      <strong>${escapeHtml(entry.name)}</strong>
      <span>Entry ${escapeHtml(entry.entryNo)} · ${escapeHtml(entry.platform)}</span>
      ${logo ? `<img class="carousel-agent" src="${logo}" alt="${escapeHtml(entry.agent)}" loading="lazy" decoding="async">` : ""}
    </article>`;
  }

  function appendCarouselTrail(pool, winner, count = 8) {
    if (!els.carouselTrack || !pool.length) return;
    const others = shuffle(pool.filter((entry) => entry.id !== winner.id));
    const trail = [];
    while (trail.length < count && pool.length) {
      const batch = others.length ? others : shuffle(pool.slice());
      for (const entry of batch) {
        trail.push(entry);
        if (trail.length >= count) break;
      }
    }
    els.carouselTrack.insertAdjacentHTML(
      "beforeend",
      trail.map((entry) => carouselCardHtml(entry)).join("")
    );
    cacheCarouselMetrics();
    hydrateCarouselPhotos(state.carouselFocus >= 0 ? state.carouselFocus : 0);
  }

  function spinDurationMs() {
    return 45000;
  }

  function buildSpin(pool, winner, durationMs) {
    const order = shuffle(pool);
    const winnerIndex = Math.max(0, order.findIndex((entry) => entry.id === winner.id));
    const readableHold = 280;
    const passes = 1;
    const sequence = order.filter((entry) => entry.id !== winner.id);
    sequence.push(winner);
    const readableMs = sequence.length * readableHold;
    const spinMs = Math.max(durationMs, readableMs);
    const weights = sequence.map((_, index) => {
      const t = index / Math.max(sequence.length - 1, 1);
      return t > 0.82 ? 1 + ((t - 0.82) / 0.18) * 4 : 1;
    });
    const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
    const delays = weights.map((weight, index) => {
      const delay = Math.max(readableHold, (weight / weightSum) * spinMs);
      const t = index / Math.max(sequence.length - 1, 1);
      if (t < 0.7) return delay;
      const u = (t - 0.7) / 0.3;
      return delay * (1 + u * u * 7);
    });
    return {
      order,
      sequence,
      delays,
      passes,
      winnerIndex,
      spinMs,
    };
  }

  function rollDelay(index, total) {
    const remaining = total - index;
    if (remaining > 14) {
      const t = index / Math.max(total, 1);
      return 58 + Math.round(t * 50);
    }
    const table = [150, 190, 240, 310, 390, 490, 610, 760, 940, 1140, 1380, 1660, 1980, 2360];
    return table[Math.max(0, table.length - remaining)] || 2400;
  }

  function resizeConfetti() {
    const canvas = els.confetti;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function startConfetti() {
    resizeConfetti();
    const colors = ["#FFFFFF", "#FFFFFF", "#2865E1", "#2865E1", "#091453"];
    state.confettiParts = Array.from({ length: 180 }, () => ({
      x: Math.random() * els.confetti.width,
      y: Math.random() * -els.confetti.height,
      w: 6 + Math.random() * 8,
      h: 8 + Math.random() * 10,
      vx: -1.4 + Math.random() * 2.8,
      vy: 2.2 + Math.random() * 3.4,
      rot: Math.random() * Math.PI,
      vr: -0.12 + Math.random() * 0.24,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    cancelAnimationFrame(state.confettiRaf);
    const ctx = els.confetti.getContext("2d");
    const draw = () => {
      ctx.clearRect(0, 0, els.confetti.width, els.confetti.height);
      state.confettiParts.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y > els.confetti.height + 20) {
          p.y = -20;
          p.x = Math.random() * els.confetti.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      state.confettiRaf = requestAnimationFrame(draw);
    };
    draw();
  }

  function stopConfetti() {
    cancelAnimationFrame(state.confettiRaf);
    state.confettiRaf = 0;
    const ctx = els.confetti.getContext("2d");
    ctx.clearRect(0, 0, els.confetti.width, els.confetti.height);
  }

  function showWinner(entry) {
    els.rollCard.hidden = true;
    els.winnerCard.hidden = false;
    els.stage.classList.add("showing-winner");
    delete els.winnerPhoto.dataset.origSrc;
    els.winnerPhoto.dataset.tries = "0";
    els.winnerPhoto.src = cardPhotoUrl(entry);
    els.winnerName.textContent = entry.name;
    els.winnerMeta.textContent = `Entry ${entry.entryNo} · ${entry.agent} · ${entry.platform}`;
    setAgentBadge(els.winnerAgent, els.winnerAgentName, entry.agent);
    const henryGraham = agentLogo(entry.agent)?.file === "henry-graham-estate-agents.jpg"
      || agentKey(entry.agent).includes("henry graham");
    els.winnerBonus.hidden = !henryGraham;
    els.winnerCard.classList.toggle("has-bonus", henryGraham);
    els.winnerCard.dataset.entryId = entry.id;
    els.winnerCard.dataset.bonus = henryGraham ? "200" : "";
    startConfetti();
  }

  async function runDraw(practice) {
    const pool = matchedEntries();
    if (!pool.length || state.drawing) return;
    if (!practice && state.liveLocked) return;

    const unmatched = state.entries.length - pool.length;
    if (unmatched > 0) {
      const proceed = window.confirm(`${unmatched} entr${unmatched === 1 ? "y is" : "ies are"} unmatched and will be left out of the draw. Continue?`);
      if (!proceed) return;
    }

    state.drawing = true;
    state.practice = practice;
    const drawId = ++state.drawId;
    const cancelled = () => state.drawId !== drawId;
    renderReview();

    els.setup.hidden = true;
    els.reviewPage.hidden = true;
    els.stage.hidden = false;
    els.modeBadge.hidden = !practice;
    els.exitBtn.hidden = false;
    els.titleBeat.hidden = false;
    els.rollCard.hidden = true;
    els.winnerCard.hidden = true;
    els.stage.classList.remove("showing-winner");
    els.countdown.hidden = true;
    hideLoading();
    stopConfetti();
    stopFades();
    clearSwirl();

    const winner = pool[randomIndex(pool.length)];
    const durationMs = spinDurationMs();
    const spin = buildSpin(pool, winner, durationMs);
    const sequence = spin.sequence;

    els.titleCount.textContent = `${pool.length} entries in the draw`;
    // Build + warm photos during loading/countdown so the spin starts seamless.
    buildCarousel(sequence);
    appendCarouselTrail(pool, winner, 8);
    // Everything was downloaded on the landing page, so this is only a quick safety net
    // (cached images answer instantly). Capped so it can never hold the draw up for long.
    const preload = preloadImages(
      [...els.carouselTrack.querySelectorAll(".carousel-photo")].map((img) => img.dataset.src),
      { concurrency: 8, retries: 2, timeoutMs: 8000, keep: keptImages }
    );
    await Promise.all([showLoading(2400), preload]);
    if (cancelled()) return;
    hideLoading();
    els.countdown.hidden = false;
    for (const n of ["3", "2", "1"]) {
      if (cancelled()) return;
      els.countdown.textContent = n;
      hydrateCarouselPhotos(0);
      await sleep(850);
    }
    if (cancelled()) return;
    els.countdown.textContent = "GO!";
    hydrateCarouselPhotos(0);
    await sleep(700);
    if (cancelled()) return;
    els.titleBeat.hidden = true;
    els.rollCard.hidden = false;
    cacheCarouselMetrics();
    setCarouselX(carouselOffset(0));
    state.carouselFocus = -1;
    focusCarousel(0);
    await sleep(40);
    if (cancelled()) return;

    const spinStarted = performance.now();
    const played = await playCarousel(sequence, durationMs);
    if (cancelled() || played.cancelled) return;
    const seen = played.seen;

    els.stage.dataset.rollSeen = String(seen.size);
    els.stage.dataset.rollTotal = String(pool.length);
    els.stage.dataset.rollPasses = String(spin.passes);
    els.stage.dataset.rollMs = String(Math.round(performance.now() - spinStarted));
    els.stage.dataset.rollDuration = String(durationMs);
    els.stage.dataset.rollWinner = winner.id;
    els.stage.dataset.rollLanded = sequence[sequence.length - 1].id;
    showWinner(winner);
    if (!practice) {
      state.liveLocked = true;
      els.exitBtn.hidden = true;
    }
    if (state.drawId === drawId) {
      state.drawing = false;
      renderReview();
    }
  }

  function leaveStage() {
    if (state.liveLocked && !state.practice && !state.drawing) return;
    state.drawId += 1;
    state.drawing = false;
    clearTimeout(state.loadingTimer);
    hideLoading();
    if (typeof state.abortCarousel === "function") state.abortCarousel();
    clearTimeout(state.carouselTimer);
    cancelAnimationFrame(state.carouselRaf);
    state.carouselRaf = 0;
    stopFades();
    clearSwirl();
    stopConfetti();
    els.stage.hidden = true;
    els.stage.classList.remove("showing-winner");
    els.setup.hidden = true;
    els.reviewPage.hidden = false;
    renderReview();
    startFades();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  els.dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    els.dropZone.classList.add("dragover");
  });
  els.dropZone.addEventListener("dragleave", () => els.dropZone.classList.remove("dragover"));
  els.dropZone.addEventListener("drop", async (event) => {
    event.preventDefault();
    els.dropZone.classList.remove("dragover");
    try {
      await ingestFiles(await readDroppedFiles(event.dataTransfer));
    } catch (error) {
      els.loadStatus.textContent = error.message || "Could not read those files.";
    }
  });
  document.addEventListener("dragover", (event) => event.preventDefault());
  document.addEventListener("drop", (event) => {
    if (!els.setup.hidden) event.preventDefault();
  });

  els.csvInput.addEventListener("change", async () => {
    try {
      await ingestFiles(els.csvInput.files);
    } catch (error) {
      els.loadStatus.textContent = error.message || "Could not read the CSV.";
    }
    els.csvInput.value = "";
  });
  els.folderInput.addEventListener("change", () => {
    addPhotos(els.folderInput.files);
    els.folderInput.value = "";
  });
  if (els.reviewPhotoInput) {
    els.reviewPhotoInput.addEventListener("change", () => {
      addPhotos(els.reviewPhotoInput.files);
      els.reviewPhotoInput.value = "";
    });
  }
  if (els.reviewFolderInput) {
    els.reviewFolderInput.addEventListener("change", () => {
      addPhotos(els.reviewFolderInput.files);
      els.reviewFolderInput.value = "";
    });
  }
  els.reviewPage.addEventListener("dragover", (event) => event.preventDefault());
  els.reviewPage.addEventListener("drop", async (event) => {
    event.preventDefault();
    try {
      await ingestFiles(await readDroppedFiles(event.dataTransfer));
    } catch (error) {
      els.loadStatus.textContent = error.message || "Could not read those files.";
    }
  });

  if (els.randomiseBtn) els.randomiseBtn.addEventListener("click", () => runRandomise());
  [els.carouselTrack, els.backdrop, els.swirlLayer].forEach((container) => {
    if (container) container.addEventListener("error", onImageError, true);
  });
  if (els.winnerPhoto) els.winnerPhoto.addEventListener("error", onImageError);
  els.liveBtn.addEventListener("click", () => runDraw(false));
  els.exitBtn.addEventListener("click", leaveStage);
  window.addEventListener("resize", () => {
    if (!els.winnerCard.hidden) resizeConfetti();
    if (!els.rollCard.hidden) {
      const index = Number(els.rollCard.dataset.carouselIndex || 0);
      cacheCarouselMetrics();
      moveCarousel(index, 0);
    }
    clearTimeout(scatterResizeTimer);
    scatterResizeTimer = setTimeout(relayoutScatteredToViewport, 140);
    syncLiveBtnToEntrySummary();
  });

  const layoutDefaults = { logoX: 11, logoY: 4, titleX: 0, titleY: 0 };
  const brandCopy = document.querySelector(".brand-copy");
  document.querySelectorAll(".logo").forEach((logo) => {
    const logoX = logo.closest("#setup") ? layoutDefaults.logoX - 5 : layoutDefaults.logoX;
    logo.style.transform = `translate(${logoX}px, ${layoutDefaults.logoY}px)`;
  });
  brandCopy.style.transform = `translate(${layoutDefaults.titleX}px, ${layoutDefaults.titleY}px)`;
  els.titleBeat.style.transform = `translate(${layoutDefaults.titleX}px, ${layoutDefaults.titleY}px)`;

  window.__homesniDraw = {
    state,
    matchedEntries,
    parsePhotoName,
    entriesFromCsv,
    agentLogo,
    agentLogoSrc,
  };

  loadBundledData().catch((error) => {
    hideBootLoading();
    state.bundled = false;
    state.assetsReady = true;
    els.setup.hidden = false;
    els.reviewPage.hidden = true;
    els.loadStatus.textContent = error.message || "Could not load bundled entries. Choose CSV and photo folder.";
  });
})();
