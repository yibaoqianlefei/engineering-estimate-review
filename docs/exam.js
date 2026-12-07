'use strict';

window.studyExamTime = { dateTime: '2026-12-09T14:00:00+08:00', label: '12 月 9 日 14:00（北京时间）' };
const studyExamDate = new Date(window.studyExamTime.dateTime);
const studyCalendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });

window.getStudyDay = (date = new Date()) => {
  const fields = Object.fromEntries(studyCalendar.formatToParts(date).map(part => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
};

window.refreshStudyCountdown = () => {
  const remaining = studyExamDate - Date.now();
  const minutes = Math.max(1, Math.ceil(remaining / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes % 1440 / 60);
  const message = remaining <= 0 ? '考试时间已到' : `距考试 ${days ? `${days} 天 ` : ''}${hours ? `${hours} 小时 ` : ''}${minutes % 60} 分钟`;
  for (const target of document.querySelectorAll('[data-exam-countdown]')) target.textContent = message;
};

setInterval(window.refreshStudyCountdown, 15000);

window.createStudyExam = ({ main, escape, slideQuestion, slideSolution, wordAnswer, mistakes }) => {
  const key = 'engineering-cost-exam-v1';
  const bank = new Map(window.PRACTICE_BANK.map(item => [item.id, item]));
  const sections = [
    { id: 'calc', title: '计算题', points: 40, ids: ['steel-unit-price', 'office-estimate'] },
    { id: 'fill', title: '填空题', points: 20, ids: ['production-cash', 'cost-formation', 'labor-rate', 'allowance-name', 'quota-columns'] },
    { id: 'choice', title: '选择题', points: 20, ids: ['fixed-investment', 'cost-scope', 'social-insurance', 'equipment-cost', 'local-equipment'] },
    { id: 'short', title: '简答题', points: 20, ids: ['short-cost', 'short-levels'] },
  ];
  const short = {
    'short-cost': { id: 'short-cost', title: '建筑安装工程费用的两种划分', section: 'c5s1' },
    'short-levels': { id: 'short-levels', title: '各层次的划分', section: 'c4s3' },
  };
  const totalItems = sections.reduce((sum, section) => sum + section.ids.length, 0);
  const profile = window.StudyProfiles.get(key) ?? { attempt: null, history: [] };
  const number = window.parseStudyNumber;
  let confirmSubmit = false;
  let replay = null;
  const currentReplay = () => replay && mistakes.current(replay.record.id) ? replay : null;

  function save() {
    try { window.StudyProfiles.set(key, profile); }
    catch { document.querySelector('.rail-footer').textContent = '当前浏览器无法保存答卷'; }
  }

  function answered(section, id, draft = profile.attempt?.answers[id] ?? {}) {
    if (section.id === 'calc') return bank.get(id).checks.every((_, index) => (draft[`number${index}`] ?? '').trim());
    if (section.id === 'choice') return draft.choice !== undefined;
    return !!draft.text?.trim();
  }

  function answeredCount() {
    return sections.reduce((count, section) => count + section.ids.filter(id => answered(section, id)).length, 0);
  }

  function itemCorrect(section, id, draft = profile.attempt?.answers[id] ?? {}) {
    const item = bank.get(id);
    if (section.id === 'calc') return item.checks.every((check, index) => number(draft[`number${index}`]) === number(check.answer));
    if (section.id === 'fill') return window.normalizeStudyAnswer(draft.text) === window.normalizeStudyAnswer(item.answer);
    return item.options[Number(draft.choice)] === item.answer;
  }

  function mistakeItem(section, id) {
    return { id: `exam:${section.id}:${id}`, kind: 'exam', title: (bank.get(id) ?? short[id]).title, category: `模拟卷 · ${section.title}` };
  }

  function missingFor(section, id, draft = profile.attempt?.answers[id] ?? {}) {
    if (!answered(section, id, draft)) return ['本题未作答'];
    if (section.id === 'calc') return bank.get(id).checks
      .filter((check, index) => number(draft[`number${index}`]) !== number(check.answer)).map(check => check.label);
    return ['对照参考答案检查'];
  }

  function attemptDetails(section, id, draft = profile.attempt?.answers[id] ?? {}) {
    if (!answered(section, id, draft)) return { attemptKind: 'unknown', response: section.id === 'calc' ? draft.work : draft.text };
    return section.id === 'fill' ? { attemptKind: 'writing', response: draft.text } : {};
  }

  function score() {
    const subtotal = {};
    for (const section of sections) {
      const perItem = section.points / section.ids.length;
      subtotal[section.id] = section.id === 'short'
        ? section.ids.reduce((points, id) => points + Number(profile.attempt.answers[id]?.self ?? 0), 0)
        : section.ids.filter(id => itemCorrect(section, id)).length * perItem;
    }
    return subtotal;
  }

  function sectionsMenu() {
    return `<nav class="exam-tabs" aria-label="题型">${sections.map(section => {
      const stats = profile.attempt ? `${section.ids.filter(id => answered(section, id)).length} / ${section.ids.length} 已答` : `${section.ids.length} 题`;
      return `<button type="button" class="card exam-tab" data-exam="section" data-section="${section.id}" ${profile.attempt?.section === section.id ? 'aria-current="true"' : ''}>
        <b>${section.title}</b><strong>${section.points} 分</strong><span data-exam-answered="${section.id}">${stats}</span></button>`;
    }).join('')}</nav>`;
  }

  function examTitle() {
    const { dateTime, label } = window.studyExamTime;
    return `<header class="page-title exam-title"><div><h1 id="exam-title" tabindex="-1">考前模拟卷</h1><p>考试时间 <time datetime="${dateTime}">${label}</time></p></div><span class="tag" data-exam-countdown></span></header>`;
  }

  function intro() {
    const last = profile.history?.at(-1);
    main.innerHTML = `${examTitle()}<section class="card exam-intro"><h2>总分 100 分</h2>
      <div class="exam-distribution">${sections.map(section => `<div><strong>${section.title}</strong><b>${section.points} 分</b><span>${section.ids.length} 题</span></div>`).join('')}</div>
      <p>计算题使用课件第 5、7 页原题。交卷后核对答案。</p>
      ${last ? `<p>上次核对得分 ${last.auto} / 80，简答自评 ${last.short} / 20。</p>` : ''}
      <button class="primary" type="button" data-exam="start">开始答卷</button></section>`;
  }

  function examPrompt(item, section, index, completed, draft) {
    if (section.id === 'calc') return `<div class="quiz-slide slide-body" aria-label="课件第 ${item.page} 页原题">${slideQuestion(item.page - 1)}</div>
      <label class="exam-field">计算过程<textarea rows="3" maxlength="2500" data-exam-question="${item.id}" data-exam-field="work" ${completed ? 'readonly' : ''}>${escape(draft.work ?? '')}</textarea></label>
      <div class="numeric-fields">${item.checks.map((check, i) => `<label class="number-label">${escape(check.label)}
        <input class="number-answer" maxlength="40" inputmode="decimal" data-exam-question="${item.id}" data-exam-field="number${i}" value="${escape(draft[`number${i}`] ?? '')}" ${completed ? 'readonly' : ''}></label>`).join('')}</div>`;
    if (section.id === 'short') return `<p class="exam-short-title">${escape(item.title)}</p>
      <label class="exam-field"><span class="sr-only">简答题 ${index + 1} 答案</span><textarea rows="5" maxlength="2500" placeholder="写下本节要点" data-exam-question="${item.id}" data-exam-field="text" ${completed ? 'readonly' : ''}>${escape(draft.text ?? '')}</textarea></label>`;
    const quote = `<blockquote class="quiz-quote">${escape(item.before)}<mark>____</mark>${escape(item.after)}</blockquote>`;
    if (section.id === 'fill') return `${quote}<label class="exam-field"><span class="sr-only">填空题 ${index + 1} 答案</span>
      <input type="text" maxlength="100" data-exam-question="${item.id}" data-exam-field="text" value="${escape(draft.text ?? '')}" ${completed ? 'readonly' : ''}></label>`;
    const order = item.options.map((_, i) => (i + index + 1) % item.options.length);
    return `${quote}<div class="quiz-options">${order.map((option, i) => `<label class="exam-option">
      <input type="radio" name="${item.id}" data-exam-question="${item.id}" data-exam-field="choice" value="${option}" ${Number(draft.choice) === option ? 'checked' : ''} ${completed ? 'disabled' : ''}>
      <span>${'ABCD'[i]}. ${escape(item.options[option])}</span></label>`).join('')}</div>`;
  }

  function feedback(item, section, draft, replaying = false) {
    const aid = mistakes.aid(`exam:${section.id}:${item.id}`);
    if (section.id === 'short') return `<section class="exam-reference"><h3>原文参考</h3>${wordAnswer(item.section)}
      ${replaying ? '' : `<label class="self-score">本题自评（0–10 分） <input type="number" inputmode="numeric" min="0" max="10" step="1" data-exam-question="${item.id}" data-exam-field="self" value="${escape(draft.self ?? '')}"></label>
      <button type="button" class="secondary" data-exam="note-short" data-exam-id="${item.id}">把这道简答加入错题夹</button>`}</section>${aid}`;
    const correct = itemCorrect(section, item.id, draft);
    const caption = section.id === 'calc' ? '题干核算与课件原解' : '原文参考';
    const reference = section.id === 'calc' ? `<div class="slide-body">${slideSolution(item.answerPage - 1)}</div>` : `<p class="raw">${escape(item.before)}<strong>${escape(item.answer)}</strong>${escape(item.after)}</p>`;
    return `<section class="exam-reference ${correct ? 'correct-source' : ''}"><h3>${caption}<span>${correct ? '核对一致' : '待复核'}</span></h3>${reference}</section>${aid}`;
  }

  function answerSheet() {
    const attempt = profile.attempt;
    const section = sections.find(item => item.id === attempt.section);
    const completed = !!attempt.submittedAt;
    const count = answeredCount();
    main.innerHTML = `${examTitle()}${sectionsMenu()}
      ${completed ? `<section class="card exam-result" aria-label="模拟卷成绩"><h2>答卷结果</h2><p>计算题按结果核对，简答题对照原文自评。</p><div id="exam-score">${scoreLine()}</div></section>` : ''}
      <section class="exam-paper" aria-label="${section.title}">${section.ids.map((id, i) => {
        const item = bank.get(id) ?? short[id];
        const draft = attempt.answers[id] ?? {};
        return `<article class="card exam-question" id="exam-question-${id}" tabindex="-1"><h2>第 ${i + 1} 题<span>${section.points / section.ids.length} 分${section.id === 'calc' ? ` · 课件第 ${item.page} 页` : ''}</span></h2>
          ${examPrompt(item, section, i, completed, draft)}${completed ? feedback(item, section, draft) : ''}</article>`;
      }).join('')}</section>
      <div class="card exam-actions"><span id="exam-count">${count} / ${totalItems} 题已作答</span>
        ${completed ? '<button class="secondary" type="button" data-exam="again">重做本卷</button><button class="secondary" type="button" data-view="mistakes">打开错题夹</button>' : `<button class="primary" type="button" data-exam="${confirmSubmit ? 'submit' : 'confirm'}">${confirmSubmit ? '确认交卷' : '交卷'}</button>${confirmSubmit ? '<button class="secondary" type="button" data-exam="cancel">继续作答</button>' : ''}`}
        ${confirmSubmit && !completed ? `<p role="status">${count < totalItems ? `还有 ${totalItems - count} 题未填写。` : '答卷已填写。'}交卷后可以核对原文。</p>` : ''}
      </div>`;
  }

  function scoreLine() {
    const result = score();
    const subtotal = result.calc + result.fill + result.choice;
    const essaysRated = sections[3].ids.every(id => profile.attempt.answers[id]?.self !== undefined);
    return `<strong>${subtotal + result.short} / 100 ${essaysRated ? '分' : '分（含已给出的自评分）'}</strong>
      <span>计算 ${result.calc}/40 · 填空 ${result.fill}/20 · 选择 ${result.choice}/20 · 简答 ${result.short}/20</span>`;
  }

  function render() {
    const practice = currentReplay();
    if (practice) { renderReplay(practice); return; }
    if (profile.attempt) answerSheet();
    else intro();
    window.refreshStudyCountdown();
  }

  function renderReplay({ record, section, item, draft, checked }) {
    main.innerHTML = `<div class="training-round">${mistakes.header(record.id)}
      <article class="card work-card exam-question">
        <span class="tag">模拟卷 · ${section.title}</span><h1 id="exam-title" tabindex="-1">${escape(item.title)}</h1>
        ${examPrompt(item, section, section.ids.indexOf(item.id), checked, draft)}
        ${checked ? feedback(item, section, draft, true) : ''}
        <div class="round-actions">${!checked ? '<button class="primary" type="button" data-exam="replay-check">核对本题</button>'
          : section.id === 'short' ? '<button class="primary" type="button" data-exam="replay-pass">要点答到了</button><button class="secondary" type="button" data-exam="replay-miss">还有漏项</button>'
            : '<button class="primary" type="button" data-exam="replay-next">核对完，下一题</button>'}</div>
      </article></div>`;
  }

  function start(section = 'calc') {
    profile.attempt = { section, answers: {} };
    save();
  }

  function redraw(focus) {
    render();
    const element = main.querySelector(focus);
    if (element) {
      element.focus({ preventScroll: true });
      element.scrollIntoView({ block: 'nearest' });
    }
  }

  main.addEventListener('click', event => {
    const control = event.target.closest('button[data-exam]');
    if (!control) return;
    const action = control.dataset.exam;
    const practice = currentReplay();
    if (practice) {
      const { record, section, item, draft } = practice;
      if (action === 'replay-check' && !practice.checked) {
        practice.checked = true;
        if (section.id !== 'short') {
          practice.passed = itemCorrect(section, item.id, draft);
          mistakes.record(record, missingFor(section, item.id, draft), practice.passed, attemptDetails(section, item.id, draft));
        }
        redraw('.exam-reference');
        main.querySelector('.exam-reference')?.scrollIntoView({ block: 'nearest' });
      } else if (action === 'replay-next' && practice.checked && section.id !== 'short') {
        mistakes.advance(record.id, practice.passed);
      } else if (practice.checked && section.id === 'short' && (action === 'replay-pass' || action === 'replay-miss')) {
        const passed = action === 'replay-pass';
        mistakes.record(record, ['简答题还有要点待补'], passed);
        mistakes.advance(record.id, passed);
      }
      return;
    }
    if (action === 'note-short') {
      const id = control.dataset.examId;
      mistakes.record(mistakeItem(sections.find(section => section.id === 'short'), id), ['简答题自评后标记待复练']);
      if (!control.closest('.exam-question')?.querySelector('.mistake-aid')) {
        control.closest('.exam-reference')?.insertAdjacentHTML('afterend', mistakes.aid('exam:short:' + id));
      }
      control.disabled = true;
      control.textContent = '已加入错题夹';
      return;
    }
    if (action === 'start') start();
    if (action === 'section') {
      profile.attempt.section = control.dataset.section;
      confirmSubmit = false;
      save();
      redraw(`[data-section="${control.dataset.section}"]`);
      return;
    }
    if (action === 'confirm' || action === 'cancel') {
      confirmSubmit = action === 'confirm';
      redraw(`[data-exam="${confirmSubmit ? 'submit' : 'confirm'}"]`);
      return;
    }
    if (action === 'submit' && !profile.attempt.submittedAt) {
      for (const section of sections.filter(entry => entry.id !== 'short')) {
        for (const id of section.ids) {
          mistakes.record(mistakeItem(section, id), missingFor(section, id), itemCorrect(section, id), attemptDetails(section, id));
        }
      }
      profile.attempt.submittedAt = new Date().toISOString();
      confirmSubmit = false;
      save();
    }
    if (action === 'again') {
      const result = score();
      (profile.history ??= []).push({ date: profile.attempt.submittedAt, auto: result.calc + result.fill + result.choice, short: result.short });
      start();
    }
    redraw('#exam-title');
  });

  main.addEventListener('input', event => {
    const field = event.target;
    const name = field.dataset.examField;
    if (!name || field.readOnly || field.disabled) return;
    const practice = currentReplay();
    if (practice) {
      if (!practice.checked) practice.draft[name] = field.value;
      return;
    }
    const draft = profile.attempt.answers[field.dataset.examQuestion] ??= {};
    if (name === 'self') {
      if (field.value === '' || !field.validity.valid) delete draft.self;
      else draft.self = field.valueAsNumber;
      document.querySelector('#exam-score').innerHTML = scoreLine();
    } else {
      draft[name] = field.value;
      document.querySelector('#exam-count').textContent = `${answeredCount()} / ${totalItems} 题已作答`;
      for (const section of sections) document.querySelector(`[data-exam-answered="${section.id}"]`).textContent = `${section.ids.filter(id => answered(section, id)).length} / ${section.ids.length} 已答`;
    }
    save();
  });

  return { render, replay: (record, visit) => {
    if (replay?.visit === visit) return true;
    const [, sectionId, id] = record.id.split(':');
    const section = sections.find(entry => entry.id === sectionId && entry.ids.includes(id));
    if (!section) return false;
    replay = { visit, record, section, item: bank.get(id) ?? short[id], draft: {}, checked: false };
    return true;
  }, reviewSection: section => {
    if (profile.attempt && sections.some(entry => entry.id === section)) {
      profile.attempt.section = section;
      confirmSubmit = false;
      save();
    }
  } };
};
