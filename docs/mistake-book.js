'use strict';

window.createStudyMistakes = ({ main, escape, openQuestion, returnToBook }) => {
  const key = 'engineering-cost-mistakes-v1';
  const records = window.StudyProfiles.get(key)?.records ?? {};
  const filters = { pending: '待补练', pinned: '重点', passed: '已补过', all: '全部' };
  const kinds = { memory: '知识关', calculation: '计算闯关', exam: '模拟卷' };
  let filter = 'pending';
  let category = '';
  let storageProblem = false;
  let round = null;
  let roundNumber = 0;

  function save() {
    try { window.StudyProfiles.set(key, { records }); }
    catch { storageProblem = true; }
  }

  function record(item, missing, passed = false, attempt = {}) {
    const { id, kind, title, category } = item;
    const before = records[id];
    if (passed) {
      if (before?.pending) {
        records[id] = { ...before, pending: false };
        save();
      }
    } else {
      records[id] = {
        id, kind, title, category, ...attempt, missing, last: new Date().toISOString(), pending: true,
        count: (before?.count ?? 0) + 1, pinned: before?.pinned ?? false, note: before?.note ?? '',
      };
      save();
    }
  }

  const count = () => Object.values(records).filter(record => record.pending).length;
  const priority = (a, b) => Number(b.pinned) - Number(a.pinned) || b.count - a.count || b.last.localeCompare(a.last);
  const current = id => round?.running && round.ids[round.at] === id;

  function openCurrent() {
    while (round.at < round.ids.length) {
      const entry = records[round.ids[round.at]];
      if (entry && openQuestion(entry, `${round.number}:${round.at}`)) return;
      round.at++;
    }
    returnToBook();
  }

  function start() {
    const ids = Object.values(records).filter(entry => entry.pending).sort(priority).map(entry => entry.id);
    if (!ids.length) return;
    round = { ids, at: 0, passed: 0, running: true, number: ++roundNumber };
    openCurrent();
  }

  function advance(id, passed) {
    if (!current(id)) return false;
    round.passed += Number(passed);
    round.at++;
    openCurrent();
    return true;
  }

  function header(id) {
    if (!current(id)) return '';
    const entry = records[id];
    return `<div class="mistake-round-nav">
      <div><strong>错题连续闯关</strong><span>第 ${round.at + 1} / ${round.ids.length} 题${entry.pinned ? ' · 重点' : ''}</span></div>
      <button type="button" class="secondary quiet" data-view="mistakes">暂停，回错题夹</button>
      <progress aria-label="错题连续闯关进度" value="${round.at}" max="${round.ids.length}"></progress>
    </div>`;
  }

  function practiceButton(record) {
    if (record.kind === 'memory') return `<button type="button" class="primary" data-view="memoryQuest" data-memory-item="${escape(record.id)}">只练这一组</button>`;
    if (record.kind === 'calculation') return `<button type="button" class="primary" data-view="quest" data-quest-retry="${escape(record.id.split(':')[1])}">重做这道原题</button>`;
    const [, section, question] = record.id.split(':');
    return `<button type="button" class="primary" data-view="exam" data-exam-review-section="${escape(section)}" data-exam-review-question="${escape(question)}">定位到模拟原题</button>`;
  }

  function aid(id) {
    const entry = records[id];
    return entry ? window.renderMistakeAid(entry, escape) : '';
  }

  function render() {
    const all = Object.values(records);
    const totals = {
      pending: count(), pinned: all.filter(entry => entry.pinned).length, passed: all.filter(entry => !entry.pending).length, all: all.length,
    };
    const visible = all.filter(entry => (!category || entry.category === category) &&
      (filter === 'all' || (filter === 'pinned' && entry.pinned) ||
        (filter === 'pending' && entry.pending) || (filter === 'passed' && !entry.pending)))
      .sort(priority);
    const groups = [...new Set(all.map(entry => entry.category))];
    const resumable = round && round.at < round.ids.length;
    const finished = round && round.at === round.ids.length;
    main.innerHTML = `<div class="memory-game">
      <header class="card memory-game-plan mistake-head"><h1 id="mistake-title" tabindex="-1">错题夹</h1>
        <p>收集练写的错漏和不会的题。补练通过后归到「已补过」。</p>
        ${finished ? `<p class="mistake-round-result" role="status">本轮练完 ${round.ids.length} 题 · 通过 ${round.passed} 题 · 待再练 ${round.ids.length - round.passed} 题</p>` : ''}
        <div class="round-actions">
          ${resumable ? `<button type="button" class="primary" data-mistake-round="resume">继续第 ${round.at + 1} 题</button>`
            : `<button type="button" class="primary" data-mistake-round="start" ${totals.pending ? '' : 'disabled'}>开始连续闯关${totals.pending ? ' · ' + totals.pending + ' 题' : ''}</button>`}
          <span class="mistake-order-note">全部待补练题。重点优先，其次按出错次数排序。</span>
        </div>
        <div class="round-actions">
          <div class="tabs" role="group" aria-label="错题状态">${Object.entries(filters).map(([id, label]) =>
            `<button type="button" data-mistake-filter="${id}" aria-pressed="${id === filter}">${label} ${totals[id]}</button>`).join('')}</div>
          <label>范围 <select id="mistake-category"><option value="">全部</option>
            ${groups.map(group => `<option value="${escape(group)}" ${category === group ? 'selected' : ''}>${escape(group)}</option>`).join('')}</select></label>
        </div></header>
      ${visible.length ? visible.map(entry => `<article class="card memory-game-plan mistake-item">
        <p>${kinds[entry.kind]} · ${escape(entry.category)} · ${entry.pending ? '待补练' : '已补过'} · 记录 ${entry.count} 次</p>
        <h2>${escape(entry.title)}</h2>
        ${entry.attemptKind ? `<span class="mistake-attempt-tag">${entry.attemptKind === 'unknown' ? '这题不会' : '练写错漏'}</span>` : ''}
        <ul class="mistake-missing">${entry.missing.map(label => `<li>${escape(label)}</li>`).join('')}</ul>
        ${entry.response ? `<details class="mistake-last-response"><summary>查看上次练写</summary><p>${escape(entry.response)}</p></details>` : ''}
        ${aid(entry.id)}
        <div class="round-actions">${practiceButton(entry)}
          <button type="button" class="secondary" data-mistake-pin="${escape(entry.id)}" aria-pressed="${entry.pinned}">${entry.pinned ? '已标重点' : '标为重点'}</button>
          ${entry.pending ? `<button type="button" class="secondary quiet" data-mistake-done="${escape(entry.id)}">标记已补过</button>` : ''}</div>
        <details ${entry.note ? 'open' : ''}><summary>错因笔记</summary>
          <textarea aria-label="错因笔记" maxlength="350" rows="2" data-mistake-note="${escape(entry.id)}" placeholder="记下漏在哪里，下次怎么避免">${escape(entry.note)}</textarea>
        </details>
      </article>`).join('') : '<p class="card memory-game-plan">这个范围暂无错题。</p>'}
      ${storageProblem ? '<p role="status">错题夹暂未保存。</p>' : ''}
    </div>`;
  }

  main.addEventListener('click', event => {
    const control = event.target.closest('button[data-mistake-filter], button[data-mistake-pin], button[data-mistake-done], button[data-mistake-round]');
    if (!control) return;
    const { mistakeFilter, mistakePin, mistakeDone, mistakeRound } = control.dataset;
    if (mistakeRound === 'start') { start(); return; }
    if (mistakeRound === 'resume' && round) { round.running = true; openCurrent(); return; }
    if (mistakeFilter) filter = mistakeFilter;
    if (mistakePin) { records[mistakePin].pinned = !records[mistakePin].pinned; save(); }
    if (mistakeDone) record(records[mistakeDone], [], true);
    render();
    const focus = mistakePin ? `[data-mistake-pin="${mistakePin}"]` : `[data-mistake-filter="${filter}"]`;
    main.querySelector(focus)?.focus({ preventScroll: true });
  });

  main.addEventListener('change', event => {
    const field = event.target;
    if (field.id === 'mistake-category') {
      category = field.value;
      render();
      main.querySelector('#mistake-category')?.focus({ preventScroll: true });
    }
  });

  main.addEventListener('input', event => {
    const id = event.target.dataset.mistakeNote;
    if (!id || !records[id]) return;
    records[id].note = event.target.value;
    save();
  });

  return { record, count, render, current, header, aid, advance, pause: () => { if (round) round.running = false; } };
};
