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

  // Toast helper for reserved monetization / community placeholders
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

  window.MaineCoonSite = {
    showToast: showToast
  };

  // Handle placeholder links cleanly without awkward jump to top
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
