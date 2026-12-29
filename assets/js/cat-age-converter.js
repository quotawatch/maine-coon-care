/* ==========================================================================
   缅因大哥养护站 — 猫龄转人龄计算器 (Pure Frontend)
   支持“出生日期”或“年/月”双输入模式，明确区分通用换算与缅因猫 3–4 年慢成熟特征
   ========================================================================== */
(function () {
  'use strict';

  var form = document.getElementById('ageConverterForm');
  if (!form) return;

  var tabBirth = document.getElementById('modeBirthTab');
  var tabManual = document.getElementById('modeManualTab');
  var panelBirth = document.getElementById('panelBirth');
  var panelManual = document.getElementById('panelManual');

  var elBirth = document.getElementById('catBirthDate');
  var elYears = document.getElementById('catYears');
  var elMonths = document.getElementById('catMonths');
  var elError = document.getElementById('ageErrorBox');

  var outCatAge = document.getElementById('outCatAge');
  var outHumanAge = document.getElementById('outHumanAge');
  var outStageBadge = document.getElementById('outStageBadge');
  var outStageName = document.getElementById('outStageName');
  var outMcDiff = document.getElementById('outMcDiff');
  var outCareList = document.getElementById('outCareList');
  var outLinks = document.getElementById('outRelatedLinks');
  var btnCopy = document.getElementById('copyAgeResult');
  var btnPrint = document.getElementById('printAgeResult');

  var inputMode = 'manual';
  var lastSummary = '';

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function todayLocal() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function parseDateStr(str) {
    if (!str) return null;
    var p = str.split('-');
    if (p.length !== 3) return null;
    var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    return isNaN(d.getTime()) ? null : d;
  }

  // Initialize birth date default (~14 months ago)
  if (elBirth && !elBirth.value) {
    var t = todayLocal();
    var initD = new Date(t.getFullYear() - 1, t.getMonth() - 2, t.getDate());
    elBirth.value = initD.getFullYear() + '-' + pad(initD.getMonth() + 1) + '-' + pad(initD.getDate());
  }

  function setMode(mode) {
    inputMode = mode;
    if (mode === 'birth') {
      tabBirth.className = 'btn btn-primary btn-sm';
      tabManual.className = 'btn btn-secondary btn-sm';
      panelBirth.style.display = 'block';
      panelManual.style.display = 'none';
    } else {
      tabBirth.className = 'btn btn-secondary btn-sm';
      tabManual.className = 'btn btn-primary btn-sm';
      panelBirth.style.display = 'none';
      panelManual.style.display = 'block';
    }
    calculate();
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

  // Standard AAFP/veterinary general cat-to-human curve:
  // 0–12 months: smooth curve 0 -> 15 (1m~1, 3m~4, 6m~10, 9m~13, 12m~15)
  // 12–24 months: linear 15 -> 24
  // >24 months: 24 + 4 * (years - 2)
  function calcHumanYears(totalMonths) {
    if (totalMonths <= 0) return 0;
    if (totalMonths <= 12) {
      var pts = [
        [0, 0], [1, 1], [2, 2.5], [3, 4], [4, 6], [6, 10], [8, 12], [10, 13.5], [12, 15]
      ];
      for (var i = 1; i < pts.length; i++) {
        if (totalMonths <= pts[i][0]) {
          var x0 = pts[i - 1][0], y0 = pts[i - 1][1];
          var x1 = pts[i][0], y1 = pts[i][1];
          return y0 + ((totalMonths - x0) / (x1 - x0)) * (y1 - y0);
        }
      }
      return 15;
    }
    if (totalMonths <= 24) {
      return 15 + ((totalMonths - 12) / 12) * 9;
    }
    return 24 + ((totalMonths - 24) / 12) * 4;
  }

  function getStageProfile(totalMonths) {
    if (totalMonths < 6) {
      return {
        badge: '幼猫快速成长期',
        name: '快速离乳与社会化窗口（0 – 6 月龄）',
        mcDiff: '通用猫 6 月龄已接近半大青年，但缅因幼猫的骨骼发育才刚拉开序幕。此阶段重点是稳肠胃、打牢基础免疫、建立梳毛与刷牙脱敏习惯。',
        tips: [
          '每日分 3–4 餐高消化率幼猫/全期主食，无需在正规主粮外盲目猛补钙粉。',
          '按期完成猫三联（FVRCP）核心免疫与温和内外驱虫，接猫后先适应 7–14 天。',
          '每天 2–3 分钟轻柔梳毛与摸脚掌，让银虎斑大哥从小习惯被护理。'
        ],
        links: [
          { href: '../feeding/kitten-homecoming-checklist.html', text: '幼猫到家清单' },
          { href: '../tools/vaccine-schedule.html', text: '生成疫苗驱虫表' }
        ]
      };
    }
    if (totalMonths < 18) {
      return {
        badge: '缅因青年抽条期',
        name: '快速拉长骨架与绝育转折期（6 – 18 月龄）',
        mcDiff: '通用换算里 1 岁已等效人类 15 岁、普通短毛猫基本定型；但缅因猫在 8–18 月龄正处于“猴脸抽条”与骨架拉升期，绝育后代谢回落但仍需充足优质蛋白支持成长。',
        tips: [
          '观察 4–7 月龄换牙期牙龈是否泛红，坚持每周数次猫用酶类牙膏刷牙脱敏。',
          '若在 6–12 月龄前后完成绝育，及时改用称重定量喂养，防止脂肪过早堆积。',
          '更换内径 ≥ 65–75 cm 的 XL 号猫砂盆与重底高剑麻抓柱，匹配猛涨的体长。'
        ],
        links: [
          { href: '../feeding/life-stages.html', text: '慢成熟喂养全周期' },
          { href: '../health/neutering-care.html', text: '绝育前后护理指南' }
        ]
      };
    }
    if (totalMonths < 48) {
      return {
        badge: '缅因亚成年定型期',
        name: '增厚胸深、肌肉与大围脖定型期（1.5 – 4 岁）',
        mcDiff: '这是缅因猫与普通家猫差异最大的阶段：通用标准下 2–3 岁已属稳态成年猫，但缅因猫往往要到 3–4 岁才完全定型发腮、蓄满蓬松大围脖。切勿过早按普通低脂瘦身标准苛扣蛋白。',
        tips: [
          '每 2–4 周称重并结合 BCS（摸肋骨）微调每日干湿粮克重，区分大骨架与肥胖。',
          '建议 1–2 岁起在年度体检时与执业兽医沟通 HCM 心脏超声基线筛查计划。',
          '建立稳固的春秋换毛季梳毛与室内除毛节奏，重视每日补水预防下泌尿道困扰。'
        ],
        links: [
          { href: '../tools/weight-tracker.html', text: '打开体重记录表' },
          { href: '../health/common-conditions.html', text: 'HCM/关节/牙龈监测' }
        ]
      };
    }
    if (totalMonths < 84) {
      return {
        badge: '壮年黄金维持期',
        name: '体态定型与慢病预防关键期（4 – 7 岁）',
        mcDiff: '4 岁起缅因猫正式完成慢成熟发育，代谢趋于平稳。此阶段与通用壮年猫节奏接近，但因大体重基数对髋关节与心脏负荷更敏感，体况管理与年度体检尤为关键。',
        tips: [
          '以 BCS 4–5/9 为目标稳住体重，干湿混喂提升饮水量（目标 40–60 ml/kg）。',
          '保持每年 1 次常规体检（血常规、生化、口腔牙结石及心肺/心超评估）。',
          '家居动线提供缓步跳台与地面防滑垫，减少大体重高频高空硬跳。'
        ],
        links: [
          { href: '../feeding/weight-control-feeding-plan.html', text: '体重管理喂食实操' },
          { href: '../feeding/hydration-urinary.html', text: '饮水与泌尿健康' }
        ]
      };
    }
    if (totalMonths < 132) {
      return {
        badge: '熟龄关怀期',
        name: '代谢趋缓与关节/肾脏监测期（7 – 11 岁）',
        mcDiff: '7 岁起逐步进入熟龄阶段（相当于人类约 44–60 岁）。缅因大哥表面依然沉稳威风，但关节柔韧度与肾脏代偿能力开始缓慢下降，适合从“被动看病”升级为“主动筛查”。',
        tips: [
          '建议每 6–12 个月复查一次全面体检（含肾脏指标、尿检、血压与心脏评估）。',
          '无肾病指征时仍需保证高消化率优质动物蛋白，避免肌肉流失；有异常严格遵医嘱。',
          '观察起跳是否犹豫、后背毛是否梳理变少，必要时增加低矮踏脚凳与更低门槛猫砂盆。'
        ],
        links: [
          { href: '../health/common-conditions.html', text: '常见健康问题识别' },
          { href: '../tools/feeding-calculator.html', text: '熟龄期喂养量测算' }
        ]
      };
    }
    return {
      badge: '高龄慢享期',
      name: '温柔陪伴与舒适优先期（11 岁以上）',
      mcDiff: '11 岁以上相当于人类 60 岁以上高龄阶段。大体型猫步入老年后更需要安静、恒温、易触达食水与猫砂盆的居家环境，以及密切记录体重与呼吸频率变化。',
      tips: [
        '将饮食拆分为少量多餐（如每日 3–4 顿），优先温和易吞咽的微温湿粮。',
        '每 6 个月在执业兽医处复查肝肾、甲状腺、血压、口腔与心肺状况。',
        '帮大哥多梳后背与屁股毛、保持卧垫温暖柔软，留意睡梦静息呼吸频率（正常一般 < 30 次/分）。'
      ],
      links: [
        { href: '../tools/weight-tracker.html', text: '追踪体重波动曲线' },
        { href: '../health/common-conditions.html', text: '熟龄健康监测要点' }
      ]
    };
  }

  function calculate() {
    showError('');
    var totalMonths = 0;
    var displayAge = '';

    if (inputMode === 'birth') {
      var bDate = parseDateStr(elBirth.value);
      if (!bDate) {
        showError('请选择有效的猫咪出生日期。');
        return;
      }
      var today = todayLocal();
      if (bDate.getTime() > today.getTime()) {
        showError('出生日期不能晚于今天，请重新选择。');
        return;
      }
      var diffDays = Math.floor((today.getTime() - bDate.getTime()) / 86400000);
      totalMonths = diffDays / 30.4375;
      if (totalMonths > 360) {
        showError('输入的出生日期超过 30 年，请确认年份是否填写有误。');
        return;
      }
      var wholeY = Math.floor(totalMonths / 12);
      var remM = Math.floor(totalMonths % 12);
      if (wholeY === 0) {
        displayAge = Math.max(0, Math.round(totalMonths * 10) / 10) + ' 个月（约 ' + diffDays + ' 天）';
      } else {
        displayAge = wholeY + ' 岁 ' + remM + ' 个月（共约 ' + Math.round(totalMonths) + ' 月龄）';
      }
    } else {
      var yVal = elYears.value === '' ? 0 : parseInt(elYears.value, 10);
      var mVal = elMonths.value === '' ? 0 : parseInt(elMonths.value, 10);
      if (isNaN(yVal) || isNaN(mVal)) {
        showError('请输入有效的数字年龄（整年与整月）。');
        return;
      }
      if (yVal < 0 || yVal > 30) {
        showError('猫龄年数请输入 0 – 30 之间的整数。');
        return;
      }
      if (mVal < 0 || mVal > 11) {
        showError('附加月数请输入 0 – 11 之间的整数（满 12 个月请进位到年）。');
        return;
      }
      if (yVal === 0 && mVal === 0) {
        showError('请至少输入 1 个月或 1 岁以进行换算。');
        return;
      }
      totalMonths = yVal * 12 + mVal;
      displayAge = yVal > 0 ? (yVal + ' 岁 ' + mVal + ' 个月（共 ' + totalMonths + ' 月龄）') : (mVal + ' 个月');
    }

    var humanExact = calcHumanYears(totalMonths);
    var humanDisplay = humanExact < 10 ? humanExact.toFixed(1).replace(/\.0$/, '') : String(Math.round(humanExact));
    var profile = getStageProfile(totalMonths);

    outCatAge.textContent = displayAge;
    outHumanAge.textContent = '约 ' + humanDisplay + ' 岁';
    outStageBadge.textContent = profile.badge;
    outStageName.textContent = profile.name;
    outMcDiff.textContent = profile.mcDiff;

    outCareList.innerHTML = '';
    for (var i = 0; i < profile.tips.length; i++) {
      var li = document.createElement('li');
      li.textContent = profile.tips[i];
      outCareList.appendChild(li);
    }

    if (outLinks) {
      outLinks.innerHTML = '';
      for (var j = 0; j < profile.links.length; j++) {
        var a = document.createElement('a');
        a.href = profile.links[j].href;
        a.className = 'btn btn-secondary btn-sm';
        a.textContent = profile.links[j].text + ' →';
        outLinks.appendChild(a);
      }
    }

    lastSummary = [
      '【缅因大哥养护站 · 猫龄转人龄测算】',
      '当前猫龄：' + displayAge,
      '通用换算人龄等效：约 ' + humanDisplay + ' 岁',
      '缅因成长阶段：' + profile.badge + '（' + profile.name + '）',
      '品种差异提示：' + profile.mcDiff,
      '注：此为通用猫龄估算参考，缅因猫属 3–4 年慢成熟品种，健康评估以执业兽医检查为准。'
    ].join('\n');
  }

  // Presets
  var presets = document.querySelectorAll('[data-age-preset]');
  var PRESET_MAP = {
    kitten4m: { y: 0, m: 4 },
    teen1y:   { y: 1, m: 0 },
    sub2y6m:  { y: 2, m: 6 },
    adult5y:  { y: 5, m: 0 },
    senior9y: { y: 9, m: 0 }
  };
  for (var p = 0; p < presets.length; p++) {
    presets[p].addEventListener('click', function () {
      var cfg = PRESET_MAP[this.getAttribute('data-age-preset')];
      if (!cfg) return;
      setMode('manual');
      elYears.value = cfg.y;
      elMonths.value = cfg.m;
      calculate();
      if (window.MaineCoonSite) {
        window.MaineCoonSite.showToast('已载入示例猫龄');
      }
    });
  }

  if (tabBirth) tabBirth.addEventListener('click', function () { setMode('birth'); });
  if (tabManual) tabManual.addEventListener('click', function () { setMode('manual'); });

  form.addEventListener('input', calculate);
  form.addEventListener('change', calculate);

  if (btnCopy) {
    btnCopy.addEventListener('click', function () {
      if (!lastSummary) return;
      if (window.MaineCoonSite && window.MaineCoonSite.copyText) {
        window.MaineCoonSite.copyText(lastSummary, '已复制猫龄换算结果');
      }
    });
  }

  if (btnPrint) {
    btnPrint.addEventListener('click', function () {
      window.print();
    });
  }

  setMode('manual');
})();
