#!/usr/bin/env node
"use strict";

/**
 * Synchronise et CHIFFRE (AES-256-GCM + PBKDF2-SHA256) tous les cours Web-to-Course
 * depuis upcreid/cours (local ou _cours_src en CI) vers :
 *   - data/cours.json                   (compteur public sans aucune fuite de titre/contenu)
 *   - static/cours/catalog.enc.json     (catalogue complet chiffré AES-256-GCM)
 *   - static/cours/<slug>/              (fichiers statiques + js/course-data.enc.json chiffré,
 *                                        aucun course-data.js en clair sur gh-pages)
 *
 * Usage:
 *   COURS_PASSCODE="mon-code" node scripts/sync-cours.js [source_dir]
 */

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repoRoot = path.resolve(__dirname, "..");
const srcDir = process.argv[2]
  ? path.resolve(process.argv[2])
  : process.env.COURS_DIR
    ? path.resolve(process.env.COURS_DIR)
    : "/home/creid/cours";

const passcode = process.env.COURS_PASSCODE || "";
const syncToken = (process.env.COURS_SYNC_TOKEN || "").trim();
const syncRepo = (process.env.COURS_SYNC_REPO || "upcreid/cours-state").trim();
const syncPath = (process.env.COURS_SYNC_PATH || "state.json").trim();
const outDataPath = path.join(repoRoot, "data", "cours.json");
const outStaticDir = path.join(repoRoot, "static", "cours");

const PBKDF2_ITERATIONS = 200000;

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function encryptUtf8(plaintext, secret) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(secret, salt, PBKDF2_ITERATIONS, 32, "sha256");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // WebCrypto AES-GCM expects ciphertext || authTag concatenated
  const combined = Buffer.concat([encrypted, authTag]);
  return {
    v: 1,
    alg: "AES-256-GCM",
    kdf: "PBKDF2-SHA256",
    iter: PBKDF2_ITERATIONS,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    ct: combined.toString("base64")
  };
}

function copyDirFiltered(src, dest, skipRelPaths) {
  fs.rmSync(dest, { recursive: true, force: true });
  ensureDir(dest);
  function walk(curSrc, curDest, relPrefix) {
    for (const entry of fs.readdirSync(curSrc, { withFileTypes: true })) {
      if (entry.name === ".git" || entry.name === ".DS_Store") continue;
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (skipRelPaths.has(rel)) continue;
      const s = path.join(curSrc, entry.name);
      const d = path.join(curDest, entry.name);
      if (entry.isDirectory()) {
        ensureDir(d);
        walk(s, d, rel);
      } else if (entry.isFile()) {
        fs.copyFileSync(s, d);
      }
    }
  }
  walk(src, dest, "");
}

function formatDuration(minutes) {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem === 0 ? `${h}h` : `${h}h ${String(rem).padStart(2, "0")}`;
}

function inferCategory(slug, title, explicitCategory) {
  if (explicitCategory && String(explicitCategory).trim()) {
    return String(explicitCategory).trim();
  }
  const s = `${slug} ${title}`.toLowerCase();
  if (/sre|cloud|aws|ebpf|cilium|k8s|kubernetes|devops|infra/.test(s)) return "SRE & Cloud";
  if (/basket|sport|tactique|nba|fiba/.test(s)) return "Basket";
  if (/poe2|path of exile|game|jeu|jeux/.test(s)) return "Jeux";
  if (/archi|bas-niveau|bas niveau|\bmit\b|\bsyst[eè]mes?\b/.test(s)) return "Architecture & Systèmes";
  if (/rust|csharp|c#|dotnet|\.net|algo|python|go|coding|langage/.test(s)) return "Coding & Langages";
  return "Autres";
}

function buildUnlockScript(orderedPostScripts) {
  return `(function () {
  "use strict";
  var STORAGE_KEY = "void_cours_passcode";
  var POST_SCRIPTS = ${JSON.stringify(orderedPostScripts)};

  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function decryptPayload(payload, passcode) {
    var enc = new TextEncoder();
    var baseKey = await crypto.subtle.importKey(
      "raw",
      enc.encode(passcode),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );
    var key = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: b64ToBytes(payload.salt),
        iterations: payload.iter,
        hash: "SHA-256"
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
    var plainBuf = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: b64ToBytes(payload.iv) },
      key,
      b64ToBytes(payload.ct)
    );
    return new TextDecoder().decode(plainBuf);
  }

  function loadScriptsSequential(list) {
    return list.reduce(function (p, src) {
      return p.then(function () {
        return new Promise(function (resolve, reject) {
          var s = document.createElement("script");
          s.src = src;
          s.onload = resolve;
          s.onerror = function () { reject(new Error("Failed to load " + src)); };
          document.body.appendChild(s);
        });
      });
    }, Promise.resolve());
  }

  function showGate(onSubmit, errorMsg) {
    var existing = document.getElementById("void-course-gate");
    if (existing) existing.remove();
    var overlay = document.createElement("div");
    overlay.id = "void-course-gate";
    overlay.style.cssText = "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:1.5rem;background:#0b0f14;color:#eef2f7;font-family:'Plus Jakarta Sans',system-ui,sans-serif;";
    overlay.innerHTML =
      '<div style="width:100%;max-width:420px;background:#121821;border:1px solid #232d3b;border-radius:8px;padding:1.75rem;box-shadow:0 20px 50px rgba(0,0,0,0.5);">' +
        '<div style="font-family:JetBrains Mono,monospace;font-size:12px;color:#39d353;letter-spacing:.08em;margin-bottom:.75rem;">LOCKED // AES-256-GCM VAULT</div>' +
        '<h1 style="margin:0 0 .5rem;font-size:1.35rem;font-weight:700;">Accès protégé</h1>' +
        '<p style="margin:0 0 1.25rem;font-size:.92rem;color:#8593a4;line-height:1.5;">Ce cours est chiffré côté client. Saisis ton code pour le déverrouiller pour cette session.</p>' +
        '<form id="void-gate-form" style="display:flex;flex-direction:column;gap:.75rem;">' +
          '<input id="void-gate-input" type="password" autocomplete="current-password" placeholder="Code d\\'accès…" required ' +
            'style="width:100%;box-sizing:border-box;padding:.7rem .85rem;border-radius:5px;border:1px solid #2d3a4b;background:#0b0f14;color:#eef2f7;font-size:.95rem;font-family:JetBrains Mono,monospace;">' +
          '<button type="submit" style="padding:.7rem 1rem;border:0;border-radius:5px;background:#39d353;color:#0b0f14;font-weight:700;font-size:.92rem;cursor:pointer;">Déverrouiller</button>' +
          '<div id="void-gate-err" style="min-height:1.2em;font-size:.82rem;color:#f87171;">' + (errorMsg || "") + '</div>' +
        '</form>' +
        '<div style="margin-top:1rem;padding-top:.85rem;border-top:1px solid #232d3b;display:flex;justify-content:space-between;font-size:.8rem;color:#8593a4;">' +
          '<a href="/cours/" style="color:#38bdf8;text-decoration:none;">← Retour au catalogue</a>' +
          '<span>PBKDF2 · 200k</span>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    var input = document.getElementById("void-gate-input");
    if (input) input.focus();
    document.getElementById("void-gate-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var val = input.value;
      var errEl = document.getElementById("void-gate-err");
      errEl.textContent = "Déchiffrement…";
      onSubmit(val, function (msg) {
        errEl.textContent = msg;
        input.select();
      });
    });
  }

  async function boot() {
    var resp = await fetch("js/course-data.enc.json", { cache: "no-store" });
    if (!resp.ok) throw new Error("Impossible de charger js/course-data.enc.json");
    var payload = await resp.json();

    async function unlockWith(passcode, onError) {
      try {
        var code = await decryptPayload(payload, passcode);
        try { sessionStorage.setItem(STORAGE_KEY, passcode); } catch (_) {}
        var gate = document.getElementById("void-course-gate");
        if (gate) gate.remove();
        // Hydrate cross-device progress into localStorage before booting course scripts
        try {
          if (!window.VoidCoursSync) {
            await loadScriptsSequential(["/js/cours-sync.js"]);
          }
          if (window.VoidCoursSync) {
            await window.VoidCoursSync.init(passcode, { showBadge: true });
          }
        } catch (_) {}
        var s = document.createElement("script");
        s.textContent = code;
        document.body.appendChild(s);
        await loadScriptsSequential(POST_SCRIPTS);
      } catch (e) {
        try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) {}
        if (onError) onError("Code invalide (déchiffrement refusé).");
        else showGate(unlockWith, "Code invalide ou session expirée.");
      }
    }

    var saved = "";
    try { saved = sessionStorage.getItem(STORAGE_KEY) || ""; } catch (_) {}
    if (saved) {
      await unlockWith(saved, null);
    } else {
      showGate(unlockWith, "");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
`;
}

if (!fs.existsSync(srcDir)) {
  console.warn(`[sync-cours] Dossier source introuvable (${srcDir}).`);
  if (!fs.existsSync(outDataPath)) {
    ensureDir(path.dirname(outDataPath));
    fs.writeFileSync(outDataPath, JSON.stringify({ encrypted: true, total_courses: 0 }, null, 2) + "\n");
  }
  process.exit(0);
}

if (!passcode) {
  console.error("[sync-cours] ERREUR : COURS_PASSCODE est requis pour chiffrer les cours en AES-256-GCM.");
  console.error("  Exemple local : COURS_PASSCODE='mon-code' node scripts/sync-cours.js /home/creid/cours");
  process.exit(1);
}

ensureDir(path.dirname(outDataPath));
fs.rmSync(outStaticDir, { recursive: true, force: true });
ensureDir(outStaticDir);

const courses = [];

for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
  const slug = entry.name;
  const coursePath = path.join(srcDir, slug);
  const indexHtmlPath = path.join(coursePath, "index.html");
  const dataJsPath = path.join(coursePath, "js", "course-data.js");

  if (!fs.existsSync(indexHtmlPath) || !fs.existsSync(dataJsPath)) continue;

  const htmlOrig = fs.readFileSync(indexHtmlPath, "utf8");
  const scriptMatches = [...htmlOrig.matchAll(/<script[^>]+src=["'](js\/[^"']+\.js)["'][^>]*><\/script>/g)];

  const dataScripts = [];
  const postScripts = [];
  let seenCourseData = false;

  for (const m of scriptMatches) {
    const rel = m[1];
    if (!seenCourseData) {
      if (rel === "js/app.js" || rel === "js/flow-stage.js" || rel === "js/interactive-kit.js" || rel === "js/visual-enhancer.js") {
        postScripts.push(rel);
      } else {
        dataScripts.push(rel);
        if (rel === "js/course-data.js") seenCourseData = true;
      }
    } else {
      postScripts.push(rel);
    }
  }
  if (!dataScripts.includes("js/course-data.js")) dataScripts.push("js/course-data.js");
  if (!postScripts.includes("js/app.js")) postScripts.push("js/app.js");

  // Évaluer les données du cours pour extraire la télémétrie exacte
  const sandbox = { window: {} };
  const combinedDataParts = [];
  try {
    for (const rel of dataScripts) {
      const full = path.join(coursePath, rel);
      if (fs.existsSync(full)) {
        const src = fs.readFileSync(full, "utf8");
        combinedDataParts.push(`/* ${rel} */\n${src}`);
        vm.runInNewContext(src, sandbox);
      }
    }
  } catch (err) {
    console.warn(`[sync-cours] Impossible de parser ${slug} : ${err.message}`);
    continue;
  }

  const c = sandbox.window.COURSE_DATA;
  if (!c || !Array.isArray(c.chapters)) continue;

  let subchapters = 0;
  let sections = 0;
  let questions = 0;
  let durationMinutes = 0;

  for (const ch of c.chapters) {
    for (const sub of ch.subchapters || []) {
      subchapters++;
      durationMinutes += Number(sub.durationMinutes) || 0;
      sections += (sub.sections || []).length;
      questions += ((sub.quiz && sub.quiz.questions) || []).length;
    }
  }

  // Copier le cours SANS les fichiers data JS en clair
  const skipSet = new Set(dataScripts);
  const destCourseDir = path.join(outStaticDir, slug);
  copyDirFiltered(coursePath, destCourseDir, skipSet);

  // Écrire js/course-data.enc.json (AES-256-GCM)
  const encCourseData = encryptUtf8(combinedDataParts.join("\n;\n"), passcode);
  fs.writeFileSync(
    path.join(destCourseDir, "js", "course-data.enc.json"),
    JSON.stringify(encCourseData),
    "utf8"
  );

  // Écrire js/course-unlock.js et réécrire index.html (sans titre sensible en clair + meta noindex)
  fs.writeFileSync(
    path.join(destCourseDir, "js", "course-unlock.js"),
    buildUnlockScript(postScripts),
    "utf8"
  );

  let htmlPatched = htmlOrig;
  // Ajouter noindex, nofollow
  if (!htmlPatched.includes("noindex")) {
    htmlPatched = htmlPatched.replace(/<head>/i, '<head>\n  <meta name="robots" content="noindex, nofollow">');
  }
  // Masquer le titre/description en clair dans le <head>
  htmlPatched = htmlPatched.replace(/<title>[\s\S]*?<\/title>/i, "<title>Cours protégé · /void !</title>");
  htmlPatched = htmlPatched.replace(/<meta\s+name="description"[^>]*>/i, '<meta name="description" content="Cours chiffré AES-256-GCM.">');
  // Retirer tous les <script src="js/..."> et les remplacer par js/course-unlock.js
  for (const m of scriptMatches) {
    htmlPatched = htmlPatched.replace(m[0], "");
  }
  htmlPatched = htmlPatched.replace(/<\/body>/i, '  <script src="js/course-unlock.js"></script>\n</body>');
  fs.writeFileSync(path.join(destCourseDir, "index.html"), htmlPatched, "utf8");

  courses.push({
    slug,
    id: c.id || slug,
    title: c.title || slug,
    subtitle: c.subtitle || "",
    category: inferCategory(slug, c.title || "", c.category),
    level: c.level || "",
    language: c.language || "fr",
    updated_at: c.updatedAt || "",
    chapters: c.chapters.length,
    subchapters,
    sections,
    questions,
    duration_minutes: durationMinutes,
    duration_label: formatDuration(durationMinutes),
    url: `/cours/${slug}/`,
    hero_image: c.heroImage ? `/cours/${slug}/${c.heroImage}` : "",
    has_labs: fs.existsSync(path.join(coursePath, "labs"))
  });
}

if (courses.length === 0 && process.env.CI) {
  console.error(`[sync-cours] ERREUR : 0 cours trouvé dans ${srcDir}. Vérifie COURS_REPO_TOKEN et le checkout de upcreid/cours.`);
  process.exit(1);
}

courses.sort((a, b) => {
  if (a.updated_at !== b.updated_at) return (b.updated_at || "").localeCompare(a.updated_at || "");
  return a.title.localeCompare(b.title);
});

const fullCatalog = {
  total_courses: courses.length,
  total_minutes: courses.reduce((acc, x) => acc + x.duration_minutes, 0),
  total_questions: courses.reduce((acc, x) => acc + x.questions, 0),
  courses
};

// Écrire le catalogue chiffré dans static/cours/catalog.enc.json
const encCatalog = encryptUtf8(JSON.stringify(fullCatalog), passcode);
fs.writeFileSync(path.join(outStaticDir, "catalog.enc.json"), JSON.stringify(encCatalog), "utf8");

// Écrire la configuration de synchronisation chiffrée (GitHub repo privé) dans static/cours/sync.enc.json
if (syncToken) {
  const encSync = encryptUtf8(
    JSON.stringify({ repo: syncRepo, path: syncPath, token: syncToken }),
    passcode
  );
  fs.writeFileSync(path.join(outStaticDir, "sync.enc.json"), JSON.stringify(encSync), "utf8");
} else {
  fs.writeFileSync(path.join(outStaticDir, "sync.enc.json"), JSON.stringify({ disabled: true }), "utf8");
  console.warn("[sync-cours] COURS_SYNC_TOKEN absent — sync multi-appareils désactivée pour ce build.");
}

// Écrire uniquement le compteur anonyme dans data/cours.json (zéro fuite dans Zola)
fs.writeFileSync(
  outDataPath,
  JSON.stringify({ encrypted: true, total_courses: courses.length }, null, 2) + "\n",
  "utf8"
);

console.log(
  `[sync-cours] ${courses.length} cours chiffrés (AES-256-GCM) → static/cours/ et data/cours.json` +
    (syncToken ? ` (sync → ${syncRepo}/${syncPath})` : " (sync désactivée)")
);
