'use strict';

const soundPreference = 'cost-study-sound';
let soundEnabled = true;
let studyAudio;
try {
  soundEnabled = localStorage.getItem(soundPreference) !== 'off';
} catch {
  // The toggle still works for this page.
}

const sounds = {
  tap: [[392, 0, .045]],
  reveal: [[440, 0, .06], [587, .048, .085]],
  right: [[523, 0, .08], [659, .065, .08], [784, .13, .13]],
  review: [[440, 0, .08], [349, .085, .105]],
  finish: [[392, 0, .075], [523, .07, .075], [659, .14, .075], [784, .21, .17]],
};

function unlockStudyAudio() {
  if (!soundEnabled) return null;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  try {
    studyAudio ||= new Audio();
    if (studyAudio.state === 'suspended') studyAudio.resume().catch(() => {});
    return studyAudio;
  } catch {
    return null;
  }
}

function playStudySound(name) {
  const context = unlockStudyAudio();
  if (!context) return;
  const play = () => {
    if (!soundEnabled || context.state !== 'running') return;
    const start = context.currentTime + .012;
    for (const [frequency, offset, duration] of sounds[name]) {
      const at = start + offset;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(.001, at);
      envelope.gain.exponentialRampToValueAtTime(.045, at + .01);
      envelope.gain.exponentialRampToValueAtTime(.001, at + duration);
      oscillator.connect(envelope);
      envelope.connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + duration + .01);
    }
  };
  if (context.state === 'running') play();
  else context.resume().then(play).catch(() => {});
}

function soundButton() {
  return '<button class="button sound-toggle" type="button" data-sound-toggle aria-label="音效" aria-pressed="' +
    soundEnabled + '" title="' + (soundEnabled ? '关闭音效' : '开启音效') + '"><span aria-hidden="true">♪</span>' +
    '<span data-sound-label>' + (soundEnabled ? '音效开' : '音效关') + '</span></button>';
}

function updateSoundButton() {
  document.querySelectorAll('[data-sound-toggle]').forEach(button => {
    button.setAttribute('aria-pressed', soundEnabled);
    button.title = soundEnabled ? '关闭音效' : '开启音效';
    button.querySelector('[data-sound-label]').textContent = soundEnabled ? '音效开' : '音效关';
  });
}

document.querySelector('#sound-slot').innerHTML = soundButton();
document.addEventListener('click', event => {
  const control = event.target.closest('button, summary, a[href^="#"]');
  if (!control || control.disabled) return;
  const data = control.dataset;
  if (control.hasAttribute('data-sound-toggle')) {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem(soundPreference, soundEnabled ? 'on' : 'off'); } catch {}
    updateSoundButton();
    if (soundEnabled) playStudySound('tap');
  } else if (data.grade || data.focusGrade || data.mockAction === 'submit') {
    unlockStudyAudio();
  } else if (data.focusAction === 'reveal' || control.id === 'answer-toggle' && control.getAttribute('aria-expanded') === 'false' ||
      control.matches('.exercise-solution > summary') && !control.parentElement.open) {
    playStudySound('reveal');
  } else if (data.focusAction !== 'next') {
    playStudySound('tap');
  }
}, {capture:true});

document.addEventListener('change', event => {
  if (event.target.matches('input[type="radio"][data-mock-answer]')) playStudySound('tap');
});
