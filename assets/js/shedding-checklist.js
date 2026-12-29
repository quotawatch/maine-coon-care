/* ==========================================================================
   缅因大哥养护站 — 掉毛清理周清单 (Pure Frontend + localStorage + 复制/打印)
   ========================================================================== */
(function () {
  'use strict';

  var container = document.getElementById('checklistApp');
  if (!container) return;

  var STORAGE_KEY = 'mc_shedding_checklist_v1';

  var DEFAULT_TASKS = [
    { id: 'd1', group: 'daily',   seasonal: false, title: '重点易打结区轻梳 5 分钟', desc: '优先检查耳后、下巴围脖、前肢腋下与后腿裤毛，趁毛团还没成形先顺开。' },
    { id: 'd2', group: 'daily',   seasonal: false, title: '白爪与猫砂盆周边浮毛快扫', desc: '用小扫帚或手持吸尘器清理猫砂盆门口落毛与带出的膨润土/豆腐砂。' },
    { id: 'd3', group: 'daily',   seasonal: false, title: '沙发常卧位静电刷过一遍', desc: '睡前顺手刷走缅因大哥常趴角落的浮毛，减少毛絮飘向卧室床品。' },
    { id: 'd4', group: 'daily',   seasonal: false, title: '擦拭食水碗与观察黑下巴', desc: '长毛猫喝水吃粮易沾湿下巴，用温热湿巾擦净下颌可降低毛囊炎风险。' },
    { id: 'd5', group: 'daily',   seasonal: true,  title: '【换毛季】增加 1 次晚间钢排梳分区分层梳', desc: '春秋爆毛期底绒脱落加快，晚间安静时加梳 1 次能明显减少吐毛球频率。' },
    { id: 'd6', group: 'daily',   seasonal: true,  title: '【换毛季】留意排便带毛与吐毛情况', desc: '结合高纤维或猫草辅助排毛；若频繁干呕或精神变差请及时就医。' },

    { id: 'm1', group: 'midweek', seasonal: false, title: '全身分区分层梳透（针梳 + 钢排梳）', desc: '先用气垫针梳顺开表层毛，再用不锈钢排梳宽齿→密齿逐层检验贴皮底绒。' },
    { id: 'm2', group: 'midweek', seasonal: false, title: '检查脚底毛与屁股毛长度', desc: '适度修剪脚掌垫间过长毛发，既防在木地板跑酷打滑，也减少踏雪白爪沾砂。' },
    { id: 'm3', group: 'midweek', seasonal: false, title: '清洗猫梳齿缝与更换饮水机滤棉', desc: '拔除梳子残留皮脂毛絮并用温水肥皂洗净，保持工具清爽无异味。' },
    { id: 'm4', group: 'midweek', seasonal: true,  title: '【换毛季】空气净化器初滤网吸尘除浮毛', desc: '爆毛季滤网外层极易糊满猫毛，每周抽吸 1 次维持进风效率。' },

    { id: 'w1', group: 'weekend', seasonal: false, title: '全屋地面与踢脚线大吸力吸尘', desc: '重点照顾沙发底、床底、窗帘脚与墙角积毛区，减少空气二次扬毛。' },
    { id: 'w2', group: 'weekend', seasonal: false, title: '床单、被套与枕面除螨仪吸毛除螨', desc: '搭配高频拍打与热风除湿模式，同步带走织物深层浮毛与皮屑。' },
    { id: 'w3', group: 'weekend', seasonal: false, title: '猫爬架、猫抓板与窝垫表面除毛', desc: '用硅胶毛刷或宽头吸嘴清理剑麻柱与毛绒窝垫，顺便检查猫爬架螺丝松紧。' },
    { id: 'w4', group: 'weekend', seasonal: false, title: '床品/常穿衣物滚筒去毛与洗衣机滤网清理', desc: '下水前先抖毛或粘毛，洗后记得清空洗衣机/烘干机绒毛收集盒。' },
    { id: 'w5', group: 'weekend', seasonal: true,  title: '【换毛季】纱窗与空调防尘网快清', desc: '换毛期浮毛易附着在纱窗和空调进风口，周末顺手清理避免循环回吹。' }
  ];

  var GROUPS = [
    { key: 'daily',   title: '每日随手维护（约 5–10 分钟）', badge: '高频防打结' },
    { key: 'midweek', title: '周中深度护理（周三 / 周四）',   badge: '贴皮底绒检查' },
    { key: 'weekend', title: '周末居家大扫除（约 30–45 分钟）', badge: '全屋控毛动线' }
  ];

  function getWeekLabel() {
    var now = new Date();
    var start = new Date(now.getFullYear(), 0, 1);
    var dayOfYear = Math.floor((now - start) / 86400000) + 1;
    var weekNum = Math.ceil(dayOfYear / 7);
    return now.getFullYear() + ' 年第 ' + weekNum + ' 周';
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          mode: parsed.mode === 'shedding' ? 'shedding' : 'normal',
          checked: parsed.checked && typeof parsed.checked === 'object' ? parsed.checked : {},
          customTasks: Array.isArray(parsed.customTasks) ? parsed.customTasks : []
        };
      }
    } catch (e) {
      // ignore
    }
    return { mode: 'normal', checked: {}, customTasks: [] };
  }

  var state = loadState();

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // ignore
    }
  }

  var elWeekLabel = document.getElementById('weekLabel');
  var elProgressText = document.getElementById('progressText');
  var elProgressPct = document.getElementById('progressPct');
  var elProgressFill = document.getElementById('progressFill');
  var elStatusMsg = document.getElementById('progressStatusMsg');
  var elListRoot = document.getElementById('checklistGroupsRoot');
  var elModeNormal = document.getElementById('modeNormalBtn');
  var elModeShedding = document.getElementById('modeSheddingBtn');
  var elResetBtn = document.getElementById('resetChecklistBtn');
  var elCopyBtn = document.getElementById('copyChecklistBtn');
  var elPrintBtn = document.getElementById('printChecklistBtn');
  var elCustomForm = document.getElementById('customTaskForm');
  var elCustomTitle = document.getElementById('customTaskTitle');
  var elCustomGroup = document.getElementById('customTaskGroup');
  var elError = document.getElementById('checklistErrorBox');

  if (elWeekLabel) {
    elWeekLabel.textContent = getWeekLabel();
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

  function getActiveTasks() {
    var list = [];
    for (var i = 0; i < DEFAULT_TASKS.length; i++) {
      var t = DEFAULT_TASKS[i];
      if (!t.seasonal || state.mode === 'shedding') {
        list.push(t);
      }
    }
    for (var j = 0; j < state.customTasks.length; j++) {
      list.push(state.customTasks[j]);
    }
    return list;
  }

  function updateModeButtons() {
    if (!elModeNormal || !elModeShedding) return;
    if (state.mode === 'normal') {
      elModeNormal.className = 'btn btn-primary btn-sm';
      elModeShedding.className = 'btn btn-secondary btn-sm';
    } else {
      elModeNormal.className = 'btn btn-secondary btn-sm';
      elModeShedding.className = 'btn btn-primary btn-sm';
    }
  }

  function updateSummaryOnly() {
    var activeTasks = getActiveTasks();
    var total = activeTasks.length;
    var done = 0;
    for (var c = 0; c < activeTasks.length; c++) {
      if (state.checked[activeTasks[c].id]) done++;
    }
    var pct = total > 0 ? Math.round((done / total) * 100) : 0;

    if (elProgressText) elProgressText.textContent = '已完成 ' + done + ' / ' + total + ' 项';
    if (elProgressPct) elProgressPct.textContent = pct + '%';
    if (elProgressFill) elProgressFill.style.width = pct + '%';

    if (elStatusMsg) {
      if (done === 0) {
        elStatusMsg.textContent = '勾选进度会自动保存在当前浏览器本地，换页面回来也不会丢。';
      } else if (pct < 50) {
        elStatusMsg.textContent = '开局很稳！先守住每日顺毛与猫砂盆周边，浮毛就很难失控。';
      } else if (pct < 100) {
        elStatusMsg.textContent = '已经完成过半啦，周末再扫一遍床品与沙发就大功告成！';
      } else {
        elStatusMsg.textContent = '本周掉毛清理清单 100% 通关！缅因大哥的银虎斑大衣和白爪子都亮堂堂～';
      }
    }

    for (var g = 0; g < GROUPS.length; g++) {
      var grp = GROUPS[g];
      var grpTotal = 0;
      var grpDone = 0;
      for (var k = 0; k < activeTasks.length; k++) {
        if (activeTasks[k].group === grp.key) {
          grpTotal++;
          if (state.checked[activeTasks[k].id]) grpDone++;
        }
      }
      var badgeEl = elListRoot.querySelector('[data-group-badge="' + grp.key + '"]');
      if (badgeEl) {
        badgeEl.textContent = grpDone + '/' + grpTotal + ' · ' + grp.badge;
      }
    }
  }

  function render() {
    updateModeButtons();
    var activeTasks = getActiveTasks();
    elListRoot.innerHTML = '';

    for (var g = 0; g < GROUPS.length; g++) {
      var grp = GROUPS[g];
      var grpTasks = [];
      for (var k = 0; k < activeTasks.length; k++) {
        if (activeTasks[k].group === grp.key) {
          grpTasks.push(activeTasks[k]);
        }
      }

      var section = document.createElement('section');
      section.className = 'checklist-group';

      var head = document.createElement('div');
      head.className = 'checklist-group-head';
      head.innerHTML =
        '<h2 style="font-size:1.12rem;margin:0;border:none;padding:0;">' + grp.title + '</h2>' +
        '<span class="pill pill-sage" data-group-badge="' + grp.key + '"></span>';
      section.appendChild(head);

      for (var m = 0; m < grpTasks.length; m++) {
        (function (task) {
          var isChecked = !!state.checked[task.id];
          var label = document.createElement('label');
          label.className = 'checklist-item' + (isChecked ? ' is-done' : '');

          var cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = isChecked;
          cb.addEventListener('change', function () {
            state.checked[task.id] = cb.checked;
            label.classList.toggle('is-done', cb.checked);
            saveState();
            updateSummaryOnly();
          });

          var content = document.createElement('span');
          content.className = 'check-content';

          var titleEl = document.createElement('span');
          titleEl.className = 'check-title';
          titleEl.textContent = task.title;
          content.appendChild(titleEl);

          if (task.desc) {
            var descEl = document.createElement('span');
            descEl.className = 'check-desc';
            descEl.textContent = task.desc;
            content.appendChild(descEl);
          }

          label.appendChild(cb);
          label.appendChild(content);

          if (task.custom) {
            var delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'check-del no-print';
            delBtn.textContent = '删除';
            delBtn.setAttribute('aria-label', '删除自定义项：' + task.title);
            delBtn.addEventListener('click', function (evt) {
              evt.preventDefault();
              evt.stopPropagation();
              state.customTasks = state.customTasks.filter(function (it) { return it.id !== task.id; });
              delete state.checked[task.id];
              saveState();
              render();
            });
            label.appendChild(delBtn);
          }

          section.appendChild(label);
        })(grpTasks[m]);
      }

      elListRoot.appendChild(section);
    }

    updateSummaryOnly();
  }

  if (elModeNormal) {
    elModeNormal.addEventListener('click', function () {
      state.mode = 'normal';
      saveState();
      render();
    });
  }

  if (elModeShedding) {
    elModeShedding.addEventListener('click', function () {
      state.mode = 'shedding';
      saveState();
      render();
      if (window.MaineCoonSite) {
        window.MaineCoonSite.showToast('已切换为换毛季加强模式（新增 4 项爆毛期护理）');
      }
    });
  }

  if (elResetBtn) {
    elResetBtn.addEventListener('click', function () {
      state.checked = {};
      saveState();
      render();
      if (window.MaineCoonSite) {
        window.MaineCoonSite.showToast('已清空本周勾选记录，开启新一轮打扫');
      }
    });
  }

  if (elCopyBtn) {
    elCopyBtn.addEventListener('click', function () {
      var activeTasks = getActiveTasks();
      var done = 0;
      var lines = [
        '【缅因大哥养护站 · 掉毛清理周清单】',
        getWeekLabel() + ' · 模式：' + (state.mode === 'shedding' ? '换毛季加强' : '常规维持')
      ];
      for (var i = 0; i < activeTasks.length; i++) {
        var mark = state.checked[activeTasks[i].id] ? '[✓]' : '[ ]';
        if (state.checked[activeTasks[i].id]) done++;
        lines.push(mark + ' ' + activeTasks[i].title);
      }
      lines.push('进度：' + done + '/' + activeTasks.length + '（' + Math.round((done / activeTasks.length) * 100) + '%）');
      if (window.MaineCoonSite && window.MaineCoonSite.copyText) {
        window.MaineCoonSite.copyText(lines.join('\n'), '已复制本周清理清单进度');
      }
    });
  }

  if (elPrintBtn) {
    elPrintBtn.addEventListener('click', function () {
      window.print();
    });
  }

  if (elCustomForm) {
    elCustomForm.addEventListener('submit', function (evt) {
      evt.preventDefault();
      showError('');
      var title = (elCustomTitle.value || '').trim();
      if (!title) {
        showError('请先填写需要添加的清理事项名称。');
        return;
      }
      if (title.length > 60) {
        showError('事项名称请控制在 60 字以内。');
        return;
      }
      var active = getActiveTasks();
      for (var i = 0; i < active.length; i++) {
        if (active[i].title === title) {
          showError('清单中已有同名事项，无需重复添加。');
          return;
        }
      }
      var group = elCustomGroup.value || 'daily';
      var id = 'c_' + Date.now();
      state.customTasks.push({
        id: id,
        group: group,
        seasonal: false,
        custom: true,
        title: title,
        desc: '自定义添加的居家除毛/护理任务'
      });
      elCustomTitle.value = '';
      saveState();
      render();
      if (window.MaineCoonSite) {
        window.MaineCoonSite.showToast('已添加并保存到本地清单');
      }
    });
  }

  render();
})();
