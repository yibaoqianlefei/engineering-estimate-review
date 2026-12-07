'use strict';

window.createCalculationQuest = ({ main, escape, slides, original, showGuide, examExample, sound, mistakes }) => {
  const key = 'engineering-cost-calculation-quest-v1';
  const levels = window.CALC_QUESTS.map(level => ({ ...level, title: slides[level.page - 1].title }));
  const byPage = new Map(levels.map(level => [level.page, level]));
  const book = window.StudyProfiles.get(key) ?? { levels: {}, drafts: {}, current: null };
  book.drafts ??= {};
  if (book.draft) {
    book.current = book.draft.page;
    book.drafts[book.current] = book.draft;
    delete book.draft;
  }
  const numberValue = window.parseStudyNumber;
  const day = window.getStudyDay;
  const names = { start: '待练习', learn: '分步练习中', test: '可闭卷', wait: '已首过', review: '待隔日复做', repair: '待补练', pass: '已掌握' };
  let panel = 'map';
  let feedback = null;
  let replay = null;
  let unavailable = false;

  function save() {
    try { window.StudyProfiles.set(key, book); }
    catch { unavailable = true; }
  }

  const currentReplay = () => replay && mistakes.current('calc:' + replay.draft.page) ? replay : null;
  const activeDraft = () => currentReplay()?.draft ?? book.drafts[book.current];

  function state(level) {
    const record = book.levels[level.page];
    if (record?.lastFailure) return 'repair';
    const earned = record?.passed ?? [];
    if (earned.length > 1) return 'pass';
    if (earned.length) return earned[0] < day() ? 'review' : 'wait';
    if (book.drafts[level.page]?.mode === 'learn') return 'learn';
    if (record?.practiced) return 'test';
    return 'start';
  }

  function nextLevel(exclude = 0) {
    const order = ['review', 'repair', 'learn', 'test', 'start'];
    return order.map(label => levels.find(level => level.page !== exclude && state(level) === label)).find(Boolean);
  }

  const done = () => levels.filter(level => state(level) === 'pass').length;
  const pill = label => `<span class="quest-badge ${label}">${names[label]}</span>`;

  function map() {
    const draft = activeDraft();
    const candidate = byPage.get(draft?.page) ?? nextLevel();
    const reviewCount = levels.filter(level => state(level) === 'review').length;
    const repairCount = levels.filter(level => state(level) === 'repair').length;
    main.innerHTML = `<div class="quest-map">
      <header class="quest-cover"><div><h1 id="quest-title" tabindex="-1">计算闯关</h1><p>找基数、算过程、说理由。原题结果和理由都过关后，再隔天做一次。</p></div>
      <div class="quest-cover-actions">${candidate ? `<button type="button" class="hero-primary" data-quest="open" data-page="${candidate.page}">${draft ? '接着上次做' : state(candidate) === 'review' ? '开始隔日复做' : done() ? '继续闯关' : '开始闯关'}</button>` : ''}
      <button type="button" class="hero-secondary" data-quest="guide" data-page="2">从基础题跟老师做</button>
      <strong>${done()} / ${levels.length} 类已掌握</strong></div></header>
      <div class="quest-map-head"><h2>原题路线</h2><p><b>${reviewCount}</b> 类待隔日复做 <b>${repairCount}</b> 类待补练</p></div>
      <div class="quest-grid">${levels.map(level => `<button class="card quest-level" type="button" data-quest="open" data-page="${level.page}"><span class="quest-page">P${level.page}${level.page === 8 ? '–9' : ''}</span><span class="quest-level-copy"><strong>${escape(level.title)}</strong><span>${escape(level.skill)}</span></span>${pill(state(level))}</button>`).join('')}</div>
      ${warning()}
    </div>`;
  }

  function warning() { return unavailable ? '<p class="practice-storage">当前浏览器未能保存这次闯关进度。</p>' : ''; }

  function newDraft(page, mode) {
    return mode === 'learn'
      ? { page, mode, step: 0, value: '', choice: null, hint: false, verdict: null }
      : { page, mode, values: [], reasons: [], work: '', seed: Number(day().slice(-2)),
          nextDay: !!book.levels[page]?.passed?.some(date => date < day()) };
  }

  const questionsFor = (level, draft) => draft.nextDay ? [...level.reasoning, level.nextDayReason] : level.reasoning;

  function open(page, mode) {
    if (!mode && book.drafts[page]) {
      book.current = page;
      save();
      panel = 'work';
    } else {
      const level = byPage.get(page);
      const label = state(level);
      if (!mode && (label === 'wait' || label === 'pass')) {
        feedback = { page, repeat: true };
        panel = 'result';
      } else {
        book.drafts[page] = newDraft(page, mode ?? (['test', 'review'].includes(label) ? 'verify' : 'learn'));
        book.current = page;
        save();
        panel = 'work';
      }
    }
    redraw('#quest-title', true);
  }

  function choiceOptions(question, salt, selected, markup) {
    const size = question.options.length;
    return Array.from({ length: size }, (_, i) => (i + salt % size) % size)
      .map(index => markup(question.options[index].text, index, index === selected)).join('');
  }

  function rawQuestion(level, expanded = false) {
    const contents = `<div class="quiz-slide slide-body quest-original" aria-label="课件第 ${level.page} 页原题">${original(level.page - 1)}</div>`;
    return expanded ? contents : `<details class="quest-source"><summary>查看课件第 ${level.page} 页原题</summary>${contents}</details>`;
  }

  function head(level, description, progress) {
    return `${mistakes.header('calc:' + level.page) || `<div class="round-nav"><button type="button" class="secondary quiet" data-quest="map">回计算闯关</button><span class="round-mode">${escape(description)}</span></div>`}
      ${progress ?? ''}<span class="tag">课件第 ${level.page} 页</span><h1 id="quest-title" tabindex="-1">${escape(level.title)}</h1>`;
  }

  function steps(progress, max, label) {
    return `<div class="round-progress" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${progress}">${Array.from({ length: max }, (_, index) => `<i class="${index < progress ? 'right' : index === progress ? 'current' : ''}"></i>`).join('')}</div>`;
  }

  function numberMatches(input, expected) {
    const actual = numberValue((input ?? '').replace(/[%％]\s*$/, ''));
    return Number.isFinite(actual) && expected.split('|').some(result => Math.abs(actual - numberValue(result)) < 0.000001);
  }

  function ready(step, draft) {
    return step.type === 'choice' ? draft.choice !== null : Number.isFinite(numberValue(draft.value.replace(/[%％]\s*$/, '')));
  }

  function learn(level, draft) {
    const step = level.practice[draft.step];
    const finished = draft.verdict === 'right';
    const input = step.type === 'choice' ? `<div class="quiz-options">${choiceOptions(step, level.page + draft.step, draft.choice, (text, index, selected) =>
      `<button type="button" class="quiz-option" data-quest="pick" data-index="${index}" aria-pressed="${selected}" ${finished ? 'disabled' : ''}>${escape(text)}</button>`)}</div>`
      : `<input class="number-answer" id="quest-number" aria-label="本步计算结果" placeholder="输入本步结果" inputmode="decimal" autocomplete="off" maxlength="40" value="${escape(draft.value)}" ${finished ? 'readonly' : ''}>`;
    const help = draft.verdict ? `<p class="quest-feedback ${finished ? 'right' : 'retry'}" id="quest-feedback" tabindex="-1" role="status"><strong>${finished ? '这一步过了' : '这一步再检查一下'}</strong>${escape(finished ? step.why : step.type === 'choice' ? step.options[draft.choice].feedback : step.hint)}</p>`
      : draft.hint && step.hint ? `<p class="quest-feedback" id="quest-feedback" tabindex="-1" role="status">${escape(step.hint)}</p>` : '';
    main.innerHTML = `<div class="quest-screen">
      ${head(level, `分步闯关 ${draft.step + 1} / ${level.practice.length}`, steps(draft.step + (finished ? 1 : 0), level.practice.length, '分步闯关进度'))}
      <section class="card quest-paper">
        ${rawQuestion(level)}<div class="quest-problem"><h2 id="quest-step-title" tabindex="-1">${escape(step.prompt)}</h2>
        ${step.type === 'choice' ? '<p class="question-instruction">先说说你的理由，再选一项。</p>' : ''}${input}${help}
        <div class="round-actions">${finished
          ? `<button type="button" class="primary" data-quest="advance">${draft.step + 1 === level.practice.length ? '开始原题闭卷' : '过下一步'}</button>`
          : `<button type="button" class="primary" data-quest="check" ${ready(step, draft) ? '' : 'disabled'}>检查这一步</button>${step.hint && !draft.verdict ? '<button type="button" class="secondary" data-quest="hint">给个提示</button>' : ''}`}
          <button type="button" class="secondary" data-quest="guide" data-page="${level.page}">看老师带做</button>
          <button type="button" class="secondary" data-quest="principles" data-page="${level.page}">看这一关的公式原理</button></div></div>
      </section>${warning()}</div>`;
  }

  function complete(level, draft) {
    return level.fields.every((_, i) => Number.isFinite(numberValue(draft.values[i]))) &&
      questionsFor(level, draft).every((_, i) => Number.isInteger(draft.reasons[i]));
  }

  function verification(level, draft) {
    const questions = questionsFor(level, draft);
    const count = level.fields.length + questions.length;
    const filled = level.fields.filter((_, index) => Number.isFinite(numberValue(draft.values[index]))).length + questions.filter((_, index) => Number.isInteger(draft.reasons[index])).length;
    main.innerHTML = `<div class="quest-screen">
      ${head(level, draft.nextDay ? '隔日独立复做' : '原题闭卷核对')}
      <section class="card quest-paper">
        ${rawQuestion(level, true)}
        ${level.note ? `<p class="quest-model-note">${escape(level.note)}</p>` : ''}
        <label class="math-scratch" for="quest-work">计算过程<textarea id="quest-work" rows="3" maxlength="1000" placeholder="可在这里列式，也可以在纸上演算">${escape(draft.work)}</textarea></label>
        <div class="quest-number-grid">${level.fields.map((label, index) => `<label>${escape(label)}
          <input type="text" class="number-answer" data-quest-field="${index}" inputmode="decimal" maxlength="40" value="${escape(draft.values[index] ?? '')}"></label>`).join('')}</div>
        <section class="quest-why" aria-label="核对做题理由"><h2>说清为什么</h2>${questions.map((question, index) => `<fieldset><legend>${escape(question.prompt)}</legend>
          ${choiceOptions(question, level.page + draft.seed + index, draft.reasons[index], (text, option, selected) => `<label class="exam-option"><input type="radio" name="quest-why-${index}" data-quest-why="${index}" value="${option}" ${selected ? 'checked' : ''}><span>${escape(text)}</span></label>`)}</fieldset>`).join('')}</section>
        <div class="round-actions"><button type="button" class="primary" data-quest="grade" ${complete(level, draft) ? '' : 'disabled'}>核对结果和理由</button>
          <button type="button" class="secondary" data-quest="unknown">这题不会</button><span id="quest-completion" role="status">${filled} / ${count} 项已填写</span></div>
      </section>${warning()}</div>`;
  }

  function grade(level, draft, unknown = false) {
    if (!unknown && !complete(level, draft)) return;
    if (!unknown && !draft.nextDay && book.levels[level.page]?.passed?.some(date => date < day())) {
      draft.nextDay = true;
      save();
      redraw('.quest-why fieldset:last-child input');
      return;
    }
    const numbers = level.results.map((value, index) => numberMatches(draft.values[index], value));
    const reasoning = questionsFor(level, draft).map((question, index) => {
      const selected = question.options[draft.reasons[index]];
      return { prompt: question.prompt, correct: selected?.text === question.correct, feedback: selected?.feedback ?? question.why };
    });
    const pass = !unknown && numbers.every(Boolean) && reasoning.every(item => item.correct);
    const missing = [
      ...level.fields.filter((_, index) => !numbers[index]),
      ...reasoning.filter(item => !item.correct).map(item => item.prompt),
    ];
    mistakes.record({ id: 'calc:' + level.page, kind: 'calculation', title: level.title, category: '课件计算题' },
      missing.length ? missing : ['从题干重新列式'], pass, unknown ? { attemptKind: 'unknown', response: draft.work } : {});
    if (pass) sound('success');
    const record = book.levels[level.page] ??= { practiced: true, passed: [] };
    if (pass && !record.passed.includes(day())) record.passed = [...record.passed.slice(-1), day()];
    record.lastFailure = !pass;
    const outcome = { page: level.page, pass, numbers, reasoning };
    const continuous = currentReplay();
    if (continuous) continuous.feedback = outcome;
    else {
      delete book.drafts[level.page];
      book.current = null;
      feedback = outcome;
      panel = 'result';
    }
    save();
    redraw('#quest-title', true);
  }

  function result(outcome = feedback) {
    const level = byPage.get(outcome.page);
    const earned = state(level);
    const next = nextLevel(level.page);
    const { pass, numbers, reasoning, repeat } = outcome;
    const continuous = mistakes.header('calc:' + level.page);
    const headline = earned === 'pass' ? '这一类已掌握' : earned === 'wait' ? '原题首次通过' : earned === 'review' ? '到复做时间了' : '把错处补清楚';
    const line = earned === 'pass' ? '两天的独立作答都通过了结果和理由检查。'
      : earned === 'wait' ? '结果和理由都通过。明天再独立做一次，才记为掌握。'
        : earned === 'review' ? '今天再独立做一次，核对计算结果和理由。' : '先读错因，再回原题完整重做。';
    const notes = !repeat ? `<div class="quest-result-details">
        <p><strong>计算结果</strong> ${numbers.filter(Boolean).length} / ${numbers.length}</p>
        ${numbers.some(match => !match) ? `<ul>${level.fields.map((label, i) => numbers[i] ? '' : `<li>${escape(label)} · 核算值 ${escape(level.results[i])}</li>`).join('')}</ul>` : ''}
        <p><strong>关键理由</strong> ${reasoning.filter(item => item.correct).length} / ${reasoning.length}</p>
        <ul>${reasoning.map(item => `<li class="${item.correct ? 'right' : 'retry'}"><b>${escape(item.prompt)}</b>${escape(item.feedback)}</li>`).join('')}</ul>
      </div>` : '';
    main.innerHTML = `<section class="card quest-result quest-screen">${continuous}
      ${pill(earned)}<h1 id="quest-title" tabindex="-1">${headline}</h1><p>${escape(level.title)} · ${line}</p>${notes}
      ${mistakes.aid('calc:' + level.page)}
      ${examExample(level.page - 1)}
      <div class="round-actions">
        ${continuous ? '<button type="button" class="primary" data-quest="replay-next">核对完，下一题</button>' : `
        ${earned === 'review' ? `<button type="button" class="primary" data-quest="redo" data-page="${level.page}">开始隔日复做</button>` : ''}
        ${pass === false ? `<button type="button" class="primary" data-quest="redo" data-page="${level.page}">重做完整原题</button><button type="button" class="secondary" data-quest="relearn" data-page="${level.page}">补练中间步骤</button>` : ''}
        ${pass === false ? '<button type="button" class="secondary" data-view="mistakes">打开错题夹</button>' : ''}
        ${next && pass !== false ? `<button type="button" class="primary" data-quest="open" data-page="${next.page}">继续${state(next) === 'review' ? '复做' : '闯关'}</button>` : ''}
        ${pass === false || earned === 'review' ? '' : `<button type="button" class="${next ? 'secondary' : 'primary'}" data-quest="redo" data-page="${level.page}">再做一遍</button>`}
        <button type="button" class="secondary" data-quest="guide" data-page="${level.page}">看老师讲解</button>
        <button type="button" class="secondary" data-quest="principles" data-page="${level.page}">看这一关的公式原理</button>
        <button type="button" class="secondary" data-quest="map">回计算闯关</button>
        `}
      </div>${warning()}</section>`;
  }

  function render() {
    const continuous = currentReplay();
    if (continuous) {
      if (continuous.feedback) result(continuous.feedback);
      else verification(byPage.get(continuous.draft.page), continuous.draft);
      return;
    }
    const draft = activeDraft();
    const level = byPage.get(draft?.page);
    if (panel === 'result' && feedback) result();
    else if (panel === 'work' && level) {
      if (draft.mode === 'learn') learn(level, draft);
      else verification(level, draft);
    } else map();
  }

  function redraw(selector, top = false) {
    const wasOpen = main.querySelector('.quest-source')?.open;
    const position = window.scrollY;
    render();
    const source = main.querySelector('.quest-source');
    if (source && !top) source.open = !!wasOpen;
    window.scrollTo(0, top ? 0 : position);
    const target = main.querySelector(selector);
    target?.focus({ preventScroll: true });
    if (!top) target?.scrollIntoView({ block: 'nearest' });
  }

  main.addEventListener('click', event => {
    const control = event.target.closest('button[data-quest]');
    if (!control) return;
    const { quest: action, page, index } = control.dataset;
    if (action === 'replay-next') {
      const outcome = currentReplay()?.feedback;
      if (outcome) mistakes.advance('calc:' + outcome.page, outcome.pass);
      return;
    }
    if (action === 'open') { open(Number(page)); return; }
    if (action === 'guide' || action === 'principles') { showGuide(Number(page) - 1, action === 'guide' ? 'guided' : 'principles'); return; }
    if (action === 'map') { panel = 'map'; redraw('#quest-title', true); return; }
    if (action === 'redo' || action === 'relearn') { open(Number(page), action === 'redo' ? 'verify' : 'learn'); return; }
    const draft = activeDraft();
    const level = byPage.get(draft.page);
    if (action === 'grade' || action === 'unknown') { grade(level, draft, action === 'unknown'); return; }
    const step = level.practice[draft.step];
    if (action === 'pick') { draft.choice = Number(index); draft.verdict = null; }
    if (action === 'hint') draft.hint = true;
    if (action === 'check' && ready(step, draft)) {
      const correct = step.type === 'choice' ? step.options[draft.choice].text === step.correct : numberMatches(draft.value, step.result);
      draft.verdict = correct ? 'right' : 'retry';
      if (correct) sound('success');
    }
    if (action === 'advance' && draft.verdict === 'right') {
      sound('page');
      const after = draft.step + 1;
      if (after === level.practice.length) {
        const record = book.levels[level.page] ??= { passed: [] };
        record.practiced = true;
        open(level.page, 'verify');
      } else {
        book.drafts[level.page] = { ...newDraft(level.page, 'learn'), step: after };
        save();
        redraw('#quest-step-title');
      }
      return;
    }
    if (!currentReplay()) save();
    redraw(action === 'pick' ? `[data-quest="pick"][data-index="${index}"]` : '#quest-feedback');
  });

  main.addEventListener('input', event => {
    const field = event.target;
    const draft = activeDraft();
    if (!draft) return;
    if (field.id === 'quest-number' && !field.readOnly) {
      draft.value = field.value;
      draft.verdict = null;
      main.querySelector('#quest-feedback')?.remove();
      main.querySelector('[data-quest="check"]').disabled = !ready(byPage.get(draft.page).practice[draft.step], draft);
    } else if (field.id === 'quest-work') draft.work = field.value;
    else if (field.dataset.questWhy !== undefined) draft.reasons[Number(field.dataset.questWhy)] = Number(field.value);
    else if (field.dataset.questField !== undefined) draft.values[Number(field.dataset.questField)] = field.value;
    else return;
    if (!currentReplay()) save();
    if (draft.mode === 'verify') {
      const level = byPage.get(draft.page);
      const questions = questionsFor(level, draft);
      const count = level.fields.filter((_, i) => Number.isFinite(numberValue(draft.values[i]))).length + questions.filter((_, i) => Number.isInteger(draft.reasons[i])).length;
      main.querySelector('#quest-completion').textContent = `${count} / ${level.fields.length + questions.length} 项已填写`;
      main.querySelector('[data-quest="grade"]').disabled = !complete(level, draft);
    }
  });

  main.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.target.id !== 'quest-number' || event.isComposing) return;
    const check = main.querySelector('[data-quest="check"]');
    if (check && !check.disabled) { event.preventDefault(); check.click(); }
  });

  return { render, retry: page => { if (byPage.has(page)) open(page, book.drafts[page]?.mode === 'verify' ? undefined : 'verify'); },
    replay: (page, visit) => {
      if (!byPage.has(page)) return false;
      if (replay?.visit !== visit) replay = { visit, draft: newDraft(page, 'verify'), feedback: null };
      return true;
    },
    summary: () => `${done()} / ${levels.length} 类已掌握` };
};
