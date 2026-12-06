(function () {
  var panel = document.querySelector('[data-search-panel]');
  var input = document.querySelector('[data-search-input]');
  var results = document.querySelector('[data-search-results]');
  if (!panel || !input || !results) return;

  var sources = (panel.dataset.searchSources || '')
    .split(',')
    .map(function (value) { return value.trim(); })
    .filter(Boolean);
  if (!sources.length) return;

  var status = document.querySelector('[data-search-status]');
  var documents = null;
  var loading = null;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  function normalise(json) {
    var docs = json.documentStore && json.documentStore.docs;
    if (docs && !Array.isArray(docs)) {
      return Object.keys(docs).map(function (id) {
        var doc = docs[id];
        return {
          title: doc.title || '',
          body: (doc.description ? doc.description + '\n' : '') + (doc.body || ''),
          url: doc.path || doc.url || doc.id || ''
        };
      });
    }
    var list = Array.isArray(docs) ? docs : Array.isArray(json.docs) ? json.docs : Array.isArray(json) ? json : [];
    return list.map(function (doc) {
      return {
        title: doc.title || '',
        body: doc.body || '',
        url: doc.path || doc.url || doc.id || ''
      };
    });
  }

  function load() {
    if (documents) return Promise.resolve(documents);
    if (loading) return loading;
    loading = Promise.all(
      sources.map(function (url) {
        return fetch(url)
          .then(function (response) { return response.ok ? response.json() : null; })
          .catch(function () { return null; });
      })
    ).then(function (payloads) {
      var merged = [];
      payloads.forEach(function (payload) {
        if (payload) merged = merged.concat(normalise(payload));
      });
      documents = merged;
      return documents;
    });
    return loading;
  }

  function score(doc, terms) {
    var title = (doc.title || '').toLowerCase();
    var body = (doc.body || '').toLowerCase();
    var total = 0;
    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      if (title.indexOf(term) !== -1) total += 6;
      if (body.indexOf(term) !== -1) total += 1;
    }
    return total;
  }

  function excerpt(doc, terms) {
    var body = doc.body || '';
    var lower = body.toLowerCase();
    var at = -1;
    for (var i = 0; i < terms.length && at === -1; i++) {
      at = lower.indexOf(terms[i]);
    }
    if (at === -1) return body.slice(0, 140);
    var start = Math.max(0, at - 60);
    var text = body.slice(start, start + 170).trim();
    return (start > 0 ? '…' : '') + text + '…';
  }

  function render(term) {
    var terms = term.toLowerCase().split(/\s+/).filter(function (t) { return t.length > 1; });
    if (!terms.length) {
      results.innerHTML = '';
      setStatus('');
      return;
    }
    var hits = (documents || [])
      .map(function (doc) { return { doc: doc, score: score(doc, terms) }; })
      .filter(function (hit) { return hit.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 20);

    setStatus(hits.length + ' ' + (panel.dataset.searchResultsLabel || ''));
    activeIndex = -1;

    if (!hits.length) {
      results.innerHTML = '<li class="search-empty">' + escapeHtml(panel.dataset.searchEmpty || '') + '</li>';
      return;
    }

    results.innerHTML = hits
      .map(function (hit) {
        return (
          '<li><a href="' + escapeHtml(hit.doc.url) + '">' +
          '<span class="search-result__title">' + escapeHtml(hit.doc.title || hit.doc.url) + '</span>' +
          '<span class="search-result__path">' + escapeHtml(hit.doc.url) + '</span>' +
          '<span class="search-result__excerpt">' + escapeHtml(excerpt(hit.doc, terms)) + '</span>' +
          '</a></li>'
        );
      })
      .join('');
  }

  var timer = null;
  var activeIndex = -1;

  function links() {
    return Array.prototype.slice.call(results.querySelectorAll('a'));
  }

  function highlight(next) {
    var items = links();
    if (!items.length) return;
    activeIndex = (next + items.length) % items.length;
    items.forEach(function (item, index) {
      if (index === activeIndex) item.classList.add('is-active');
      else item.classList.remove('is-active');
    });
    items[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  input.addEventListener('input', function () {
    var value = input.value.trim();
    if (!value) {
      results.innerHTML = '';
      setStatus('');
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(function () {
      setStatus('…');
      load().then(function () { render(value); });
    }, 120);
  });

  input.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      highlight(activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      highlight(activeIndex - 1);
    } else if (event.key === 'Enter') {
      var items = links();
      if (!items.length) return;
      event.preventDefault();
      items[activeIndex >= 0 ? activeIndex : 0].click();
    }
  });

  results.addEventListener('mousemove', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    var items = links();
    var index = items.indexOf(link);
    if (index !== -1 && index !== activeIndex) {
      activeIndex = index;
      items.forEach(function (item, i) { item.classList.toggle('is-active', i === index); });
    }
  });
})();
