'use strict';

const mockDrafts = new Map();
const mockLetters = ['A', 'B', 'C', 'D'];
const mockSaveDelay = 260;
let mockExam = null;
let mockSection = 'choice';
let mockSaveTimer;
let mockSaveQueue = Promise.resolve();
let mockScoreQueue = Promise.resolve();
let mockSubmitting = false;

async function requestMock(data) {
  const request = data ? {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...data, player:competition.player}), keepalive:true
  } : {cache:'no-store'};
  const response = await pagesRequest('/api/mock', request);
  if (response.status === 401 || response.status === 409) {
    location.reload();
    throw new Error('请重新登录。');
  }
  if (!response.ok) throw new Error('模拟卷记录暂时无法读取或保存。');
  return response.json();
}

async function openMock() {
  if (mockExam) {
    renderMock();
    return;
  }
  content.innerHTML = header('工程估价模拟卷', '正在取卷…');
  try {
    mockExam = await requestMock();
    if (view === 'mock') renderMock();
  } catch {
    if (view === 'mock') {
      content.innerHTML = header('工程估价模拟卷', '暂时无法取卷。') +
        '<button class="button" type="button" data-mock-action="retry">重新加载</button>';
    }
  }
}

function isMockObjective(section) {
  return section === 'choice' || section === 'fill';
}

function mockQuestion(question, section, number) {
  const id = question.id;
  const answer = mockExam.answers[id] || '';
  const choice = section === 'choice';
  const objective = isMockObjective(section);
  const options = choice ? '<div class="mock-options">' + question.options.map((label, index) => {
    const value = mockLetters[index];
    return '<label><input type="radio" name="' + id + '" value="' + value + '" data-mock-answer="' + id + '"' +
      (value === answer ? ' checked' : '') + (mockExam.submitted ? ' disabled' : '') +
      '><span><b>' + value + '.</b> ' + escape(label) + '</span></label>';
  }).join('') + '</div>' : '';
  const prompt = question.originalQuestion ? '<div class="teacher-original" id="prompt-' + id + '">' +
    renderOriginalBlocks(question.originalQuestion) + '</div>' :
    '<p class="mock-prompt" id="prompt-' + id + '">' + escape(question.prompt) + '</p>' +
      (question.extra ? '<p class="mock-prompt">' + escape(question.extra) + '</p>' : '');
  const input = choice ? options : mockExam.submitted ?
    '<div class="mock-written"><strong>我的作答</strong><p>' + (answer ? escape(answer) : '未作答') + '</p></div>' :
    objective ? '<input class="mock-fill" type="text" maxlength="120" autocomplete="off" ' +
      'aria-label="第 ' + number + ' 题答案" data-mock-answer="' + id + '" value="' + escape(answer) + '">' :
    '<textarea rows="5" maxlength="1200" aria-label="第 ' + number + ' 题答案" data-mock-answer="' + id + '">' +
      escape(answer) + '</textarea>';
  let review = '';
  if (mockExam.submitted) {
    const rightAnswer = choice ? question.answer + '. ' + question.options[mockLetters.indexOf(question.answer)] : question.answer;
    if (question.originalSolution) {
      review = '<div class="mock-review"><strong>PPT 原解</strong><div class="teacher-original">' +
        renderOriginalBlocks(question.originalSolution) + '</div>' +
        (answer ? mockScoreSelect(question, number) : '<p>本题未作答，计 0 分。</p>');
    } else {
      review = objective ? '<div class="mock-review" data-correct="' + question.correct + '">' +
      '<strong>' + (question.correct ? '正确 · 2 分' : (answer ? '答错 · 0 分' : '未作答 · 0 分')) +
      '</strong><p>参考答案　' + escape(rightAnswer) + '</p><p>' + escape(question.explanation) + '</p>' :
      '<div class="mock-review"><strong>' + (section === 'short' ? '参考答案与评分点' : '参考步骤与评分点') + '</strong><ol>' +
      question.rubric.map(step => '<li>' + escape(step.text) + ' <b>（' + step.points + ' 分）</b></li>').join('') +
      '</ol>' + (answer ? mockScoreSelect(question, number) : '<p>本题未作答，计 0 分。</p>');
    }
    review += '<p class="mock-source">' + escape(question.source) + '</p></div>';
  }
  return '<fieldset class="mock-question" id="mock-' + id + '" aria-describedby="prompt-' + id + '"><legend>第 ' + number +
    ' 题 <small>（' + question.points + ' 分）</small></legend>' + prompt + input + review + '</fieldset>';
}

function mockScoreSelect(question, number) {
  const saved = mockExam.scores[question.id];
  const options = Array.from({length:question.points + 1}, (_, score) =>
    '<option value="' + score + '"' + (score === saved ? ' selected' : '') + '>' + score + ' 分</option>');
  return '<label class="mock-score-field">本题自评 <select aria-label="第 ' + number + ' 题自评分" data-mock-score="' +
    question.id + '"><option value="">未评分</option>' + options.join('') + '</select></label>';
}

function mockScoreText() {
  const results = mockExam.results;
  if (!results) return '';
  const tail = results.pending ? '还有 ' + results.pending + ' 道主观题待自评' :
    '模拟总分 ' + (results.objective + results.manual) + ' / 100';
  return '客观题 ' + results.objective + ' / 40 · 主观题已评 ' + results.manual + ' / 60 · ' + tail;
}

function mockAnswerCount() {
  return Object.values(mockExam.answers).filter(answer => answer.trim()).length;
}

function mockQuestionCount() {
  return mockExam.sections.reduce((total, section) => total + section.questions.length, 0);
}

function renderMock() {
  const section = mockExam.sections.find(item => item.id === mockSection);
  const index = mockExam.sections.indexOf(section);
  const offset = mockExam.sections.slice(0, index).reduce((total, item) => total + item.questions.length, 0);
  const nav = mockExam.sections.map(item => '<button class="pill" type="button" data-mock-section="' + item.id +
    '" aria-pressed="' + (item.id === mockSection) + '">' + escape(item.title) + ' · ' + item.points + ' 分</button>').join('');
  content.innerHTML = '<div class="mock-shell">' +
    header(mockExam.title, '根据教师课件、习题 PPT 与「背诵理解」整理 · 满分 100 分') +
    '<div class="mock-status"><p id="mock-summary" aria-live="polite">' +
    (mockExam.submitted ? mockScoreText() : '已答 ' + mockAnswerCount() + ' / ' + mockQuestionCount() + ' 题') +
    '</p><p id="mock-save-status" class="mock-save" role="status"></p><div class="mock-mobile-sound">' + soundButton() + '</div></div>' +
    (mockExam.hasPriorPaper ? '<p class="card-meta">旧版试卷的作答与自评分已保存在<a href="#transfer">学习备份</a>中。</p>' : '') +
    '<nav class="filters mock-tabs" aria-label="模拟卷题型">' + nav + '</nav>' +
    '<section aria-labelledby="mock-section-title"><h3 id="mock-section-title" tabindex="-1">' + escape(section.title) + '</h3>' +
    '<p class="mock-instructions">' + escape(section.description) + '</p>' +
    section.questions.map((question, number) => mockQuestion(question, mockSection, offset + number + 1)).join('') +
    '</section><div class="mock-actions">' +
    (index > 0 ? '<button class="button" type="button" data-mock-section="' + mockExam.sections[index - 1].id + '">上一部分</button>' : '') +
    (index < mockExam.sections.length - 1 ? '<button class="button" type="button" data-mock-section="' +
      mockExam.sections[index + 1].id + '">下一部分</button>' : '') +
    (!mockExam.submitted ? '<button class="study-cta" type="button" data-mock-action="check">交卷</button>' : '') +
    '</div><div id="mock-confirm" class="mock-confirm" hidden></div></div>';
}

function mockSaveStatus(message) {
  const status = document.querySelector('#mock-save-status');
  if (status) status.textContent = message;
}

function handleMockInput(event) {
  const field = event.target;
  const id = field.dataset.mockAnswer;
  if (view !== 'mock' || mockExam?.submitted || !id || mockSubmitting) return;
  mockExam.answers[id] = field.value;
  mockDrafts.set(id, field.value);
  document.querySelector('#mock-summary').textContent = '已答 ' + mockAnswerCount() + ' / ' + mockQuestionCount() + ' 题';
  clearTimeout(mockSaveTimer);
  mockSaveStatus('正在保存');
  mockSaveTimer = setTimeout(saveMockDrafts, mockSaveDelay);
}

function saveMockDrafts() {
  clearTimeout(mockSaveTimer);
  if (mockDrafts.size === 0) return mockSaveQueue;
  const changes = [...mockDrafts];
  mockDrafts.clear();
  mockSaveQueue = mockSaveQueue.then(async () => {
    for (const [id, value] of changes) {
      try {
        const saved = await requestMock({action:'save', id, value});
        if (saved.submitted) {
          mockExam = saved;
          mockDrafts.clear();
          if (view === 'mock') renderMock();
          return;
        }
      } catch {
        if (mockExam.answers[id] === value && !mockDrafts.has(id)) mockDrafts.set(id, value);
      }
    }
    mockSaveStatus(mockDrafts.size ? '有作答尚未保存' : '草稿已保存');
  });
  return mockSaveQueue;
}

async function handleMockScore(event) {
  const field = event.target;
  const id = field.dataset.mockScore;
  if (view !== 'mock' || !id) return;
  field.disabled = true;
  const value = field.value === '' ? null : Number(field.value);
  mockScoreQueue = mockScoreQueue.then(async () => {
    try {
      const saved = await requestMock({action:'score', id, value});
      mockExam.scores = saved.scores;
      mockExam.results = saved.results;
      const summary = document.querySelector('#mock-summary');
      if (summary) summary.textContent = mockScoreText();
      mockSaveStatus('自评分已保存');
    } catch {
      field.value = mockExam.scores[id] ?? '';
      mockSaveStatus('自评分未保存，请重试');
    } finally {
      field.disabled = false;
    }
  });
}

async function handleMockClick(event) {
  const button = event.target.closest('[data-mock-section], [data-mock-action]');
  if (!button || view !== 'mock' || mockSubmitting) return;
  const {mockAction, mockSection:target} = button.dataset;
  if (target) {
    saveMockDrafts();
    mockSection = target;
    renderMock();
    document.querySelector('#mock-section-title').focus({preventScroll:true});
    window.scrollTo(0, 0);
  } else if (mockAction === 'retry') {
    openMock();
  } else if (mockAction === 'check') {
    const box = document.querySelector('#mock-confirm');
    const blank = mockQuestionCount() - mockAnswerCount();
    box.innerHTML = '<p>' + (blank ? '还有 ' + blank + ' 题未作答。' : '所有题目均已作答。') +
      '交卷后锁定作答，显示客观题分数和主观题参考答案。</p>' +
      '<div class="mock-actions"><button class="study-cta" type="button" data-mock-action="submit">确认交卷</button>' +
      '<button class="button" type="button" data-mock-action="cancel">继续答题</button></div>';
    box.hidden = false;
    box.querySelector('button').focus();
  } else if (mockAction === 'cancel') {
    document.querySelector('#mock-confirm').hidden = true;
    document.querySelector('[data-mock-action="check"]').focus();
  } else if (mockAction === 'submit') {
    mockSubmitting = true;
    const controls = content.querySelectorAll('input, textarea, button');
    controls.forEach(control => { control.disabled = true; });
    try {
      await saveMockDrafts();
      if (mockDrafts.size) throw new Error('还有作答未保存，请重试交卷。');
      mockExam = await requestMock({action:'submit'});
      mockSection = 'choice';
      if (view === 'mock') {
        playStudySound('finish');
        renderMock();
        window.scrollTo(0, 0);
      }
    } catch (error) {
      mockSaveStatus(error.message);
    } finally {
      mockSubmitting = false;
      controls.forEach(control => { control.disabled = false; });
    }
  }
}
