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
  c.glossary = {
    "Ownership": { "short": "Règle centrale de Rust : chaque valeur a un propriétaire unique ; quand il sort du scope, la mémoire est libérée sans Garbage Collector.", "lessonId": "ch-3-1" },
    "Borrowing": { "short": "Emprunter une référence (&T immuable ou &mut T mutable) sans transférer la propriété de la valeur.", "lessonId": "ch-3-2" },
    "Move": { "short": "Transfert de propriété par défaut pour les types sur le tas (ex. String, Vec) : l'ancienne variable est invalidée à la compilation.", "lessonId": "ch-3-1" },
    "Slice": { "short": "Vue empruntée (&[T] ou &str) pointant vers une tranche contiguë d'une collection sans aucune copie mémoire.", "lessonId": "ch-3-3" },
    "Option": { "short": "Enum standard Some(T) | None remplaçant null pour forcer le traitement explicite de l'absence de valeur.", "lessonId": "ch-4-2" },
    "Result": { "short": "Enum standard Ok(T) | Err(E) pour la gestion d'erreurs récupérables, ergonomique grâce à l'opérateur ?.", "lessonId": "ch-5-2" },
    "Trait": { "short": "Contrat de comportement partagé (proche d'une interface) permettant le polymorphisme statique (zéro coût) ou dynamique (dyn Trait).", "lessonId": "ch-6-2" },
    "Lifetime": { "short": "Annotation ('a) permettant au Borrow Checker de prouver à la compilation qu'aucune référence ne survit à sa donnée.", "lessonId": "ch-6-3" },
    "Arc": { "short": "Atomic Reference Counted : pointeur intelligent permettant le partage multi-thread d'une donnée immuable (souvent couplé à Mutex).", "lessonId": "ch-7-2" },
    "Send": { "short": "Trait marqueur indiquant qu'une valeur peut être transférée en toute sécurité d'un thread à un autre.", "lessonId": "ch-7-2" },
    "Typestate": { "short": "Pattern qui encode les états d'un objet dans son type (PhantomData<State>) pour rendre les transitions invalides impossibles à compiler.", "lessonId": "ch-9-2" },
    "Cow": { "short": "Clone-on-Write (Cow<'a, T>) : emprunte sans allocation sur le chemin nominal et n'alloue qu'en cas de modification.", "lessonId": "ch-10-1" },
    "Pin": { "short": "Garantit qu'une valeur !Unpin (comme une Future auto-référentielle) ne sera plus déplacée en mémoire avant son Drop.", "lessonId": "ch-10-2" },
    "HRTB": { "short": "Higher-Ranked Trait Bound (for<'a> Fn(&'a str)) : borne valide pour tout lifetime choisi par la fonction appelée.", "lessonId": "ch-10-2" }
  };
  c.conceptMap = {
    "width": 900,
    "height": 330,
    "nodes": [
      { "id": "ch-1", "num": 1, "x": 14, "y": 18, "label": "Bases & Cargo", "sub": "let · mut · types" },
      { "id": "ch-2", "num": 2, "x": 242, "y": 18, "label": "Flux & Fonctions", "sub": "Expressions · match" },
      { "id": "ch-3", "num": 3, "x": 470, "y": 18, "label": "Ownership & Borrow", "sub": "Move · &T · Slices" },
      { "id": "ch-4", "num": 4, "x": 698, "y": 18, "label": "Structs & Enums", "sub": "Option · Pattern" },
      { "id": "ch-5", "num": 5, "x": 14, "y": 124, "label": "Collections & Err", "sub": "Vec · Result · ?" },
      { "id": "ch-6", "num": 6, "x": 242, "y": 124, "label": "Traits & Lifetimes", "sub": "Génériques · 'a" },
      { "id": "ch-7", "num": 7, "x": 470, "y": 124, "label": "Rust Avancé", "sub": "Arc · Async · Unsafe" },
      { "id": "ch-8", "num": 8, "x": 698, "y": 124, "label": "Prod : Tokio & Axum", "sub": "thiserror · serde" },
      { "id": "ch-9", "num": 9, "x": 110, "y": 230, "label": "Archi & Typestate", "sub": "Workspaces · dyn" },
      { "id": "ch-10", "num": 10, "x": 378, "y": 230, "label": "Perf & Bas Niveau", "sub": "Cow · Pin · Miri" },
      { "id": "ch-11", "num": 11, "x": 646, "y": 230, "label": "Dojo Rust N1→N5", "sub": "Speed-Reading · Audit" }
    ],
    "edges": [
      ["ch-1", "ch-2"], ["ch-2", "ch-3"], ["ch-3", "ch-4"], ["ch-4", "ch-5"],
      ["ch-5", "ch-6"], ["ch-6", "ch-7"], ["ch-7", "ch-8"], ["ch-8", "ch-9"],
      ["ch-9", "ch-10"], ["ch-10", "ch-11"], ["ch-3", "ch-6"], ["ch-6", "ch-9"]
    ]
  };
  var extras = {"sec-3-1-1":"<div class=\"curiosity-card\"><div class=\"curiosity-kicker\">Prédis avant de révéler</div><p class=\"curiosity-q\">Après <code>let s1 = String::from(\"rust\"); let s2 = s1;</code>, pourquoi <code>println!(\"{s1}\")</code> refuse-t-il de compiler ?</p><button type=\"button\" class=\"curiosity-btn\">Révéler l'intuition</button><div class=\"curiosity-a\" hidden><p>Parce que <code>String</code> possède un buffer sur le tas : l'assignation fait un <strong><code>Move</code></strong> (transfert de propriété) vers <code>s2</code> pour empêcher une double libération mémoire (<em>double free</em>) à la fin du scope.</p></div></div>","sec-3-2-1":"<div class=\"compare-card\" data-title=\"Passer une String à une fonction\" data-labels=\"Par valeur (Move)|Par référence immuable (&str / Borrowing)\"><div class=\"compare-pane\" data-pane=\"0\"><p><code>fn affiche(s: String)</code> consomme la propriété : l'appelant ne peut plus utiliser sa variable après l'appel.</p></div><div class=\"compare-pane\" data-pane=\"1\" hidden><p><code>fn affiche(s: &amp;str)</code> emprunte une vue en lecture seule sans copie : l'appelant garde la propriété et peut réutiliser sa <code>String</code> librement.</p></div></div>"};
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
