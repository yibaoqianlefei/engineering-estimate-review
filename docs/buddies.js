'use strict';

const studyBuddies = {
  bunny:{name:'小兔', tips:['先把答案盖住，试着用自己的话讲一遍。', '遇到相近的概念，试着各说一个区别。'],
    review:['先抓题目里的关键词，再把遗漏的一点补上。', '等下一次复练时，试试先口述，再核对。'], shortcut:'#quiz', shortcutText:'去自测'},
  bear:{name:'小熊', tips:['先认清计算基数和单位，再把公式写下来。', '算出结果后，留一点时间检查单位和取位。'],
    review:['把已知量、公式和代入过程分开检查。', '先看是哪一步卡住了，下次从那一步重新算。'], shortcut:'#focus-calculation', shortcutText:'练计算'},
};
const buddyByPlayer = {'马韶涵':'bear', '刘俊飞':'bunny'};

function renderStudyBuddies(slot, {message = '点点玩偶，听一句复习提示。', mood = '', calculationReady = true, topic = ''} = {}) {
  const ownBuddy = buddyByPlayer[competition.player];
  const pair = slot === 'home' || slot === 'mastery';
  const ids = pair ? [ownBuddy, ownBuddy === 'bear' ? 'bunny' : 'bear'] : [ownBuddy];
  const statusId = 'buddy-message-' + slot;
  return '<div class="study-buddies study-buddies--' + slot + '" data-buddy-panel="' + slot +
    '" data-buddy-mood="' + mood + '" data-buddy-topic="' + topic + '" data-calculation-ready="' + calculationReady + '">' +
    '<div class="buddy-pair" role="group" aria-label="复习搭子">' + ids.map(id => {
      const {name} = studyBuddies[id];
      return '<button type="button" class="buddy-button" data-buddy="' + id + '" aria-controls="' + statusId +
        '" aria-label="和' + name + '打个招呼"' + (id === ownBuddy ? ' data-own-buddy aria-description="你的陪练"' : '') +
        '><span class="buddy-portrait" aria-hidden="true">' +
        '<img src="images/study-buddies.webp" alt="" width="768" height="512"></span>' +
        '<span class="buddy-name" aria-hidden="true">' + name + '</span></button>';
    }).join('') + '</div><div class="buddy-speech"><p id="' + statusId + '" data-buddy-message role="status" aria-atomic="true">' +
    escape(message) + '</p><a class="buddy-shortcut" hidden></a></div></div>';
}

function renderBuddyVerdict(correct, isCalculation) {
  const {name} = studyBuddies[buddyByPlayer[competition.player]];
  const message = correct ? '这一题答对啦！' : isCalculation ? '再做这题时，先标出基数和单位。' :
    '下次先说关键词，再补完整。';
  return renderStudyBuddies('feedback', {topic:isCalculation ? 'bear' : 'bunny',
    mood:correct ? 'right' : 'review', message:name + '：' + message});
}

function respondToBuddy(event) {
  const button = event.target.closest('[data-buddy]');
  if (!button) return;
  const panel = button.closest('[data-buddy-panel]');
  const id = button.dataset.buddy;
  const buddy = studyBuddies[id];
  const mascot = button.querySelector('.buddy-portrait');
  const hints = studyBuddies[panel.dataset.buddyTopic || id];
  const tips = panel.dataset.buddyMood === 'review' ? hints.review : hints.tips;
  const step = Number(button.dataset.buddyStep ?? 0);
  panel.querySelector('[data-buddy-message]').textContent = buddy.name + '：' + tips[step];
  button.dataset.buddyStep = (step + 1) % tips.length;
  if (['home', 'mastery'].includes(panel.dataset.buddyPanel)) {
    const link = panel.querySelector('.buddy-shortcut');
    const browse = id === 'bear' && panel.dataset.calculationReady === 'false';
    link.href = browse ? '#exercises' : buddy.shortcut;
    link.textContent = browse ? '看 PPT 原题' : buddy.shortcutText;
    link.hidden = false;
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && mascot.animate) {
    mascot.getAnimations().forEach(animation => animation.cancel());
    const motion = id === 'bunny' ? ['translateY(0)', 'translateY(-10px) rotate(-7deg)', 'translateY(0)'] :
      ['rotate(0)', 'rotate(-12deg) translateY(-4px)', 'rotate(8deg)', 'rotate(0)'];
    mascot.animate(motion.map(transform => ({transform})), {duration:440, easing:'ease-in-out'});
  }
}

document.querySelector('#content').addEventListener('click', respondToBuddy);
