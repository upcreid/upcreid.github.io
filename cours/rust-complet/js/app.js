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

  const flatSubchapters = [];
  const chapterById = {};
  const subchapterById = {};

  course.chapters.forEach((chapter) => {
    chapter.durationMinutes = chapter.subchapters.reduce((sum, sc) => sum + sc.durationMinutes, 0);
    chapterById[chapter.id] = chapter;
    chapter.subchapters.forEach((sc) => {
      const entry = { chapter, subchapter: sc, flatIndex: flatSubchapters.length };
      flatSubchapters.push(entry);
      subchapterById[sc.id] = entry;
    });
  });

  course.totalDurationMinutes = course.chapters.reduce((sum, ch) => sum + ch.durationMinutes, 0);
  course.totalQuestions = flatSubchapters.reduce((sum, item) => sum + item.subchapter.quiz.questions.length, 0);
  course.totalSections = flatSubchapters.reduce((sum, item) => sum + item.subchapter.sections.length, 0);

  // ==================== STORAGE ====================

  function detectPreferredTheme() {
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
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
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  let state = loadState();
  let activeObserver = null;
  let currentRoute = { view: "home" };
  let codeBuilderState = {}; // { [questionId]: { pool: [id], solution: [id], locked: false } }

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
    if (st === "passed") return '<span class="status-dot status-dot--passed" title="Questionnaire validé">✓</span>';
    if (st === "visited") return '<span class="status-dot status-dot--visited" title="En cours"></span>';
    return '<span class="status-dot" title="Non commencé"></span>';
  }

  function deterministicShuffle(arr, seedStr) {
    const copy = arr.slice();
    let seed = 0;
    for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function applyTheme(theme) {
    const resolved = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", resolved);
    state.theme = resolved;
    saveState();
    const icon = resolved === "dark" ? "☀" : "☾";
    const label = resolved === "dark" ? "Mode clair" : "Mode sombre";
    ["theme-toggle-icon", "topbar-theme-icon"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = icon;
    });
    ["theme-toggle-label", "topbar-theme-label"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = label;
    });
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

    const passedCount = flatSubchapters.filter((item) => getSubchapterStatus(item.subchapter.id) === "passed").length;
    const totalCount = flatSubchapters.length;
    const pct = totalCount ? Math.round((passedCount / totalCount) * 100) : 0;

    document.getElementById("sidebar-progress-text").textContent = passedCount + " / " + totalCount + " validés";
    document.getElementById("sidebar-progress-fill").style.width = pct + "%";

    const nav = document.getElementById("sidebar-nav");
    let html =
      '<a href="#home" class="nav-home-link' +
      (currentRoute.view === "home" ? " is-active" : "") +
      '">Accueil du cours</a>';

    course.chapters.forEach((chapter) => {
      const isOpen = state.openChapters.includes(chapter.id);
      const chPassed = chapter.subchapters.filter((sc) => getSubchapterStatus(sc.id) === "passed").length;

      html +=
        '<div class="nav-chapter' + (isOpen ? " is-open" : "") + '" data-chapter-id="' + chapter.id + '">' +
        '<button type="button" class="nav-chapter__toggle" aria-expanded="' + isOpen + '">' +
        '<span class="nav-chapter__left">' + chevronSvg() +
        '<span class="nav-chapter__title">Ch. ' + chapter.number + " — " + escapeHtml(chapter.title) + "</span></span>" +
        '<span class="nav-chapter__meta"><span>' + formatDuration(chapter.durationMinutes) + "</span><span>" +
        chPassed + "/" + chapter.subchapters.length + "</span></span></button>" +
        '<ul class="nav-chapter__list">';

      chapter.subchapters.forEach((sc) => {
        const isActive = currentRoute.view === "lesson" && currentRoute.subId === sc.id;
        const res = state.quizResults[sc.id];
        html +=
          '<li><a href="#lesson/' + sc.id + '" class="nav-subchapter' + (isActive ? " is-active" : "") + '">' +
          '<span class="nav-subchapter__left">' + statusDotHtml(sc.id) +
          '<span><span class="nav-subchapter__code">' + escapeHtml(sc.code) + "</span> " + escapeHtml(sc.title) + "</span></span>" +
          '<span class="nav-subchapter__right"><span>' + sc.durationMinutes + " min</span>" +
          (res && res.passed ? '<span class="nav-score-pill">' + res.percent + "%</span>" : "") +
          "</span></a></li>";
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

    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMobileSidebar));
  }

  // ==================== BREADCRUMB ====================

  function renderBreadcrumb(segments) {
    const el = document.getElementById("breadcrumb");
    el.innerHTML = segments
      .map((seg, idx) => {
        const isLast = idx === segments.length - 1;
        const sep = idx > 0 ? '<span class="breadcrumb__sep" aria-hidden="true">›</span>' : "";
        if (isLast || !seg.href) {
          return sep + '<span class="breadcrumb__item breadcrumb__item--current" aria-current="page">' + escapeHtml(seg.label) + "</span>";
        }
        return sep + '<span class="breadcrumb__item"><a class="breadcrumb__link" href="' + seg.href + '">' + escapeHtml(seg.label) + "</a></span>";
      })
      .join("");
  }

  // ==================== VIEWS ====================

  function renderHome() {
    document.getElementById("local-toc").hidden = true;
    renderBreadcrumb([{ label: "Accueil du cours" }]);

    const firstSub = flatSubchapters[0].subchapter;
    const resumeEntry = state.lastSubchapterId && subchapterById[state.lastSubchapterId]
      ? subchapterById[state.lastSubchapterId] : null;
    const passedCount = flatSubchapters.filter((item) => getSubchapterStatus(item.subchapter.id) === "passed").length;
    const drillStats = window.ReadingDrills ? window.ReadingDrills.getStats() : { total: 0, done: 0 };

    let html =
      '<section class="hero">' +
      '<div class="hero__badges">' +
      '<span class="pill-badge">' + escapeHtml(course.level) + "</span>" +
      '<span class="duration-badge">' + clockSvg() + " " + formatDuration(course.totalDurationMinutes) + "</span>" +
      '<span class="duration-badge">Coloration Rust · Blocs de code · Exercices N1→N5</span>' +
      "</div>" +
      '<h1 class="hero__title">' + escapeHtml(course.title) + "</h1>" +
      '<p class="hero__subtitle">' + escapeHtml(course.subtitle) + "</p>" +
      '<div class="hero__actions">' +
      (resumeEntry
        ? '<a class="btn btn--primary" href="#lesson/' + resumeEntry.subchapter.id + '">Reprendre : ' +
          escapeHtml(resumeEntry.subchapter.code) + " " + escapeHtml(resumeEntry.subchapter.title) + " →</a>" +
          '<a class="btn btn--secondary" href="#lesson/' + firstSub.id + '">Recommencer au début</a>'
        : '<a class="btn btn--primary" href="#lesson/' + firstSub.id + '">Commencer le cours →</a>') +
      "</div></section>";

    html +=
      '<div class="stats-grid">' +
      '<div class="stat-card"><div class="stat-card__value">' + course.chapters.length + '</div><div class="stat-card__label">Chapitres</div></div>' +
      '<div class="stat-card"><div class="stat-card__value">' + flatSubchapters.length + '</div><div class="stat-card__label">Sous-chapitres</div></div>' +
      '<div class="stat-card"><div class="stat-card__value">' + drillStats.done + "/" + drillStats.total + '</div><div class="stat-card__label">Exercices de lecture</div></div>' +
      '<div class="stat-card"><div class="stat-card__value">' + passedCount + "/" + flatSubchapters.length + '</div><div class="stat-card__label">Quiz validés</div></div>' +
      "</div>";

    html +=
      '<section class="objectives-box"><h2>Ce que vous allez maîtriser</h2><ul>' +
      course.objectives.map((obj) => "<li>" + escapeHtml(obj) + "</li>").join("") +
      "</ul></section>";

    html += '<section aria-label="Programme du cours">';
    course.chapters.forEach((chapter) => {
      html +=
        '<article class="chapter-card"><div class="chapter-card__head"><div>' +
        '<div class="chapter-card__eyebrow">Chapitre ' + chapter.number + "</div>" +
        '<h2 class="chapter-card__title"><a href="#chapter/' + chapter.id + '">' + escapeHtml(chapter.title) + "</a></h2></div>" +
        '<span class="duration-badge">' + clockSvg() + " " + formatDuration(chapter.durationMinutes) + "</span></div>" +
        '<p class="chapter-card__summary">' + escapeHtml(chapter.summary) + '</p><ul class="subchapter-list">';

      chapter.subchapters.forEach((sc) => {
        const res = state.quizResults[sc.id];
        html +=
          '<li><a class="subchapter-row" href="#lesson/' + sc.id + '">' +
          '<span class="subchapter-row__left">' + statusDotHtml(sc.id) +
          '<span class="subchapter-row__code">' + escapeHtml(sc.code) + "</span>" +
          "<span>" + escapeHtml(sc.title) + "</span></span>" +
          '<span class="subchapter-row__right">' +
          (res && res.passed ? '<span class="pill-badge pill-badge--success">' + res.percent + "%</span>" : "") +
          '<span class="duration-badge">' + clockSvg() + " " + sc.durationMinutes + " min</span></span></a></li>";
      });
      html += "</ul></article>";
    });
    html += "</section>";

    document.getElementById("main-content").innerHTML = html;
  }

  function renderChapter(chapterId) {
    const chapter = chapterById[chapterId];
    if (!chapter) { window.location.hash = "#home"; return; }
    document.getElementById("local-toc").hidden = true;
    renderBreadcrumb([
      { label: "Accueil", href: "#home" },
      { label: "Chapitre " + chapter.number + " : " + chapter.title },
    ]);

    let html =
      '<header class="lesson-header"><div class="lesson-header__meta">' +
      '<span class="pill-badge">Chapitre ' + chapter.number + "</span>" +
      '<span class="duration-badge">' + clockSvg() + " " + formatDuration(chapter.durationMinutes) + "</span>" +
      '<span class="duration-badge">' + chapter.subchapters.length + " sous-chapitres</span></div>" +
      '<h1 class="lesson-header__title">' + escapeHtml(chapter.title) + "</h1>" +
      '<p class="hero__subtitle" style="margin-top:12px;margin-bottom:0">' + escapeHtml(chapter.summary) + "</p></header>";

    chapter.subchapters.forEach((sc) => {
      const res = state.quizResults[sc.id];
      html +=
        '<article class="chapter-card"><div class="chapter-card__head"><div>' +
        '<div class="chapter-card__eyebrow">Sous-chapitre ' + escapeHtml(sc.code) + "</div>" +
        '<h2 class="chapter-card__title"><a href="#lesson/' + sc.id + '">' + escapeHtml(sc.title) + "</a></h2></div>" +
        '<span class="duration-badge">' + clockSvg() + " " + sc.durationMinutes + " min</span></div>" +
        '<ul class="subchapter-list">' +
        sc.sections.map((sec) =>
          '<li><a class="subchapter-row" href="#lesson/' + sc.id + "/" + sec.id + '">' +
          '<span class="subchapter-row__left"><span class="subchapter-row__code">' + escapeHtml(sec.code) + "</span>" +
          "<span>" + escapeHtml(sec.title) + "</span></span></a></li>"
        ).join("") +
        '<li><a class="subchapter-row" href="#lesson/' + sc.id + '/quiz-block">' +
        '<span class="subchapter-row__left">' + statusDotHtml(sc.id) +
        "<span><strong>Questionnaire " + escapeHtml(sc.code) + "</strong> (" + sc.quiz.questions.length + " questions)</span></span>" +
        (res && res.passed
          ? '<span class="pill-badge pill-badge--success">Validé · ' + res.percent + "%</span>"
          : '<span class="duration-badge">Seuil ' + PASSING_SCORE + "%</span>") +
        "</a></li></ul></article>";
    });

    document.getElementById("main-content").innerHTML = html;
  }

  function renderLesson(subId, anchorId) {
    const entry = subchapterById[subId];
    if (!entry) { window.location.hash = "#home"; return; }
    const { chapter, subchapter, flatIndex } = entry;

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
    renderBreadcrumb(baseBreadcrumbs.concat([{ label: firstSection.code + " " + firstSection.title }]));

    const existingResult = state.quizResults[subId];

    let html =
      '<header class="lesson-header"><div class="lesson-header__meta">' +
      '<span class="pill-badge">Chapitre ' + chapter.number + " · Sous-chapitre " + escapeHtml(subchapter.code) + "</span>" +
      '<span class="duration-badge">' + clockSvg() + " " + subchapter.durationMinutes + " min</span>" +
      (existingResult && existingResult.passed
        ? '<span class="pill-badge pill-badge--success">Quiz validé (' + existingResult.percent + "%)</span>" : "") +
      '</div><h1 class="lesson-header__title">' + escapeHtml(subchapter.code) + " — " + escapeHtml(subchapter.title) + "</h1></header>";

    const hasDrills = subchapter.drills && subchapter.drills.length > 0;

    html +=
      '<details class="mobile-toc"><summary>Dans ce sous-chapitre (' + subchapter.sections.length + " sections" + (hasDrills ? " + exercices" : "") + " + questionnaire)</summary><ul>" +
      subchapter.sections.map((sec) =>
        '<li><a href="#lesson/' + subId + "/" + sec.id + '"><strong>' + escapeHtml(sec.code) + "</strong> " + escapeHtml(sec.title) + "</a></li>"
      ).join("") +
      (hasDrills
        ? '<li><a href="#lesson/' + subId + '/reading-drills"><strong>⚡ Exercices de lecture (' + subchapter.drills.length + ")</strong></a></li>"
        : "") +
      '<li><a href="#lesson/' + subId + '/quiz-block"><strong>Questionnaire ' + escapeHtml(subchapter.code) + "</strong></a></li></ul></details>";

    html +=
      '<section class="objectives-box"><h3>Objectifs de ce sous-chapitre</h3><ul>' +
      subchapter.objectives.map((obj) => "<li>" + escapeHtml(obj) + "</li>").join("") +
      "</ul></section>";

    subchapter.sections.forEach((sec) => {
      html +=
        '<section class="lesson-section" id="' + sec.id + '" data-section-label="' + escapeHtml(sec.code + " " + sec.title) + '">' +
        '<h2 class="lesson-section__heading"><span class="lesson-section__code">' + escapeHtml(sec.code) + "</span><span>" +
        escapeHtml(sec.title) + "</span></h2>" + sec.contentHtml + "</section>";
    });

    if (subchapter.sources && subchapter.sources.length) {
      html +=
        '<section class="sources-box" aria-label="Sources"><h3 class="sources-box__title">Sources &amp; références</h3><ol>' +
        subchapter.sources.map((src) =>
          '<li><a href="' + escapeHtml(src.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(src.title) +
          '</a> <span class="sources-box__publisher">— ' + escapeHtml(src.publisher) + "</span></li>"
        ).join("") + "</ol></section>";
    }

    if (hasDrills && window.ReadingDrills) {
      html += window.ReadingDrills.renderDrillsSection(subchapter);
    }

    html += renderQuizHtml(subchapter);

    const prevEntry = flatIndex > 0 ? flatSubchapters[flatIndex - 1] : null;
    const nextEntry = flatIndex < flatSubchapters.length - 1 ? flatSubchapters[flatIndex + 1] : null;

    html += '<nav class="lesson-nav" aria-label="Navigation entre sous-chapitres">';
    html += prevEntry
      ? '<a class="lesson-nav__card" href="#lesson/' + prevEntry.subchapter.id + '"><span class="lesson-nav__dir">← Précédent</span><span class="lesson-nav__title">' +
        escapeHtml(prevEntry.subchapter.code) + " " + escapeHtml(prevEntry.subchapter.title) + '</span><span class="lesson-nav__meta">' + prevEntry.subchapter.durationMinutes + " min</span></a>"
      : '<a class="lesson-nav__card" href="#home"><span class="lesson-nav__dir">← Retour</span><span class="lesson-nav__title">Accueil du cours</span></a>';

    html += nextEntry
      ? '<a class="lesson-nav__card lesson-nav__card--next" href="#lesson/' + nextEntry.subchapter.id + '"><span class="lesson-nav__dir">Suivant →</span><span class="lesson-nav__title">' +
        escapeHtml(nextEntry.subchapter.code) + " " + escapeHtml(nextEntry.subchapter.title) + '</span><span class="lesson-nav__meta">' + nextEntry.subchapter.durationMinutes + " min</span></a>"
      : '<a class="lesson-nav__card lesson-nav__card--next" href="#home"><span class="lesson-nav__dir">Fin du cours</span><span class="lesson-nav__title">Voir le bilan sur l\'accueil →</span></a>';
    html += "</nav>";

    document.getElementById("main-content").innerHTML = html;

    const tocEl = document.getElementById("local-toc");
    tocEl.hidden = false;
    tocEl.innerHTML =
      '<p class="local-toc__title">Dans ce sous-chapitre</p><ul class="local-toc__list">' +
      subchapter.sections.map((sec, i) =>
        '<li><a class="local-toc__link' + (i === 0 ? " is-active" : "") + '" data-toc-target="' + sec.id +
        '" href="#lesson/' + subId + "/" + sec.id + '">' + escapeHtml(sec.code) + " " + escapeHtml(sec.title) + "</a></li>"
      ).join("") +
      (hasDrills
        ? '<li><a class="local-toc__link" data-toc-target="reading-drills" href="#lesson/' +
          subId + '/reading-drills">⚡ Exercices de lecture (' + subchapter.drills.length + ")</a></li>"
        : "") +
      '<li><a class="local-toc__link local-toc__link--quiz" data-toc-target="quiz-block" href="#lesson/' +
      subId + '/quiz-block">Questionnaire (' + subchapter.quiz.questions.length + ")</a></li></ul>";

    initCodeBuilders(subchapter);
    if (window.RustHighlighter) window.RustHighlighter.enhanceCodeBlocks(document.getElementById("main-content"));
    if (window.ReadingDrills) window.ReadingDrills.bindDrills(subchapter);
    bindQuizEvents(subchapter, nextEntry);
    setupScrollSpy(baseBreadcrumbs);

    if (anchorId) {
      const target = document.getElementById(anchorId);
      if (target) setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 40);
    }
  }

  // ==================== QUIZ & CODE-BLOCKS ENGINE ====================

  function renderQuizHtml(subchapter) {
    const qz = subchapter.quiz;
    let html =
      '<section class="quiz-card" id="quiz-block" data-section-label="Questionnaire ' + escapeHtml(subchapter.code) + '">' +
      '<div class="quiz-card__header"><div>' +
      '<div class="quiz-card__eyebrow">Validation des connaissances</div>' +
      '<h2 class="quiz-card__title">' + escapeHtml(qz.title) + "</h2>" +
      '<p class="quiz-card__intro">' + escapeHtml(qz.intro) + "</p></div>" +
      '<span class="duration-badge">' + qz.questions.length + " questions · Seuil " + PASSING_SCORE + "%</span></div>" +
      '<form id="quiz-form" novalidate>';

    qz.questions.forEach((q, qIdx) => {
      if (q.type === "code-blocks") {
        const hasDistractors = q.blocks.length > q.correctOrder.length;
        const hint = hasDistractors
          ? "Glissez ou cliquez les " + q.correctOrder.length + " bons blocs dans l'ordre"
          : "Glissez ou réordonnez les blocs";

        html +=
          '<div class="quiz-question" data-question-id="' + q.id + '">' +
          '<div class="quiz-question__header">' +
          '<p class="quiz-question__prompt">' + (qIdx + 1) + ". " + escapeHtml(q.prompt) + "</p>" +
          '<span class="quiz-question__hint">' + hint + "</span></div>" +
          '<div class="code-builder" id="builder-' + q.id + '">' +
          '<div class="code-zone code-zone--pool" data-zone="pool" data-qid="' + q.id + '"></div>' +
          '<div class="code-zone code-zone--solution" data-zone="solution" data-qid="' + q.id + '"></div>' +
          '</div><div class="quiz-feedback" id="feedback-' + q.id + '" hidden></div></div>';
      } else {
        const inputType = q.type === "multi" ? "checkbox" : "radio";
        const hint = q.type === "multi" ? "Plusieurs réponses possibles" : q.type === "boolean" ? "Vrai ou Faux" : "Une seule réponse";

        html +=
          '<div class="quiz-question" data-question-id="' + q.id + '">' +
          '<div class="quiz-question__header">' +
          '<p class="quiz-question__prompt">' + (qIdx + 1) + ". " + escapeHtml(q.prompt) + "</p>" +
          '<span class="quiz-question__hint">' + hint + "</span></div>" +
          '<div class="quiz-options">';

        q.options.forEach((opt, oIdx) => {
          const inputId = q.id + "-opt-" + oIdx;
          html +=
            '<label class="quiz-option" for="' + inputId + '">' +
            '<input type="' + inputType + '" id="' + inputId + '" name="' + q.id + '" value="' + oIdx + '" />' +
            "<span>" + escapeHtml(opt) + "</span>" +
            '<span class="quiz-option__marker" aria-hidden="true"></span></label>';
        });
        html += '</div><div class="quiz-feedback" id="feedback-' + q.id + '" hidden></div></div>';
      }
    });

    html +=
      '<div class="quiz-actions">' +
      '<button type="submit" class="btn btn--primary" id="quiz-submit-btn">Vérifier mes réponses</button>' +
      '<button type="button" class="btn btn--secondary" id="quiz-retry-btn" hidden>Recommencer le questionnaire</button>' +
      '<span class="quiz-warning" id="quiz-warning" hidden></span></div>' +
      '<div id="quiz-summary" hidden></div></form></section>';

    return html;
  }

  function initCodeBuilders(subchapter) {
    codeBuilderState = {};
    subchapter.quiz.questions.forEach((q) => {
      if (q.type !== "code-blocks") return;
      const shuffled = deterministicShuffle(q.blocks.map((b) => b.id), q.id);
      codeBuilderState[q.id] = {
        question: q,
        blockMap: Object.fromEntries(q.blocks.map((b) => [b.id, b])),
        pool: shuffled,
        solution: [],
        locked: false,
      };
      renderCodeBuilder(q.id);
    });
  }

  function renderCodeBuilder(qid) {
    const st = codeBuilderState[qid];
    const container = document.getElementById("builder-" + qid);
    if (!container || !st) return;

    const poolEl = container.querySelector('[data-zone="pool"]');
    const solEl = container.querySelector('[data-zone="solution"]');
    const expectedCount = st.question.correctOrder.length;

    poolEl.innerHTML =
      '<div class="code-zone__label"><span>Blocs disponibles</span><span>' + st.pool.length + "</span></div>" +
      (st.pool.length === 0
        ? '<div class="code-zone__empty">Tous les blocs ont été placés</div>'
        : st.pool.map((bid) =>
            '<div class="code-chip" draggable="' + (!st.locked) + '" data-bid="' + bid + '" data-from="pool">' +
            '<span class="code-chip__text">' + escapeHtml(st.blockMap[bid].code) + "</span>" +
            (!st.locked
              ? '<span class="code-chip__controls"><button type="button" class="chip-btn" data-action="add" data-bid="' + bid + '" title="Ajouter à la solution">+</button></span>'
              : "") +
            "</div>"
          ).join(""));

    solEl.innerHTML =
      '<div class="code-zone__label"><span>Votre programme Rust</span><span>' + st.solution.length + " / " + expectedCount + "</span></div>" +
      (st.solution.length === 0
        ? '<div class="code-zone__empty">Glissez des blocs ici ou cliquez sur « + »</div>'
        : st.solution.map((bid, idx) => {
            let statusCls = "";
            if (st.locked) {
              statusCls = st.question.correctOrder[idx] === bid ? " is-correct" : " is-wrong";
            }
            return (
              '<div class="code-chip' + statusCls + '" draggable="' + (!st.locked) + '" data-bid="' + bid + '" data-from="solution" data-idx="' + idx + '">' +
              '<span class="code-chip__text">' + escapeHtml(st.blockMap[bid].code) + "</span>" +
              (!st.locked
                ? '<span class="code-chip__controls">' +
                  '<button type="button" class="chip-btn" data-action="up" data-idx="' + idx + '" ' + (idx === 0 ? "disabled" : "") + ' title="Monter">↑</button>' +
                  '<button type="button" class="chip-btn" data-action="down" data-idx="' + idx + '" ' + (idx === st.solution.length - 1 ? "disabled" : "") + ' title="Descendre">↓</button>' +
                  '<button type="button" class="chip-btn" data-action="remove" data-bid="' + bid + '" title="Retirer">✕</button>' +
                  "</span>"
                : "") +
              "</div>"
            );
          }).join(""));

    if (window.RustHighlighter) window.RustHighlighter.enhanceCodeBlocks(container);

    if (st.locked) return;

    // Button clicks (add, remove, up, down)
    container.querySelectorAll(".chip-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const action = btn.getAttribute("data-action");
        if (action === "add") {
          const bid = btn.getAttribute("data-bid");
          st.pool = st.pool.filter((id) => id !== bid);
          st.solution.push(bid);
        } else if (action === "remove") {
          const bid = btn.getAttribute("data-bid");
          st.solution = st.solution.filter((id) => id !== bid);
          st.pool.push(bid);
        } else if (action === "up") {
          const idx = Number(btn.getAttribute("data-idx"));
          if (idx > 0) {
            const tmp = st.solution[idx - 1];
            st.solution[idx - 1] = st.solution[idx];
            st.solution[idx] = tmp;
          }
        } else if (action === "down") {
          const idx = Number(btn.getAttribute("data-idx"));
          if (idx < st.solution.length - 1) {
            const tmp = st.solution[idx + 1];
            st.solution[idx + 1] = st.solution[idx];
            st.solution[idx] = tmp;
          }
        }
        renderCodeBuilder(qid);
      });
    });

    // Click on pool chip also adds directly for fast ergonomics
    poolEl.querySelectorAll(".code-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const bid = chip.getAttribute("data-bid");
        st.pool = st.pool.filter((id) => id !== bid);
        st.solution.push(bid);
        renderCodeBuilder(qid);
      });
    });

    // Drag & Drop HTML5
    container.querySelectorAll(".code-chip").forEach((chip) => {
      chip.addEventListener("dragstart", (e) => {
        chip.classList.add("is-dragging");
        e.dataTransfer.setData("text/plain", JSON.stringify({
          qid,
          bid: chip.getAttribute("data-bid"),
          from: chip.getAttribute("data-from"),
        }));
      });
      chip.addEventListener("dragend", () => chip.classList.remove("is-dragging"));

      // Drop onto another solution chip to insert before it
      if (chip.getAttribute("data-from") === "solution") {
        chip.addEventListener("dragover", (e) => e.preventDefault());
        chip.addEventListener("drop", (e) => {
          e.preventDefault();
          e.stopPropagation();
          try {
            const data = JSON.parse(e.dataTransfer.getData("text/plain"));
            if (data.qid !== qid) return;
            const targetIdx = Number(chip.getAttribute("data-idx"));
            st.pool = st.pool.filter((id) => id !== data.bid);
            st.solution = st.solution.filter((id) => id !== data.bid);
            st.solution.splice(targetIdx, 0, data.bid);
            renderCodeBuilder(qid);
          } catch (err) {}
        });
      }
    });

    [poolEl, solEl].forEach((zone) => {
      zone.addEventListener("dragover", (e) => {
        e.preventDefault();
        zone.classList.add("is-drag-over");
      });
      zone.addEventListener("dragleave", () => zone.classList.remove("is-drag-over"));
      zone.addEventListener("drop", (e) => {
        e.preventDefault();
        zone.classList.remove("is-drag-over");
        try {
          const data = JSON.parse(e.dataTransfer.getData("text/plain"));
          if (data.qid !== qid) return;
          const dest = zone.getAttribute("data-zone");
          st.pool = st.pool.filter((id) => id !== data.bid);
          st.solution = st.solution.filter((id) => id !== data.bid);
          if (dest === "solution") st.solution.push(data.bid);
          else st.pool.push(data.bid);
          renderCodeBuilder(qid);
        } catch (err) {}
      });
    });
  }

  function bindQuizEvents(subchapter, nextEntry) {
    const form = document.getElementById("quiz-form");
    if (!form) return;

    const submitBtn = document.getElementById("quiz-submit-btn");
    const retryBtn = document.getElementById("quiz-retry-btn");
    const warningEl = document.getElementById("quiz-warning");
    const summaryEl = document.getElementById("quiz-summary");

    form.addEventListener("change", () => {
      warningEl.hidden = true;
      form.querySelectorAll(".quiz-option").forEach((label) => {
        label.classList.toggle("is-selected", label.querySelector("input").checked);
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const questions = subchapter.quiz.questions;
      const unanswered = [];

      questions.forEach((q, idx) => {
        if (q.type === "code-blocks") {
          const st = codeBuilderState[q.id];
          if (!st || st.solution.length === 0) unanswered.push(idx + 1);
        } else {
          if (form.querySelectorAll('input[name="' + q.id + '"]:checked').length === 0) unanswered.push(idx + 1);
        }
      });

      if (unanswered.length > 0) {
        warningEl.textContent =
          "Merci de répondre à toutes les questions avant de valider (manquante" +
          (unanswered.length > 1 ? "s" : "") + " : n° " + unanswered.join(", ") + ").";
        warningEl.hidden = false;
        return;
      }

      warningEl.hidden = true;
      let correctCount = 0;

      questions.forEach((q) => {
        let isCorrect = false;
        let expectedCodeHtml = "";

        if (q.type === "code-blocks") {
          const st = codeBuilderState[q.id];
          st.locked = true;
          isCorrect =
            st.solution.length === q.correctOrder.length &&
            st.solution.every((id, i) => id === q.correctOrder[i]);
          renderCodeBuilder(q.id);
          if (!isCorrect) {
            const expectedText = q.correctOrder.map((id) => st.blockMap[id].code).join("\n");
            expectedCodeHtml =
              '<div class="code-expected"><span class="code-expected__title">Ordre attendu :</span><code class="code-expected__code">' +
              escapeHtml(expectedText) +
              "</code></div>";
          }
        } else {
          const inputs = Array.from(form.querySelectorAll('input[name="' + q.id + '"]'));
          const selected = inputs.filter((i) => i.checked).map((i) => Number(i.value)).sort((a, b) => a - b);
          const expected = q.correctIndices.slice().sort((a, b) => a - b);
          isCorrect = selected.length === expected.length && selected.every((v, i) => v === expected[i]);

          inputs.forEach((input) => {
            input.disabled = true;
            const idx = Number(input.value);
            const label = input.closest(".quiz-option");
            const marker = label.querySelector(".quiz-option__marker");
            label.classList.remove("is-selected");
            if (expected.includes(idx)) { label.classList.add("is-correct"); marker.textContent = "✓"; }
            else if (input.checked) { label.classList.add("is-wrong"); marker.textContent = "✗"; }
          });
        }

        if (isCorrect) correctCount++;

        const fb = document.getElementById("feedback-" + q.id);
        fb.hidden = false;
        fb.className = "quiz-feedback " + (isCorrect ? "quiz-feedback--correct" : "quiz-feedback--wrong");
        const refSection = subchapter.sections.find((s) => s.code === q.sectionRef);
        fb.innerHTML =
          '<div class="quiz-feedback__status">' + (isCorrect ? "✓ Bonne réponse" : "✗ Réponse à revoir") + "</div>" +
          "<div>" + escapeHtml(q.explanation) + "</div>" +
          expectedCodeHtml +
          (!isCorrect && refSection
            ? '<a class="quiz-feedback__ref" href="#lesson/' + subchapter.id + "/" + refSection.id +
              '">↑ Revoir la section ' + escapeHtml(refSection.code) + " — " + escapeHtml(refSection.title) + "</a>"
            : "");
        if (window.RustHighlighter) window.RustHighlighter.enhanceCodeBlocks(fb);
      });

      const total = questions.length;
      const percent = Math.round((correctCount / total) * 100);
      const passed = percent >= PASSING_SCORE;

      const prev = state.quizResults[subchapter.id];
      state.quizResults[subchapter.id] = {
        bestScore: prev ? Math.max(prev.bestScore, correctCount) : correctCount,
        total,
        percent: prev ? Math.max(prev.percent, percent) : percent,
        passed: (prev && prev.passed) || passed,
        attempts: (prev ? prev.attempts : 0) + 1,
      };
      saveState();
      renderSidebar();

      submitBtn.hidden = true;
      retryBtn.hidden = false;

      summaryEl.hidden = false;
      summaryEl.className = "quiz-summary " + (passed ? "quiz-summary--passed" : "quiz-summary--retry");
      summaryEl.innerHTML =
        '<div><div class="quiz-summary__score">' + correctCount + " / " + total + " (" + percent + "%)</div>" +
        '<div class="quiz-summary__text">' +
        (passed
          ? "Sous-chapitre validé ! Vous maîtrisez les notions clés."
          : "Seuil de validation : " + PASSING_SCORE + "%. Relisez les explications ci-dessus puis retentez le questionnaire.") +
        "</div></div>" +
        (nextEntry
          ? '<a class="btn btn--primary" href="#lesson/' + nextEntry.subchapter.id + '">Sous-chapitre suivant →</a>'
          : '<a class="btn btn--primary" href="#home">Retour à l\'accueil →</a>');
    });

    retryBtn.addEventListener("click", () => renderLesson(subchapter.id, "quiz-block"));
  }

  // ==================== SCROLL SPY ====================

  function setupScrollSpy(baseBreadcrumbs) {
    if (activeObserver) { activeObserver.disconnect(); activeObserver = null; }
    const targets = Array.from(document.querySelectorAll(".lesson-section, #reading-drills, #quiz-block"));
    if (!targets.length || typeof IntersectionObserver === "undefined") return;

    function setActive(el) {
      const label = el.getAttribute("data-section-label");
      if (label) renderBreadcrumb(baseBreadcrumbs.concat([{ label }]));
      document.querySelectorAll(".local-toc__link").forEach((link) => {
        link.classList.toggle("is-active", link.getAttribute("data-toc-target") === el.id);
      });
    }

    activeObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) setActive(visible[0].target);
      },
      { rootMargin: "-70px 0px -65% 0px", threshold: 0.01 }
    );
    targets.forEach((t) => activeObserver.observe(t));
  }

  // ==================== ROUTER & INIT ====================

  function handleRoute() {
    const raw = window.location.hash.replace(/^#/, "");
    const parts = raw ? raw.split("/") : ["home"];

    if (parts[0] === "chapter" && parts[1]) {
      currentRoute = { view: "chapter", chapterId: parts[1] };
      renderChapter(parts[1]);
      window.scrollTo(0, 0);
    } else if (parts[0] === "lesson" && parts[1]) {
      const sameLesson = currentRoute.view === "lesson" && currentRoute.subId === parts[1];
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

  applyTheme(state.theme);

  document.getElementById("theme-toggle").addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));
  document.getElementById("topbar-theme-toggle").addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));

  document.getElementById("reset-progress").addEventListener("click", () => {
    if (window.confirm("Réinitialiser toute votre progression et vos scores ?")) {
      const savedTheme = state.theme;
      state = defaultState();
      state.theme = savedTheme;
      saveState();
      if (window.ReadingDrills) window.ReadingDrills.resetAll();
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

  document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);
  window.addEventListener("hashchange", handleRoute);
  handleRoute();
})();
