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
  c.glossary = {"record":{"short":"Type C# moderne immuable par défaut avec égalité par valeur générée automatiquement (idéal pour DTOs, Commands et Value Objects).","lessonId":"ch-1-2"},"async":{"short":"Modificateur de méthode autorisant l'utilisation de await pour libérer le thread pendant une opération I/O (BDD, HTTP).","lessonId":"ch-3-2"},"await":{"short":"Suspend la méthode asynchrone sans bloquer le thread jusqu'à ce que la Task associée se termine.","lessonId":"ch-3-2"},"IEnumerable":{"short":"Séquence itérable en mémoire (.NET) : les filtres LINQ s'exécutent côté C# après chargement des données.","lessonId":"ch-3-1"},"IQueryable":{"short":"Arbre d'expressions LINQ traduit en requête SQL par EF Core avant exécution en base de données.","lessonId":"ch-3-1"},"Scoped":{"short":"Durée de vie DI .NET : une seule instance créée par requête HTTP (standard pour DbContext et repositories).","lessonId":"ch-4-2"},"Singleton":{"short":"Durée de vie DI .NET : une instance unique partagée pour toute la durée de vie de l'application (doit être thread-safe).","lessonId":"ch-4-2"},"Middleware":{"short":"Maillon du pipeline HTTP ASP.NET Core traversé par chaque requête et chaque réponse (auth, logs, exceptions).","lessonId":"ch-4-1"}};
  c.conceptMap = {"width":900,"height":220,"nodes":[{"id":"ch-1","num":1,"x":40,"y":22,"label":"Types C# Modernes","sub":"record · init · null"},{"id":"ch-2","num":2,"x":358,"y":22,"label":"Interfaces & Contrats","sub":"Génériques · DIP"},{"id":"ch-3","num":3,"x":676,"y":22,"label":"Syntaxe Avancée","sub":"LINQ · async/await"},{"id":"ch-4","num":4,"x":40,"y":136,"label":"Cartographier un Repo","sub":"Program.cs · DI"},{"id":"ch-5","num":5,"x":358,"y":136,"label":"Clean / Hexagonale","sub":"Domain · Infra"},{"id":"ch-6","num":6,"x":676,"y":136,"label":"Monolithe & Flux","sub":"Suivre une requête"}],"edges":[["ch-1","ch-2"],["ch-2","ch-3"],["ch-3","ch-4"],["ch-4","ch-5"],["ch-5","ch-6"]]};
  var extras = {"sec-3-1-1":"<div class=\"compare-card\" data-title=\"Filtrer 100 000 clients avec EF Core\" data-labels=\"IEnumerable (en mémoire)|IQueryable (traduit en SQL)\"><div class=\"compare-pane\" data-pane=\"0\"><p>EF Core charge les <strong>100 000 lignes</strong> en RAM via <code>SELECT *</code>, puis le <code>.Where()</code> filtre côté C#.</p></div><div class=\"compare-pane\" data-pane=\"1\" hidden><p>Le <code>.Where()</code> est compilé en clause <code>WHERE</code> SQL : la base de données ne renvoie que les quelques lignes utiles.</p></div></div>"};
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
