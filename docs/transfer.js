'use strict';

const maxTransferBytes = 200 * 1024;
let selectedBackup = null;
let transferSelection = 0;
const paperTransferText = {
  unchanged:'模拟卷没有新增记录。',
  draft:'模拟卷会补入缺少的草稿。',
  submitted:'会导入已交卷的模拟卷及自评分。',
  review:'会补入同一份模拟卷缺少的自评分。',
  'kept-local':'两边的模拟卷不同，保留本机试卷。',
};

function renderTransfer() {
  selectedBackup = null;
  transferSelection += 1;
  content.innerHTML = '<div class="transfer-room">' + header('数据迁移', competition.player + '的复习记录') +
    '<div class="transfer-grid"><section class="card transfer-panel"><h3>导出备份</h3>' +
    '<p>下载知识卡、习题、掌握清单、模拟卷和当前专注练习的 JSON 备份。</p>' +
    '<button class="study-cta" type="button" data-transfer="export">下载我的备份</button></section>' +
    '<section class="card transfer-panel"><h3>导入备份</h3><p>选择同一姓名的备份。系统补齐缺少的记录，冲突时保留当前浏览器中的记录。</p>' +
    '<label class="transfer-file">选择 JSON 备份<input type="file" accept=".json,application/json" data-transfer-file></label>' +
    '<div id="transfer-preview" class="transfer-preview" hidden></div></section></div>' +
    '<p id="transfer-status" class="transfer-status" role="status"></p></div>';
}

function showTransferStatus(message) {
  const status = document.querySelector('#transfer-status');
  if (status) status.textContent = message;
}

async function transferRequest(action, backup) {
  const options = action ? {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({player:competition.player, action, backup})
  } : {cache:'no-store'};
  const response = await pagesRequest('/api/transfer', options);
  if (response.status === 401 || response.status === 409) {
    location.reload();
    throw new Error('请重新输入姓名。');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '迁移失败，请重试。');
  return result;
}

async function flushTransferProgress() {
  await Promise.all([pendingProgress, saveMockDrafts(), mockScoreQueue]);
  if (mockDrafts.size) throw new Error('还有模拟卷作答未保存，请稍后重试。');
}

function restorableFocus(backup) {
  const imported = validatedFocusRound(backup.focus);
  const here = focusRound || loadFocusRound();
  const hasActiveRound = here && here.index < here.ids.length &&
    (here.index > 0 || here.results.length > 0 || here.drafts.some(draft => draft.trim()));
  return imported && imported.index < imported.ids.length && !hasActiveRound ? imported : null;
}

function describeTransfer(summary, backup, preview) {
  return '知识卡 +' + summary.mastered + ' 张 · 已做习题 +' + summary.done + ' 题 · 判定记录 +' + summary.attempts + ' 条。' +
    (summary.mastery ? ' 掌握清单新增 ' + summary.mastery + ' 条验证记录。' : '') +
    (summary.kept_attempts ? ' ' + summary.kept_attempts + ' 条冲突判定保留当前浏览器中的记录。' : '') +
    ' ' + paperTransferText[summary.mock] +
    (preview && restorableFocus(backup) ? ' 会恢复备份里的未完成专注练习。' : '');
}

async function handleTransferFile(event) {
  const field = event.target;
  if (view !== 'transfer' || !field.hasAttribute('data-transfer-file')) return;
  const file = field.files[0];
  const selection = ++transferSelection;
  selectedBackup = null;
  document.querySelector('#transfer-preview').hidden = true;
  if (!file) return;
  showTransferStatus('正在检查备份…');
  try {
    if (file.size > maxTransferBytes) throw new Error('备份文件超过 200 KB。');
    let backup;
    try { backup = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); }
    catch { throw new Error('文件不是有效的 JSON 备份。'); }
    await flushTransferProgress();
    const {summary} = await transferRequest('preview', backup);
    if (selection !== transferSelection || view !== 'transfer') return;
    selectedBackup = backup;
    showTransferStatus('');
    const box = document.querySelector('#transfer-preview');
    box.innerHTML = '<p>' + escape(describeTransfer(summary, backup, true)) + '</p>' +
      '<button class="button" type="button" data-transfer="import">确认导入</button>';
    box.hidden = false;
  } catch (error) {
    if (view === 'transfer' && selection === transferSelection) showTransferStatus(error.message);
  }
}

async function handleTransferClick(event) {
  const button = event.target.closest('[data-transfer]');
  if (!button || view !== 'transfer') return;
  const action = button.dataset.transfer;
  const backupToImport = selectedBackup;
  if (action === 'import' && !backupToImport) return;
  const fileInput = document.querySelector('[data-transfer-file]');
  button.disabled = true;
  fileInput.disabled = true;
  try {
    await flushTransferProgress();
    if (action === 'export') {
      const backup = await transferRequest();
      const round = focusRound || loadFocusRound();
      if (round) backup.focus = round;
      const blob = new Blob([JSON.stringify(backup, null, 2)], {type:'application/json;charset=utf-8'});
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = '工程估价备份-' + backup.name + '-' + backup.exported_at.slice(0, 10) + '.json';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      if (view === 'transfer') showTransferStatus('备份已生成。');
    } else {
      const {summary, state} = await transferRequest('import', backupToImport);
      applyCompetition(state);
      mockExam = null;
      exerciseId = state.profile.last || exerciseId;
      const round = restorableFocus(backupToImport);
      if (round) {
        focusRound = round;
        revealingFocusAnswer = false;
        saveFocusRound();
      }
      if (view === 'transfer') {
        renderTransfer();
        showTransferStatus('导入完成。' + describeTransfer(summary, backupToImport, false) + (round ? ' 已恢复专注练习。' : ''));
      }
      playStudySound('right');
    }
  } catch (error) {
    if (view === 'transfer') showTransferStatus(error.message);
  } finally {
    button.disabled = false;
    fileInput.disabled = false;
  }
}
