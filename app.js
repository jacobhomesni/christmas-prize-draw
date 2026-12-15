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
    bundled: false,
    fadeTimer: 0,
    fadeQueue: [],
    fadeShown: new Set(),
    confettiRaf: 0,
    confettiParts: [],
  };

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
    review: document.getElementById("review"),
    stats: document.getElementById("stats"),
    entryList: document.getElementById("entryList"),
    unusedList: document.getElementById("unusedList"),
    randomiseBtn: document.getElementById("randomiseBtn"),
    practiceBtn: document.getElementById("practiceBtn"),
    liveBtn: document.getElementById("liveBtn"),
    spinDuration: document.getElementById("spinDuration"),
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
    { file: "bensons.jpg", label: "Bensons", keys: ["bensons"] },
    { file: "brian-todd.jpg", label: "Brian Todd", keys: ["brian todd"] },
    { file: "cps.jpg", label: "CPS", keys: ["cps"] },
    { file: "goc-estate-agents.jpg", label: "GOC Estate Agents", keys: ["goc", "goc estate agents"] },
    { file: "governor-rocks.jpg", label: "Governor Rocks", keys: ["governor rocks"] },
    { file: "henry-graham-estate-agents.jpg", label: "Henry Graham Estate Agents", keys: ["henry graham", "henry graham estate agents"] },
    { file: "hunter-campbell.jpg", label: "Hunter Campbell", keys: ["hunter campbell"] },
    { file: "john-minnis.jpg", label: "John Minnis", keys: ["john minnis"] },
    { file: "lindsay-graham.jpg", label: "Lindsay Graham", keys: ["lindsay graham"] },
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
      parsed: parsePhotoName(name),
    }));
    state.bundled = true;
    state.stayOnLoad = false;
    autoMatch();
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
    els.loadStatus.textContent = `${state.entries.length} entries loaded, ${state.photos.length} photos loaded.`;
    const unused = unusedPhotos();
    const entryCount = document.getElementById("entryCount");
    if (entryCount) entryCount.textContent = String(state.entries.length);
    const unmatchedPanel = document.getElementById("unmatchedPanel");
    const reviewGrid = document.getElementById("reviewGrid");
    if (unmatchedPanel) unmatchedPanel.hidden = unused.length === 0;
    if (reviewGrid) reviewGrid.classList.toggle("entries-only", unused.length === 0);
    els.entryList.innerHTML = state.entries.map((entry) => {
      const photo = photoById(state.assignments.get(entry.id));
      const logo = agentLogoSrc(entry.agent);
      return `<article class="entry-row ${photo ? "ok" : "missing"}">
        ${photo ? `<img src="${photo.url}" alt="">` : `<div class="thumb-fallback"></div>`}
        ${logo ? `<img class="agent-logo" src="${logo}" alt="${escapeHtml(entry.agent)}">` : `<div class="agent-logo-empty" title="${escapeHtml(entry.agent)}"></div>`}
        <div>
          <strong>${escapeHtml(entry.name)}</strong>
          <span>Entry ${escapeHtml(entry.entryNo)} · ${escapeHtml(entry.platform)} · ${escapeHtml(entry.agent)}</span>
        </div>
        <span class="matched-name">${photo ? escapeHtml(photo.name) : ""}</span>
      </article>`;
    }).join("") || `<p>Drop the CSV to see entries.</p>`;

    els.unusedList.innerHTML = unused.map((photo) => `<article class="unused-row">
      <img src="${photo.url}" alt="">
      <div>
        <strong>${escapeHtml(photo.name)}</strong>
        <span>${photo.parsed ? "No matching entry" : "Name not recognised"}</span>
      </div>
    </article>`).join("");

    const ready = matched.length > 0;
    if (els.randomiseBtn) els.randomiseBtn.disabled = !ready || state.drawing || state.randomising;
    els.practiceBtn.disabled = !ready || state.drawing || state.randomising;
    els.liveBtn.disabled = !ready || state.drawing || state.liveLocked || state.randomising;
    syncStartFades();
  }

  async function runRandomise() {
    const pool = matchedEntries();
    if (pool.length < 2 || state.drawing || state.randomising || !els.swirlLayer) return;

    state.randomising = true;
    if (els.randomiseBtn) els.randomiseBtn.disabled = true;
    els.practiceBtn.disabled = true;
    els.liveBtn.disabled = true;
    stopFades();

    const layer = els.swirlLayer;
    layer.innerHTML = "";
    layer.hidden = false;
    layer.setAttribute("aria-hidden", "false");

    const width = window.innerWidth;
    const height = window.innerHeight;
    const cx = width / 2;
    const cy = height / 2;
    const items = shuffle(pool);
    const size = Math.max(64, Math.min(110, Math.floor(Math.min(width, height) / 10)));

    items.forEach((entry, index) => {
      const img = document.createElement("img");
      img.className = "swirl-photo";
      img.src = entry.photo.url;
      img.alt = "";
      img.style.width = `${size}px`;

      const startX = Math.random() * (width - size);
      const startY = Math.random() * (height - size);
      const angle = (index / items.length) * Math.PI * 2 + Math.random() * 0.35;
      const radius = Math.min(width, height) * (0.22 + Math.random() * 0.18);
      const midX = cx + Math.cos(angle) * radius - size / 2;
      const midY = cy + Math.sin(angle) * radius - size / 2;
      const endAngle = angle + Math.PI * (1.4 + Math.random() * 1.4);
      const endRadius = Math.min(width, height) * (0.28 + Math.random() * 0.22);
      const endX = cx + Math.cos(endAngle) * endRadius - size / 2;
      const endY = cy + Math.sin(endAngle) * endRadius - size / 2;
      const spin = (720 + Math.random() * 720) * (Math.random() < 0.5 ? -1 : 1);

      img.style.setProperty("--sx", `${startX}px`);
      img.style.setProperty("--sy", `${startY}px`);
      img.style.setProperty("--mx", `${midX}px`);
      img.style.setProperty("--my", `${midY}px`);
      img.style.setProperty("--ex", `${endX}px`);
      img.style.setProperty("--ey", `${endY}px`);
      img.style.setProperty("--spin", `${spin.toFixed(0)}deg`);
      img.style.animationDelay = `${(index % 24) * 18}ms`;
      layer.appendChild(img);
    });

    state.entries = shuffle(state.entries.slice());
    await sleep(3200);

    layer.classList.add("is-done");
    await sleep(420);
    layer.hidden = true;
    layer.classList.remove("is-done");
    layer.innerHTML = "";
    layer.setAttribute("aria-hidden", "true");

    state.randomising = false;
    renderReview();
    startFades();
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
    return Math.max(18, Math.min(56, Math.floor((width * height) / (cell * cell * 1.35))));
  }

  function stopFades() {
    clearTimeout(state.fadeTimer);
    state.fadeTimer = 0;
    if (els.backdrop) els.backdrop.innerHTML = "";
  }

  function nextFadePhoto(pool) {
    if (!state.fadeQueue.length) state.fadeQueue = shuffle(pool);
    return state.fadeQueue.shift();
  }

  function fadePhotoHeight(size, viewportHeight) {
    return Math.min(viewportHeight * 0.15, size * 1.25);
  }

  function fadeSpot(size) {
    const width = els.backdrop.clientWidth || window.innerWidth;
    const height = els.backdrop.clientHeight || window.innerHeight;
    const photoW = size;
    const photoH = fadePhotoHeight(size, height);
    const gap = 8;
    const pad = 6;
    const placed = [...els.backdrop.querySelectorAll(".fade-photo")].map((img) => {
      const w = parseFloat(img.style.width) || size;
      const h = fadePhotoHeight(w, height);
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
    state.fadeShown.add(entry.id);
    const img = document.createElement("img");
    img.className = "fade-photo";
    img.src = entry.photo.url;
    img.alt = "";
    const size = 68 + Math.round(Math.random() * 52);
    const spot = fadeSpot(size);
    if (!spot) return;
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
    stopFades();
    const pool = matchedEntries();
    if (!pool.length || els.reviewPage.hidden || !els.stage.hidden) return;
    state.fadeQueue = shuffle(pool);
    state.fadeShown = new Set();
    const loop = () => {
      if (els.reviewPage.hidden || !els.stage.hidden) {
        state.fadeTimer = 0;
        return;
      }
      const visible = els.backdrop.querySelectorAll(".fade-photo.show").length;
      const target = fadeCapacity();
      const room = Math.max(0, target - visible);
      const batch = Math.min(room, visible < 18 ? 4 : 2);
      for (let i = 0; i < batch; i += 1) spawnFade();
      state.fadeTimer = setTimeout(loop, 280);
    };
    loop();
  }

  function syncStartFades() {
    if (els.reviewPage.hidden || !els.stage.hidden) return;
    if (!matchedEntries().length) {
      stopFades();
      return;
    }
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
    els.carouselTrack.innerHTML = sequence.map((entry) => {
      const logo = agentLogoSrc(entry.agent);
      return `<article class="carousel-card" data-entry-id="${escapeHtml(entry.id)}">
        <img class="carousel-photo" src="${entry.photo.url}" alt="">
        <strong>${escapeHtml(entry.name)}</strong>
        <span>Entry ${escapeHtml(entry.entryNo)} · ${escapeHtml(entry.platform)}</span>
        ${logo ? `<img class="carousel-agent" src="${logo}" alt="${escapeHtml(entry.agent)}">` : ""}
      </article>`;
    }).join("");
    els.carouselTrack.style.transition = "none";
    cacheCarouselMetrics();
    setCarouselX(carouselOffset(0));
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

  function appendCarouselFollower(entry) {
    const source = els.carouselTrack.children[0];
    if (!source || !entry) return;
    const clone = source.cloneNode(true);
    clone.classList.remove("is-center");
    const photo = clone.querySelector(".carousel-photo");
    if (photo && entry.photo) photo.src = entry.photo.url;
    const name = clone.querySelector("strong");
    if (name) name.textContent = entry.name;
    els.carouselTrack.appendChild(clone);
    cacheCarouselMetrics();
    focusCarousel(0);
  }

  function spinDurationMs() {
    const seconds = Number(els.spinDuration && els.spinDuration.value);
    const safe = Number.isFinite(seconds) ? seconds : 60;
    return Math.round(Math.min(180, Math.max(6, safe)) * 1000);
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
    els.winnerPhoto.src = entry.photo.url;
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

    const winner = pool[randomIndex(pool.length)];
    const durationMs = spinDurationMs();
    const spin = buildSpin(pool, winner, durationMs);
    const sequence = spin.sequence;

    els.titleCount.textContent = `${pool.length} entries in the draw`;
    await showLoading(2400);
    if (cancelled()) return;
    hideLoading();
    els.countdown.hidden = false;
    for (const n of ["3", "2", "1"]) {
      if (cancelled()) return;
      els.countdown.textContent = n;
      await sleep(850);
    }
    if (cancelled()) return;
    els.countdown.textContent = "GO!";
    await sleep(700);
    if (cancelled()) return;
    els.titleBeat.hidden = true;
    els.rollCard.hidden = false;
    buildCarousel(sequence);
    appendCarouselFollower(sequence[0]);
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

  const savedSpin = Number(localStorage.getItem("homesni-spin-seconds"));
  if (els.spinDuration && Number.isFinite(savedSpin) && savedSpin >= 6) {
    els.spinDuration.value = String(Math.min(180, savedSpin));
  }
  if (els.spinDuration) {
    els.spinDuration.addEventListener("change", () => {
      const ms = spinDurationMs();
      els.spinDuration.value = String(Math.round(ms / 1000));
      localStorage.setItem("homesni-spin-seconds", els.spinDuration.value);
    });
  }

  if (els.randomiseBtn) els.randomiseBtn.addEventListener("click", () => runRandomise());
  els.practiceBtn.addEventListener("click", () => runDraw(true));
  els.liveBtn.addEventListener("click", () => runDraw(false));
  els.exitBtn.addEventListener("click", leaveStage);
  window.addEventListener("resize", () => {
    if (!els.winnerCard.hidden) resizeConfetti();
    if (!els.rollCard.hidden) {
      const index = Number(els.rollCard.dataset.carouselIndex || 0);
      cacheCarouselMetrics();
      moveCarousel(index, 0);
    }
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
    state.bundled = false;
    els.setup.hidden = false;
    els.reviewPage.hidden = true;
    els.loadStatus.textContent = error.message || "Could not load bundled entries. Choose CSV and photo folder.";
  });
})();
