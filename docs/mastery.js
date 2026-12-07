'use strict';

window.createStudyMastery = ({ main, escape, sections, chapters, pointList, renderTip, readWord, sound }) => {
  const key = 'engineering-cost-mastery-v1';
  const firstDays = ['2026-12-03', '2026-12-04', '2026-12-05'];
  const tasks = sections.map(section => ({ ...section, points: pointList(section) }));
  const totalPoints = tasks.reduce((sum, task) => sum + task.points.length, 0);
  const byId = new Map(tasks.map(task => [task.id, task]));
  const today = window.getStudyDay;
  const notebook = window.StudyProfiles.get(key) ?? { records: {}, draft: null };
  const names = { needs: '需补漏', first: '待首背', later: '未首背', review: '待跨日复背', wait: '已首背', stable: '已达标' };
  let panel = 'dashboard';
  let feedback = null;
  let storageProblem = false;

  let running = 0;
  for (const task of tasks) {
    task.firstDay = firstDays[Math.min(firstDays.length - 1, Math.floor((running + task.points.length / 2) / totalPoints * firstDays.length))];
    running += task.points.length;
  }

  const sectionTitle = task => task.heading.map(([text]) => text).join('');
  const chapterTitle = chapter => chapter.heading.map(([text]) => text).join('').replace(/^[一二三四五六七八]、/, '').replace(/\s*【[^】]*】\s*$/, '').trim();
  const normalized = text => text.normalize('NFKC').toLowerCase().replace(/[\s·。；、，,.();；！？:“”"：]+/g, '');
  const retrievalText = text => normalized(text.replace(/^\s*·?\s*[①②③④⑤⑥⑦⑧⑨⑩]/u, ''));

  function save() {
    try { window.StudyProfiles.set(key, notebook); }
    catch { storageProblem = true; }
  }

  function status(task, day) {
    const record = notebook.records[task.id];
    if (record?.missed?.length) return 'needs';
    if (record?.days.length >= 2) return 'stable';
    if (record?.days.length) return record.days[0] < day ? 'review' : 'wait';
    return task.firstDay <= day ? 'first' : 'later';
  }

  function counts(day) {
    return tasks.reduce((sum, task) => {
      const state = status(task, day);
      sum[state] = (sum[state] ?? 0) + 1;
      return sum;
    }, {});
  }

  function queue(day) {
    const priority = ['needs', 'review', 'first'];
    return priority.flatMap(state => tasks.filter(task => status(task, day) === state));
  }

  function sample(exclude) {
    return tasks.filter(task => task.id !== exclude).sort((a, b) => {
      const first = notebook.records[a.id];
      const second = notebook.records[b.id];
      return (second?.lapses ?? 0) - (first?.lapses ?? 0) ||
        (first?.last ?? '').localeCompare(second?.last ?? '');
    })[0];
  }

  function plan() {
    return `<div class="memory-plan" aria-label="考前背诵安排">
      <div><time>12 月 3–5 日</time><span>分三批完成首背</span></div>
      <div><time>12 月 4–8 日</time><span>隔天闭卷复背，优先补漏</span></div>
      <div><time>12 月 9 日上午</time><span>抽背易漏小节</span></div>
    </div>`;
  }

  function statusPill(state) { return `<span class="memory-status ${state}">${names[state]}</span>`; }

  function dashboard() {
    const day = today();
    const current = counts(day);
    const pending = queue(day);
    const draft = notebook.draft && byId.get(notebook.draft.id);
    const target = draft ?? pending[0] ?? tasks.find(task => status(task, day) === 'later');
    const reassess = target ?? sample();
    const action = draft ? '继续上次背诵' : target ? '开始考前背诵' : '抽背易漏小节';
    const { dateTime, label } = window.studyExamTime;
    main.innerHTML = `<header class="page-title exam-title"><div><h1 id="memory-title" tabindex="-1">考前背会</h1><p>考试时间 <time datetime="${dateTime}">${label}</time></p></div><span class="tag" data-exam-countdown></span></header>
      <section class="card memory-dashboard">
        <div class="memory-lead"><div><h2>两次闭卷达标</h2><p>每节完整背出两次，分两天完成。漏项逐条核对，蓝字按理解内容学习。</p></div><div class="coach-actions"><button class="secondary" type="button" data-view="memoryQuest">回闯关地图</button><button class="primary" type="button" data-memory="start" data-id="${reassess.id}">${action}</button></div></div>
        <div class="memory-meter"><strong>${current.stable ?? 0} / ${tasks.length} 节达标</strong><progress value="${current.stable ?? 0}" max="${tasks.length}" aria-label="跨日背诵达标进度"></progress></div>
        <div class="memory-metrics"><span><b>${current.first ?? 0}</b> 今日待首背</span><span><b>${current.review ?? 0}</b> 待跨日复背</span><span><b>${current.needs ?? 0}</b> 需补漏</span></div>
        ${plan()}
      </section>
      <section class="memory-checklist" aria-label="背诵清单">
        <div class="memory-list-heading"><h2>全量背诵清单</h2><p>${tasks.length} 节，${totalPoints} 条原文核对项</p></div>
        ${chapters.map(chapter => {
          const chapterTasks = tasks.filter(task => task.chapter.id === chapter.id);
          const stable = chapterTasks.filter(task => status(task, day) === 'stable').length;
          if (!chapterTasks.length) return `<section class="card chapter-check"><h3>${escape(chapterTitle(chapter))}</h3><p class="empty-blue">本章正文按蓝字理解。</p></section>`;
          const suggested = chapterTasks.some(task => pending.includes(task));
          return `<details class="card chapter-check" ${suggested || chapterTasks.some(task => task.id === draft?.id) ? 'open' : ''}>
            <summary><span>${escape(chapterTitle(chapter))}</span><span class="chapter-mastery">${stable} / ${chapterTasks.length} 节达标</span></summary>
            <div class="memory-task-list">${chapterTasks.map(task => `<button type="button" class="memory-task" data-memory="start" data-id="${task.id}">
              <span>${escape(sectionTitle(task))}</span>${statusPill(status(task, day))}</button>`).join('')}</div>
          </details>`;
        }).join('')}
      </section>${warning()}`;
    window.refreshStudyCountdown();
  }

  function warning() { return storageProblem ? '<p class="practice-storage">当前浏览器未能保存这次背诵记录。</p>' : ''; }

  function begin(id, restart = false) {
    if (restart || notebook.draft?.id !== id) notebook.draft = { id, text: '', revealed: false, checked: [] };
    panel = 'task';
    feedback = null;
    save();
    redraw('#memory-title', true);
  }

  function taskView() {
    const { id, text, revealed, checked, assisted } = notebook.draft;
    const task = byId.get(id);
    const day = today();
    const earlier = notebook.records[id];
    const typed = normalized(text);
    main.innerHTML = `<div class="training-round">
      <div class="round-nav"><button class="secondary quiet" type="button" data-memory="dashboard">回背诵清单</button>${statusPill(status(task, day))}</div>
      <article class="card work-card memory-work">
        <span class="tag">${escape(chapterTitle(task.chapter))}</span><h1 id="memory-title" tabindex="-1">${escape(sectionTitle(task))}</h1>
        <p class="question-instruction">${revealed ? '照原文逐条核对。漏掉或说错的项先留空。' : '先尝试整节口述或默写。卡住时可以揭提示。'}</p>
        ${earlier?.missed?.length ? `<p class="memory-gap">上次有 ${earlier.missed.length} 条待补。</p>` : ''}
        <label for="memory-draft" class="sr-only">闭卷默写</label>
        <textarea id="memory-draft" rows="5" maxlength="4000" spellcheck="false" ${revealed ? 'readonly' : ''} placeholder="可以默写，也可以口述后直接核对">${escape(text)}</textarea>
        ${revealed ? `<section class="memory-proof" id="memory-proof" tabindex="-1" aria-label="原文逐条核对">
          <div class="memory-proof-head"><h2>原文逐条核对</h2><span id="memory-check-count" role="status">${checked.length} / ${task.points.length} 条已背出</span></div>
          ${assisted ? '<p class="memory-assist-note">这轮用了提示。核对完可以收起提示，重新闭卷试背。</p>' : ''}
          ${task.points.map((point, i) => `<label class="memory-point${earlier?.missed?.includes(i) ? ' was-missed' : ''}"><input type="checkbox" data-memory-point="${i}" ${checked.includes(i) ? 'checked' : ''}>
            <span>${point.html}${typed && retrievalText(point.text) && typed.includes(retrievalText(point.text)) ? '<small>默写中已找到</small>' : ''}</span></label>`).join('')}
          <div class="round-actions"><button class="primary" type="button" data-memory="pass" ${checked.length === task.points.length ? '' : 'disabled'}>${assisted ? '带提示背出' : '本轮完整背出'}</button>
            <button class="secondary" type="button" data-memory="miss" ${checked.length === task.points.length ? 'disabled' : ''}>记下漏项</button></div>
        </section>` : `${window.renderStudyHints(id, escape)}<div class="round-actions"><button class="primary" type="button" data-memory="reveal">背完了，核对原文</button><button class="secondary" type="button" data-memory="read" data-id="${id}">先读本节原文</button></div>`}
      </article>${warning()}</div>`;
  }

  function resultView() {
    const { task, misses, assisted } = feedback;
    const state = status(task, today());
    const retry = !!(misses.length || assisted);
    const pending = queue(today()).find(item => item.id !== task.id) ?? (state === 'stable' && today() >= '2026-12-09' ? sample(task.id) : null);
    const message = misses.length ? `先补这 ${misses.length} 条，再合上原文背一遍。`
      : assisted ? '提示接上了这节原文。现在可以收起提示再背一次，计入闭卷进度。'
      : state === 'stable' ? '已通过两次跨日闭卷背诵。'
        : '本节首背达标。换一天再闭卷背一遍，可完成跨日复背。';
    main.innerHTML = `<section class="card work-card training-round memory-result">
      ${statusPill(state)}<h1 id="memory-title" tabindex="-1">${escape(sectionTitle(task))}</h1><p class="question-instruction">${message}</p>
      ${misses.length ? `<div class="memory-misses">${misses.map(i => `<div>${task.points[i].html}</div>`).join('')}</div>${renderTip(task)}` : ''}
      <div class="round-actions">${retry ? `<button class="primary" type="button" data-memory="retry" data-id="${task.id}">${assisted ? '收起提示再测' : '合上原文，再背本节'}</button>` : ''}
        ${pending ? `<button class="${retry ? 'secondary' : 'primary'}" type="button" data-memory="start" data-id="${pending.id}">继续下一节</button>` : ''}
        <button class="secondary" type="button" data-memory="dashboard">回背诵清单</button></div>
    </section>${warning()}`;
  }

  function render() {
    if (panel === 'task' && byId.has(notebook.draft?.id)) taskView();
    else if (panel === 'result' && feedback) resultView();
    else dashboard();
  }

  function redraw(focus, top = false) {
    const position = window.scrollY;
    render();
    window.scrollTo(0, top ? 0 : position);
    const target = main.querySelector(focus);
    target?.focus({ preventScroll: true });
    if (!top) target?.scrollIntoView({ block: 'nearest' });
  }

  function checkResult(pass) {
    const { id, revealed, checked, assisted } = notebook.draft;
    if (!revealed) return;
    const task = byId.get(id);
    const misses = task.points.map((_, i) => i).filter(i => !checked.includes(i));
    if (pass !== !misses.length) return;
    if (!pass || !assisted) {
      const record = notebook.records[id] ??= { days: [], missed: [] };
      if (pass && !record.days.includes(today())) record.days = [...record.days.slice(-1), today()];
      record.missed = misses;
      record.last = today();
      if (misses.length) record.lapses = (record.lapses ?? 0) + 1;
    }
    notebook.draft = null;
    feedback = { task, misses, assisted };
    panel = 'result';
    if (pass) sound('success');
    save();
    redraw('#memory-title', true);
  }

  function noteHint() {
    if (!notebook.draft || notebook.draft.assisted) return;
    notebook.draft.assisted = true;
    save();
  }

  main.addEventListener('click', event => {
    const control = event.target.closest('button[data-memory]');
    if (!control) return;
    const { memory: action, id } = control.dataset;
    if (action === 'start' || action === 'retry') begin(id, action === 'retry');
    else if (action === 'read') { noteHint(); readWord(id); }
    else if (action === 'dashboard') { panel = 'dashboard'; redraw('#memory-title', true); }
    else if (action === 'reveal') {
      if (main.querySelector('.recall-hints[open]')) noteHint();
      notebook.draft.revealed = true; save(); sound('page'); redraw('#memory-proof');
    }
    else checkResult(action === 'pass');
  });

  main.addEventListener('input', event => {
    const field = event.target;
    if (field.id === 'memory-draft' && !field.readOnly) { notebook.draft.text = field.value; save(); }
    if (!field.matches('[data-memory-point]')) return;
    const index = Number(field.dataset.memoryPoint);
    const draft = notebook.draft;
    draft.checked = field.checked ? [...new Set([...draft.checked, index])] : draft.checked.filter(i => i !== index);
    const count = byId.get(draft.id).points.length;
    main.querySelector('#memory-check-count').textContent = `${draft.checked.length} / ${count} 条已背出`;
    main.querySelector('[data-memory="pass"]').disabled = draft.checked.length !== count;
    main.querySelector('[data-memory="miss"]').disabled = draft.checked.length === count;
    save();
  });

  return { render, start: begin, noteHint, summary: () => `${counts(today()).stable ?? 0} / ${tasks.length} 节跨日达标` };
};
