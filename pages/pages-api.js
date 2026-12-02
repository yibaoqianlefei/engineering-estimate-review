'use strict';

const pagesPlayerKey = 'cost-study-pages-player';
const pagesProgressKey = 'cost-study-pages-progress:v1:' + location.pathname.replace(/index\.html$/, '');
const pagesPlayers = ['马韶涵', '刘俊飞'];
const pagesNoteIds = new Set(notes.map(note => note.id));
const pagesExerciseIds = new Set(exercises.map(item => item.id));
const pagesChallenges = new Map([
  ...notes.map(note => ['quiz:' + note.id, note.type]),
  ...exercises.map(item => ['exercise:' + item.id, '计算']),
]);

function pagesProfiles() {
  const stored = JSON.parse(localStorage.getItem(pagesProgressKey) || '{}');
  return Object.fromEntries(pagesPlayers.map(name => [name, {
    mastered:[], done:[], last:null, attempts:{}, mastery:{}, mock:pagesBlankPaper(), ...stored[name],
  }]));
}

function pagesPoints(key, correct) {
  return pagesChallenges.get(key) === '计算' ? (correct ? 6 : -2) : (correct ? 3 : -1);
}

function pagesState(player, profiles) {
  const {mock, ...profile} = profiles[player];
  const standings = pagesPlayers.map(name => {
    const attempts = Object.entries(profiles[name].attempts);
    return {name, score:attempts.reduce((sum, [key, entry]) => sum + pagesPoints(key, entry.first), 0),
      answered:attempts.length, correct:attempts.filter(([, entry]) => entry.first).length};
  });
  return {player, profile, standings};
}

function updatePagesProgress(profile, {action, id, value}) {
  if (action === 'last' && pagesExerciseIds.has(id)) {
    profile.last = id;
    return 0;
  }
  if (action === 'grade' && pagesChallenges.has(id) && typeof value === 'boolean') {
    const first = !Object.hasOwn(profile.attempts, id);
    profile.attempts[id] = {first:first ? value : profile.attempts[id].first, last:value};
    const record = profile.mastery[id];
    const now = Math.floor(Date.now() / 1000);
    if (!value) profile.mastery[id] = {level:0, due:0};
    else if (!record?.level) {
      const shanghaiMidnight = (Math.floor((now + 28800) / 86400) + 1) * 86400 - 28800;
      profile.mastery[id] = {level:1, due:Math.max(now + 43200, shanghaiMidnight)};
    } else if (record.level === 1 && now >= record.due) profile.mastery[id] = {level:2, due:0};
    return first ? pagesPoints(id, value) : 0;
  }
  const valid = (action === 'mastered' && pagesNoteIds.has(id)) || (action === 'done' && pagesExerciseIds.has(id));
  if (valid && typeof value === 'boolean') {
    const entries = new Set(profile[action]);
    if (value) entries.add(id);
    else entries.delete(id);
    profile[action] = [...entries].sort();
    return 0;
  }
  throw new Error('无法识别这条练习记录。');
}

function showPagesLogin() {
  location.replace('login.html' + location.hash);
}

async function pagesRequest(path, options = {}) {
  const player = sessionStorage.getItem(pagesPlayerKey);
  if (!pagesPlayers.includes(player)) {
    showPagesLogin();
    return new Promise(() => {});
  }
  try {
    const post = options.method === 'POST';
    const data = post ? JSON.parse(options.body) : {};
    if (post && data.player !== player) return Response.json({error:'请重新选择姓名。'}, {status:409});
    const exam = path === '/api/mock' || (path === '/api/transfer' && post) ? await getPagesExam() : null;
    function handle() {
      const profiles = pagesProfiles();
      const profile = profiles[player];
      let result;
      if (path === '/api/state' && !post) result = pagesState(player, profiles);
      else if (path === '/api/progress' && post) {
        const delta = updatePagesProgress(profile, data);
        result = {...pagesState(player, profiles), delta};
      } else if (path === '/api/mock') {
        if (post) updatePagesPaper(exam, profile.mock, data);
        result = pagesExamView(exam, profile.mock);
      } else if (path === '/api/transfer' && !post) {
        result = {format:'cost-study', version:1, name:player, exported_at:new Date().toISOString(), profile};
      } else if (path === '/api/transfer' && ['preview','import'].includes(data.action)) {
        const incoming = readPagesBackup(data.backup, player, exam);
        const {merged, summary} = mergePagesBackup(profile, incoming);
        result = {summary};
        if (data.action === 'import') {
          profiles[player] = merged;
          result.state = pagesState(player, profiles);
        }
      } else return Response.json({error:'地址不存在。'}, {status:404});
      if (post && data.action !== 'preview') localStorage.setItem(pagesProgressKey, JSON.stringify(profiles));
      return Response.json(result);
    }
    return post && navigator.locks ? await navigator.locks.request(pagesProgressKey, handle) : handle();
  } catch (error) {
    return Response.json({error:error.message}, {status:400});
  }
}

document.querySelector('[data-pages-logout]').addEventListener('submit', event => {
  event.preventDefault();
  sessionStorage.removeItem(pagesPlayerKey);
  location.replace('login.html#race');
});
