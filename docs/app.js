'use strict';

const content = document.querySelector('#content');
const search = document.querySelector('#search');
const searchClear = document.querySelector('#search-clear');
const dialog = document.querySelector('#image-dialog');
const imageList = notes.flatMap(note => note.images.map(number => ({number, note}))).sort((a, b) => a.number - b.number);
const types = ['全部', '背诵', '理解', '计算', '待熟悉'];
const pageNames = {race:'学习桌', mastery:'掌握清单', focus:'专注练习', study:'知识卡', quiz:'章内自测', exercises:'教师习题', mock:'模拟卷', audit:'资料审计', sources:'原图索引', transfer:'数据迁移'};
const exerciseChapters = [2, 4, 5, 6];

let mastered = new Set();

let filter = '全部';
let chapter = 0;
let view = 'study';
let quizChapter = 0;
let quizIndex = 0;
let quizTrack = 'recitation';
let exerciseChapter = 0;
let exerciseId = exercises[0].id;
let completedExercises = new Set();
let imageIndex = 0;
let previousHash = null;

function escape(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[character]);
}

function asset(number) {
  return 'images/' + String(number).padStart(2, '0') + '.png';
}

function imageName(number) {
  return '1 (' + number + ').png';
}

function imageButtons(numbers) {
  return '<div class="image-buttons">' + numbers.map(number =>
    '<button class="button" data-image="' + number + '" type="button" aria-label="查看原图 ' + escape(imageName(number)) + '">图 ' + number + '</button>'
  ).join('') + '</div>';
}

function badge(type) {
  return '<span class="tag" data-type="' + escape(type) + '">' + escape(type) + '</span>';
}

function header(title, description) {
  return '<div class="section-header"><h2>' + escape(title) + '</h2><p>' + escape(description) + '</p></div>';
}

function table(rows) {
  return '<div class="table-wrap" tabindex="0" role="region" aria-label="对照表"><table><thead><tr>' +
    rows[0].split('|').map(cell => '<th scope="col">' + escape(cell) + '</th>').join('') +
    '</tr></thead><tbody>' + rows.slice(1).map(row => '<tr>' + row.split('|').map(cell =>
      '<td>' + escape(cell) + '</td>'
    ).join('') + '</tr>').join('') + '</tbody></table></div>';
}

function masteryButton(note) {
  const done = mastered.has(note.id);
  return '<button class="button" data-master="' + note.id + '" aria-pressed="' + done + '" type="button">' +
    (done ? '已标熟悉' : '标记熟悉') + '</button>';
}

function updateProgress() {
  document.querySelector('#progress-text').textContent = mastered.size + ' / ' + notes.length;
  const meter = document.querySelector('#progress');
  meter.max = notes.length;
  meter.value = mastered.size;
}

function noteCard(note, open) {
  return '<details class="card" id="card-' + note.id + '"' + (open ? ' open' : '') + '>' +
    '<summary>' + badge(note.type) + '<span class="card-title">' + escape(note.title) + '</span></summary>' +
    '<div class="card-body"><ul>' + note.lines.map(line => '<li>' + escape(line) + '</li>').join('') + '</ul>' +
    (note.table ? table(note.table) : '') + (note.images.length ? imageButtons(note.images) : '') +
    '<p class="card-meta">对应资料 · ' + escape(note.source) + '</p><div class="card-actions">' +
    masteryButton(note) + '<a class="button" href="#quiz-' + note.id + '">自测这张卡</a></div></div></details>';
}

function chapterFilters(attribute, active) {
  const options = [{id:0,title:'全部章节'}, ...chapters.map(ch => ({id:ch.id,title:'第 ' + ch.id + ' 章'}))];
  return '<div class="filters">' + options.map(option =>
    '<button class="pill" ' + attribute + '="' + option.id + '" type="button" aria-pressed="' +
    (active === option.id) + '">' + escape(option.title) + '</button>'
  ).join('') + '</div>';
}

function normalizeSearch(value) {
  return value.normalize('NFKC').toLowerCase().trim();
}

function renderSearch() {
  const query = normalizeSearch(search.value);
  const terms = query.split(/\s+/);
  const matches = fields => {
    const corpus = normalizeSearch(fields.join(' '));
    return terms.every(term => corpus.includes(term));
  };
  const number = query.match(/^(?:原图\s*|图\s*|0*)(\d+)$|^1\s*\((\d+)\)(?:\.png)?$/);
  const imageNumber = number && (!/^\d+$/.test(query) || Number(query) <= imageList.length) ?
    Number(number[1] || number[2]) : null;
  const foundNotes = notes.filter(note => imageNumber === null ?
    matches([note.title, note.type, note.source, note.q, note.a, ...note.lines, ...(note.table || [])]) :
    note.images.includes(imageNumber));
  const foundExercises = exercises.filter(item => {
    const original = originalTeacherExercises[item.id];
    return imageNumber === null && matches([item.title, 'PPT 第 ' + item.slide + ' 页',
      ...originalSearchText(original.question), ...originalSearchText(original.solution), item.caution]);
  });
  const foundImages = imageList.filter(({number, note}) =>
    imageNumber === null ? matches([imageName(number), note.title]) : number === imageNumber);

  const groups = [
    ['知识卡', foundNotes.map(note => searchLink('#note-' + note.id, note.title, '第 ' + note.ch + ' 章 · ' + note.type))],
    ['教师习题', foundExercises.map(item => searchLink('#exercise-' + item.id, item.title, 'PPT 第 ' + item.slide + ' 页'))],
    ['原图', foundImages.map(({number, note}) => '<button class="search-item" type="button" data-image="' + number + '">' +
      '<strong>图 ' + number + '</strong><small>' + escape(note.title) + '</small></button>')]
  ];
  const total = foundNotes.length + foundExercises.length + foundImages.length;
  const results = groups.filter(([, items]) => items.length).map(([label, items]) =>
    '<section class="search-group"><h3 class="chapter-heading">' + label + ' <small>' + items.length + '</small></h3>' +
    '<div class="search-list">' + items.join('') + '</div></section>'
  ).join('');
  content.innerHTML = header('搜索结果', '“' + search.value.trim() + '” · ' + total + ' 条结果') +
    (results || '<div class="empty">未找到相关资料。可以试试关键词、公式里的术语或图号，例如「预备费」或「图 25」。</div>');
}

function searchLink(href, title, meta) {
  return '<a class="search-item" href="' + href + '"><strong>' + escape(title) + '</strong><small>' + escape(meta) + '</small></a>';
}

function renderStudy(openId) {
  const activeChapter = chapters.find(ch => ch.id === chapter);
  const matches = notes.filter(note => (!chapter || note.ch === chapter)
    && (filter === '全部' || (filter === '待熟悉' ? !mastered.has(note.id) : note.type === filter)));
  const groups = chapters.map(ch => {
    const cards = matches.filter(note => note.ch === ch.id);
    if (!cards.length) return '';
    return '<section class="chapter-section"><h3 class="chapter-heading">第 ' + ch.id + ' 章 · ' +
      escape(ch.title) + ' <small>' + cards.length + ' 张</small></h3>' +
      cards.map(note => noteCard(note, note.id === openId)).join('') + '</section>';
  }).join('');
  const chapterLinks = ['<a class="pill" href="#study"' + (!chapter ? ' aria-current="page"' : '') + '>全部章节</a>', ...chapters.map(ch =>
    '<a class="pill" href="#chapter-' + ch.id + '"' + (chapter === ch.id ? ' aria-current="page"' : '') +
    ' title="' + escape(ch.title) + '">第 ' + ch.id + ' 章</a>')].join('');
  const drillLinks = activeChapter ? '<nav class="filters chapter-drills" aria-label="本章分题型练习">' +
    Object.entries(practiceTracks).filter(([track]) => focusItems('chapter-' + chapter + '-' + track).length).map(([track, label]) =>
      '<a class="button" href="#focus-chapter-' + chapter + '-' + track + '">练本章' + label + '</a>').join('') + '</nav>' : '';
  content.innerHTML = '<div class="section-header"><h2>' + escape(activeChapter?.title || '章节知识卡') + '</h2>' +
    '<p>' + matches.length + ' 张知识卡 · 熟悉度 <span id="study-progress">' + mastered.size + ' / ' + notes.length + '</span></p></div>' + drillLinks +
    '<nav class="filters study-chapters" aria-label="知识卡章节">' + chapterLinks + '</nav><div class="filters" aria-label="知识卡类型">' + types.map(type =>
    '<button class="pill" data-filter="' + type + '" type="button" aria-pressed="' + (filter === type) + '">' + type + '</button>'
  ).join('') + '</div>' + (groups || '<div class="empty">当前条件下没有匹配的知识卡。</div>');
}

function renderAudit() {
  content.innerHTML = header('资料审计', '逐张复核 39 张截图。编号 1 至 39 连续，文件哈希无重复。教师课件页码以 PDF 阅读器页序为准。') +
    '<div class="audit-grid">' + findings.map(item => {
      const refs = (item.refs || []).map(key => {
        const [label, url] = docs[key];
        return '<li><a target="_blank" rel="noopener" href="' + escape(url) + '">' + escape(label) + '</a></li>';
      }).join('');
      return '<article class="card audit-card">' + badge(item.type) + '<h3>' + escape(item.title) + '</h3><p>' +
        escape(item.text) + '</p>' + imageButtons(item.images) + '<div class="card-meta"><a href="#note-' +
        item.note + '">查看对应知识卡</a></div>' + (refs ? '<ul class="references">' + refs + '</ul>' : '') + '</article>';
    }).join('') + '</div><div class="audit-extra">' + header('章节覆盖与缺项',
      '范围为「背诵理解」目录。第 4–7 章在截图中仅见阶段名称，补读位置已按教师课件标出。') +
    table(['章节|截图覆盖|课件补读位置', ...gaps.map(gap =>
      gap.n + ' · ' + gap.title + '|' + gap.status + '|' + gap.text + ' ' + gap.pages
    )]) + '</div><section class="audit-extra" id="audit-exercises"><div class="section-header"><h2 tabindex="-1">教师习题核对</h2><p>对照习题 PPT 和对应课程 PDF，标出影响答案的题干、计算和取位差异。</p></div>' +
    '<ul class="exercise-audit">' + exercises.filter(item => item.caution).map(item =>
      '<li><a href="#solution-' + item.id + '">PPT 第 ' + escape(item.slide) + ' 页 · ' + escape(item.title) +
      '</a><p>' + escape(item.caution) + '</p></li>'
    ).join('') + '</ul></section>';
}

function renderSourceIndex() {
  content.innerHTML = header('原图索引', '按原文件数字编号排列。点开图片可以查阅原尺寸。') +
    '<div class="gallery">' + imageList.map(({number, note}) =>
      '<button class="gallery-item" type="button" data-image="' + number + '"><img src="' +
      asset(number) + '" loading="lazy" alt=""><strong>' + escape(imageName(number)) +
      '</strong><small>' + escape(note.title) + '</small></button>'
    ).join('') + '</div>';
}

function quizPool() {
  return notes.filter(note => notePracticeTrack(note) === quizTrack && (!quizChapter || note.ch === quizChapter));
}

function quizRoute(track) {
  return track === 'calculation' ? 'quiz-calculation' : 'quiz';
}

function renderQuiz() {
  const pool = quizPool();
  const note = pool[quizIndex];
  const trackLinks = '<nav class="filters" aria-label="自测题型">' + Object.entries(practiceTracks).map(([track, label]) =>
    '<a class="pill" href="#' + quizRoute(track) + '"' + (track === quizTrack ? ' aria-current="page"' : '') + '>' + label + '</a>').join('') +
    (quizTrack === 'calculation' ? '<a class="button" href="#exercises">教师 PPT 原题</a>' : '') + '</nav>';
  content.innerHTML = header('章内自测', '先独立作答，再翻开核对。') + trackLinks + chapterFilters('data-quiz-chapter', quizChapter) +
    (!note ? '<p class="empty">本章没有这类知识卡自测题。</p>' : '<article class="card quiz-card"><div class="chapter-heading">' + badge(note.quizType || note.type) +
    '<small>第 ' + (quizIndex + 1) + ' / ' + pool.length + ' 题</small></div><h3>' +
    escape(note.q) + '</h3><button class="button" id="answer-toggle" type="button" aria-expanded="false" aria-controls="answer">显示答案</button>' +
    '<div class="quiz-answer" id="answer" hidden><p>' + escape(note.a) + '</p>' + gradeControls('quiz:' + note.id) +
    '</div><div class="card-actions">' +
    '<button class="button" type="button" data-quiz-step="-1"' + (quizIndex === 0 ? ' disabled' : '') + '>上一题</button>' +
    '<button class="button" type="button" data-quiz-step="1"' + (quizIndex === pool.length - 1 ? ' disabled' : '') + '>下一题</button>' +
    masteryButton(note) + '<a class="button" href="#note-' + note.id + '">查看知识卡</a></div></article>');
}

function saveExerciseProgress() {
  if (competition.profile.last !== exerciseId) storeProgress('last', exerciseId);
}

function exerciseCard(item, pool, showSolution) {
  const number = pool.indexOf(item);
  const original = originalTeacherExercises[item.id];
  const canGrade = original.solutionKind === 'answer';
  const solutionLabel = canGrade ? '查看 PPT 原解' : '查看 PPT 原计息公式';
  const solution = original.solution.length ?
    '<details class="exercise-solution"' + (showSolution ? ' open' : '') + '><summary><span>' + solutionLabel +
    '</span></summary><div><div class="teacher-original">' + renderOriginalBlocks(original.solution) + '</div>' +
    (canGrade ? '' : '<p class="card-meta">PPT 只提供了计息公式。</p>') +
    gradeControls('exercise:' + item.id) + '</div></details>' :
    '<details class="exercise-solution"' + (showSolution ? ' open' : '') + '><summary>记录作答结果</summary><div>' +
    '<p class="card-meta">PPT 本页只有题干和表格。</p>' + gradeControls('exercise:' + item.id) + '</div></details>';
  const related = item.note ? '<a class="button" href="#note-' + item.note + '">对应知识卡</a>' : '';
  const done = completedExercises.has(item.id);
  const pageLinks = [
    [pool[number - 1], '上一题'],
    [pool[number + 1], '下一题']
  ].map(([target, label]) => target ? '<a class="button" href="#exercise-' + target.id + '">' + label + '</a>' :
    '<button class="button" disabled type="button">' + label + '</button>').join('');
  return '<article class="card exercise-card" id="exercise-' + item.id + '">' +
    '<div class="exercise-heading"><div class="exercise-source">第 ' + item.chapter + ' 章 · PPT 第 ' + escape(item.slide) + ' 页' +
    (item.pdf ? ' · ' + escape(item.pdf) : '') + '</div><h3 tabindex="-1">' + escape(item.title) + '</h3></div>' +
    '<div class="card-body"><div class="teacher-original">' + renderOriginalBlocks(original.question) + '</div>' + solution +
    '<div class="card-actions exercise-actions"><button class="button" data-exercise-done="' + item.id +
    '" aria-pressed="' + done + '" type="button">' + (done ? '已做过' : '标为已做') + '</button>' + related + '</div></div>' +
    '<nav class="exercise-pager" aria-label="习题翻页">' + pageLinks + '</nav></article>';
}

function renderExercises(showSolution = false) {
  const pool = exercises.filter(item => !exerciseChapter || item.chapter === exerciseChapter);
  const item = pool.find(entry => entry.id === exerciseId) || pool[0];
  exerciseId = item.id;
  const index = pool.indexOf(item);
  const chapterOptions = [0, ...exerciseChapters].map(id => {
    const label = id === 0 ? '全部习题' : '第 ' + id + ' 章 · ' + gaps.find(gap => gap.n === id).title;
    return '<option value="' + id + '"' + (exerciseChapter === id ? ' selected' : '') + '>' + escape(label) + '</option>';
  }).join('');
  const jumpOptions = pool.map((entry, position) =>
    '<option value="' + entry.id + '"' + (entry.id === item.id ? ' selected' : '') + '>' +
    '第 ' + (position + 1) + ' 题 · ' + escape(entry.title) + '</option>').join('');
  const topicLinks = pool.map((entry, position) => {
    const done = completedExercises.has(entry.id);
    return '<a class="exercise-topic" href="#exercise-' + entry.id + '"' + (entry.id === item.id ? ' aria-current="page"' : '') +
      '><span class="topic-number">' + (position + 1) + '</span><span>' + escape(entry.title) +
      '</span>' + (done ? '<small class="topic-done" aria-label="已做过">✓</small>' : '') + '</a>';
  }).join('');
  content.innerHTML = '<div class="exercise-top">' +
    header('教师习题', 'PPT 原题 · 已做 ' + completedExercises.size + ' / ' + exercises.length + ' 题') +
    '<div class="exercise-tools"><a class="button" href="materials/工程估价A-习题.pptx" download>原版 PPT</a>' +
    '<a class="button" href="#audit-exercises">课件核对</a></div></div>' +
    '<div class="exercise-workspace"><div class="exercise-index"><div class="exercise-selects">' +
    '<label for="exercise-chapter">章节<select id="exercise-chapter">' + chapterOptions + '</select></label>' +
    '<label class="exercise-jump" for="exercise-jump">跳到某题<select id="exercise-jump">' + jumpOptions + '</select></label></div>' +
    '<nav class="exercise-topics" aria-label="习题目录">' + topicLinks + '</nav></div>' +
    '<div class="exercise-reader"><p class="exercise-count">第 ' + (index + 1) + ' / ' + pool.length + ' 题</p>' +
    exerciseCard(item, pool, showSolution) + '</div></div>';
}

function route() {
  if (!competition) return;
  const hash = location.hash.slice(1);
  const isNewRoute = hash !== previousHash;
  const fromAnotherView = previousHash && view !== 'focus';
  if (hash === 'main') return;
  if (isNewRoute) {
    if (dialog.open) dialog.close();
    search.value = '';
    filter = '全部';
    previousHash = hash;
  }
  const note = hash.startsWith('note-') ? notes.find(item => item.id === hash.slice(5)) : null;
  const quizNote = hash.startsWith('quiz-') ? notes.find(item => item.id === hash.slice(5)) : null;
  const solutionLink = hash.startsWith('solution-');
  const exercise = hash.startsWith('exercise-') || solutionLink ?
    exercises.find(item => item.id === hash.slice(9)) : null;
  const chapterId = chapters.find(item => hash === 'chapter-' + item.id)?.id || 0;
  const mode = hash.startsWith('focus-') && validFocusMode(hash.slice(6)) ? hash.slice(6) : null;
  chapter = note?.ch || chapterId;
  if (exercise) {
    exerciseId = exercise.id;
    if (exerciseChapter && exercise.chapter !== exerciseChapter) exerciseChapter = 0;
    saveExerciseProgress();
  }
  const isQuiz = quizNote || hash === 'quiz' || hash === 'quiz-calculation';
  if (isQuiz && isNewRoute) {
    quizTrack = quizNote ? notePracticeTrack(quizNote) : hash === 'quiz-calculation' ? 'calculation' : 'recitation';
    quizChapter = quizNote?.ch || 0;
    quizIndex = quizNote ? quizPool().indexOf(quizNote) : 0;
  }
  if (isNewRoute && hash === 'mastery-wrong') masteryFilter = 'wrong';
  else if (isNewRoute && hash === 'mastery') masteryFilter = 'study';
  view = mode ? 'focus' : exercise ? 'exercises' : isQuiz ? 'quiz' : note || chapterId ? 'study' : hash === 'audit-exercises' ? 'audit' :
    hash === 'mastery-wrong' ? 'mastery' :
    Object.hasOwn(pageNames, hash) ? hash : 'race';
  document.body.classList.toggle('is-focusing', view === 'focus');
  document.body.classList.toggle('is-study-home', view === 'race');
  document.body.classList.toggle('is-taking-mock', view === 'mock');
  document.querySelector('#current-page').textContent = chapter ? chapters[chapter - 1].title : pageNames[view];
  document.querySelector('#hero').hidden = view !== 'study' || !!chapter;
  searchClear.hidden = true;
  const activeHash = chapter ? 'chapter-' + chapter : view;
  document.querySelectorAll('.nav-item').forEach(link => {
    if (link.hash === '#' + activeHash || (chapter && link.hash === '#study')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (isNewRoute) document.querySelector('.nav-more').open = false;
  if (view === 'race') renderRace();
  if (view === 'mastery') renderMastery();
  if (view === 'focus') enterFocus(mode, fromAnotherView);
  if (view === 'mock') openMock();
  if (view === 'transfer') renderTransfer();
  if (view === 'study') renderStudy(note?.id);
  if (view === 'quiz') renderQuiz();
  if (view === 'exercises') renderExercises(solutionLink);
  if (view === 'audit') renderAudit();
  if (view === 'sources') renderSourceIndex();
  if (!isNewRoute) return;
  const target = note ? 'card-' + note.id : hash === 'audit-exercises' ? hash : '';
  if (target) {
    const section = document.getElementById(target);
    section?.scrollIntoView({block:'start'});
    section?.querySelector('summary, h2')?.focus({preventScroll:true});
  } else {
    window.scrollTo(0, 0);
    if (exercise) document.querySelector('.exercise-heading h3')?.focus({preventScroll:true});
    if (view === 'focus') content.querySelector('h1')?.focus({preventScroll:true});
  }
}

function showImage(number) {
  imageIndex = imageList.findIndex(item => item.number === number);
  if (imageIndex < 0) return;
  updateImage();
  if (!dialog.open) dialog.showModal();
}

function updateImage() {
  const {number, note} = imageList[imageIndex];
  document.querySelector('#image-title').textContent = imageName(number);
  document.querySelector('#image-topic').textContent = note.title + ' · ' + (imageIndex + 1) + ' / ' + imageList.length;
  const image = document.querySelector('#full-image');
  image.alt = '原图 ' + number + ' · ' + note.title;
  image.src = asset(number);
  document.querySelector('#image-original').href = asset(number);
  document.querySelector('#image-prev').disabled = imageIndex === 0;
  document.querySelector('#image-next').disabled = imageIndex === imageList.length - 1;
  setImageZoom(false);
}

function setImageZoom(zoomed) {
  const stage = document.querySelector('.image-stage');
  const button = document.querySelector('#image-zoom');
  stage.classList.toggle('is-zoomed', zoomed);
  button.setAttribute('aria-pressed', zoomed);
  button.textContent = zoomed ? '适应窗口' : '原始大小';
  stage.scrollLeft = 0;
  stage.scrollTop = 0;
}

function stepImage(step) {
  const next = imageIndex + step;
  if (next < 0 || next >= imageList.length) return;
  imageIndex = next;
  updateImage();
}

document.querySelector('#chapter-nav').innerHTML = chapters.map(ch =>
  '<a class="nav-item" href="#chapter-' + ch.id + '"><span aria-hidden="true">0' + ch.id + '</span>' + escape(ch.title) + '</a>'
).join('');
content.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if (data.masteryFilter) {
    masteryFilter = data.masteryFilter;
    renderMastery();
    content.querySelector('[data-mastery-filter][aria-pressed="true"]').focus();
    return;
  }
  if (data.grade) {
    const group = button.closest('[data-grade-key]');
    const choices = group.querySelectorAll('button');
    choices.forEach(choice => { choice.disabled = true; });
    const correct = data.grade === 'right';
    const result = await storeProgress('grade', group.dataset.gradeKey, correct);
    choices.forEach(choice => { choice.disabled = false; });
    if (result && group.isConnected) {
      playStudySound(correct ? 'right' : 'review');
      const amount = result.delta > 0 ? '+' + result.delta : String(result.delta);
      group.querySelector('.grade-status').textContent = (result.delta ? '本次 ' + amount + ' 比赛分。' : '复练积分不变。') +
        recallFeedback(group.dataset.gradeKey);
      const [kind, id] = group.dataset.gradeKey.split(':');
      const calculation = kind === 'exercise' || notePracticeTrack(notes.find(note => note.id === id)) === 'calculation';
      const buddyVerdict = group.querySelector('[data-buddy-verdict]');
      buddyVerdict.innerHTML = renderBuddyVerdict(correct, calculation);
      buddyVerdict.hidden = false;
    }
    return;
  }
  if (data.image) showImage(Number(data.image));
  if (data.filter) {
    filter = data.filter;
    renderStudy();
    content.querySelector('[aria-pressed="true"]').focus();
  }
  if (data.master) {
    button.disabled = true;
    const saved = await storeProgress('mastered', data.master, !mastered.has(data.master));
    button.disabled = false;
    if (!saved || !button.isConnected) return;
    const studyProgress = document.querySelector('#study-progress');
    if (studyProgress) studyProgress.textContent = mastered.size + ' / ' + notes.length;
    const done = mastered.has(data.master);
    if (view === 'study' && filter === '待熟悉') {
      renderStudy();
      content.querySelector('[aria-pressed="true"]').focus();
    } else {
      button.setAttribute('aria-pressed', done);
      button.textContent = done ? '已标熟悉' : '标记熟悉';
    }
  }
  if (data.quizChapter !== undefined) {
    quizChapter = Number(data.quizChapter);
    quizIndex = 0;
    previousHash = quizRoute(quizTrack);
    history.replaceState(null, '', '#' + previousHash);
    renderQuiz();
    content.querySelector('[aria-pressed="true"]').focus();
  }
  if (data.exerciseDone) {
    button.disabled = true;
    const saved = await storeProgress('done', data.exerciseDone, !completedExercises.has(data.exerciseDone));
    button.disabled = false;
    if (!saved || !button.isConnected) return;
    renderExercises(document.querySelector('.exercise-solution')?.open);
    content.querySelector('[data-exercise-done]').focus({preventScroll:true});
  }
  if (data.quizStep) {
    quizIndex += Number(data.quizStep);
    previousHash = quizRoute(quizTrack);
    history.replaceState(null, '', '#' + previousHash);
    renderQuiz();
    content.querySelector('#answer-toggle').focus();
  }
  if (button.id === 'answer-toggle') {
    const answer = document.querySelector('#answer');
    answer.hidden = !answer.hidden;
    button.setAttribute('aria-expanded', !answer.hidden);
    button.textContent = answer.hidden ? '显示答案' : '收起答案';
  }
});

content.addEventListener('change', event => {
  if (event.target.id === 'exercise-chapter') {
    exerciseChapter = Number(event.target.value);
    history.replaceState(null, '', '#exercises');
    previousHash = 'exercises';
    renderExercises();
    saveExerciseProgress();
    content.querySelector('#exercise-chapter').focus();
  }
  if (event.target.id === 'exercise-jump') {
    location.hash = 'exercise-' + event.target.value;
  }
});

function updateSearch() {
  if (normalizeSearch(search.value)) {
    document.querySelector('#hero').hidden = true;
    document.querySelector('#current-page').textContent = '搜索结果';
    searchClear.hidden = false;
    renderSearch();
  } else {
    route();
  }
}

function clearSearch() {
  search.value = '';
  updateSearch();
  search.focus();
}

search.addEventListener('input', updateSearch);
search.addEventListener('keydown', event => {
  if (event.key === 'Escape' && search.value && !event.isComposing) {
    event.preventDefault();
    clearSearch();
  }
});
searchClear.addEventListener('click', clearSearch);
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#main').focus();
});
document.addEventListener('keydown', event => {
  if (view === 'focus' || view === 'mock' || event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing || dialog.open ||
      event.target.closest('input, select, textarea, [contenteditable]')) return;
  event.preventDefault();
  search.focus();
});
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link?.hash === location.hash && search.value && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    search.value = '';
    route();
  }
});
document.querySelector('#image-close').addEventListener('click', () => dialog.close());
document.querySelector('#image-zoom').addEventListener('click', event => {
  setImageZoom(event.currentTarget.getAttribute('aria-pressed') === 'false');
});
document.querySelector('#image-prev').addEventListener('click', () => stepImage(-1));
document.querySelector('#image-next').addEventListener('click', () => stepImage(1));
dialog.addEventListener('keydown', event => {
  if (event.target.closest('.image-stage.is-zoomed')) return;
  if (event.key === 'ArrowLeft') stepImage(-1);
  if (event.key === 'ArrowRight') stepImage(1);
});

window.addEventListener('hashchange', route);
content.addEventListener('click', handleFocusClick);
content.addEventListener('click', handleMockClick);
content.addEventListener('input', handleMockInput);
content.addEventListener('change', handleMockScore);
content.addEventListener('click', handleTransferClick);
content.addEventListener('change', handleTransferFile);
content.addEventListener('input', handleFocusDraft);
document.addEventListener('keydown', handleFocusKeys);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mockDrafts.size) saveMockDrafts();
});
initializeCompetition();
