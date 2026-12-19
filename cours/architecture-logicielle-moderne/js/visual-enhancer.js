(function () {
  "use strict";
  var ICONS = {
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/>',
    keypoint: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    example: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    analogy: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    warning: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
  };
  var DEFAULT_CH_ICONS = ["compass", "shield", "code", "layers", "bolt", "cpu", "shield"];

  function svg(name, size) {
    var p = ICONS[name] || ICONS.layers;
    var s = size || 14;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>";
  }

  var lb = null;
  function openLightbox(src, alt, cap) {
    if (!lb) {
      lb = document.createElement("div");
      lb.className = "lightbox-overlay";
      lb.innerHTML = '<button type="button" class="lightbox-close" aria-label="Fermer">×</button><img class="lightbox-img" src="" alt=""><div class="lightbox-caption"></div>';
      document.body.appendChild(lb);
      lb.querySelector(".lightbox-close").addEventListener("click", function () { lb.classList.remove("is-open"); });
      lb.addEventListener("click", function (e) { if (e.target === lb) lb.classList.remove("is-open"); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") lb.classList.remove("is-open"); });
    }
    lb.querySelector(".lightbox-img").src = src;
    lb.querySelector(".lightbox-img").alt = alt || "";
    lb.querySelector(".lightbox-caption").textContent = cap || alt || "";
    lb.classList.add("is-open");
  }

  function enhanceAll() {
    var c = window.COURSE_DATA;
    if (!c) return;
    var main = document.getElementById("main-content");
    var nav = document.getElementById("sidebar-nav");

    if (main) {
      // Hero Banner on home
      var hero = main.querySelector(".hero");
      if (hero && c.heroImage && !hero.querySelector(".hero-banner")) {
        hero.insertAdjacentHTML(
          "afterbegin",
          '<div class="hero-banner"><img src="' + c.heroImage + '" alt="' + (c.heroImageAlt || c.title) + '"></div>'
        );
      }

      // Chapter card icons on home
      main.querySelectorAll(".chapter-card__title, .chapter-overview__title").forEach(function (el, idx) {
        if (el.querySelector(".chapter-icon-badge")) return;
        var ch = c.chapters[idx];
        var ic = (ch && ch.icon) || DEFAULT_CH_ICONS[idx % DEFAULT_CH_ICONS.length];
        el.insertAdjacentHTML("afterbegin", '<span class="chapter-icon-badge">' + svg(ic, 14) + "</span>");
      });

      // Callout icons
      [
        [".callout--key-point", "keypoint"],
        [".callout--example", "example"],
        [".callout--analogy", "analogy"],
        [".callout--warning", "warning"]
      ].forEach(function (pair) {
        main.querySelectorAll(pair[0] + " .callout__title, " + pair[0] + " .callout-title").forEach(function (el) {
          if (el.querySelector(".callout-icon")) return;
          el.insertAdjacentHTML("afterbegin", '<span class="callout-icon">' + svg(pair[1], 14) + "</span>");
        });
      });

      // Lightbox binding
      main.querySelectorAll(".course-figure img, .hero-banner img").forEach(function (img) {
        if (img.dataset.lbBound) return;
        img.dataset.lbBound = "1";
        img.addEventListener("click", function () {
          var fig = img.closest("figure");
          var cap = fig && fig.querySelector("figcaption")
            ? fig.querySelector("figcaption").textContent.replace(/Cliquer pour agrandir/i, "").trim()
            : img.alt;
          openLightbox(img.src, img.alt, cap);
        });
      });
    }

    if (nav) {
      nav.querySelectorAll(".nav-chapter__title").forEach(function (el, idx) {
        if (el.querySelector(".nav-chapter-icon")) return;
        var ch = c.chapters[idx];
        var ic = (ch && ch.icon) || DEFAULT_CH_ICONS[idx % DEFAULT_CH_ICONS.length];
        el.insertAdjacentHTML("afterbegin", '<span class="nav-chapter-icon">' + svg(ic, 13) + "</span>");
      });
    }
  }

  var mainEl = document.getElementById("main-content");
  var navEl = document.getElementById("sidebar-nav");
  if (window.MutationObserver) {
    var obs = new MutationObserver(enhanceAll);
    if (mainEl) obs.observe(mainEl, { childList: true });
    if (navEl) obs.observe(navEl, { childList: true });
  }
  enhanceAll();
})();

/* === INTERACTIVE-KIT PAYLOAD === */
(function () {
  var c = window.COURSE_DATA;
  if (!c) return;
  c.glossary = {"Port":{"short":"Interface définie par le cœur métier qui décrit un besoin (ex. sauvegarder une commande) sans connaître la technologie derrière.","lessonId":"ch-2-1"},"Adapter":{"short":"Implémentation technique concrète d'un Port (SQL, HTTP, Kafka, mock de test) interchangeable sans toucher au domaine.","lessonId":"ch-2-1"},"Clean Architecture":{"short":"Organisation en cercles concentriques où les dépendances pointent uniquement vers l'intérieur (vers les règles métier).","lessonId":"ch-2-2"},"Vertical Slice":{"short":"Découpage par fonctionnalité métier de bout en bout (requête → handler → BDD) plutôt que par couches techniques horizontales.","lessonId":"ch-3-1"},"CQRS":{"short":"Command Query Responsibility Segregation : séparation des modèles d'écriture (Commands) et de lecture optimisée (Queries).","lessonId":"ch-4-2"},"Monolithe Modulaire":{"short":"Application déployée en un seul binaire mais strictement découpée en modules métier isolés aux frontières explicites.","lessonId":"ch-4-1"},"Bounded Context":{"short":"Frontière explicite (DDD) à l'intérieur de laquelle un modèle métier et son vocabulaire ont un sens unique et cohérent.","lessonId":"ch-4-1"},"Outbox":{"short":"Pattern garantissant la publication fiable d'événements en écrivant l'événement dans la même transaction BDD que l'état métier.","lessonId":"ch-4-2"}};
  c.conceptMap = {"width":900,"height":120,"nodes":[{"id":"ch-1","num":1,"x":8,"y":30,"label":"Fondamentaux","sub":"Couplage · Cohésion"},{"id":"ch-2","num":2,"x":186,"y":30,"label":"Hexagonale & Clean","sub":"Ports & Adapters"},{"id":"ch-3","num":3,"x":364,"y":30,"label":"Vertical Slice","sub":"Par fonctionnalité"},{"id":"ch-4","num":4,"x":542,"y":30,"label":"Modulaire & CQRS","sub":"Événements · Scale"},{"id":"ch-5","num":5,"x":716,"y":30,"label":"Choisir & Évoluer","sub":"ADR · Compromis"}],"edges":[["ch-1","ch-2"],["ch-2","ch-3"],["ch-3","ch-4"],["ch-4","ch-5"],["ch-1","ch-3"]]};
  var extras = {"sec-2-1-1":"<div class=\"curiosity-card\"><div class=\"curiosity-kicker\">Prédis avant de révéler</div><p class=\"curiosity-q\">Dans une Architecture Hexagonale, qui possède l'interface <code>OrderRepository</code> : la couche Base de Données ou le Domaine Métier ?</p><button type=\"button\" class=\"curiosity-btn\">Révéler l'intuition</button><div class=\"curiosity-a\" hidden><p><strong>Le Domaine Métier !</strong> C'est l'Inversion de Dépendance (DIP) : le domaine définit le <code>Port</code> dont il a besoin, et la couche infrastructure vient s'y brancher en implémentant un <code>Adapter</code>.</p></div></div>","sec-4-1-1":"<div class=\"compare-card\" data-title=\"Démarrer un produit métier complexe avec une petite équipe\" data-labels=\"Microservices dès le jour 1|Monolithe Modulaire d'abord\"><div class=\"compare-pane\" data-pane=\"0\"><p>Coût immédiat en réseau, déploiements distribués, transactions impossibles et latence — souvent sur des frontières métier encore floues.</p></div><div class=\"compare-pane\" data-pane=\"1\" hidden><p>Un seul déploiement simple, appels en mémoire, frontières strictes par modules : vous pouvez extraire un module en service le jour où le besoin est prouvé.</p></div></div>"};
  (c.chapters || []).forEach(function (ch) {
    (ch.subchapters || []).forEach(function (sub) {
      (sub.sections || []).forEach(function (sec) {
        if (extras[sec.id] && sec.contentHtml.indexOf(extras[sec.id].slice(0, 35)) === -1) {
          sec.contentHtml += "\n" + extras[sec.id];
        }
      });
    });
  });
  if (window.interactiveKit && window.interactiveKit.autoAttach) {
    window.interactiveKit.autoAttach();
  }
})();
