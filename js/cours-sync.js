/* ==========================================================================
   /void ! — Cross-Device Course Progress Sync (GitHub Private Repo)
   Decrypts /cours/sync.enc.json using the session AES-256-GCM passcode,
   hydrates localStorage before course boot, and auto-pushes local changes
   (quizzes, visited lessons, notebook, drills, prefs) to upcreid/cours-state.
   ========================================================================== */
(function (global) {
  "use strict";

  var SYNC_CONFIG_URL = "/cours/sync.enc.json";
  var KEY_RE = /^web_to_course[a-z0-9_]*::/;
  var PUSH_DEBOUNCE_MS = 1500;
  var INIT_TIMEOUT_MS = 6000;
  var MAX_CONFLICT_RETRIES = 2;

  var origSetItem = Storage.prototype.setItem;
  var origRemoveItem = Storage.prototype.removeItem;

  var config = null;          // { repo, path, token }
  var remoteSha = null;       // GitHub blob SHA of state.json
  var lastSyncedJson = null;  // Canonical JSON of keys last known on remote
  var dirtyKeys = {};         // Keys modified locally since last push
  var isApplyingRemote = false;
  var hookInstalled = false;
  var pushTimer = null;
  var pushInFlight = null;
  var pendingPushAfterFlight = false;
  var listeners = [];
  var statusState = { status: "idle", message: "", updatedAt: null };
  var badgeEl = null;

  function isTrackedKey(key) {
    return typeof key === "string" && KEY_RE.test(key);
  }

  function b64ToBytes(b64) {
    var clean = String(b64 || "").replace(/\s+/g, "");
    var bin = atob(clean);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function bytesToB64(bytes) {
    var chunkSize = 0x8000;
    var parts = [];
    for (var i = 0; i < bytes.length; i += chunkSize) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return btoa(parts.join(""));
  }

  function utf8ToB64(str) {
    return bytesToB64(new TextEncoder().encode(str));
  }

  function b64ToUtf8(b64) {
    return new TextDecoder("utf-8").decode(b64ToBytes(b64));
  }

  async function decryptJson(payload, passcode) {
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
    return JSON.parse(new TextDecoder("utf-8").decode(plainBuf));
  }

  function emitStatus(status, message, updatedAt) {
    statusState = {
      status: status,
      message: message || "",
      updatedAt: updatedAt || statusState.updatedAt
    };
    updateBadge();
    listeners.forEach(function (fn) {
      try { fn(statusState); } catch (_) {}
    });
  }

  function stableStringify(obj) {
    if (obj === null || typeof obj !== "object") return JSON.stringify(obj);
    if (Array.isArray(obj)) return "[" + obj.map(stableStringify).join(",") + "]";
    var keys = Object.keys(obj).sort();
    return "{" + keys.map(function (k) {
      return JSON.stringify(k) + ":" + stableStringify(obj[k]);
    }).join(",") + "}";
  }

  function collectLocalKeys() {
    var out = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!isTrackedKey(k)) continue;
        var raw = localStorage.getItem(k);
        if (raw == null) continue;
        try {
          out[k] = JSON.parse(raw);
        } catch (_) {
          // Ignore malformed values
        }
      }
    } catch (_) {}
    return out;
  }

  function applyKeysToLocal(keysMap) {
    isApplyingRemote = true;
    try {
      Object.keys(keysMap).forEach(function (k) {
        if (!isTrackedKey(k)) return;
        origSetItem.call(localStorage, k, JSON.stringify(keysMap[k]));
      });
    } catch (_) {
    } finally {
      isApplyingRemote = false;
    }
  }

  function mergeCourseState(localVal, remoteVal, localIsAuthoritative) {
    if (!localVal) return remoteVal;
    if (!remoteVal) return localVal;

    // Respect an intentional local reset (user clicked Reset Progress during this session)
    if (
      localIsAuthoritative &&
      Array.isArray(localVal.visited) &&
      localVal.visited.length === 0 &&
      localVal.quizResults &&
      Object.keys(localVal.quizResults).length === 0 &&
      localVal.lastSubchapterId === null
    ) {
      return localVal;
    }

    // Union of visited subchapters (preserving order)
    var visitedSet = {};
    var visited = [];
    (Array.isArray(remoteVal.visited) ? remoteVal.visited : []).forEach(function (id) {
      if (!visitedSet[id]) { visitedSet[id] = true; visited.push(id); }
    });
    (Array.isArray(localVal.visited) ? localVal.visited : []).forEach(function (id) {
      if (!visitedSet[id]) { visitedSet[id] = true; visited.push(id); }
    });

    // Lossless merge of quizResults: keep bestScore, max percent, passed OR, max attempts
    var quizResults = {};
    var rQuiz = remoteVal.quizResults && typeof remoteVal.quizResults === "object" ? remoteVal.quizResults : {};
    var lQuiz = localVal.quizResults && typeof localVal.quizResults === "object" ? localVal.quizResults : {};
    var allSubIds = {};
    Object.keys(rQuiz).forEach(function (id) { allSubIds[id] = true; });
    Object.keys(lQuiz).forEach(function (id) { allSubIds[id] = true; });

    Object.keys(allSubIds).forEach(function (subId) {
      var r = rQuiz[subId];
      var l = lQuiz[subId];
      if (!r) { quizResults[subId] = l; return; }
      if (!l) { quizResults[subId] = r; return; }
      quizResults[subId] = {
        bestScore: Math.max(Number(r.bestScore) || 0, Number(l.bestScore) || 0),
        total: Math.max(Number(r.total) || 0, Number(l.total) || 0),
        percent: Math.max(Number(r.percent) || 0, Number(l.percent) || 0),
        passed: Boolean(r.passed || l.passed),
        attempts: Math.max(Number(r.attempts) || 0, Number(l.attempts) || 0)
      };
    });

    var lastSubchapterId;
    if (localIsAuthoritative) {
      lastSubchapterId = localVal.lastSubchapterId || remoteVal.lastSubchapterId || null;
    } else {
      lastSubchapterId = remoteVal.lastSubchapterId || localVal.lastSubchapterId || null;
    }

    return {
      lastSubchapterId: lastSubchapterId,
      visited: visited,
      quizResults: quizResults,
      theme: localVal.theme || remoteVal.theme || "dark"
    };
  }

  function mergeNotebookState(localVal, remoteVal, localIsAuthoritative) {
    if (!localVal) return remoteVal;
    if (!remoteVal) return localVal;
    // If edited on this device in this session, local edits (including deletions) win
    if (localIsAuthoritative) return localVal;

    var bookmarks = Object.assign({}, remoteVal.bookmarks || {}, localVal.bookmarks || {});
    var notes = Object.assign({}, remoteVal.notes || {});
    var lNotes = localVal.notes || {};
    Object.keys(lNotes).forEach(function (secId) {
      var rNote = notes[secId];
      var lNote = lNotes[secId];
      if (!rNote || (lNote && (lNote.updatedAt || 0) >= (rNote.updatedAt || 0))) {
        notes[secId] = lNote;
      }
    });
    return { bookmarks: bookmarks, notes: notes };
  }

  function mergeDrillsState(localVal, remoteVal, localIsAuthoritative) {
    if (!localVal) return remoteVal;
    if (!remoteVal) return localVal;
    if (
      localIsAuthoritative &&
      localVal.completed &&
      Object.keys(localVal.completed).length === 0
    ) {
      return localVal;
    }
    var completed = Object.assign({}, remoteVal.completed || {}, localVal.completed || {});
    return Object.assign({}, remoteVal, localVal, { completed: completed });
  }

  function mergeSingleKey(key, localVal, remoteVal, localIsAuthoritative) {
    if (key.indexOf("web_to_course::") === 0) {
      return mergeCourseState(localVal, remoteVal, localIsAuthoritative);
    }
    if (key.indexOf("web_to_course_notebook::") === 0) {
      return mergeNotebookState(localVal, remoteVal, localIsAuthoritative);
    }
    if (key.indexOf("web_to_course_drills::") === 0) {
      return mergeDrillsState(localVal, remoteVal, localIsAuthoritative);
    }
    // Prefs or any future key: prefer local when present
    return localVal !== undefined ? localVal : remoteVal;
  }

  function mergeMaps(localMap, remoteMap, authoritativeSet) {
    var merged = {};
    var allKeys = {};
    Object.keys(remoteMap || {}).forEach(function (k) { allKeys[k] = true; });
    Object.keys(localMap || {}).forEach(function (k) { allKeys[k] = true; });

    Object.keys(allKeys).sort().forEach(function (k) {
      if (!isTrackedKey(k)) return;
      var isAuth = Boolean(authoritativeSet && authoritativeSet[k]);
      merged[k] = mergeSingleKey(k, localMap[k], remoteMap[k], isAuth);
    });
    return merged;
  }

  function apiBaseUrl() {
    var pathEncoded = config.path.split("/").map(encodeURIComponent).join("/");
    return "https://api.github.com/repos/" + config.repo + "/contents/" + pathEncoded;
  }

  function apiHeaders(isJsonBody) {
    var h = {
      "Authorization": "Bearer " + config.token,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (isJsonBody) h["Content-Type"] = "application/json";
    return h;
  }

  async function fetchRemoteState() {
    var url = apiBaseUrl() + "?_t=" + Date.now();
    var resp = await fetch(url, {
      method: "GET",
      headers: apiHeaders(false),
      cache: "no-store"
    });
    if (resp.status === 404) {
      return { sha: null, keys: {}, updatedAt: null };
    }
    if (!resp.ok) {
      throw new Error("GitHub GET " + resp.status);
    }
    var data = await resp.json();
    var text = b64ToUtf8(data.content || "");
    var parsed = {};
    try {
      parsed = JSON.parse(text);
    } catch (_) {
      parsed = {};
    }
    var keys = parsed && typeof parsed.keys === "object" && parsed.keys ? parsed.keys : {};
    return {
      sha: data.sha || null,
      keys: keys,
      updatedAt: parsed.updatedAt || null
    };
  }

  async function putRemoteState(keysMap, sha, useKeepalive) {
    var nowIso = new Date().toISOString();
    var doc = {
      version: 1,
      updatedAt: nowIso,
      keys: keysMap
    };
    var contentStr = JSON.stringify(doc, null, 2) + "\n";
    var bodyObj = {
      message: "sync: " + nowIso,
      content: utf8ToB64(contentStr)
    };
    if (sha) bodyObj.sha = sha;
    var bodyStr = JSON.stringify(bodyObj);

    var fetchOpts = {
      method: "PUT",
      headers: apiHeaders(true),
      body: bodyStr
    };
    // keepalive has a ~64 KiB payload limit in browsers
    if (useKeepalive && bodyStr.length < 58000) {
      fetchOpts.keepalive = true;
    }

    var resp = await fetch(apiBaseUrl(), fetchOpts);
    if (resp.status === 409 || resp.status === 422) {
      var conflictErr = new Error("GitHub conflict " + resp.status);
      conflictErr.isConflict = true;
      throw conflictErr;
    }
    if (!resp.ok) {
      throw new Error("GitHub PUT " + resp.status);
    }
    var result = await resp.json();
    return {
      sha: result && result.content ? result.content.sha : null,
      updatedAt: nowIso
    };
  }

  async function pushNow(useKeepalive) {
    if (!config) return;
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
    }
    if (pushInFlight) {
      pendingPushAfterFlight = true;
      return pushInFlight;
    }

    pushInFlight = (async function () {
      var authSnapshot = Object.assign({}, dirtyKeys);
      var localMap = collectLocalKeys();
      emitStatus("syncing", "Sauvegarde…");

      for (var attempt = 0; attempt <= MAX_CONFLICT_RETRIES; attempt++) {
        try {
          var targetKeys = localMap;
          var targetSha = remoteSha;

          // On conflict retry or when SHA is unknown, fetch remote first and merge
          if (attempt > 0 || !targetSha) {
            var remote = await fetchRemoteState();
            targetSha = remote.sha;
            targetKeys = mergeMaps(localMap, remote.keys, authSnapshot);
            applyKeysToLocal(targetKeys);
          }

          var canonical = stableStringify(targetKeys);
          if (canonical === lastSyncedJson && targetSha) {
            dirtyKeys = {};
            emitStatus("synced", "Synchronisé");
            return;
          }

          var res = await putRemoteState(targetKeys, targetSha, useKeepalive);
          remoteSha = res.sha || targetSha;
          lastSyncedJson = canonical;
          // Clear only keys included in this snapshot
          Object.keys(authSnapshot).forEach(function (k) {
            if (dirtyKeys[k] === authSnapshot[k]) delete dirtyKeys[k];
          });
          emitStatus("synced", "Synchronisé", res.updatedAt);
          return;
        } catch (err) {
          if (err && err.isConflict && attempt < MAX_CONFLICT_RETRIES) {
            continue;
          }
          emitStatus("error", "Hors-ligne (" + (err && err.message ? err.message : "sync error") + ")");
          return;
        }
      }
    })();

    try {
      await pushInFlight;
    } finally {
      pushInFlight = null;
      if (pendingPushAfterFlight) {
        pendingPushAfterFlight = false;
        schedulePush();
      }
    }
  }

  function schedulePush() {
    if (!config) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
      pushTimer = null;
      pushNow(false);
    }, PUSH_DEBOUNCE_MS);
  }

  function installStorageHook() {
    if (hookInstalled) return;
    hookInstalled = true;

    Storage.prototype.setItem = function (key, value) {
      origSetItem.call(this, key, value);
      if (this === localStorage && !isApplyingRemote && isTrackedKey(key)) {
        dirtyKeys[key] = Date.now();
        schedulePush();
      }
    };

    Storage.prototype.removeItem = function (key) {
      origRemoveItem.call(this, key);
      if (this === localStorage && !isApplyingRemote && isTrackedKey(key)) {
        dirtyKeys[key] = Date.now();
        schedulePush();
      }
    };

    function flushIfDirty() {
      if (config && (pushTimer || Object.keys(dirtyKeys).length > 0)) {
        pushNow(true);
      }
    }

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") flushIfDirty();
    });
    window.addEventListener("pagehide", flushIfDirty);
    window.addEventListener("online", function () {
      if (config) {
        if (Object.keys(dirtyKeys).length > 0) pushNow(false);
        else pullAndMerge();
      }
    });
  }

  function mountBadge() {
    if (badgeEl || !document.body) return;
    badgeEl = document.createElement("button");
    badgeEl.id = "void-sync-badge";
    badgeEl.type = "button";
    badgeEl.title = "Statut de synchronisation de la progression (cliquer pour synchroniser)";
    badgeEl.style.cssText =
      "position:fixed;right:14px;bottom:14px;z-index:9000;display:inline-flex;align-items:center;gap:6px;" +
      "padding:5px 10px;border-radius:999px;border:1px solid rgba(148,163,184,.28);" +
      "background:rgba(15,20,27,.88);color:#c9d3df;backdrop-filter:blur(6px);" +
      "font:500 11px/1 'JetBrains Mono',ui-monospace,monospace;cursor:pointer;" +
      "opacity:.72;transition:opacity .2s,border-color .2s;box-shadow:0 4px 14px rgba(0,0,0,.28);";
    badgeEl.addEventListener("mouseenter", function () { badgeEl.style.opacity = "1"; });
    badgeEl.addEventListener("mouseleave", function () {
      if (statusState.status === "synced") badgeEl.style.opacity = ".68";
    });
    badgeEl.addEventListener("click", function () {
      if (!config) return;
      if (Object.keys(dirtyKeys).length > 0) pushNow(false);
      else pullAndMerge();
    });
    document.body.appendChild(badgeEl);
    updateBadge();
  }

  function updateBadge() {
    if (!badgeEl) return;
    var dotColor = "#8593a4";
    var label = "Sync";
    if (statusState.status === "syncing") {
      dotColor = "#38bdf8";
      label = "Sync…";
      badgeEl.style.opacity = "1";
    } else if (statusState.status === "synced") {
      dotColor = "#39d353";
      label = "Synced";
      badgeEl.style.opacity = ".68";
    } else if (statusState.status === "error") {
      dotColor = "#f87171";
      label = "Sync offline ↻";
      badgeEl.style.opacity = "1";
    } else if (statusState.status === "disabled") {
      badgeEl.style.display = "none";
      return;
    }
    badgeEl.style.display = "inline-flex";
    badgeEl.innerHTML =
      '<span style="width:7px;height:7px;border-radius:50%;background:' + dotColor + ';display:inline-block;"></span>' +
      '<span>' + label + '</span>';
  }

  async function pullAndMerge() {
    if (!config) return { enabled: false };
    emitStatus("syncing", "Synchronisation…");
    try {
      var remote = await fetchRemoteState();
      remoteSha = remote.sha;
      var localMap = collectLocalKeys();
      var merged = mergeMaps(localMap, remote.keys, {});

      applyKeysToLocal(merged);

      var remoteCanonical = stableStringify(remote.keys);
      var mergedCanonical = stableStringify(merged);
      lastSyncedJson = remoteCanonical;

      // If local device had progress not yet on remote, push merged state right away
      if (mergedCanonical !== remoteCanonical && Object.keys(merged).length > 0) {
        var res = await putRemoteState(merged, remoteSha, false);
        remoteSha = res.sha || remoteSha;
        lastSyncedJson = mergedCanonical;
        emitStatus("synced", "Synchronisé", res.updatedAt);
      } else {
        emitStatus("synced", "Synchronisé", remote.updatedAt);
      }
      return { enabled: true, keys: merged, repo: config.repo };
    } catch (err) {
      emitStatus("error", "Hors-ligne (" + (err && err.message ? err.message : "sync error") + ")");
      return { enabled: true, error: err };
    }
  }

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise(function (resolve) {
        setTimeout(function () { resolve({ timedOut: true }); }, ms);
      })
    ]);
  }

  async function init(passcode, options) {
    var opts = options || {};
    if (opts.showBadge) mountBadge();
    if (!passcode) return { enabled: false };

    try {
      var resp = await fetch(SYNC_CONFIG_URL + "?_t=" + Date.now(), { cache: "no-store" });
      if (!resp.ok) {
        emitStatus("disabled", "Sync désactivée");
        return { enabled: false };
      }
      var payload = await resp.json();
      if (!payload || payload.disabled || !payload.ct) {
        emitStatus("disabled", "Sync désactivée");
        return { enabled: false };
      }
      var decrypted = await decryptJson(payload, passcode);
      if (!decrypted || !decrypted.token || !decrypted.repo) {
        emitStatus("disabled", "Config sync invalide");
        return { enabled: false };
      }
      config = {
        repo: decrypted.repo,
        path: decrypted.path || "state.json",
        token: decrypted.token
      };
    } catch (err) {
      emitStatus("error", "Échec déchiffrement sync");
      return { enabled: false, error: err };
    }

    installStorageHook();
    var timeoutMs = typeof opts.timeoutMs === "number" ? opts.timeoutMs : INIT_TIMEOUT_MS;
    var res = timeoutMs > 0 ? await withTimeout(pullAndMerge(), timeoutMs) : await pullAndMerge();
    if (res && res.timedOut) {
      emitStatus("syncing", "Sync en arrière-plan…");
    }
    return { enabled: true, repo: config.repo, result: res };
  }

  function getCourseProgress(courseId, totalSubchapters) {
    try {
      var raw = localStorage.getItem("web_to_course::" + courseId);
      if (!raw) return null;
      var st = JSON.parse(raw);
      var quizResults = st && st.quizResults && typeof st.quizResults === "object" ? st.quizResults : {};
      var passed = 0;
      Object.keys(quizResults).forEach(function (subId) {
        if (quizResults[subId] && quizResults[subId].passed) passed++;
      });
      var visited = Array.isArray(st && st.visited) ? st.visited.length : 0;
      var total = Number(totalSubchapters) || 0;
      var percent = total > 0 ? Math.min(100, Math.round((passed / total) * 100)) : 0;
      return {
        passed: passed,
        visited: visited,
        total: total,
        percent: percent,
        lastSubchapterId: st.lastSubchapterId || null
      };
    } catch (_) {
      return null;
    }
  }

  global.VoidCoursSync = {
    init: init,
    syncNow: pullAndMerge,
    pushNow: function () { return pushNow(false); },
    onStatus: function (fn) {
      if (typeof fn === "function") {
        listeners.push(fn);
        fn(statusState);
      }
    },
    getStatus: function () { return statusState; },
    getCourseProgress: getCourseProgress,
    // Exposed for unit testing
    _internals: {
      isTrackedKey: isTrackedKey,
      utf8ToB64: utf8ToB64,
      b64ToUtf8: b64ToUtf8,
      mergeMaps: mergeMaps,
      stableStringify: stableStringify
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
