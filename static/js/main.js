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
        themeColor.content = next === 'dark' ? '#0b0f14' : '#f4f6f9';
      }
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // --- spatial explorer rail (desktop collapse + mobile drawer) ---
  var railToggle = document.querySelector('[data-rail-toggle]');
  var railBackdrop = document.querySelector('[data-rail-backdrop]');
  var mobileQuery = window.matchMedia('(max-width: 63.99em)');

  function closeMobileRail() {
    delete root.dataset.railMobile;
    if (railBackdrop) railBackdrop.hidden = true;
  }

  function openMobileRail() {
    root.dataset.railMobile = 'open';
    if (railBackdrop) railBackdrop.hidden = false;
  }

  if (railToggle) {
    railToggle.addEventListener('click', function () {
      if (mobileQuery.matches) {
        if (root.dataset.railMobile === 'open') closeMobileRail();
        else openMobileRail();
      } else {
        var collapsed = root.dataset.rail === 'collapsed';
        if (collapsed) {
          delete root.dataset.rail;
          try { localStorage.setItem('railCollapsed', '0'); } catch (e) {}
        } else {
          root.dataset.rail = 'collapsed';
          try { localStorage.setItem('railCollapsed', '1'); } catch (e) {}
        }
      }
    });
  }

  if (railBackdrop) {
    railBackdrop.addEventListener('click', closeMobileRail);
  }

  // Scroll active node into view inside the explorer tree
  var activeNode = document.querySelector('.fs-tree .fs-node.is-active');
  if (activeNode && activeNode.scrollIntoView) {
    activeNode.scrollIntoView({ block: 'nearest' });
  }

  // --- live explorer tree filter ---
  var treeFilter = document.querySelector('[data-tree-filter]');
  var fsTree = document.querySelector('[data-fs-tree]');
  if (treeFilter && fsTree) {
    var folders = Array.prototype.slice.call(fsTree.querySelectorAll('.fs-folder'));
    var savedOpen = null;

    treeFilter.addEventListener('input', function () {
      var q = treeFilter.value.trim().toLowerCase();
      if (q && !savedOpen) {
        savedOpen = folders.map(function (f) { return f.open; });
      }
      folders.forEach(function (folder, idx) {
        var items = Array.prototype.slice.call(folder.querySelectorAll('[data-tree-item]'));
        var matches = 0;
        items.forEach(function (li) {
          var hay = li.dataset.treeItem || '';
          var hit = !q || hay.indexOf(q) !== -1;
          li.hidden = !hit;
          if (hit) matches++;
        });
        var indexItem = folder.querySelector('.fs-list__index');
        if (indexItem) indexItem.hidden = Boolean(q);
        if (q) {
          folder.hidden = matches === 0;
          folder.open = matches > 0;
        } else {
          folder.hidden = false;
          if (savedOpen) folder.open = savedOpen[idx];
        }
      });
      if (!q) savedOpen = null;
    });
  }

  // --- live directory listing filter on section pages ---
  var sectionFilter = document.querySelector('[data-section-filter]');
  var sectionList = document.querySelector('[data-section-list]');
  if (sectionFilter && sectionList) {
    var sectionItems = Array.prototype.slice.call(sectionList.querySelectorAll('[data-filter-text]'));
    sectionFilter.addEventListener('input', function () {
      var q = sectionFilter.value.trim().toLowerCase();
      sectionItems.forEach(function (item) {
        var hay = item.dataset.filterText || '';
        item.hidden = Boolean(q) && hay.indexOf(q) === -1;
      });
    });
  }

  // --- centered command palette (search modal) ---
  var panel = document.querySelector('[data-search-panel]');
  var toggles = document.querySelectorAll('[data-search-toggle]');
  var closers = document.querySelectorAll('[data-search-close]');
  var input = document.querySelector('[data-search-input]');

  function setSearchExpanded(expanded) {
    toggles.forEach(function (btn) {
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    });
  }

  function openSearch() {
    if (!panel) return;
    closeMobileRail();
    panel.hidden = false;
    setSearchExpanded(true);
    if (input) {
      input.focus();
      input.dispatchEvent(new CustomEvent('palette:open'));
    }
  }

  function closeSearch() {
    if (!panel) return;
    panel.hidden = true;
    setSearchExpanded(false);
    if (input) input.value = '';
    var results = document.querySelector('[data-search-results]');
    var status = document.querySelector('[data-search-status]');
    if (results) results.innerHTML = '';
    if (status) status.textContent = '';
  }

  if (panel) {
    toggles.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (panel.hidden) openSearch();
        else closeSearch();
      });
    });

    closers.forEach(function (el) {
      el.addEventListener('click', closeSearch);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (!panel.hidden) {
          closeSearch();
          return;
        }
        if (root.dataset.railMobile === 'open') {
          closeMobileRail();
          return;
        }
      }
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
      }
    });
  }

  // --- mermaid blocks get a container first ---
  document.querySelectorAll('pre > code[data-lang="mermaid"]').forEach(function (code) {
    var pre = code.parentElement;
    var div = document.createElement('div');
    div.className = 'mermaid';
    div.textContent = code.textContent;
    pre.replaceWith(div);
  });

  // --- terminal code frames with Copy & smart Copy Raw ---
  var labels = {
    copy: document.body.dataset.copy || 'Copy',
    copyRaw: document.body.dataset.copyRaw || 'Copy Raw',
    copied: document.body.dataset.copied || 'Copied',
    failed: document.body.dataset.copyFailed || 'Failed'
  };

  var shellLangs = {
    sh: true, bash: true, zsh: true, shell: true, shellscript: true,
    console: true, powershell: true, ps1: true, dockerfile: true,
    docker: true, yaml: true, yml: true, toml: true, conf: true,
    ini: true, plain: true, text: true, '': true
  };

  var friendlyLangs = {
    shellscript: 'shell'
  };

  function detectLang(pre, code) {
    if (code && code.dataset && code.dataset.lang) return code.dataset.lang;
    if (pre && pre.dataset && pre.dataset.lang) return pre.dataset.lang;
    var cls = ((code && code.className) || '') + ' ' + ((pre && pre.className) || '');
    var m = cls.match(/language-([a-z0-9_+-]+)/i);
    return m ? m[1] : '';
  }

  function buildRawText(text, lang) {
    var key = (lang || '').toLowerCase();
    if (!shellLangs[key]) return null;
    var lines = text.replace(/\n$/, '').split('\n');
    var hadNoise = false;
    var cleaned = [];

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (/^\s*$/.test(line)) {
        continue;
      }
      if (/^\s*#(?!!)/.test(line)) {
        hadNoise = true;
        continue;
      }
      if (/^\s*(\$|❯)\s+/.test(line)) {
        hadNoise = true;
        cleaned.push(line.replace(/^\s*(\$|❯)\s+/, ''));
        continue;
      }
      cleaned.push(line);
    }

    if (!hadNoise || !cleaned.length) return null;
    var out = cleaned.join('\n').trim();
    return out && out !== text.trim() ? out : null;
  }

  function bindCopy(button, getText, defaultLabel) {
    button.addEventListener('click', function () {
      var text = getText();
      var done = function (label) {
        button.textContent = label;
        button.dataset.state = 'done';
        setTimeout(function () {
          button.textContent = defaultLabel;
          delete button.dataset.state;
        }, 1800);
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
  }

  document.querySelectorAll('.prose pre').forEach(function (pre) {
    var code = pre.querySelector('code');
    if (!code || pre.closest('.code-frame')) return;

    var lang = detectLang(pre, code);
    var verbatim = code.innerText || code.textContent || '';
    var lineCount = verbatim.replace(/\n$/, '').split('\n').length;
    var rawVersion = buildRawText(verbatim, lang);

    var frame = document.createElement('div');
    frame.className = 'code-frame';

    var bar = document.createElement('div');
    bar.className = 'code-frame__bar';

    var meta = document.createElement('div');
    meta.className = 'code-frame__meta';
    var langSpan = document.createElement('span');
    langSpan.className = 'code-frame__lang';
    var cleanLang = (lang || 'shell').toLowerCase();
    langSpan.textContent = friendlyLangs[cleanLang] || cleanLang;
    var linesSpan = document.createElement('span');
    linesSpan.textContent = lineCount + (lineCount === 1 ? ' line' : ' lines');
    meta.appendChild(langSpan);
    meta.appendChild(linesSpan);

    var actions = document.createElement('div');
    actions.className = 'code-frame__actions';

    if (rawVersion) {
      var rawBtn = document.createElement('button');
      rawBtn.type = 'button';
      rawBtn.className = 'copy-code copy-code--raw';
      rawBtn.textContent = labels.copyRaw;
      rawBtn.title = 'Copy executable lines without comments or $ prompts';
      bindCopy(rawBtn, function () { return rawVersion; }, labels.copyRaw);
      actions.appendChild(rawBtn);
    }

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-code';
    copyBtn.textContent = labels.copy;
    copyBtn.setAttribute('aria-label', labels.copy);
    bindCopy(copyBtn, function () { return code.innerText; }, labels.copy);
    actions.appendChild(copyBtn);

    bar.appendChild(meta);
    bar.appendChild(actions);

    pre.parentNode.insertBefore(frame, pre);
    frame.appendChild(bar);
    frame.appendChild(pre);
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
})();
