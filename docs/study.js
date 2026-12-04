'use strict';

window.StudyProfiles.ready.then(() => {
const { chapters } = window.WORD_REVIEW;
const slides = window.CALC_SLIDES ?? [];
const main = document.querySelector('main');
const search = document.querySelector('#search-input');
const rail = document.querySelector('#rail');
const menu = document.querySelector('.menu');
const dialog = document.querySelector('#slide-dialog');
const focusKey = `cost-study-focus:${window.StudyProfiles.name}`;
const progressKey = 'engineering-cost-notebook-v1';
const tips = {
  c1s1: '先记三项的关键词：建筑、安装、设备及工器具。再按原文补全名称。',
  c1s2: '先写两类共有的“建设投资＋建设期利息”，再给生产性建设项目总投资补上“铺底流动资金”。',
  c1s3: '先把固定资产投资、流动资产投资各写一列，再单独默写工程造价的五项构成。',
  c2s1: '把原文按“设想、选择、评估、决策”和“设计、施工、竣工验收、投入生产”分两段接着背。',
  c2s2: '先按箭头默写阶段，再遮住表格右列，逐个回想对应的计价文件。',
  c4s2: '从“分项工程”起，按箭头逐级往上默写，最后核对有没有漏掉单位工程或单项工程。',
  c4s3: '先对照“单项工程”和“单位工程”能否独立发挥效益，再按原文背分部和分项的划分依据。',
  c4s4: '先把五个层次排好，再逐个补含义。最后回看“单位工程”和“分项工程”两行。',
  c5s1: '两套划分分开默写。先写各自前面的项目，最后一起检查两套都有的“规费＋税金”。',
  c5s2: '依次想“工资、奖金、津贴、加班、特殊情况”，再回原文补全五项名称。',
  c5s3: '先背四个费用名称，再把原价、运杂、损耗、采购保管按原文顺序默写一遍。',
  c5s4: '先记一个台班按 8h 计算，再按原文列机械台班单价的各项费用。',
  c5s5: '先背三类规费，再展开社会保险费下的五项。',
  c5s8: '看到“其他项目费”，先回想“暂列、计日、总包、暂估”，再补全四个原名。',
  c6s4: '先写“内陆、目的地、装运港”，再分别对照原文括号里的价格名称。',
  c6s5: '先默写 FOB 价、国际运费、运输保险费这三项，再接着背后面的费用。',
  c7s1: '按“土地、项目建设、未来企业生产”三个对象回想完整名称。',
  c8s2: '只遮住“表头结构”这一行，按“编号、项目名称、计量单位”起头，再补后面的组和组内字段。',
  c8s7: '沿“全国统一、行业、地方、企业”的顺序回想四个定额名称。',
};

const tabNames = { all: '全部原文', memory: '背诵内容', blue: '理解内容' };
const viewNames = { practice: '学习训练场', memoryQuest: '零基础闯关', quest: '计算闯关', mastery: '考前背会', coach: '带背与理解', exam: '考前模拟卷', read: '资料原文', recall: '背诵自测', math: '计算练习', search: '搜索原文' };
const partText = parts => parts.map(([text]) => text).join('');
const isVisible = ([text, blue], mode) => text.trim() && (mode === 'all' || blue === (mode === 'blue'));
const chapterName = chapter => partText(chapter.heading).replace(/^[一二三四五六七八]、/, '').replace(/\s*【[^】]*】\s*$/, '').trim();
const sectionName = section => partText(section.heading).replace(/^（[一二三四五六七八]）/, '').trim();
const tableParts = block => block.rows.flatMap(row => row.flatMap(cell => cell.paragraphs.flat()));
const relevant = (block, mode) => {
  if (mode === 'all') return true;
  if (block.kind === 'caption') return false;
  const parts = block.kind === 'table' ? tableParts(block) : block.runs;
  return parts.some(part => isVisible(part, mode));
};

const allSections = chapters.flatMap(chapter => chapter.sections.map(section => ({ ...section, chapter })));
const recallSections = allSections.filter(section => section.blocks.some(block => relevant(block, 'memory')));
const recallIds = new Set(recallSections.map(section => section.id));
let completed = new Set();
try {
  const saved = window.StudyProfiles.get(progressKey);
  if (Array.isArray(saved)) completed = new Set(saved.filter(id => recallIds.has(id)));
} catch { /* Browsers may disable storage for local files. */ }

const drafts = new Map();
const mathDrafts = new Map();
const state = { view: 'practice', chapter: chapters[0].id, filter: 'all', recallChapter: 'all', recall: 0, revealed: false, recallHint: false, slide: 1, mathMode: 'guided', fromQuest: false };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function formatParts(parts, mode = 'all') {
  return parts.filter(([, blue]) => mode === 'all' || blue === (mode === 'blue')).map(([text, blue, bold]) => {
    const plain = escapeHtml(text);
    const formatted = bold ? `<strong>${plain}</strong>` : plain;
    return blue ? `<span class="understand">${formatted}</span>` : formatted;
  }).join('');
}

function formatTable(block, mode) {
  const maxCells = Math.max(...block.rows.map(row => row.length));
  const maxSpan = Math.max(...block.rows.map(row => row.reduce((total, cell) => total + cell.span, 0)));
  const widthClass = maxCells > 7 ? 'table-long' : maxCells > 4 ? 'table-wide' : '';
  const rows = block.rows.map((row, rowIndex) => `<tr>${row.map((cell, cellIndex) => {
    const header = rowIndex === 0 || (block.rows.length === 8 && rowIndex === 4);
    const tag = header ? 'th' : 'td';
    const colSpan = cellIndex === row.length - 1 ? Math.max(cell.span, maxSpan - cell.start) : cell.span;
    const text = cell.paragraphs.map(parts => formatParts(parts, mode)).filter(Boolean).join('\n');
    return `<${tag}${header ? ' scope="col"' : ''}${colSpan > 1 ? ` colspan="${colSpan}"` : ''}>${text}</${tag}>`;
  }).join('')}</tr>`).join('');
  return `<div class="table-wrap ${widthClass}"><div class="scroll-table" tabindex="0" role="region" aria-label="原文表格"><table>${rows}</table></div><p class="table-hint">横向滑动查看完整表格</p></div>`;
}

function formatBlock(block, mode) {
  if (block.kind === 'table') return formatTable(block, mode);
  const text = partText(block.runs);
  const classes = ['raw', block.kind === 'caption' && 'source-caption', text.startsWith('·') && 'list-line'];
  return `<p class="${classes.filter(Boolean).join(' ')}">${formatParts(block.runs, mode)}</p>`;
}

function sectionBody(section, mode) {
  return section.blocks.filter(block => relevant(block, mode)).map(block => formatBlock(block, mode)).join('');
}

function masteryPoints(section, mode = 'memory') {
  const sourceText = parts => partText(parts.filter(([, blue]) => blue === (mode === 'blue')));
  return section.blocks.filter(block => relevant(block, mode)).flatMap(block => {
    if (block.kind !== 'table') return [{ text: sourceText(block.runs), html: formatParts(block.runs, mode) }];
    return block.rows.map(row => {
      const cells = row.map(cell => ({ text: cell.paragraphs.map(sourceText).join('\n'),
        html: cell.paragraphs.map(parts => formatParts(parts, mode)).join('<br>') })).filter(cell => cell.text.trim());
      return { text: cells.map(cell => cell.text).join(' '), html: `<span class="memory-table-row">${cells.map(cell => `<span>${cell.html}</span>`).join('')}</span>` };
    }).filter(point => point.text.trim());
  });
}

function tipFor(section) {
  const guide = window.MEMORY_COACH[section.id];
  if (!guide) return '';
  const tip = tips[section.id] ?? guide.groups[0].method;
  return `<details class="tip"><summary>背诵技巧</summary><p>${escapeHtml(tip)}</p><button type="button" class="secondary quiet" data-view="coach" data-coach-id="${section.id}">跟背本节</button></details>`;
}

function tonalType(section) {
  const memory = section.blocks.some(block => relevant(block, 'memory'));
  const blue = section.blocks.some(block => relevant(block, 'blue'));
  return { memory, blue };
}

function renderNav() {
  for (const button of document.querySelectorAll('.nav-button')) {
    if (button.dataset.view === state.view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  document.querySelector('#breadcrumb').textContent = viewNames[state.view];
  const chapterNav = document.querySelector('#chapter-nav');
  if (!chapterNav.children.length) chapterNav.innerHTML = chapters.map((chapter, index) => `
    <button type="button" class="chapter-button" data-chapter="${chapter.id}">
      <span aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><span>${escapeHtml(chapterName(chapter))}</span>
    </button>`).join('');
  for (const button of chapterNav.children) {
    if (state.view === 'read' && state.chapter === button.dataset.chapter) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
  }
}

function progressCard() {
  return `<section class="card side-card">
    <div class="progress-top"><h3>背诵进度</h3><strong>${completed.size} / ${recallSections.length} 节</strong></div>
    <progress value="${completed.size}" max="${recallSections.length}" aria-label="背诵进度"></progress>
    <p class="progress-note">在自测中对照原文后，标记已背会。</p>
  </section>`;
}

function indexCard(sections) {
  return sections.length ? `<section class="card side-card side-toc"><h3>本章小节</h3><nav class="side-index" aria-label="本章小节">${sections.map(section => `
    <a href="#${section.id}" data-jump="${section.id}">${escapeHtml(sectionName(section))}</a>`).join('')}</nav></section>` : '';
}

function legendCard() {
  return `<section class="card side-card legend" aria-label="原文颜色说明">
    <div><i aria-hidden="true"></i><div><b>背诵</b><p>可用自测回想原文</p></div></div>
    <div><i aria-hidden="true"></i><div><b class="understand">理解</b><p>蓝色内容，理解即可</p></div></div>
  </section>`;
}

function renderRead() {
  const index = chapters.findIndex(chapter => chapter.id === state.chapter);
  const chapter = chapters[index];
  const sections = chapter.sections.filter(section => section.blocks.some(block => relevant(block, state.filter)));
  const written = sections.map(section => {
    const { memory, blue } = tonalType(section);
    return `<section class="source-section${!memory && blue ? ' blue-section' : ''}" id="${section.id}" tabindex="-1">
      <h3>${formatParts(section.heading)}</h3>${sectionBody(section, state.filter)}${memory && state.filter !== 'blue' ? tipFor(section) : ''}
      ${blue && state.filter === 'blue' ? `<button type="button" class="secondary quiet" data-view="coach" data-coach-id="${section.id}" data-coach-lane="blue">看理解线索</button>` : ''}
    </section>`;
  }).join('');
  main.innerHTML = `<section class="hero">
    <canvas aria-hidden="true" width="1080" height="540"></canvas>
    <div class="hero-content">
      <h1>工程造价复习</h1>
      <p>按原文复习。<strong>蓝色内容理解即可。</strong></p>
      <div class="hero-actions">
        <button class="hero-primary" data-view="recall" type="button">开始背诵</button>
        <button class="hero-secondary" data-view="math" type="button">做计算题</button>
      </div>
    </div>
  </section>
  <div class="section-top" id="reading-start" tabindex="-1">
    <div><h2>复习资料</h2><p>按 Word 原文顺序，共 ${chapters.length} 章</p></div>
    <div class="tabs" role="group" aria-label="原文内容筛选">${Object.entries(tabNames).map(([value, name]) => `<button type="button" data-filter="${value}" aria-pressed="${state.filter === value}">${name}</button>`).join('')}</div>
  </div>
  <div class="layout">
    <article class="card paper">
      <header class="paper-head"><span class="tag">第 ${index + 1} 章</span><h2>${formatParts(chapter.heading)}</h2></header>
      ${written || `<p class="empty">本章没有${tabNames[state.filter]}。<br><button class="secondary" data-filter="all" type="button">查看本章全部原文</button></p>`}
      <div class="pager">
        <button class="secondary" type="button" ${index ? `data-chapter="${chapters[index - 1].id}"` : 'disabled'}>上一章</button>
        <button class="secondary" type="button" ${index + 1 < chapters.length ? `data-chapter="${chapters[index + 1].id}"` : 'disabled'}>下一章</button>
      </div>
    </article>
    <aside class="side-stack" aria-label="复习状态">${progressCard()}${legendCard()}${indexCard(sections)}</aside>
  </div>`;
  drawBlueprint(main.querySelector('canvas'));
}

function currentRecall() {
  return recallSections.filter(section => state.recallChapter === 'all' || state.recallChapter === section.chapter.id);
}

function renderRecall() {
  const items = currentRecall();
  const section = items[state.recall];
  const options = chapters.map(chapter => `<option value="${chapter.id}" ${state.recallChapter === chapter.id ? 'selected' : ''}>${escapeHtml(chapterName(chapter))}</option>`).join('');
  const done = section && completed.has(section.id);
  main.innerHTML = `<header class="page-title"><h1>背诵自测</h1><p>先凭记忆复述，再展开原文核对。</p></header>
    <div class="layout">
      <article class="card paper">
        <div class="exercise-controls">
          <label for="recall-chapter">复习范围 <select id="recall-chapter"><option value="all">全部章节</option>${options}</select></label>
          ${section ? `<span class="tag">${state.recall + 1} / ${items.length} 节</span>` : ''}
        </div>
        ${section ? `<div class="question source-section">
          <span class="tag">${escapeHtml(chapterName(section.chapter))}</span>
          <h2 tabindex="-1" id="recall-question">${escapeHtml(partText(section.heading))}</h2>
          <label class="sr-only" for="recall-draft">默写区</label>
          <textarea id="recall-draft" spellcheck="false" placeholder="可在这里默写，也可以直接口述。">${escapeHtml(drafts.get(section.id) ?? '')}</textarea>
          ${!state.revealed ? window.renderStudyHints(section.id, escapeHtml) : ''}
          <div class="recall-actions">
            <button class="primary" type="button" data-action="reveal" aria-expanded="${state.revealed}" aria-controls="recall-answer">${state.revealed ? '收起原文' : '查看原文'}</button>
            ${state.revealed ? (state.recallHint ? '<button class="secondary" type="button" data-action="recall-retry">收起提示再测</button>'
              : `<button class="secondary" type="button" data-action="mark">${done ? '取消已背会' : '标记已背会'}</button>`) : ''}
            ${done ? '<span class="marked" role="status">已背会</span>' : ''}
          </div>
          <div class="answer" id="recall-answer" ${state.revealed ? '' : 'hidden'}>${state.revealed ? `<h3>原文背诵内容</h3>${sectionBody(section, 'memory')}` : ''}</div>
          <button class="result source-shortcut" type="button" data-view="coach" data-coach-id="${section.id}" data-coach-continuous>跟着技巧连背本节</button>
          <button class="result source-shortcut" data-result="${section.id}" type="button">在资料原文中查看这一节</button>
        </div>
        <div class="pager">
          <button class="secondary" type="button" data-action="prev-recall" ${state.recall === 0 ? 'disabled' : ''}>上一节</button>
          <button class="secondary" type="button" data-action="next-recall" ${state.recall + 1 === items.length ? 'disabled' : ''}>下一节</button>
        </div>` : `<p class="empty">本章是理解内容。<br><button class="secondary" data-chapter="${state.recallChapter}" type="button">查看本章原文</button></p>`}
      </article>
      <aside class="side-stack" aria-label="背诵状态">${progressCard()}${legendCard()}</aside>
    </div>`;
}

const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
function renderSearch() {
  const query = search.value.trim();
  const needle = normalize(query);
  const matches = needle ? allSections.flatMap(section => {
    const heading = partText(section.heading);
    const chapter = partText(section.chapter.heading);
    const lines = section.blocks.flatMap(block => block.kind === 'table'
      ? block.rows.map(row => row.map(cell => cell.paragraphs.map(partText).join(' ')).join(' '))
      : partText(block.runs));
    const hit = [heading, chapter, ...lines].find(line => normalize(line).includes(needle));
    return hit === undefined ? [] : [{ section, hit }];
  }) : [];
  main.innerHTML = `<header class="page-title"><h1>搜索原文</h1><p>${query ? `找到 ${matches.length} 节` : '输入 Word 原文里的关键词。'}</p></header>
  <div class="card paper">${matches.length ? `<div class="result-list">${matches.map(({ section, hit }) => `<button class="result" data-result="${section.id}" type="button">
    <strong>${escapeHtml(partText(section.heading))}</strong><small>${escapeHtml(chapterName(section.chapter))}</small><p>${escapeHtml(hit)}</p>
  </button>`).join('')}</div>` : '<p class="empty">没有匹配的小节。</p>'}</div>`;
}

function formatSlideRuns(runs) {
  return runs.map(([text, position]) => {
    const contents = escapeHtml(text);
    if (position === 'sup') return `<sup>${contents}</sup>`;
    if (position === 'sub') return `<sub>${contents}</sub>`;
    return contents;
  }).join('');
}

function formatSlideBlocks(blocks) {
  return blocks.map(block => {
    if (block.kind === 'image') return `<img class="inline-graphic" src="${block.file}" alt="${escapeHtml(block.alt)}">`;
    if (block.kind === 'heading') return `<h3>${formatSlideRuns(block.text)}</h3>`;
    if (block.kind === 'table') return `<div class="table-wrap ${block.rows[0]?.length > 6 ? 'table-long' : ''}"><div class="scroll-table" tabindex="0" role="region" aria-label="课件原表"><table>${block.rows.map((row, index) => `<tr>${row.map(cell => {
      const tag = index ? 'td' : 'th';
      return `<${tag}${cell.cols > 1 ? ` colspan="${cell.cols}"` : ''}${cell.rows > 1 ? ` rowspan="${cell.rows}"` : ''}>${cell.text.map(formatSlideRuns).join('\n')}</${tag}>`;
    }).join('')}</tr>`).join('')}</table></div><p class="table-hint">横向滑动查看完整表格</p></div>`;
    return `<p class="raw">${formatSlideRuns(block.text)}</p>`;
  }).join('');
}

function slideBody(slide, reveal = false) {
  const { blocks, answer } = slide;
  return `<div class="slide-body">${formatSlideBlocks(blocks)}${answer?.length ? `<details${reveal ? ' open' : ''}><summary>查看课件原解</summary>${formatSlideBlocks(answer)}</details>` : ''}</div>`;
}

const auditedPage = slideIndex => slideIndex === 8 ? 8 : slideIndex + 1;
const examExample = slideIndex => window.renderCalcExamExample(auditedPage(slideIndex), escapeHtml);

function auditedSolution(slideIndex) {
  const audit = window.CALC_AUDIT[auditedPage(slideIndex)];
  const { blocks, answer } = slides[slideIndex];
  return `<p class="calc-audit-recap">${escapeHtml(audit.recap)}</p>${examExample(slideIndex)}<details class="calc-audit-source"><summary>查看课件原解</summary>${formatSlideBlocks(answer.length ? answer : blocks)}</details>`;
}

function calculationAudit(slideIndex) {
  const audit = window.CALC_AUDIT[auditedPage(slideIndex)];
  return `<section id="calc-audit-current" class="calc-audit-current" aria-label="按题干核对" tabindex="-1">
    <strong>${escapeHtml(audit.status)}</strong><p>${escapeHtml(audit.rule)}</p>
    <details><summary>查看按题干核算的结果</summary><p>${escapeHtml(audit.recap)}</p></details>
  </section>`;
}

function calculationAuditOverview() {
  const articles = Object.entries(window.CALC_AUDIT);
  return `<details class="calc-audit-overview"><summary>全部计算题审查（${articles.length} 题）</summary><div class="calc-audit-list">${articles.map(([page, audit]) => `<button class="secondary" type="button" data-slide="${Number(page) - 1}"><span>${escapeHtml(slides[Number(page) - 1].title)}</span><small>第 ${page}${page === '8' ? '–9' : ''} 页 · ${escapeHtml(audit.status)}</small></button>`).join('')}</div></details>`;
}

function principleBody(slideIndex) {
  const page = auditedPage(slideIndex);
  const lesson = window.CALC_PRINCIPLES[page];
  if (!lesson) return '';
  return `<section class="principle-panel" aria-labelledby="principle-title">
    <div class="principle-intro"><h2 id="principle-title" tabindex="-1">${escapeHtml(lesson.title)}</h2><p>${escapeHtml(lesson.idea)}</p></div>
    <ol class="principle-list">${lesson.steps.map(({ name, expression, why, fromQuestion }, index) => `<li class="principle-card" id="principle-step-${index}" tabindex="-1">
      <h3>${escapeHtml(name)}</h3><p class="principle-expression">${escapeHtml(expression)}</p>
      <p>${escapeHtml(why)}</p><p class="principle-example"><strong>代入原题</strong>${escapeHtml(fromQuestion)}</p>
    </li>`).join('')}</ol>
    <div class="round-actions"><button type="button" class="primary" data-action="math-guided" data-math-work>回到老师带做</button><button type="button" class="secondary" data-action="math-original" data-math-work>打开课件原题</button></div>
  </section>`;
}

function renderMath() {
  if (!slides.length) {
    main.innerHTML = `<header class="page-title"><h1>计算练习</h1></header><a class="primary" href="assets/calculation-source.pptx">打开计算题原课件</a>`;
    return;
  }
  const slide = slides[state.slide];
  const original = state.mathMode === 'original';
  const guided = state.mathMode === 'guided';
  main.innerHTML = `<header class="page-title"><h1>计算练习</h1><p>工程估价A-计算题 · 共 ${slides.length} 页</p></header>
    <div class="math-modes"><div class="tabs math-tabs" role="group" aria-label="计算学习方式">
      <button type="button" data-action="math-original" aria-pressed="${original}">课件原题</button><button type="button" data-action="math-principles" aria-pressed="${state.mathMode === 'principles'}">公式原理</button><button type="button" data-action="math-guided" aria-pressed="${guided}">老师带做</button>
    </div>${state.fromQuest ? '<button type="button" class="secondary quiet" data-view="quest">回到当前闯关</button>' : '<button type="button" class="secondary quiet" data-view="quest">进入计算闯关</button>'}</div>
    ${calculationAuditOverview()}
    <div class="layout math-layout">
      <article class="card slide-paper">
        <div class="slide-controls"><span class="slide-page">课件第 ${state.slide + 1} / ${slides.length} 页</span>
          <div><button type="button" class="secondary" data-action="prev-slide" ${state.slide ? '' : 'disabled'}>上一页</button>
          <button type="button" class="secondary" data-action="next-slide" ${state.slide + 1 < slides.length ? '' : 'disabled'}>下一页</button>
          ${original ? '<button type="button" class="secondary" data-action="zoom-slide">放大</button>' : ''}</div>
        </div>
        ${calculationAudit(state.slide)}
        <div class="slide-stage${original ? '' : ' guided-stage'}" id="math-page-content" tabindex="-1">${original ? slideBody(slide) : guided ? tutor.render(state.slide) : principleBody(state.slide)}</div>
        ${original && state.slide !== 8 ? `<label class="math-scratch" for="math-draft">独立演算<textarea id="math-draft" spellcheck="false" maxlength="3000" rows="3" placeholder="写下计算基数、步骤和结果">${escapeHtml(mathDrafts.get(state.slide) ?? '')}</textarea></label>` : ''}
        ${examExample(state.slide)}
        ${tutor.renderFollowup(state.slide)}
        <p class="slide-ref">${original && state.slide === 7 ? '<button type="button" class="secondary" data-slide="8">查看下一页原解</button> ' : ''}<a href="assets/calculation-source.pptx" download="工程估价A-计算题.pptx">下载计算题原课件</a></p>
      </article>
      <aside class="side-stack"><section class="card side-card"><h3>课件目录</h3><nav class="slide-list" aria-label="课件目录">${slides.map((item, index) => `
        <button type="button" data-slide="${index}" ${state.slide === index ? 'aria-current="true"' : ''}><span class="slide-number">${String(index + 1).padStart(2, '0')}</span><span>${escapeHtml(item.title)}</span></button>`).join('')}</nav></section></aside>
    </div>`;
}

function drawBlueprint(canvas, marks = []) {
  const g = canvas.getContext('2d');
  g.scale(2, 2);
  g.lineWidth = 1;
  const line = (points, color, fill) => {
    g.beginPath();
    points.forEach(([x, y], index) => index ? g.lineTo(x, y) : g.moveTo(x, y));
    if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
    g.strokeStyle = color;
    g.stroke();
  };
  const grad = g.createLinearGradient(0, 0, 540, 0);
  grad.addColorStop(0, '#d9c6ff00');
  grad.addColorStop(.5, '#d9c6ff40');
  grad.addColorStop(1, '#d9c6ff16');
  for (let x = 32; x < 550; x += 20) line([[x, 0], [x, 270]], grad);
  for (let y = 10; y < 280; y += 20) line([[0, y], [540, y]], grad);
  const iso = (x, y, z = 0) => [278 + (x - y) * 2.04, 187 + (x + y) * .90 - z];
  const face = (points, fill, ink = '#dac5ff') => line(points.map(coords => iso(...coords)), ink, fill);
  const base = [[-62, -43], [73, -43], [73, 51], [-62, 51]];
  face(base, '#9b70ed23', '#d0b0ff85');
  face([[-61, 51], [73, 51], [73, 51, -8], [-61, 51, -8]], '#a394f141', '#d9c2ff85');
  face([[73, -43], [73, 51], [73, 51, -8], [73, -43, -8]], '#3a168c6a', '#d9c2ff85');
  function tower(x, y, w, depth, h, main, shaded, top) {
    face([[x, y + depth], [x + w, y + depth], [x + w, y + depth, h], [x, y + depth, h]], main);
    face([[x + w, y], [x + w, y + depth], [x + w, y + depth, h], [x + w, y, h]], shaded);
    face([[x, y, h], [x + w, y, h], [x + w, y + depth, h], [x, y + depth, h]], top);
    for (let floor = 11; floor < h - 4; floor += 12) {
      face([[x, y + depth, floor], [x + w, y + depth, floor], [x + w, y, floor]], null, '#e1caff8c');
    }
    for (let i = 6; i < w; i += 7) face([[x + i, y + depth], [x + i, y + depth, h]], null, '#e9d0ff60');
    for (let i = 6; i < depth; i += 7) face([[x + w, y + i], [x + w, y + i, h]], null, '#e9d0ff5c');
  }
  const darkTowers = [
    ['#e49adf', '#9e5ad7', '#f4bef7'], ['#a180f5', '#6946d0', '#c5aaff'],
    ['#c197fb', '#865ce6', '#dac2ff'], ['#a981ff', '#6e4cd5', '#cfaaff'],
    ['#7254d9dc', '#522cbbdd', '#a98af7'],
  ];
  const colors = index => marks[index]
    ? marks[index].correct ? ['#76dcd3', '#409cad', '#d2fff1'] : ['#f3ad7f', '#c87473', '#ffe0b7']
    : darkTowers[index];
  g.lineJoin = 'round';
  tower(22, -38, 29, 27, 67, ...colors(4));
  tower(-34, -15, 36, 35, 52, ...colors(1));
  tower(11, -10, 32, 31, 110, ...colors(2));
  tower(43, 6, 21, 26, 33, ...colors(3));
  tower(-34, 25, 23, 16, 21, ...colors(0));
  g.setLineDash([4, 4]);
  line([[130, 142], [130, 92], [197, 92]], '#dbbaff99');
  line([[364, 106], [425, 73], [465, 73]], '#dbbaff99');
  line([[367, 214], [409, 236], [475, 236]], '#dbbaff99');
  g.setLineDash([]);
  for (const [x, y] of [[129, 142], [465, 73], [475, 236], [197, 92]]) {
    g.fillStyle = '#eec8ff'; g.fillRect(x - 2, y - 2, 4, 4);
  }
  for (const [x, y] of [[89, 53], [429, 150], [355, 34], [175, 219]]) {
    line([[x - 5, y], [x + 5, y]], '#efd9ff9c');
    line([[x, y - 5], [x, y + 5]], '#efd9ff9c');
  }
}

function render() {
  renderNav();
  ({ practice: practice.render, memoryQuest: memoryQuest.render, quest: quest.render, mastery: mastery.render, coach: coach.render, exam: exam.render, read: renderRead, recall: renderRecall, math: renderMath, search: renderSearch })[state.view]();
}

function closeMenu() {
  rail.classList.remove('open');
  document.body.classList.remove('menu-lock');
  document.querySelector('#rail-scrim').hidden = true;
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', '打开章节导航');
}

const studyFocused = () => document.body.classList.contains('study-focus');

function setStudyFocus(active) {
  if (rail.classList.contains('open')) closeMenu();
  document.body.classList.toggle('study-focus', active);
  const label = active ? '退出专注' : '专注模式';
  for (const button of document.querySelectorAll('[data-study-focus]')) {
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', label);
    button.title = label;
    button.querySelector('.focus-text').textContent = label;
  }
  try { sessionStorage.setItem(focusKey, active ? 'on' : 'off'); } catch { /* The toggle works until the page is closed. */ }
}

function goTo(view) {
  state.view = view;
  search.value = '';
  state.revealed = false;
  closeMenu();
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

function jumpTo(id) {
  const target = document.getElementById(id);
  target?.scrollIntoView({ block: 'start' });
  target?.focus({ preventScroll: true });
}

function openSection(id) {
  const section = allSections.find(item => item.id === id);
  state.chapter = section.chapter.id;
  state.filter = 'all';
  goTo('read');
  jumpTo(id);
}

function openSlideAnswer(index) {
  state.slide = index;
  state.mathMode = 'original';
  state.fromQuest = false;
  goTo('math');
  const answer = main.querySelector('.slide-stage details');
  if (answer) {
    answer.open = true;
    answer.scrollIntoView({ block: 'start' });
    answer.querySelector('summary').focus({ preventScroll: true });
  }
}

function solveOriginal(index) {
  state.slide = index;
  state.mathMode = 'original';
  renderMath();
  main.querySelector('.slide-stage')?.scrollIntoView({ block: 'start' });
}

function openQuestGuide(index, mode = 'guided') {
  state.slide = index;
  state.mathMode = mode;
  state.fromQuest = true;
  goTo('math');
}

function storeCompletion() {
  try { window.StudyProfiles.set(progressKey, [...completed]); }
  catch { document.querySelector('.rail-footer').textContent = '当前浏览器无法保存进度'; }
}

document.addEventListener('click', event => {
  const control = event.target.closest('button, a[data-jump]');
  if (!control) return;
  if (control.hasAttribute('data-study-focus')) { setStudyFocus(!studyFocused()); return; }
  const { view, chapter, filter, jump, result, action, slide } = control.dataset;
  if (view) {
    if (view === 'coach' && control.dataset.coachId) coach.open(control.dataset.coachId, control.dataset.coachLane, control.hasAttribute('data-coach-continuous'));
    if (view === 'memoryQuest' && control.dataset.memorySection) memoryQuest.openSection(control.dataset.memorySection);
    if (view === 'math') {
      state.fromQuest = false;
      if (control.hasAttribute('data-open-tutor')) state.mathMode = 'guided';
    }
    goTo(view); return;
  }
  if (chapter) {
    state.chapter = chapter;
    if (state.view !== 'read') state.filter = 'all';
    goTo('read'); jumpTo('reading-start'); return;
  }
  if (jump) { event.preventDefault(); jumpTo(jump); return; }
  if (filter) { state.filter = filter; renderRead(); main.querySelector(`.tabs [data-filter="${filter}"]`)?.focus({ preventScroll: true }); return; }
  if (result) { openSection(result); return; }
  if (slide !== undefined) {
    const fromAudit = control.closest('.calc-audit-overview');
    state.slide = Number(slide);
    renderMath();
    if (fromAudit) jumpTo('calc-audit-current');
    else {
      main.querySelector('.slide-stage').scrollIntoView({ block: 'nearest' });
      main.querySelector(`.slide-list [data-slide="${slide}"]`)?.focus({ preventScroll: true });
    }
    return;
  }
  if (action === 'reveal' || action === 'mark' || action === 'recall-retry') {
    if (action === 'reveal') {
      if (main.querySelector('.recall-hints[open]')) state.recallHint = true;
      state.revealed = !state.revealed;
      if (state.revealed) sound('page');
    } else if (action === 'recall-retry') {
      state.revealed = false;
      state.recallHint = false;
      drafts.delete(currentRecall()[state.recall].id);
    }
    else {
      const { id } = currentRecall()[state.recall];
      if (completed.has(id)) completed.delete(id);
      else completed.add(id);
      storeCompletion();
    }
    renderRecall();
    main.querySelector(action === 'recall-retry' ? '#recall-draft' : `[data-action="${action}"]`)?.focus({ preventScroll: true });
  }
  if (action === 'prev-recall' || action === 'next-recall') {
    state.recall += action === 'next-recall' ? 1 : -1;
    state.revealed = false;
    state.recallHint = false;
    sound('page');
    renderRecall(); jumpTo('recall-question');
  }
  if (action === 'prev-slide' || action === 'next-slide') {
    state.slide += action === 'next-slide' ? 1 : -1;
    renderMath();
    main.querySelector(`[data-action="${action}"]:not(:disabled), [data-action="zoom-slide"]`)?.focus({ preventScroll: true });
  }
  if (action === 'math-followup') {
    const followup = main.querySelector('#math-followup');
    if (followup) {
      followup.open = true;
      followup.scrollIntoView({ block: 'start' });
      followup.querySelector('summary').focus({ preventScroll: true });
    }
  }
  if (action === 'math-original' || action === 'math-guided' || action === 'math-principles') {
    state.mathMode = action.slice('math-'.length);
    renderMath();
    if (control.dataset.formulaStep !== undefined) jumpTo(`principle-step-${control.dataset.formulaStep}`);
    else if (control.hasAttribute('data-math-work')) jumpTo(state.mathMode === 'guided' ? 'tutor-step-title' : 'math-page-content');
    else main.querySelector(`.math-tabs [data-action="${action}"]`)?.focus({ preventScroll: true });
  }
  if (action === 'zoom-slide') {
    const reveal = main.querySelector('.slide-stage details')?.open ?? false;
    document.querySelector('#slide-full').innerHTML = slideBody(slides[state.slide], reveal);
    dialog.showModal();
  }
  if (action === 'close-slide') dialog.close();
});

menu.addEventListener('click', () => {
  if (rail.classList.contains('open')) { closeMenu(); return; }
  rail.classList.add('open');
  document.body.classList.add('menu-lock');
  document.querySelector('#rail-scrim').hidden = false;
  menu.setAttribute('aria-expanded', 'true');
  menu.setAttribute('aria-label', '收起章节导航');
});

document.querySelector('#rail-scrim').addEventListener('click', () => { closeMenu(); menu.focus(); });
matchMedia('(max-width: 690px)').addEventListener('change', closeMenu);

main.addEventListener('toggle', event => {
  if (!event.target.matches('.recall-hints[open]')) return;
  if (state.view === 'mastery') mastery.noteHint();
  if (state.view === 'recall') state.recallHint = true;
}, true);

main.addEventListener('click', event => {
  const button = event.target.closest('[data-reveal-word]');
  if (!button) return;
  const group = button.closest('.recall-hint-group');
  const word = group.querySelector('li[hidden]');
  if (!word) return;
  word.hidden = false;
  group.querySelector('[role="status"]').textContent = `提示词 ${word.textContent}`;
  if (!group.querySelector('li[hidden]')) { button.textContent = '已揭完'; button.disabled = true; }
});

main.addEventListener('input', event => {
  if (event.target.id === 'recall-draft') drafts.set(currentRecall()[state.recall].id, event.target.value);
  if (event.target.id === 'math-draft') mathDrafts.set(state.slide, event.target.value);
});

main.addEventListener('change', event => {
  if (event.target.id !== 'recall-chapter') return;
  state.recallChapter = event.target.value;
  state.recall = 0;
  state.revealed = false;
  state.recallHint = false;
  renderRecall();
  main.querySelector('#recall-chapter').focus({ preventScroll: true });
});

function searchText() {
  const updateNav = state.view !== 'search';
  if (!search.value.trim() && !updateNav) { state.view = 'read'; render(); return; }
  if (!search.value.trim()) return;
  state.view = 'search';
  if (updateNav) { closeMenu(); renderNav(); window.scrollTo(0, 0); }
  renderSearch();
}

search.addEventListener('input', searchText);
document.querySelector('#search-form').addEventListener('submit', event => { event.preventDefault(); searchText(); });
dialog.addEventListener('close', () => { document.querySelector('#slide-full').replaceChildren(); });
document.addEventListener('keydown', event => {
  if (event.isComposing || document.querySelector('dialog[open]')) return;
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !studyFocused() && !event.target.matches('input, textarea, select, [contenteditable]')) {
    event.preventDefault(); search.focus();
  }
  if (event.key === 'Escape' && rail.classList.contains('open')) { closeMenu(); menu.focus(); }
  else if (event.key === 'Escape' && studyFocused()) { setStudyFocus(false); document.querySelector('#study-focus-toggle').focus({ preventScroll: true }); }
});

const practice = window.createStudyPractice({
  main, escape: escapeHtml, drawBlueprint, readWord: openSection, readSlide: openSlideAnswer,
  slideQuestion: index => formatSlideBlocks(slides[index].blocks),
  slideSolution: auditedSolution,
  homeSummaries: () => ({ mastery: mastery.summary(), quest: quest.summary(), coach: coach.summary(), memoryQuest: memoryQuest.summary() }),
});

const playStudySound = window.createStudySound();
const sound = effect => { if (!studyFocused()) playStudySound(effect); };

const exam = window.createStudyExam({
  main, escape: escapeHtml, slideQuestion: index => formatSlideBlocks(slides[index].blocks),
  slideSolution: auditedSolution,
  wordAnswer: id => sectionBody(allSections.find(section => section.id === id), 'memory'),
});

const mastery = window.createStudyMastery({
  main, escape: escapeHtml, sections: recallSections, chapters, pointList: masteryPoints, renderTip: tipFor, readWord: openSection, sound,
});

const tutor = window.createStudyTutor({
  main, escape: escapeHtml, originalBlocks: index => formatSlideBlocks(slides[index].blocks), showOriginal: solveOriginal, sound,
});

const quest = window.createCalculationQuest({
  main, escape: escapeHtml, slides, original: index => formatSlideBlocks(slides[index].blocks), showGuide: openQuestGuide, examExample, sound,
});

const coach = window.createMemoryCoach({
  main, escape: escapeHtml, sections: allSections, pointsFor: masteryPoints,
  hasBlue: section => section.blocks.some(block => relevant(block, 'blue')),
  renderBlue: section => sectionBody(section, 'blue'), readWord: openSection, sound,
  checkSection: id => { goTo('mastery'); mastery.start(id, true); },
});

const memoryQuest = window.createMemoryQuest({
  main, escape: escapeHtml, sections: allSections, pointsFor: masteryPoints,
  chapterName, sectionName, renderBlue: section => sectionBody(section, 'blue'), sound,
});

try { setStudyFocus(sessionStorage.getItem(focusKey) === 'on'); }
catch { setStudyFocus(false); }
render();
});
