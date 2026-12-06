(function () {
  var root = document.documentElement;

  // --- theme toggle ---
  var themeToggle = document.querySelector('[data-theme-toggle]');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      var themeColor = document.querySelector('[data-theme-color]');
      if (themeColor) {
        themeColor.content = next === 'dark' ? '#14171b' : '#ffffff';
      }
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // --- language switcher ---
  var langSwitch = document.querySelector('[data-lang-switch]');
  if (langSwitch) {
    var langButton = langSwitch.querySelector('.lang-switch__button');
    langButton.addEventListener('click', function (event) {
      event.stopPropagation();
      var open = langSwitch.dataset.open === 'true';
      langSwitch.dataset.open = open ? 'false' : 'true';
      langButton.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
    document.addEventListener('click', function () {
      langSwitch.dataset.open = 'false';
      langButton.setAttribute('aria-expanded', 'false');
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        langSwitch.dataset.open = 'false';
        langButton.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // --- search panel ---
  var panel = document.querySelector('[data-search-panel]');
  var toggle = document.querySelector('[data-search-toggle]');
  var input = document.querySelector('[data-search-input]');

  function openSearch() {
    if (!panel) return;
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    if (input) input.focus();
  }

  function closeSearch() {
    if (!panel) return;
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    if (input) input.value = '';
    var results = document.querySelector('[data-search-results]');
    var status = document.querySelector('[data-search-status]');
    if (results) results.innerHTML = '';
    if (status) status.textContent = '';
  }

  if (panel && toggle) {
    toggle.addEventListener('click', function () {
      if (panel.hidden) openSearch();
      else closeSearch();
    });
    document.addEventListener('keydown', function (event) {
      var isShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      var isSlash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey
        && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)
        && !document.activeElement.isContentEditable;
      if (isSlash) {
        event.preventDefault();
        if (panel.hidden) openSearch();
        return;
      }
      if (isShortcut) {
        event.preventDefault();
        if (panel.hidden) openSearch();
        else closeSearch();
        return;
      }
      if (event.key === 'Escape' && !panel.hidden) closeSearch();
    });
  }

  // --- copy buttons on code blocks ---
  var labels = {
    copy: document.body.dataset.copy || 'Copy',
    copied: document.body.dataset.copied || 'Copied',
    failed: document.body.dataset.copyFailed || 'Failed'
  };

  document.querySelectorAll('.prose pre').forEach(function (pre) {
    var code = pre.querySelector('code');
    if (!code || pre.querySelector('.copy-code')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = labels.copy;
    button.setAttribute('aria-label', labels.copy);
    pre.appendChild(button);
    button.addEventListener('click', function () {
      var text = code.innerText;
      var done = function (label) {
        button.textContent = label;
        button.dataset.state = 'done';
        setTimeout(function () {
          button.textContent = labels.copy;
          delete button.dataset.state;
        }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          done(labels.copied);
        }).catch(function () {
          done(labels.failed);
        });
      } else {
        done(labels.failed);
      }
    });
  });

  // --- table of contents highlights the section being read ---
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc__list a[href^="#"]'));
  var tocHeads = tocLinks
    .map(function (link) {
      var id = decodeURIComponent(link.getAttribute('href').slice(1));
      var heading = document.getElementById(id);
      return heading ? { link: link, heading: heading } : null;
    })
    .filter(Boolean);

  if (tocHeads.length && 'IntersectionObserver' in window) {
    var setCurrent = function (entry) {
      tocHeads.forEach(function (pair) {
        if (pair.link === entry) pair.link.setAttribute('aria-current', 'true');
        else pair.link.removeAttribute('aria-current');
      });
    };
    var visible = new Set();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var pair = tocHeads.find(function (item) { return item.heading === entry.target; });
        if (!pair) return;
        if (entry.isIntersecting) visible.add(pair);
        else visible.delete(pair);
      });
      var next = null;
      tocHeads.forEach(function (pair) {
        if (visible.has(pair) && !next) next = pair;
      });
      if (next) setCurrent(next.link);
    }, { rootMargin: '-10% 0px -65% 0px' });
    tocHeads.forEach(function (pair) { observer.observe(pair.heading); });
  }

  // --- mermaid blocks get a container ---
  document.querySelectorAll('pre > code[data-lang="mermaid"]').forEach(function (code) {
    var pre = code.parentElement;
    var div = document.createElement('div');
    div.className = 'mermaid';
    div.textContent = code.textContent;
    pre.replaceWith(div);
  });
})();
