'use strict';

window.createMemoryQuest = ({ main, escape, sections, pointsFor, chapterName, sectionName, renderBlue, sound }) => {
  const key = 'engineering-cost-memory-quest-v1';
  const day = window.getStudyDay;
  const saved = window.StudyProfiles.get(key);
  const book = { records: saved?.records ?? {}, matches: saved?.matches ?? {} };
  const routes = {
    match: ['术语配对', '把容易混的说法配对，答完看原文。'],
    memory: ['逐字默写', '一小组一小组练，遮住后逐字核对。'],
    blue: ['蓝字小老师', '自己讲一遍，再对照蓝字原文。'],
    review: ['守关复测', '今天漏掉的和间隔到期的优先练。'],
    blueExact: ['蓝字逐字加练', '可把蓝字按原文逐条默写。'],
  };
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

  const learning = [...memory, ...blue, ...blueExact];
  const banks = { match: matches, memory, blue, blueExact };
  const normalRounds = ['match', 'memory', 'blue', 'review'];
  const passed = items => items.filter(item => book.records[item.id]?.streak > 0).length;
  const due = () => learning.filter(item => book.records[item.id]?.due <= day());
  const matchCount = () => matches.filter(item => book.matches[item.id]).length;
  const bear = window.StudyProfiles.name === '马韶涵';
  let round = null;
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

  function summary() {
    return `逐字默写 ${passed(memory)}/${memory.length} 组 · 蓝字讲懂 ${passed(blue)}/${blue.length} 节`;
  }

  function map() {
    const counts = { match: `${matchCount()}/${matches.length} 关`, memory: `${passed(memory)}/${memory.length} 组`,
      blue: `${passed(blue)}/${blue.length} 节`, review: `${due().length} 组待复测` };
    const next = learning.map(item => book.records[item.id]?.due).filter(date => date > day()).sort()[0];
    const recommended = !book.records[memory[0].id] ? 'memory' : due().length ? 'review'
      : passed(memory) < memory.length ? 'memory' : passed(blue) < blue.length ? 'blue' : 'review';
    const mainAction = { memory: '从第一条开始学', review: '开始今天的复测', blue: '开始蓝字讲解' }[recommended];
    const actionLabel = recommended === 'memory' && Object.keys(book.records).length ? '继续逐字练习' : mainAction;
    const chapterGroups = sections.filter((section, i) => i === 0 || sections[i - 1].chapter !== section.chapter);
    main.innerHTML = `<div class="memory-game">
      <header class="card memory-game-hero">
        <div><h1 id="memory-game-title" tabindex="-1">零基础闯关</h1>
          <p>第一次学，从一小组开始。先顺着线索读原文，盖住试写，核对后隔天再写一遍。</p>
          <div class="round-actions">${recommended === 'review' && !due().length ? '' : button('start', actionLabel, 'data-lane="' + recommended + '"', 'primary')}
            <button class="secondary" type="button" data-view="math" data-open-tutor>计算题从头学</button></div>
        </div>
        <img class="memory-game-pet" src="assets/buddy-${bear ? 'bear' : 'rabbit'}.png" alt="" width="156" height="156">
      </header>
      <section class="memory-game-lanes" aria-label="闯关玩法">${normalRounds.map((lane, index) => `<article class="card memory-game-lane">
        <span class="memory-game-marker" aria-hidden="true">${['↔', '✎', '☷', '↻'][index]}</span>
        <div><h2>${routes[lane][0]}</h2><p>${routes[lane][1]}</p>
          <span>${counts[lane]}${lane === 'review' && next ? ' · 下次 ' + next.slice(5) : ''}</span></div>
        ${button('start', '进入' + routes[lane][0], 'data-lane="' + lane + '"' + (lane === 'review' && !due().length ? ' disabled' : ''))}
      </article>`).join('')}</section>
      <section class="card memory-game-plan"><h2>按章节学</h2>
        <p>黑字 ${memory.length} 组。蓝字 ${blue.length} 节，先讲懂，也可以逐字加练。</p>
        ${chapterGroups.map(({ chapter }) => {
          const items = sections.filter(section => section.chapter === chapter);
          return `<details><summary>${escape(chapterName(chapter))}</summary><div class="memory-game-chapter">${items.map(section => {
            const black = memory.filter(item => item.section === section);
            const ideas = blue.filter(item => item.section === section);
            return `<div><strong>${escape(sectionName(section))}</strong><span>${black.length ? button('start', '逐字默写 ' + passed(black) + '/' + black.length, 'data-lane="memory" data-section="' + section.id + '"') : ''}
              ${ideas.length ? button('start', '蓝字复述 ' + passed(ideas) + '/' + ideas.length, 'data-lane="blue" data-section="' + section.id + '"') : ''}</span></div>`;
          }).join('')}</div></details>`;
        }).join('')}
        <div class="round-actions">${button('start', '蓝字逐字加练 ' + passed(blueExact) + '/' + blueExact.length, 'data-lane="blueExact"')}
          <button type="button" class="secondary" data-view="quest">计算闯关</button>
          <button type="button" class="secondary" data-view="mastery">整节闭卷背</button>
          <button type="button" class="secondary" data-view="exam">考前模拟卷</button></div>
      </section>${unavailable ? '<p role="status">闯关进度暂未保存。</p>' : ''}
    </div>`;
  }

  function begin(lane, sectionId, retry) {
    const pool = lane === 'review' ? due() : banks[lane];
    const items = retry ?? ordered(pool.filter(item => !sectionId || item.section.id === sectionId));
    if (!items.length) return;
    round = { lane, steps: (sectionId ? items : items.slice(0, 5)).map(item => ({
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

  function normalize(text) {
    return text.replace(/^\s*·/, '').replace(/\s/gu, '');
  }

  function inspect(point, draft = '') {
    const wanted = [...normalize(point.text)];
    const typed = [...normalize(draft)];
    const position = wanted.findIndex((char, index) => char !== typed[index]);
    if (position < 0 && wanted.length === typed.length) return '字句一致';
    if (!typed.length) return '本条未填写';
    if (position < 0) return '第 ' + (wanted.length + 1) + ' 个字起有多写';
    if (typed[position] === undefined) return '从第 ' + (position + 1) + ' 个字开始漏写';
    return `第 ${position + 1} 个字有出入，原文「${escape(wanted[position])}」，你写了「${escape(typed[position])}」`;
  }

  function source(step) {
    const { item } = step;
    return `<div class="memory-game-source"><h3>原文</h3>${item.points.map((point, index) => `<div class="memory-game-source-line">
      ${step.feedback ? `<span class="memory-game-mark ${step.feedback[index] === '字句一致' ? 'right' : ''}">第 ${index + 1} 条 · ${step.feedback[index]}</span>` : ''}
      <div>${point.html}</div>
      ${step.feedback && step.drafts[index] && step.feedback[index] !== '字句一致' ? `<p>你写的是 ${escape(step.drafts[index])}</p>` : ''}
    </div>`).join('')}</div>`;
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
      ${item.points.map((_, index) => `<label>第 ${index + 1} 条<textarea data-memory-draft="${index}" rows="2" spellcheck="false" autocomplete="off">${escape(step.drafts[index] ?? '')}</textarea></label>`).join('')}
      <div class="round-actions"><button class="primary" type="submit">检查逐字默写</button>
        ${button('show-exact', '卡住了，核对原文')}${item.kind === 'blueExact' ? '' : button('show-exact', '已口述，核对原文')}</div>
      <p id="memory-game-form-note" role="status"></p>
    </form>`;
  }

  function oral(step) {
    const { item, phase } = step;
    const original = `<details class="coach-blue-source" ${phase === 'study' ? 'open' : ''}><summary>蓝字原文</summary><div>${renderBlue(item.section)}</div></details>`;
    if (phase === 'study') return `${original}<div class="round-actions">${button('cover', '盖住原文，讲给搭档听', '', 'primary')}</div>`;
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
    if (!round) { map(); return; }
    const step = round.steps[round.at];
    const progress = round.steps.map(({ correct }, index) => {
      const state = correct === true ? 'right' : correct === false ? 'again' : '';
      return `<i class="${state}${index === round.at ? ' current' : ''}"></i>`;
    }).join('');
    const result = () => {
      const retry = round.steps.filter(entry => !entry.correct);
      return `<h1 id="memory-game-title" tabindex="-1">这一轮练完啦</h1>
        <p>通过 ${round.steps.length - retry.length} 组${retry.length ? '，还有 ' + retry.length + ' 组待重练' : ''}。</p>
        ${retry.length ? `<ul>${retry.map(entry => '<li>' + escape(entry.item.title) + '</li>').join('')}</ul>` : ''}
        <div class="round-actions">${retry.length ? button('retry', '只重练漏掉的', '', 'primary') : ''}
          ${button('map', '回闯关地图')}${round.lane === 'memory' ? '<button class="secondary" type="button" data-view="mastery">去整节闭卷背</button>' : ''}</div>`;
    };
    main.innerHTML = `<div class="memory-game"><div class="round-nav">${button('map', '回闯关地图', '', 'secondary quiet')}</div>
      <div class="memory-game-progress" aria-label="本轮已做 ${round.at} / ${round.steps.length} 组">${progress}</div>
      <article class="card memory-game-work">${step ? `<p class="memory-game-kicker">${routes[round.lane][0]} · ${round.at + 1}/${round.steps.length} · ${escape(chapterName(step.item.section.chapter))}</p>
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
    finish(step, !step.used && step.feedback.every(text => text === '字句一致'));
  });
  main.addEventListener('click', event => {
    const control = event.target.closest('[data-memory-quest]');
    if (!control) return;
    const action = control.dataset.memoryQuest;
    if (action === 'map') { round = null; show(); return; }
    if (action === 'start') { begin(control.dataset.lane, control.dataset.section); show(); return; }
    if (action === 'next') { round.at++; show(); return; }
    if (action === 'retry') { begin('review', null, round.steps.filter(step => !step.correct).map(step => step.item)); show(); return; }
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

  return { render, summary, openSection: id => begin('memory', id) };
};
