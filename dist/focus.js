'use strict';

const focusSize = 3;
const focusKey = 'cost-review-focus-round:';
let focusRound = null;
let focusMode = 'recitation';
let revealingFocusAnswer = false;

function focusScope(mode) {
  const track = Object.keys(practiceTracks).find(track => mode === track || mode.endsWith('-' + track));
  const chapter = Number(/^chapter-(\d+)/.exec(mode)?.[1]) || 0;
  return {track, chapter, wrong:mode.startsWith('wrong-')};
}

function focusModeLabel(mode) {
  const {track, chapter, wrong} = focusScope(mode);
  return (wrong ? '错题复练 · ' : chapter ? '第 ' + chapter + ' 章 · ' : '') + practiceTracks[track];
}

function validFocusMode(mode) {
  if (typeof mode !== 'string') return false;
  const valid = /^(today|wrong|chapter-\d+|(?:(?:wrong|chapter-\d+)-)?(?:recitation|calculation))$/.test(mode);
  const {chapter} = focusScope(mode);
  return valid && (!mode.startsWith('chapter-') || chapters.some(item => item.id === chapter));
}

function focusTrackForKey(key) {
  if (key.startsWith('exercise:')) return 'calculation';
  return notePracticeTrack(notes.find(note => 'quiz:' + note.id === key));
}

function scopedFocusMode(mode, track = 'recitation') {
  if (focusScope(mode).track) return mode;
  return mode === 'today' ? track : mode + '-' + track;
}

function validatedFocusRound(saved) {
  if (!saved || !Array.isArray(saved.ids) || !saved.ids.length || saved.ids.length > focusSize) return null;
  const ids = saved.ids.map(id => typeof id === 'string' && !id.includes(':') ? 'quiz:' + id : id);
  const known = new Set([...notes.map(note => 'quiz:' + note.id), ...exercises.map(item => 'exercise:' + item.id)]);
  const {index, results} = saved;
  if (new Set(ids).size !== ids.length || ids.some(id => !known.has(id)) ||
    !Array.isArray(results) || results.some(result => result !== null && typeof result !== 'boolean') ||
    !Number.isInteger(index) || index < 0 || index > ids.length ||
    (results.length !== index && !(index < ids.length && results.length === index + 1))) return null;
  const mode = saved.mode ?? 'today';
  if (!validFocusMode(mode)) return null;
  const {track} = focusScope(mode);
  if (track && ids.some(id => focusTrackForKey(id) !== track)) return null;
  const drafts = ids.map((_, step) => typeof saved.drafts?.[step] === 'string' ? saved.drafts[step].slice(0, 800) : '');
  const deltas = results.map((_, step) => [-2, -1, 3, 6].includes(saved.deltas?.[step]) ? saved.deltas[step] : 0);
  return {mode, ids, index, results, drafts, deltas};
}

function loadFocusRound(mode) {
  try {
    const key = focusKey + competition.player;
    const read = suffix => validatedFocusRound(JSON.parse(sessionStorage.getItem(key + suffix)));
    const latest = read('');
    if (!mode && !latest) return null;
    if (!mode) {
      const currentId = latest.ids[Math.min(latest.index, latest.ids.length - 1)];
      mode = scopedFocusMode(latest.mode, focusTrackForKey(currentId));
    }
    if (latest?.mode === mode) return latest;
    const scoped = read(':' + mode);
    if (scoped) return scoped;
    const oldMode = mode.replace(/-?(recitation|calculation)$/, '') || 'today';
    const old = latest?.mode === oldMode ? latest : read(':' + oldMode);
    if (!old) return null;
    const positions = old.ids.map((id, step) => ({id, step})).filter(({id}) => focusTrackForKey(id) === focusScope(mode).track);
    if (!positions.length) return null;
    return {mode, ids:positions.map(({id}) => id),
      index:positions.filter(({step}) => step < old.index).length,
      results:positions.filter(({step}) => step < old.results.length).map(({step}) => old.results[step]),
      drafts:positions.map(({step}) => old.drafts[step]),
      deltas:positions.filter(({step}) => step < old.deltas.length).map(({step}) => old.deltas[step]),
    };
  } catch {
    return null;
  }
}

function saveFocusRound(round = focusRound, latest = true) {
  try {
    const key = focusKey + competition.player;
    const value = JSON.stringify(round);
    sessionStorage.setItem(key + ':' + round.mode, value);
    if (latest) sessionStorage.setItem(key, value);
  } catch {
    // The recorded grades are already stored by the local server.
  }
}

function focusItems(mode, items = recallItems()) {
  const {track, chapter, wrong} = focusScope(mode);
  return items.filter(item => item.track === track && (!chapter || item.chapter === chapter) && (!wrong || item.status === 'wrong'));
}

function selectFocusItems(mode, items, previous = []) {
  const pool = recallPlan(focusItems(mode, items)).actionable;
  const selected = [];
  while (pool.length && selected.length < focusSize) {
    function rank(item) {
      const teacher = item.key.startsWith('exercise:');
      const varied = selected.some(entry => entry.type === item.type) ? 2 : 0;
      const missingAnswer = teacher && originalTeacherExercises[item.key.slice(9)].solutionKind !== 'answer' ? 1 : 0;
      return recallOrder.indexOf(item.status) * 16 + varied +
        (previous.includes(item.key) ? 4 : 0) + missingAnswer;
    }
    pool.sort((a, b) => rank(a) - rank(b));
    selected.push(pool.shift());
  }
  return selected;
}

function startFocusRound(mode) {
  const previous = focusRound?.mode === mode ? focusRound.ids : [];
  const selected = selectFocusItems(mode, undefined, previous);
  focusMode = mode;
  focusRound = selected.length ? {mode, ids:selected.map(item => item.key), index:0, results:[],
    drafts:selected.map(() => ''), deltas:[]} : null;
  revealingFocusAnswer = false;
  if (focusRound) saveFocusRound();
}

function enterFocus(mode, fromAnotherView) {
  if (mode) mode = scopedFocusMode(mode);
  const saved = loadFocusRound(mode);
  if (focusRound !== saved || mode !== focusMode) revealingFocusAnswer = false;
  focusRound = saved;
  focusMode = mode || saved?.mode || 'recitation';
  if (!saved || (fromAnotherView && mode && saved.index === saved.ids.length)) {
    startFocusRound(focusMode);
  } else if (saved.index < saved.ids.length) {
    saveFocusRound();
  }
  renderFocus();
}

function renderFocus() {
  const top = '<header class="focus-top"><a class="focus-exit button" href="#race">回学习桌</a>' +
    '<strong>' + escape(focusModeLabel(focusMode)) + '</strong><div>' + soundButton() + '</div></header>';
  if (!focusRound) {
    const {nextDue} = recallPlan(focusItems(focusMode));
    const wrong = focusScope(focusMode).wrong;
    const message = wrong ? '答错的题会自动收进这里，方便下次再练。' :
      nextDue < Infinity ? '下一次复验从 ' + recallClock.format(nextDue * 1000) + ' 开始。' : '可以用模拟卷检验综合作答。';
    content.innerHTML = '<section class="focus-shell">' + top +
      '<div class="focus-paper focus-finished"><h1 tabindex="-1">' +
      (wrong ? '暂时没有错题' : '这一组暂时没有待练题') + '</h1><p>' + message +
      '</p><div class="focus-actions"><a class="study-cta" href="#race">回学习桌</a>' +
      '<a class="button" href="#mock">做模拟卷</a></div></div></section>';
    return;
  }
  const {ids, index, results, drafts, deltas} = focusRound;
  if (index === ids.length) {
    const correct = results.filter(result => result === true).length;
    const review = results.filter(result => result === false).length;
    const skipped = results.length - correct - review;
    const points = deltas.reduce((total, delta) => total + delta, 0);
    const buddy = studyBuddies[buddyByPlayer[competition.player]].name;
    const more = recallPlan(focusItems(focusMode)).actionable
      .some(item => !ids.includes(item.key) || results[ids.indexOf(item.key)] === false);
    content.innerHTML = '<section class="focus-shell">' + top + '<div class="focus-paper focus-finished">' +
      '<h1 tabindex="-1">这一轮完成了</h1>' + renderStudyBuddies('finish', {
        mood:'finish', message:buddy + '：' + (review ? '歇一下，错题留给下一轮慢慢练。' : '击个掌！这一轮已经完成。'),
      }) +
      '<dl class="round-stats"><div><dt>答对</dt><dd>' + correct + '</dd></div><div><dt>待复练</dt><dd>' + review +
      '</dd></div><div><dt>比赛积分</dt><dd>' + (points > 0 ? '+' : '') + points + '</dd></div></dl>' +
      (skipped ? '<p>有 ' + skipped + ' 题暂留核对，仍可在掌握清单中找到。</p>' : '') +
      '<div class="focus-actions">' + (more ? '<button type="button" class="study-cta" data-focus-action="again">再练一轮</button>' : '') +
      '<a class="' + (more ? 'button' : 'study-cta') + '" href="#race">回学习桌</a></div></div></section>';
    return;
  }
  const key = ids[index];
  const [kind, id] = key.split(':');
  const note = kind === 'quiz' ? notes.find(entry => entry.id === id) : null;
  const exercise = kind === 'exercise' ? exercises.find(entry => entry.id === id) : null;
  const original = exercise ? originalTeacherExercises[id] : null;
  const noFullAnswer = original && original.solutionKind !== 'answer';
  const graded = results.length > index;
  const answer = revealingFocusAnswer || graded;
  const status = recallStatus(key);
  const progress = '<div class="lesson-progress"><progress value="' + results.length + '" max="' + ids.length +
    '" aria-label="本轮完成进度"></progress><span>第 ' + (index + 1) + ' / ' + ids.length + ' 题</span></div>';
  const draft = drafts[index];
  const delta = deltas[index];
  const score = delta ? ' 本题 ' + (delta > 0 ? '+' : '') + delta + ' 比赛分。' : '';
  const buddyFeedback = graded && results[index] !== null ?
    renderBuddyVerdict(results[index], !!exercise || notePracticeTrack(note) === 'calculation') : '';
  const review = graded ? '<p class="focus-feedback" role="status" data-right="' + results[index] + '"><strong>' +
    (results[index] === null ? '已先跳过。' : results[index] ? '答对了。' : '已加入错题复练。') + '</strong> ' +
    (results[index] === null ? '之后还能回来看这题。' : recallFeedback(key) + score) +
    '</p><button type="button" class="study-cta" data-focus-action="next">' +
    (index === ids.length - 1 ? '查看本轮结果' : '下一题') + '</button>' :
    '<div class="focus-actions"><button type="button" class="study-cta" data-focus-grade="right">' +
    (noFullAnswer ? '已核对，答对了' : '我答对了') + '</button>' +
    '<button type="button" class="button" data-focus-grade="wrong">这题还要练</button>' +
    (noFullAnswer ? '<button type="button" class="button" data-focus-action="skip">待核对，先跳过</button>' :
      '<small class="focus-key-hint">Alt + 1 答对 · Alt + 2 复练</small>') + '</div>';
  const reference = original ? (original.solution.length ? '<div class="teacher-original">' +
    renderOriginalBlocks(original.solution) + '</div>' : '') + (noFullAnswer ?
    '<p>' + (original.solution.length ? 'PPT 只提供了计息公式。' : 'PPT 本页只提供了题干和表格。') +
    '请核对后再判定。</p>' : '') : '<p>' + escape(note.a) + '</p>';
  const sourceLink = note ? '查看对应知识卡' : '查看教师习题页';
  content.innerHTML = '<section class="focus-shell">' + top + progress +
    '<article class="focus-paper"><p class="focus-kicker">' +
    (note ? (note.quizType || note.type) + ' · 第 ' + note.ch + ' 章' : '教师 PPT 原题 · 第 ' + escape(exercise.slide) + ' 页') +
    (!graded && recallOrder.includes(status) ? ' · ' + recallLabels[status] : '') + '</p>' +
    '<h1 tabindex="-1">' + escape(note ? note.q : exercise.title) + '</h1>' +
    (original ? '<div class="focus-original teacher-original">' + renderOriginalBlocks(original.question) + '</div>' : '') +
    (answer ? '<div class="focus-comparison' + (original ? ' focus-comparison-original' : '') + '">' +
      (draft.trim() ? '<div class="focus-my-answer"><strong>我的答案</strong><p>' + escape(draft) + '</p></div>' : '') +
      '<div class="focus-answer"><h2 tabindex="-1">' + (original ? 'PPT 原文' : '参考答案') + '</h2>' + reference +
      '<a href="#' + (note ? 'note-' : 'exercise-') + id + '">' + sourceLink + '</a></div></div>' :
      '<label class="focus-draft">写下答案 <small>也可以在纸上做</small><textarea rows="3" maxlength="800" data-focus-draft placeholder="写关键词、计算式或最终答案">' +
      escape(draft) + '</textarea></label>') + buddyFeedback + '</article>' +
    '<div class="lesson-actions">' + (answer ? review :
      '<div class="focus-actions"><button type="button" class="study-cta" data-focus-action="reveal">核对答案</button>' +
      '<small class="focus-key-hint">Alt + Enter</small></div>') + '</div></section>';
}

function handleFocusDraft(event) {
  if (view !== 'focus' || !event.target.hasAttribute('data-focus-draft') || !focusRound) return;
  focusRound.drafts[focusRound.index] = event.target.value;
  saveFocusRound();
}

function handleFocusKeys(event) {
  if (view !== 'focus' || !event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.isComposing) return;
  const targets = {'Enter':'[data-focus-action="reveal"]', '1':'[data-focus-grade="right"]', '2':'[data-focus-grade="wrong"]'};
  const button = targets[event.key] && content.querySelector(targets[event.key]);
  if (!button || button.disabled) return;
  event.preventDefault();
  button.click();
}

async function handleFocusClick(event) {
  const button = event.target.closest('[data-focus-action], [data-focus-grade]');
  if (!button || button.disabled || view !== 'focus' || !focusRound) return;
  const {focusAction, focusGrade} = button.dataset;
  if (focusAction === 'reveal') {
    revealingFocusAnswer = true;
    playStudySound('tap');
    renderFocus();
    content.querySelector('.focus-answer h2').focus();
  } else if (focusAction === 'next' || focusAction === 'again') {
    if (focusAction === 'again') startFocusRound(focusMode);
    else {
      focusRound.index += 1;
      revealingFocusAnswer = false;
      saveFocusRound();
    }
    playStudySound(focusRound && focusRound.index === focusRound.ids.length ? 'finish' : 'tap');
    renderFocus();
    content.querySelector('h1').focus({preventScroll:true});
    window.scrollTo(0, 0);
  } else if (focusGrade || focusAction === 'skip') {
    const round = focusRound;
    const index = round.index;
    const choices = content.querySelectorAll('.lesson-actions button');
    choices.forEach(choice => { choice.disabled = true; });
    const correct = focusGrade ? focusGrade === 'right' : null;
    const result = focusGrade ? await storeProgress('grade', round.ids[index], correct) : {delta:0};
    choices.forEach(choice => { choice.disabled = false; });
    if (!result) return;
    round.results[index] = correct;
    round.deltas[index] = result.delta;
    saveFocusRound(round, focusRound === round);
    if (view === 'focus' && focusRound === round) {
      playStudySound(correct === null ? 'tap' : correct ? 'right' : 'review');
      renderFocus();
      content.querySelector('[data-focus-action="next"]').focus({preventScroll:true});
    }
  }
}
