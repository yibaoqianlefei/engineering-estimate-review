'use strict';

const pagesMockRevision = 2;
const pagesObjective = new Set(['choice', 'fill']);
let pagesExamPromise;

function getPagesExam() {
  pagesExamPromise ??= fetch('mock-exam.json').then(response => {
    if (!response.ok) throw new Error('暂时无法读取模拟卷。');
    return response.json();
  }).catch(error => {
    pagesExamPromise = null;
    throw error;
  });
  return pagesExamPromise;
}

function pagesBlankPaper() {
  return {answers:{}, scores:{}, submitted:false, revision:pagesMockRevision};
}

function pagesNormalizeAnswer(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s\u0085]+/gu, '')
    .replace(/^[。，、,.;；:：！？!?“”"‘’']+|[。，、,.;；:：！？!?“”"‘’']+$/gu, '');
}

function pagesExamView(exam, attempt) {
  const results = {objective:0, manual:0, pending:0};
  const sections = exam.sections.map(section => {
    const questions = section.questions.map(question => {
      const original = originalTeacherExercises[question.teacherOriginal];
      const {answer, aliases, teacherOriginal, ...visible} = question;
      if (original) visible.originalQuestion = original.question;
      if (!attempt.submitted) {
        return Object.fromEntries(Object.entries(visible).filter(([field]) =>
          ['id','points','prompt','options','extra','originalQuestion'].includes(field)));
      }
      if (original) visible.originalSolution = original.solution;
      if (answer !== undefined) visible.answer = answer;
      if (pagesObjective.has(section.id)) {
        const given = attempt.answers[question.id] || '';
        visible.correct = section.id === 'choice' ? answer === given :
          [answer, ...(aliases || [])].some(value => pagesNormalizeAnswer(value) === pagesNormalizeAnswer(given));
        if (visible.correct) results.objective += question.points;
      } else {
        if (!Object.hasOwn(attempt.scores, question.id)) results.pending += 1;
        results.manual += attempt.scores[question.id] || 0;
      }
      return visible;
    });
    return {...section, questions, points:questions.reduce((sum, item) => sum + item.points, 0)};
  });
  const {answers, scores, submitted} = attempt;
  return {title:exam.title, sections, answers, scores, submitted, hasPriorPaper:Object.hasOwn(attempt,'archive'),
    results:submitted ? results : null};
}

function updatePagesPaper(exam, attempt, {action, id, value}) {
  if (action === 'submit') {
    if (attempt.submitted) return;
    attempt.submitted = true;
    for (const section of exam.sections.filter(section => !pagesObjective.has(section.id))) {
      for (const question of section.questions) {
        if (!attempt.answers[question.id]) attempt.scores[question.id] = 0;
      }
    }
    return;
  }
  const section = exam.sections.find(section => section.questions.some(question => question.id === id));
  if (!section) throw new Error('无法识别这道题。');
  const question = section.questions.find(question => question.id === id);
  if (action === 'save' && typeof value === 'string') {
    if (attempt.submitted) return;
    const text = value.trim();
    if (Array.from(text).length > (pagesObjective.has(section.id) ? 120 : 1200) ||
      (section.id === 'choice' && !['', 'A', 'B', 'C', 'D'].includes(text))) throw new Error('答案格式有误。');
    if (text) attempt.answers[id] = text;
    else delete attempt.answers[id];
    return;
  }
  if (action === 'score' && attempt.submitted && !pagesObjective.has(section.id) && attempt.answers[id]) {
    if (value === null) delete attempt.scores[id];
    else if (Number.isInteger(value) && value >= 0 && value <= question.points) attempt.scores[id] = value;
    else throw new Error('自评分超出本题分值。');
    return;
  }
  throw new Error('无法保存这条模拟卷记录。');
}
