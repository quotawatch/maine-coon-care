/* ==========================================================================
   缅因大哥养护站 — 站内搜索与多维筛选 (Pure Frontend)
   依赖：assets/js/articles-data.js (window.MC_ARTICLES)
   ========================================================================== */
(function () {
  'use strict';

  var root = document.getElementById('searchApp');
  if (!root || !Array.isArray(window.MC_ARTICLES)) return;

  var articles = window.MC_ARTICLES;
  var elQuery = document.getElementById('searchInput');
  var elCatRow = document.getElementById('searchCatFilters');
  var elTagRow = document.getElementById('searchTagFilters');
  var elStats = document.getElementById('searchStats');
  var elReset = document.getElementById('searchResetBtn');
  var elResults = document.getElementById('searchResults');
  var elEmpty = document.getElementById('searchEmptyState');
  var elForm = document.getElementById('searchForm');

  var state = {
    q: '',
    cat: 'all',
    tag: ''
  };

  var CATS = [
    { key: 'all', label: '全部栏目' },
    { key: 'feeding', label: '喂养指南' },
    { key: 'grooming', label: '掉毛清理' },
    { key: 'gear', label: '用品选购' },
    { key: 'health', label: '健康记录' },
    { key: 'breed', label: '品种鉴别' },
    { key: 'diary', label: '缪缪日记' }
  ];

  // Read initial query parameters (?q=...&cat=...&tag=...)
  function parseParams() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      if (params.get('q')) state.q = params.get('q').trim();
      if (params.get('cat')) state.cat = params.get('cat').trim();
      if (params.get('tag')) state.tag = params.get('tag').trim();
    } catch (e) {
      // fallback ignore
    }
    if (elQuery) elQuery.value = state.q;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Collect all unique tags ordered by frequency
  function getTopTags() {
    var counts = {};
    for (var i = 0; i < articles.length; i++) {
      var tags = articles[i].tags || [];
      for (var j = 0; j < tags.length; j++) {
        counts[tags[j]] = (counts[tags[j]] || 0) + 1;
      }
    }
    return Object.keys(counts).sort(function (a, b) {
      if (counts[b] !== counts[a]) return counts[b] - counts[a];
      return a.localeCompare(b, 'zh-CN');
    });
  }

  var allTags = getTopTags();

  function renderFilters() {
    if (elCatRow) {
      elCatRow.innerHTML = '';
      for (var i = 0; i < CATS.length; i++) {
        (function (c) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'filter-chip' + (state.cat === c.key ? ' is-active' : '');
          btn.textContent = c.label;
          btn.addEventListener('click', function () {
            state.cat = c.key;
            renderAll();
          });
          elCatRow.appendChild(btn);
        })(CATS[i]);
      }
    }

    if (elTagRow) {
      elTagRow.innerHTML = '';
      var limit = 18;
      var shown = allTags.slice(0, limit);
      if (state.tag && shown.indexOf(state.tag) === -1) {
        shown.unshift(state.tag);
      }
      for (var j = 0; j < shown.length; j++) {
        (function (tg) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'filter-chip filter-chip-tag' + (state.tag === tg ? ' is-active' : '');
          btn.textContent = '#' + tg;
          btn.addEventListener('click', function () {
            state.tag = (state.tag === tg) ? '' : tg;
            renderAll();
          });
          elTagRow.appendChild(btn);
        })(shown[j]);
      }
    }
  }

  function matchArticle(art) {
    if (state.cat && state.cat !== 'all' && art.category !== state.cat) {
      return false;
    }
    if (state.tag && (!art.tags || art.tags.indexOf(state.tag) === -1)) {
      return false;
    }
    if (state.q) {
      var tokens = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      var hay = (
        art.title + ' ' +
        art.summary + ' ' +
        art.categoryName + ' ' +
        (art.tags || []).join(' ')
      ).toLowerCase();
      for (var t = 0; t < tokens.length; t++) {
        if (hay.indexOf(tokens[t]) === -1) return false;
      }
    }
    return true;
  }

  function renderResults() {
    var matched = articles.filter(matchArticle);
    var hasFilter = Boolean(state.q || (state.cat && state.cat !== 'all') || state.tag);

    if (elReset) {
      elReset.style.display = hasFilter ? 'inline-flex' : 'none';
    }

    if (elStats) {
      var desc = '共找到 ' + matched.length + ' 篇长文（全站收录 ' + articles.length + ' 篇）';
      if (state.tag) desc += ' · 标签：#' + state.tag;
      if (state.q) desc += ' · 关键词：“' + state.q + '”';
      elStats.textContent = desc;
    }

    if (!elResults || !elEmpty) return;

    if (matched.length === 0) {
      elResults.innerHTML = '';
      elResults.style.display = 'none';
      elEmpty.style.display = 'block';
      return;
    }

    elEmpty.style.display = 'none';
    elResults.style.display = 'grid';

    var html = [];
    for (var i = 0; i < matched.length; i++) {
      var a = matched[i];
      var pillCls = a.category === 'health' ? 'pill-sage' : (a.category === 'diary' ? 'pill-slate' : 'pill-accent');
      var tagHtml = (a.tags || []).map(function (tg) {
        return '<button type="button" class="tag-inline" data-pick-tag="' + escapeHtml(tg) + '">#' + escapeHtml(tg) + '</button>';
      }).join('');

      html.push(
        '<article class="card">' +
          '<div class="card-meta">' +
            '<span class="pill ' + pillCls + '">' + escapeHtml(a.categoryName) + '</span>' +
            '<span>' + escapeHtml(a.readTime) + '</span>' +
          '</div>' +
          '<h3><a href="' + escapeHtml(a.url) + '">' + escapeHtml(a.title) + '</a></h3>' +
          '<p>' + escapeHtml(a.summary) + '</p>' +
          '<div class="tag-list-row">' + tagHtml + '</div>' +
          '<a class="card-link" href="' + escapeHtml(a.url) + '">阅读全文 →</a>' +
        '</article>'
      );
    }
    elResults.innerHTML = html.join('');

    var inlineBtns = elResults.querySelectorAll('[data-pick-tag]');
    for (var b = 0; b < inlineBtns.length; b++) {
      inlineBtns[b].addEventListener('click', function () {
        state.tag = this.getAttribute('data-pick-tag');
        renderAll();
      });
    }
  }

  function renderAll() {
    renderFilters();
    renderResults();
  }

  if (elForm) {
    elForm.addEventListener('submit', function (evt) {
      evt.preventDefault();
      state.q = (elQuery.value || '').trim();
      renderAll();
    });
  }

  if (elQuery) {
    elQuery.addEventListener('input', function () {
      state.q = (elQuery.value || '').trim();
      renderResults();
    });
  }

  if (elReset) {
    elReset.addEventListener('click', function () {
      state.q = '';
      state.cat = 'all';
      state.tag = '';
      if (elQuery) elQuery.value = '';
      renderAll();
    });
  }

  // Hot keyword buttons inside empty state
  var quickBtns = root.querySelectorAll('[data-quick-q]');
  for (var q = 0; q < quickBtns.length; q++) {
    quickBtns[q].addEventListener('click', function () {
      state.q = this.getAttribute('data-quick-q') || '';
      state.cat = 'all';
      state.tag = '';
      if (elQuery) elQuery.value = state.q;
      renderAll();
    });
  }

  parseParams();
  renderAll();
})();
