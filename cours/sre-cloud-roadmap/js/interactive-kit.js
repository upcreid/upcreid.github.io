/* ==========================================================================
   Interactive Kit — 7 expériences visuelles & interactives (100 % file://)
   1. Scrubbable Numbers  2. Curiosity Reveal  3. Compare & Cross-Highlight
   4. Hover Glossary      5. Live Reading Bar + Zen Mode + Font Size
   6. Interactive Concept Map (Home)   7. Personal Notebook (Bookmarks & Notes)
   ========================================================================== */

(function () {
  "use strict";

  var COURSE = window.COURSE_DATA;
  if (!COURSE) return;

  var PREFS_KEY = "web_to_course_prefs::" + COURSE.id;
  var NOTEBOOK_KEY = "web_to_course_notebook::" + COURSE.id;
  var COURSE_STATE_KEY = "web_to_course::" + COURSE.id;

  function loadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  var prefs = loadJson(PREFS_KEY, { zen: false, fontScale: 100 });
  var notebook = loadJson(NOTEBOOK_KEY, { bookmarks: {}, notes: {} });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // -------------------------------------------------------------------------
  // 1. Live Reading Bar + Zen Mode + Font Size (A- / A+)
  // -------------------------------------------------------------------------
  var readBarFill = null;
  var etaPill = null;
  var currentLessonMinutes = 0;

  function applyPrefs() {
    document.body.classList.toggle("is-zen", !!prefs.zen);
    var scale = Math.max(90, Math.min(115, Number(prefs.fontScale) || 100));
    prefs.fontScale = scale;
    document.body.style.fontSize = (16.5 * (scale / 100)).toFixed(2) + "px";
    var zenBtn = document.getElementById("ik-zen-btn");
    if (zenBtn) {
      zenBtn.classList.toggle("is-active", !!prefs.zen);
      zenBtn.setAttribute("aria-pressed", prefs.zen ? "true" : "false");
    }
    saveJson(PREFS_KEY, prefs);
  }

  function setupTopbarTools() {
    var topbar = document.querySelector(".topbar");
    if (!topbar || document.getElementById("ik-topbar-tools")) return;
    var right = topbar.querySelector(".topbar-right");
    var themeBtn = document.getElementById("topbar-theme-toggle");

    var bar = document.createElement("div");
    bar.className = "ik-read-bar";
    bar.innerHTML = '<div class="ik-read-bar__fill" id="ik-read-bar-fill"></div>';
    topbar.appendChild(bar);
    readBarFill = bar.querySelector("#ik-read-bar-fill");

    var tools = document.createElement("div");
    tools.id = "ik-topbar-tools";
    tools.className = "ik-topbar-tools";
    tools.innerHTML =
      '<span class="ik-eta-pill" id="ik-eta-pill" title="Temps de lecture restant estimé"></span>' +
      '<div class="ik-tool-group" role="group" aria-label="Taille du texte">' +
      '<button type="button" class="ik-tool-btn" id="ik-font-dec" title="Réduire le texte">A-</button>' +
      '<span class="ik-tool-sep"></span>' +
      '<button type="button" class="ik-tool-btn" id="ik-font-inc" title="Agrandir le texte">A+</button>' +
      "</div>" +
      '<button type="button" class="ik-tool-btn ik-zen-btn" id="ik-zen-btn" title="Mode Lecture Zen (replier le menu)" style="border:1px solid var(--border-light);border-radius:var(--radius-sm);background:var(--bg-surface)">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>' +
      "<span>Zen</span></button>";

    if (right) {
      right.insertBefore(tools, right.firstChild);
    } else if (themeBtn && themeBtn.parentNode) {
      themeBtn.parentNode.insertBefore(tools, themeBtn);
    } else {
      topbar.appendChild(tools);
    }
    etaPill = document.getElementById("ik-eta-pill");

    document.getElementById("ik-font-dec").addEventListener("click", function () {
      prefs.fontScale = Math.max(90, (prefs.fontScale || 100) - 5);
      applyPrefs();
    });
    document.getElementById("ik-font-inc").addEventListener("click", function () {
      prefs.fontScale = Math.min(115, (prefs.fontScale || 100) + 5);
      applyPrefs();
    });
    document.getElementById("ik-zen-btn").addEventListener("click", function () {
      prefs.zen = !prefs.zen;
      applyPrefs();
    });

    window.addEventListener("scroll", updateReadingProgress, { passive: true });
    applyPrefs();
  }

  function updateReadingProgress() {
    if (!readBarFill || !etaPill) return;
    if (!currentLessonMinutes) {
      readBarFill.style.width = "0%";
      etaPill.classList.remove("is-visible");
      return;
    }
    var doc = document.documentElement;
    var scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
    var ratio = Math.max(0, Math.min(1, window.scrollY / scrollable));
    readBarFill.style.width = (ratio * 100).toFixed(1) + "%";
    var rem = Math.max(1, Math.ceil(currentLessonMinutes * (1 - ratio)));
    etaPill.textContent = ratio > 0.94 ? "Fin de leçon" : "~" + rem + " min restantes";
    etaPill.classList.add("is-visible");
  }

  // -------------------------------------------------------------------------
  // 2. Scrubbable Numbers (valeurs glissables directement dans le texte)
  // -------------------------------------------------------------------------
  var FORMULAS = {
    "conntrack-mem": function (v) {
      var entries = v.max || 262144;
      var buckets = Math.max(1024, v.buckets || 65536);
      var ramMb = (entries * 320) / (1024 * 1024);
      var chain = entries / buckets;
      return {
        ram: ramMb.toFixed(1).replace(".", ",") + " Mio",
        chain: chain.toFixed(1).replace(".", ",") + " entrées/bucket",
        verdict: chain <= 4 ? "Optimal (≤ 4)" : chain <= 8 ? "Acceptable (4–8)" : "Risque latence (> 8)"
      };
    },
    "nat-egress": function (v) {
      var az = v.az || 2;
      var tb = v.tb || 20;
      var offload = v.offload || 70;
      var gb = tb * 1024;
      var baseMonthly = az * 32.85 + gb * 0.045;
      var savedMonthly = gb * (offload / 100) * 0.045;
      var afterMonthly = baseMonthly - savedMonthly;
      return {
        before: Math.round(baseMonthly).toLocaleString("fr-FR") + " $/mois",
        after: Math.round(afterMonthly).toLocaleString("fr-FR") + " $/mois",
        annualSave: Math.round(savedMonthly * 12).toLocaleString("fr-FR") + " $/an"
      };
    },
    "spot-savings": function (v) {
      var nodes = v.nodes || 40;
      var rate = v.rate || 0.38;
      var spotPct = v.spotPct || 70;
      var disc = v.disc || 65;
      var odMonthly = nodes * rate * 730;
      var hybridMonthly = odMonthly * (1 - (spotPct / 100) * (disc / 100));
      var annualSave = (odMonthly - hybridMonthly) * 12;
      return {
        od: Math.round(odMonthly).toLocaleString("fr-FR") + " $/mois",
        hybrid: Math.round(hybridMonthly).toLocaleString("fr-FR") + " $/mois",
        save: Math.round(annualSave).toLocaleString("fr-FR") + " $/an"
      };
    },
    "etcd-quorum": function (v) {
      var n = v.nodes || 3;
      var quorum = Math.floor(n / 2) + 1;
      var tol = n - quorum;
      return {
        quorum: quorum + " / " + n + " nœuds",
        tol: tol + (tol > 1 ? " pannes" : " panne"),
        note: n % 2 === 0 ? "⚠ Taille paire : même tolérance que " + (n - 1) + " nœuds, coût supérieur" : "✓ Taille impaire optimale"
      };
    },
    "error-budget": function (v) {
      var slo = v.slo || 99.9;
      var burn = v.burn || 14.4;
      var budgetPct = 100 - slo;
      var monthlyMin = 43200 * (budgetPct / 100);
      var exhaustHours = (720 / burn);
      return {
        budget: monthlyMin.toFixed(1).replace(".", ",") + " min/mois",
        errRate: (budgetPct * burn).toFixed(2).replace(".", ",") + " % d'erreurs",
        exhaust: exhaustHours < 48 ? exhaustHours.toFixed(1).replace(".", ",") + " heures" : (exhaustHours / 24).toFixed(1).replace(".", ",") + " jours"
      };
    },
    "llm-vram": function (v) {
      var params = v.params || 70;
      var bits = v.bits || 16;
      var batch = v.batch || 16;
      var ctx = v.ctx || 4096;
      var weightsGb = params * (bits / 8);
      // Approximation réaliste GQA (ex. Llama 3 70B ~0.32 MB/token à FP16 proportionnel à params/70)
      var kvPerTokMb = 0.32 * (params / 70);
      var kvGb = (batch * ctx * kvPerTokMb) / 1024;
      var totalGb = (weightsGb + kvGb) * 1.15;
      var h100 = Math.max(1, Math.ceil(totalGb / 80));
      return {
        weights: weightsGb.toFixed(1).replace(".", ",") + " Go",
        kv: kvGb.toFixed(1).replace(".", ",") + " Go",
        total: totalGb.toFixed(1).replace(".", ",") + " Go (" + h100 + "× H100 80 Go)"
      };
    }
  };

  function enhanceScrubbables(root) {
    root.querySelectorAll(".scrub-group").forEach(function (group) {
      if (group.dataset.ikReady) return;
      group.dataset.ikReady = "1";
      var fname = group.dataset.formula;
      var fn = FORMULAS[fname];
      if (!fn) return;

      var vars = {};
      var spans = group.querySelectorAll(".scrub-val");

      function formatVal(el, num) {
        var fmt = el.dataset.fmt || "int";
        if (fmt === "pct") return num + " %";
        if (fmt === "pct1") return num.toFixed(1).replace(".", ",") + " %";
        if (fmt === "pct2") return num.toFixed(2).replace(".", ",") + " %";
        if (fmt === "dec1") return num.toFixed(1).replace(".", ",");
        if (fmt === "dec2") return num.toFixed(2).replace(".", ",");
        if (fmt === "usd") return num.toFixed(2).replace(".", ",") + " $/h";
        return Math.round(num).toLocaleString("fr-FR");
      }

      function recalc() {
        var res = fn(vars);
        group.querySelectorAll(".scrub-out").forEach(function (out) {
          var key = out.dataset.expr;
          if (res[key] !== undefined) out.textContent = res[key];
        });
      }

      spans.forEach(function (el) {
        var key = el.dataset.var;
        var min = Number(el.dataset.min || 0);
        var max = Number(el.dataset.max || 100);
        var step = Number(el.dataset.step || 1);
        vars[key] = Number(el.dataset.val || min);
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "slider");
        el.setAttribute("aria-valuemin", String(min));
        el.setAttribute("aria-valuemax", String(max));
        el.setAttribute("aria-valuenow", String(vars[key]));
        el.textContent = formatVal(el, vars[key]);

        function setVal(nv) {
          var clamped = Math.max(min, Math.min(max, Math.round(nv / step) * step));
          clamped = Number(clamped.toFixed(4));
          vars[key] = clamped;
          el.setAttribute("aria-valuenow", String(clamped));
          el.textContent = formatVal(el, clamped);
          recalc();
        }

        el.addEventListener("pointerdown", function (e) {
          e.preventDefault();
          el.setPointerCapture(e.pointerId);
          el.classList.add("is-dragging");
          var startX = e.clientX;
          var startVal = vars[key];
          var moved = false;

          function onMove(ev) {
            var dx = ev.clientX - startX;
            if (Math.abs(dx) > 3) moved = true;
            var stepsDelta = Math.round(dx / 8);
            setVal(startVal + stepsDelta * step);
          }
          function onUp() {
            el.classList.remove("is-dragging");
            el.removeEventListener("pointermove", onMove);
            el.removeEventListener("pointerup", onUp);
            if (!moved) {
              setVal(vars[key] + step > max ? min : vars[key] + step);
            }
          }
          el.addEventListener("pointermove", onMove);
          el.addEventListener("pointerup", onUp);
        });

        el.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            setVal(vars[key] + step);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            setVal(vars[key] - step);
          }
        });
      });
      recalc();
    });
  }

  // -------------------------------------------------------------------------
  // 3. Curiosity Reveal ("Prédis avant de révéler")
  // -------------------------------------------------------------------------
  function enhanceCuriosity(root) {
    root.querySelectorAll(".curiosity-card").forEach(function (card) {
      if (card.dataset.ikReady) return;
      card.dataset.ikReady = "1";
      var btn = card.querySelector(".curiosity-btn");
      var ans = card.querySelector(".curiosity-a");
      if (!btn || !ans) return;
      btn.addEventListener("click", function () {
        var open = !ans.hidden;
        ans.hidden = open;
        btn.textContent = open ? "Révéler l'intuition" : "Masquer la réponse";
      });
    });
  }

  // -------------------------------------------------------------------------
  // 4. Compare Toggle (Avant/Après) & Cross-Highlight
  // -------------------------------------------------------------------------
  function enhanceComparators(root) {
    root.querySelectorAll(".compare-card").forEach(function (card) {
      if (card.dataset.ikReady) return;
      card.dataset.ikReady = "1";
      var labels = (card.dataset.labels || "Avant|Après").split("|");
      var title = card.dataset.title || "Comparer deux scénarios";
      var panes = card.querySelectorAll(".compare-pane");
      if (panes.length < 2) return;

      var bar = document.createElement("div");
      bar.className = "compare-bar";
      bar.innerHTML =
        '<span class="compare-title">' +
        escapeHtml(title) +
        '</span><div class="compare-tabs">' +
        labels
          .map(function (lbl, i) {
            return (
              '<button type="button" class="compare-tab' +
              (i === 0 ? " is-active" : "") +
              '" data-idx="' +
              i +
              '">' +
              escapeHtml(lbl) +
              "</button>"
            );
          })
          .join("") +
        "</div>";
      card.insertBefore(bar, card.firstChild);

      bar.addEventListener("click", function (e) {
        var tab = e.target.closest(".compare-tab");
        if (!tab) return;
        var idx = Number(tab.dataset.idx);
        bar.querySelectorAll(".compare-tab").forEach(function (t, i) {
          t.classList.toggle("is-active", i === idx);
        });
        panes.forEach(function (p, i) {
          p.hidden = i !== idx;
        });
      });
    });

    root.querySelectorAll(".xlink-grid").forEach(function (grid) {
      if (grid.dataset.ikReady) return;
      grid.dataset.ikReady = "1";
      function setHi(key) {
        grid.querySelectorAll("[data-xlink]").forEach(function (el) {
          el.classList.toggle("is-xhi", !!key && el.dataset.xlink === key);
        });
      }
      grid.addEventListener("mouseover", function (e) {
        var item = e.target.closest("[data-xlink]");
        if (item) setHi(item.dataset.xlink);
      });
      grid.addEventListener("mouseleave", function () {
        setHi(null);
      });
      grid.addEventListener("click", function (e) {
        var item = e.target.closest("[data-xlink]");
        if (item) setHi(item.dataset.xlink);
      });
    });
  }

  // -------------------------------------------------------------------------
  // 5. Hover Glossary (lexique contextuel au survol)
  // -------------------------------------------------------------------------
  var popoverEl = null;
  var hideTimer = null;

  function ensurePopover() {
    if (popoverEl) return popoverEl;
    popoverEl = document.createElement("div");
    popoverEl.className = "ik-popover";
    popoverEl.setAttribute("role", "tooltip");
    document.body.appendChild(popoverEl);
    popoverEl.addEventListener("mouseenter", function () {
      clearTimeout(hideTimer);
    });
    popoverEl.addEventListener("mouseleave", function () {
      popoverEl.classList.remove("is-open");
    });
    return popoverEl;
  }

  function showGlossaryPopover(targetEl, term, entry) {
    clearTimeout(hideTimer);
    var pop = ensurePopover();
    pop.innerHTML =
      '<div class="ik-popover__term">' +
      escapeHtml(term) +
      '</div><p class="ik-popover__def">' +
      escapeHtml(entry.short) +
      "</p>" +
      (entry.formula ? '<div class="ik-popover__formula">' + escapeHtml(entry.formula) + "</div>" : "") +
      (entry.lessonId
        ? '<a class="ik-popover__link" href="#lesson/' + escapeHtml(entry.lessonId) + '">Voir la leçon dédiée →</a>'
        : "");

    var rect = targetEl.getBoundingClientRect();
    pop.classList.add("is-open");
    var popW = pop.offsetWidth || 320;
    var popH = pop.offsetHeight || 120;
    var left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.left));
    var top = rect.bottom + 8;
    if (top + popH > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popH - 8);
    }
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  }

  function enhanceGlossary(root) {
    var glossary = COURSE.glossary;
    if (!glossary || typeof glossary !== "object") return;
    var lowerMap = {};
    Object.keys(glossary).forEach(function (k) {
      lowerMap[k.toLowerCase()] = { term: k, entry: glossary[k] };
    });

    root.querySelectorAll(".lesson-body code, .lesson-section code").forEach(function (codeEl) {
      if (codeEl.dataset.glossBound || codeEl.closest("pre, a, .flow-stage, .sim-card")) return;
      var txt = codeEl.textContent.trim().toLowerCase();
      var match = lowerMap[txt];
      if (!match) return;
      codeEl.dataset.glossBound = "1";
      codeEl.classList.add("gloss-term");
      codeEl.setAttribute("tabindex", "0");

      codeEl.addEventListener("mouseenter", function () {
        showGlossaryPopover(codeEl, match.term, match.entry);
      });
      codeEl.addEventListener("focus", function () {
        showGlossaryPopover(codeEl, match.term, match.entry);
      });
      codeEl.addEventListener("mouseleave", function () {
        hideTimer = setTimeout(function () {
          if (popoverEl) popoverEl.classList.remove("is-open");
        }, 180);
      });
      codeEl.addEventListener("blur", function () {
        hideTimer = setTimeout(function () {
          if (popoverEl) popoverEl.classList.remove("is-open");
        }, 180);
      });
    });
  }

  // -------------------------------------------------------------------------
  // 6. Concept Map interactive sur la page d'accueil
  // -------------------------------------------------------------------------
  function renderConceptMap(mainEl) {
    var cm = COURSE.conceptMap;
    if (!cm || !Array.isArray(cm.nodes) || mainEl.querySelector(".concept-map-card")) return;
    var heading = mainEl.querySelector(".section-heading, .program-title, .home-section-title, .chapters-grid");
    if (!heading) {
      var hero = mainEl.querySelector(".hero, .hero-card");
      heading = hero && hero.nextElementSibling ? hero.nextElementSibling : null;
    }
    if (!heading) return;

    var cState = loadJson(COURSE_STATE_KEY, { visited: [], quizResults: {} });
    var chMap = {};
    COURSE.chapters.forEach(function (ch) {
      chMap[ch.id] = ch;
    });

    var nodeById = {};
    cm.nodes.forEach(function (n) {
      nodeById[n.id] = n;
    });

    var minY = Math.min.apply(null, cm.nodes.map(function (n) { return n.y; }));
    var maxY = Math.max.apply(null, cm.nodes.map(function (n) { return n.y; }));
    var NH = 56;
    // Auto-fit node width so adjacent nodes on the same row always have a clean gap for connectors
    var minSameRowDx = 9999;
    cm.nodes.forEach(function (a, i) {
      cm.nodes.forEach(function (b, j) {
        if (i < j && Math.abs(a.y - b.y) < 20) {
          var dx = Math.abs(a.x - b.x);
          if (dx > 0 && dx < minSameRowDx) minSameRowDx = dx;
        }
      });
    });
    var NW = cm.nodeWidth || Math.max(148, Math.min(184, minSameRowDx - 18));

    var edgesSvg = (cm.edges || [])
      .map(function (e) {
        var a = nodeById[e[0]];
        var b = nodeById[e[1]];
        if (!a || !b) return "";
        var d = "";
        var sameRow = Math.abs(a.y - b.y) < 20;

        if (sameRow) {
          var leftNode = a.x <= b.x ? a : b;
          var rightNode = a.x <= b.x ? b : a;
          var gap = rightNode.x - (leftNode.x + NW);
          // Adjacent boxes on the same row: clean straight horizontal connector between borders
          if (gap >= 0 && gap <= 140) {
            var sx = leftNode.x + NW;
            var sy = leftNode.y + NH / 2;
            var ex = rightNode.x;
            var ey = rightNode.y + NH / 2;
            d = "M" + sx + "," + sy + " L" + ex + "," + ey;
          } else {
            // Skip-link over intermediate boxes: clean outside arc (above top row, below bottom row)
            var isTopRow = a.y <= (minY + maxY) / 2;
            var ax1 = leftNode.x + NW / 2;
            var ax2 = rightNode.x + NW / 2;
            var ay = isTopRow ? leftNode.y : leftNode.y + NH;
            var ctrlY = isTopRow ? ay - 26 : ay + 26;
            var midX = (ax1 + ax2) / 2;
            d = "M" + ax1 + "," + ay + " Q" + midX + "," + ctrlY + " " + ax2 + "," + ay;
          }
        } else {
          // Different rows: route strictly through the empty horizontal gutter between rows
          var upper = a.y < b.y ? a : b;
          var lower = a.y < b.y ? b : a;
          var ux = upper.x + NW / 2;
          var uy = upper.y + NH;
          var lx = lower.x + NW / 2;
          var ly = lower.y;
          var midY = (uy + ly) / 2;
          d = "M" + ux + "," + uy + " C" + ux + "," + midY + " " + lx + "," + midY + " " + lx + "," + ly;
        }

        return (
          '<path class="cm-edge" data-from="' +
          escapeHtml(e[0]) +
          '" data-to="' +
          escapeHtml(e[1]) +
          '" d="' +
          d +
          '"/>'
        );
      })
      .join("");

    var nodesSvg = cm.nodes
      .map(function (n) {
        var ch = chMap[n.id];
        var cls = "cm-node";
        if (ch) {
          var allPassed = ch.subchapters.every(function (s) {
            return cState.quizResults && cState.quizResults[s.id] && cState.quizResults[s.id].passed;
          });
          var anyVisited = ch.subchapters.some(function (s) {
            return (cState.visited || []).indexOf(s.id) !== -1;
          });
          if (allPassed) cls += " is-passed";
          else if (anyVisited) cls += " is-visited";
        }
        return (
          '<a href="#chapter/' +
          escapeHtml(n.id) +
          '"><g class="' +
          cls +
          '" data-node="' +
          escapeHtml(n.id) +
          '">' +
          '<rect x="' +
          n.x +
          '" y="' +
          n.y +
          '" width="' +
          NW +
          '" height="' +
          NH +
          '" rx="10"/>' +
          '<text class="cm-node-num" x="' +
          (n.x + 12) +
          '" y="' +
          (n.y + 18) +
          '">CH ' +
          escapeHtml(n.num) +
          "</text>" +
          '<text class="cm-node-title" x="' +
          (n.x + 12) +
          '" y="' +
          (n.y + 34) +
          '">' +
          escapeHtml(n.label) +
          "</text>" +
          '<text class="cm-node-sub" x="' +
          (n.x + 12) +
          '" y="' +
          (n.y + 48) +
          '">' +
          escapeHtml(n.sub || "") +
          "</text></g></a>"
        );
      })
      .join("");

    var card = document.createElement("section");
    card.className = "concept-map-card";
    card.innerHTML =
      '<div class="concept-map-header"><h2>Carte interactive du cursus</h2><span class="concept-map-sub">Survolez un chapitre pour voir ses liens · Cliquez pour ouvrir</span></div>' +
      '<svg class="concept-map-svg" viewBox="0 -18 ' +
      (cm.width || 900) +
      " " +
      ((cm.height || 260) + 36) +
      '" role="img" aria-label="Carte des relations entre chapitres">' +
      edgesSvg +
      nodesSvg +
      "</svg>";

    heading.parentNode.insertBefore(card, heading);

    card.querySelectorAll(".cm-node").forEach(function (nodeEl) {
      var nid = nodeEl.dataset.node;
      nodeEl.addEventListener("mouseenter", function () {
        card.querySelectorAll(".cm-edge").forEach(function (edge) {
          edge.classList.toggle("is-hi", edge.dataset.from === nid || edge.dataset.to === nid);
        });
      });
      nodeEl.addEventListener("mouseleave", function () {
        card.querySelectorAll(".cm-edge").forEach(function (edge) {
          edge.classList.remove("is-hi");
        });
      });
    });
  }

  // -------------------------------------------------------------------------
  // 7. Carnet vivant : Favoris "À relire" & Notes personnelles (localStorage)
  // -------------------------------------------------------------------------
  function renderSidebarNotebook() {
    var nav = document.getElementById("sidebar-nav");
    if (!nav) return;
    var existing = nav.querySelector(".ik-notebook-panel");
    var wasOpen = existing ? existing.open : false;
    if (existing) existing.remove();

    var entries = [];
    var seen = {};
    Object.keys(notebook.bookmarks || {}).forEach(function (secId) {
      if (notebook.bookmarks[secId]) {
        seen[secId] = true;
        entries.push({ secId: secId, info: notebook.bookmarks[secId], hasNote: !!notebook.notes[secId] });
      }
    });
    Object.keys(notebook.notes || {}).forEach(function (secId) {
      if (notebook.notes[secId] && notebook.notes[secId].text && !seen[secId]) {
        entries.push({ secId: secId, info: notebook.notes[secId], hasNote: true });
      }
    });

    var panel = document.createElement("details");
    panel.className = "ik-notebook-panel";
    if (wasOpen) panel.open = true;
    panel.innerHTML =
      '<summary><span>Carnet &amp; Favoris</span><span class="ik-notebook-count">' +
      entries.length +
      "</span></summary>" +
      (entries.length
        ? '<ul class="ik-notebook-list">' +
          entries
            .map(function (e) {
              var badge = e.hasNote ? "✎ " : "★ ";
              return (
                '<li><a href="#lesson/' +
                escapeHtml(e.info.subId) +
                "/" +
                escapeHtml(e.secId) +
                '">' +
                badge +
                escapeHtml(e.info.label) +
                "</a></li>"
              );
            })
            .join("") +
          "</ul>"
        : '<p class="ik-notebook-empty">Cliquez sur ★ ou ✎ à côté d\'une section pour la garder ici.</p>');

    var homeLink = nav.querySelector(".sidebar-home-link, .nav-home-link");
    if (homeLink && homeLink.nextSibling) {
      nav.insertBefore(panel, homeLink.nextSibling);
    } else {
      nav.insertBefore(panel, nav.firstChild);
    }
  }

  function enhanceSectionNotebook(mainEl, subId) {
    mainEl.querySelectorAll(".lesson-section").forEach(function (sec) {
      var titleEl = sec.querySelector(".lesson-section-title, .lesson-section__heading");
      if (!titleEl || titleEl.dataset.ikNb) return;
      titleEl.dataset.ikNb = "1";

      var secId = sec.id;
      var label = sec.getAttribute("data-section-code") || titleEl.textContent.trim();
      var isBm = !!(notebook.bookmarks && notebook.bookmarks[secId]);
      var savedNote = (notebook.notes && notebook.notes[secId] && notebook.notes[secId].text) || "";

      var rawInner = titleEl.innerHTML;
      titleEl.innerHTML =
        '<span class="ik-sec-title-text">' +
        rawInner +
        '</span><span class="ik-sec-actions">' +
        '<button type="button" class="ik-sec-btn' +
        (isBm ? " is-saved" : "") +
        '" data-ik-bm title="Marquer cette section à relire">★</button>' +
        '<button type="button" class="ik-sec-btn' +
        (savedNote ? " is-saved" : "") +
        '" data-ik-note title="Ajouter une note personnelle">✎</button>' +
        "</span>";

      var bmBtn = titleEl.querySelector("[data-ik-bm]");
      var noteBtn = titleEl.querySelector("[data-ik-note]");

      var noteBox = document.createElement("div");
      noteBox.className = "ik-note-box";
      noteBox.hidden = true;
      noteBox.innerHTML =
        '<label><span>Ma note personnelle (sauvegardée en local)</span><span data-ik-saved-msg></span></label>' +
        '<textarea placeholder="Notez un rappel, un lien avec votre build, une formule…">' +
        escapeHtml(savedNote) +
        "</textarea>";
      titleEl.insertAdjacentElement("afterend", noteBox);

      bmBtn.addEventListener("click", function () {
        if (notebook.bookmarks[secId]) {
          delete notebook.bookmarks[secId];
          bmBtn.classList.remove("is-saved");
        } else {
          notebook.bookmarks[secId] = { subId: subId, label: label };
          bmBtn.classList.add("is-saved");
        }
        saveJson(NOTEBOOK_KEY, notebook);
        renderSidebarNotebook();
      });

      noteBtn.addEventListener("click", function () {
        noteBox.hidden = !noteBox.hidden;
        if (!noteBox.hidden) noteBox.querySelector("textarea").focus();
      });

      var ta = noteBox.querySelector("textarea");
      var savedMsg = noteBox.querySelector("[data-ik-saved-msg]");
      ta.addEventListener("input", function () {
        var val = ta.value.trim();
        if (val) {
          notebook.notes[secId] = { subId: subId, label: label, text: ta.value };
          noteBtn.classList.add("is-saved");
        } else {
          delete notebook.notes[secId];
          noteBtn.classList.remove("is-saved");
        }
        saveJson(NOTEBOOK_KEY, notebook);
        savedMsg.textContent = "Enregistré";
        renderSidebarNotebook();
      });
    });
  }

  // -------------------------------------------------------------------------
  // Point d'entrée public : window.interactiveKit.enhance(root, ctx)
  // -------------------------------------------------------------------------
  function enhance(root, ctx) {
    setupTopbarTools();
    if (!root) return;
    var view = (ctx && ctx.view) || "lesson";
    currentLessonMinutes = view === "lesson" && ctx && ctx.durationMinutes ? Number(ctx.durationMinutes) : 0;
    updateReadingProgress();
    renderSidebarNotebook();

    if (view === "home") {
      renderConceptMap(root);
    } else if (view === "lesson") {
      enhanceScrubbables(root);
      enhanceCuriosity(root);
      enhanceComparators(root);
      enhanceGlossary(root);
      enhanceSectionNotebook(root, ctx && ctx.subId);
    }
  }

  function autoAttach() {
    var mainEl = document.getElementById("main-content");
    var navEl = document.getElementById("sidebar-nav");
    function runFromHash() {
      if (!mainEl) return;
      var raw = (location.hash || "#home").replace(/^#/, "");
      var parts = raw.split("/");
      if (!raw || raw === "home") {
        enhance(mainEl, { view: "home" });
      } else if (parts[0] === "lesson" && parts[1]) {
        var dur = 12;
        COURSE.chapters.forEach(function (ch) {
          ch.subchapters.forEach(function (s) {
            if (s.id === parts[1]) dur = s.durationMinutes || 12;
          });
        });
        enhance(mainEl, { view: "lesson", subId: parts[1], durationMinutes: dur });
      } else {
        enhance(mainEl, { view: "chapter" });
      }
    }
    if (window.MutationObserver) {
      var timer = null;
      var schedule = function () {
        clearTimeout(timer);
        timer = setTimeout(runFromHash, 15);
      };
      if (mainEl) new MutationObserver(schedule).observe(mainEl, { childList: true });
      if (navEl) new MutationObserver(function () {
        if (!navEl.querySelector(".ik-notebook-panel")) renderSidebarNotebook();
      }).observe(navEl, { childList: true });
    }
    runFromHash();
  }

  window.interactiveKit = { enhance: enhance, syncSidebar: renderSidebarNotebook, autoAttach: autoAttach };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupTopbarTools);
  } else {
    setupTopbarTools();
  }
})();
