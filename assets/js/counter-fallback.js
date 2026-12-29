/* ==========================================================================
   缅因大哥养护站 — Vercount 计数双写兜底脚本 (counter-fallback.js)
   逻辑：
   1. 优先让 https://cn.vercount.one/js 在 7 秒内自行填充三个 span id；
   2. 若 7 秒后已成功显示有效数字，仅缓存到 localStorage，不再重复请求；
   3. 若 7 秒后仍为 "--" 或空值，以 15 秒超时 POST https://events.vercount.one/api/v2/log
      填充 busuanzi_value_site_pv / busuanzi_value_site_uv / busuanzi_value_page_pv，
      并将成功值写入 localStorage 供后续离线/超时兜底。
   ========================================================================== */
(function () {
  'use strict';

  var API_URL = 'https://events.vercount.one/api/v2/log';
  var CACHE_KEY = 'mc_vercount_cache_v1';
  var UV_KEY = 'mc_vercount_uv_seen_v1';
  var WAIT_MS = 7000;
  var FETCH_TIMEOUT_MS = 15000;

  var IDS = {
    site_pv: 'busuanzi_value_site_pv',
    site_uv: 'busuanzi_value_site_uv',
    page_pv: 'busuanzi_value_page_pv'
  };

  function getEls() {
    return {
      site_pv: document.getElementById(IDS.site_pv),
      site_uv: document.getElementById(IDS.site_uv),
      page_pv: document.getElementById(IDS.page_pv)
    };
  }

  function isValidNumText(el) {
    if (!el) return false;
    var txt = (el.textContent || '').trim();
    return /^\d[\d,]*$/.test(txt);
  }

  function allRendered(els) {
    return isValidNumText(els.site_pv) && isValidNumText(els.site_uv) && isValidNumText(els.page_pv);
  }

  function readCache() {
    try {
      var raw = window.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (obj && typeof obj.site_pv === 'number' && typeof obj.site_uv === 'number' && typeof obj.page_pv === 'number') {
        return obj;
      }
    } catch (e) {
      // ignore storage errors
    }
    return null;
  }

  function writeCache(data) {
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify({
        site_pv: data.site_pv,
        site_uv: data.site_uv,
        page_pv: data.page_pv,
        ts: Date.now()
      }));
    } catch (e) {
      // ignore storage errors
    }
  }

  function applyCounts(els, data) {
    if (!data) return false;
    var spv = Number(data.site_pv);
    var suv = Number(data.site_uv);
    var ppv = Number(data.page_pv);
    if (isNaN(spv) || isNaN(suv) || isNaN(ppv)) return false;
    if (els.site_pv) els.site_pv.textContent = String(spv);
    if (els.site_uv) els.site_uv.textContent = String(suv);
    if (els.page_pv) els.page_pv.textContent = String(ppv);
    return true;
  }

  function extractCounts(payload) {
    if (!payload || typeof payload !== 'object') return null;
    var src = (payload.data && typeof payload.data === 'object') ? payload.data : payload;
    if (src.site_pv == null && src.site_uv == null && src.page_pv == null) return null;
    var spv = Number(src.site_pv);
    var suv = Number(src.site_uv);
    var ppv = Number(src.page_pv);
    if (isNaN(spv) || isNaN(suv) || isNaN(ppv)) return null;
    if (payload.status === 'error' && spv === 0 && suv === 0 && ppv === 0) return null;
    return { site_pv: spv, site_uv: suv, page_pv: ppv };
  }

  function resolveTargetUrl() {
    var href = window.location.href || '';
    if (href.indexOf('http://') === 0 || href.indexOf('https://') === 0) {
      return href;
    }
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical && canonical.href) {
      return canonical.href;
    }
    return '';
  }

  function checkAndMarkNewUv() {
    try {
      var seen = window.localStorage.getItem(UV_KEY);
      if (seen === '1') return false;
      window.localStorage.setItem(UV_KEY, '1');
      return true;
    } catch (e) {
      return false;
    }
  }

  function runFallback() {
    var els = getEls();
    if (!els.site_pv && !els.site_uv && !els.page_pv) return;

    // If Vercount official script already succeeded within 7s, cache values and skip duplicate request
    if (allRendered(els)) {
      writeCache({
        site_pv: Number(els.site_pv.textContent.replace(/,/g, '')),
        site_uv: Number(els.site_uv.textContent.replace(/,/g, '')),
        page_pv: Number(els.page_pv.textContent.replace(/,/g, ''))
      });
      return;
    }

    var targetUrl = resolveTargetUrl();
    if (!targetUrl || typeof window.fetch !== 'function') {
      var offlineCache = readCache();
      if (offlineCache) applyCounts(els, offlineCache);
      return;
    }

    var controller = typeof window.AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? window.setTimeout(function () {
      controller.abort();
    }, FETCH_TIMEOUT_MS) : null;

    var reqOpts = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: targetUrl,
        isNewUv: checkAndMarkNewUv()
      })
    };
    if (controller) {
      reqOpts.signal = controller.signal;
    }

    window.fetch(API_URL, reqOpts)
      .then(function (res) {
        if (timer) window.clearTimeout(timer);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (json) {
        // Re-check in case primary script completed right before our response
        if (allRendered(els)) {
          writeCache({
            site_pv: Number(els.site_pv.textContent.replace(/,/g, '')),
            site_uv: Number(els.site_uv.textContent.replace(/,/g, '')),
            page_pv: Number(els.page_pv.textContent.replace(/,/g, ''))
          });
          return;
        }
        var parsed = extractCounts(json);
        if (parsed && applyCounts(els, parsed)) {
          writeCache(parsed);
        } else {
          var cached = readCache();
          if (cached) applyCounts(els, cached);
        }
      })
      .catch(function () {
        if (timer) window.clearTimeout(timer);
        if (!allRendered(els)) {
          var cached = readCache();
          if (cached) applyCounts(els, cached);
        }
      });
  }

  function schedule() {
    window.setTimeout(runFallback, WAIT_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule, { once: true });
  } else {
    schedule();
  }
})();
