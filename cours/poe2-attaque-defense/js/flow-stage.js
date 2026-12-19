/* Flow Stage: a step-by-step SVG diagram where elements fade in, get spotlighted,
   and dots travel along the edges that carry data at the current step.
   Usage: window.flowStage.enhance(rootElement) after the lesson HTML is in the DOM. */
(function () {
  "use strict";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const LABELS = {
    fr: { back: "Précédent", next: "Suivant", play: "Lecture", pause: "Pause", replay: "Rejouer", step: "Étape", of: "sur" },
    en: { back: "Back", next: "Next", play: "Play", pause: "Pause", replay: "Replay", step: "Step", of: "of" },
  };
  const labels = LABELS[(document.documentElement.lang || "en").slice(0, 2)] || LABELS.en;
  const PLAY_DELAY_MS = 7000;
  let dots = [];
  let animating = false;

  function enhance(root) {
    root.querySelectorAll(".flow-stage:not([data-ready])").forEach(setup);
  }

  function setup(figure) {
    const svg = figure.querySelector("svg");
    const data = figure.querySelector('script[type="application/json"]');
    if (!svg || !data) return;
    const steps = JSON.parse(data.textContent);
    figure.dataset.ready = "";
    const dotLayer = document.createElementNS(SVG_NS, "g");
    svg.appendChild(dotLayer);
    figure.insertAdjacentHTML("beforeend", panelMarkup());
    const panel = figure.querySelector(".fs-panel");
    const state = { index: 0, timer: null };

    const render = () => {
      showStep(svg, steps, state.index);
      setDots(svg, dotLayer, steps[state.index].flow || []);
      renderPanel(panel, steps, state);
    };
    const go = index => {
      state.index = Math.max(0, Math.min(steps.length - 1, index));
      render();
    };
    const stop = () => {
      clearInterval(state.timer);
      state.timer = null;
    };
    const togglePlay = () => {
      if (state.timer) { stop(); render(); return; }
      if (state.index === steps.length - 1) state.index = 0;
      state.timer = setInterval(() => {
        if (!figure.isConnected || state.index >= steps.length - 1) stop();
        else state.index++;
        render();
      }, PLAY_DELAY_MS);
      render();
    };

    panel.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.act === "play") { togglePlay(); return; }
      stop();
      if (button.dataset.act === "next") go(state.index + 1);
      else if (button.dataset.act === "back") go(state.index - 1);
      else go(Number(button.dataset.step));
    });
    figure.addEventListener("keydown", event => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      stop();
      go(state.index + (event.key === "ArrowRight" ? 1 : -1));
    });
    render();
  }

  function panelMarkup() {
    return `<div class="fs-panel">
      <div class="fs-controls">
        <button type="button" data-act="back">← ${labels.back}</button>
        <button type="button" data-act="play" class="fs-primary">${labels.play}</button>
        <button type="button" data-act="next">${labels.next} →</button>
        <span class="fs-count"></span>
      </div>
      <div class="fs-pips"></div>
      <div class="fs-text" aria-live="polite"></div>
    </div>`;
  }

  function visibleKeys(steps, index) {
    const keys = new Set();
    steps.slice(0, index + 1).forEach(step => {
      (step.add || []).forEach(key => keys.add(key));
      (step.remove || []).forEach(key => keys.delete(key));
    });
    return keys;
  }

  function showStep(svg, steps, index) {
    const visible = visibleKeys(steps, index);
    const spotlight = new Set(steps[index].hi || []);
    svg.classList.toggle("fs-has-hi", spotlight.size > 0);
    svg.querySelectorAll("[data-k]").forEach(element => {
      const key = element.dataset.k;
      element.classList.toggle("fs-on", visible.has(key) || element.hasAttribute("data-always"));
      element.classList.toggle("fs-hi", spotlight.has(key));
    });
  }

  function renderPanel(panel, steps, state) {
    const step = steps[state.index];
    const last = steps.length - 1;
    panel.querySelector(".fs-text").innerHTML = `${step.title ? `<h4>${step.title}</h4>` : ""}${step.text || ""}`;
    panel.querySelector(".fs-count").textContent = `${labels.step} ${state.index + 1} ${labels.of} ${steps.length}`;
    panel.querySelector(".fs-pips").innerHTML = steps.map((_, i) =>
      `<button type="button" data-step="${i}" aria-label="${labels.step} ${i + 1}" class="${i === state.index ? "fs-now" : i < state.index ? "fs-done" : ""}"></button>`).join("");
    panel.querySelector('[data-act="back"]').disabled = state.index === 0;
    panel.querySelector('[data-act="next"]').disabled = state.index === last;
    panel.querySelector('[data-act="play"]').textContent =
      state.timer ? labels.pause : state.index === last ? labels.replay : labels.play;
  }

  // Dots: one every ~150 SVG units of path, looping along each flowing edge.
  function setDots(svg, layer, keys) {
    layer.replaceChildren();
    dots = dots.filter(dot => dot.circle.isConnected);
    if (reducedMotion.matches) return;
    keys.forEach((key, order) => {
      const element = svg.querySelector(`[data-k="${key}"]`);
      if (!element?.classList.contains("fs-on")) return;
      const path = element.tagName === "path" ? element : element.querySelector("path");
      const length = path?.getTotalLength() || 0;
      if (!length) return;
      const count = Math.max(1, Math.round(length / 150));
      for (let i = 0; i < count; i++) {
        const circle = document.createElementNS(SVG_NS, "circle");
        circle.setAttribute("r", "4");
        circle.setAttribute("class", "fs-dot");
        const tone = element.closest("[data-tone]")?.dataset.tone;
        if (tone) circle.dataset.tone = tone;
        layer.appendChild(circle);
        dots.push({ path, length, circle, offset: i / count + (order % 5) * 0.13, period: Math.max(0.8, length / 110) });
      }
    });
    if (!animating && dots.length) {
      animating = true;
      requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    dots = dots.filter(dot => dot.circle.isConnected);
    if (!dots.length) { animating = false; return; }
    const seconds = now / 1000;
    for (const dot of dots) {
      const progress = (seconds / dot.period + dot.offset) % 1;
      const point = dot.path.getPointAtLength(progress * dot.length);
      dot.circle.setAttribute("cx", point.x);
      dot.circle.setAttribute("cy", point.y);
      dot.circle.setAttribute("opacity", Math.min(1, progress * 8, (1 - progress) * 8));
    }
    requestAnimationFrame(tick);
  }

  window.flowStage = { enhance };
})();
