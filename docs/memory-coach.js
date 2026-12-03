'use strict';

function coachScene(group, escape, className = 'recall-picture') {
  return `<details class="${className}"><summary>想不起来？看画面</summary>
    <p>${escape(group.scene)}</p><details class="recall-verse"><summary>再看一句口诀</summary><p>${escape(group.verse)}</p></details></details>`;
}

window.renderStudyHints = (id, escape) => {
  const lesson = window.MEMORY_COACH[id];
  if (!lesson) return '';
  return `<details class="recall-hints">
    <summary>卡住了，给我提示</summary>
    <div class="recall-hint-inner"><p><strong>${escape(lesson.name)}</strong> · 找到卡住的那组，试着看画面回想，或揭一个词。</p>
      ${lesson.groups.map(group => `<section class="recall-hint-group"><div><strong>${escape(group.title)}</strong>
        <button class="secondary quiet" type="button" data-reveal-word>揭一个词</button></div>
        ${coachScene(group, escape)}
        <ul class="coach-cues" aria-label="已揭开的关键词">${group.cues.map(cue => `<li hidden>${escape(cue)}</li>`).join('')}</ul>
        <span class="sr-only" role="status"></span></section>`).join('')}
    </div></details>`;
};

window.createMemoryCoach = ({ main, escape, sections, pointsFor, hasBlue, renderBlue, checkSection, readWord, sound }) => {
  const key = 'engineering-cost-memory-coach-v1';
  const original = new Map(sections.map(section => [section.id, section]));
  const memory = window.MEMORY_COACH;
  const blue = window.BLUE_COACH;
  const memoryIds = sections.filter(section => pointsFor(section).length).map(section => section.id);
  const blueIds = sections.filter(hasBlue).map(section => section.id);
  const book = window.StudyProfiles.get(key) ?? { memory: {}, blue: {}, last: null };
  const pointLists = new Map(memoryIds.map(id => [id, pointsFor(original.get(id))]));
  const bear = window.StudyProfiles.name === '马韶涵';
  const pet = { file: bear ? 'buddy-bear' : 'buddy-rabbit', label: bear ? '小熊' : '小兔' };
  let item = null;
  let lane = 'memory';
  let cheering = false;
  let unavailable = false;
  let blueChoice = null;
  let blueShown = false;

  const title = id => original.get(id).heading.map(([text]) => text).join('').trim();
  const chapterTitle = id => original.get(id).chapter.heading.map(([text]) => text).join('').trim();
  const finishedMemory = () => memoryIds.filter(id => book.memory[id]?.finished).length;
  const finishedBlue = () => blueIds.filter(id => book.blue[id]).length;

  function save() {
    try { window.StudyProfiles.set(key, book); }
    catch { unavailable = true; }
  }

  function buddy(text, small = false) {
    return `<div class="coach-buddy ${small ? 'compact' : ''}${cheering ? ' cheering' : ''}">
      <div class="coach-buddy-copy"><strong>${pet.label}陪练</strong><p>${escape(text)}</p></div>
      <img src="assets/${pet.file}.png" alt="${pet.label}毛绒陪练" width="192" height="192">
    </div>`;
  }

  function warning() { return unavailable ? '<p class="practice-storage">当前浏览器未能保存带背进度。</p>' : ''; }

  function open(id, kind = 'memory', continuousReading = false) {
    if (!(kind === 'memory' ? memory[id] : blue[id])) return;
    item = id;
    lane = kind;
    blueChoice = null;
    blueShown = false;
    book.last = { id, kind };
    if (kind === 'memory') {
      const record = book.memory[id] ??= { stage: 'read', index: 0, shown: 0, finished: false };
      if (continuousReading || record.stage === 'done') {
        record.stage = 'read';
        if (record.index >= memory[id].groups.length) record.index = 0;
      }
    }
    save();
  }

  function nextUnread(ids, kind) {
    return ids.find(id => kind === 'memory' ? !book.memory[id]?.finished : !book.blue[id]) ?? ids[0];
  }

  function map() {
    const ids = lane === 'memory' ? memoryIds : blueIds;
    const resume = book.last?.kind === lane && ids.includes(book.last.id) &&
      (lane === 'memory' ? !book.memory[book.last.id]?.finished : !book.blue[book.last.id]);
    const next = resume ? book.last.id : nextUnread(ids, lane);
    const progress = lane === 'memory' ? finishedMemory() : finishedBlue();
    main.innerHTML = `<header class="coach-hero card">
      <div><h1 id="coach-title" tabindex="-1">带背与理解</h1><p>念口诀、点画面、接原文。蓝字用一个小场景说出理由。</p>
      <div class="round-actions"><button class="primary" type="button" data-memory-coach="open" data-id="${next}" data-lane="${lane}">${resume ? '接着上次学' : lane === 'memory' ? '开始跟背' : '开始理解'}</button></div></div>
      ${buddy('先专心学眼前这一小节。')}
    </header>
    <div class="coach-list-head"><div class="tabs" role="group" aria-label="带背与理解类型"><button type="button" data-memory-coach="lane" data-lane="memory" aria-pressed="${lane === 'memory'}">带背 ${memoryIds.length} 节</button><button type="button" data-memory-coach="lane" data-lane="blue" aria-pressed="${lane === 'blue'}">蓝字理解 ${blueIds.length} 节</button></div>
    <span>${progress} / ${ids.length} 节${lane === 'memory' ? '已跟背' : '已对照'}</span></div>
    <div class="coach-grid">${ids.map(id => {
      const done = lane === 'memory' ? book.memory[id]?.finished : book.blue[id];
      return `<button type="button" class="card coach-tile" data-memory-coach="open" data-lane="${lane}" data-id="${id}"><span><strong>${escape(title(id))}</strong><small>${escape(lane === 'memory' ? memory[id].name : chapterTitle(id))}</small></span>${done ? `<span class="coach-done">${lane === 'memory' ? '已跟背' : '已对照'}</span>` : ''}</button>`;
    }).join('')}</div>${warning()}`;
  }

  function top(label) {
    return `<div class="round-nav"><button type="button" class="secondary quiet" data-memory-coach="back">回带背与理解</button></div>
      <span class="tag${lane === 'blue' ? ' blue-tag' : ''}">${escape(label)}</span><h1 id="coach-title" tabindex="-1">${escape(title(item))}</h1>`;
  }

  function cues(group, revealed) {
    return `<ul class="coach-cues" aria-label="速记关键词">${group.cues.map((cue, index) => `<li${index >= revealed ? ' class="covered"' : ''}>${index < revealed ? escape(cue) : '<span aria-label="已遮住的线索">···</span>'}</li>`).join('')}</ul>`;
  }

  function rawPoints(group, id = '') {
    return `<div class="coach-raw" ${id ? `id="${id}"` : ''}><h3>原文</h3>${pointLists.get(item).slice(group.from - 1, group.to).map(point => `<div class="coach-line">${point.html}</div>`).join('')}</div>`;
  }

  function mnemonic(group, index) {
    return `<div class="coach-mnemonic" data-coach-group="${index}">
      <p class="coach-verse"><span>跟读口诀</span>${escape(group.verse)}</p>
      <p class="coach-scene">${escape(group.scene)}</p>
      <div class="coach-anchors" role="group" aria-label="画面里的记忆点">${group.anchors.map(([label], i) => `<button type="button" class="coach-anchor" data-memory-coach="anchor" data-index="${i}" aria-pressed="false">${escape(label)}</button>`).join('')}</div>
      <p class="coach-anchor-clue" role="status"></p>
    </div>`;
  }

  function continuous(lesson, record) {
    const next = memoryIds[memoryIds.indexOf(item) + 1];
    main.innerHTML = `<div class="coach-screen">${top(lesson.name)}<article class="card coach-work">
      ${buddy('先念口诀，再接原文。一组接一组说下去。', true)}
      <div class="coach-continuous-nav"><h2 id="coach-group" tabindex="-1">原文和技巧连着背</h2><button class="secondary" type="button" data-memory-coach="test">试背整节</button></div>
      <div class="coach-continuous">${lesson.groups.map((group, index) => `<section class="coach-pair" aria-labelledby="coach-pair-${index}">
        <h3 id="coach-pair-${index}" tabindex="-1">${escape(group.title)}</h3>
        ${mnemonic(group, index)}<p class="coach-method">${escape(group.method)}</p>${rawPoints(group)}
        <button class="secondary quiet" type="button" data-memory-coach="cover" data-index="${index}">${record.index === index ? '盖住这组再背' : '盖住本组'}</button>
      </section>`).join('')}</div>
      <div class="round-actions"><button class="primary" type="button" data-memory-coach="test">背完了，去自测</button>
        ${next ? `<button class="secondary" type="button" data-memory-coach="open" data-lane="memory" data-id="${next}">继续跟背下一节</button>` : ''}</div>
    </article>${warning()}</div>`;
  }

  function guide() {
    const lesson = memory[item];
    const record = book.memory[item];
    const count = lesson.groups.length;
    if (record.stage === 'read') { continuous(lesson, record); return; }
    if (record.stage === 'done') {
      main.innerHTML = `<div class="coach-screen">${top(lesson.name)}<article class="card coach-complete">
        ${buddy('这节跟完了。现在试试从头说一遍。', true)}
        <h2>整节闭卷试背</h2><p>计入考前达标前，还要合上提示整节背出，并在另一日复背通过。</p>
        <div class="round-actions"><button type="button" class="primary" data-memory-coach="test">去整节闭卷背</button><button type="button" class="secondary" data-memory-coach="restart">重新跟背本节</button></div>
      </article>${warning()}</div>`;
      return;
    }
    const group = lesson.groups[record.index];
    const checking = record.stage === 'check';
    const lastGroup = lesson.groups.every((_, i) => i === record.index || (record.passed?.includes(i) ?? i < record.index));
    const caption = checking ? '对照原文' : '盖住复述';
    const slogan = checking ? '对着原文听听，刚才漏了哪项？' : '卡住了就先揭一个词。';
    main.innerHTML = `<div class="coach-screen">${top(lesson.name)}
      <div class="coach-work-header"><strong>第 ${record.index + 1} / ${count} 组</strong><span>${caption}</span><progress value="${record.index}" max="${count}" aria-label="本节跟背进度"></progress></div>
      <article class="card coach-work">${buddy(slogan, true)}<section class="coach-exercise"><h2 id="coach-group" tabindex="-1">${escape(group.title)}</h2>
        ${checking ? `${mnemonic(group, record.index)}<p class="coach-method">${escape(group.method)}</p>${rawPoints(group, 'coach-original')}`
          : `<p class="coach-instruction">先从画面回想，连着说出这组原文。</p>${coachScene(group, escape, 'coach-cover-scene')}${cues(group, record.shown)}`}
        <div class="round-actions">${checking ? `<button type="button" class="primary" data-memory-coach="advance">${lastGroup ? '这组背出了，准备整节背' : '这组背出了，继续跟背'}</button><button type="button" class="secondary" data-memory-coach="cover">漏了，再背这组</button>`
          : `<button type="button" class="primary" data-memory-coach="check">我背完了，核对原文</button><button type="button" class="secondary" data-memory-coach="hint" ${record.shown >= group.cues.length ? 'disabled' : ''}>只揭一个提示</button>`}<button type="button" class="secondary quiet" data-memory-coach="continuous">回整节连续背</button></div>
      </section></article>${warning()}</div>`;
  }

  function understanding() {
    const lesson = blue[item];
    const index = blueIds.indexOf(item);
    const options = [lesson.correct, lesson.alternative];
    if (index % 2) options.reverse();
    const selected = options[blueChoice];
    main.innerHTML = `<div class="coach-screen">${top('蓝字理解')}<article class="card coach-work blue-coach-work">
      ${buddy('先判断，再用一句话把理由讲给我。', true)}<section class="coach-exercise">
      <p class="blue-coach-scene">${escape(lesson.scene)}</p><h2>${escape(lesson.prompt)}</h2>
      <div class="quiz-options" role="group" aria-label="场景判断">${options.map((option, i) => `<button type="button" class="quiz-option" data-memory-coach="blue-choice" data-index="${i}" aria-pressed="${blueChoice === i}">${escape(option)}</button>`).join('')}</div>
      ${selected ? `<p class="blue-coach-feedback${selected === lesson.correct ? ' right' : ''}" role="status">${selected === lesson.correct ? '选对了。合上眼睛，用自己的话说一句为什么。' : '再想一下，先抓住场景里的条件，再选一次。'}</p>` : ''}
      <details class="coach-blue-source"><summary>对照这一节的蓝色原文</summary><div>${renderBlue(original.get(item))}</div></details>
      ${blueShown ? `<div class="coach-blue-explanation" id="coach-explanation" tabindex="-1"><h3>核对理由</h3><p>${escape(lesson.explain)}</p></div>` : ''}
      <div class="round-actions">${blueShown ? (index + 1 < blueIds.length ? `<button type="button" class="primary" data-memory-coach="open" data-lane="blue" data-id="${blueIds[index + 1]}">去下一个理解点</button>` : '<button type="button" class="primary" data-memory-coach="back">回理解清单</button>')
        : `<button type="button" class="primary" data-memory-coach="understand">${selected ? '核对我的理由' : '看看怎么理解'}</button>`}
      <button type="button" class="secondary" data-memory-coach="raw">查看完整小节</button>
      ${memory[item] ? `<button type="button" class="secondary" data-memory-coach="open" data-lane="memory" data-id="${item}">跟背本节要求</button>` : ''}</div>
    </section></article>${warning()}</div>`;
  }

  function render() {
    if (!item) map();
    else if (lane === 'memory') guide();
    else understanding();
    cheering = false;
  }

  function redraw(selector, atTop = false) {
    const scroll = window.scrollY;
    const open = ['.coach-blue-source', '.coach-cover-scene', '.coach-cover-scene .recall-verse'].filter(key => main.querySelector(key)?.open);
    render();
    if (!atTop) for (const key of open) {
      const details = main.querySelector(key);
      if (details) details.open = true;
    }
    window.scrollTo(0, atTop ? 0 : scroll);
    const focus = main.querySelector(selector);
    focus?.focus({ preventScroll: true });
    if (focus && !atTop) focus.scrollIntoView({ block: 'nearest' });
  }

  main.addEventListener('click', event => {
    const control = event.target.closest('button[data-memory-coach]');
    if (!control) return;
    const { memoryCoach: action, id, lane: kind, index } = control.dataset;
    if (action === 'open') { open(id, kind); sound('page'); redraw('#coach-title', true); return; }
    if (action === 'lane' || action === 'back') {
      if (kind) lane = kind;
      item = null;
      redraw(kind ? `.coach-list-head [data-lane="${kind}"]` : '#coach-title', !kind);
      return;
    }
    if (action === 'test') { checkSection(item); return; }
    if (action === 'raw') { readWord(item); return; }
    if (action === 'anchor') {
      const card = control.closest('.coach-mnemonic');
      const [label, cue] = memory[item].groups[card.dataset.coachGroup].anchors[Number(index)];
      const show = control.getAttribute('aria-pressed') !== 'true';
      for (const button of card.querySelectorAll('.coach-anchor')) button.setAttribute('aria-pressed', String(show && button === control));
      card.querySelector('.coach-anchor-clue').textContent = show ? `${label} · ${cue}` : '';
      return;
    }
    if (action === 'blue-choice') {
      blueChoice = Number(index);
      redraw(`[data-memory-coach="blue-choice"][data-index="${index}"]`);
      return;
    }
    if (action === 'understand') {
      blueShown = true;
      book.blue[item] = true;
      cheering = true;
      save();
      sound('success');
      redraw('#coach-explanation');
      return;
    }
    const record = book.memory[item];
    record.passed ??= Array.from({ length: record.index }, (_, i) => i);
    if (action === 'cover') {
      if (index !== undefined) record.index = Number(index);
      record.stage = 'say'; record.shown = 0; sound('page');
    }
    if (action === 'check') record.stage = 'check';
    if (action === 'hint') record.shown = Math.min(record.shown + 1, memory[item].groups[record.index].cues.length);
    if (action === 'continuous') record.stage = 'read';
    if (action === 'restart') { record.index = 0; record.shown = 0; record.stage = 'read'; record.passed = []; }
    if (action === 'advance') {
      if (!record.passed.includes(record.index)) record.passed.push(record.index);
      const next = memory[item].groups.findIndex((_, i) => !record.passed.includes(i));
      record.stage = next === -1 ? 'done' : 'read';
      if (next !== -1) record.index = next;
      if (record.stage === 'done') record.finished = true;
      cheering = true;
      sound(record.stage === 'done' ? 'success' : 'page');
    }
    save();
    const focus = action === 'advance' ? (record.stage === 'done' ? '#coach-title' : `#coach-pair-${record.index}`)
      : action === 'hint' && record.shown < memory[item].groups[record.index].cues.length ? '[data-memory-coach="hint"]' : '#coach-group';
    redraw(focus, action === 'restart' || record.stage === 'done');
  });

  return { render, open, summary: () => `${finishedMemory()} / ${memoryIds.length} 节已跟背` };
};
