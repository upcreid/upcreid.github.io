(function () {
  "use strict";
  var STORAGE_KEY = "void_cours_passcode";
  var POST_SCRIPTS = ["js/varashta-build-data.js","js/varashta-build-widgets.js","js/flow-stage.js","js/interactive-kit.js","js/app.js"];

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
          '<input id="void-gate-input" type="password" autocomplete="current-password" placeholder="Code d\'accès…" required ' +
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
