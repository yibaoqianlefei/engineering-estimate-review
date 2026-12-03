(() => {
  'use strict';

  const names = ['马韶涵', '刘俊飞'];
  const keys = ['engineering-cost-notebook-v1', 'engineering-cost-practice-v1', 'engineering-cost-exam-v1', 'engineering-cost-mastery-v1', 'engineering-cost-calculation-quest-v1', 'engineering-cost-memory-coach-v1'];
  const hosted = document.querySelector('meta[name="cost-study-hosting"]')?.content === 'static';
  const shared = !hosted && (location.protocol === 'http:' || location.protocol === 'https:');
  const sessionKey = `cost-study-person-v1:${shared ? 'shared' : hosted ? 'pages' : 'file'}`;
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
    if (!shared) { showApp(name, {}); return; }
    form.querySelector('button').disabled = true;
    try {
      const result = await request('login', { method: 'POST', body: JSON.stringify({ name }) });
      token = result.token;
      showApp(name, result.data);
    } catch {
      message.textContent = '未连上本地学习站。请使用启动脚本重新打开。';
    } finally { form.querySelector('button').disabled = false; }
  }

  async function restore() {
    try {
      const value = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
      if (names.includes(value?.name)) {
        if (!shared) { showApp(value.name, {}); return; }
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

  async function leaderboard() {
    if (shared) {
      if (pending.size) flush();
      await queue.catch(() => {});
      return request('competition');
    }
    return names.map(name => {
      const days = stored(name, keys[1])?.days ?? {};
      return { name, days: Object.fromEntries(Object.entries(days).map(([date, day]) => [date, day.correctIds?.length ?? 0])) };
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

  window.StudyProfiles = { ready, get, set, leaderboard, shared, hosted, get name() { return current; } };
  restore();
})();
