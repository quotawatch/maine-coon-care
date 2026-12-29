/* ==========================================================================
   缅因大哥养护站 — Shared Interactive UI Script
   ========================================================================== */
(function () {
  'use strict';

  // Mobile navigation drawer
  var menuBtn = document.getElementById('menuToggle');
  var drawer = document.getElementById('mobileDrawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var expanded = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!expanded));
      drawer.classList.toggle('is-open', !expanded);
    });
  }

  // Reading progress bar + Back to top button
  var progressBar = document.getElementById('readingProgress');
  var backToTop = document.getElementById('backToTop');

  function handleScroll() {
    var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    if (progressBar) {
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressBar.style.width = pct.toFixed(1) + '%';
    }
    if (backToTop) {
      backToTop.classList.toggle('is-visible', scrollTop > 420);
    }
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Toast helper
  var toastEl = null;
  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'site-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 3200);
  }

  function fallbackCopy(text, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(okMsg || '已复制到剪贴板');
    } catch (e) {
      showToast('复制失败，请手动选中文本复制');
    }
    document.body.removeChild(ta);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(okMsg || '已复制到剪贴板');
      }).catch(function () {
        fallbackCopy(text, okMsg);
      });
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  window.MaineCoonSite = {
    showToast: showToast,
    copyText: copyText
  };

  // Handle placeholder links cleanly
  var placeholderLinks = document.querySelectorAll('[data-placeholder]');
  for (var i = 0; i < placeholderLinks.length; i++) {
    placeholderLinks[i].addEventListener('click', function (evt) {
      evt.preventDefault();
      var kind = this.getAttribute('data-placeholder');
      if (kind === 'affiliate') {
        showToast('用品推广位预留中：暂不跳转外部购买链接，仅作选购参考');
      } else if (kind === 'douyin') {
        showToast('抖音号引流位预留中：后续将上线缅因大哥实测与日常短视频');
      } else if (kind === 'community') {
        showToast('云室友社群与周刊订阅占位中：本站不收集手机号、邮箱或个人隐私');
      } else {
        showToast('该功能位已预留，敬请期待后续开放');
      }
    });
  }

  // Column Hub Tag Filter ([data-hub-filter])
  var hubFilterBar = document.querySelector('[data-hub-filter]');
  if (hubFilterBar) {
    var filterBtns = hubFilterBar.querySelectorAll('[data-filter-tag]');
    var clearBtn = document.getElementById('hubFilterClear');
    var countEl = document.getElementById('hubFilterCount');
    var cards = document.querySelectorAll('[data-article-tags]');
    var activeTag = '';

    function applyHubFilter() {
      var shown = 0;
      for (var c = 0; c < cards.length; c++) {
        var tagStr = cards[c].getAttribute('data-article-tags') || '';
        var tagArr = tagStr.split(',').filter(Boolean);
        var match = !activeTag || tagArr.indexOf(activeTag) !== -1;
        cards[c].style.display = match ? '' : 'none';
        if (match) shown++;
      }
      for (var b = 0; b < filterBtns.length; b++) {
        var t = filterBtns[b].getAttribute('data-filter-tag') || '';
        filterBtns[b].classList.toggle('is-active', t === activeTag);
      }
      if (clearBtn) {
        clearBtn.style.display = activeTag ? 'inline-flex' : 'none';
      }
      if (countEl) {
        countEl.textContent = activeTag
          ? ('已筛选标签「#' + activeTag + '」：共 ' + shown + ' 篇')
          : ('本栏目全部长文：共 ' + cards.length + ' 篇');
      }
    }

    for (var fb = 0; fb < filterBtns.length; fb++) {
      filterBtns[fb].addEventListener('click', function () {
        var picked = this.getAttribute('data-filter-tag') || '';
        activeTag = (picked && picked === activeTag) ? '' : picked;
        applyHubFilter();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        activeTag = '';
        applyHubFilter();
      });
    }

    applyHubFilter();
  }

  // Highlight active TOC heading on long articles
  var tocLinks = document.querySelectorAll('.toc-list a[href^="#"]');
  if (tocLinks.length > 0 && 'IntersectionObserver' in window) {
    var linkMap = {};
    var targets = [];
    for (var j = 0; j < tocLinks.length; j++) {
      var hash = tocLinks[j].getAttribute('href').slice(1);
      var target = document.getElementById(hash);
      if (target) {
        linkMap[hash] = tocLinks[j];
        targets.push(target);
      }
    }
    if (targets.length > 0) {
      var observer = new IntersectionObserver(function (entries) {
        for (var k = 0; k < entries.length; k++) {
          if (entries[k].isIntersecting) {
            var id = entries[k].target.id;
            for (var m = 0; m < tocLinks.length; m++) {
              tocLinks[m].classList.remove('is-current');
            }
            if (linkMap[id]) {
              linkMap[id].classList.add('is-current');
            }
          }
        }
      }, { rootMargin: '-80px 0px -65% 0px', threshold: 0.01 });

      for (var t = 0; t < targets.length; t++) {
        observer.observe(targets[t]);
      }
    }
  }
})();
