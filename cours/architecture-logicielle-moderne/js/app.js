(function () {
  "use strict";

  const course = window.COURSE_DATA;
  if (!course) {
    document.getElementById("main-content").innerHTML =
      "<p>Erreur : impossible de charger les données du cours (js/course-data.js).</p>";
    return;
  }

  const STORAGE_KEY = "web_to_course::" + course.id;
  const PASSING_SCORE = course.passingScorePercent || 70;

  // Flat index of subchapters for quick lookup & prev/next navigation
  const flatSubchapters = [];
  const chapterById = {};
  const subchapterById = {};

  course.chapters.forEach((chapter) => {
    chapter.durationMinutes = chapter.subchapters.reduce(
      (sum, sc) => sum + sc.durationMinutes,
      0
    );
    chapterById[chapter.id] = chapter;
    chapter.subchapters.forEach((sc) => {
      const entry = { chapter, subchapter: sc, flatIndex: flatSubchapters.length };
      flatSubchapters.push(entry);
      subchapterById[sc.id] = entry;
    });
  });

  course.totalDurationMinutes = course.chapters.reduce(
    (sum, ch) => sum + ch.durationMinutes,
    0
  );
  course.totalQuestions = flatSubchapters.reduce(
    (sum, item) => sum + item.subchapter.quiz.questions.length,
    0
  );
  course.totalSections = flatSubchapters.reduce(
    (sum, item) => sum + item.subchapter.sections.length,
    0
  );

  // ==================== STORAGE ====================

  function detectPreferredTheme() {
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function defaultState() {
    return {
      lastSubchapterId: null,
      visited: [],
      quizResults: {},
      theme: detectPreferredTheme(),
      openChapters: course.chapters.map((c) => c.id),
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage restrictions on file://
    }
  }

  let state = loadState();
  let activeObserver = null;
  let currentRoute = { view: "home" };

  // ==================== HELPERS ====================

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDuration(minutes) {
    if (minutes < 60) return minutes + " min";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? h + " h" : h + "h " + String(m).padStart(2, "0");
  }

  function clockSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
  }

  function chevronSvg() {
    return '<svg class="nav-chapter__chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
  }

  function getSubchapterStatus(subId) {
    const res = state.quizResults[subId];
    if (res && res.passed) return "passed";
    if (state.visited.includes(subId)) return "visited";
    return "unstarted";
  }

  function statusDotHtml(subId) {
    const st = getSubchapterStatus(subId);
    if (st === "passed") {
      return '<span class="status-dot status-dot--passed" title="Questionnaire validé">✓</span>';
    }
    if (st === "visited") {
      return '<span class="status-dot status-dot--visited" title="En cours"></span>';
    }
    return '<span class="status-dot" title="Non commencé"></span>';
  }

  function applyTheme(theme) {
    const resolved = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", resolved);
    state.theme = resolved;
    saveState();

    const icon = resolved === "dark" ? "☀" : "☾";
    const label = resolved === "dark" ? "Mode clair" : "Mode sombre";
    const iconEl = document.getElementById("theme-toggle-icon");
    const labelEl = document.getElementById("theme-toggle-label");
    const topIconEl = document.getElementById("topbar-theme-icon");
    const topLabelEl = document.getElementById("topbar-theme-label");
    if (iconEl) iconEl.textContent = icon;
    if (labelEl) labelEl.textContent = label;
    if (topIconEl) topIconEl.textContent = icon;
    if (topLabelEl) topLabelEl.textContent = label;
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("is-open");
    document.getElementById("sidebar-backdrop").classList.remove("is-open");
    document.getElementById("menu-toggle").setAttribute("aria-expanded", "false");
  }

  // ==================== SIDEBAR ====================

  function renderSidebar() {
    document.getElementById("sidebar-course-title").textContent = course.title;
    document.getElementById("sidebar-total-duration").innerHTML =
      clockSvg() + " " + formatDuration(course.totalDurationMinutes);

    const passedCount = flatSubchapters.filter(
      (item) => getSubchapterStatus(item.subchapter.id) === "passed"
    ).length;
    const totalCount = flatSubchapters.length;
    const pct = totalCount ? Math.round((passedCount / totalCount) * 100) : 0;

    document.getElementById("sidebar-progress-text").textContent =
      passedCount + " / " + totalCount + " validés";
    document.getElementById("sidebar-progress-fill").style.width = pct + "%";

    const nav = document.getElementById("sidebar-nav");
    let html =
      '<a href="#home" class="nav-home-link' +
      (currentRoute.view === "home" ? " is-active" : "") +
      '">Accueil du cours</a>';

    course.chapters.forEach((chapter) => {
      const isOpen = state.openChapters.includes(chapter.id);
      const chPassed = chapter.subchapters.filter(
        (sc) => getSubchapterStatus(sc.id) === "passed"
      ).length;

      html +=
        '<div class="nav-chapter' +
        (isOpen ? " is-open" : "") +
        '" data-chapter-id="' +
        chapter.id +
        '">' +
        '<button type="button" class="nav-chapter__toggle" aria-expanded="' +
        isOpen +
        '">' +
        '<span class="nav-chapter__left">' +
        chevronSvg() +
        '<span class="nav-chapter__title">Ch. ' +
        chapter.number +
        " — " +
        escapeHtml(chapter.title) +
        "</span>" +
        "</span>" +
        '<span class="nav-chapter__meta">' +
        "<span>" +
        formatDuration(chapter.durationMinutes) +
        "</span>" +
        "<span>" +
        chPassed +
        "/" +
        chapter.subchapters.length +
        "</span>" +
        "</span>" +
        "</button>" +
        '<ul class="nav-chapter__list">';

      chapter.subchapters.forEach((sc) => {
        const isActive =
          currentRoute.view === "lesson" && currentRoute.subId === sc.id;
        const res = state.quizResults[sc.id];
        html +=
          '<li><a href="#lesson/' +
          sc.id +
          '" class="nav-subchapter' +
          (isActive ? " is-active" : "") +
          '">' +
          '<span class="nav-subchapter__left">' +
          statusDotHtml(sc.id) +
          '<span><span class="nav-subchapter__code">' +
          escapeHtml(sc.code) +
          "</span> " +
          escapeHtml(sc.title) +
          "</span>" +
          "</span>" +
          '<span class="nav-subchapter__right">' +
          "<span>" +
          sc.durationMinutes +
          " min</span>" +
          (res && res.passed
            ? '<span class="nav-score-pill">' + res.percent + "%</span>"
            : "") +
          "</span>" +
          "</a></li>";
      });

      html += "</ul></div>";
    });

    nav.innerHTML = html;

    nav.querySelectorAll(".nav-chapter__toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const parent = btn.closest(".nav-chapter");
        const chId = parent.getAttribute("data-chapter-id");
        const nowOpen = !parent.classList.contains("is-open");
        parent.classList.toggle("is-open", nowOpen);
        btn.setAttribute("aria-expanded", String(nowOpen));
        if (nowOpen) {
          if (!state.openChapters.includes(chId)) state.openChapters.push(chId);
        } else {
          state.openChapters = state.openChapters.filter((id) => id !== chId);
        }
        saveState();
      });
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileSidebar);
    });
  }

  // ==================== BREADCRUMB ====================

  function renderBreadcrumb(segments) {
    const el = document.getElementById("breadcrumb");
    const html = segments
      .map((seg, idx) => {
        const isLast = idx === segments.length - 1;
        const sep =
          idx > 0
            ? '<span class="breadcrumb__sep" aria-hidden="true">›</span>'
            : "";
        if (isLast || !seg.href) {
          return (
            sep +
            '<span class="breadcrumb__item breadcrumb__item--current" aria-current="page">' +
            escapeHtml(seg.label) +
            "</span>"
          );
        }
        return (
          sep +
          '<span class="breadcrumb__item"><a class="breadcrumb__link" href="' +
          seg.href +
          '">' +
          escapeHtml(seg.label) +
          "</a></span>"
        );
      })
      .join("");
    el.innerHTML = html;
  }

  // ==================== VIEWS ====================

  function renderHome() {
    document.getElementById("local-toc").hidden = true;
    renderBreadcrumb([{ label: "Accueil du cours" }]);

    const firstSub = flatSubchapters[0].subchapter;
    const resumeEntry =
      state.lastSubchapterId && subchapterById[state.lastSubchapterId]
        ? subchapterById[state.lastSubchapterId]
        : null;
    const passedCount = flatSubchapters.filter(
      (item) => getSubchapterStatus(item.subchapter.id) === "passed"
    ).length;

    let html =
      '<section class="hero">' +
      '<div class="hero__badges">' +
      '<span class="pill-badge">' +
      escapeHtml(course.level) +
      "</span>" +
      '<span class="duration-badge">' +
      clockSvg() +
      " " +
      formatDuration(course.totalDurationMinutes) +
      "</span>" +
      '<span class="duration-badge">Questionnaires uniquement (0 exercice)</span>' +
      "</div>" +
      '<h1 class="hero__title">' +
      escapeHtml(course.title) +
      "</h1>" +
      '<p class="hero__subtitle">' +
      escapeHtml(course.subtitle) +
      "</p>" +
      '<div class="hero__actions">' +
      (resumeEntry
        ? '<a class="btn btn--primary" href="#lesson/' +
          resumeEntry.subchapter.id +
          '">Reprendre : ' +
          escapeHtml(resumeEntry.subchapter.code) +
          " " +
          escapeHtml(resumeEntry.subchapter.title) +
          " →</a>" +
          '<a class="btn btn--secondary" href="#lesson/' +
          firstSub.id +
          '">Recommencer au début</a>'
        : '<a class="btn btn--primary" href="#lesson/' +
          firstSub.id +
          '">Commencer le cours →</a>') +
      "</div>" +
      "</section>";

    html +=
      '<div class="stats-grid">' +
      '<div class="stat-card"><div class="stat-card__value">' +
      course.chapters.length +
      '</div><div class="stat-card__label">Chapitres</div></div>' +
      '<div class="stat-card"><div class="stat-card__value">' +
      flatSubchapters.length +
      '</div><div class="stat-card__label">Sous-chapitres</div></div>' +
      '<div class="stat-card"><div class="stat-card__value">' +
      course.totalQuestions +
      '</div><div class="stat-card__label">Questions de validation</div></div>' +
      '<div class="stat-card"><div class="stat-card__value">' +
      passedCount +
      "/" +
      flatSubchapters.length +
      '</div><div class="stat-card__label">Sous-chapitres validés</div></div>' +
      "</div>";

    html +=
      '<section class="objectives-box">' +
      "<h2>Ce que vous allez maîtriser</h2>" +
      "<ul>" +
      course.objectives.map((obj) => "<li>" + escapeHtml(obj) + "</li>").join("") +
      "</ul>" +
      "</section>";

    html += '<section aria-label="Programme du cours">';
    course.chapters.forEach((chapter) => {
      html +=
        '<article class="chapter-card">' +
        '<div class="chapter-card__head">' +
        "<div>" +
        '<div class="chapter-card__eyebrow">Chapitre ' +
        chapter.number +
        "</div>" +
        '<h2 class="chapter-card__title"><a href="#chapter/' +
        chapter.id +
        '">' +
        escapeHtml(chapter.title) +
        "</a></h2>" +
        "</div>" +
        '<span class="duration-badge">' +
        clockSvg() +
        " " +
        formatDuration(chapter.durationMinutes) +
        "</span>" +
        "</div>" +
        '<p class="chapter-card__summary">' +
        escapeHtml(chapter.summary) +
        "</p>" +
        '<ul class="subchapter-list">';

      chapter.subchapters.forEach((sc) => {
        const res = state.quizResults[sc.id];
        html +=
          '<li><a class="subchapter-row" href="#lesson/' +
          sc.id +
          '">' +
          '<span class="subchapter-row__left">' +
          statusDotHtml(sc.id) +
          '<span class="subchapter-row__code">' +
          escapeHtml(sc.code) +
          "</span>" +
          "<span>" +
          escapeHtml(sc.title) +
          "</span>" +
          "</span>" +
          '<span class="subchapter-row__right">' +
          (res && res.passed
            ? '<span class="pill-badge pill-badge--success">' +
              res.percent +
              "%</span>"
            : "") +
          '<span class="duration-badge">' +
          clockSvg() +
          " " +
          sc.durationMinutes +
          " min</span>" +
          "</span>" +
          "</a></li>";
      });

      html += "</ul></article>";
    });
    html += "</section>";

    document.getElementById("main-content").innerHTML = html;
  }

  function renderChapter(chapterId) {
    const chapter = chapterById[chapterId];
    if (!chapter) {
      window.location.hash = "#home";
      return;
    }

    document.getElementById("local-toc").hidden = true;
    renderBreadcrumb([
      { label: "Accueil", href: "#home" },
      { label: "Chapitre " + chapter.number + " : " + chapter.title },
    ]);

    let html =
      '<header class="lesson-header">' +
      '<div class="lesson-header__meta">' +
      '<span class="pill-badge">Chapitre ' +
      chapter.number +
      "</span>" +
      '<span class="duration-badge">' +
      clockSvg() +
      " " +
      formatDuration(chapter.durationMinutes) +
      "</span>" +
      '<span class="duration-badge">' +
      chapter.subchapters.length +
      " sous-chapitres</span>" +
      "</div>" +
      '<h1 class="lesson-header__title">' +
      escapeHtml(chapter.title) +
      "</h1>" +
      '<p class="hero__subtitle" style="margin-top:12px;margin-bottom:0">' +
      escapeHtml(chapter.summary) +
      "</p>" +
      "</header>";

    chapter.subchapters.forEach((sc) => {
      const res = state.quizResults[sc.id];
      html +=
        '<article class="chapter-card">' +
        '<div class="chapter-card__head">' +
        "<div>" +
        '<div class="chapter-card__eyebrow">Sous-chapitre ' +
        escapeHtml(sc.code) +
        "</div>" +
        '<h2 class="chapter-card__title"><a href="#lesson/' +
        sc.id +
        '">' +
        escapeHtml(sc.title) +
        "</a></h2>" +
        "</div>" +
        '<span class="duration-badge">' +
        clockSvg() +
        " " +
        sc.durationMinutes +
        " min</span>" +
        "</div>" +
        '<ul class="subchapter-list">' +
        sc.sections
          .map(
            (sec) =>
              '<li><a class="subchapter-row" href="#lesson/' +
              sc.id +
              "/" +
              sec.id +
              '">' +
              '<span class="subchapter-row__left">' +
              '<span class="subchapter-row__code">' +
              escapeHtml(sec.code) +
              "</span>" +
              "<span>" +
              escapeHtml(sec.title) +
              "</span>" +
              "</span>" +
              "</a></li>"
          )
          .join("") +
        '<li><a class="subchapter-row" href="#lesson/' +
        sc.id +
        '/quiz-block">' +
        '<span class="subchapter-row__left">' +
        statusDotHtml(sc.id) +
        "<span><strong>Questionnaire " +
        escapeHtml(sc.code) +
        "</strong> (" +
        sc.quiz.questions.length +
        " questions)</span>" +
        "</span>" +
        (res && res.passed
          ? '<span class="pill-badge pill-badge--success">Validé · ' +
            res.percent +
            "%</span>"
          : '<span class="duration-badge">Seuil ' + PASSING_SCORE + "%</span>") +
        "</a></li>" +
        "</ul>" +
        "</article>";
    });

    document.getElementById("main-content").innerHTML = html;
  }

  function renderLesson(subId, anchorId) {
    const entry = subchapterById[subId];
    if (!entry) {
      window.location.hash = "#home";
      return;
    }

    const { chapter, subchapter, flatIndex } = entry;

    // Mark visited & ensure chapter open in sidebar
    if (!state.visited.includes(subId)) state.visited.push(subId);
    if (!state.openChapters.includes(chapter.id)) state.openChapters.push(chapter.id);
    state.lastSubchapterId = subId;
    saveState();

    const firstSection = subchapter.sections[0];
    const baseBreadcrumbs = [
      { label: "Accueil", href: "#home" },
      { label: "Ch. " + chapter.number + " : " + chapter.title, href: "#chapter/" + chapter.id },
      { label: subchapter.code + " " + subchapter.title, href: "#lesson/" + subchapter.id },
    ];
    renderBreadcrumb(
      baseBreadcrumbs.concat([
        { label: firstSection.code + " " + firstSection.title },
      ])
    );

    const existingResult = state.quizResults[subId];

    let html =
      '<header class="lesson-header">' +
      '<div class="lesson-header__meta">' +
      '<span class="pill-badge">Chapitre ' +
      chapter.number +
      " · Sous-chapitre " +
      escapeHtml(subchapter.code) +
      "</span>" +
      '<span class="duration-badge">' +
      clockSvg() +
      " " +
      subchapter.durationMinutes +
      " min</span>" +
      (existingResult && existingResult.passed
        ? '<span class="pill-badge pill-badge--success">Quiz validé (' +
          existingResult.percent +
          "%)</span>"
        : "") +
      "</div>" +
      '<h1 class="lesson-header__title">' +
      escapeHtml(subchapter.code) +
      " — " +
      escapeHtml(subchapter.title) +
      "</h1>" +
      "</header>";

    // Mobile / tablet collapsible TOC
    html +=
      '<details class="mobile-toc">' +
      "<summary>Dans ce sous-chapitre (" +
      subchapter.sections.length +
      " sections + questionnaire)</summary>" +
      "<ul>" +
      subchapter.sections
        .map(
          (sec) =>
            '<li><a href="#lesson/' +
            subId +
            "/" +
            sec.id +
            '"><strong>' +
            escapeHtml(sec.code) +
            "</strong> " +
            escapeHtml(sec.title) +
            "</a></li>"
        )
        .join("") +
      '<li><a href="#lesson/' +
      subId +
      '/quiz-block"><strong>Questionnaire ' +
      escapeHtml(subchapter.code) +
      "</strong></a></li>" +
      "</ul>" +
      "</details>";

    // Objectives
    html +=
      '<section class="objectives-box">' +
      "<h3>Objectifs de ce sous-chapitre</h3>" +
      "<ul>" +
      subchapter.objectives
        .map((obj) => "<li>" + escapeHtml(obj) + "</li>")
        .join("") +
      "</ul>" +
      "</section>";

    // Sections X.Y.1 .. X.Y.N
    subchapter.sections.forEach((sec) => {
      html +=
        '<section class="lesson-section" id="' +
        sec.id +
        '" data-section-label="' +
        escapeHtml(sec.code + " " + sec.title) +
        '">' +
        '<h2 class="lesson-section__heading">' +
        '<span class="lesson-section__code">' +
        escapeHtml(sec.code) +
        "</span>" +
        "<span>" +
        escapeHtml(sec.title) +
        "</span>" +
        "</h2>" +
        sec.contentHtml +
        "</section>";
    });

    // Sources
    if (subchapter.sources && subchapter.sources.length) {
      html +=
        '<section class="sources-box" aria-label="Sources">' +
        '<h3 class="sources-box__title">Sources & références</h3>' +
        "<ol>" +
        subchapter.sources
          .map(
            (src) =>
              '<li><a href="' +
              escapeHtml(src.url) +
              '" target="_blank" rel="noopener noreferrer">' +
              escapeHtml(src.title) +
              '</a> <span class="sources-box__publisher">— ' +
              escapeHtml(src.publisher) +
              "</span></li>"
          )
          .join("") +
        "</ol>" +
        "</section>";
    }

    // Quiz
    html += renderQuizHtml(subchapter);

    // Prev / Next navigation
    const prevEntry = flatIndex > 0 ? flatSubchapters[flatIndex - 1] : null;
    const nextEntry =
      flatIndex < flatSubchapters.length - 1
        ? flatSubchapters[flatIndex + 1]
        : null;

    html += '<nav class="lesson-nav" aria-label="Navigation entre sous-chapitres">';
    if (prevEntry) {
      html +=
        '<a class="lesson-nav__card" href="#lesson/' +
        prevEntry.subchapter.id +
        '">' +
        '<span class="lesson-nav__dir">← Précédent</span>' +
        '<span class="lesson-nav__title">' +
        escapeHtml(prevEntry.subchapter.code) +
        " " +
        escapeHtml(prevEntry.subchapter.title) +
        "</span>" +
        '<span class="lesson-nav__meta">' +
        prevEntry.subchapter.durationMinutes +
        " min</span>" +
        "</a>";
    } else {
      html +=
        '<a class="lesson-nav__card" href="#home">' +
        '<span class="lesson-nav__dir">← Retour</span>' +
        '<span class="lesson-nav__title">Accueil du cours</span>' +
        "</a>";
    }

    if (nextEntry) {
      html +=
        '<a class="lesson-nav__card lesson-nav__card--next" href="#lesson/' +
        nextEntry.subchapter.id +
        '">' +
        '<span class="lesson-nav__dir">Suivant →</span>' +
        '<span class="lesson-nav__title">' +
        escapeHtml(nextEntry.subchapter.code) +
        " " +
        escapeHtml(nextEntry.subchapter.title) +
        "</span>" +
        '<span class="lesson-nav__meta">' +
        nextEntry.subchapter.durationMinutes +
        " min</span>" +
        "</a>";
    } else {
      html +=
        '<a class="lesson-nav__card lesson-nav__card--next" href="#home">' +
        '<span class="lesson-nav__dir">Fin du cours</span>' +
        '<span class="lesson-nav__title">Voir le bilan sur l\'accueil →</span>' +
        "</a>";
    }
    html += "</nav>";

    document.getElementById("main-content").innerHTML = html;

    // Render desktop local TOC
    const tocEl = document.getElementById("local-toc");
    tocEl.hidden = false;
    tocEl.innerHTML =
      '<p class="local-toc__title">Dans ce sous-chapitre</p>' +
      '<ul class="local-toc__list">' +
      subchapter.sections
        .map(
          (sec, i) =>
            '<li><a class="local-toc__link' +
            (i === 0 ? " is-active" : "") +
            '" data-toc-target="' +
            sec.id +
            '" href="#lesson/' +
            subId +
            "/" +
            sec.id +
            '">' +
            escapeHtml(sec.code) +
            " " +
            escapeHtml(sec.title) +
            "</a></li>"
        )
        .join("") +
      '<li><a class="local-toc__link local-toc__link--quiz" data-toc-target="quiz-block" href="#lesson/' +
      subId +
      '/quiz-block">Questionnaire (' +
      subchapter.quiz.questions.length +
      ")</a></li>" +
      "</ul>";

    bindQuizEvents(subchapter, nextEntry);
    setupScrollSpy(baseBreadcrumbs);

    if (anchorId) {
      const target = document.getElementById(anchorId);
      if (target) {
        setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 40);
      }
    }
  }

  // ==================== QUIZ ENGINE ====================

  function renderQuizHtml(subchapter) {
    const qz = subchapter.quiz;
    let html =
      '<section class="quiz-card" id="quiz-block" data-section-label="Questionnaire ' +
      escapeHtml(subchapter.code) +
      '">' +
      '<div class="quiz-card__header">' +
      "<div>" +
      '<div class="quiz-card__eyebrow">Validation des connaissances</div>' +
      '<h2 class="quiz-card__title">' +
      escapeHtml(qz.title) +
      "</h2>" +
      '<p class="quiz-card__intro">' +
      escapeHtml(qz.intro) +
      "</p>" +
      "</div>" +
      '<span class="duration-badge">' +
      qz.questions.length +
      " questions · Seuil " +
      PASSING_SCORE +
      "%</span>" +
      "</div>" +
      '<form id="quiz-form" novalidate>';

    qz.questions.forEach((q, qIdx) => {
      const inputType = q.type === "multi" ? "checkbox" : "radio";
      const hint =
        q.type === "multi"
          ? "Plusieurs réponses possibles"
          : q.type === "boolean"
          ? "Vrai ou Faux"
          : "Une seule réponse";

      html +=
        '<div class="quiz-question" data-question-id="' +
        q.id +
        '">' +
        '<div class="quiz-question__header">' +
        '<p class="quiz-question__prompt">' +
        (qIdx + 1) +
        ". " +
        escapeHtml(q.prompt) +
        "</p>" +
        '<span class="quiz-question__hint">' +
        hint +
        "</span>" +
        "</div>" +
        '<div class="quiz-options">';

      q.options.forEach((opt, oIdx) => {
        const inputId = q.id + "-opt-" + oIdx;
        html +=
          '<label class="quiz-option" for="' +
          inputId +
          '">' +
          '<input type="' +
          inputType +
          '" id="' +
          inputId +
          '" name="' +
          q.id +
          '" value="' +
          oIdx +
          '" />' +
          "<span>" +
          escapeHtml(opt) +
          "</span>" +
          '<span class="quiz-option__marker" aria-hidden="true"></span>' +
          "</label>";
      });

      html +=
        '</div><div class="quiz-feedback" id="feedback-' +
        q.id +
        '" hidden></div></div>';
    });

    html +=
      '<div class="quiz-actions">' +
      '<button type="submit" class="btn btn--primary" id="quiz-submit-btn">Vérifier mes réponses</button>' +
      '<button type="button" class="btn btn--secondary" id="quiz-retry-btn" hidden>Recommencer le questionnaire</button>' +
      '<span class="quiz-warning" id="quiz-warning" hidden></span>' +
      "</div>" +
      '<div id="quiz-summary" hidden></div>' +
      "</form></section>";

    return html;
  }

  function bindQuizEvents(subchapter, nextEntry) {
    const form = document.getElementById("quiz-form");
    if (!form) return;

    const submitBtn = document.getElementById("quiz-submit-btn");
    const retryBtn = document.getElementById("quiz-retry-btn");
    const warningEl = document.getElementById("quiz-warning");
    const summaryEl = document.getElementById("quiz-summary");

    // Highlight selected options
    form.addEventListener("change", () => {
      warningEl.hidden = true;
      form.querySelectorAll(".quiz-option").forEach((label) => {
        const input = label.querySelector("input");
        label.classList.toggle("is-selected", input.checked);
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const questions = subchapter.quiz.questions;
      const unanswered = [];

      questions.forEach((q, idx) => {
        const checked = form.querySelectorAll('input[name="' + q.id + '"]:checked');
        if (checked.length === 0) unanswered.push(idx + 1);
      });

      if (unanswered.length > 0) {
        warningEl.textContent =
          "Merci de répondre à toutes les questions avant de valider (manquante" +
          (unanswered.length > 1 ? "s" : "") +
          " : n° " +
          unanswered.join(", ") +
          ").";
        warningEl.hidden = false;
        return;
      }

      warningEl.hidden = true;
      let correctCount = 0;

      questions.forEach((q) => {
        const inputs = Array.from(form.querySelectorAll('input[name="' + q.id + '"]'));
        const selected = inputs
          .filter((i) => i.checked)
          .map((i) => Number(i.value))
          .sort((a, b) => a - b);
        const expected = q.correctIndices.slice().sort((a, b) => a - b);
        const isCorrect =
          selected.length === expected.length &&
          selected.every((v, i) => v === expected[i]);

        if (isCorrect) correctCount++;

        inputs.forEach((input) => {
          input.disabled = true;
          const idx = Number(input.value);
          const label = input.closest(".quiz-option");
          const marker = label.querySelector(".quiz-option__marker");
          label.classList.remove("is-selected");

          if (expected.includes(idx)) {
            label.classList.add("is-correct");
            marker.textContent = "✓";
          } else if (input.checked) {
            label.classList.add("is-wrong");
            marker.textContent = "✗";
          }
        });

        const fb = document.getElementById("feedback-" + q.id);
        fb.hidden = false;
        fb.className =
          "quiz-feedback " +
          (isCorrect ? "quiz-feedback--correct" : "quiz-feedback--wrong");

        const refSection = subchapter.sections.find((s) => s.code === q.sectionRef);
        fb.innerHTML =
          '<div class="quiz-feedback__status">' +
          (isCorrect ? "✓ Bonne réponse" : "✗ Réponse à revoir") +
          "</div>" +
          "<div>" +
          escapeHtml(q.explanation) +
          "</div>" +
          (!isCorrect && refSection
            ? '<a class="quiz-feedback__ref" href="#lesson/' +
              subchapter.id +
              "/" +
              refSection.id +
              '">↑ Revoir la section ' +
              escapeHtml(refSection.code) +
              " — " +
              escapeHtml(refSection.title) +
              "</a>"
            : "");
      });

      const total = questions.length;
      const percent = Math.round((correctCount / total) * 100);
      const passed = percent >= PASSING_SCORE;

      const prev = state.quizResults[subchapter.id];
      const bestPercent = prev ? Math.max(prev.percent, percent) : percent;
      const bestScore = prev ? Math.max(prev.bestScore, correctCount) : correctCount;
      state.quizResults[subchapter.id] = {
        bestScore,
        total,
        percent: bestPercent,
        passed: (prev && prev.passed) || passed,
        attempts: (prev ? prev.attempts : 0) + 1,
      };
      saveState();
      renderSidebar();

      submitBtn.hidden = true;
      retryBtn.hidden = false;

      summaryEl.hidden = false;
      summaryEl.className =
        "quiz-summary " + (passed ? "quiz-summary--passed" : "quiz-summary--retry");
      summaryEl.innerHTML =
        "<div>" +
        '<div class="quiz-summary__score">' +
        correctCount +
        " / " +
        total +
        " (" +
        percent +
        "%)</div>" +
        '<div class="quiz-summary__text">' +
        (passed
          ? "Sous-chapitre validé ! Vous maîtrisez les notions clés."
          : "Seuil de validation : " +
            PASSING_SCORE +
            "%. Relisez les explications ci-dessus puis retentez le questionnaire.") +
        "</div>" +
        "</div>" +
        (nextEntry
          ? '<a class="btn btn--primary" href="#lesson/' +
            nextEntry.subchapter.id +
            '">Sous-chapitre suivant →</a>'
          : '<a class="btn btn--primary" href="#home">Retour à l\'accueil →</a>');
    });

    retryBtn.addEventListener("click", () => {
      renderLesson(subchapter.id, "quiz-block");
    });
  }

  // ==================== SCROLL SPY (DYNAMIC BREADCRUMB) ====================

  function setupScrollSpy(baseBreadcrumbs) {
    if (activeObserver) {
      activeObserver.disconnect();
      activeObserver = null;
    }

    const targets = Array.from(
      document.querySelectorAll(".lesson-section, #quiz-block")
    );
    if (!targets.length || typeof IntersectionObserver === "undefined") return;

    function setActive(el) {
      const label = el.getAttribute("data-section-label");
      if (label) {
        renderBreadcrumb(baseBreadcrumbs.concat([{ label }]));
      }
      document.querySelectorAll(".local-toc__link").forEach((link) => {
        link.classList.toggle(
          "is-active",
          link.getAttribute("data-toc-target") === el.id
        );
      });
    }

    activeObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActive(visible[0].target);
        }
      },
      { rootMargin: "-70px 0px -65% 0px", threshold: 0.01 }
    );

    targets.forEach((t) => activeObserver.observe(t));
  }

  // ==================== ROUTER ====================

  function handleRoute() {
    const raw = window.location.hash.replace(/^#/, "");
    const parts = raw ? raw.split("/") : ["home"];

    if (parts[0] === "chapter" && parts[1]) {
      currentRoute = { view: "chapter", chapterId: parts[1] };
      renderChapter(parts[1]);
      window.scrollTo(0, 0);
    } else if (parts[0] === "lesson" && parts[1]) {
      const sameLesson =
        currentRoute.view === "lesson" && currentRoute.subId === parts[1];
      currentRoute = { view: "lesson", subId: parts[1], anchorId: parts[2] || null };
      if (sameLesson && parts[2]) {
        const el = document.getElementById(parts[2]);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      } else {
        renderLesson(parts[1], parts[2] || null);
        if (!parts[2]) window.scrollTo(0, 0);
      }
    } else {
      currentRoute = { view: "home" };
      renderHome();
      window.scrollTo(0, 0);
    }

    renderSidebar();
  }

  // ==================== INIT ====================

  applyTheme(state.theme);

  document.getElementById("theme-toggle").addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  document.getElementById("topbar-theme-toggle").addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  document.getElementById("reset-progress").addEventListener("click", () => {
    if (window.confirm("Réinitialiser toute votre progression et vos scores ?")) {
      const savedTheme = state.theme;
      state = defaultState();
      state.theme = savedTheme;
      saveState();
      handleRoute();
    }
  });

  document.getElementById("menu-toggle").addEventListener("click", () => {
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    const isOpen = sidebar.classList.toggle("is-open");
    backdrop.classList.toggle("is-open", isOpen);
    document.getElementById("menu-toggle").setAttribute("aria-expanded", String(isOpen));
  });

  document
    .getElementById("sidebar-backdrop")
    .addEventListener("click", closeMobileSidebar);

  window.addEventListener("hashchange", handleRoute);
  handleRoute();
})();
