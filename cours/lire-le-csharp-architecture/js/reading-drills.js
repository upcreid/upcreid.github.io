/* ==========================================================================
   Reading Drills Engine — Speed-Reading, Line-Spotting & Multi-File Decoding
   100% offline (file://), persisted in localStorage.
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "web_to_course_drills::lire-le-csharp-architecture";

  function loadDrillState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { completed: {} };
    } catch (e) {
      return { completed: {} };
    }
  }

  function saveDrillState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (e) {}
  }

  var drillStore = loadDrillState();
  var activeTimers = {};

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatSec(sec) {
    var s = Math.max(0, Math.round(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m > 0 ? m + "m " + String(r).padStart(2, "0") + "s" : s + "s";
  }

  function levelMeta(level) {
    var map = {
      1: { label: "Niveau 1 · Décodage Express", cls: "lvl-1" },
      2: { label: "Niveau 2 · Scan Structuré", cls: "lvl-2" },
      3: { label: "Niveau 3 · Flux & Idiomes", cls: "lvl-3" },
      4: { label: "Niveau 4 · Architecture", cls: "lvl-4" },
      5: { label: "Niveau 5 · Multi-Fichiers", cls: "lvl-5" }
    };
    return map[level] || map[1];
  }

  function stopTimer(drillId) {
    if (activeTimers[drillId]) {
      clearInterval(activeTimers[drillId].interval);
      delete activeTimers[drillId];
    }
  }

  function clearAllTimers() {
    Object.keys(activeTimers).forEach(stopTimer);
  }

  function highlightLine(rawLine, lang) {
    if (window.CSharpHighlighter) {
      return window.CSharpHighlighter.highlight(rawLine, lang || "csharp").html;
    }
    return escapeHtml(rawLine);
  }

  function renderCodeLines(file, drill, fileIdx) {
    var lines = file.code.replace(/\r\n/g, "\n").split("\n");
    var isSpot = drill.type === "line-spot";
    return lines.map(function (line, idx) {
      var lineNum = idx + 1;
      var hl = highlightLine(line, file.language || "csharp") || "&nbsp;";
      return (
        '<div class="drill-line' + (isSpot ? " drill-line--clickable" : "") + '" ' +
        'data-file-idx="' + fileIdx + '" data-line="' + lineNum + '" ' +
        (isSpot ? 'role="button" tabindex="0" aria-label="Ligne ' + lineNum + '"' : "") + ">" +
        '<span class="drill-line__num">' + lineNum + "</span>" +
        '<span class="drill-line__code">' + hl + "</span>" +
        "</div>"
      );
    }).join("");
  }

  function renderDrillsSection(subchapter) {
    if (!subchapter.drills || !subchapter.drills.length) return "";

    var html =
      '<section class="drills-section" id="reading-drills" data-section-label="Exercices de lecture ' + escapeHtml(subchapter.code) + '">' +
      '<div class="drills-section__header">' +
      '<div>' +
      '<div class="drills-section__eyebrow">Entraînement à la lecture rapide</div>' +
      '<h2 class="drills-section__title">Exercices de lecture — ' + escapeHtml(subchapter.code) + "</h2>" +
      '<p class="drills-section__intro">Entraînez votre œil à scanner le code vite et juste. Le chrono est <strong>optionnel</strong> : utilisez-le pour mesurer vos progrès.</p>' +
      "</div>" +
      '<span class="duration-badge">' + subchapter.drills.length + " exercice" + (subchapter.drills.length > 1 ? "s" : "") + "</span>" +
      "</div>";

    subchapter.drills.forEach(function (drill, dIdx) {
      var lm = levelMeta(drill.level || 1);
      var saved = drillStore.completed[drill.id];
      var files = drill.files && drill.files.length
        ? drill.files
        : [{ filename: drill.filename || "Example.cs", language: drill.language || "csharp", code: drill.code || "" }];

      html +=
        '<article class="drill-card" id="drill-' + drill.id + '" data-drill-id="' + drill.id + '">' +
        '<div class="drill-card__top">' +
        '<div class="drill-card__badges">' +
        '<span class="drill-level-badge ' + lm.cls + '">' + lm.label + "</span>" +
        '<span class="drill-type-badge">' + (drill.type === "line-spot" ? "🎯 Repérage dans le code" : "⚡ Décodage rapide") + "</span>" +
        (saved ? '<span class="pill-badge pill-badge--success" data-drill-done-badge>✓ Réussi' + (saved.bestSec ? " · Record " + formatSec(saved.bestSec) : "") + "</span>" : '<span class="pill-badge pill-badge--success" data-drill-done-badge hidden></span>') +
        "</div>" +
        '<div class="drill-timer" data-target="' + (drill.targetSeconds || 45) + '">' +
        '<span class="drill-timer__goal">Objectif : ' + formatSec(drill.targetSeconds || 45) + "</span>" +
        '<span class="drill-timer__clock" data-timer-clock>0s</span>' +
        '<button type="button" class="drill-timer__btn" data-timer-toggle>▶ Chrono</button>' +
        "</div>" +
        "</div>" +
        '<h3 class="drill-card__title">' + (dIdx + 1) + ". " + escapeHtml(drill.title) + "</h3>" +
        '<p class="drill-card__prompt">' + escapeHtml(drill.prompt) + "</p>";

      if (drill.hint) {
        html +=
          '<details class="drill-hint"><summary>Indice de scan rapide</summary><p>' + escapeHtml(drill.hint) + "</p></details>";
      }

      // Multi-file tabs or single file header
      html += '<div class="drill-code">';
      html += '<div class="drill-tabs" role="tablist">';
      files.forEach(function (f, fIdx) {
        html +=
          '<button type="button" class="drill-tab' + (fIdx === 0 ? " is-active" : "") + '" role="tab" ' +
          'aria-selected="' + (fIdx === 0 ? "true" : "false") + '" data-tab-idx="' + fIdx + '">' +
          escapeHtml(f.filename) + "</button>";
      });
      html += "</div>";

      files.forEach(function (f, fIdx) {
        html +=
          '<div class="drill-file-pane' + (fIdx === 0 ? " is-active" : "") + '" data-pane-idx="' + fIdx + '">' +
          '<pre class="drill-pre"><code>' + renderCodeLines(f, drill, fIdx) + "</code></pre>" +
          "</div>";
      });
      html += "</div>";

      if (drill.type === "line-spot") {
        html +=
          '<div class="drill-spot-footer">' +
          '<span class="drill-spot-instruction">👆 Cliquez directement sur la ligne concernée dans le code ci-dessus.</span>' +
          '<button type="button" class="btn btn--secondary btn--sm" data-drill-reset hidden>Réessayer</button>' +
          "</div>";
      } else {
        // decode questions
        html += '<div class="drill-questions">';
        (drill.questions || []).forEach(function (q, qIdx) {
          html +=
            '<div class="drill-q" data-dq-idx="' + qIdx + '">' +
            '<p class="drill-q__prompt">' + escapeHtml(q.prompt) + "</p>" +
            '<div class="drill-q__options">';
          q.options.forEach(function (opt, oIdx) {
            html +=
              '<button type="button" class="drill-opt" data-opt-idx="' + oIdx + '">' +
              '<span class="drill-opt__letter">' + String.fromCharCode(65 + oIdx) + "</span>" +
              '<span class="drill-opt__text">' + escapeHtml(opt) + "</span>" +
              "</button>";
          });
          html += '</div><div class="drill-q__feedback" hidden></div></div>';
        });
        html += "</div>";
      }

      html += '<div class="drill-feedback" data-drill-feedback hidden></div>';
      html += "</article>";
    });

    html += "</section>";
    return html;
  }

  function bindDrills(subchapter) {
    clearAllTimers();
    if (!subchapter.drills || !subchapter.drills.length) return;

    subchapter.drills.forEach(function (drill) {
      var card = document.getElementById("drill-" + drill.id);
      if (!card) return;

      // Tabs switching
      var tabs = card.querySelectorAll(".drill-tab");
      var panes = card.querySelectorAll(".drill-file-pane");
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          var idx = tab.getAttribute("data-tab-idx");
          tabs.forEach(function (t) {
            var active = t.getAttribute("data-tab-idx") === idx;
            t.classList.toggle("is-active", active);
            t.setAttribute("aria-selected", String(active));
          });
          panes.forEach(function (p) {
            p.classList.toggle("is-active", p.getAttribute("data-pane-idx") === idx);
          });
        });
      });

      // Optional Timer
      var clockEl = card.querySelector("[data-timer-clock]");
      var timerBtn = card.querySelector("[data-timer-toggle]");
      var targetSec = Number(drill.targetSeconds || 45);
      var elapsed = 0;

      function updateClockUi() {
        clockEl.textContent = formatSec(elapsed);
        clockEl.classList.remove("is-fast", "is-warn", "is-over");
        if (elapsed === 0) return;
        if (elapsed <= targetSec) clockEl.classList.add("is-fast");
        else if (elapsed <= targetSec * 1.4) clockEl.classList.add("is-warn");
        else clockEl.classList.add("is-over");
      }

      timerBtn.addEventListener("click", function () {
        if (activeTimers[drill.id]) {
          stopTimer(drill.id);
          timerBtn.textContent = "▶ Reprendre";
        } else {
          timerBtn.textContent = "⏸ Pause";
          activeTimers[drill.id] = {
            interval: setInterval(function () {
              elapsed++;
              updateClockUi();
            }, 1000)
          };
        }
      });

      function markCompleted(isSuccess) {
        if (!isSuccess) return;
        stopTimer(drill.id);
        timerBtn.textContent = "▶ Chrono";
        var prev = drillStore.completed[drill.id];
        var recordedSec = elapsed > 0 ? elapsed : null;
        var bestSec = prev && prev.bestSec
          ? (recordedSec ? Math.min(prev.bestSec, recordedSec) : prev.bestSec)
          : recordedSec;
        drillStore.completed[drill.id] = {
          passed: true,
          bestSec: bestSec,
          attempts: (prev ? prev.attempts : 0) + 1
        };
        saveDrillState(drillStore);

        var badge = card.querySelector("[data-drill-done-badge]");
        if (badge) {
          badge.hidden = false;
          badge.textContent = "✓ Réussi" + (bestSec ? " · Record " + formatSec(bestSec) : "");
        }
      }

      var feedbackEl = card.querySelector("[data-drill-feedback]");

      if (drill.type === "line-spot") {
        var locked = false;
        var resetBtn = card.querySelector("[data-drill-reset]");
        var targetFileIdx = drill.targetFileIndex || 0;
        var acceptedLines = Array.isArray(drill.targetLines)
          ? drill.targetLines
          : [drill.targetLine];

        function handleLinePick(lineEl) {
          if (locked) return;
          locked = true;
          var fIdx = Number(lineEl.getAttribute("data-file-idx"));
          var lineNum = Number(lineEl.getAttribute("data-line"));
          var isOk = fIdx === targetFileIdx && acceptedLines.includes(lineNum);

          if (isOk) {
            lineEl.classList.add("is-line-correct");
            markCompleted(true);
            feedbackEl.className = "drill-feedback drill-feedback--ok";
            feedbackEl.innerHTML =
              "<strong>✓ Bien vu ! (Ligne " + lineNum + (elapsed > 0 ? " en " + formatSec(elapsed) : "") + ")</strong>" +
              "<p>" + escapeHtml(drill.explanation) + "</p>";
          } else {
            lineEl.classList.add("is-line-wrong");
            // Highlight correct lines too
            card.querySelectorAll('.drill-line[data-file-idx="' + targetFileIdx + '"]').forEach(function (el) {
              if (acceptedLines.includes(Number(el.getAttribute("data-line")))) {
                el.classList.add("is-line-reveal");
              }
            });
            feedbackEl.className = "drill-feedback drill-feedback--err";
            feedbackEl.innerHTML =
              "<strong>✗ Pas tout à fait (vous avez cliqué ligne " + lineNum + " ; attendu : ligne " + acceptedLines.join(" ou ") + ")</strong>" +
              "<p>" + escapeHtml(drill.explanation) + "</p>";
          }
          feedbackEl.hidden = false;
          if (resetBtn) resetBtn.hidden = false;
        }

        card.querySelectorAll(".drill-line--clickable").forEach(function (lineEl) {
          lineEl.addEventListener("click", function () { handleLinePick(lineEl); });
          lineEl.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleLinePick(lineEl);
            }
          });
        });

        if (resetBtn) {
          resetBtn.addEventListener("click", function () {
            locked = false;
            elapsed = 0;
            updateClockUi();
            stopTimer(drill.id);
            timerBtn.textContent = "▶ Chrono";
            feedbackEl.hidden = true;
            resetBtn.hidden = true;
            card.querySelectorAll(".drill-line").forEach(function (el) {
              el.classList.remove("is-line-correct", "is-line-wrong", "is-line-reveal");
            });
          });
        }
      } else {
        // decode mode
        var questions = drill.questions || [];
        var answeredOk = new Set();

        card.querySelectorAll(".drill-q").forEach(function (qEl) {
          var qIdx = Number(qEl.getAttribute("data-dq-idx"));
          var q = questions[qIdx];
          var qFb = qEl.querySelector(".drill-q__feedback");

          qEl.querySelectorAll(".drill-opt").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var oIdx = Number(btn.getAttribute("data-opt-idx"));
              var isOk = oIdx === q.correctIndex;

              qEl.querySelectorAll(".drill-opt").forEach(function (b) {
                b.classList.remove("is-opt-correct", "is-opt-wrong");
              });

              if (isOk) {
                btn.classList.add("is-opt-correct");
                answeredOk.add(qIdx);
                qFb.className = "drill-q__feedback is-ok";
                qFb.innerHTML = "✓ " + escapeHtml(q.explanation);
                qFb.hidden = false;

                // Highlight referenced lines if any
                if (q.highlightLines && q.highlightLines.length) {
                  var fTarget = q.highlightFileIndex || 0;
                  card.querySelectorAll('.drill-line[data-file-idx="' + fTarget + '"]').forEach(function (el) {
                    if (q.highlightLines.includes(Number(el.getAttribute("data-line")))) {
                      el.classList.add("is-line-reveal");
                    }
                  });
                }

                if (answeredOk.size === questions.length) {
                  markCompleted(true);
                  feedbackEl.className = "drill-feedback drill-feedback--ok";
                  feedbackEl.innerHTML =
                    "<strong>✓ Exercice terminé !" + (elapsed > 0 ? " Temps : " + formatSec(elapsed) + (elapsed <= targetSec ? " (dans l'objectif 🚀)" : "") : "") + "</strong>" +
                    (drill.takeaway ? "<p>" + escapeHtml(drill.takeaway) + "</p>" : "");
                  feedbackEl.hidden = false;
                }
              } else {
                btn.classList.add("is-opt-wrong");
                qFb.className = "drill-q__feedback is-err";
                qFb.innerHTML = "✗ Essayez encore — relisez les indices clés dans le code.";
                qFb.hidden = false;
              }
            });
          });
        });
      }
    });
  }

  function getStats() {
    var total = 0;
    var done = 0;
    if (window.COURSE_DATA && window.COURSE_DATA.chapters) {
      window.COURSE_DATA.chapters.forEach(function (ch) {
        ch.subchapters.forEach(function (sc) {
          if (sc.drills) {
            sc.drills.forEach(function (d) {
              total++;
              if (drillStore.completed[d.id] && drillStore.completed[d.id].passed) done++;
            });
          }
        });
      });
    }
    return { total: total, done: done };
  }

  function resetAll() {
    drillStore = { completed: {} };
    saveDrillState(drillStore);
  }

  window.ReadingDrills = {
    renderDrillsSection: renderDrillsSection,
    bindDrills: bindDrills,
    clearAllTimers: clearAllTimers,
    getStats: getStats,
    resetAll: resetAll
  };
})();
