(() => {
  'use strict';

  const names = ['马韶涵', '刘俊飞'];
  const requiredKeys = ['engineering-cost-notebook-v1', 'engineering-cost-practice-v1', 'engineering-cost-exam-v1', 'engineering-cost-mastery-v1', 'engineering-cost-calculation-quest-v1', 'engineering-cost-memory-coach-v1'];
  const keys = [...requiredKeys, 'engineering-cost-tutor-v1', 'engineering-cost-memory-quest-v1', 'engineering-cost-mistakes-v1'];
  const hosting = document.querySelector('meta[name="cost-study-hosting"]')?.content;
  const privateSite = hosting === 'private';
  const hosted = hosting === 'static' || privateSite;
  const shared = !hosted && (location.protocol === 'http:' || location.protocol === 'https:');
  // Keep the existing session key for the private site so returning learners stay signed in.
  const sessionKey = `cost-study-person-v1:${privateSite ? 'ranking' : shared ? 'shared' : hosted ? 'pages' : 'file'}`;
  const gate = document.querySelector('#profile-gate');
  const form = document.querySelector('#profile-form');
  const field = document.querySelector('#profile-name');
  const message = document.querySelector('#profile-message');
  let current = null;
  let token = '';
  let snapshot = {};
  let queue = Promise.resolve();
  const pending = new Map();
  let settle;
  const ready = new Promise(resolve => { settle = resolve; });

  function storageKey(name, key) { return `cost-study:${name}:${key}`; }

  function stored(name, key) {
    try { return JSON.parse(localStorage.getItem(storageKey(name, key)) ?? 'null'); }
    catch { return null; }
  }

  async function request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers.Authorization = `Bearer ${token}`;
    const result = await fetch(`/api/${path}`, { ...options, headers, cache: 'no-store' });
    if (!result.ok) throw new Error(`无法读取共享进度（${result.status}）`);
    return result.json();
  }

  function showApp(name, data) {
    current = name;
    snapshot = shared ? Object.fromEntries(keys.map(key => [key, data[key] ?? null])) : {};
    try { sessionStorage.setItem(sessionKey, JSON.stringify({ name, token })); } catch { /* optional session continuation */ }
    const profileSwitch = document.querySelector('#profile-switch');
    profileSwitch.querySelector('span').textContent = name;
    profileSwitch.querySelector('img').src = name === '马韶涵' ? 'assets/buddy-bear.png' : 'assets/buddy-rabbit.png';
    gate.hidden = true;
    document.querySelector('.rail').hidden = false;
    document.querySelector('.workspace').hidden = false;
    if (shared) document.querySelector('.rail-footer').textContent = '两人进度保存在启动网站的电脑上';
    settle();
  }

  async function enter(name) {
    if (!names.includes(name)) { message.textContent = '请输入已登记的姓名。'; field.focus(); return; }
    if (!shared && !privateSite) { showApp(name, {}); return; }
    form.querySelector('button').disabled = true;
    try {
      if (privateSite) {
        const result = await request('learner');
        if (result.name === name) showApp(name, {});
        else { message.textContent = '请输入当前账号对应的姓名。'; field.focus(); }
        return;
      }
      const result = await request('login', { method: 'POST', body: JSON.stringify({ name }) });
      token = result.token;
      showApp(name, result.data);
    } catch {
      message.textContent = privateSite ? '暂时无法核对站点账号，请重新登录后再试。' : '未连上本地学习站。请使用启动脚本重新打开。';
    } finally { form.querySelector('button').disabled = false; }
  }

  async function restore() {
    try {
      const value = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
      if (names.includes(value?.name)) {
        if (privateSite) {
          const result = await request('learner');
          if (result.name === value.name) { showApp(value.name, {}); return; }
        }
        else if (!shared) { showApp(value.name, {}); return; }
        if (value.token) {
          token = value.token;
          const result = await request('profile');
          if (result.name === value.name) { showApp(result.name, result.data); return; }
        }
      }
    } catch { /* a new server session requires the name again */ }
    token = '';
    gate.hidden = false;
    field.focus();
  }

  function get(key) { return shared ? snapshot[key] ?? null : stored(current, key); }

  function set(key, value) {
    if (!keys.includes(key)) throw new Error('Unknown profile key');
    if (!shared) { localStorage.setItem(storageKey(current, key), JSON.stringify(value)); return; }
    snapshot[key] = value;
    pending.set(key, JSON.stringify({ key, value }));
    flush();
  }

  function flush() {
    queue = queue.catch(() => {}).then(async () => {
      for (const [key, body] of pending) {
        await request('profile', { method: 'PUT', body, keepalive: true });
        if (pending.get(key) === body) pending.delete(key);
      }
      document.querySelector('.rail-footer').textContent = '两人进度保存在启动网站的电脑上';
    }).catch(() => {
      document.querySelector('.rail-footer').textContent = '共享进度暂未同步，继续作答时会重试。';
      throw new Error('Progress write failed');
    });
    queue.catch(() => {});
  }

  function setupBackup() {
    const dialog = document.querySelector('#study-backup-dialog');
    const output = dialog.querySelector('#study-backup-message');
    const fileField = dialog.querySelector('#study-backup-file');
    const preview = dialog.querySelector('#study-backup-preview');
    const description = dialog.querySelector('#study-backup-description');
    const exportButton = dialog.querySelector('#study-backup-export');
    const pickButton = dialog.querySelector('#study-backup-pick');
    const restoreButton = dialog.querySelector('#study-backup-restore');
    const format = 'engineering-cost-study-backup';
    const restoreNotice = `${sessionKey}:restored`;
    const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
    const valid = [
      value => Array.isArray(value) && value.every(item => typeof item === 'string'),
      value => object(value.records) && object(value.days) && object(value.extras),
      value => Array.isArray(value.history) && (value.attempt === null || object(value.attempt?.answers)),
      value => object(value.records) && (value.draft === null || (typeof value.draft?.id === 'string' && Array.isArray(value.draft.checked) && typeof value.draft.text === 'string')),
      value => object(value.levels) && (value.drafts === undefined || object(value.drafts)),
      value => object(value.memory) && object(value.blue),
      value => Object.entries(value).every(([page, run]) => /^(?:[1-8]|10|11)$/.test(page) && object(run?.steps) && Number.isInteger(run.index) && run.index >= 0 && run.index < (['5','6','7','8','11'].includes(page) ? 4 : 3)),
      value => object(value.records) && object(value.matches) &&
        Object.entries(value.records).every(([id, mark]) => /^c[1-8]s\d+:(?:[gb]\d+|blue)$/.test(id) && object(mark) &&
          Number.isInteger(mark.streak) && mark.streak >= 0 && mark.streak <= 3 && /^\d{4}-\d{2}-\d{2}$/.test(mark.due)) &&
        Object.entries(value.matches).every(([id, mark]) => /^[a-z-]{1,40}$/.test(id) && mark === true) &&
        (value.journey == null || (object(value.journey) && Array.isArray(value.journey.ids) && value.journey.ids.length > 0 &&
          value.journey.ids.length <= 100 && new Set(value.journey.ids).size === value.journey.ids.length &&
          value.journey.ids.every(id => /^c[1-8]s\d+:(?:g\d+|blue)$/.test(id)) &&
          Array.isArray(value.journey.results) && value.journey.results.length <= value.journey.ids.length &&
          value.journey.results.every(result => typeof result === 'boolean'))),
      value => object(value.records) && Object.entries(value.records).every(([id, entry]) =>
        /^(?:c[1-8]s\d+:(?:g\d+|blue)|calc:(?:[1-8]|10|11)|exam:(?:calc|fill|choice|short):[a-z-]+)$/.test(id) &&
        object(entry) && entry.id === id && ['memory', 'calculation', 'exam'].includes(entry.kind) &&
        ['title', 'category', 'note'].every(field => typeof entry[field] === 'string' && entry[field].length <= 350) &&
        Array.isArray(entry.missing) && entry.missing.length <= 30 && entry.missing.every(label => typeof label === 'string' && label.length <= 350) &&
        typeof entry.pending === 'boolean' && typeof entry.pinned === 'boolean' && Number.isInteger(entry.count) && entry.count > 0 &&
        Number.isFinite(Date.parse(entry.last))),
    ];
    let candidate;
    let fileRead = 0;
    let busy = false;

    const setBusy = next => {
      busy = next;
      for (const button of [exportButton, pickButton, restoreButton, dialog.querySelector('[method="dialog"] button')]) button.disabled = next;
    };

    const flushSaved = async () => { if (pending.size) flush(); await queue; };

    async function exportData() {
      await flushSaved();
      const source = shared ? (await request('profile')).data : Object.fromEntries(keys.map(key => [key, get(key)]));
      const savedAt = new Date().toISOString();
      const data = Object.fromEntries(keys.map(key => [key, source[key] ?? null]));
      const bundle = { format, version: 1, name: current, savedAt, data };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `工程造价复习-${current}-${savedAt.slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function restoreLocal(data) {
      const previous = keys.map(key => localStorage.getItem(storageKey(current, key)));
      const write = values => {
        for (const key of keys) localStorage.removeItem(storageKey(current, key));
        keys.forEach((key, index) => {
          if (values[index] !== null) localStorage.setItem(storageKey(current, key), values[index]);
        });
      };
      try { write(keys.map(key => data[key] == null ? null : JSON.stringify(data[key]))); }
      catch (error) { write(previous); throw error; }
    }

    function openBackup(message = '') {
      dialog.querySelector('#study-backup-person').textContent = current;
      candidate = null;
      fileRead += 1;
      preview.hidden = true;
      fileField.value = '';
      output.textContent = message;
      if (!dialog.open) dialog.showModal();
    }

    document.querySelector('#study-backup-open').addEventListener('click', () => openBackup());
    dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
    exportButton.addEventListener('click', async () => {
      setBusy(true);
      try { await exportData(); output.textContent = '备份已生成，请在浏览器下载记录里查看。'; }
      catch { output.textContent = '备份未生成。请检查浏览器存储或本地共享站连接后重试。'; }
      finally { setBusy(false); }
    });
    pickButton.addEventListener('click', () => fileField.click());
    fileField.addEventListener('change', async () => {
      const file = fileField.files[0];
      if (!file) return;
      const requestId = ++fileRead;
      candidate = null;
      preview.hidden = true;
      fileField.value = '';
      output.textContent = '';
      try {
        if (file.size > 1_000_000) throw new Error('Backup too large');
        const backup = JSON.parse(await file.text(), (key, value) => {
          if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('Invalid key');
          return value;
        });
        if (requestId !== fileRead || !dialog.open) return;
        if (backup?.format !== format || backup.version !== 1 || !names.includes(backup.name) || !object(backup.data) ||
          !Number.isFinite(Date.parse(backup.savedAt)) || requiredKeys.some(key => !Object.hasOwn(backup.data, key)) ||
          Object.keys(backup.data).some(key => !keys.includes(key)) ||
          keys.some((key, index) => backup.data[key] != null && ((index > 0 && !object(backup.data[key])) || !valid[index](backup.data[key])))) throw new Error('Invalid backup');
        if (backup.name !== current) {
          output.textContent = `这是 ${backup.name} 的备份。请切换到该姓名后重新导入。`;
          return;
        }
        candidate = Object.fromEntries(keys.map(key => [key, backup.data[key] ?? null]));
        const date = new Date(backup.savedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
        description.textContent = `${backup.name} 的进度备份 · ${date}（北京时间）`;
        preview.hidden = false;
        restoreButton.focus();
      } catch {
        if (requestId === fileRead) output.textContent = '无法读取这份备份，请选择由本站下载的进度 JSON 文件。';
      }
    });
    restoreButton.addEventListener('click', async () => {
      if (!candidate || busy) return;
      setBusy(true);
      try {
        if (shared) { await flushSaved(); await request('restore', { method: 'PUT', body: JSON.stringify({ name: current, data: candidate }) }); }
        else restoreLocal(candidate);
        try { sessionStorage.setItem(restoreNotice, current); } catch { /* Import has already succeeded. */ }
        location.reload();
      } catch {
        output.textContent = '这次导入未完成。请检查浏览器存储或重启本地共享站后重试。';
        setBusy(false);
      }
    });
    ready.then(() => {
      try {
        if (sessionStorage.getItem(restoreNotice) !== current) return;
        sessionStorage.removeItem(restoreNotice);
        openBackup('进度已导入，可以继续学习。');
      } catch { /* The restored data is still available. */ }
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    message.textContent = '';
    enter(field.value.trim());
  });

  document.querySelector('#profile-switch').addEventListener('click', async () => {
    if (shared && pending.size) flush();
    try { await queue; } catch { return; }
    try { sessionStorage.removeItem(sessionKey); } catch { /* optional session */ }
    if (shared) await request('logout', { method: 'POST' }).catch(() => {});
    location.reload();
  });

  window.StudyProfiles = { ready, get, set, shared, hosted, get name() { return current; } };
  setupBackup();
  restore();
})();
