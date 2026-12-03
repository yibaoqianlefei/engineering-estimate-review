(() => {
  'use strict';

  window.createStudySound = () => {
    const key = `cost-study-sound:${window.StudyProfiles.name}`;
    const dialog = document.querySelector('#study-sound-dialog');
    const button = document.querySelector('#study-sound-open');
    const setting = dialog.querySelector('#study-sound-enabled');
    const slider = dialog.querySelector('#study-sound-volume');
    let preferences = { enabled: false, volume: 35 };
    let context;
    let output;
    try { Object.assign(preferences, JSON.parse(localStorage.getItem(key) ?? 'null')); } catch { /* Use quiet defaults. */ }

    function update() {
      button.setAttribute('aria-label', preferences.enabled ? '学习音效已开启，打开设置' : '学习音效已关闭，打开设置');
      button.dataset.enabled = String(preferences.enabled);
      setting.checked = preferences.enabled;
      slider.value = preferences.volume;
    }

    function save() {
      try { localStorage.setItem(key, JSON.stringify(preferences)); } catch { /* Settings apply in this session. */ }
      update();
    }

    function paper(time) {
      const duration = .25;
      const frames = Math.round(context.sampleRate * duration);
      const sample = context.createBuffer(1, frames, context.sampleRate);
      const data = sample.getChannelData(0);
      let softened = 0;
      for (let frame = 0; frame < frames; frame += 1) {
        softened = .57 * softened + (Math.random() * 2 - 1) * .43;
        data[frame] = softened * (.75 + .25 * Math.sin(frame / 310));
      }
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const level = context.createGain();
      source.buffer = sample;
      filter.type = 'bandpass';
      filter.Q.value = .6;
      filter.frequency.setValueAtTime(1200, time);
      filter.frequency.exponentialRampToValueAtTime(720, time + duration);
      level.gain.setValueAtTime(0, time);
      level.gain.linearRampToValueAtTime(.25, time + .057);
      level.gain.exponentialRampToValueAtTime(.001, time + duration);
      source.connect(filter).connect(level).connect(output);
      source.start(time);
    }

    function feltNote(time, frequency, strength) {
      [1, 2.003, 3.99].forEach((partial, index) => {
        const tone = context.createOscillator();
        const level = context.createGain();
        const length = [.49, .22, .095][index];
        tone.frequency.value = frequency * partial;
        level.gain.setValueAtTime(.0001, time);
        level.gain.exponentialRampToValueAtTime(strength * [1, .21, .055][index], time + .025);
        level.gain.exponentialRampToValueAtTime(.0001, time + length);
        tone.connect(level).connect(output);
        tone.start(time);
        tone.stop(time + length + .03);
      });
    }

    function play(effect, preview = false) {
      if ((!preferences.enabled && !preview) || preferences.volume === 0) return;
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        if (!context) {
          context = new Audio();
          output = context.createGain();
          output.gain.value = preferences.volume / 100 * .42;
          output.connect(context.destination);
        }
        context.resume().then(() => {
          if (!preferences.enabled && !preview) return;
          const time = context.currentTime + .012;
          output.gain.setTargetAtTime(preferences.volume / 100 * .42, time, .018);
          if (effect === 'page') { paper(time); return; }
          feltNote(time, 349.23, .16);
          feltNote(time + .095, 523.25, .11);
        }).catch(() => {});
      } catch { /* The interface still reports all progress visually. */ }
    }

    button.addEventListener('click', () => dialog.showModal());
    setting.addEventListener('change', () => {
      preferences.enabled = setting.checked;
      if (!setting.checked && output) output.gain.setTargetAtTime(0, context.currentTime, .025);
      save();
    });
    slider.addEventListener('input', () => {
      preferences.volume = Number(slider.value);
      if (output) output.gain.setTargetAtTime(preferences.volume / 100 * .42, context.currentTime, .025);
      save();
    });
    dialog.addEventListener('click', event => {
      const effect = event.target.closest('[data-preview-sound]')?.dataset.previewSound;
      if (effect) play(effect, true);
    });
    update();
    return play;
  };
})();
