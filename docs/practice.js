'use strict';

window.createStudyPractice = ({ main, escape, drawBlueprint, readWord, readSlide, slideQuestion, slideSolution, homeSummaries }) => {
  const bank = window.PRACTICE_BANK;
  const byId = new Map(bank.map(item => [item.id, item]));
  const tested = bank.filter(item => !item.blue);
  const blue = bank.filter(item => item.blue);
  const key = 'engineering-cost-practice-v1';
  const intervals = [1, 3, 7, 14];
  const modeName = { daily: '今日挑战', review: '错题复练', free: '自由挑战', blue: '蓝字理解' };
  const kindName = { blank: '原文补全', order: '流程排序', match: '原文配对', numeric: '原题对数' };
  const roundSize = 5;
  const dayKey = window.getStudyDay;
  let screen = 'home';
  let active = null;
  let focusMode = false;
  let storageWorks = true;

  function load() {
    try {
      const value = window.StudyProfiles.get(key);
      if (value?.records && value?.days && value?.extras) return value;
    } catch { /* The notebook can still run with in-memory progress. */ }
    return { records: {}, days: {}, extras: {}, daily: null };
  }

  const notebook = load();

  function save() {
    try { window.StudyProfiles.set(key, notebook); }
    catch { storageWorks = false; }
  }

  function moveDay(day, days) {
    const [year, month, date] = day.split('-').map(Number);
    return dayKey(new Date(Date.UTC(year, month - 1, date + days, 4)));
  }

  function hash(text) {
    let value = 2166136261;
    for (const char of text) value = Math.imul(value ^ char.codePointAt(0), 16777619);
    return value >>> 0;
  }

  function rank(item, day) {
    const record = notebook.records[item.id];
    if (record?.wrong) return 0;
    if (record && record.due <= day) return 1;
    if (!record) return 2;
    return 3;
  }

  function ranked(day, seed) {
    return [...tested].sort((a, b) => rank(a, day) - rank(b, day) || hash(`${seed}:${a.id}`) - hash(`${seed}:${b.id}`));
  }

  function dueItems(day = dayKey()) {
    return ranked(day, day).filter(item => rank(item, day) < 2);
  }

  function buildRound(day, seed) {
    const pool = ranked(day, seed);
    const items = ['order', 'blank', 'match', 'numeric'].map(kind => pool.find(item => item.kind === kind));
    return [...items, ...pool.filter(item => !items.includes(item))].slice(0, roundSize)
      .sort((a, b) => rank(a, day) - rank(b, day));
  }

  function dayStreak(today) {
    let day = notebook.days[today]?.count ? today : moveDay(today, -1);
    let streak = 0;
    while (notebook.days[day]?.count) { streak += 1; day = moveDay(day, -1); }
    return streak;
  }

  function recordAnswer(item, correct) {
    if (item.blue) return;
    const today = dayKey();
    const old = notebook.records[item.id];
    const counts = notebook.days[today] ??= { count: 0 };
    counts.count += 1;
    if (!correct) {
      notebook.records[item.id] = { level: 0, wrong: true, due: today };
      return;
    }
    const correctIds = counts.correctIds ??= [];
    if (!correctIds.includes(item.id)) correctIds.push(item.id);
    if (old && !old.wrong && (old.lastCorrect === today || old.due > today)) return;
    const level = Math.min((old?.level ?? 0) + 1, intervals.length);
    notebook.records[item.id] = { level, wrong: false, due: moveDay(today, intervals[level - 1]), lastCorrect: today };
  }

  function newRound(mode, items, seed) {
    return { mode, seed, ids: items.map(item => item.id), index: 0, answers: [], draft: null };
  }

  function validRound(round) {
    return Array.isArray(round?.ids) && round.ids.length > 0 && round.ids.every(id => byId.has(id));
  }

  function finished(round) {
    return round.index === round.ids.length;
  }

  function begin(mode, items = null) {
    const today = dayKey();
    const seed = `${today}-${Date.now()}`;
    if (mode === 'daily') {
      if (notebook.daily?.day !== today || !validRound(notebook.daily.round)) {
        notebook.daily = { day: today, round: newRound(mode, buildRound(today, today), today) };
      }
      active = notebook.daily.round;
    } else {
      const previous = notebook.extras[mode];
      if (!items && validRound(previous) && !finished(previous)) active = previous;
      else {
        const pool = items ?? ({ review: () => dueItems(today).slice(0, roundSize), free: () => buildRound(today, seed), blue: () => blue })[mode]();
        if (!pool.length) return;
        active = notebook.extras[mode] = newRound(mode, pool, seed);
      }
    }
    save();
    screen = 'round';
    redraw('practice-title', true);
  }

  function weeklyActivity(today) {
    const days = Array.from({ length: 7 }, (_, index) => moveDay(today, index - 6));
    const max = Math.max(5, ...days.map(day => notebook.days[day]?.count ?? 0));
    return `<section class="card activity-card" aria-label="近七天学习记录">
      <div class="activity-head"><h2>近 7 天</h2><span>${dayStreak(today)} 天连续练习</span></div>
      <ol class="activity-bars">${days.map(day => {
        const [month, date] = day.split('-').slice(1).map(Number);
        const count = notebook.days[day]?.count ?? 0;
        return `<li ${day === today ? 'class="is-today"' : ''} aria-label="${month}月${date}日，练习 ${count} 题">
          <span class="activity-count" aria-hidden="true">${count || ''}</span><span class="activity-bar" aria-hidden="true" style="--fill:${count ? Math.max(7, count / max * 100) : 0}%"></span><span>${day === today ? '今天' : `${month}.${date}`}</span>
        </li>`;
      }).join('')}</ol>
    </section>`;
  }

  function competitionCard() {
    return `<section class="card competition-card" aria-label="双人竞赛榜"><div class="competition-head">
      <h2>双人竞赛榜</h2><button class="secondary" type="button" data-practice="ranking">刷新</button></div>
      <div class="leaderboard-host" aria-live="polite"></div><p class="competition-note">每人每天每道题答对计 1 分。${window.StudyProfiles.hosted ? '线上榜汇总此浏览器的两份进度。' : ''}</p></section>`;
  }

  async function refreshRanking() {
    const target = main.querySelector('.leaderboard-host');
    if (!target) return;
    try {
      const day = dayKey();
      const rows = (await window.StudyProfiles.leaderboard()).map(({ name, days }) => ({ name, today: days[day] ?? 0,
        total: Object.values(days).reduce((sum, points) => sum + points, 0) })).sort((a, b) => b.total - a.total || b.today - a.today);
      const html = `<table class="leaderboard"><thead><tr><th scope="col">姓名</th><th scope="col">今日</th><th scope="col">总分</th></tr></thead>
        <tbody>${rows.map(({ name, today, total }) => `<tr class="${name === window.StudyProfiles.name ? 'leader' : ''}"><td>${escape(name)}</td><td>${today}</td><td>${total}</td></tr>`).join('')}</tbody></table>`;
      if (target.innerHTML !== html) target.innerHTML = html;
    } catch {
      if (!target.textContent.trim()) target.textContent = '榜单暂未同步。';
    }
  }

  function renderHome() {
    const summaries = homeSummaries();
    const today = dayKey();
    const daily = notebook.daily?.day === today && validRound(notebook.daily.round) ? notebook.daily.round : null;
    const due = dueItems(today).length;
    const reviewOpen = resumable('review');
    const complete = daily && finished(daily);
    const total = daily?.ids.length ?? roundSize;
    const done = daily?.answers.length ?? 0;
    const dateLabel = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: 'long', day: 'numeric', weekday: 'long' }).format();
    main.innerHTML = `<section class="hero training-hero">
      <canvas aria-hidden="true" width="1080" height="540"></canvas>
      <div class="hero-content">
        <p class="training-date">${escape(dateLabel)}</p>
        <h1 id="practice-title" tabindex="-1">${complete ? '今日挑战完成' : '今天练一组'}</h1>
        <p>${complete ? '复练错题，或自由练一组。' : '答一题，点亮图里一栋楼。'}</p>
        <div class="hero-actions">
          <button class="hero-primary" type="button" data-practice="daily">${complete ? '查看今日结果' : done ? '继续今日挑战' : '开始今日挑战'}</button>
          <span class="hero-counter" aria-label="今日答题进度 ${done} / ${total}">${done} / ${total} 题</span>
        </div>
        <div class="hero-checkpoints" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'lit' : ''}"></i>`).join('')}</div>
      </div>
    </section>
    <div class="home-study-links">
      <div class="card exam-home-banner quest-promo"><div><h2>计算闯关</h2><p id="home-quest-status">${escape(summaries.quest)}</p></div><button class="primary" type="button" data-view="quest">进入闯关</button></div>
      <div class="card exam-home-banner"><div><h2>考前背会</h2><p id="home-mastery-status">${escape(summaries.mastery)}</p><p id="home-coach-status">${escape(summaries.coach)}</p></div><div class="coach-actions"><button class="secondary" type="button" data-view="coach">开始带背</button><button class="secondary" type="button" data-view="mastery">背诵清单</button></div></div>
      <div class="card exam-home-banner"><div><h2>考前模拟卷</h2><p>12月9日 14:00 考试 <span data-exam-countdown></span></p></div><button class="secondary" type="button" data-view="exam">打开模拟卷</button></div>
      <div class="card exam-home-banner"><div><h2>老师带做</h2><p>用 PPT 原题学会认题型、选公式和验算</p></div><button class="secondary" type="button" data-view="math" data-open-tutor>跟着做</button></div>
    </div>
    <div class="practice-overview">
      <section class="practice-routes" aria-label="练习路线">
        <h2>选一条练习路线</h2>
        <div class="route-list">
          ${route('review', '↻', '错题或到期题优先。', reviewOpen ? '继续复练' : due ? `${due} 题待复练` : '暂无待复练', !due && !reviewOpen)}
          ${route('free', '✦', '随时练一组，原题随练随查。', resumable('free') ? '继续上次练习' : '开始自由挑战')}
          ${route('blue', '≈', '边看原文边配对。', resumable('blue') ? '继续理解练习' : `${blue.length} 组可探索`)}
        </div>
      </section>
      <div class="home-side">${weeklyActivity(today)}${competitionCard()}</div>
    </div>
    ${storageHint()}`;
    drawBlueprint(main.querySelector('canvas'), daily?.answers ?? []);
    refreshRanking();
    window.refreshStudyCountdown();
  }

  function resumable(mode) {
    const round = notebook.extras[mode];
    return validRound(round) && !finished(round);
  }

  function storageHint() {
    return storageWorks ? '' : '<p class="practice-storage" role="status">当前浏览器无法保存练习进度。</p>';
  }

  function route(mode, icon, description, label, disabled = false) {
    return `<button class="card route-card route-${mode}" type="button" data-practice="${mode}" ${disabled ? 'disabled' : ''}>
      <span class="route-icon" aria-hidden="true">${icon}</span><span class="route-copy"><strong>${modeName[mode]}</strong><span>${description}</span></span><span class="route-label">${label}</span>
    </button>`;
  }

  function orderFor(item, count) {
    const seed = `${active.seed}:${item.id}`;
    const indices = Array.from({ length: count }, (_, i) => i).sort((a, b) => hash(`${a}:${seed}`) - hash(`${b}:${seed}`));
    if (indices.every((index, position) => index === position)) indices.push(indices.shift());
    return indices;
  }

  function answerState(item) {
    if (active.draft) return active.draft;
    if (item.kind === 'match') return active.draft = { links: item.entries.map(() => null), left: 0 };
    if (item.kind === 'order') return active.draft = { sequence: [] };
    if (item.kind === 'numeric') return active.draft = { numbers: [] };
    return active.draft = {};
  }

  const letters = 'ABCDE';
  const currentItem = () => byId.get(active.ids[active.index]);

  function questionBody(item, draft, reviewed) {
    if (item.kind === 'blank') {
      const selection = draft.choice === undefined ? '' : escape(item.options[draft.choice]);
      return `<p class="question-instruction">点选能补全原文的一项。</p>
        <blockquote class="quiz-quote">${escape(item.before)}<mark>${selection || '填入原文'}</mark>${escape(item.after)}</blockquote>
        <div class="quiz-options" aria-label="选项">${orderFor(item, item.options.length).map(index => `<button class="quiz-option" type="button" data-practice="choice" data-option="${index}" aria-pressed="${draft.choice === index}" ${reviewed ? 'disabled' : ''}>${escape(item.options[index])}</button>`).join('')}</div>`;
    }
    if (item.kind === 'order') {
      const available = orderFor(item, item.items.length);
      return `<p class="question-instruction">按原文顺序点选。点回上方已放入的卡片可以撤回。</p>
        <ol class="order-track" aria-label="你的排列">${item.items.map((_, position) => {
          const choice = draft.sequence[position];
          return `<li>${choice === undefined ? '<span class="order-empty">待放入</span>' : `<button type="button" data-practice="remove" data-option="${choice}" aria-label="撤回 ${escape(item.items[choice])}" ${reviewed ? 'disabled' : ''}>${escape(item.items[choice])}</button>`}</li>`;
        }).join('')}</ol>
        <div class="quiz-options pile" aria-label="待排列卡片">${available.map(index => `<button class="quiz-option" type="button" data-practice="place" data-option="${index}" ${(reviewed || draft.sequence.includes(index)) ? 'disabled' : ''}>${escape(item.items[index])}</button>`).join('')}</div>`;
    }
    if (item.kind === 'match') {
      const indices = orderFor(item, item.entries.length);
      return `<p class="question-instruction">先点左栏，再点右栏配对。再次选中可修改。</p>
        ${item.blue ? `<details class="blue-reference"><summary>展开蓝字对照</summary>${originalAnswer(item)}</details>` : ''}
        <div class="match-board">
          <div class="match-column match-left" role="group" aria-label="配对左栏">
            ${item.entries.map(([label], index) => `<button class="match-option" type="button" data-practice="left" data-option="${index}" aria-pressed="${draft.left === index}" ${reviewed ? 'disabled' : ''}>${escape(label)}${draft.links[index] === null ? '' : `<span class="match-badge" aria-label="已配对 ${letters[indices.indexOf(draft.links[index])]}">${letters[indices.indexOf(draft.links[index])]}</span>`}</button>`).join('')}
          </div>
          <div class="match-column" role="group" aria-label="配对右栏">
            ${indices.map((index, i) => `<button class="match-option match-right" type="button" data-practice="right" data-option="${index}" ${reviewed ? 'disabled' : ''} aria-pressed="${draft.links.includes(index)}"><span class="match-badge">${letters[i]}</span>${escape(item.entries[index][1])}</button>`).join('')}
          </div>
        </div>`;
    }
    return `<div class="quiz-slide slide-body" aria-label="课件第 ${item.page} 页原题">${slideQuestion(item.page - 1)}</div>
      <div class="numeric-fields">${item.checks.map((check, index) => `<label class="number-label" for="practice-number-${index}">${escape(check.label)}
        <input class="number-answer" id="practice-number-${index}" data-practice-number="${index}" inputmode="decimal" maxlength="40" autocomplete="off" placeholder="输入计算结果" value="${escape(draft.numbers?.[index] ?? (index === 0 ? draft.number ?? '' : ''))}" ${reviewed ? 'readonly' : ''}></label>`).join('')}</div>`;
  }

  function originalAnswer(item) {
    if (item.kind === 'match') return `<dl class="match-result">${item.entries.map(([left, right]) => `<div><dt>${escape(left)}</dt><dd>${escape(right)}</dd></div>`).join('')}</dl>`;
    if (item.kind === 'order') return `<p>${item.items.map(escape).join(' → ')}</p>`;
    if (item.kind === 'blank') return `<p>${escape(item.before)}<strong>${escape(item.answer)}</strong>${escape(item.after)}</p>`;
    return `<div class="quiz-slide slide-body" aria-label="课件第 ${item.answerPage} 页原解">${slideSolution(item.answerPage - 1)}</div>`;
  }

  function renderRound() {
    if (finished(active)) { renderSummary(); return; }
    const item = currentItem();
    const draft = answerState(item);
    const result = active.answers[active.index];
    const reviewed = !!result;
    const cue = reviewed ? result.correct ? '答对了' : item.blue ? '一起对照原文' : '已加入复练' : '';
    const track = draft.sequence?.length ?? draft.links?.filter(index => index !== null).length;
    main.innerHTML = `<div class="training-round">
      <div class="round-nav">
        <div class="round-tools">
          <button class="secondary quiet" type="button" data-practice="home">回训练场</button>
          <button class="secondary quiet focus-toggle" type="button" id="practice-focus-toggle" data-practice="focus" aria-pressed="${focusMode}">${focusMode ? '退出专注' : '专注模式'}</button>
        </div>
        <span class="round-mode">${modeName[active.mode]}<span aria-hidden="true"> · </span>${active.index + 1} / ${active.ids.length} 题</span>
      </div>
      <div class="round-progress" role="progressbar" aria-label="本轮进度" aria-valuenow="${active.answers.length}" aria-valuemin="0" aria-valuemax="${active.ids.length}">
        ${active.ids.map((_, i) => `<i class="${active.answers[i] ? (active.answers[i].correct ? 'right' : 'retry') : i === active.index ? 'current' : ''}"></i>`).join('')}
      </div>
      <article class="card work-card${item.blue ? ' blue-work' : ''}">
        <span class="tag${item.blue ? ' blue-tag' : ''}">${item.blue ? '蓝字理解' : kindName[item.kind]}</span>
        <h1 id="practice-title" tabindex="-1">${escape(item.title)}</h1>
        ${questionBody(item, draft, reviewed)}
        <div class="round-actions">
          ${reviewed ? '' : `<button class="primary" type="button" data-practice="check" ${ready(item, draft) ? '' : 'disabled'}>检查答案</button>${track === undefined ? '' : `<span class="placement-count" role="status">${track} / ${item.items?.length ?? item.entries.length} ${item.kind === 'order' ? '已放入' : '已配对'}</span>`}`}
        </div>
        ${reviewed ? `<section class="quiz-feedback ${result.correct ? 'is-correct' : 'needs-review'}" id="practice-feedback" tabindex="-1" aria-label="答题结果">
          <h2>${cue}</h2>${originalAnswer(item)}
          <div class="feedback-actions"><button class="primary" type="button" data-practice="next">${active.index + 1 === active.ids.length ? '查看本轮结果' : '下一题'}</button><button class="secondary" type="button" data-practice="source">${item.kind === 'numeric' ? '查看课件原解' : '查看资料原文'}</button></div>
        </section>` : ''}
      </article>
      ${storageHint()}
    </div>`;
  }

  function renderSummary() {
    const correct = active.answers.filter(answer => answer.correct).length;
    const collect = active.mode !== 'blue';
    const allCorrect = correct === active.ids.length;
    main.innerHTML = `<section class="card round-summary">
      <div class="summary-visual ${allCorrect ? 'all-correct' : ''}" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><b>✓</b></div>
      <p class="summary-mode">${modeName[active.mode]}</p>
      <h1 id="practice-title" tabindex="-1">${collect ? '这组练完了' : '蓝字理解练完了'}</h1>
      <p>${collect ? `${correct} / ${active.ids.length} 题答对` : `已完成 ${active.ids.length} 组原文配对`}</p>
      ${collect ? `<ul class="summary-list" aria-label="每题结果">${active.ids.map((id, index) => `<li><span>${escape(byId.get(id).title)}</span><b class="${active.answers[index].correct ? 'passed' : 'retry'}">${active.answers[index].correct ? '正确' : '待复练'}</b></li>`).join('')}</ul>` : ''}
      <div class="summary-actions">
        ${collect && !allCorrect ? '<button class="primary" type="button" data-practice="redo">复练本轮错题</button>' : ''}
        <button class="${collect && !allCorrect ? 'secondary' : 'primary'}" type="button" data-practice="home">回训练场</button>
      </div>
    </section>${storageHint()}`;
  }

  const numberValue = window.parseStudyNumber;

  function ready(item, draft) {
    if (item.kind === 'blank') return draft.choice !== undefined;
    if (item.kind === 'order') return draft.sequence.length === item.items.length;
    if (item.kind === 'match') return draft.links.every(index => index !== null);
    return item.checks.every((_, index) => Number.isFinite(numberValue(draft.numbers?.[index] ?? (index === 0 ? draft.number : undefined))));
  }

  function isCorrect(item, draft) {
    if (item.kind === 'blank') return item.options[draft.choice] === item.answer;
    if (item.kind === 'order') return draft.sequence.every((index, position) => position === index);
    if (item.kind === 'match') return draft.links.every((index, position) => position === index);
    return item.checks.every((check, index) => numberValue(draft.numbers?.[index] ?? (index === 0 ? draft.number : undefined)) === numberValue(check.answer));
  }

  function render() {
    document.body.classList.toggle('practice-focus', focusMode && screen === 'round' && !finished(active));
    if (screen === 'home') renderHome();
    else renderRound();
  }

  function leave() { document.body.classList.remove('practice-focus'); }

  function redraw(target, reset = false) {
    const scroll = window.scrollY;
    const detailsOpen = main.querySelector('.blue-reference')?.open;
    render();
    const details = main.querySelector('.blue-reference');
    if (details && detailsOpen && !reset) details.open = true;
    window.scrollTo(0, reset ? 0 : scroll);
    const element = typeof target === 'string' ? document.getElementById(target) : target?.();
    element?.focus({ preventScroll: true });
    if (element && !reset && target === 'practice-feedback') element.scrollIntoView({ block: 'nearest' });
  }

  function changed(action, option, draft) {
    if (action === 'choice') draft.choice = option;
    if (action === 'place') draft.sequence.push(option);
    if (action === 'remove') draft.sequence = draft.sequence.filter(index => index !== option);
    if (action === 'left') draft.left = option;
    if (action === 'right') {
      const previous = draft.links.indexOf(option);
      if (previous !== -1) draft.links[previous] = null;
      draft.links[draft.left] = option;
      const nextLeft = draft.links.indexOf(null);
      if (nextLeft !== -1) draft.left = nextLeft;
    }
  }

  main.addEventListener('click', event => {
    const control = event.target.closest('button[data-practice]');
    if (!control) return;
    const action = control.dataset.practice;
    if (action === 'ranking') { refreshRanking(); return; }
    if (action in modeName) { begin(action); return; }
    if (action === 'home') { screen = 'home'; focusMode = false; redraw('practice-title', true); return; }
    if (action === 'focus') { focusMode = !focusMode; redraw('practice-focus-toggle'); return; }
    if (action === 'redo') { begin('review', active.ids.filter((_, i) => !active.answers[i].correct).map(id => byId.get(id))); return; }
    if (action === 'next') {
      active.index += 1;
      active.draft = null;
      save();
      redraw('practice-title', true);
      return;
    }
    const item = currentItem();
    if (action === 'source') {
      if (item.kind === 'numeric') readSlide(item.answerPage - 1);
      else readWord(item.section);
      return;
    }
    if (active.answers[active.index]) return;
    const draft = answerState(item);
    if (action === 'check') {
      if (!ready(item, draft)) return;
      const correct = isCorrect(item, draft);
      active.answers.push({ correct });
      recordAnswer(item, correct);
      save();
      redraw('practice-feedback');
      return;
    }
    const option = Number(control.dataset.option);
    changed(action, option, draft);
    save();
    redraw(() => {
      const same = main.querySelector(`[data-practice="${action}"][data-option="${option}"]:not(:disabled)`);
      return same ?? main.querySelector('[data-practice="place"]:not(:disabled), [data-practice="check"]:not(:disabled)');
    });
  });

  main.addEventListener('input', event => {
    if (!event.target.matches('[data-practice-number]')) return;
    const item = currentItem();
    const draft = answerState(item);
    (draft.numbers ??= [draft.number])[Number(event.target.dataset.practiceNumber)] = event.target.value;
    main.querySelector('[data-practice="check"]').disabled = !ready(item, draft);
    save();
  });

  main.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || !event.target.matches('[data-practice-number]') || event.isComposing) return;
    const check = main.querySelector('[data-practice="check"]');
    if (check && !check.disabled) { event.preventDefault(); check.click(); }
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !document.body.classList.contains('practice-focus')) return;
    focusMode = false;
    redraw('practice-focus-toggle');
  });

  setInterval(() => { if (!document.hidden) refreshRanking(); }, 12000);

  return { render, leave };
};
