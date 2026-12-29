/* ==========================================================================
   缅因大哥养护站 — 缅因猫全毛色与花纹图鉴双维筛选 (Pure Frontend)
   支持：大类筛选（纯色/虎斑/加白双色/三花玳瑁/烟色阴影/不认可色）+ 花纹筛选（经典/鱼骨/斑点/无花纹）
   ========================================================================== */
(function () {
  'use strict';

  var app = document.getElementById('breedAtlasApp');
  if (!app) return;

  var catBtns = app.querySelectorAll('[data-breed-cat]');
  var patBtns = app.querySelectorAll('[data-breed-pattern]');
  var cards = app.querySelectorAll('[data-coat-card]');
  var groupSections = app.querySelectorAll('[data-coat-section]');
  var countEl = document.getElementById('atlasFilterCount');
  var clearBtn = document.getElementById('atlasClearBtn');
  var emptyBox = document.getElementById('atlasEmptyState');
  var emptyResetBtn = document.getElementById('atlasEmptyResetBtn');

  var state = {
    cat: 'all',
    pattern: 'all'
  };

  function applyFilter() {
    var visibleCount = 0;

    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var cCat = card.getAttribute('data-cat') || '';
      var cPats = (card.getAttribute('data-patterns') || '').split(',').filter(Boolean);

      var matchCat = (state.cat === 'all') || (cCat === state.cat);
      var matchPat = (state.pattern === 'all') || (cPats.indexOf(state.pattern) !== -1);
      var show = matchCat && matchPat;

      card.style.display = show ? '' : 'none';
      if (show) visibleCount++;
    }

    // Hide empty group headers when filtering
    for (var s = 0; s < groupSections.length; s++) {
      var sec = groupSections[s];
      var secCards = sec.querySelectorAll('[data-coat-card]');
      var hasAny = false;
      for (var k = 0; k < secCards.length; k++) {
        if (secCards[k].style.display !== 'none') {
          hasAny = true;
          break;
        }
      }
      sec.style.display = hasAny ? '' : 'none';
    }

    // Update active chip styles
    for (var b = 0; b < catBtns.length; b++) {
      catBtns[b].classList.toggle('is-active', catBtns[b].getAttribute('data-breed-cat') === state.cat);
    }
    for (var p = 0; p < patBtns.length; p++) {
      patBtns[p].classList.toggle('is-active', patBtns[p].getAttribute('data-breed-pattern') === state.pattern);
    }

    var isFiltered = (state.cat !== 'all' || state.pattern !== 'all');
    if (clearBtn) {
      clearBtn.style.display = isFiltered ? 'inline-flex' : 'none';
    }
    if (emptyBox) {
      emptyBox.style.display = visibleCount === 0 ? 'block' : 'none';
    }
    if (countEl) {
      var catLabels = {
        all: '全部大类',
        solid: '纯色',
        tabby: '虎斑',
        bicolor: '加白双色',
        tortie: '三花玳瑁',
        'smoke-shaded': '烟色与阴影',
        nonstandard: '协会不认可色'
      };
      var patLabels = {
        all: '全部花纹',
        classic: '经典虎斑',
        mackerel: '鱼骨虎斑',
        spotted: '斑点虎斑',
        none: '无花纹'
      };
      countEl.textContent =
        '当前展示 ' + visibleCount + ' / ' + cards.length + ' 种毛色（' +
        (catLabels[state.cat] || state.cat) + ' · ' + (patLabels[state.pattern] || state.pattern) + '）';
    }
  }

  for (var i = 0; i < catBtns.length; i++) {
    catBtns[i].addEventListener('click', function () {
      state.cat = this.getAttribute('data-breed-cat') || 'all';
      applyFilter();
    });
  }

  for (var j = 0; j < patBtns.length; j++) {
    patBtns[j].addEventListener('click', function () {
      state.pattern = this.getAttribute('data-breed-pattern') || 'all';
      applyFilter();
    });
  }

  function resetAll() {
    state.cat = 'all';
    state.pattern = 'all';
    applyFilter();
  }

  if (clearBtn) clearBtn.addEventListener('click', resetAll);
  if (emptyResetBtn) emptyResetBtn.addEventListener('click', resetAll);

  applyFilter();
})();
