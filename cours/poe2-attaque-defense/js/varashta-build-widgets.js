/* ==========================================================================
   Widgets interactifs PoE 2 v1.0 — Disciple of Varashta Minion
   1. Explorateur d'Équipement complet (7 profils + Joyaux)
   2. Arbre de Talents SVG interactif PoE 2 v1.0 (9 variantes + Ascendancy)
   ========================================================================== */

(function () {
  "use strict";

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // -------------------------------------------------------------------------
  // 1. EXPLORATEUR D'ÉQUIPEMENT INTERACTIF
  // -------------------------------------------------------------------------
  var GROUPS = [
    { title: "Armes & Main secondaire", slots: ["Weapon", "Offhand", "Weapon2", "Offhand2"] },
    { title: "Armures", slots: ["Helm", "BodyArmour", "Gloves", "Boots"] },
    { title: "Bijoux & Ceinture", slots: ["Amulet", "Ring", "Ring2", "Belt"] },
    { title: "Flacons & Charms", slots: ["Flask1", "Flask2", "Charm1", "Charm2", "Charm3"] }
  ];

  function renderItemCard(item) {
    var rClass = "vw-item-card--" + (item.rarity || "rare");
    var statsHtml = [];
    if (item.defenses && item.defenses.length) {
      statsHtml.push('<li class="is-implicit">' + esc(item.defenses.join(" · ")) + "</li>");
    }
    (item.implicits || []).forEach(function (s) {
      statsHtml.push('<li class="is-implicit">' + esc(s) + "</li>");
    });
    (item.enchants || []).forEach(function (s) {
      statsHtml.push('<li class="is-enchant">✦ ' + esc(s) + "</li>");
    });
    (item.explicits || []).forEach(function (s) {
      statsHtml.push("<li>" + esc(s) + "</li>");
    });
    (item.crafted || []).forEach(function (s) {
      statsHtml.push('<li class="is-crafted">⚙ ' + esc(s) + "</li>");
    });
    (item.runes || []).forEach(function (r) {
      statsHtml.push('<li class="is-rune">◈ Châsse : ' + esc(r) + "</li>");
    });

    return (
      '<article class="vw-item-card ' + rClass + '" data-slot="' + esc(item.slot) + '">' +
        '<div class="vw-item-top">' +
          '<span class="vw-item-slot">' + esc(item.slotLabel || item.slot) + "</span>" +
          (item.quality ? '<span class="vw-item-qual">Q+' + esc(item.quality) + "%</span>" : "") +
        "</div>" +
        '<h5 class="vw-item-name">' + esc(item.name) + "</h5>" +
        '<div class="vw-item-base">' + esc(item.base) + "</div>" +
        '<ul class="vw-stat-list">' + statsHtml.join("") + "</ul>" +
      "</article>"
    );
  }

  function mountGearExplorer(rootEl) {
    var DATA = window.VARASHTA_BUILD_DATA;
    if (!DATA || !DATA.gearProfiles || rootEl.dataset.vwReady) return;
    rootEl.dataset.vwReady = "1";

    var profiles = DATA.gearProfiles;
    var activeId = profiles[2] ? profiles[2].id : profiles[0].id; // Mid CI par défaut ou Campagne

    function render() {
      var prof = profiles.filter(function (p) { return p.id === activeId; })[0] || profiles[0];
      var bySlot = {};
      prof.items.forEach(function (it) { bySlot[it.slot] = it; });

      var tabsHtml = profiles.map(function (p) {
        return (
          '<button type="button" class="vw-tab' + (p.id === prof.id ? " is-active" : "") +
          '" data-gear-profile="' + esc(p.id) + '">' + esc(p.label) + "</button>"
        );
      }).join("");

      var bodyParts = [];
      GROUPS.forEach(function (g) {
        var found = g.slots.map(function (s) { return bySlot[s]; }).filter(Boolean);
        if (!found.length) return;
        bodyParts.push('<div class="vw-gear-group-title">' + esc(g.title) + "</div>");
        bodyParts.push('<div class="vw-gear-grid">' + found.map(renderItemCard).join("") + "</div>");
      });

      if (prof.jewels && prof.jewels.length) {
        bodyParts.push('<div class="vw-gear-group-title">Joyaux enchâssés dans l\'Arbre de Talents (' + prof.jewels.length + ")</div>");
        bodyParts.push('<div class="vw-gear-grid">' + prof.jewels.map(renderItemCard).join("") + "</div>");
      }

      rootEl.className = "vw-box";
      rootEl.innerHTML =
        '<div class="vw-head">' +
          "<h4>Explorateur d'Équipement complet — Disciple of Varashta 1.0</h4>" +
          '<span class="vw-badge">' + prof.items.length + " emplacements · " + (prof.jewels ? prof.jewels.length : 0) + " joyaux</span>" +
        "</div>" +
        '<div class="vw-tabs" role="tablist">' + tabsHtml + "</div>" +
        '<div class="vw-summary"><strong>' + esc(prof.label) + " :</strong> " + esc(prof.summary) + "</div>" +
        '<div class="vw-gear-body">' + bodyParts.join("") + "</div>";

      rootEl.querySelectorAll("[data-gear-profile]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeId = btn.dataset.gearProfile;
          render();
        });
      });
    }

    render();
  }

  // -------------------------------------------------------------------------
  // 2. ARBRE DE TALENTS SVG INTERACTIF (PoE 2 v1.0)
  // -------------------------------------------------------------------------
  var KIND_LABEL = {
    keystone: "Keystone (Clé de voûte)",
    notable: "Notable",
    jewel: "Jewel Socket (Châsse de Joyau)",
    start: "Point de départ Sorceress / Ascendancy",
    small: "Petit nœud passif"
  };

  function mountPassiveTree(rootEl) {
    var DATA = window.VARASHTA_BUILD_DATA;
    if (!DATA || !DATA.tree || rootEl.dataset.vwReady) return;
    rootEl.dataset.vwReady = "1";

    var TREE = DATA.tree;
    var variants = TREE.variants;
    var state = {
      variantId: "mid-ci",
      mode: "main", // "main" | "asc"
      stepLimit: 999,
      filter: "all", // "all" | "minion" | "defense" | "core"
      search: "",
      selectedNodeId: null,
      vb: null
    };

    function getVariant() {
      return variants.filter(function (v) { return v.id === state.variantId; })[0] || variants[0];
    }

    function defaultViewBox(mode) {
      var b = mode === "asc" ? TREE.ascBounds : TREE.bounds;
      var pad = mode === "asc" ? 320 : 420;
      return {
        x: b.minX - pad,
        y: b.minY - pad,
        w: (b.maxX - b.minX) + pad * 2,
        h: (b.maxY - b.minY) + pad * 2
      };
    }

    function nodeRadius(k, isAlloc, mode) {
      if (mode === "asc") {
        if (k === "start") return 64;
        if (k === "notable") return 56;
        return 36;
      }
      if (k === "start") return 90;
      if (k === "keystone") return isAlloc ? 86 : 68;
      if (k === "notable") return isAlloc ? 64 : 46;
      if (k === "jewel") return isAlloc ? 68 : 48;
      return isAlloc ? 34 : 24;
    }

    function nodeColor(n, isAlloc, isMatch) {
      if (!isAlloc) return "var(--poe-node-off)";
      if (isMatch) return "#22c55e";
      if (n.k === "start") return "var(--poe-start-on)";
      if (n.k === "keystone") return "var(--poe-keystone-on)";
      if (n.k === "jewel") return "var(--poe-jewel-on)";
      if (n.k === "notable") return "var(--poe-notable-on)";
      return "var(--poe-node-on)";
    }

    function buildInspectorHtml(nodeId, variant, allocIndexMap) {
      var dict = state.mode === "asc" ? TREE.ascNodes : TREE.nodes;
      var n = nodeId && dict[String(nodeId)];
      if (!n) {
        return (
          '<div class="vw-node-card">' +
            '<div class="vw-node-kind">Inspecteur de Talent</div>' +
            '<div class="vw-node-title">Survolez ou cliquez un nœud</div>' +
            '<p style="margin:0;font-size:12.5px;color:var(--text-secondary)">Explorez les ' +
              variant.mainNodes.length + " nœuds alloués de l'arbre principal et les " +
              (variant.ascNodes.length - 1) + " points d'Ascendancy. Utilisez la molette ou les boutons pour zoomer, et glissez la carte pour vous déplacer.</p>" +
          "</div>" +
          '<div class="vw-instill-pill">✦ Instill recommandé : ' + esc(variant.instill) + "</div>"
        );
      }

      var orderNum = allocIndexMap[String(nodeId)];
      var statusBadge = orderNum !== undefined
        ? (orderNum === 0 ? "Départ" : "Alloué · Étape #" + orderNum)
        : "Non alloué dans cette variante";

      var statsList = (n.s || []).map(function (st) {
        return "<li>" + esc(st) + "</li>";
      }).join("");

      var jewelHtml = "";
      if (n.k === "jewel" && variant.jewels && variant.jewels[String(nodeId)]) {
        var j = variant.jewels[String(nodeId)];
        jewelHtml =
          '<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border-light)">' +
            '<div style="font-size:11.5px;font-weight:700;color:var(--poe-jewel-on);margin-bottom:4px">◆ Joyau enchâssé : ' + esc(j.name) + "</div>" +
            '<ul class="vw-node-stats">' + (j.lines || []).map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" +
          "</div>";
      }

      return (
        '<div class="vw-node-card">' +
          '<div class="vw-node-kind">' + esc(KIND_LABEL[n.k] || "Talent") + " · " + esc(statusBadge) + "</div>" +
          '<div class="vw-node-title">' + esc(n.n || "Nœud #" + nodeId) + "</div>" +
          (statsList ? '<ul class="vw-node-stats">' + statsList + "</ul>" : '<p style="margin:0;font-size:12px;color:var(--text-muted)">Emplacement structurel / châsse de joyau.</p>') +
          jewelHtml +
        "</div>" +
        '<div class="vw-instill-pill">✦ Instill recommandé : ' + esc(variant.instill) + "</div>"
      );
    }

    function render(resetCamera) {
      var variant = getVariant();
      var fullSeq = state.mode === "asc" ? variant.ascNodes : variant.mainNodes;
      var maxPts = fullSeq.length;
      if (state.stepLimit > maxPts) state.stepLimit = maxPts;
      var activeSeq = state.mode === "asc" ? fullSeq : fullSeq.slice(0, state.stepLimit);

      var allocSet = {};
      var allocIndexMap = {};
      if (state.mode === "main") {
        allocSet["54447"] = true;
        allocIndexMap["54447"] = 0;
      }
      activeSeq.forEach(function (nid, idx) {
        allocSet[String(nid)] = true;
        allocIndexMap[String(nid)] = state.mode === "asc" ? idx : idx + 1;
      });

      if (resetCamera || !state.vb) {
        state.vb = defaultViewBox(state.mode);
      }

      var dict = state.mode === "asc" ? TREE.ascNodes : TREE.nodes;
      var edges = state.mode === "asc" ? TREE.ascEdges : TREE.edges;
      var q = state.search.trim().toLowerCase();

      // Build SVG edges
      var edgeOff = [];
      var edgeOn = [];
      edges.forEach(function (e) {
        var a = dict[String(e[0])];
        var b = dict[String(e[1])];
        if (!a || !b) return;
        var bothOn = !!(allocSet[String(e[0])] && allocSet[String(e[1])]);
        var seg = "M" + a.x + "," + a.y + " L" + b.x + "," + b.y;
        if (bothOn) edgeOn.push(seg);
        else edgeOff.push(seg);
      });

      // Build SVG nodes (draw unallocated first, allocated on top)
      var offNodesSvg = [];
      var onNodesSvg = [];
      var activeChips = [];

      Object.keys(dict).forEach(function (nid) {
        var n = dict[nid];
        var isAlloc = !!allocSet[nid];
        var matchesFilter = true;
        if (state.mode === "main" && state.filter !== "all") {
          matchesFilter = n.c === state.filter || n.k === "start";
        }
        var isSearchHit = q.length >= 2 && (
          (n.n || "").toLowerCase().indexOf(q) !== -1 ||
          (n.s || []).join(" ").toLowerCase().indexOf(q) !== -1
        );

        var r = nodeRadius(n.k, isAlloc, state.mode);
        var fill = nodeColor(n, isAlloc, isSearchHit);
        var isSel = String(state.selectedNodeId) === nid;
        var opacity = isAlloc ? (matchesFilter || isSearchHit ? "1" : "0.28") : (isSearchHit ? "0.95" : "0.42");
        var stroke = isSel ? "#ffffff" : (isAlloc ? "#0b0d13" : "rgba(255,255,255,0.12)");
        var sw = isSel ? 18 : (isAlloc ? 9 : 4);

        var shape;
        if (n.k === "keystone" || n.k === "jewel") {
          var d = r * 1.15;
          shape =
            '<polygon class="vw-t-node" data-nid="' + nid + '" points="' +
            n.x + "," + (n.y - d) + " " + (n.x + d) + "," + n.y + " " + n.x + "," + (n.y + d) + " " + (n.x - d) + "," + n.y +
            '" fill="' + fill + '" fill-opacity="' + opacity + '" stroke="' + stroke + '" stroke-width="' + sw + '" style="cursor:pointer"/>';
        } else {
          shape =
            '<circle class="vw-t-node" data-nid="' + nid + '" cx="' + n.x + '" cy="' + n.y + '" r="' + r +
            '" fill="' + fill + '" fill-opacity="' + opacity + '" stroke="' + stroke + '" stroke-width="' + sw + '" style="cursor:pointer"/>';
        }

        // Labels for allocated Keystones, Jewel Sockets, Start, and Ascendancy notables
        var labelSvg = "";
        if (isAlloc && (n.k === "keystone" || n.k === "start" || n.k === "jewel" || (state.mode === "asc" && n.k === "notable") || isSel || isSearchHit)) {
          var fz = state.mode === "asc" ? 42 : 76;
          labelSvg =
            '<text x="' + n.x + '" y="' + (n.y - r - (state.mode === "asc" ? 18 : 26)) +
            '" text-anchor="middle" fill="#f8fafc" font-size="' + fz +
            '" font-weight="700" paint-order="stroke" stroke="#0b0d13" stroke-width="' + (state.mode === "asc" ? 12 : 22) +
            '" style="pointer-events:none">' + esc(n.n) + "</text>";
        }

        if (isAlloc) {
          onNodesSvg.push(shape + labelSvg);
          if (n.k === "keystone" || n.k === "notable" || n.k === "jewel") {
            activeChips.push({ id: nid, name: n.n || "Jewel", kind: n.k, order: allocIndexMap[nid] || 999 });
          }
        } else {
          offNodesSvg.push(shape + labelSvg);
        }
      });

      activeChips.sort(function (a, b) {
        var prio = { keystone: 0, jewel: 1, notable: 2 };
        if (prio[a.kind] !== prio[b.kind]) return prio[a.kind] - prio[b.kind];
        return a.order - b.order;
      });

      var tabsHtml = variants.map(function (v) {
        return (
          '<button type="button" class="vw-tab' + (v.id === variant.id ? " is-active" : "") +
          '" data-tree-variant="' + esc(v.id) + '">' + esc(v.label) + "</button>"
        );
      }).join("");

      var chipsHtml = activeChips.map(function (c) {
        var cls = "vw-chip" + (c.kind === "keystone" ? " vw-chip--keystone" : (c.kind === "jewel" ? " vw-chip--jewel" : "")) +
          (String(state.selectedNodeId) === c.id ? " is-active" : "");
        return '<button type="button" class="' + cls + '" data-focus-node="' + esc(c.id) + '">' + esc(c.name) + "</button>";
      }).join("");

      var vbStr = state.vb.x.toFixed(1) + " " + state.vb.y.toFixed(1) + " " + state.vb.w.toFixed(1) + " " + state.vb.h.toFixed(1);
      var edgeWOff = state.mode === "asc" ? 10 : 14;
      var edgeWOn = state.mode === "asc" ? 18 : 28;

      rootEl.className = "vw-box";
      rootEl.innerHTML =
        '<div class="vw-head">' +
          "<h4>Arbre de Talents interactif PoE 2 v1.0 — Disciple of Varashta Minion</h4>" +
          '<span class="vw-badge">' + (state.mode === "asc" ? "Ascendancy · " + (variant.ascNodes.length - 1) + " pts" : activeSeq.length + " / " + maxPts + " pts alloués") + "</span>" +
        "</div>" +
        '<div class="vw-tabs" role="tablist">' + tabsHtml + "</div>" +
        '<div class="vw-summary"><strong>' + esc(variant.label) + " :</strong> " + esc(variant.summary) + "</div>" +
        '<div class="vw-tree-toolbar">' +
          '<div class="vw-tree-group">' +
            '<button type="button" class="vw-btn' + (state.mode === "main" ? " is-active" : "") + '" data-tree-mode="main">Arbre Principal</button>' +
            '<button type="button" class="vw-btn' + (state.mode === "asc" ? " is-active" : "") + '" data-tree-mode="asc">Ascendancy (Varashta)</button>' +
          "</div>" +
          (state.mode === "main"
            ? '<div class="vw-tree-group">' +
                '<button type="button" class="vw-btn' + (state.filter === "all" ? " is-active" : "") + '" data-tree-filter="all">Tous</button>' +
                '<button type="button" class="vw-btn' + (state.filter === "minion" ? " is-active" : "") + '" data-tree-filter="minion">Minions &amp; Djinns</button>' +
                '<button type="button" class="vw-btn' + (state.filter === "defense" ? " is-active" : "") + '" data-tree-filter="defense">Energy Shield</button>' +
                '<button type="button" class="vw-btn' + (state.filter === "core" ? " is-active" : "") + '" data-tree-filter="core">Keystones &amp; Joyaux</button>' +
              "</div>"
            : "") +
          '<div class="vw-tree-group">' +
            '<input type="search" class="vw-search" id="vw-node-search" placeholder="Chercher un notable…" value="' + esc(state.search) + '">' +
            '<button type="button" class="vw-btn" data-zoom="in" title="Zoomer">+</button>' +
            '<button type="button" class="vw-btn" data-zoom="out" title="Dézoomer">−</button>' +
            '<button type="button" class="vw-btn" data-zoom="reset" title="Recadrer">Recadrer</button>' +
          "</div>" +
        "</div>" +
        (state.mode === "main"
          ? '<div class="vw-slider-bar">' +
              '<label for="vw-step-range"><strong>Progression pas à pas :</strong></label>' +
              '<input id="vw-step-range" type="range" min="1" max="' + maxPts + '" value="' + state.stepLimit + '">' +
              '<span><strong>' + state.stepLimit + "</strong> / " + maxPts + " points</span>" +
            "</div>"
          : "") +
        '<div class="vw-tree-stage">' +
          '<div class="vw-svg-wrap" id="vw-svg-wrap">' +
            '<svg id="vw-tree-svg" viewBox="' + vbStr + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Arbre de talents Path of Exile 2 version 1.0">' +
              (edgeOff.length ? '<path d="' + edgeOff.join(" ") + '" fill="none" stroke="var(--poe-edge-off)" stroke-width="' + edgeWOff + '" stroke-linecap="round"/>' : "") +
              (edgeOn.length ? '<path d="' + edgeOn.join(" ") + '" fill="none" stroke="var(--poe-edge-on)" stroke-width="' + edgeWOn + '" stroke-linecap="round"/>' : "") +
              offNodesSvg.join("") +
              onNodesSvg.join("") +
            "</svg>" +
            '<div class="vw-legend">' +
              '<span class="vw-legend-item"><span class="vw-dot" style="background:var(--poe-start-on)"></span>Départ</span>' +
              '<span class="vw-legend-item"><span class="vw-dot" style="background:var(--poe-keystone-on)"></span>Keystone</span>' +
              '<span class="vw-legend-item"><span class="vw-dot" style="background:var(--poe-notable-on)"></span>Notable</span>' +
              '<span class="vw-legend-item"><span class="vw-dot" style="background:var(--poe-jewel-on)"></span>Joyau</span>' +
              '<span class="vw-legend-item"><span class="vw-dot" style="background:var(--poe-node-on)"></span>Passif</span>' +
            "</div>" +
          "</div>" +
          '<aside class="vw-tree-inspector" id="vw-tree-inspector">' +
            buildInspectorHtml(state.selectedNodeId, variant, allocIndexMap) +
          "</aside>" +
        "</div>" +
        '<div class="vw-notables-drawer">' +
          "<h5>Keystones, Joyaux &amp; Notables alloués dans cette vue (" + activeChips.length + ") — cliquez pour centrer sur l'arbre :</h5>" +
          '<div class="vw-notable-chips">' + chipsHtml + "</div>" +
        "</div>";

      // Bind variant tabs
      rootEl.querySelectorAll("[data-tree-variant]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.variantId = btn.dataset.treeVariant;
          state.stepLimit = 999;
          state.selectedNodeId = null;
          render(true);
        });
      });

      // Bind mode toggle
      rootEl.querySelectorAll("[data-tree-mode]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.mode = btn.dataset.treeMode;
          state.selectedNodeId = null;
          render(true);
        });
      });

      // Bind filters
      rootEl.querySelectorAll("[data-tree-filter]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.filter = btn.dataset.treeFilter;
          render(false);
        });
      });

      // Bind search
      var searchEl = rootEl.querySelector("#vw-node-search");
      if (searchEl) {
        searchEl.addEventListener("input", function () {
          state.search = searchEl.value;
          var pos = searchEl.selectionStart;
          render(false);
          var nextInput = rootEl.querySelector("#vw-node-search");
          if (nextInput) {
            nextInput.focus();
            try { nextInput.setSelectionRange(pos, pos); } catch (e) {}
          }
        });
      }

      // Bind step slider
      var sliderEl = rootEl.querySelector("#vw-step-range");
      if (sliderEl) {
        sliderEl.addEventListener("input", function () {
          state.stepLimit = Number(sliderEl.value);
          render(false);
        });
      }

      // Bind zoom controls
      function applyZoom(factor) {
        var cx = state.vb.x + state.vb.w / 2;
        var cy = state.vb.y + state.vb.h / 2;
        var nw = Math.max(400, Math.min(24000, state.vb.w * factor));
        var nh = Math.max(300, Math.min(20000, state.vb.h * factor));
        state.vb = { x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh };
        var svg = rootEl.querySelector("#vw-tree-svg");
        if (svg) svg.setAttribute("viewBox", state.vb.x.toFixed(1) + " " + state.vb.y.toFixed(1) + " " + state.vb.w.toFixed(1) + " " + state.vb.h.toFixed(1));
      }

      rootEl.querySelectorAll("[data-zoom]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var z = btn.dataset.zoom;
          if (z === "in") applyZoom(0.75);
          else if (z === "out") applyZoom(1.33);
          else render(true);
        });
      });

      // Bind pan & wheel zoom on SVG wrapper
      var wrap = rootEl.querySelector("#vw-svg-wrap");
      var svgEl = rootEl.querySelector("#vw-tree-svg");
      var inspector = rootEl.querySelector("#vw-tree-inspector");

      if (wrap && svgEl) {
        var dragging = false;
        var startClient = null;
        var startVb = null;
        wrap.addEventListener("pointerdown", function (ev) {
          if (ev.target && ev.target.classList && ev.target.classList.contains("vw-t-node")) return;
          dragging = true;
          startClient = { x: ev.clientX, y: ev.clientY };
          startVb = { x: state.vb.x, y: state.vb.y, w: state.vb.w, h: state.vb.h };
          wrap.classList.add("is-panning");
          try { wrap.setPointerCapture(ev.pointerId); } catch (e) {}
        });
        wrap.addEventListener("pointermove", function (ev) {
          if (!dragging) return;
          var rect = wrap.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var scale = Math.max(startVb.w / rect.width, startVb.h / rect.height);
          state.vb.x = startVb.x - (ev.clientX - startClient.x) * scale;
          state.vb.y = startVb.y - (ev.clientY - startClient.y) * scale;
          svgEl.setAttribute("viewBox", state.vb.x.toFixed(1) + " " + state.vb.y.toFixed(1) + " " + state.vb.w.toFixed(1) + " " + state.vb.h.toFixed(1));
        });
        wrap.addEventListener("pointerup", function () {
          dragging = false;
          wrap.classList.remove("is-panning");
        });
        wrap.addEventListener("wheel", function (ev) {
          ev.preventDefault();
          applyZoom(ev.deltaY > 0 ? 1.15 : 0.87);
        }, { passive: false });

        // Hover & click on nodes
        svgEl.addEventListener("mouseover", function (ev) {
          var t = ev.target;
          if (!t || !t.dataset || !t.dataset.nid) return;
          if (inspector) inspector.innerHTML = buildInspectorHtml(t.dataset.nid, variant, allocIndexMap);
        });
        svgEl.addEventListener("click", function (ev) {
          var t = ev.target;
          if (!t || !t.dataset || !t.dataset.nid) return;
          state.selectedNodeId = t.dataset.nid;
          render(false);
        });
      }

      // Bind focus chips (center camera on clicked Notable / Keystone)
      rootEl.querySelectorAll("[data-focus-node]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          var nid = chip.dataset.focusNode;
          var n = dict[nid];
          state.selectedNodeId = nid;
          if (n) {
            var zoomW = state.mode === "asc" ? 1800 : 2800;
            var zoomH = state.mode === "asc" ? 1300 : 2100;
            state.vb = { x: n.x - zoomW / 2, y: n.y - zoomH / 2, w: zoomW, h: zoomH };
          }
          render(false);
        });
      });
    }

    render(true);
  }

  function enhance(root) {
    if (!root) return;
    root.querySelectorAll('[data-widget="poe2-varashta-gear"]').forEach(mountGearExplorer);
    root.querySelectorAll('[data-widget="poe2-varashta-tree"]').forEach(mountPassiveTree);
  }

  window.varashtaWidgets = { enhance: enhance };
})();
