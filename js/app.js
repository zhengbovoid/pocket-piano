// 《指尖钢琴》 Controller — Keyboard, Score Follow-Along, Blind Practice & Demo Autoplay

(function () {
  'use strict';

  const SYNTH = window.PIANO_SYNTH;
  const SONGS = window.PIANO_SONGS;
  const STORAGE_KEY = 'pocket_piano_records_v1';

  // Build 2-octave keyboard: C4 (60) to C6 (84) -> 15 white keys + 10 black keys
  const START_MIDI = 60;
  const END_MIDI = 84;
  const BLACK_PC = new Set([1, 3, 6, 8, 10]);

  // Computer keyboard mapping (covers C4..E5 comfortably)
  const KBD_MAP = {
    'a': 60, 'w': 61, 's': 62, 'e': 63, 'd': 64,
    'f': 65, 't': 66, 'g': 67, 'y': 68, 'h': 69, 'u': 70, 'j': 71,
    'k': 72, 'o': 73, 'l': 74, 'p': 75, ';': 76, "'": 77,
    'z': 72, 'x': 74, 'c': 76, 'v': 77, 'b': 79, 'n': 81, 'm': 83, ',': 84
  };
  const MIDI_TO_KBD = {};
  for (const [k, m] of Object.entries(KBD_MAP)) {
    if (!MIDI_TO_KBD[m]) MIDI_TO_KBD[m] = k.toUpperCase();
  }

  let records = {};
  try {
    records = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch (e) {}

  function saveRecords() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); } catch (e) {}
  }

  // State
  let currentSongIdx = 0;
  let mode = 'follow'; // 'follow' | 'blind' | 'free'
  let noteIdx = 0;
  let totalAttempts = 0;
  let wrongAttempts = 0;
  let streak = 0;
  let maxStreak = 0;
  let peeksUsed = 0;
  let peekTimer = null;
  let demoRunning = false;
  let demoTimer = null;
  let showLabels = true;

  const keyEls = new Map(); // midi -> DOM element
  let noteCardEls = [];

  // DOM refs
  const timbreSelect = document.getElementById('timbreSelect');
  const sustainBtn = document.getElementById('sustainBtn');
  const labelsBtn = document.getElementById('labelsBtn');
  const songPickerBtn = document.getElementById('songPickerBtn');
  const currentSongTitle = document.getElementById('currentSongTitle');
  const currentSongSub = document.getElementById('currentSongSub');
  const demoBtn = document.getElementById('demoBtn');
  const speedSelect = document.getElementById('speedSelect');
  const restartBtn = document.getElementById('restartBtn');
  const scoreMetaRow = document.getElementById('scoreMetaRow');
  const progressTrack = document.getElementById('progressTrack');
  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const accText = document.getElementById('accText');
  const streakText = document.getElementById('streakText');
  const peekBtn = document.getElementById('peekBtn');
  const scoreRibbonWrap = document.getElementById('scoreRibbonWrap');
  const scoreRibbon = document.getElementById('scoreRibbon');
  const blindVeil = document.getElementById('blindVeil');
  const freeBanner = document.getElementById('freeBanner');
  const lastPlayedNote = document.getElementById('lastPlayedNote');
  const pianoWrap = document.getElementById('pianoWrap');
  const pianoKeys = document.getElementById('pianoKeys');

  const songModal = document.getElementById('songModal');
  const songListEl = document.getElementById('songList');
  const closeSongModal = document.getElementById('closeSongModal');
  const winModal = document.getElementById('winModal');
  const winIcon = document.getElementById('winIcon');
  const winTitle = document.getElementById('winTitle');
  const winStats = document.getElementById('winStats');
  const winReplayBtn = document.getElementById('winReplayBtn');
  const winBlindBtn = document.getElementById('winBlindBtn');

  function getSong() {
    return SONGS[currentSongIdx];
  }

  // ---- Build Piano Keyboard ----
  function buildKeyboard() {
    pianoKeys.innerHTML = '';
    keyEls.clear();

    const whiteMidis = [];
    for (let m = START_MIDI; m <= END_MIDI; m++) {
      if (!BLACK_PC.has(m % 12)) whiteMidis.push(m);
    }
    const whiteCount = whiteMidis.length; // 15
    const whiteWidthPct = 100 / whiteCount;

    // Create white keys
    whiteMidis.forEach((midi) => {
      const el = document.createElement('div');
      el.className = 'key-white';
      el.dataset.midi = midi;
      const jp = SYNTH.midiToJianpu(midi);
      const name = SYNTH.midiToName(midi);
      const kbd = MIDI_TO_KBD[midi] || '';
      const dotMark = jp.dot === 'high' ? '˙' : '';
      el.innerHTML = `
        <span class="key-dot"></span>
        <span class="key-jp">${jp.num}${dotMark}</span>
        <span class="key-name">${name}</span>
        ${kbd ? `<span class="key-kbd">${kbd}</span>` : ''}
      `;
      bindKeyPointer(el, midi);
      pianoKeys.appendChild(el);
      keyEls.set(midi, el);
    });

    // Create black keys positioned relative to preceding white key
    let whiteIdx = -1;
    for (let m = START_MIDI; m <= END_MIDI; m++) {
      if (!BLACK_PC.has(m % 12)) {
        whiteIdx++;
      } else {
        const el = document.createElement('div');
        el.className = 'key-black';
        el.dataset.midi = m;
        const bw = whiteWidthPct * 0.62;
        const leftPct = (whiteIdx + 1) * whiteWidthPct - bw / 2;
        el.style.width = `${bw}%`;
        el.style.left = `${leftPct}%`;
        const jp = SYNTH.midiToJianpu(m);
        const kbd = MIDI_TO_KBD[m] || '';
        el.innerHTML = `
          <span class="key-dot"></span>
          <span class="key-jp">${jp.num}</span>
          ${kbd ? `<span class="key-kbd">${kbd}</span>` : ''}
        `;
        bindKeyPointer(el, m);
        pianoKeys.appendChild(el);
        keyEls.set(m, el);
      }
    }
  }

  function bindKeyPointer(el, midi) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (demoRunning) stopDemo();
      pressKey(midi, true);
    });
    const release = () => el.classList.remove('pressed');
    el.addEventListener('pointerup', release);
    el.addEventListener('pointerleave', release);
    el.addEventListener('pointercancel', release);
  }

  function pressKey(midi, isUser = true) {
    const el = keyEls.get(midi);
    if (el) {
      el.classList.add('pressed');
      if (!isUser) {
        setTimeout(() => el.classList.remove('pressed'), 220);
      }
    }

    SYNTH.playNote(midi);

    if (mode === 'free') {
      const jp = SYNTH.midiToJianpu(midi);
      lastPlayedNote.textContent = `${SYNTH.midiToName(midi)} · ${jp.num}`;
      return;
    }

    if (!isUser) return;

    const song = getSong();
    if (noteIdx >= song.notes.length) return;

    const expected = song.notes[noteIdx];
    totalAttempts++;

    if (midi === expected.midi) {
      streak++;
      if (streak > maxStreak) maxStreak = streak;
      noteIdx++;
      updatePracticeUI();
      if (noteIdx >= song.notes.length) {
        onSongComplete();
      }
    } else {
      wrongAttempts++;
      streak = 0;
      SYNTH.playWrong();
      if (el) {
        el.classList.add('wrong-flash');
        setTimeout(() => el.classList.remove('wrong-flash'), 220);
      }
      const curCard = noteCardEls[noteIdx];
      if (curCard) {
        curCard.classList.remove('shake');
        void curCard.offsetWidth;
        curCard.classList.add('shake');
      }
      updateStatsOnly();
    }
  }

  // ---- Song & Score Rendering ----
  function loadSong(idx) {
    stopDemo();
    currentSongIdx = Math.max(0, Math.min(SONGS.length - 1, idx));
    const song = getSong();
    currentSongTitle.textContent = song.title;
    currentSongSub.textContent = `${'★'.repeat(song.difficulty)} ▾`;

    noteIdx = 0;
    totalAttempts = 0;
    wrongAttempts = 0;
    streak = 0;
    maxStreak = 0;
    peeksUsed = 0;
    winModal.hidden = true;

    renderScoreRibbon();
    updateModeVisibility();
    updatePracticeUI();
  }

  function renderScoreRibbon() {
    const song = getSong();
    scoreRibbon.innerHTML = '';
    noteCardEls = [];

    const frag = document.createDocumentFragment();
    song.notes.forEach((nt) => {
      const card = document.createElement('div');
      card.className = 'note-card' + (nt.beats >= 2 ? ' long' : '');
      const jp = SYNTH.midiToJianpu(nt.midi);
      const dotCls = jp.dot === 'high' ? ' dot-high' : (jp.dot === 'low' ? ' dot-low' : '');
      const dash = nt.beats >= 2 ? ' —' : '';
      card.innerHTML = `
        <div class="nc-jp${dotCls}">${jp.num}${dash}</div>
        <div class="nc-name">${nt.name}</div>
      `;
      frag.appendChild(card);
      noteCardEls.push(card);
    });
    scoreRibbon.appendChild(frag);
  }

  function updateModeVisibility() {
    document.querySelectorAll('.mode-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    const isFree = mode === 'free';
    const isBlind = mode === 'blind';

    scoreMetaRow.hidden = isFree;
    progressTrack.hidden = isFree;
    scoreRibbonWrap.hidden = isFree;
    freeBanner.hidden = !isFree;
    blindVeil.hidden = !isBlind;
    peekBtn.hidden = !isBlind;

    updateTargetKeyHint();
  }

  function updateStatsOnly() {
    const song = getSong();
    const total = song.notes.length;
    progressText.textContent = `${noteIdx} / ${total}`;
    const acc = totalAttempts > 0 ? Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100) : 100;
    accText.textContent = `${acc}%`;
    streakText.textContent = streak;
    progressFill.style.width = `${total ? (noteIdx / total) * 100 : 0}%`;
  }

  function updatePracticeUI() {
    updateStatsOnly();
    noteCardEls.forEach((el, i) => {
      el.classList.toggle('done', i < noteIdx);
      el.classList.toggle('current', i === noteIdx);
    });

    // Smoothly scroll current note card to center
    const curCard = noteCardEls[noteIdx];
    if (curCard && mode === 'follow') {
      const targetLeft = curCard.offsetLeft - scoreRibbon.clientWidth / 2 + curCard.clientWidth / 2;
      scoreRibbon.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }

    updateTargetKeyHint();
  }

  function clearKeyHints() {
    keyEls.forEach(el => el.classList.remove('target-hint'));
  }

  function updateTargetKeyHint(forceShow = false) {
    clearKeyHints();
    if (mode === 'free') return;
    if (mode === 'blind' && !forceShow) return;

    const song = getSong();
    if (noteIdx >= song.notes.length) return;
    const targetMidi = song.notes[noteIdx].midi;
    const keyEl = keyEls.get(targetMidi);
    if (keyEl) {
      keyEl.classList.add('target-hint');
      // Auto-scroll piano on narrow mobile screens so target key stays visible
      const kLeft = keyEl.offsetLeft;
      const kRight = kLeft + keyEl.offsetWidth;
      const vLeft = pianoWrap.scrollLeft;
      const vRight = vLeft + pianoWrap.clientWidth;
      if (kLeft < vLeft + 24 || kRight > vRight - 24) {
        pianoWrap.scrollTo({ left: Math.max(0, kLeft - pianoWrap.clientWidth / 2 + 24), behavior: 'smooth' });
      }
    }
  }

  function onSongComplete() {
    const song = getSong();
    const acc = totalAttempts > 0 ? Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100) : 100;
    const isBlindWin = mode === 'blind';

    const prev = records[song.id] || {};
    records[song.id] = {
      bestAcc: Math.max(prev.bestAcc || 0, acc),
      blindCleared: prev.blindCleared || (isBlindWin && acc >= 85)
    };
    saveRecords();

    winIcon.textContent = isBlindWin ? '🏆' : '🎉';
    winTitle.textContent = isBlindWin ? `隐谱通关 · ${song.title}` : `演奏完成 · ${song.title}`;
    winStats.textContent = `准确率 ${acc}% · 最高连击 ${maxStreak}` + (isBlindWin ? ` · 偷看 ${peeksUsed} 次` : '');

    if (mode === 'follow') {
      winBlindBtn.textContent = '挑战隐谱背弹 👁';
      winBlindBtn.onclick = () => {
        winModal.hidden = true;
        mode = 'blind';
        loadSong(currentSongIdx);
      };
    } else {
      winBlindBtn.textContent = '下一首曲子 →';
      winBlindBtn.onclick = () => {
        winModal.hidden = true;
        loadSong((currentSongIdx + 1) % SONGS.length);
      };
    }

    setTimeout(() => { winModal.hidden = false; }, 320);
  }

  // ---- Demo Autoplay ----
  function startDemo() {
    stopDemo();
    demoRunning = true;
    demoBtn.classList.add('active');
    demoBtn.textContent = '⏹ 停止';

    const song = getSong();
    const speed = parseFloat(speedSelect.value) || 1;
    const beatMs = (60000 / song.bpm) / speed;
    let i = 0;

    function playNext() {
      if (!demoRunning || i >= song.notes.length) {
        stopDemo();
        return;
      }
      const nt = song.notes[i];
      // Highlight card & key
      noteCardEls.forEach((el, idx) => {
        el.classList.toggle('done', idx < i);
        el.classList.toggle('current', idx === i);
      });
      if (noteCardEls[i]) {
        const tl = noteCardEls[i].offsetLeft - scoreRibbon.clientWidth / 2 + noteCardEls[i].clientWidth / 2;
        scoreRibbon.scrollTo({ left: Math.max(0, tl), behavior: 'smooth' });
      }
      clearKeyHints();
      const kel = keyEls.get(nt.midi);
      if (kel) kel.classList.add('target-hint');

      const durSec = Math.max(0.28, (nt.beats * beatMs) / 1000 * 1.15);
      SYNTH.playNote(nt.midi, 0.85, durSec);
      if (kel) {
        kel.classList.add('pressed');
        setTimeout(() => kel.classList.remove('pressed'), Math.min(260, nt.beats * beatMs * 0.7));
      }

      i++;
      demoTimer = setTimeout(playNext, nt.beats * beatMs);
    }

    playNext();
  }

  function stopDemo() {
    demoRunning = false;
    if (demoTimer) {
      clearTimeout(demoTimer);
      demoTimer = null;
    }
    demoBtn.classList.remove('active');
    demoBtn.textContent = '▶ 示范';
    updatePracticeUI();
  }

  // ---- Song Picker Modal ----
  function openSongModal() {
    songListEl.innerHTML = '';
    SONGS.forEach((s, idx) => {
      const rec = records[s.id] || {};
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'song-item' + (idx === currentSongIdx ? ' current' : '');
      btn.innerHTML = `
        <div>
          <div class="si-title">${s.title}</div>
          <div class="si-sub">${s.composer} · ${s.notes.length} 音</div>
        </div>
        <div class="si-badges">
          ${rec.blindCleared ? '<span class="badge-blind">👁 盲弹通关</span>' : ''}
          <span style="color:var(--gold);">${'★'.repeat(s.difficulty)}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        songModal.hidden = true;
        loadSong(idx);
      });
      songListEl.appendChild(btn);
    });
    songModal.hidden = false;
  }

  // ---- Event Bindings ----
  timbreSelect.addEventListener('change', () => SYNTH.setTimbre(timbreSelect.value));

  sustainBtn.addEventListener('click', () => {
    const next = !SYNTH.getSustain();
    SYNTH.setSustain(next);
    sustainBtn.classList.toggle('active', next);
  });

  labelsBtn.addEventListener('click', () => {
    showLabels = !showLabels;
    labelsBtn.classList.toggle('active', showLabels);
    pianoKeys.classList.toggle('hide-labels', !showLabels);
  });

  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      stopDemo();
      mode = tab.dataset.mode;
      if (mode !== 'free') {
        noteIdx = 0;
        totalAttempts = 0;
        wrongAttempts = 0;
        streak = 0;
        maxStreak = 0;
        peeksUsed = 0;
      }
      updateModeVisibility();
      updatePracticeUI();
    });
  });

  demoBtn.addEventListener('click', () => {
    if (demoRunning) stopDemo();
    else startDemo();
  });

  restartBtn.addEventListener('click', () => loadSong(currentSongIdx));

  peekBtn.addEventListener('click', () => {
    if (mode !== 'blind') return;
    peeksUsed++;
    updateTargetKeyHint(true);
    clearTimeout(peekTimer);
    peekTimer = setTimeout(() => updateTargetKeyHint(false), 1200);
  });

  songPickerBtn.addEventListener('click', openSongModal);
  closeSongModal.addEventListener('click', () => { songModal.hidden = true; });
  songModal.addEventListener('click', (e) => { if (e.target === songModal) songModal.hidden = true; });

  winReplayBtn.addEventListener('click', () => {
    winModal.hidden = true;
    loadSong(currentSongIdx);
  });

  // Computer keyboard support
  const downKeys = new Set();
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.key === 'Escape') {
      songModal.hidden = true;
      winModal.hidden = true;
      return;
    }
    if (!songModal.hidden || !winModal.hidden) return;
    const k = e.key.toLowerCase();
    if (k in KBD_MAP && !downKeys.has(k)) {
      downKeys.add(k);
      if (demoRunning) stopDemo();
      pressKey(KBD_MAP[k], true);
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k in KBD_MAP) {
      downKeys.delete(k);
      const el = keyEls.get(KBD_MAP[k]);
      if (el) el.classList.remove('pressed');
    }
  });

  // Boot!
  buildKeyboard();
  loadSong(0);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
