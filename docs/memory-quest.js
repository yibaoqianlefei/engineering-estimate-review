'use strict';

window.createMemoryQuest = ({ main, escape, sections, pointsFor, chapterName, sectionName, renderBlue, sound, assessment, calculation }) => {
  const key = 'engineering-cost-memory-quest-v1';
  const differenceLabels = { missing: '漏写', wrong: '错写', extra: '多写' };
  const draftLimit = 2048;
  const day = window.getStudyDay;
  const saved = window.StudyProfiles.get(key);
  const book = { records: saved?.records ?? {}, matches: saved?.matches ?? {} };
  const routes = { course: '章节闯关', match: '术语配对', memory: '逐字默写', blue: '蓝字小老师', review: '守关复测', blueExact: '蓝字逐字加练' };
  const board = (id, source, title, pairs) => ({ id, section: sections.find(section => section.id === source), title, pairs, kind: 'match' });
  const matches = [
    board('early-pricing', 'c2s2', '前期阶段与计价文件', [
      ['项目建议书、可行性研究', '投资估算'], ['初步设计', '设计概算'], ['施工图设计', '施工图预算'],
    ]),
    board('late-pricing', 'c2s2', '后期阶段与计价文件', [
      ['施工场地准备；大型设备定货；监理、施工招标；制定年度计划', '合同价'], ['建设实施', '结算'], ['竣工验收', '竣工决算'],
    ]),
    board('engineering-levels', 'c4s3', '工程层次的区分线索', [
      ['单项工程', '能够独立发挥生产能力或效益'], ['单位工程', '能够独立组织施工'],
      ['分部工程', '专业性质、建筑部位'], ['分项工程', '主要工程、材料、施工工艺、设备类别'],
    ]),
  ];
  const memory = [];
  const blue = [];
  const blueExact = [];
  for (const section of sections) {
    const groups = window.MEMORY_COACH[section.id]?.groups ?? [];
    const points = pointsFor(section);
    groups.forEach((group, index) => memory.push({
      id: section.id + ':g' + index, kind: 'memory', section, index, group, title: group.title, points: points.slice(group.from - 1, group.to),
    }));
    const lesson = window.BLUE_COACH[section.id];
    if (!lesson) continue;
    blue.push({ id: section.id + ':blue', kind: 'blue', section, title: sectionName(section), lesson });
    const bluePoints = pointsFor(section, 'blue');
    for (let offset = 0; offset < bluePoints.length; offset += 3) {
      blueExact.push({ id: section.id + ':b' + offset, kind: 'blueExact', section,
        title: sectionName(section) + (bluePoints.length > 3 ? ' · 第 ' + (offset / 3 + 1) + ' 组' : ''),
        points: bluePoints.slice(offset, offset + 3) });
    }
  }

  const course = sections.flatMap(section => [...memory, ...blue].filter(item => item.section === section));
  const learning = [...course, ...blueExact];
  const banks = { course, match: matches, memory, blue, blueExact };
  const chapters = [...new Set(sections.map(section => section.chapter))];
  const quotas = [
    ['c8s5', '人、材、机'],
    ['c8s6', '施、预、概、估'],
    ['c8s7', '全国、行业、地方、企业'],
  ];
  const passed = items => items.filter(item => book.records[item.id]?.streak > 0).length;
  const due = () => learning.filter(item => book.records[item.id]?.due <= day());
  const matchCount = () => matches.filter(item => book.matches[item.id]).length;
  const bear = window.StudyProfiles.name === '马韶涵';
  let round = null;
  let showingMap = true;
  let openChapter = null;
  let unavailable = false;

  function save() {
    try { window.StudyProfiles.set(key, book); }
    catch { unavailable = true; }
  }

  function dateAfter(days) {
    const [year, month, date] = day().split('-').map(Number);
    return day(new Date(Date.UTC(year, month - 1, date + days)));
  }

  function mark(item, correct) {
    const before = book.records[item.id];
    const today = day();
    if (!correct) book.records[item.id] = { streak: 0, due: today };
    else if (!before || before.due <= today) {
      const streak = Math.min((before?.streak ?? 0) + 1, 3);
      book.records[item.id] = { streak, due: dateAfter(streak) };
    }
    save();
  }

  function ordered(items) {
    const today = day();
    const priority = item => {
      if (item.kind === 'match') return book.matches[item.id] ? 1 : 0;
      const record = book.records[item.id];
      if (record?.due <= today) return 0;
      return record ? 2 : 1;
    };
    return [...items].sort((a, b) => priority(a) - priority(b));
  }

  function button(action, label, extra = '', style = 'secondary') {
    return `<button class="${style}" type="button" data-memory-quest="${action}" ${extra}>${label}</button>`;
  }

  function quotaComparison() {
    return `<section class="memory-quota" aria-labelledby="memory-quota-title">
      <h3 id="memory-quota-title">工程定额体系的三种分类</h3>
      <p>先念三条线，再展开全称。概算别漏「或概算指标」，估算要写全「投资估算指标」。</p>
      <div class="memory-quota-grid">${quotas.map(([id, cue]) => {
        const { section, points } = memory.find(item => item.section.id === id);
        return `<details><summary><strong>${escape(sectionName(section))}</strong><span>${cue}</span></summary>
          <div class="memory-quota-source">${points.map(point => `<div>${point.html}</div>`).join('')}</div></details>`;
      }).join('')}</div>
    </section>`;
  }

  function chapterCard(chapter, suggested) {
    const items = sections.filter(section => section.chapter === chapter);
    const levels = course.filter(item => item.section.chapter === chapter);
    const allDone = passed(levels) === levels.length;
    const containsQuotas = items.some(section => section.id === quotas[0][0]);
    return `<details class="memory-map-chapter" ${(openChapter ?? suggested?.section.chapter.id) === chapter.id ? 'open' : ''}>
      <summary><span class="memory-map-chapter-name">${escape(chapterName(chapter))}</span>
      <span class="memory-map-chapter-count">${passed(levels)}/${levels.length} 过关</span></summary>
      <div class="memory-map-chapter-body">
        ${button('start', allDone ? '重练本章' : '开始本章下一关', 'data-lane="course" data-course-chapter="' + chapter.id + '"', 'primary')}
        ${containsQuotas ? quotaComparison() : ''}
        <div class="memory-game-chapter">${items.map(section => {
          const black = memory.filter(item => item.section === section);
          const ideas = blue.filter(item => item.section === section);
          return `<div><strong>${escape(sectionName(section))}</strong><span>
            ${black.length ? `<button type="button" class="secondary quiet" data-view="coach" data-coach-id="${section.id}" data-coach-continuous>跟背</button>${button('start', '逐字默写 ' + passed(black) + '/' + black.length, 'data-lane="memory" data-section="' + section.id + '"')}` : ''}
            ${ideas.length ? button('start', '蓝字复述 ' + passed(ideas) + '/' + ideas.length, 'data-lane="blue" data-section="' + section.id + '"') : ''}</span></div>`;
        }).join('')}</div>
      </div>
    </details>`;
  }

  function map() {
    const { dateTime, label } = window.studyExamTime;
    const reviewCount = due().length;
    const next = learning.map(item => book.records[item.id]?.due).filter(date => date > day()).sort()[0];
    const suggested = course.find(item => !book.records[item.id]?.streak);
    const resume = round && round.at < round.steps.length;
    const nextAction = reviewCount ? button('start', '复测 ' + reviewCount + ' 组', 'data-lane="review"', 'primary') : suggested
      ? button('start', suggested === course[0] ? '从第一关开始' : '继续下一关', 'data-lane="course" data-course-chapter="' + suggested.section.chapter.id + '"', 'primary') : '';
    main.innerHTML = `<div class="memory-game">
      <header class="card memory-game-hero">
        <div><h1 id="memory-game-title" tabindex="-1">闯关地图</h1>
          <p>按章节学知识，过计算原题，最后做一套模拟卷。</p>
          <div class="memory-game-exam">
            <span>考试时间 <time datetime="${dateTime}">${label}</time></span>
            <strong data-exam-countdown></strong>
          </div>
          <div class="round-actions">${resume ? button('resume', '继续上轮', '', 'primary') : nextAction}
            ${resume && reviewCount ? button('start', '复测 ' + reviewCount + ' 组', 'data-lane="review"') : ''}</div>
        </div>
        <img class="memory-game-pet" src="assets/buddy-${bear ? 'bear' : 'rabbit'}.png" alt="" width="156" height="156">
      </header>
      <section class="card memory-game-plan" aria-labelledby="memory-map-course"><h2 id="memory-map-course">知识关 · ${chapters.length} 章</h2>
        <p>逐字默写 ${passed(memory)}/${memory.length} 组 · 蓝字讲懂 ${passed(blue)}/${blue.length} 节
        ${reviewCount ? ' · ' + reviewCount + ' 组待复测' : next ? ' · 下次复测 ' + next.slice(5) : ''}</p>
        <progress value="${passed(course)}" max="${course.length}" aria-label="知识关进度"></progress>
        ${chapters.map(chapter => chapterCard(chapter, suggested)).join('')}
        <div class="round-actions">${button('start', '术语配对 ' + matchCount() + '/' + matches.length, 'data-lane="match"')}
          ${button('start', '蓝字逐字加练', 'data-lane="blueExact"')}
          <button type="button" class="secondary" data-view="mastery">整节闭卷验收</button></div>
        <p>${escape(assessment())}</p>
      </section>
      <div class="memory-map-finishes">
        <section class="card memory-game-plan"><h2>计算关</h2><p>${escape(calculation())}</p>
          <div class="round-actions"><button type="button" class="secondary" data-view="quest">去计算闯关</button></div></section>
        <section class="card memory-game-plan"><h2>考前模拟</h2><p>计算 40 分 · 填空、选择、简答各 20 分</p>
          <div class="round-actions"><button type="button" class="secondary" data-view="exam">打开模拟卷</button></div></section>
      </div>${unavailable ? '<p role="status">闯关进度暂未保存。</p>' : ''}
    </div>`;
    window.refreshStudyCountdown();
  }

  function begin(lane, { sectionId, chapterId, retry } = {}) {
    const pool = lane === 'review' ? due() : banks[lane];
    const selected = pool.filter(item => (!sectionId || item.section.id === sectionId) && (!chapterId || item.section.chapter.id === chapterId));
    const pending = lane === 'course' ? selected.filter(item => !book.records[item.id]?.streak) : [];
    const items = retry ?? ordered(pending.length ? pending : selected);
    if (!items.length) return;
    openChapter = items[0].section.chapter.id;
    showingMap = false;
    round = { lane, steps: (sectionId || (chapterId && !pending.length) ? items : items.slice(0, 5)).map(item => ({
      item, phase: item.kind !== 'match' && lane !== 'review' && !book.records[item.id] ? 'study' : 'recall',
      used: 0, drafts: [], pairs: [], selection: {}, notice: '', rightOrder: item.pairs?.map((_, i) => i) ?? [],
    })), at: 0 };
    for (const step of round.steps) {
      for (let i = step.rightOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [step.rightOrder[i], step.rightOrder[j]] = [step.rightOrder[j], step.rightOrder[i]];
      }
      if (step.rightOrder.length && step.rightOrder.every((choice, index) => choice === index)) step.rightOrder.push(step.rightOrder.shift());
    }
  }

  function comparable(text) {
    const chars = [...text];
    const start = chars.findIndex(char => !/\s/u.test(char));
    const indices = [];
    chars.forEach((char, index) => {
      if (!/\s/u.test(char) && !(index === start && char === '·')) indices.push(index);
    });
    return { chars, indices, marks: [] };
  }

  function inspect(point, draft = '') {
    const original = comparable(point.text);
    const answer = comparable(draft);
    const wanted = original.indices.map(index => original.chars[index]);
    const typed = answer.indices.map(index => answer.chars[index]);
    const n = wanted.length;
    const m = typed.length;
    const counts = { missing: 0, wrong: 0, extra: 0 };
    if (n === m && wanted.every((char, index) => char === typed[index])) return { counts, correct: true };

    // Align original and answer by the fewest edits so a missing character
    // does not shift every later character into the wrong position.
    const cost = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n; i >= 0; i--) cost[i][m] = n - i;
    for (let j = m; j >= 0; j--) cost[n][j] = m - j;
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        cost[i][j] = wanted[i] === typed[j] ? cost[i + 1][j + 1]
          : 1 + Math.min(cost[i + 1][j + 1], cost[i + 1][j], cost[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && wanted[i] === typed[j]) { i++; j++; }
      else if (i < n && j < m && cost[i][j] === 1 + cost[i + 1][j + 1]) {
        original.marks[original.indices[i++]] = 'wrong';
        answer.marks[answer.indices[j++]] = 'wrong';
        counts.wrong++;
      } else if (i < n && cost[i][j] === 1 + cost[i + 1][j]) {
        original.marks[original.indices[i++]] = 'missing';
        counts.missing++;
      } else {
        answer.marks[answer.indices[j++]] = 'extra';
        counts.extra++;
      }
    }
    return { original, answer, counts, blank: !m, correct: false };
  }

  function markedText({ chars, marks }) {
    const pieces = [];
    let start = 0;
    for (let end = 1; end <= chars.length; end++) {
      if (end < chars.length && marks[start] === marks[end]) continue;
      const value = escape(chars.slice(start, end).join(''));
      const kind = marks[start];
      pieces.push(kind ? `<mark class="memory-diff-${kind}" title="${differenceLabels[kind]}">${value}</mark>` : value);
      start = end;
    }
    return pieces.join('');
  }

  function source(step) {
    const { item } = step;
    const hasDifferences = step.feedback?.some(result => !result.correct);
    const legend = hasDifferences ? `<ul class="memory-diff-legend" aria-label="差异标记">${Object.entries(differenceLabels)
      .map(([kind, label]) => `<li><mark class="memory-diff-${kind}">${label}</mark></li>`).join('')}</ul>` : '';
    return `<div class="memory-game-source"><h3>${hasDifferences ? '逐字对照' : '原文'}</h3>${legend}${item.points.map((point, index) => {
      const result = step.feedback?.[index];
      if (!result || result.correct) return `<div class="memory-game-source-line">
        ${result ? `<span class="memory-game-mark right">第 ${index + 1} 条 · 字句一致</span>` : ''}<div>${point.html}</div></div>`;
      const summary = Object.entries(result.counts).filter(([, count]) => count)
        .map(([kind, count]) => `${differenceLabels[kind]} ${count}`).join(' · ');
      return `<div class="memory-game-source-line memory-diff-line">
        <span class="memory-game-mark">第 ${index + 1} 条 · ${result.blank ? '未填写 · ' : ''}${summary}</span>
        <div class="memory-diff-row"><b>原文</b><span>${markedText(result.original)}</span></div>
        <div class="memory-diff-row"><b>你写的</b><span>${result.blank ? '未填写' : markedText(result.answer)}</span></div>
      </div>`;
    }).join('')}</div>`;
  }

  function exact(step) {
    const { item, phase, used } = step;
    const group = item.group;
    if (phase === 'study') {
      return `${group ? `<p>${escape(group.method)}</p>${window.renderDefinitionHints(item.section.id, item.index, escape, true)}` : '<p>先读这几条，读完就盖住。</p>'}
        ${source(step)}<div class="round-actions">${button('cover', '盖住原文，开始默写', '', 'primary')}</div>`;
    }
    if (phase === 'checked') {
      return `<p id="memory-game-feedback" tabindex="-1">${step.correct ? '逐字通过。' : used ? '这次用了提示，本组留待重练。' : '对照漏写或不同的字，下次盖住再写。'}</p>
        ${source(step)}<div class="round-actions">${button('next', '继续', '', 'primary')}</div>`;
    }
    return `<form class="memory-game-form">
      <p>按原文字句默写。空格、换行和行首圆点忽略，其余字词和标点要一致。</p>
      ${group ? `<div class="round-actions">${button('hint', '揭一个提示', used >= group.cues.length ? 'disabled' : '')}</div>
        <p id="memory-game-cues" role="status">${escape(group.cues.slice(0, used).join(' · '))}</p>` : ''}
      ${item.points.map((_, index) => `<label>第 ${index + 1} 条<textarea data-memory-draft="${index}" rows="2" maxlength="${draftLimit}" spellcheck="false" autocomplete="off">${escape(step.drafts[index] ?? '')}</textarea></label>`).join('')}
      <div class="round-actions"><button class="primary" type="submit">检查逐字默写</button>
        ${button('show-exact', '卡住了，核对原文')}${item.kind === 'blueExact' ? '' : button('show-exact', '已口述，核对原文')}</div>
      <p id="memory-game-form-note" role="status"></p>
    </form>`;
  }

  function oral(step) {
    const { item, phase } = step;
    const original = `<details class="coach-blue-source" ${phase === 'study' ? 'open' : ''}><summary>蓝字原文</summary><div>${renderBlue(item.section)}</div></details>`;
    if (phase === 'study') return `${original}<div class="round-actions">${button('cover', '盖住原文，开始复述', '', 'primary')}</div>`;
    const question = `<p class="memory-game-question">${escape(item.lesson.prompt)}</p>`;
    if (phase === 'recall') return `${question}<p>用自己的话讲完，尽量说清题目里问的关系或依据。</p>
      <div class="round-actions">${button('confirm-blue', '讲完了，核对理解', '', 'primary')}</div>`;
    return `${question}<p id="memory-game-feedback" tabindex="-1">${escape(item.lesson.explain)}</p>${original}
      <div class="round-actions">${button('blue-right', '我讲清楚了', '', 'primary')}${button('blue-retry', '还有没讲清的')}</div>`;
  }

  function matching(step) {
    const { item } = step;
    if (step.phase === 'checked') return `<p id="memory-game-feedback" tabindex="-1">这一关全部配对成功。</p>
      <ul class="memory-game-pair-result">${item.pairs.map(([left, right]) => `<li><strong>${escape(left)}</strong> · ${escape(right)}</li>`).join('')}</ul>
      <div class="round-actions">${button('next', '继续', '', 'primary')}</div>`;
    const column = (side, order) => `<div aria-label="${side === 0 ? '左列' : '右列'}">${order.map(index =>
      button('pair', (step.pairs.includes(index) ? '✓ ' : '') + escape(item.pairs[index][side]),
        `data-side="${side}" data-choice="${index}" aria-pressed="${step.selection[side] === index}" ${step.pairs.includes(index) ? 'disabled' : ''}`)).join('')}</div>`;
    return `<p>从两边各选一张，逐对连起来。</p><div class="memory-game-pairs">${column(0, item.pairs.map((_, index) => index))}${column(1, step.rightOrder)}</div>
      <p id="memory-game-pair-status" tabindex="-1" role="status">${step.notice || '已连对 ' + step.pairs.length + '/' + item.pairs.length + ' 对'}</p>`;
  }

  function render() {
    if (showingMap || !round) { map(); return; }
    const step = round.steps[round.at];
    const progress = round.steps.map(({ correct }, index) => {
      const state = correct === true ? 'right' : correct === false ? 'again' : '';
      return `<i class="${state}${index === round.at ? ' current' : ''}"></i>`;
    }).join('');
    const result = () => {
      const retry = round.steps.filter(entry => !entry.correct);
      const chapterId = round.steps[0].item.section.chapter.id;
      const next = !retry.length && round.lane === 'course' && course.some(item => item.section.chapter.id === chapterId
        && !book.records[item.id]?.streak && !round.steps.some(entry => entry.item === item));
      return `<h1 id="memory-game-title" tabindex="-1">这一轮练完啦</h1>
        <p>通过 ${round.steps.length - retry.length} 组${retry.length ? '，还有 ' + retry.length + ' 组待重练' : ''}。</p>
        ${retry.length ? `<ul>${retry.map(entry => '<li>' + escape(entry.item.title) + '</li>').join('')}</ul>` : ''}
        <div class="round-actions">${retry.length ? button('retry', '只重练漏掉的', '', 'primary') : ''}
          ${next ? button('start', '继续本章下一关', 'data-lane="course" data-course-chapter="' + chapterId + '"', 'primary') : ''}
          ${button('map', '回闯关地图')}${round.lane === 'memory' ? '<button class="secondary" type="button" data-view="mastery">去整节闭卷验收</button>' : ''}</div>`;
    };
    main.innerHTML = `<div class="memory-game"><div class="round-nav">${button('map', '回闯关地图', '', 'secondary quiet')}</div>
      <div class="memory-game-progress" aria-label="本轮已做 ${round.at} / ${round.steps.length} 组">${progress}</div>
      <article class="card memory-game-work">${step ? `<p class="memory-game-kicker">${routes[round.lane]} · ${round.at + 1}/${round.steps.length} · ${escape(chapterName(step.item.section.chapter))}</p>
        <h1 id="memory-game-title" tabindex="-1">${escape(step.item.title)}</h1>${step.item.kind === 'match' ? matching(step) : step.item.kind === 'blue' ? oral(step) : exact(step)}
        ${step.phase === 'checked' && step.correct && book.records[step.item.id] ? `<p class="memory-game-kicker">下次复测 ${book.records[step.item.id].due.slice(5)}（北京时间）</p>` : ''}
      ` : result()}</article>${unavailable ? '<p role="status">闯关进度暂未保存。</p>' : ''}</div>`;
  }

  function show(focus = '#memory-game-title', atTop = true) {
    render();
    if (atTop) window.scrollTo(0, 0);
    main.querySelector(focus)?.focus({ preventScroll: true });
  }

  function finish(step, correct) {
    step.correct = correct;
    step.phase = 'checked';
    if (step.item.kind !== 'match') mark(step.item, correct);
    else { book.matches[step.item.id] = true; save(); }
    if (correct) sound('success');
    show('#memory-game-feedback', false);
    main.querySelector('#memory-game-feedback')?.scrollIntoView({ block: 'nearest' });
  }

  main.addEventListener('input', event => {
    const input = event.target;
    if (input.matches('[data-memory-draft]')) round.steps[round.at].drafts[Number(input.dataset.memoryDraft)] = input.value;
  });
  main.addEventListener('submit', event => {
    if (!event.target.matches('.memory-game-form')) return;
    event.preventDefault();
    const step = round.steps[round.at];
    if (!step.drafts.some(text => text.trim())) {
      main.querySelector('#memory-game-form-note').textContent = '先默写至少一条，或者点核对原文。';
      return;
    }
    step.feedback = step.item.points.map((point, index) => inspect(point, step.drafts[index]));
    finish(step, !step.used && step.feedback.every(result => result.correct));
  });
  main.addEventListener('click', event => {
    const control = event.target.closest('[data-memory-quest]');
    if (!control) return;
    const action = control.dataset.memoryQuest;
    if (action === 'map') { showingMap = true; show(); return; }
    if (action === 'resume') { showingMap = false; show(); return; }
    if (action === 'start') { begin(control.dataset.lane, { sectionId: control.dataset.section, chapterId: control.dataset.courseChapter }); show(); return; }
    if (action === 'next') { round.at++; show(); return; }
    if (action === 'retry') { begin('review', { retry: round.steps.filter(step => !step.correct).map(step => step.item) }); show(); return; }
    const step = round.steps[round.at];
    if (action === 'cover') { step.phase = 'recall'; show(step.item.kind === 'blue' ? undefined : 'textarea'); }
    if (action === 'hint') { step.used++; show(step.used === step.item.group.cues.length ? 'textarea' : '[data-memory-quest="hint"]', false); }
    if (action === 'show-exact') { finish(step, false); }
    if (action === 'confirm-blue') { step.phase = 'compare'; show('#memory-game-feedback', false); }
    if (action === 'blue-right' || action === 'blue-retry') {
      step.correct = action === 'blue-right'; mark(step.item, step.correct);
      if (step.correct) sound('success');
      round.at++; show();
    }
    if (action === 'pair') {
      const side = Number(control.dataset.side);
      const choice = Number(control.dataset.choice);
      step.selection[side] = choice;
      if (Object.keys(step.selection).length === 2) {
        if (step.selection[0] === step.selection[1]) {
          step.pairs.push(choice);
          step.notice = '配对成功，已连对 ' + step.pairs.length + '/' + step.item.pairs.length + ' 对。';
          if (step.pairs.length === step.item.pairs.length) { finish(step, true); return; }
        } else step.notice = '这两张没有配上，再选一对。';
        step.selection = {};
        show('#memory-game-pair-status', false);
      } else show(`[data-side="${side}"][data-choice="${choice}"]`, false);
    }
  });

  return {
    render,
    showMap: () => { showingMap = true; },
    openSection: (sectionId, lane = 'memory') => begin(lane, { sectionId }),
    rememberSection: id => { openChapter = sections.find(section => section.id === id)?.chapter.id ?? openChapter; },
  };
};
