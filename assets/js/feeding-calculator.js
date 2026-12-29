/* ==========================================================================
   缅因大哥养护站 — 喂养量计算器 (Pure Frontend)
   公式依据：RER = 70 × (体重kg)^0.75，结合缅因猫慢成熟周期与绝育系数
   ========================================================================== */
(function () {
  'use strict';

  var form = document.getElementById('feedingForm');
  if (!form) return;

  var elWeight = document.getElementById('catWeight');
  var elStage = document.getElementById('catStage');
  var elBcs = document.getElementById('catBcs');
  var elDryKcal = document.getElementById('dryKcal');
  var elWetGrams = document.getElementById('wetGrams');
  var elWetKcal = document.getElementById('wetKcal');
  var elMeals = document.getElementById('mealsPerDay');
  var elError = document.getElementById('feedErrorBox');

  var outRer = document.getElementById('outRer');
  var outMer = document.getElementById('outMer');
  var outDryRange = document.getElementById('outDryRange');
  var outDryExact = document.getElementById('outDryExact');
  var outPerMeal = document.getElementById('outPerMeal');
  var outPureDry = document.getElementById('outPureDry');
  var outWaterTotal = document.getElementById('outWaterTotal');
  var outWaterExtra = document.getElementById('outWaterExtra');
  var outWetNote = document.getElementById('outWetNote');
  var outAdvice = document.getElementById('outAdvice');
  var btnCopy = document.getElementById('copyFeedResult');
  var btnPrint = document.getElementById('printFeedResult');

  var STAGE_FACTORS = {
    kitten_early: { intact: 2.5,  neutered: 2.25, label: '2–4月龄幼猫快速生长期' },
    kitten_mid:   { intact: 2.0,  neutered: 1.75, label: '4–8月龄幼猫成长期' },
    junior_mc:    { intact: 1.6,  neutered: 1.4,  label: '8–18月龄缅因青年生长期' },
    subadult_mc:  { intact: 1.4,  neutered: 1.25, label: '1.5–4岁缅因骨架定型期' },
    adult:        { intact: 1.35, neutered: 1.15, label: '4–7岁成年维持期' },
    senior:       { intact: 1.2,  neutered: 1.05, label: '7岁以上熟龄期' }
  };

  var BCS_FACTORS = {
    thin: 1.12,
    ideal: 1.0,
    overweight: 0.85
  };

  function getNeuterStatus() {
    var checked = form.querySelector('input[name="neuterStatus"]:checked');
    return checked ? checked.value : 'neutered';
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

  function validateNum(raw, min, max, label, unit, fallback, errs) {
    var n = parseFloat(raw);
    if (isNaN(n)) {
      errs.push(label + '请输入有效数字（已暂按 ' + fallback + unit + ' 估算）。');
      return fallback;
    }
    if (n < min || n > max) {
      errs.push(label + '正常填写范围为 ' + min + ' – ' + max + unit + '（已按边界值校正展示）。');
      return Math.min(max, Math.max(min, n));
    }
    return n;
  }

  function buildAdvice(stage, neutered, bcs, weight, wetGrams, dryGrams) {
    var notes = [];
    if (stage === 'kitten_early' || stage === 'kitten_mid') {
      notes.push('幼年期缅因处于骨骼与肌肉高速发育期，建议少量多餐（每日3–4餐），选择钙磷比均衡、动物蛋白充足的幼猫或全期高营养主粮，不必过度限食。');
    } else if (stage === 'junior_mc' || stage === 'subadult_mc') {
      notes.push('缅因猫属于大型慢成熟品种，通常要到 3–4 岁才完全定型。8月龄至3岁之间仍在长骨架与胸深，绝育后需留意体况，但不要照搬普通小型成年猫的克重上限。');
    } else if (stage === 'senior') {
      notes.push('7岁以上熟龄缅因活动量趋缓，建议关注优质易消化蛋白与饮水量，定期复查肾脏、心脏与体重变化。');
    } else {
      notes.push('成年维持期建议每 2–4 周固定时段称重一次，并结合手触肋骨（体况评分 BCS）微调 ±10% 粮量，比死守单一克重更准确。');
    }

    if (neutered === 'neutered') {
      notes.push('绝育后基础代谢会有所回落，建议通过定时定量或称重分餐替代长期无限量自助，防止腹部脂肪堆积加重髋关节负担。');
    }

    if (bcs === 'overweight') {
      notes.push('温和减重提醒：猫科动物切忌断食或急剧减量（每周减重不超过当前体重的 0.5%–1%），以免诱发脂肪肝风险；重度超重请在兽医指导下制定处方方案。');
    } else if (bcs === 'thin') {
      notes.push('若猫咪持续消瘦或食量正常却不长肉，请先排查驱虫、口腔牙龈不适或消化吸收问题，必要时就医检查。');
    }

    if (wetGrams === 0) {
      notes.push('当前方案为纯干粮喂养：干粮含水量仅约 8%–10%，建议在客厅多点位摆放宽口水碗或流动饮水机，确保每日喝足目标水量。');
    } else if (dryGrams <= 0) {
      notes.push('当前湿粮热量已覆盖每日推荐总热量，若采用全罐头/全湿粮喂养，请确认所选为“主食罐”而非“零食罐”，以免缺乏牛磺酸等必需营养素。');
    }

    if (weight >= 9.5) {
      notes.push('对于 9.5 kg 以上超大体型缅因大哥，建议以“理想目标体重”而非盲目堆高体重为基准计算，并重视日常关节保护。');
    }

    return notes;
  }

  var lastSummaryText = '';

  function calculate() {
    var errs = [];
    var weight = validateNum(elWeight.value, 0.5, 16, '当前体重', ' kg', 6.5, errs);
    var stage = elStage.value in STAGE_FACTORS ? elStage.value : 'junior_mc';
    var neutered = getNeuterStatus();
    var bcs = elBcs.value in BCS_FACTORS ? elBcs.value : 'ideal';
    var dryKcal = validateNum(elDryKcal.value, 2800, 5200, '干粮热量密度', ' kcal/kg', 3950, errs);
    var wetGrams = validateNum(elWetGrams.value, 0, 600, '每日湿粮克重', ' g', 85, errs);
    var wetKcal = validateNum(elWetKcal.value, 40, 220, '湿粮热量', ' kcal/100g', 95, errs);
    var meals = parseInt(elMeals.value, 10) || 3;

    showError(errs.join(' '));

    var rer = 70 * Math.pow(weight, 0.75);
    var stageObj = STAGE_FACTORS[stage];
    var merFactor = stageObj[neutered] * BCS_FACTORS[bcs];
    var mer = rer * merFactor;

    var wetTotalKcal = (wetGrams / 100) * wetKcal;
    var dryNeedKcal = Math.max(0, mer - wetTotalKcal);
    var dryGrams = (dryNeedKcal / dryKcal) * 1000;
    var pureDryGrams = (mer / dryKcal) * 1000;

    var dryLow = Math.max(0, Math.round(dryGrams * 0.9));
    var dryHigh = Math.round(dryGrams * 1.1);
    var dryRounded = Math.round(dryGrams);
    var perMeal = Math.round(dryGrams / meals);

    var waterLow = Math.round(weight * 40);
    var waterHigh = Math.round(weight * 60);
    var wetWater = Math.round(wetGrams * 0.78);
    var extraWaterLow = Math.max(0, waterLow - wetWater);
    var extraWaterHigh = Math.max(0, waterHigh - wetWater);

    outRer.textContent = Math.round(rer) + ' kcal';
    outMer.textContent = Math.round(mer) + ' kcal/天';
    outDryRange.textContent = dryLow + ' – ' + dryHigh + ' g';
    outDryExact.textContent = '基准约 ' + dryRounded + ' g/天（热量密度 ' + dryKcal + ' kcal/kg）';
    outPerMeal.textContent = '按每日 ' + meals + ' 餐分配：每餐约 ' + perMeal + ' g 干粮';
    outPureDry.textContent = '若当日不喂湿粮，纯干粮约 ' + Math.round(pureDryGrams) + ' g/天';
    outWaterTotal.textContent = waterLow + ' – ' + waterHigh + ' ml';

    if (wetGrams > 0) {
      outWetNote.textContent = '已扣除湿粮 ' + wetGrams + ' g（约提供 ' + Math.round(wetTotalKcal) + ' kcal 与约 ' + wetWater + ' ml 水分）';
      outWaterExtra.textContent = '扣除湿粮水分后，建议额外自主饮水约 ' + extraWaterLow + ' – ' + extraWaterHigh + ' ml/天';
    } else {
      outWetNote.textContent = '当前未搭配湿粮，全部热量由干粮提供';
      outWaterExtra.textContent = '纯干粮喂养，建议每日自主饮水达到 ' + waterLow + ' – ' + waterHigh + ' ml';
    }

    var notes = buildAdvice(stage, neutered, bcs, weight, wetGrams, dryRounded);
    outAdvice.innerHTML = '';
    for (var i = 0; i < notes.length; i++) {
      var li = document.createElement('li');
      li.textContent = notes[i];
      outAdvice.appendChild(li);
    }

    lastSummaryText = [
      '【缅因大哥养护站 · 每日喂养测算】',
      '体重：' + weight + ' kg｜阶段：' + stageObj.label + '｜状态：' + (neutered === 'neutered' ? '已绝育' : '未绝育'),
      '静息能量 RER：' + Math.round(rer) + ' kcal｜每日推荐热量 MER：' + Math.round(mer) + ' kcal',
      '每日干粮建议：' + dryLow + '–' + dryHigh + ' g（基准 ' + dryRounded + ' g，每日 ' + meals + ' 餐约 ' + perMeal + ' g/餐）',
      '每日搭配湿粮：' + wetGrams + ' g（约 ' + Math.round(wetTotalKcal) + ' kcal）',
      '每日总饮水目标：' + waterLow + '–' + waterHigh + ' ml（额外需饮水约 ' + extraWaterLow + '–' + extraWaterHigh + ' ml）',
      '提示：仅供参考，不替代兽医处方与个体体况评估。'
    ].join('\n');
  }

  var presetBtns = document.querySelectorAll('[data-preset]');
  var PRESETS = {
    kitten:     { weight: 2.6, stage: 'kitten_mid', neutered: 'intact',   bcs: 'ideal',      dryKcal: 4100, wetGrams: 85,  wetKcal: 100, meals: 4 },
    junior:     { weight: 6.5, stage: 'junior_mc',  neutered: 'neutered', bcs: 'ideal',      dryKcal: 3950, wetGrams: 85,  wetKcal: 95,  meals: 3 },
    adult:      { weight: 8.2, stage: 'adult',      neutered: 'neutered', bcs: 'ideal',      dryKcal: 3900, wetGrams: 100, wetKcal: 90,  meals: 3 },
    overweight: { weight: 9.5, stage: 'adult',      neutered: 'neutered', bcs: 'overweight', dryKcal: 3700, wetGrams: 120, wetKcal: 85,  meals: 3 }
  };

  for (var p = 0; p < presetBtns.length; p++) {
    presetBtns[p].addEventListener('click', function () {
      var key = this.getAttribute('data-preset');
      var cfg = PRESETS[key];
      if (!cfg) return;
      elWeight.value = cfg.weight;
      elStage.value = cfg.stage;
      var radio = form.querySelector('input[name="neuterStatus"][value="' + cfg.neutered + '"]');
      if (radio) radio.checked = true;
      elBcs.value = cfg.bcs;
      elDryKcal.value = cfg.dryKcal;
      elWetGrams.value = cfg.wetGrams;
      elWetKcal.value = cfg.wetKcal;
      elMeals.value = cfg.meals;
      calculate();
      if (window.MaineCoonSite) {
        window.MaineCoonSite.showToast('已载入对应体型参考参数');
      }
    });
  }

  form.addEventListener('input', calculate);
  form.addEventListener('change', calculate);

  if (btnCopy) {
    btnCopy.addEventListener('click', function () {
      if (window.MaineCoonSite && window.MaineCoonSite.copyText) {
        window.MaineCoonSite.copyText(lastSummaryText, '已复制测算结果，可直接粘贴记录');
      }
    });
  }

  if (btnPrint) {
    btnPrint.addEventListener('click', function () {
      window.print();
    });
  }

  calculate();
})();
