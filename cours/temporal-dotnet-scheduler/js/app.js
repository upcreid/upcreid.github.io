/* ==========================================================================
   Web-to-Course SPA Engine — 100 % hors-ligne (file://)
   Navigation hash, fil d'Ariane dynamique, sommaire local, quiz & localStorage
   ========================================================================== */

(function () {
  "use strict";

  var COURSE = window.COURSE_DATA;
  if (!COURSE || !Array.isArray(COURSE.chapters)) {
    var mainErr = document.getElementById("main-content");
    if (mainErr) {
      mainErr.innerHTML =
        '<div class="callout callout--warning"><div class="callout-title">Données introuvables</div><p>Le fichier <code>js/course-data.js</code> n\'a pas pu être chargé.</p></div>';
    }
    return;
  }

  var STORAGE_KEY = "web_to_course::" + COURSE.id;
  var PASSING_SCORE = COURSE.passingScorePercent || 70;

  // Indexation & calcul dynamique des durées
  var flatSubchapters = [];
  var chapterById = {};
  var subchapterById = {};
  var chapterBySubId = {};
  var totalQuestions = 0;

  COURSE.chapters.forEach(function (ch) {
    var chDuration = 0;
    ch.subchapters.forEach(function (sub) {
      chDuration += Number(sub.durationMinutes) || 0;
      flatSubchapters.push(sub);
      subchapterById[sub.id] = sub;
      chapterBySubId[sub.id] = ch;
      if (sub.quiz && Array.isArray(sub.quiz.questions)) {
        totalQuestions += sub.quiz.questions.length;
      }
    });
    ch.durationMinutes = chDuration;
    chapterById[ch.id] = ch;
  });

  COURSE.totalDurationMinutes = COURSE.chapters.reduce(function (acc, ch) {
    return acc + ch.durationMinutes;
  }, 0);

  // État persistant (localStorage protégé par try/catch)
  function getDefaultTheme() {
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          lastSubchapterId: parsed.lastSubchapterId || null,
          visited: Array.isArray(parsed.visited) ? parsed.visited : [],
          quizResults: parsed.quizResults && typeof parsed.quizResults === "object" ? parsed.quizResults : {},
          theme: parsed.theme === "dark" || parsed.theme === "light" ? parsed.theme : getDefaultTheme()
        };
      }
    } catch (e) {}
    return {
      lastSubchapterId: null,
      visited: [],
      quizResults: {},
      theme: getDefaultTheme()
    };
  }

  var state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  // Utilitaires
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDuration(minutes) {
    var m = Math.round(Number(minutes) || 0);
    if (m < 60) return m + " min";
    var h = Math.floor(m / 60);
    var rem = m % 60;
    return rem === 0 ? h + " h" : h + "h " + (rem < 10 ? "0" + rem : rem);
  }

  function clockIconSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
  }

  function sunIconSvg() {
    return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  }

  function moonIconSvg() {
    return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  }

  var ICON_PATHS = {
    sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    armour: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v8"/><path d="M8 12h8"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    spirit: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="m4.93 4.93 2.83 2.83"/><path d="m16.24 16.24 2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    server: '<rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    keypoint: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    example: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    analogy: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    warning: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
  };

  function iconSvg(name, size) {
    var path = ICON_PATHS[name];
    if (!path) return "";
    var s = size || 15;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
  }

  function enhanceCalloutIcons(root) {
    var map = [
      [".callout--key-point", "keypoint"],
      [".callout--example", "example"],
      [".callout--analogy", "analogy"],
      [".callout--warning", "warning"]
    ];
    map.forEach(function (pair) {
      root.querySelectorAll(pair[0] + " .callout-title").forEach(function (el) {
        if (el.querySelector(".callout-icon")) return;
        el.insertAdjacentHTML("afterbegin", '<span class="callout-icon">' + iconSvg(pair[1], 14) + "</span>");
      });
    });
  }

  // Lightbox modale pour les illustrations
  var lightboxEl = null;
  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;
    lightboxEl = document.createElement("div");
    lightboxEl.className = "lightbox-overlay";
    lightboxEl.setAttribute("role", "dialog");
    lightboxEl.setAttribute("aria-modal", "true");
    lightboxEl.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="Fermer">×</button>' +
      '<img class="lightbox-img" src="" alt="">' +
      '<div class="lightbox-caption"></div>';
    document.body.appendChild(lightboxEl);
    function closeLb() {
      lightboxEl.classList.remove("is-open");
    }
    lightboxEl.querySelector(".lightbox-close").addEventListener("click", closeLb);
    lightboxEl.addEventListener("click", function (e) {
      if (e.target === lightboxEl) closeLb();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && lightboxEl.classList.contains("is-open")) closeLb();
    });
    return lightboxEl;
  }

  function bindLightbox(root) {
    root.querySelectorAll(".course-figure img, .hero-banner img").forEach(function (img) {
      if (img.dataset.lbBound) return;
      img.dataset.lbBound = "1";
      img.addEventListener("click", function () {
        var lb = ensureLightbox();
        lb.querySelector(".lightbox-img").src = img.src;
        lb.querySelector(".lightbox-img").alt = img.alt || "";
        var fig = img.closest("figure");
        var cap = fig && fig.querySelector("figcaption")
          ? fig.querySelector("figcaption").textContent.replace(/Cliquer pour agrandir/i, "").trim()
          : (img.alt || "");
        lb.querySelector(".lightbox-caption").textContent = cap;
        lb.classList.add("is-open");
      });
    });
  }

  // Mini-simulateur interactif : Temporal RetryPolicy & Backoff Exponentiel
  function enhanceWidgets(root) {
    root.querySelectorAll('[data-widget="temporal-retry-sim"]').forEach(function (box) {
      if (box.dataset.ready) return;
      box.dataset.ready = "1";
      box.innerHTML =
        '<div class="sim-header"><h4 class="sim-title">Simulateur Temporal : RetryPolicy &amp; Backoff exponentiel</h4><span class="sim-badge">Interactif</span></div>' +
        '<div class="sim-grid">' +
        '<div class="sim-control"><label>InitialInterval (s) <output data-out="init">2 s</output></label><input type="range" data-in="init" min="1" max="30" step="1" value="2"></div>' +
        '<div class="sim-control"><label>BackoffCoefficient <output data-out="coef">2.0×</output></label><input type="range" data-in="coef" min="1" max="4" step="0.5" value="2"></div>' +
        '<div class="sim-control"><label>MaximumInterval (s) <output data-out="maxInt">60 s</output></label><input type="range" data-in="maxInt" min="5" max="300" step="5" value="60"></div>' +
        '<div class="sim-control"><label>MaximumAttempts <output data-out="attempts">6 essais</output></label><input type="range" data-in="attempts" min="1" max="10" step="1" value="6"></div>' +
        '</div>' +
        '<div class="sim-results">' +
        '<div><span class="sim-stat-label">Nombre de retries après l\'échec initial</span><span class="sim-stat-value" data-res="retries">5</span></div>' +
        '<div><span class="sim-stat-label">Temps cumulé d\'attente (backoff)</span><span class="sim-stat-value sim-stat-value--accent" data-res="totalWait">62 s</span></div>' +
        '<div><span class="sim-stat-label">Plafond atteint à l\'essai</span><span class="sim-stat-value" data-res="capAt">—</span></div>' +
        '</div>' +
        '<p class="sim-note" data-res="timeline" style="font-family:var(--font-mono);font-size:0.85rem;"></p>' +
        '<p class="sim-note" data-res="note"></p>';

      function fmtSec(sec) {
        if (sec < 60) return sec.toFixed(sec % 1 === 0 ? 0 : 1) + " s";
        var m = Math.floor(sec / 60);
        var rem = Math.round(sec % 60);
        return rem === 0 ? m + " min" : m + " min " + rem + " s";
      }

      function update() {
        var init = Number(box.querySelector('[data-in="init"]').value);
        var coef = Number(box.querySelector('[data-in="coef"]').value);
        var maxInt = Number(box.querySelector('[data-in="maxInt"]').value);
        var attempts = Number(box.querySelector('[data-in="attempts"]').value);

        box.querySelector('[data-out="init"]').textContent = init + " s";
        box.querySelector('[data-out="coef"]').textContent = coef.toFixed(1) + "×";
        box.querySelector('[data-out="maxInt"]').textContent = fmtSec(maxInt);
        box.querySelector('[data-out="attempts"]').textContent = attempts === 1 ? "1 (sans retry)" : attempts + " essais";

        var waits = [];
        var totalWait = 0;
        var capAt = "Jamais";
        for (var i = 1; i < attempts; i++) {
          var raw = init * Math.pow(coef, i - 1);
          var w = Math.min(raw, maxInt);
          if (raw >= maxInt && capAt === "Jamais") {
            capAt = "Essai #" + (i + 1);
          }
          waits.push(w);
          totalWait += w;
        }

        box.querySelector('[data-res="retries"]').textContent = String(Math.max(0, attempts - 1));
        box.querySelector('[data-res="totalWait"]').textContent = fmtSec(totalWait);
        box.querySelector('[data-res="capAt"]').textContent = capAt;

        if (attempts === 1) {
          box.querySelector('[data-res="timeline"]').textContent = "Essai #1 → Échec immédiat (MaximumAttempts = 1 désactive les retries).";
          box.querySelector('[data-res="note"]').textContent = "Attention : dans Temporal, MaximumAttempts = 0 signifie retries illimités (jusqu'au ScheduleToCloseTimeout), alors que 1 désactive tout retry.";
        } else {
          var parts = ["Essai #1"];
          waits.forEach(function (w, idx) {
            parts.push("──(" + fmtSec(w) + ")──▶ Essai #" + (idx + 2));
          });
          box.querySelector('[data-res="timeline"]').textContent = parts.join(" ");
          box.querySelector('[data-res="note"]').textContent =
            "Formule Temporal : délai(n) = min(InitialInterval × BackoffCoefficient^(n-1), MaximumInterval). Pensez à fixer ScheduleToCloseTimeout au-dessus de " + fmtSec(totalWait) + " + temps d'exécution des essais.";
        }
      }
      box.addEventListener("input", update);
      update();
    });

    root.querySelectorAll('[data-widget="temporal-actions-sim"]').forEach(function (box) {
      if (box.dataset.ready) return;
      box.dataset.ready = "1";
      box.innerHTML =
        '<div class="sim-header"><h4 class="sim-title">Simulateur de Sizing &amp; Actions Temporal (ChronoHook)</h4><span class="sim-badge">Interactif</span></div>' +
        '<div class="sim-grid">' +
        '<div class="sim-control"><label>Jobs cron actifs <output data-out="jobs">1 000</output></label><input type="range" data-in="jobs" min="50" max="20000" step="50" value="1000"></div>' +
        '<div class="sim-control"><label>Exécutions / heure / job <output data-out="freq">4 /h</output></label><input type="range" data-in="freq" min="1" max="60" step="1" value="4"></div>' +
        '<div class="sim-control"><label>Activities par Workflow <output data-out="acts">2</output></label><input type="range" data-in="acts" min="1" max="6" step="1" value="2"></div>' +
        '<div class="sim-control"><label>Durée moyenne HTTP (ms) <output data-out="lat">250 ms</output></label><input type="range" data-in="lat" min="50" max="3000" step="50" value="250"></div>' +
        '</div>' +
        '<div class="sim-results">' +
        '<div><span class="sim-stat-label">Workflows démarrés / sec</span><span class="sim-stat-value" data-res="wps">1.1 /s</span></div>' +
        '<div><span class="sim-stat-label">Actions Temporal / mois</span><span class="sim-stat-value sim-stat-value--accent" data-res="apm">8.6 M</span></div>' +
        '<div><span class="sim-stat-label">Slots Activity simultanés (avec 3× pic)</span><span class="sim-stat-value" data-res="slots">4 slots</span></div>' +
        '</div>' +
        '<p class="sim-note" data-res="note"></p>';

      function update() {
        var jobs = Number(box.querySelector('[data-in="jobs"]').value);
        var freq = Number(box.querySelector('[data-in="freq"]').value);
        var acts = Number(box.querySelector('[data-in="acts"]').value);
        var lat = Number(box.querySelector('[data-in="lat"]').value);

        box.querySelector('[data-out="jobs"]').textContent = jobs.toLocaleString("fr-FR");
        box.querySelector('[data-out="freq"]').textContent = freq + " /h";
        box.querySelector('[data-out="acts"]').textContent = String(acts);
        box.querySelector('[data-out="lat"]').textContent = lat + " ms";

        var wps = (jobs * freq) / 3600;
        // ~1 Action pour le Schedule/Start + 1 Action par Activity
        var actionsPerRun = 1 + acts;
        var actionsPerMonth = wps * 86400 * 30 * actionsPerRun;
        var avgConcurrent = wps * acts * (lat / 1000);
        var peakSlots = Math.max(10, Math.ceil(avgConcurrent * 3));
        var workers = Math.max(2, Math.ceil(peakSlots / 200));

        box.querySelector('[data-res="wps"]').textContent = wps.toFixed(1) + " /s";
        box.querySelector('[data-res="apm"]').textContent =
          actionsPerMonth >= 1e9 ? (actionsPerMonth / 1e9).toFixed(2) + " Md"
          : actionsPerMonth >= 1e6 ? (actionsPerMonth / 1e6).toFixed(1) + " M"
          : Math.round(actionsPerMonth / 1e3) + " k";
        box.querySelector('[data-res="slots"]').textContent = peakSlots.toLocaleString("fr-FR") + " (" + workers + " pods)";
        box.querySelector('[data-res="note"]').textContent =
          "Estimation : " + actionsPerRun + " Actions/run (1 Start + " + acts + " Activities). Avec 200 slots/pod et une marge 3× contre les pics cron (pensez au Jitter !), prévoyez au moins " + workers + " pods Worker .NET.";
      }
      box.addEventListener("input", update);
      update();
    });
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    var isDark = state.theme === "dark";
    var iconHtml = isDark ? sunIconSvg() : moonIconSvg();
    var labelText = isDark ? "Mode clair" : "Mode sombre";

    var topBtn = document.getElementById("topbar-theme-toggle");
    var sideBtn = document.getElementById("sidebar-theme-toggle");
    [topBtn, sideBtn].forEach(function (btn) {
      if (!btn) return;
      var iconEl = btn.querySelector(".theme-icon");
      var labelEl = btn.querySelector(".theme-label, .topbar-theme-label");
      if (iconEl) iconEl.innerHTML = iconHtml;
      if (labelEl) labelEl.textContent = labelText;
    });
    saveState();
  }

  function toggleTheme() {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  }

  // DOM refs
  var sidebarEl = document.getElementById("sidebar");
  var backdropEl = document.getElementById("sidebar-backdrop");
  var menuToggleEl = document.getElementById("menu-toggle");
  var sidebarTitleEl = document.getElementById("sidebar-course-title");
  var sidebarDurationEl = document.getElementById("sidebar-total-duration");
  var sidebarProgressTextEl = document.getElementById("sidebar-progress-text");
  var sidebarProgressFillEl = document.getElementById("sidebar-progress-fill");
  var sidebarNavEl = document.getElementById("sidebar-nav");
  var breadcrumbEl = document.getElementById("breadcrumb");
  var mainEl = document.getElementById("main-content");
  var tocPanelEl = document.getElementById("toc-panel");

  var openChapters = {};
  var currentObserver = null;
  var currentRoute = { view: "home" };
  var currentQuizDrafts = {}; // par subchapterId

  function closeMobileSidebar() {
    sidebarEl.classList.remove("is-open");
    backdropEl.classList.remove("is-open");
    menuToggleEl.setAttribute("aria-expanded", "false");
  }

  function openMobileSidebar() {
    sidebarEl.classList.add("is-open");
    backdropEl.classList.add("is-open");
    menuToggleEl.setAttribute("aria-expanded", "true");
  }

  function getSubchapterStatus(subId) {
    var res = state.quizResults[subId];
    if (res && res.passed) return "passed";
    if (state.visited.indexOf(subId) !== -1 || res) return "visited";
    return "todo";
  }

  function countPassedSubchapters() {
    return flatSubchapters.filter(function (s) {
      return state.quizResults[s.id] && state.quizResults[s.id].passed;
    }).length;
  }

  // Rendu Sidebar
  function renderSidebar() {
    sidebarTitleEl.textContent = COURSE.title;
    sidebarDurationEl.innerHTML = clockIconSvg() + " " + formatDuration(COURSE.totalDurationMinutes);

    var passedCount = countPassedSubchapters();
    var totalSubs = flatSubchapters.length;
    var pct = totalSubs ? Math.round((passedCount / totalSubs) * 100) : 0;
    sidebarProgressTextEl.textContent = passedCount + " / " + totalSubs + " validés";
    sidebarProgressFillEl.style.width = pct + "%";

    var html = [];
    html.push(
      '<a href="#home" class="sidebar-home-link' +
        (currentRoute.view === "home" ? " is-active" : "") +
        '">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>' +
        "<span>Accueil du cours</span></a>"
    );

    COURSE.chapters.forEach(function (ch) {
      var isActiveChapter =
        (currentRoute.view === "chapter" && currentRoute.chapterId === ch.id) ||
        (currentRoute.view === "lesson" && chapterBySubId[currentRoute.subId] === ch);
      if (isActiveChapter && openChapters[ch.id] === undefined) {
        openChapters[ch.id] = true;
      }
      var isOpen = !!openChapters[ch.id];
      var chPassed = ch.subchapters.filter(function (s) {
        return state.quizResults[s.id] && state.quizResults[s.id].passed;
      }).length;
      var chTotal = ch.subchapters.length;

      html.push(
        '<div class="nav-chapter' +
          (isOpen ? " is-open" : "") +
          (isActiveChapter ? " is-active-chapter" : "") +
          '" data-chapter-id="' +
          escapeHtml(ch.id) +
          '">'
      );
      html.push(
        '<button type="button" class="nav-chapter-toggle" data-toggle-chapter="' +
          escapeHtml(ch.id) +
          '" aria-expanded="' +
          (isOpen ? "true" : "false") +
          '">' +
          '<span class="nav-chapter-left">' +
          '<svg class="nav-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>' +
          (ch.icon ? '<span class="nav-chapter-icon">' + iconSvg(ch.icon, 14) + "</span>" : "") +
          '<span class="nav-chapter-title"><span class="nav-chapter-num">' +
          ch.number +
          ".</span>" +
          escapeHtml(ch.title) +
          "</span></span>" +
          '<span class="nav-chapter-meta"><span>' +
          formatDuration(ch.durationMinutes) +
          '</span><span class="nav-chapter-count' +
          (chPassed === chTotal ? " is-complete" : "") +
          '">' +
          chPassed +
          "/" +
          chTotal +
          "</span></span></button>"
      );

      html.push('<ul class="nav-sublist">');
      ch.subchapters.forEach(function (sub) {
        var status = getSubchapterStatus(sub.id);
        var res = state.quizResults[sub.id];
        var isActiveSub = currentRoute.view === "lesson" && currentRoute.subId === sub.id;
        var dotHtml =
          status === "passed"
            ? '<span class="status-dot status-dot--passed" title="Quiz validé">✓</span>'
            : status === "visited"
            ? '<span class="status-dot status-dot--visited" title="En cours"></span>'
            : '<span class="status-dot status-dot--todo" title="Non commencé"></span>';

        html.push(
          '<li class="nav-subitem"><a href="#lesson/' +
            escapeHtml(sub.id) +
            '" class="nav-sublink' +
            (isActiveSub ? " is-active" : "") +
            '">' +
            '<span class="nav-sublink-main">' +
            dotHtml +
            '<span><span class="nav-sublink-code">' +
            escapeHtml(sub.code) +
            "</span>" +
            escapeHtml(sub.title) +
            "</span></span>" +
            '<span class="nav-sublink-right">' +
            sub.durationMinutes +
            " min" +
            (res ? '<span class="nav-score-pill">' + res.percent + "%</span>" : "") +
            "</span></a></li>"
        );
      });
      html.push("</ul></div>");
    });

    sidebarNavEl.innerHTML = html.join("");
    if (window.interactiveKit && window.interactiveKit.syncSidebar) {
      window.interactiveKit.syncSidebar();
    }
  }

  // Fil d'Ariane dynamique
  function renderBreadcrumb(segments) {
    var parts = [];
    segments.forEach(function (seg, idx) {
      if (idx > 0) {
        parts.push('<span class="breadcrumb-sep" aria-hidden="true">›</span>');
      }
      var isLast = idx === segments.length - 1;
      if (!isLast && seg.href) {
        parts.push(
          '<a class="breadcrumb-link" href="' +
            escapeHtml(seg.href) +
            '" title="' +
            escapeHtml(seg.label) +
            '">' +
            escapeHtml(seg.label) +
            "</a>"
        );
      } else {
        parts.push(
          '<span class="breadcrumb-current" id="' +
            (isLast ? "breadcrumb-active-section" : "") +
            '" title="' +
            escapeHtml(seg.label) +
            '">' +
            escapeHtml(seg.label) +
            "</span>"
        );
      }
    });
    breadcrumbEl.innerHTML = parts.join("");
  }

  // Page d'accueil
  function renderHome() {
    tocPanelEl.innerHTML = "";
    renderBreadcrumb([{ label: "Accueil du cours" }]);

    var passedCount = countPassedSubchapters();
    var resumeSub =
      (state.lastSubchapterId && subchapterById[state.lastSubchapterId]) || flatSubchapters[0];
    var ctaLabel = state.lastSubchapterId
      ? "Reprendre (" + resumeSub.code + " " + resumeSub.title + ")"
      : "Commencer le cours";

    var html = [];
    html.push('<section class="hero-card">');
    if (COURSE.heroImage) {
      html.push(
        '<div class="hero-banner"><img src="' +
          escapeHtml(COURSE.heroImage) +
          '" alt="' +
          escapeHtml(COURSE.heroImageAlt || COURSE.title) +
          '"></div>'
      );
    }
    html.push('<div class="hero-meta-row">');
    html.push('<span class="level-badge">' + escapeHtml(COURSE.level) + "</span>");
    html.push(
      '<span class="duration-badge">' +
        clockIconSvg() +
        " " +
        formatDuration(COURSE.totalDurationMinutes) +
        "</span>"
    );
    html.push("</div>");
    html.push('<h1 class="hero-title">' + escapeHtml(COURSE.title) + "</h1>");
    html.push('<p class="hero-subtitle">' + escapeHtml(COURSE.subtitle) + "</p>");

    html.push('<div class="hero-stats">');
    html.push(
      '<div class="stat-item"><span class="stat-value">' +
        COURSE.chapters.length +
        '</span><span class="stat-label">Chapitres</span></div>'
    );
    html.push(
      '<div class="stat-item"><span class="stat-value">' +
        flatSubchapters.length +
        '</span><span class="stat-label">Sous-chapitres</span></div>'
    );
    html.push(
      '<div class="stat-item"><span class="stat-value">' +
        totalQuestions +
        '</span><span class="stat-label">Questions de quiz</span></div>'
    );
    html.push(
      '<div class="stat-item"><span class="stat-value">' +
        passedCount +
        " / " +
        flatSubchapters.length +
        '</span><span class="stat-label">Validés</span></div>'
    );
    html.push("</div>");

    html.push('<div class="hero-actions">');
    html.push(
      '<a href="#lesson/' +
        escapeHtml(resumeSub.id) +
        '" class="btn-primary">' +
        escapeHtml(ctaLabel) +
        " →</a>"
    );
    html.push("</div></section>");

    if (Array.isArray(COURSE.objectives) && COURSE.objectives.length) {
      html.push('<section class="objectives-card"><h2>Objectifs du cursus</h2><ul class="objectives-list">');
      COURSE.objectives.forEach(function (obj) {
        html.push("<li>" + escapeHtml(obj) + "</li>");
      });
      html.push("</ul></section>");
    }

    html.push('<h2 class="section-heading">Programme complet</h2>');
    html.push('<div class="chapter-overview-list">');
    COURSE.chapters.forEach(function (ch) {
      html.push('<article class="chapter-card">');
      html.push('<div class="chapter-card-header"><div>');
      html.push('<div class="chapter-card-kicker">Chapitre ' + ch.number + "</div>");
      html.push(
        '<h3 class="chapter-card-title">' +
          (ch.icon ? '<span class="chapter-icon-badge">' + iconSvg(ch.icon, 14) + "</span>" : "") +
          '<a href="#chapter/' +
          escapeHtml(ch.id) +
          '">' +
          escapeHtml(ch.title) +
          "</a></h3></div>"
      );
      html.push(
        '<span class="duration-badge">' +
          clockIconSvg() +
          " " +
          formatDuration(ch.durationMinutes) +
          "</span></div>"
      );
      html.push('<p class="chapter-card-summary">' + escapeHtml(ch.summary) + "</p>");
      html.push('<ul class="chapter-sublist">');
      ch.subchapters.forEach(function (sub) {
        var status = getSubchapterStatus(sub.id);
        var res = state.quizResults[sub.id];
        var dotHtml =
          status === "passed"
            ? '<span class="status-dot status-dot--passed">✓</span>'
            : status === "visited"
            ? '<span class="status-dot status-dot--visited"></span>'
            : '<span class="status-dot status-dot--todo"></span>';
        html.push(
          '<li><a href="#lesson/' +
            escapeHtml(sub.id) +
            '" class="chapter-subrow">' +
            '<span class="chapter-subrow-left">' +
            dotHtml +
            "<span><strong>" +
            escapeHtml(sub.code) +
            "</strong> " +
            escapeHtml(sub.title) +
            "</span></span>" +
            '<span class="chapter-subrow-right">' +
            (res ? '<span class="nav-score-pill">' + res.percent + "%</span>" : "") +
            "<span>" +
            sub.durationMinutes +
            " min</span></span></a></li>"
        );
      });
      html.push("</ul></article>");
    });
    html.push("</div>");

    mainEl.innerHTML = html.join("");
    bindLightbox(mainEl);
    if (window.interactiveKit) {
      window.interactiveKit.enhance(mainEl, { view: "home" });
    }
  }

  // Vue Chapitre
  function renderChapter(chapterId) {
    var ch = chapterById[chapterId];
    if (!ch) {
      renderHome();
      return;
    }
    tocPanelEl.innerHTML = "";
    renderBreadcrumb([
      { label: "Accueil", href: "#home" },
      { label: "Chapitre " + ch.number + " : " + ch.title }
    ]);

    var html = [];
    html.push('<header class="lesson-header">');
    html.push('<div class="lesson-kicker">');
    html.push('<span class="lesson-code-pill">Chapitre ' + ch.number + "</span>");
    html.push(
      '<span class="duration-badge">' +
        clockIconSvg() +
        " " +
        formatDuration(ch.durationMinutes) +
        "</span></div>"
    );
    html.push('<h1 class="lesson-title">' + escapeHtml(ch.title) + "</h1>");
    html.push('<p class="hero-subtitle" style="margin-top:12px;margin-bottom:0">' + escapeHtml(ch.summary) + "</p>");
    html.push("</header>");

    html.push('<div class="chapter-overview-list">');
    ch.subchapters.forEach(function (sub) {
      var res = state.quizResults[sub.id];
      html.push('<article class="chapter-card">');
      html.push('<div class="chapter-card-header"><div>');
      html.push('<div class="chapter-card-kicker">Sous-chapitre ' + escapeHtml(sub.code) + "</div>");
      html.push(
        '<h2 class="chapter-card-title"><a href="#lesson/' +
          escapeHtml(sub.id) +
          '">' +
          escapeHtml(sub.title) +
          "</a></h2></div>"
      );
      html.push(
        '<span class="duration-badge">' + clockIconSvg() + " " + sub.durationMinutes + " min</span></div>"
      );
      if (sub.objectives && sub.objectives.length) {
        html.push('<ul class="objectives-list" style="margin-bottom:14px">');
        sub.objectives.forEach(function (o) {
          html.push("<li>" + escapeHtml(o) + "</li>");
        });
        html.push("</ul>");
      }
      html.push('<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">');
      html.push(
        '<a href="#lesson/' +
          escapeHtml(sub.id) +
          '" class="btn-primary">Ouvrir ' +
          escapeHtml(sub.code) +
          " →</a>"
      );
      if (res) {
        html.push(
          '<span class="quiz-meta-pill">Meilleur score : ' +
            res.bestScore +
            "/" +
            res.total +
            " (" +
            res.percent +
            "%)</span>"
        );
      }
      html.push("</div></article>");
    });
    html.push("</div>");

    mainEl.innerHTML = html.join("");
    bindLightbox(mainEl);
    if (window.interactiveKit) {
      window.interactiveKit.enhance(mainEl, { view: "chapter" });
    }
  }

  // Mélange déterministe pour code-blocks
  function deterministicShuffle(arr, seedStr) {
    var copy = arr.slice();
    var seed = 0;
    for (var i = 0; i < seedStr.length; i++) {
      seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    for (var j = copy.length - 1; j > 0; j--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      var k = seed % (j + 1);
      var tmp = copy[j];
      copy[j] = copy[k];
      copy[k] = tmp;
    }
    return copy;
  }

  // Rendu d'une question code-blocks
  function renderCodeBlocksHtml(q, draftSelectedIds, evaluated, isCorrect) {
    var blocksById = {};
    q.blocks.forEach(function (b) {
      blocksById[b.id] = b;
    });
    var selectedIds = Array.isArray(draftSelectedIds) ? draftSelectedIds : [];
    var available = deterministicShuffle(q.blocks, q.id).filter(function (b) {
      return selectedIds.indexOf(b.id) === -1;
    });

    var zoneClass = evaluated ? (isCorrect ? " is-correct" : " is-wrong") : "";
    var out = [];
    out.push('<div class="code-blocks-container" data-codeblocks-qid="' + escapeHtml(q.id) + '">');

    // Zone disponible
    out.push('<div class="code-zone">');
    out.push('<div class="code-zone-title">Blocs disponibles (cliquer pour ajouter)</div>');
    out.push('<div class="code-zone-list">');
    if (available.length === 0) {
      out.push('<span style="font-size:12.5px;color:var(--text-muted)">Tous les blocs sont placés.</span>');
    } else {
      available.forEach(function (b) {
        out.push(
          '<div class="code-block-chip" draggable="' +
            (!evaluated ? "true" : "false") +
            '" data-block-id="' +
            escapeHtml(b.id) +
            '" data-zone="pool">' +
            "<code>" +
            escapeHtml(b.code) +
            "</code>" +
            (!evaluated
              ? '<span class="code-block-actions"><button type="button" class="code-mini-btn" data-cb-action="add" data-qid="' +
                escapeHtml(q.id) +
                '" data-bid="' +
                escapeHtml(b.id) +
                '" title="Ajouter à la solution">+</button></span>'
              : "") +
            "</div>"
        );
      });
    }
    out.push("</div></div>");

    // Zone solution
    out.push('<div class="code-zone' + zoneClass + '" data-drop-zone="' + escapeHtml(q.id) + '">');
    out.push('<div class="code-zone-title">Votre séquence ordonnée</div>');
    out.push('<div class="code-zone-list">');
    if (selectedIds.length === 0) {
      out.push('<span style="font-size:12.5px;color:var(--text-muted)">Ajoutez les blocs dans le bon ordre…</span>');
    } else {
      selectedIds.forEach(function (bid, idx) {
        var b = blocksById[bid];
        if (!b) return;
        out.push(
          '<div class="code-block-chip" draggable="' +
            (!evaluated ? "true" : "false") +
            '" data-block-id="' +
            escapeHtml(b.id) +
            '" data-zone="solution">' +
            "<code>" +
            escapeHtml(b.code) +
            "</code>" +
            (!evaluated
              ? '<span class="code-block-actions">' +
                '<button type="button" class="code-mini-btn" data-cb-action="up" data-qid="' +
                escapeHtml(q.id) +
                '" data-idx="' +
                idx +
                '" title="Monter">↑</button>' +
                '<button type="button" class="code-mini-btn" data-cb-action="down" data-qid="' +
                escapeHtml(q.id) +
                '" data-idx="' +
                idx +
                '" title="Descendre">↓</button>' +
                '<button type="button" class="code-mini-btn" data-cb-action="remove" data-qid="' +
                escapeHtml(q.id) +
                '" data-idx="' +
                idx +
                '" title="Retirer">×</button>' +
                "</span>"
              : "") +
            "</div>"
        );
      });
    }
    out.push("</div></div></div>");
    return out.join("");
  }

  // Rendu du bloc Quiz
  function renderQuizSection(sub, nextSub) {
    var quiz = sub.quiz;
    if (!quiz || !Array.isArray(quiz.questions) || !quiz.questions.length) return "";

    var draft = currentQuizDrafts[sub.id];
    if (!draft) {
      draft = { answers: {}, submitted: false, warning: "" };
      currentQuizDrafts[sub.id] = draft;
    }

    var correctCount = 0;
    var html = [];
    html.push('<section id="quiz-block" class="quiz-card" data-section-code="Questionnaire">');
    html.push('<div class="quiz-header"><div>');
    html.push('<h2 class="quiz-title">' + escapeHtml(quiz.title) + "</h2>");
    html.push('<p class="quiz-intro">' + escapeHtml(quiz.intro || "") + "</p></div>");
    html.push(
      '<span class="quiz-meta-pill">' +
        quiz.questions.length +
        " questions · Seuil " +
        PASSING_SCORE +
        "%</span></div>"
    );

    quiz.questions.forEach(function (q, qIdx) {
      var userAns = draft.answers[q.id];
      var isCorrect = false;
      if (draft.submitted) {
        if (q.type === "code-blocks") {
          var seq = Array.isArray(userAns) ? userAns : [];
          isCorrect =
            seq.length === q.correctOrder.length &&
            seq.every(function (id, i) {
              return id === q.correctOrder[i];
            });
        } else {
          var chosen = Array.isArray(userAns) ? userAns.slice().sort() : [];
          var expected = q.correctIndices.slice().sort();
          isCorrect =
            chosen.length === expected.length &&
            chosen.every(function (v, i) {
              return v === expected[i];
            });
        }
        if (isCorrect) correctCount++;
      }

      html.push('<div class="quiz-question" data-question-id="' + escapeHtml(q.id) + '">');
      html.push(
        '<div class="quiz-q-header"><p class="quiz-q-prompt"><span class="quiz-q-num">Q' +
          (qIdx + 1) +
          ".</span>" +
          escapeHtml(q.prompt) +
          "</p></div>"
      );

      if (q.type === "multi") {
        html.push('<span class="quiz-q-hint">Plusieurs réponses possibles</span>');
      } else if (q.type === "code-blocks") {
        html.push(
          '<span class="quiz-q-hint">Sélectionnez et ordonnez les blocs valides (certains blocs peuvent être des distracteurs).</span>'
        );
      }

      if (q.type === "code-blocks") {
        html.push(renderCodeBlocksHtml(q, userAns, draft.submitted, isCorrect));
      } else {
        var inputType = q.type === "multi" ? "checkbox" : "radio";
        var selectedArr = Array.isArray(userAns) ? userAns : [];
        html.push('<div class="quiz-options">');
        q.options.forEach(function (opt, optIdx) {
          var isSelected = selectedArr.indexOf(optIdx) !== -1;
          var isExpected = q.correctIndices.indexOf(optIdx) !== -1;
          var cls = "quiz-option";
          var mark = "";
          if (draft.submitted) {
            if (isExpected) {
              cls += " is-correct";
              mark = '<span class="quiz-option-mark" style="color:var(--success)">✓</span>';
            } else if (isSelected && !isExpected) {
              cls += " is-wrong";
              mark = '<span class="quiz-option-mark" style="color:var(--danger)">✗</span>';
            }
          } else if (isSelected) {
            cls += " is-selected";
          }

          html.push(
            '<label class="' +
              cls +
              '">' +
              '<input type="' +
              inputType +
              '" name="quiz_' +
              escapeHtml(q.id) +
              '" value="' +
              optIdx +
              '"' +
              (isSelected ? " checked" : "") +
              (draft.submitted ? " disabled" : "") +
              ' data-qid="' +
              escapeHtml(q.id) +
              '" data-qtype="' +
              escapeHtml(q.type) +
              '">' +
              '<span class="quiz-option-text">' +
              escapeHtml(opt) +
              "</span>" +
              mark +
              "</label>"
          );
        });
        html.push("</div>");
      }

      if (draft.submitted) {
        var reviewHtml = "";
        if (!isCorrect && q.sectionRef) {
          var targetSec = sub.sections.find(function (s) {
            return s.code === q.sectionRef;
          });
          if (targetSec) {
            reviewHtml =
              '<div><a href="#lesson/' +
              escapeHtml(sub.id) +
              "/" +
              escapeHtml(targetSec.id) +
              '" class="quiz-review-link">↑ Revoir la section ' +
              escapeHtml(q.sectionRef) +
              "</a></div>";
          }
        }
        html.push(
          '<div class="quiz-feedback ' +
            (isCorrect ? "quiz-feedback--ok" : "quiz-feedback--ko") +
            '">' +
            '<span class="quiz-feedback-status">' +
            (isCorrect ? "✓ Correct" : "✗ À revoir") +
            "</span>" +
            escapeHtml(q.explanation) +
            reviewHtml +
            "</div>"
        );
      }

      html.push("</div>");
    });

    if (!draft.submitted) {
      html.push('<div class="quiz-actions">');
      html.push(
        '<button type="button" class="btn-primary" id="submit-quiz-btn">Vérifier mes réponses</button>'
      );
      if (draft.warning) {
        html.push('<span class="quiz-warning-msg">' + escapeHtml(draft.warning) + "</span>");
      }
      html.push("</div>");
    } else {
      var total = quiz.questions.length;
      var percent = Math.round((correctCount / total) * 100);
      var passed = percent >= PASSING_SCORE;
      html.push('<div class="quiz-summary' + (passed ? " quiz-summary--passed" : "") + '">');
      html.push(
        '<p class="quiz-summary-score">Score : ' +
          correctCount +
          " / " +
          total +
          " (" +
          percent +
          "%)</p>"
      );
      html.push(
        "<p style=\"margin:0\">" +
          (passed
            ? "Sous-chapitre validé ! Vous maîtrisez les notions clés et pouvez passer à la suite."
            : "Score inférieur au seuil de " +
              PASSING_SCORE +
              "%. Relisez les explications ci-dessus puis recommencez le questionnaire.") +
          "</p>"
      );
      html.push('<div class="quiz-summary-actions">');
      html.push(
        '<button type="button" class="btn-secondary" id="retry-quiz-btn">Recommencer le questionnaire</button>'
      );
      if (nextSub) {
        html.push(
          '<a href="#lesson/' +
            escapeHtml(nextSub.id) +
            '" class="btn-primary">Passer à ' +
            escapeHtml(nextSub.code) +
            " →</a>"
        );
      }
      html.push("</div></div>");
    }

    html.push("</section>");
    return html.join("");
  }

  // Rendu Sous-chapitre
  function renderLesson(subId, anchorId) {
    var sub = subchapterById[subId];
    var ch = chapterBySubId[subId];
    if (!sub || !ch) {
      renderHome();
      return;
    }

    openChapters[ch.id] = true;
    state.lastSubchapterId = sub.id;
    if (state.visited.indexOf(sub.id) === -1) {
      state.visited.push(sub.id);
    }
    saveState();

    var firstSecLabel = sub.sections.length
      ? sub.sections[0].code + " " + sub.sections[0].title
      : sub.title;
    renderBreadcrumb([
      { label: "Accueil", href: "#home" },
      { label: "Chapitre " + ch.number + " : " + ch.title, href: "#chapter/" + ch.id },
      { label: sub.code + " " + sub.title, href: "#lesson/" + sub.id },
      { label: firstSecLabel }
    ]);

    var idx = flatSubchapters.indexOf(sub);
    var prevSub = idx > 0 ? flatSubchapters[idx - 1] : null;
    var nextSub = idx < flatSubchapters.length - 1 ? flatSubchapters[idx + 1] : null;

    // Sommaire local (desktop + mobile)
    var tocItemsHtml = sub.sections
      .map(function (sec) {
        return (
          '<li><a class="toc-link" data-toc-target="' +
          escapeHtml(sec.id) +
          '" href="#lesson/' +
          escapeHtml(sub.id) +
          "/" +
          escapeHtml(sec.id) +
          '">' +
          escapeHtml(sec.code) +
          " " +
          escapeHtml(sec.title) +
          "</a></li>"
        );
      })
      .join("");
    tocItemsHtml +=
      '<li><a class="toc-link toc-link--quiz" data-toc-target="quiz-block" href="#lesson/' +
      escapeHtml(sub.id) +
      '/quiz-block">Questionnaire de validation</a></li>';

    tocPanelEl.innerHTML =
      '<div class="toc-box"><h3 class="toc-title">Dans ce sous-chapitre</h3><ul class="toc-list">' +
      tocItemsHtml +
      "</ul></div>";

    var html = [];
    html.push('<header class="lesson-header">');
    html.push('<div class="lesson-kicker">');
    html.push('<span class="lesson-code-pill">Chapitre ' + ch.number + " · " + escapeHtml(sub.code) + "</span>");
    html.push(
      '<span class="duration-badge">' + clockIconSvg() + " " + sub.durationMinutes + " min</span>"
    );
    html.push("</div>");
    html.push('<h1 class="lesson-title">' + escapeHtml(sub.title) + "</h1>");
    html.push("</header>");

    html.push(
      '<details class="mobile-toc"><summary>Sommaire de ce sous-chapitre</summary><ul class="toc-list">' +
        tocItemsHtml +
        "</ul></details>"
    );

    if (Array.isArray(sub.objectives) && sub.objectives.length) {
      html.push('<section class="objectives-card"><h3>Objectifs d\'apprentissage</h3><ul class="objectives-list">');
      sub.objectives.forEach(function (obj) {
        html.push("<li>" + escapeHtml(obj) + "</li>");
      });
      html.push("</ul></section>");
    }

    html.push('<div class="lesson-body">');
    sub.sections.forEach(function (sec) {
      html.push(
        '<section id="' +
          escapeHtml(sec.id) +
          '" class="lesson-section" data-section-code="' +
          escapeHtml(sec.code + " " + sec.title) +
          '">'
      );
      html.push(
        '<h2 class="lesson-section-title"><span class="lesson-section-code">' +
          escapeHtml(sec.code) +
          "</span>" +
          escapeHtml(sec.title) +
          "</h2>"
      );
      html.push(sec.contentHtml);
      html.push("</section>");
    });
    html.push("</div>");

    // Sources
    if (Array.isArray(sub.sources) && sub.sources.length) {
      html.push('<section class="sources-card"><h3>Sources &amp; références vérifiées</h3><ol class="sources-list">');
      sub.sources.forEach(function (src) {
        html.push(
          '<li><a href="' +
            escapeHtml(src.url) +
            '" target="_blank" rel="noopener noreferrer">' +
            escapeHtml(src.title) +
            '</a><span class="source-publisher">— ' +
            escapeHtml(src.publisher) +
            "</span></li>"
        );
      });
      html.push("</ol></section>");
    }

    // Quiz
    html.push('<div id="quiz-mount">' + renderQuizSection(sub, nextSub) + "</div>");

    // Pager séquentiel
    html.push('<nav class="lesson-pager" aria-label="Navigation entre sous-chapitres">');
    if (prevSub) {
      html.push(
        '<a href="#lesson/' +
          escapeHtml(prevSub.id) +
          '" class="pager-link">' +
          '<span class="pager-dir">← Sous-chapitre précédent</span>' +
          '<span class="pager-title">' +
          escapeHtml(prevSub.code + " " + prevSub.title) +
          "</span>" +
          '<span class="pager-dur">' +
          prevSub.durationMinutes +
          " min</span></a>"
      );
    } else {
      html.push("<div></div>");
    }
    if (nextSub) {
      html.push(
        '<a href="#lesson/' +
          escapeHtml(nextSub.id) +
          '" class="pager-link pager-link--next">' +
          '<span class="pager-dir">Sous-chapitre suivant →</span>' +
          '<span class="pager-title">' +
          escapeHtml(nextSub.code + " " + nextSub.title) +
          "</span>" +
          '<span class="pager-dur">' +
          nextSub.durationMinutes +
          " min</span></a>"
      );
    }
    html.push("</nav>");

    mainEl.innerHTML = html.join("");
    enhanceCalloutIcons(mainEl);
    bindLightbox(mainEl);
    enhanceWidgets(mainEl);
    if (window.flowStage) {
      window.flowStage.enhance(mainEl);
    }
    if (window.interactiveKit) {
      window.interactiveKit.enhance(mainEl, {
        view: "lesson",
        subId: sub.id,
        durationMinutes: sub.durationMinutes
      });
    }
    if (window.CSharpHighlighter) {
      window.CSharpHighlighter.enhanceCodeBlocks(mainEl);
    }
    bindQuizEvents(sub, nextSub);
    setupScrollSpy();

    if (anchorId) {
      var targetEl = document.getElementById(anchorId);
      if (targetEl) {
        setTimeout(function () {
          targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 40);
      }
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  // ScrollSpy pour fil d'Ariane et sommaire local
  function setupScrollSpy() {
    if (currentObserver) {
      currentObserver.disconnect();
      currentObserver = null;
    }
    if (!("IntersectionObserver" in window)) return;

    var targets = mainEl.querySelectorAll("section[data-section-code]");
    if (!targets.length) return;

    currentObserver = new IntersectionObserver(
      function (entries) {
        var visible = entries
          .filter(function (e) {
            return e.isIntersecting;
          })
          .sort(function (a, b) {
            return a.boundingClientRect.top - b.boundingClientRect.top;
          });
        if (!visible.length) return;

        var activeEl = visible[0].target;
        var label = activeEl.getAttribute("data-section-code");
        var bcActive = document.getElementById("breadcrumb-active-section");
        if (bcActive && label) {
          bcActive.textContent = label;
          bcActive.setAttribute("title", label);
        }

        var id = activeEl.id;
        document.querySelectorAll(".toc-link").forEach(function (link) {
          link.classList.toggle("is-active", link.getAttribute("data-toc-target") === id);
        });
      },
      { rootMargin: "-64px 0px -60% 0px", threshold: 0.01 }
    );

    targets.forEach(function (el) {
      currentObserver.observe(el);
    });
  }

  // Événements du quiz (radio, checkbox, code-blocks, submit, retry)
  function bindQuizEvents(sub, nextSub) {
    var mount = document.getElementById("quiz-mount");
    if (!mount) return;
    var draft = currentQuizDrafts[sub.id];

    function rerenderQuiz() {
      mount.innerHTML = renderQuizSection(sub, nextSub);
      if (window.CSharpHighlighter) {
        window.CSharpHighlighter.enhanceCodeBlocks(mount);
      }
      bindQuizEvents(sub, nextSub);
      setupScrollSpy();
    }

    mount.onchange = function (e) {
      var input = e.target;
      if (!input || !input.dataset || !input.dataset.qid) return;
      var qid = input.dataset.qid;
      var qtype = input.dataset.qtype;
      var val = Number(input.value);
      draft.warning = "";

      if (qtype === "multi") {
        var arr = Array.isArray(draft.answers[qid]) ? draft.answers[qid].slice() : [];
        var pos = arr.indexOf(val);
        if (input.checked && pos === -1) arr.push(val);
        if (!input.checked && pos !== -1) arr.splice(pos, 1);
        draft.answers[qid] = arr;
      } else {
        draft.answers[qid] = [val];
      }
      rerenderQuiz();
    };

    mount.onclick = function (e) {
      var btn = e.target.closest("[data-cb-action]");
      if (btn && !draft.submitted) {
        var action = btn.dataset.cbAction;
        var qid = btn.dataset.qid;
        var arr = Array.isArray(draft.answers[qid]) ? draft.answers[qid].slice() : [];
        draft.warning = "";

        if (action === "add") {
          var bid = btn.dataset.bid;
          if (arr.indexOf(bid) === -1) arr.push(bid);
        } else {
          var idx = Number(btn.dataset.idx);
          if (action === "remove") {
            arr.splice(idx, 1);
          } else if (action === "up" && idx > 0) {
            var tmpUp = arr[idx - 1];
            arr[idx - 1] = arr[idx];
            arr[idx] = tmpUp;
          } else if (action === "down" && idx < arr.length - 1) {
            var tmpDn = arr[idx + 1];
            arr[idx + 1] = arr[idx];
            arr[idx] = tmpDn;
          }
        }
        draft.answers[qid] = arr;
        rerenderQuiz();
        return;
      }

      if (e.target.id === "submit-quiz-btn") {
        var missing = sub.quiz.questions.some(function (q) {
          var a = draft.answers[q.id];
          return !Array.isArray(a) || a.length === 0;
        });
        if (missing) {
          draft.warning = "Veuillez répondre à toutes les questions avant de valider.";
          rerenderQuiz();
          return;
        }

        draft.submitted = true;
        draft.warning = "";

        var score = 0;
        sub.quiz.questions.forEach(function (q) {
          var a = draft.answers[q.id] || [];
          if (q.type === "code-blocks") {
            if (
              a.length === q.correctOrder.length &&
              a.every(function (id, i) {
                return id === q.correctOrder[i];
              })
            ) {
              score++;
            }
          } else {
            var c = a.slice().sort();
            var exp = q.correctIndices.slice().sort();
            if (
              c.length === exp.length &&
              c.every(function (v, i) {
                return v === exp[i];
              })
            ) {
              score++;
            }
          }
        });

        var total = sub.quiz.questions.length;
        var percent = Math.round((score / total) * 100);
        var passed = percent >= PASSING_SCORE;
        var prev = state.quizResults[sub.id];
        state.quizResults[sub.id] = {
          bestScore: prev ? Math.max(prev.bestScore, score) : score,
          total: total,
          percent: prev ? Math.max(prev.percent, percent) : percent,
          passed: (prev && prev.passed) || passed,
          attempts: prev ? prev.attempts + 1 : 1
        };
        saveState();
        renderSidebar();
        rerenderQuiz();
        return;
      }

      if (e.target.id === "retry-quiz-btn") {
        currentQuizDrafts[sub.id] = { answers: {}, submitted: false, warning: "" };
        draft = currentQuizDrafts[sub.id];
        rerenderQuiz();
      }
    };

    // Drag-and-drop basique pour code-blocks
    var draggedInfo = null;
    mount.ondragstart = function (e) {
      var chip = e.target.closest(".code-block-chip");
      if (!chip || draft.submitted) return;
      var container = chip.closest("[data-codeblocks-qid]");
      if (!container) return;
      draggedInfo = {
        qid: container.dataset.codeblocksQid,
        bid: chip.dataset.blockId
      };
    };
    mount.ondragover = function (e) {
      if (e.target.closest("[data-drop-zone]")) {
        e.preventDefault();
      }
    };
    mount.ondrop = function (e) {
      var zone = e.target.closest("[data-drop-zone]");
      if (!zone || !draggedInfo || draft.submitted) return;
      e.preventDefault();
      var qid = zone.dataset.dropZone;
      if (qid !== draggedInfo.qid) return;
      var arr = Array.isArray(draft.answers[qid]) ? draft.answers[qid].slice() : [];
      var existingIdx = arr.indexOf(draggedInfo.bid);
      if (existingIdx !== -1) arr.splice(existingIdx, 1);
      arr.push(draggedInfo.bid);
      draft.answers[qid] = arr;
      draggedInfo = null;
      rerenderQuiz();
    };
  }

  // Routeur Hash
  function parseHash() {
    var raw = (location.hash || "#home").replace(/^#/, "");
    if (!raw || raw === "home") return { view: "home" };
    var parts = raw.split("/");
    if (parts[0] === "chapter" && parts[1]) {
      return { view: "chapter", chapterId: parts[1] };
    }
    if (parts[0] === "lesson" && parts[1]) {
      return { view: "lesson", subId: parts[1], anchorId: parts[2] || null };
    }
    return { view: "home" };
  }

  function handleRoute() {
    var prevSubId = currentRoute.view === "lesson" ? currentRoute.subId : null;
    currentRoute = parseHash();
    closeMobileSidebar();

    if (currentRoute.view === "home") {
      renderHome();
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (currentRoute.view === "chapter") {
      openChapters[currentRoute.chapterId] = true;
      renderChapter(currentRoute.chapterId);
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (currentRoute.view === "lesson") {
      if (prevSubId === currentRoute.subId && currentRoute.anchorId) {
        var el = document.getElementById(currentRoute.anchorId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          renderSidebar();
          return;
        }
      }
      renderLesson(currentRoute.subId, currentRoute.anchorId);
    }
    renderSidebar();
  }

  // Événements globaux
  sidebarNavEl.addEventListener("click", function (e) {
    var toggle = e.target.closest("[data-toggle-chapter]");
    if (toggle) {
      var chId = toggle.getAttribute("data-toggle-chapter");
      openChapters[chId] = !openChapters[chId];
      renderSidebar();
    }
  });

  menuToggleEl.addEventListener("click", function () {
    if (sidebarEl.classList.contains("is-open")) {
      closeMobileSidebar();
    } else {
      openMobileSidebar();
    }
  });

  backdropEl.addEventListener("click", closeMobileSidebar);

  document.getElementById("topbar-theme-toggle").addEventListener("click", toggleTheme);
  document.getElementById("sidebar-theme-toggle").addEventListener("click", toggleTheme);

  document.getElementById("reset-progress-btn").addEventListener("click", function () {
    if (confirm("Réinitialiser toute votre progression et vos scores enregistrés localement ?")) {
      state.lastSubchapterId = null;
      state.visited = [];
      state.quizResults = {};
      currentQuizDrafts = {};
      saveState();
      handleRoute();
    }
  });

  window.addEventListener("hashchange", handleRoute);

  // Initialisation
  applyTheme(state.theme);
  if (COURSE.chapters.length) {
    openChapters[COURSE.chapters[0].id] = true;
  }
  handleRoute();
})();
