/* ==========================================================================
   缅因大哥养护站 — 缅因猫体重记录表 (Pure Frontend + localStorage + SVG曲线 + CSV导出)
   ========================================================================== */
(function () {
  'use strict';

  var app = document.getElementById('weightTrackerApp');
  if (!app) return;

  var STORAGE_KEY = 'mc_weight_tracker_v1';

  var form = document.getElementById('weightForm');
  var elDate = document.getElementById('wtDate');
  var elKg = document.getElementById('wtKg');
  var elNote = document.getElementById('wtNote');
  var elError = document.getElementById('wtErrorBox');

  var outLatest = document.getElementById('wtLatest');
  var outDelta = document.getElementById('wtDelta');
  var outDeltaHint = document.getElementById('wtDeltaHint');
  var outMinMax = document.getElementById('wtMinMax');
  var outCount = document.getElementById('wtCount');

  var chartContainer = document.getElementById('wtChartContainer');
  var emptyState = document.getElementById('wtEmptyState');
  var tableSection = document.getElementById('wtTableSection');
  var tableBody = document.getElementById('wtTableBody');

  var btnSample = document.getElementById('loadSampleWeightBtn');
  var btnExportCsv = document.getElementById('exportCsvBtn');
  var btnCopySummary = document.getElementById('copyWeightSummaryBtn');
  var btnPrint = document.getElementById('printWeightBtn');
  var btnClearAll = document.getElementById('clearAllWeightBtn');

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  if (elDate && !elDate.value) {
    elDate.value = todayStr();
  }

  function loadRecords() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          return arr.filter(function (r) {
            return r && typeof r.date === 'string' && typeof r.kg === 'number' && !isNaN(r.kg);
          });
        }
      }
    } catch (e) {
      // ignore storage errors
    }
    return [];
  }

  var records = loadRecords();

  function saveRecords() {
    records.sort(function (a, b) {
      if (a.date < b.date) return -1;
      if (a.date > b.date) return 1;
      return (a.id || '').localeCompare(b.id || '');
    });
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch (e) {
      // ignore
    }
  }

  function showError(msg) {
    if (!elError) return;
    if (msg) {
      elError.textContent = msg;
      elError.style.display = 'block';
    } else {
      elError.textContent = '';
      elError.style.display = 'none';
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderChart(list) {
    if (!chartContainer) return;
    if (!list.length) {
      chartContainer.innerHTML = '';
      return;
    }

    var w = 640;
    var h = 250;
    var padL = 48;
    var padR = 24;
    var padT = 26;
    var padB = 42;
    var innerW = w - padL - padR;
    var innerH = h - padT - padB;

    var minKg = list[0].kg;
    var maxKg = list[0].kg;
    for (var i = 1; i < list.length; i++) {
      if (list[i].kg < minKg) minKg = list[i].kg;
      if (list[i].kg > maxKg) maxKg = list[i].kg;
    }
    var range = maxKg - minKg;
    var yMin = Math.max(0, Math.floor((minKg - Math.max(0.4, range * 0.25)) * 2) / 2);
    var yMax = Math.ceil((maxKg + Math.max(0.4, range * 0.25)) * 2) / 2;
    if (yMax <= yMin) yMax = yMin + 1;

    function xPos(idx) {
      if (list.length === 1) return padL + innerW / 2;
      return padL + (idx / (list.length - 1)) * innerW;
    }
    function yPos(kg) {
      return padT + innerH - ((kg - yMin) / (yMax - yMin)) * innerH;
    }

    var svgParts = [];
    svgParts.push('<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" role="img" aria-label="缅因猫体重变化折线图" style="display:block;max-width:100%;height:auto;">');
    svgParts.push('<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="12" fill="#FFFDF9"/>');

    // Horizontal grid lines (4 steps)
    var steps = 4;
    for (var s = 0; s <= steps; s++) {
      var val = yMin + ((yMax - yMin) * s) / steps;
      var gy = yPos(val);
      svgParts.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#E7DDD0" stroke-dasharray="4 4" stroke-width="1"/>');
      svgParts.push('<text x="' + (padL - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#786A60">' + val.toFixed(1) + '</text>');
    }

    // Y axis unit
    svgParts.push('<text x="' + padL + '" y="14" font-size="11" fill="#786A60">单位：kg</text>');

    // Area + polyline
    var polyPts = [];
    for (var j = 0; j < list.length; j++) {
      polyPts.push(xPos(j).toFixed(1) + ',' + yPos(list[j].kg).toFixed(1));
    }

    if (list.length >= 2) {
      var areaPts =
        xPos(0).toFixed(1) + ',' + (padT + innerH) + ' ' +
        polyPts.join(' ') + ' ' +
        xPos(list.length - 1).toFixed(1) + ',' + (padT + innerH);
      svgParts.push('<polygon points="' + areaPts + '" fill="rgba(184, 90, 52, 0.11)"/>');
      svgParts.push('<polyline fill="none" stroke="#B85A34" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="' + polyPts.join(' ') + '"/>');
    }

    // Dots & value labels
    var labelStep = list.length > 8 ? Math.ceil(list.length / 6) : 1;
    for (var k = 0; k < list.length; k++) {
      var cx = xPos(k);
      var cy = yPos(list[k].kg);
      svgParts.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="5" fill="#FFFFFF" stroke="#B85A34" stroke-width="2.5"/>');

      var showLabel = (k === 0 || k === list.length - 1 || k % labelStep === 0);
      if (showLabel) {
        svgParts.push('<text x="' + cx.toFixed(1) + '" y="' + (cy - 10).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#2B221C">' + list[k].kg.toFixed(2).replace(/0$/, '') + '</text>');
        var shortDate = list[k].date.slice(5); // MM-DD
        svgParts.push('<text x="' + cx.toFixed(1) + '" y="' + (h - 14) + '" text-anchor="middle" font-size="11" fill="#786A60">' + escapeHtml(shortDate) + '</text>');
      }
    }

    svgParts.push('</svg>');
    chartContainer.innerHTML = svgParts.join('');
  }

  function render() {
    saveRecords();

    if (records.length === 0) {
      if (outLatest) outLatest.textContent = '--';
      if (outDelta) outDelta.textContent = '--';
      if (outDeltaHint) outDeltaHint.textContent = '记录 2 次以上自动对比变化幅度';
      if (outMinMax) outMinMax.textContent = '--';
      if (outCount) outCount.textContent = '共 0 条记录';
      if (emptyState) emptyState.style.display = 'block';
      if (tableSection) tableSection.style.display = 'none';
      if (chartContainer) chartContainer.innerHTML = '';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';
    if (tableSection) tableSection.style.display = 'block';

    var latest = records[records.length - 1];
    var minKg = records[0].kg;
    var maxKg = records[0].kg;
    for (var i = 1; i < records.length; i++) {
      if (records[i].kg < minKg) minKg = records[i].kg;
      if (records[i].kg > maxKg) maxKg = records[i].kg;
    }

    if (outLatest) outLatest.textContent = latest.kg.toFixed(2).replace(/\.00$/, '') + ' kg';
    if (outMinMax) outMinMax.textContent = minKg.toFixed(2).replace(/0$/, '') + ' – ' + maxKg.toFixed(2).replace(/0$/, '') + ' kg';
    if (outCount) outCount.textContent = '共 ' + records.length + ' 条本地记录（最新：' + latest.date + '）';

    if (records.length >= 2) {
      var prev = records[records.length - 2];
      var diffKg = latest.kg - prev.kg;
      var diffG = Math.round(diffKg * 1000);
      var pct = prev.kg > 0 ? (diffKg / prev.kg) * 100 : 0;
      var sign = diffG > 0 ? '+' : '';
      if (outDelta) outDelta.textContent = sign + diffG + ' g（' + sign + pct.toFixed(1) + '%）';
      if (outDeltaHint) {
        if (pct < -3) {
          outDeltaHint.textContent = '降幅偏快：请核查进食精神与减重速度，必要时咨询执业兽医';
        } else if (pct > 4) {
          outDeltaHint.textContent = '较上次增重明显：幼猫抽条期正常，成年猫建议结合 BCS 触诊复核';
        } else {
          outDeltaHint.textContent = '对比上次（' + prev.date + ' · ' + prev.kg + ' kg）波动平稳';
        }
      }
    } else {
      if (outDelta) outDelta.textContent = '首次记录';
      if (outDeltaHint) outDeltaHint.textContent = '建议每 2–4 周固定早饭前再称一次';
    }

    renderChart(records);

    // Render table (newest first for convenient reading)
    tableBody.innerHTML = '';
    for (var r = records.length - 1; r >= 0; r--) {
      (function (rec, idx) {
        var tr = document.createElement('tr');
        var changeCell = '—';
        if (idx > 0) {
          var dg = Math.round((rec.kg - records[idx - 1].kg) * 1000);
          changeCell = (dg > 0 ? '+' : '') + dg + ' g';
        }
        tr.innerHTML =
          '<td><strong>' + escapeHtml(rec.date) + '</strong></td>' +
          '<td><strong>' + rec.kg.toFixed(2).replace(/\.00$/, '') + ' kg</strong></td>' +
          '<td>' + changeCell + '</td>' +
          '<td>' + escapeHtml(rec.note || '常规称重') + '</td>' +
          '<td class="no-print"><button type="button" class="check-del" data-del-id="' + escapeHtml(rec.id) + '">删除</button></td>';
        tableBody.appendChild(tr);
      })(records[r], r);
    }

    var delBtns = tableBody.querySelectorAll('[data-del-id]');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].addEventListener('click', function () {
        var id = this.getAttribute('data-del-id');
        records = records.filter(function (it) { return it.id !== id; });
        render();
        if (window.MaineCoonSite) {
          window.MaineCoonSite.showToast('已删除该条体重记录');
        }
      });
    }
  }

  form.addEventListener('submit', function (evt) {
    evt.preventDefault();
    showError('');

    var dateVal = (elDate.value || '').trim();
    var kgVal = parseFloat(elKg.value);
    var noteVal = (elNote.value || '').trim();

    if (!dateVal) {
      showError('请选择称重日期。');
      return;
    }
    if (isNaN(kgVal) || kgVal < 0.2 || kgVal > 20) {
      showError('体重请输入 0.2 – 20.0 kg 之间的有效数字（例如 7.45）。');
      return;
    }
    if (noteVal.length > 40) {
      showError('备注请控制在 40 字以内。');
      return;
    }

    var roundedKg = Math.round(kgVal * 100) / 100;
    records.push({
      id: 'w_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      date: dateVal,
      kg: roundedKg,
      note: noteVal
    });

    elKg.value = '';
    elNote.value = '';
    render();
    if (window.MaineCoonSite) {
      window.MaineCoonSite.showToast('已保存 ' + dateVal + '（' + roundedKg + ' kg）到本地记录');
    }
  });

  if (btnSample) {
    btnSample.addEventListener('click', function () {
      records = [
        { id: 's1', date: '2026-07-15', kg: 6.4, note: '1岁半青年骨架期' },
        { id: 's2', date: '2026-08-15', kg: 6.85, note: '绝育后换称重分餐' },
        { id: 's3', date: '2026-09-15', kg: 7.2, note: '早晚增湿粮补水' },
        { id: 's4', date: '2026-10-15', kg: 7.65, note: '秋季蓄冬毛围脖' },
        { id: 's5', date: '2026-11-15', kg: 8.05, note: 'BCS触诊标准5分' },
        { id: 's6', date: '2026-12-15', kg: 8.2, note: '维持理想体态' }
      ];
      render();
      if (window.MaineCoonSite) {
        window.MaineCoonSite.showToast('已载入银虎斑成长示例数据（可随时清空替换）');
      }
    });
  }

  if (btnExportCsv) {
    btnExportCsv.addEventListener('click', function () {
      if (!records.length) {
        showError('当前暂无记录可导出，请先添加至少一条体重数据。');
        return;
      }
      var lines = ['日期,体重(kg),备注'];
      for (var i = 0; i < records.length; i++) {
        var safeNote = '"' + String(records[i].note || '').replace(/"/g, '""') + '"';
        lines.push(records[i].date + ',' + records[i].kg + ',' + safeNote);
      }
      var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'maine-coon-weight-log.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      if (window.MaineCoonSite) {
        window.MaineCoonSite.showToast('已导出 CSV 表格（Excel 打开中文不乱码）');
      }
    });
  }

  if (btnCopySummary) {
    btnCopySummary.addEventListener('click', function () {
      if (!records.length) {
        showError('当前暂无记录可复制，请先添加体重数据。');
        return;
      }
      var lines = ['【缅因大哥养护站 · 体重记录摘要】'];
      var recent = records.slice(-6);
      for (var i = 0; i < recent.length; i++) {
        lines.push(recent[i].date + '：' + recent[i].kg + ' kg' + (recent[i].note ? '（' + recent[i].note + '）' : ''));
      }
      if (window.MaineCoonSite && window.MaineCoonSite.copyText) {
        window.MaineCoonSite.copyText(lines.join('\n'), '已复制近期体重记录摘要');
      }
    });
  }

  if (btnPrint) {
    btnPrint.addEventListener('click', function () {
      window.print();
    });
  }

  if (btnClearAll) {
    btnClearAll.addEventListener('click', function () {
      if (!records.length) return;
      if (window.confirm('确认清空全部本地体重记录？清空前可先点击“导出 CSV”备份。')) {
        records = [];
        render();
        if (window.MaineCoonSite) {
          window.MaineCoonSite.showToast('已清空本地体重记录');
        }
      }
    });
  }

  render();
})();
