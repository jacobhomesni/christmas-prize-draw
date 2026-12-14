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
    liveLocked: false,
    practice: false,
    muted: false,
    audio: null,
    fadeTimer: 0,
    fadeQueue: [],
    fadeShown: new Set(),
    confettiRaf: 0,
    confettiParts: [],
  };

  const els = {
    setup: document.getElementById("setup"),
    dropZone: document.getElementById("dropZone"),
    csvInput: document.getElementById("csvInput"),
    photoInput: document.getElementById("photoInput"),
    folderInput: document.getElementById("folderInput"),
    loadStatus: document.getElementById("loadStatus"),
    review: document.getElementById("review"),
    stats: document.getElementById("stats"),
    sampleNote: document.getElementById("sampleNote"),
    agentGallery: document.getElementById("agentGallery"),
    entryList: document.getElementById("entryList"),
    unusedList: document.getElementById("unusedList"),
    practiceBtn: document.getElementById("practiceBtn"),
    liveBtn: document.getElementById("liveBtn"),
    stage: document.getElementById("stage"),
    backdrop: document.getElementById("backdrop"),
    titleBeat: document.getElementById("titleBeat"),
    titleCount: document.getElementById("titleCount"),
    countdown: document.getElementById("countdown"),
    rollCard: document.getElementById("rollCard"),
    rollProgress: document.getElementById("rollProgress"),
    rollPhoto: document.getElementById("rollPhoto"),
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
    muteBtn: document.getElementById("muteBtn"),
    exitBtn: document.getElementById("exitBtn"),
    confetti: document.getElementById("confetti"),
  };

  function normText(value) {
    return String(value || "")
      .replace(/\r/g, "")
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

  function renderAgentGallery() {
    const seen = new Map();
    state.entries.forEach((entry) => {
      const agent = agentLogo(entry.agent);
      const key = agent ? agent.file : agentKey(entry.agent);
      if (!key || seen.has(key)) return;
      seen.set(key, { name: entry.agent, agent });
    });
    const items = Array.from(seen.values());
    els.agentGallery.hidden = items.length === 0;
    els.agentGallery.innerHTML = items.map((item) => {
      const src = item.agent ? `assets/agents/${item.agent.file}` : "";
      const label = item.agent ? item.agent.label : item.name;
      return `<figure class="agent-tile">${src ? `<img src="${src}" alt="${escapeHtml(label)}">` : `<div class="agent-logo-empty"></div>`}<span>${escapeHtml(label)}</span></figure>`;
    }).join("");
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
    state.photos.forEach((photo) => URL.revokeObjectURL(photo.url));
  }

  function hasRealPhotos() {
    return state.photos.some((photo) => !photo.sample);
  }

  function clearSamplePhotos() {
    state.photos.filter((photo) => photo.sample).forEach((photo) => URL.revokeObjectURL(photo.url));
    state.photos = state.photos.filter((photo) => !photo.sample);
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

  function platformFileLabel(entry) {
    if (entry.platformKey === "instagram") return "insta";
    if (entry.platformKey === "tiktok") return "tiktok";
    return "facebook";
  }

  function platformLabel(entry) {
    if (entry.platformKey === "instagram") return "Instagram";
    if (entry.platformKey === "tiktok") return "TikTok";
    if (entry.platformKey === "facebook") return "Facebook";
    return entry.platform || "Entry";
  }

  async function makeSamplePhoto(entry, index) {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 900;
    const ctx = canvas.getContext("2d");
    const blueCard = index % 2 === 0;
    ctx.fillStyle = blueCard ? "#2865E1" : "#091453";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = blueCard ? "#091453" : "#2865E1";
    ctx.fillRect(0, 0, canvas.width, 150);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 28px Outfit, Segoe UI, sans-serif";
    ctx.fillText("Sample entry", 48, 92);

    const logo = await loadImage(agentLogoSrc(entry.agent));
    if (logo) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(470, 190, 190, 190);
      ctx.drawImage(logo, 485, 205, 160, 160);
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 54px Outfit, Segoe UI, sans-serif";
    const lines = wrapCanvasText(ctx, entry.name, 620);
    lines.slice(0, 4).forEach((line, lineIndex) => {
      ctx.fillText(line, 48, 470 + lineIndex * 64);
    });
    ctx.font = "600 32px Outfit, Segoe UI, sans-serif";
    ctx.fillText(`Entry ${entry.entryNo}`, 48, 760);
    ctx.fillText(platformLabel(entry), 48, 810);
    ctx.font = "600 26px Outfit, Segoe UI, sans-serif";
    ctx.fillText(entry.agent || "", 48, 858);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    const name = `${entry.name} ${platformFileLabel(entry)} entry ${entry.entryNo}.png`;
    return {
      id: `sample-${entry.id}-${index}`,
      name,
      url: URL.createObjectURL(blob),
      parsed: parsePhotoName(name),
      sample: true,
    };
  }

  let sampleRun = 0;

  async function ensureSamplePhotos() {
    if (!state.entries.length || hasRealPhotos()) return;
    const run = ++sampleRun;
    clearSamplePhotos();
    els.loadStatus.textContent = "Creating sample photos from the CSV.";
    const created = [];
    for (let i = 0; i < state.entries.length; i += 1) {
      created.push(await makeSamplePhoto(state.entries[i], i));
      if (run !== sampleRun) {
        created.forEach((photo) => URL.revokeObjectURL(photo.url));
        return;
      }
    }
    state.photos = created;
    autoMatch();
    renderReview();
  }

  function addPhotos(fileList) {
    const incoming = Array.from(fileList || []).filter((file) => IMAGE_EXT.test(file.name) || String(file.type || "").startsWith("image/"));
    if (incoming.length) clearSamplePhotos();
    incoming.forEach((file) => {
      const parsed = parsePhotoName(file.name);
      state.photos.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(16).slice(2)}`,
        name: file.name,
        url: URL.createObjectURL(file),
        parsed,
      });
    });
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
    const hasData = state.entries.length > 0 || state.photos.length > 0;
    els.review.hidden = !hasData;
    if (!hasData) {
      els.loadStatus.textContent = "Waiting for the CSV and photos.";
      return;
    }

    const matched = matchedEntries();
    const unmatched = state.entries.length - matched.length;
    const sampleCount = state.photos.filter((photo) => photo.sample).length;
    els.sampleNote.hidden = sampleCount === 0;
    els.loadStatus.textContent = sampleCount
      ? `${state.entries.length} entries loaded, ${sampleCount} sample photos ready.`
      : `${state.entries.length} entries loaded, ${state.photos.length} photos loaded.`;
    const duplicates = duplicatePhotoNotes();
    renderAgentGallery();
    els.stats.innerHTML = [
      ["Entries", state.entries.length],
      ["Photos", state.photos.length],
      ["Matched", matched.length],
      ["Unmatched entries", unmatched],
      ["Unused photos", unusedPhotos().length],
      ["Duplicate photo names", duplicates.length],
    ].map(([label, value]) => `<div class="stat">${label}: ${value}</div>`).join("");

    const unused = unusedPhotos();
    els.entryList.innerHTML = state.entries.map((entry) => {
      const photo = photoById(state.assignments.get(entry.id));
      const options = [`<option value="">Unassigned</option>`]
        .concat(photo ? [`<option value="${photo.id}" selected>${escapeHtml(photo.name)}</option>`] : [])
        .concat(unused.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`))
        .join("");
      const logo = agentLogoSrc(entry.agent);
      return `<article class="entry-row ${photo ? "ok" : "missing"}">
        ${photo ? `<img src="${photo.url}" alt="">` : `<div class="thumb-fallback"></div>`}
        ${logo ? `<img class="agent-logo" src="${logo}" alt="${escapeHtml(entry.agent)}">` : `<div class="agent-logo-empty" title="${escapeHtml(entry.agent)}"></div>`}
        <div>
          <strong>${escapeHtml(entry.name)}</strong>
          <span>Entry ${escapeHtml(entry.entryNo)} · ${escapeHtml(entry.platform)} · ${escapeHtml(entry.agent)}</span>
        </div>
        <select data-entry="${entry.id}" aria-label="Photo for ${escapeHtml(entry.name)} entry ${escapeHtml(entry.entryNo)}">${options}</select>
      </article>`;
    }).join("") || `<p>Drop the CSV to see entries.</p>`;

    els.unusedList.innerHTML = unused.map((photo) => `<article class="unused-row">
      <img src="${photo.url}" alt="">
      <div>
        <strong>${escapeHtml(photo.name)}</strong>
        <span>${photo.parsed ? "No matching entry" : "Name not recognised"}</span>
      </div>
    </article>`).join("") || `<p>Every photo is matched.</p>`;

    const ready = matched.length > 0;
    els.practiceBtn.disabled = !ready || state.drawing;
    els.liveBtn.disabled = !ready || state.drawing || state.liveLocked;
    els.entryList.querySelectorAll("select").forEach((select) => {
      select.addEventListener("change", () => {
        const entryId = select.getAttribute("data-entry");
        const photoId = select.value;
        if (!photoId) state.assignments.delete(entryId);
        else {
          for (const [otherId, assigned] of state.assignments.entries()) {
            if (assigned === photoId) state.assignments.delete(otherId);
          }
          state.assignments.set(entryId, photoId);
        }
        renderReview();
      });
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
    }
    const images = list.filter((file) => file !== csv && (IMAGE_EXT.test(file.name) || String(file.type || "").startsWith("image/")));
    if (images.length) addPhotos(images);
    else if (!hasRealPhotos() && state.entries.length) await ensureSamplePhotos();
    else {
      autoMatch();
      renderReview();
    }
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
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

  function ensureAudio() {
    if (!state.audio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) state.audio = new Ctx();
    }
    if (state.audio && state.audio.state === "suspended") state.audio.resume();
  }

  function tick(slow) {
    if (state.muted || !state.audio) return;
    const now = state.audio.currentTime;
    const osc = state.audio.createOscillator();
    const gain = state.audio.createGain();
    osc.type = "triangle";
    osc.frequency.value = slow ? 420 : 680;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (slow ? 0.16 : 0.07));
    osc.connect(gain).connect(state.audio.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  const FADE_SPOTS = [
    { left: "3%", top: "16%" },
    { left: "76%", top: "14%" },
    { left: "6%", top: "62%" },
    { left: "74%", top: "64%" },
    { left: "38%", top: "8%" },
    { left: "40%", top: "72%" },
    { left: "18%", top: "38%" },
    { left: "68%", top: "40%" },
  ];

  function stopFades() {
    clearTimeout(state.fadeTimer);
    state.fadeTimer = 0;
    els.backdrop.innerHTML = "";
  }

  function nextFadePhoto(pool) {
    if (!state.fadeQueue.length) {
      state.fadeQueue = shuffle(pool);
    }
    return state.fadeQueue.shift();
  }

  function spawnFade(pool, slot) {
    if (!pool.length || els.stage.hidden) return;
    const entry = nextFadePhoto(pool);
    if (!entry) return;
    state.fadeShown.add(entry.id);
    const img = document.createElement("img");
    img.className = "fade-photo";
    img.src = entry.photo.url;
    img.alt = "";
    const spot = FADE_SPOTS[slot % FADE_SPOTS.length];
    img.style.left = spot.left;
    img.style.top = spot.top;
    els.backdrop.appendChild(img);
    requestAnimationFrame(() => img.classList.add("show"));
    setTimeout(() => img.classList.add("pulse"), 700);
    setTimeout(() => img.classList.remove("pulse"), 1200);
    setTimeout(() => img.classList.add("pulse"), 1600);
    setTimeout(() => {
      img.classList.remove("show", "pulse");
      setTimeout(() => img.remove(), 750);
    }, 2100);
  }

  function startFades(pool) {
    stopFades();
    state.fadeQueue = shuffle(pool);
    state.fadeShown = new Set();
    let slot = 0;
    const loop = () => {
      if (els.stage.hidden) return;
      const visible = els.backdrop.querySelectorAll(".fade-photo").length;
      if (visible < 2) spawnFade(pool, slot);
      slot += 1;
      if (visible < 1) spawnFade(pool, slot + 3);
      state.fadeTimer = setTimeout(loop, 780);
    };
    loop();
  }

  function showEntry(entry, index, total) {
    els.rollPhoto.src = entry.photo.url;
    els.rollName.textContent = entry.name;
    els.rollMeta.textContent = `Entry ${entry.entryNo} · ${entry.agent} · ${entry.platform}`;
    setAgentBadge(els.rollAgent, els.rollAgentName, entry.agent);
    els.rollProgress.textContent = `Entry ${index + 1} of ${total}`;
    els.rollCard.dataset.entryId = entry.id;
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
    els.winnerPhoto.src = entry.photo.url;
    els.winnerName.textContent = entry.name;
    els.winnerMeta.textContent = `Entry ${entry.entryNo} · ${entry.agent} · ${entry.platform}`;
    setAgentBadge(els.winnerAgent, els.winnerAgentName, entry.agent);
    const henryGraham = agentLogo(entry.agent)?.file === "henry-graham-estate-agents.jpg"
      || agentKey(entry.agent).includes("henry graham");
    els.winnerBonus.hidden = !henryGraham;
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
    ensureAudio();
    renderReview();

    els.setup.hidden = true;
    els.stage.hidden = false;
    els.modeBadge.hidden = !practice;
    els.exitBtn.hidden = false;
    els.titleBeat.hidden = false;
    els.rollCard.hidden = true;
    els.winnerCard.hidden = true;
    els.countdown.hidden = true;
    stopConfetti();
    startFades(pool);

    const winner = pool[randomIndex(pool.length)];
    const sequence = shuffle(pool.filter((entry) => entry.id !== winner.id));
    sequence.push(winner);

    els.titleCount.textContent = `${pool.length} entries in the draw`;
    await sleep(1800);
    els.countdown.hidden = false;
    for (const n of ["3", "2", "1"]) {
      els.countdown.textContent = n;
      tick(true);
      await sleep(850);
    }
    els.countdown.textContent = "Draw";
    await sleep(700);
    els.titleBeat.hidden = true;
    els.rollCard.hidden = false;

    const seen = new Set();
    for (let i = 0; i < sequence.length; i += 1) {
      showEntry(sequence[i], i, sequence.length);
      seen.add(sequence[i].id);
      const remaining = sequence.length - i;
      tick(remaining <= 14);
      const delay = rollDelay(i, sequence.length);
      if (remaining <= 6 && remaining > 1) await sleep(delay + 280);
      else await sleep(delay);
    }

    els.stage.dataset.rollSeen = String(seen.size);
    els.stage.dataset.rollTotal = String(sequence.length);
    await sleep(700);
    showWinner(winner);
    if (!practice) {
      state.liveLocked = true;
      els.exitBtn.hidden = true;
    }
    state.drawing = false;
    renderReview();
  }

  function leaveStage() {
    if (state.drawing) return;
    if (state.liveLocked && !state.practice) return;
    stopFades();
    stopConfetti();
    els.stage.hidden = true;
    els.setup.hidden = false;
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
  els.photoInput.addEventListener("change", () => {
    addPhotos(els.photoInput.files);
    els.photoInput.value = "";
  });
  els.folderInput.addEventListener("change", () => {
    addPhotos(els.folderInput.files);
    els.folderInput.value = "";
  });

  els.practiceBtn.addEventListener("click", () => runDraw(true));
  els.liveBtn.addEventListener("click", () => runDraw(false));
  els.exitBtn.addEventListener("click", leaveStage);
  els.muteBtn.addEventListener("click", () => {
    state.muted = !state.muted;
    els.muteBtn.textContent = state.muted ? "Sound off" : "Sound on";
  });
  window.addEventListener("resize", () => {
    if (!els.winnerCard.hidden) resizeConfetti();
  });

  const LAYOUT_KEY = "homesni-draw-layout";
  const layoutDefaults = { logoX: 11, logoY: 4, titleX: 0, titleY: 0 };
  const layout = { ...layoutDefaults };
  const adjustPanel = document.getElementById("adjustPanel");
  const adjustReadout = document.getElementById("adjustReadout");
  const centerGuide = document.getElementById("centerGuide");
  const brandCopy = document.querySelector(".brand-copy");
  let selectedMove = "logo";
  let drag = null;

  function loadLayout() {
    try {
      const saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) || "null");
      if (!saved) return;
      ["logoX", "logoY", "titleX", "titleY"].forEach((key) => {
        if (Number.isFinite(saved[key])) layout[key] = saved[key];
      });
    } catch (error) {
      localStorage.removeItem(LAYOUT_KEY);
    }
  }

  function applyLayout() {
    document.querySelectorAll(".logo").forEach((logo) => {
      logo.style.transform = `translate(${layout.logoX}px, ${layout.logoY}px)`;
    });
    brandCopy.style.transform = `translate(${layout.titleX}px, ${layout.titleY}px)`;
    els.titleBeat.style.transform = `translate(${layout.titleX}px, ${layout.titleY}px)`;
    adjustReadout.textContent = `Logo ${Math.round(layout.logoX)}, ${Math.round(layout.logoY)} · Title ${Math.round(layout.titleX)}, ${Math.round(layout.titleY)}`;
  }

  function setAdjusting(on) {
    document.body.classList.toggle("adjusting", on);
    adjustPanel.hidden = !on;
    centerGuide.hidden = !on;
    document.getElementById("adjustBtn").textContent = on ? "Adjusting layout" : "Adjust layout";
  }

  function moveTarget(el) {
    if (el.closest(".logo")) return "logo";
    if (el.closest(".brand-copy") || el.closest(".title-beat")) return "title";
    return "";
  }

  function markSelected(kind) {
    selectedMove = kind;
    document.querySelectorAll(".logo, .brand-copy, .title-beat").forEach((el) => el.classList.remove("is-selected"));
    if (kind === "logo") document.querySelectorAll(".logo").forEach((el) => el.classList.add("is-selected"));
    if (kind === "title") {
      brandCopy.classList.add("is-selected");
      els.titleBeat.classList.add("is-selected");
    }
  }

  document.getElementById("adjustBtn").addEventListener("click", () => {
    setAdjusting(adjustPanel.hidden);
    if (!adjustPanel.hidden) markSelected("logo");
  });
  document.getElementById("adjustDoneBtn").addEventListener("click", () => setAdjusting(false));
  document.getElementById("adjustSaveBtn").addEventListener("click", () => {
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
    adjustReadout.textContent = `Saved. Logo ${Math.round(layout.logoX)}, ${Math.round(layout.logoY)} · Title ${Math.round(layout.titleX)}, ${Math.round(layout.titleY)}`;
  });
  document.getElementById("adjustResetBtn").addEventListener("click", () => {
    layout.logoX = layoutDefaults.logoX;
    layout.logoY = layoutDefaults.logoY;
    layout.titleX = layoutDefaults.titleX;
    layout.titleY = layoutDefaults.titleY;
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
    applyLayout();
  });

  document.addEventListener("pointerdown", (event) => {
    if (!document.body.classList.contains("adjusting")) return;
    const kind = moveTarget(event.target);
    if (!kind) return;
    event.preventDefault();
    markSelected(kind);
    drag = {
      kind,
      startX: event.clientX,
      startY: event.clientY,
      originX: kind === "logo" ? layout.logoX : layout.titleX,
      originY: kind === "logo" ? layout.logoY : layout.titleY,
    };
  });
  document.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const x = drag.originX + event.clientX - drag.startX;
    const y = drag.originY + event.clientY - drag.startY;
    if (drag.kind === "logo") {
      layout.logoX = x;
      layout.logoY = y;
    } else {
      layout.titleX = x;
      layout.titleY = y;
    }
    applyLayout();
  });
  document.addEventListener("pointerup", () => { drag = null; });
  document.addEventListener("keydown", (event) => {
    if (!document.body.classList.contains("adjusting")) return;
    const step = event.shiftKey ? 10 : 1;
    const delta = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[event.key];
    if (!delta) return;
    event.preventDefault();
    if (selectedMove === "logo") {
      layout.logoX += delta[0];
      layout.logoY += delta[1];
    } else {
      layout.titleX += delta[0];
      layout.titleY += delta[1];
    }
    applyLayout();
  });

  loadLayout();
  applyLayout();

  window.__homesniDraw = {
    state,
    matchedEntries,
    parsePhotoName,
    entriesFromCsv,
    agentLogo,
    agentLogoSrc,
  };
})();
