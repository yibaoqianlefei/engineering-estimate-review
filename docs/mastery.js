'use strict';

const recallLabels = {
  wrong:'先练错题', due:'可以复验', new:'待首验', waiting:'等待复验', ready:'已掌握',
};
const recallOrder = ['wrong', 'due', 'new'];
const recallClock = new Intl.DateTimeFormat('zh-CN', {
  timeZone:'Asia/Shanghai', month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23',
});
let masteryFilter = 'study';

const practiceTracks = {recitation:'背诵与理解', calculation:'计算题'};

function notePracticeTrack(note) {
  return (note.quizType || note.type) === '计算' ? 'calculation' : 'recitation';
}

function recallStatus(key) {
  const {mastery = {}, attempts} = competition.profile;
  const record = mastery[key];
  if (record?.level === 2) return 'ready';
  if (record?.level === 1) return record.due * 1000 <= Date.now() ? 'due' : 'waiting';
  if (record || attempts[key]?.last === false) return 'wrong';
  return 'new';
}

function recallItems() {
  return [
    ...notes.map(note => ({key:'quiz:' + note.id, href:'#quiz-' + note.id, chapter:note.ch,
      type:note.quizType || note.type, track:notePracticeTrack(note), title:note.title})),
    ...exercises.map(item => ({key:'exercise:' + item.id, href:'#exercise-' + item.id, chapter:item.chapter,
      type:'PPT 原题', track:'calculation', title:item.title})),
  ].map(item => ({...item, status:recallStatus(item.key)}));
}

function recallFeedback(key) {
  const status = recallStatus(key);
  if (status === 'ready') return '已通过两次验证，计入掌握。';
  if (status === 'waiting') {
    const when = recallClock.format(competition.profile.mastery[key].due * 1000);
    return '已通过首验。' + when + ' 起可以复验。';
  }
  return status === 'wrong' ? '下一次答对后重新开始验证。' : '';
}

function recallPlan(items = recallItems()) {
  const counts = Object.fromEntries(Object.keys(recallLabels).map(status => [status, 0]));
  let nextDue = Infinity;
  for (const item of items) {
    counts[item.status] += 1;
    if (item.status === 'waiting') nextDue = Math.min(nextDue, competition.profile.mastery[item.key].due);
  }
  const actionable = items.filter(item => recallOrder.includes(item.status))
    .sort((a, b) => recallOrder.indexOf(a.status) - recallOrder.indexOf(b.status) || a.chapter - b.chapter);
  return {counts, actionable, nextDue};
}

function renderMastery() {
  const all = recallItems();
  const {counts, actionable, nextDue} = recallPlan(all);
  const first = actionable[0];
  const firstPassDays = Math.max(1, Math.ceil((examStart - Date.now()) / 86400000) - 2);
  const guidance = first ? '先做错题和到期复验。' + (counts.new ? '未首验的题，今天建议至少完成 ' +
    Math.ceil(counts.new / firstPassDays) + ' 题。' : '') : nextDue < Infinity ?
    '目前没有到期的题，下一道在 ' + recallClock.format(nextDue * 1000) + ' 开放复验。' :
    '清单里的题已经全部通过验证。可以用模拟卷检查综合作答。';
  const filters = [
    ['study','今天可练', actionable.length], ['wrong','错题',counts.wrong], ['waiting','等待复验', counts.waiting],
    ['ready','已掌握', counts.ready], ['all','全部', all.length]
  ];
  const subset = masteryFilter === 'study' ? actionable : masteryFilter === 'all' ?
    [...all].sort((a,b) => a.chapter - b.chapter) : all.filter(item => item.status === masteryFilter);
  const groups = Object.entries(practiceTracks).map(([track, label]) => {
    const group = subset.filter(item => item.track === track);
    const isWrong = masteryFilter === 'wrong';
    const canPractice = isWrong ? group.length : actionable.some(item => item.track === track);
    const action = canPractice ? '<a class="button" href="#focus-' + (isWrong ? 'wrong-' : '') + track +
      '">' + (isWrong ? '重做这类错题' : '开始这类练习') + '</a>' : '';
    return '<section class="mastery-track" aria-labelledby="mastery-track-' + track + '"><div class="home-section-head">' +
      '<h2 id="mastery-track-' + track + '">' + label + ' <small>' + group.length + ' 题</small></h2>' + action + '</div>' +
      (group.length ? '<ol class="mastery-list">' + group.map(item => {
        const due = item.status === 'waiting' ? '<small>可复验时间 · ' +
          recallClock.format(competition.profile.mastery[item.key].due * 1000) + '</small>' : '';
        return '<li><a href="' + item.href + '"><span><strong>' + escape(item.title) + '</strong>' +
          '<small>第 ' + item.chapter + ' 章 · ' + item.type + '</small>' + due + '</span>' +
          '<span class="mastery-state" data-recall="' + item.status + '">' + recallLabels[item.status] + '</span></a></li>';
      }).join('') + '</ol>' : '<p class="empty">' + (isWrong ? '这类题暂时没有错题。' : '这个筛选下暂时没有题目。') + '</p>') + '</section>';
  }).join('');
  content.innerHTML = header('考前掌握清单', competition.player + '的进度 · 12 月 9 日 14:00 开考') +
    '<section class="mastery-board"><div class="mastery-meter"><strong>已掌握 ' + counts.ready + ' / ' + all.length + ' 项</strong>' +
    '<progress aria-label="已验证的掌握进度" max="' + all.length + '" value="' + counts.ready + '"></progress></div>' +
    '<p>先闭卷独立作答，再对照答案自评。首次答对后，跨天且间隔至少 12 小时再答对一次才算掌握。答错会回到复练。</p>' +
    '<p>' + escape(guidance) + '</p><p class="card-meta">12 月 7 日完成首验，12 月 8 日集中复验和做模拟卷，12 月 9 日上午看剩余错题。</p>' +
    '<div class="mastery-board-bottom"><div class="card-actions">' +
    '<a class="button" href="#mock">做 100 分模拟卷</a></div>' +
    renderStudyBuddies('mastery', {calculationReady:actionable.some(item => item.track === 'calculation')}) + '</div></section>' +
    '<div class="filters mastery-filters" aria-label="筛选掌握清单">' + filters.map(([filter, label, count]) =>
      '<button class="pill" type="button" data-mastery-filter="' + filter + '" aria-pressed="' +
      (filter === masteryFilter) + '">' + label + ' ' + count + '</button>').join('') + '</div>' + groups;
}
