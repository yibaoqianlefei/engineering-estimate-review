'use strict';

const examStart = Date.parse('2026-12-09T14:00:00+08:00');
let competition = null;
let pendingProgress = Promise.resolve();
let nextHomeReview = Infinity;

function updateCountdown() {
  const clock = document.querySelector('#exam-countdown');
  if (!clock) return;
  const minutes = Math.ceil((examStart - Date.now()) / 60000);
  clock.textContent = minutes <= 0 ? '已到考试时间' :
    '距开考 ' + Math.floor(minutes / 1440) + ' 天 ' + String(Math.floor(minutes / 60) % 24).padStart(2, '0') +
    ' 小时 ' + String(minutes % 60).padStart(2, '0') + ' 分';
}

function renderRace() {
  const {player, standings} = competition;
  const sorted = [...standings].sort((first, second) => second.score - first.score);
  const tied = sorted[0].score === sorted[1].score;
  const openStandings = content.querySelector('.competition-drawer')?.open;
  const items = recallItems();
  const {counts, actionable, nextDue} = recallPlan(items);
  nextHomeReview = nextDue * 1000;
  const round = focusRound || loadFocusRound();
  const today = loadFocusRound('today');
  const resume = round && round.index < round.ids.length ? round : today && today.index < today.ids.length ? today : null;
  const pendingCalculation = actionable.filter(item => item.key.startsWith('exercise:')).length;
  const split = [['选择',20], ['填空',20], ['简答',20], ['计算',40]];
  const next = actionable[0];
  const todayCaption = resume ? focusModeLabel(resume.mode) + ' · 上次做到第 ' + (resume.index + 1) + ' 题' :
    next ? (counts.wrong || counts.due ? '先练错题和到期题，再补新题。' : '从还没验证的题开始。') :
    nextDue < Infinity ? '下批复验时间 · ' + recallClock.format(nextDue * 1000) : '清单已全部通过两次验证。';
  const cta = resume ? '继续上一轮' : next ? '开始今日练习' : '做 100 分模拟卷';
  const ctaLink = resume ? '#focus-' + resume.mode : next ? '#focus-today' : '#mock';
  const preview = resume ? resume.ids.slice(resume.index).map(key => items.find(item => item.key === key)) :
    selectFocusItems('today', items, today?.ids);
  const units = chapters.map(ch => {
    const chapterItems = items.filter(item => item.chapter === ch.id);
    const plan = recallPlan(chapterItems);
    const active = next?.chapter === ch.id;
    const done = plan.counts.ready === chapterItems.length;
    const available = plan.actionable.length > 0;
    const badges = active ? '建议先练' : done ? '已掌握' : available ?
      plan.actionable.length + ' 题可练' : '等待复验';
    return '<li class="route-step" data-current="' + active + '" data-done="' + done + '">' +
      '<a class="route-card" href="' + (available ? '#focus-chapter-' : '#chapter-') + ch.id + '">' +
      '<span class="route-marker" aria-hidden="true">' + (done ? '✓' : ch.id) + '</span>' +
      '<span class="route-copy"><strong>第 ' + ch.id + ' 章 · ' + escape(ch.title) + '</strong><small>' +
      escape(ch.brief) + '</small></span><span class="route-state"><strong>' + badges + '</strong><small>' +
      plan.counts.ready + ' / ' + chapterItems.length + ' 已掌握</small></span></a></li>';
  }).join('');
  content.innerHTML = '<div class="study-home"><section class="home-hero"' + (preview.length ? '' : ' data-compact="true"') +
    ' aria-labelledby="today-title">' +
    '<div class="home-hero-copy"><p class="home-course">工程估价 · ' + escape(player) + '的学习桌</p>' +
    '<h1 id="today-title">今天学什么？</h1><p>' + escape(todayCaption) + '</p>' +
    '<div class="home-start"><a class="study-cta" href="' + ctaLink + '">' + cta + '</a>' +
    (resume ? '<span>本轮 ' + resume.ids.length + ' 题</span>' : next ? '<span>每轮最多 3 题</span>' : '') + '</div>' +
    renderStudyBuddies('home', {calculationReady:pendingCalculation > 0}) + '</div>' +
    (preview.length ? '<section class="home-preview" aria-labelledby="lesson-preview-title"><h2 id="lesson-preview-title">本轮预览</h2>' +
      '<ol>' + preview.map((item, index) => '<li><span class="preview-number" aria-hidden="true">' +
        ((resume?.index || 0) + index + 1) + '</span><strong>' + escape(item.title) + '</strong><small>' +
        escape(recallLabels[item.status]) + '</small></li>').join('') + '</ol></section>' : '') + '</section>' +
    '<div class="home-columns"><div class="home-main"><nav class="practice-links" aria-label="专项练习">' +
    '<a class="practice-link" href="#focus-wrong"><span class="practice-mark" aria-hidden="true">↻</span>' +
    '<span><strong>错题复练</strong><small>' + (counts.wrong ? counts.wrong + ' 题待重做' : '暂时没有错题') + '</small></span></a>' +
    '<a class="practice-link" href="' + (pendingCalculation ? '#focus-calculation' : '#exercises') + '"><span class="practice-mark" aria-hidden="true">∑</span>' +
    '<span><strong>计算专练</strong><small>' + (pendingCalculation ? pendingCalculation + ' 道 PPT 原题可练' : '查阅教师 PPT 原题') + '</small></span></a></nav>' +
    '<section class="home-route" aria-labelledby="route-title"><div class="home-section-head"><h2 id="route-title">复习路线</h2>' +
    '<a href="#study">浏览知识卡</a></div><ol class="route-list">' + units + '</ol></section></div>' +
    '<div class="home-side"><section class="home-progress" aria-labelledby="home-progress-title">' +
    '<div class="home-section-head"><h2 id="home-progress-title">掌握进度</h2><a href="#mastery">看清单</a></div>' +
    '<p class="home-score"><strong>' + counts.ready + '</strong><span> / ' + items.length + ' 项</span></p>' +
    '<progress max="' + items.length + '" value="' + counts.ready + '" aria-label="已掌握的项目"></progress>' +
    '<dl class="home-progress-keys"><div><dt>到期复验</dt><dd>' + counts.due + '</dd></div>' +
    '<div><dt>未首验</dt><dd>' + counts.new + '</dd></div><div><dt>等待复验</dt><dd>' + counts.waiting + '</dd></div></dl>' +
    (nextDue < Infinity ? '<p class="home-next-due">下次复验 · ' + recallClock.format(nextDue * 1000) + '</p>' : '') + '</section>' +
    '<section class="home-exam" aria-labelledby="home-exam-title"><div class="home-section-head"><h2 id="home-exam-title">100 分模拟卷</h2>' +
    '<span class="home-exam-time"><time datetime="2026-12-09T14:00:00+08:00">12 月 9 日 14:00</time> 开考</span></div>' +
    '<p id="exam-countdown" class="home-countdown"></p><dl class="home-exam-split">' +
    split.map(([label, points]) => '<div><dt>' + label + '</dt><dd>' + points + '</dd></div>').join('') +
    '</dl><a href="#mock" class="button">进入模拟卷</a></section>' +
    '<details class="competition-drawer"' + (openStandings ? ' open' : '') + '><summary>双人赛况与计分</summary>' +
    '<div class="home-standings">' + sorted.map((entry, index) => '<div class="standing' + (entry.name === player ? ' is-player' : '') +
      '"><span class="standing-rank">' + (tied ? '并列' : '第 ' + (index + 1)) + '</span><div><strong>' +
      escape(entry.name) + (entry.name === player ? '（你）' : '') + '</strong><small>首次答对 ' + entry.correct + ' / ' +
      entry.answered + '</small></div><strong class="standing-score">' + entry.score + ' <small>分</small></strong></div>').join('') +
    '<p>首次作答，计算题答对 +6、答错 −2，背诵和理解题答对 +3、答错 −1。</p></div></details>' +
    '</div></div></div>';
  updateCountdown();
}

function gradeControls(key) {
  const previous = competition.profile.attempts[key];
  const message = previous ? '本题已结算。复练只更新错题状态。' : '请按实际作答结果判定，首次记录计入比赛。';
  return '<div class="grade-controls" data-grade-key="' + key + '">' +
    '<p class="grade-status" role="status">' + message + '</p>' +
    '<div><button class="button grade-right" data-grade="right" type="button">答对</button>' +
    '<button class="button grade-wrong" data-grade="wrong" type="button">答错 / 不会</button></div>' +
    '<div data-buddy-verdict hidden></div></div>';
}

function applyCompetition(state) {
  competition = state;
  mastered = new Set(state.profile.mastered);
  completedExercises = new Set(state.profile.done);
  document.querySelector('#player-label').textContent = state.player;
  document.querySelector('#score-label').textContent = state.standings.find(entry => entry.name === state.player).score + ' 比赛分';
  updateProgress();
}

function syncStatus(message) {
  const status = document.querySelector('#sync-status');
  status.textContent = message;
  status.hidden = !message;
}

function storeProgress(action, id, value) {
  const operation = pendingProgress.then(async () => {
    const response = await pagesRequest('/api/progress', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action, id, value, player:competition.player})
    });
    if (response.status === 401 || response.status === 409) {
      location.reload();
      return null;
    }
    const state = await response.json();
    if (!response.ok) throw new Error(state.error);
    applyCompetition(state);
    syncStatus('');
    return state;
  });
  pendingProgress = operation.catch(() => {});
  return operation.catch(error => {
    syncStatus(error.message === 'Failed to fetch' ? '无法连接本地服务，本次记录未保存。' : error.message);
    return null;
  });
}

async function refreshStandings() {
  if (!competition || view !== 'race' || search.value || document.hidden) return;
  try {
    await pendingProgress;
    const response = await pagesRequest('/api/state', {cache:'no-store'});
    if (response.status === 401) {
      location.reload();
      return;
    }
    if (!response.ok) return;
    const updated = await response.json();
    if (updated.player !== competition.player) {
      location.reload();
      return;
    }
    if (view !== 'race' || search.value) return;
    const changed = JSON.stringify(competition.standings) !== JSON.stringify(updated.standings) ||
      JSON.stringify(competition.profile.mastery) !== JSON.stringify(updated.profile.mastery);
    applyCompetition(updated);
    if (changed || Date.now() >= nextHomeReview) renderRace();
  } catch {
    // The existing standings remain visible while the local server is unavailable.
  }
}

async function initializeCompetition() {
  try {
    const response = await pagesRequest('/api/state', {cache:'no-store'});
    if (response.status === 401 && location.protocol !== 'file:') {
      location.reload();
      return;
    }
    if (!response.ok) throw new Error();
    const state = await response.json();
    await loadTeacherOriginals();
    applyCompetition(state);
    document.querySelector('#study-summary').textContent = notes.length + ' 张知识卡 · ' + exercises.length +
      ' 道教师习题 · ' + imageList.length + ' 张原图';
    if (exercises.some(item => item.id === state.profile.last)) exerciseId = state.profile.last;
    document.querySelector('#load-status').hidden = true;
    document.querySelector('.workspace').hidden = false;
    document.querySelector('.skip').hidden = false;
    route();
    setInterval(() => {
      updateCountdown();
      refreshStandings();
    }, 15000);
  } catch {
    document.querySelector('#load-status').textContent = '复习站暂时无法加载。请刷新，并确认浏览器允许保存网站数据。';
  }
}
