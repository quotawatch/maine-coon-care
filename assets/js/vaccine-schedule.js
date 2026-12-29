/* ==========================================================================
   缅因大哥养护站 — 疫苗驱虫提醒表生成器 (Pure Frontend + 校验 + 复制 + 打印 + ICS)
   ========================================================================== */
(function () {
  'use strict';

  var form = document.getElementById('scheduleForm');
  if (!form) return;

  var elName = document.getElementById('catNick');
  var elBirth = document.getElementById('birthDate');
  var elHome = document.getElementById('homeDate');
  var elEnv = document.getElementById('livingEnv');
  var elDeworm = document.getElementById('dewormFreq');
  var elShotDone = document.getElementById('firstShotDone');
  var elShotWrap = document.getElementById('firstShotDateWrap');
  var elShotDate = document.getElementById('firstShotDate');
  var elError = document.getElementById('scheduleErrorBox');

  var outTitle = document.getElementById('scheduleTitle');
  var outMeta = document.getElementById('scheduleMeta');
  var vaccineBody = document.getElementById('vaccineTableBody');
  var dewormBody = document.getElementById('dewormTableBody');
  var btnCopy = document.getElementById('copyScheduleBtn');
  var btnPrint = document.getElementById('printScheduleBtn');
  var btnIcs = document.getElementById('exportIcsBtn');

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function toInputDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function parseDate(str) {
    if (!str) return null;
    var parts = str.split('-');
    if (parts.length !== 3) return null;
    var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    return isNaN(d.getTime()) ? null : d;
  }

  function addDays(date, days) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + days);
    return d;
  }

  function addMonths(date, months) {
    return new Date(date.getFullYear(), date.getMonth() + months, date.getDate());
  }

  function maxDate(a, b) {
    return a.getTime() >= b.getTime() ? a : b;
  }

  function formatCN(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function weeksBetween(birth, target) {
    var diffDays = Math.round((target.getTime() - birth.getTime()) / 86400000);
    if (diffDays < 0) return '出生前';
    if (diffDays < 140) {
      return '约 ' + Math.round(diffDays / 7) + ' 周龄';
    }
    var months = (diffDays / 30.4375).toFixed(1).replace(/\.0$/, '');
    return '约 ' + months + ' 月龄';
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

  var today = new Date();
  today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!elBirth.value) {
    elBirth.value = toInputDate(addDays(today, -70));
  }
  if (!elHome.value) {
    elHome.value = toInputDate(today);
  }
  if (!elShotDate.value) {
    elShotDate.value = toInputDate(addDays(today, -14));
  }

  var currentEvents = [];
  var lastTextSummary = '';

  function toggleFirstShot() {
    if (elShotWrap) {
      elShotWrap.style.display = elShotDone.value === 'yes' ? 'block' : 'none';
    }
  }

  function generate() {
    toggleFirstShot();
    var warns = [];
    var nick = (elName.value || '').trim() || '缅因大哥';
    var birth = parseDate(elBirth.value);
    var home = parseDate(elHome.value);
    var env = elEnv.value || 'indoor';
    var dewormMode = elDeworm.value || 'standard';
    var shotDone = elShotDone.value === 'yes';
    var shot1Manual = parseDate(elShotDate.value);

    if (!birth) {
      birth = addDays(today, -70);
      warns.push('出生日期无效，已暂按 10 周前推算。');
    }
    if (!home) {
      home = today;
      warns.push('到家日期无效，已暂按今日推算。');
    }
    if (home.getTime() < birth.getTime()) {
      warns.push('到家日期不能早于出生日期，已暂按出生日期对齐展示，请修正日期。');
      home = birth;
    }
    if (shotDone) {
      if (!shot1Manual) {
        warns.push('请选择已接种第 1 针猫三联的日期。');
      } else if (shot1Manual.getTime() < birth.getTime()) {
        warns.push('首针接种日期早于出生日期，请核对日期后再打印。');
        shot1Manual = addDays(birth, 56);
      }
    }
    showError(warns.join(' '));

    var envText = env === 'outdoor' ? '偶尔外出/接触阳台草地' : (env === 'multi' ? '多猫共同生活' : '纯室内饲养');
    outTitle.textContent = nick + ' · 疫苗与驱虫养护提醒表';
    outMeta.textContent = '出生日期：' + formatCN(birth) + ' ｜ 到家日期：' + formatCN(home) + ' ｜ 环境：' + envText;

    var rows = [];
    var adaptEnd = addDays(home, 10);
    rows.push({
      date: home,
      endDate: adaptEnd,
      title: '到家应激适应与健康观察期',
      detail: '保持安静与原粮过渡，观察食欲、排便与呼吸；此阶段暂缓洗澡与接种疫苗。',
      tag: '适应观察'
    });

    var shot1;
    if (shotDone && shot1Manual) {
      shot1 = shot1Manual;
      rows.push({
        date: shot1,
        title: '猫三联（FVRCP）第 1 针（已记录）',
        detail: '核对疫苗本品牌与贴纸记录，确认无不良反应。',
        tag: '核心免疫'
      });
    } else {
      shot1 = maxDate(addDays(birth, 56), addDays(home, 10));
      rows.push({
        date: shot1,
        title: '猫三联（FVRCP）第 1 针',
        detail: '满 8 周龄且到家适应稳定、体温与精神正常后，经兽医体检确认再接种。',
        tag: '核心免疫'
      });
    }

    var shot2 = addDays(shot1, 21);
    rows.push({
      date: shot2,
      endDate: addDays(shot1, 28),
      title: '猫三联（FVRCP）第 2 针',
      detail: '距第 1 针间隔 21–28 天；接种后在院留观 20–30 分钟，一周内避免洗澡与剧烈应激。',
      tag: '核心免疫'
    });

    var shot3 = maxDate(addDays(shot2, 21), addDays(birth, 112));
    rows.push({
      date: shot3,
      endDate: addDays(shot3, 7),
      title: '猫三联（FVRCP）第 3 针（幼年收尾针）',
      detail: '建议末针落在 ≥16 周龄以降低母源抗体干扰，具体针次由执业兽医按疫苗说明书评估。',
      tag: '核心免疫'
    });

    var rabies = maxDate(addDays(birth, 90), addDays(shot3, 7));
    rows.push({
      date: rabies,
      title: '狂犬病疫苗接种评估',
      detail: '通常需满 12–16 周龄，可与末针猫三联错开 7–14 天或遵兽医与当地防疫规定执行。',
      tag: '狂犬免疫'
    });

    var adultCheck = addDays(birth, 365);
    rows.push({
      date: adultCheck,
      title: '1 岁首年全面体检与缅因心脏基线沟通',
      detail: '建议包含基础血检、口腔牙龈检查，并与兽医沟通缅因猫 HCM 心脏超声基线筛查计划。',
      tag: '专项体检'
    });

    var booster = addDays(shot3, 365);
    rows.push({
      date: booster,
      title: '首年核心疫苗加强针 / 抗体滴度评估',
      detail: '完成基础免疫约 1 年后加强一次；后续年度可结合兽医意见及抗体检测结果决定加强间隔。',
      tag: '年度加强'
    });

    rows.sort(function (a, b) {
      return a.date.getTime() - b.date.getTime();
    });

    vaccineBody.innerHTML = '';
    currentEvents = [];
    var textLines = [
      '【' + nick + ' · 疫苗与驱虫养护提醒表】',
      outMeta.textContent,
      '--- 核心免疫与体检 ---'
    ];

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var tr = document.createElement('tr');
      var dateStr = r.endDate ? (formatCN(r.date) + ' 至 ' + formatCN(r.endDate)) : formatCN(r.date);
      tr.innerHTML =
        '<td><strong>' + dateStr + '</strong><br><span style="font-size:0.8rem;color:#786A60;">' + weeksBetween(birth, r.date) + '</span></td>' +
        '<td><span class="pill pill-sage" style="margin-bottom:4px;">' + r.tag + '</span><br><strong>' + escapeHtml(r.title) + '</strong></td>' +
        '<td>' + escapeHtml(r.detail) + '</td>' +
        '<td style="white-space:nowrap;">☐ 已完成</td>';
      vaccineBody.appendChild(tr);
      textLines.push(dateStr + '｜' + r.title);

      currentEvents.push({
        date: r.date,
        summary: nick + ' - ' + r.title,
        description: r.detail + '（缅因大哥养护站生成，具体以执业兽医诊断为准）'
      });
    }

    var firstDeworm = maxDate(addDays(birth, 49), addDays(home, 7));
    dewormBody.innerHTML = '';
    textLines.push('--- 未来 12 个月驱虫节点 ---');

    for (var m = 0; m < 12; m++) {
      var dDate = addMonths(firstDeworm, m);
      var isBoth;
      if (dewormMode === 'monthly' || env === 'outdoor') {
        isBoth = true;
      } else if (env === 'multi') {
        isBoth = (m % 2 === 0);
      } else {
        isBoth = (m % 3 === 0);
      }

      var typeLabel = isBoth ? '体内 + 体外驱虫' : '体外驱虫';
      var typeClass = isBoth ? 'pill-accent' : 'pill-slate';
      var noteText = isBoth
        ? '按当前实际体重核对驱虫药规格；内外同驱滴剂或分项用药请遵说明书与兽医建议，避免与疫苗同日进行。'
        : '重点预防跳蚤、耳螨等常见外寄生虫，滴在后颈猫咪舔不到的皮肤处，滴药前后 48 小时不洗澡。';

      var dtr = document.createElement('tr');
      dtr.innerHTML =
        '<td>第 ' + (m + 1) + ' 次</td>' +
        '<td><strong>' + formatCN(dDate) + '</strong></td>' +
        '<td><span class="pill ' + typeClass + '">' + typeLabel + '</span></td>' +
        '<td>' + noteText + '</td>' +
        '<td style="white-space:nowrap;">☐ 体重____kg</td>';
      dewormBody.appendChild(dtr);
      textLines.push('第' + (m + 1) + '次 ' + formatCN(dDate) + '｜' + typeLabel);

      if (m < 6 || isBoth) {
        currentEvents.push({
          date: dDate,
          summary: nick + ' - ' + typeLabel,
          description: noteText
        });
      }
    }

    textLines.push('提示：仅作日常日期参考，不替代执业兽医诊断与免疫方案。');
    lastTextSummary = textLines.join('\n');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toIcsDate(date) {
    return date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate());
  }

  function exportIcs() {
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MaineCoonCare//VaccineSchedule//CN',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:缅因大哥疫苗驱虫提醒'
    ];
    for (var i = 0; i < currentEvents.length; i++) {
      var ev = currentEvents[i];
      var dtStart = toIcsDate(ev.date);
      var dtEnd = toIcsDate(addDays(ev.date, 1));
      lines.push('BEGIN:VEVENT');
      lines.push('UID:mc-care-schedule-' + dtStart + '-' + i);
      lines.push('DTSTART;VALUE=DATE:' + dtStart);
      lines.push('DTEND;VALUE=DATE:' + dtEnd);
      lines.push('SUMMARY:' + ev.summary.replace(/[\r\n]/g, ' '));
      lines.push('DESCRIPTION:' + ev.description.replace(/[\r\n]/g, ' '));
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');

    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'maine-coon-vaccine-deworming-schedule.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    if (window.MaineCoonSite) {
      window.MaineCoonSite.showToast('已导出 .ics 日历文件，可导入手机日历提醒');
    }
  }

  form.addEventListener('input', generate);
  form.addEventListener('change', generate);

  if (btnCopy) {
    btnCopy.addEventListener('click', function () {
      if (window.MaineCoonSite && window.MaineCoonSite.copyText) {
        window.MaineCoonSite.copyText(lastTextSummary, '已复制文字版疫苗驱虫计划表');
      }
    });
  }

  if (btnPrint) {
    btnPrint.addEventListener('click', function () {
      window.print();
    });
  }

  if (btnIcs) {
    btnIcs.addEventListener('click', exportIcs);
  }

  generate();
})();
