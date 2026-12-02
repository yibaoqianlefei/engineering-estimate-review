'use strict';

function pagesRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('备份内容不完整或已损坏。');
  return value;
}

function pagesBackupIds(values, allowed) {
  if (!Array.isArray(values) || values.some(id => !allowed.has(id))) throw new Error('备份含有无法识别的学习记录。');
  return [...new Set(values)].sort();
}

function pagesBackupPaper(raw, exam) {
  const input = pagesRecord(raw);
  if (typeof input.submitted !== 'boolean') throw new Error('备份中的模拟卷状态有误。');
  const output = pagesBlankPaper();
  for (const [id, value] of Object.entries(pagesRecord(input.answers))) updatePagesPaper(exam, output, {action:'save', id, value});
  if (input.submitted) updatePagesPaper(exam, output, {action:'submit'});
  for (const [id, value] of Object.entries(pagesRecord(input.scores))) {
    if (value === 0 && output.scores[id] === 0 && !output.answers[id]) continue;
    if (!Number.isInteger(value)) throw new Error('备份中的模拟卷自评分有误。');
    updatePagesPaper(exam, output, {action:'score', id, value});
  }
  return output;
}

function readPagesBackup(data, player, exam) {
  pagesRecord(data);
  if (data.format !== 'cost-study' || data.version !== 1) throw new Error('请选择本站导出的第 1 版 JSON 备份。');
  if (data.name !== player) throw new Error('这份备份属于另一个姓名，请先换成相应的档案。');
  const profile = pagesRecord(data.profile);
  const mastered = pagesBackupIds(profile.mastered, pagesNoteIds);
  const done = pagesBackupIds(profile.done, pagesExerciseIds);
  const last = profile.last ?? null;
  if (last !== null && !pagesExerciseIds.has(last)) throw new Error('备份中的教师习题进度有误。');
  const attempts = {};
  for (const [id, record] of Object.entries(pagesRecord(profile.attempts))) {
    if (!pagesChallenges.has(id) || typeof record?.first !== 'boolean' || typeof record?.last !== 'boolean') {
      throw new Error('备份中的练习判定记录有误。');
    }
    attempts[id] = {first:record.first, last:record.last};
  }
  const mastery = {};
  for (const [id, record] of Object.entries(pagesRecord(profile.mastery === undefined ? {} : profile.mastery))) {
    if (!pagesChallenges.has(id) || ![0,1,2].includes(record?.level) || !Number.isInteger(record.due) ||
      record.due < 0 || record.due > 4294967295 || (record.level === 1) !== (record.due > 0)) {
      throw new Error('备份中的掌握进度有误。');
    }
    mastery[id] = {level:record.level, due:record.due};
  }
  const mock = pagesBackupPaper(profile.mock, exam);
  if (profile.mock.revision == null) {
    const {revision, ...old} = mock;
    const calculated = new Set(exam.sections.find(section => section.id === 'calculate').questions.map(question => question.id));
    mock.answers = Object.fromEntries(Object.entries(mock.answers).filter(([id]) => !calculated.has(id)));
    if (old.submitted || Object.keys(old.answers).length !== Object.keys(mock.answers).length) mock.archive = old;
    mock.submitted = false;
    mock.scores = {};
  } else if (profile.mock.revision !== pagesMockRevision) throw new Error('备份中的模拟卷版本暂不支持。');
  else if (Object.hasOwn(profile.mock, 'archive')) {
    const {revision, ...old} = pagesBackupPaper(profile.mock.archive, exam);
    mock.archive = old;
  }
  return {mastered, done, last, attempts, mastery, mock};
}

function equalPagesRecords(a, b) {
  return Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(key => a[key] === b[key]);
}

function mergePagesBackup(local, incoming) {
  const overlap = Object.keys(incoming.attempts).filter(id => Object.hasOwn(local.attempts, id) &&
    !equalPagesRecords(incoming.attempts[id], local.attempts[id]));
  const importRecall = Object.fromEntries(Object.entries(incoming.mastery).filter(([id]) =>
    !Object.hasOwn(local.attempts, id) || (Object.hasOwn(incoming.attempts, id) && !overlap.includes(id))));
  const merged = {
    ...local,
    mastered:[...new Set([...local.mastered, ...incoming.mastered])].sort(),
    done:[...new Set([...local.done, ...incoming.done])].sort(),
    attempts:{...incoming.attempts, ...local.attempts},
    mastery:{...importRecall, ...local.mastery},
    last:local.last || incoming.last,
  };
  const current = local.mock;
  const other = incoming.mock;
  let result = 'unchanged';
  if (!current.submitted && !Object.keys(current.answers).length) {
    if (other.submitted || Object.keys(other.answers).length) {
      merged.mock = other;
      result = other.submitted ? 'submitted' : 'draft';
    }
  } else if (!current.submitted && !other.submitted) {
    const answers = {...other.answers, ...current.answers};
    if (!equalPagesRecords(answers, current.answers)) {
      merged.mock = {...current, answers};
      result = 'draft';
    }
  } else if (current.submitted && other.submitted && equalPagesRecords(current.answers, other.answers)) {
    const scores = {...other.scores, ...current.scores};
    if (!equalPagesRecords(scores, current.scores)) {
      merged.mock = {...current, scores};
      result = 'review';
    }
  } else if (Object.keys(other.answers).length || other.submitted) result = 'kept-local';
  const archive = current.archive || other.archive;
  if (archive) merged.mock = {...merged.mock, archive};
  return {merged, summary:{
    mastered:merged.mastered.length - local.mastered.length, done:merged.done.length - local.done.length,
    attempts:Object.keys(merged.attempts).length - Object.keys(local.attempts).length, kept_attempts:overlap.length,
    mastery:Object.keys(merged.mastery).length - Object.keys(local.mastery).length, mock:result,
  }};
}
