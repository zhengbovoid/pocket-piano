// 《指尖钢琴》 Polyphonic Web Audio Piano Synthesizer (Zero audio files)

(function (root) {
  'use strict';

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const JIANPU = ['1', '#1', '2', '#2', '3', '4', '#4', '5', '#5', '6', '#6', '7'];

  let ctx = null;
  let masterGain = null;
  let currentTimbre = 'grand'; // 'grand' | 'epiano' | 'musicbox'
  let sustain = true;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.72;

      // Gentle dynamics compressor to prevent clipping on chords
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      masterGain.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function midiToName(midi) {
    const octave = Math.floor(midi / 12) - 1;
    return NOTE_NAMES[midi % 12] + octave;
  }

  function midiToJianpu(midi) {
    const idx = midi % 12;
    const octave = Math.floor(midi / 12) - 1;
    const base = JIANPU[idx];
    if (octave <= 3) return { num: base, dot: 'low' };
    if (octave >= 5) return { num: base, dot: 'high' };
    return { num: base, dot: 'mid' };
  }

  function playNote(midi, velocity = 0.85, durationSec = null) {
    const ac = ensureCtx();
    if (!ac) return;

    const now = ac.currentTime;
    const freq = midiToFreq(midi);
    const dur = durationSec || (sustain ? 1.8 : 0.75);

    const noteGain = ac.createGain();
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';

    if (currentTimbre === 'grand') {
      // Warm acoustic grand approximation: triangle + sine + soft 2nd harmonic
      filter.frequency.setValueAtTime(Math.min(6200, freq * 8), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.8), now + dur * 0.85);

      const osc1 = ac.createOscillator();
      const osc2 = ac.createOscillator();
      const osc3 = ac.createOscillator();
      const g2 = ac.createGain();
      const g3 = ac.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);
      osc2.detune.setValueAtTime(1.8, now);
      g2.gain.value = 0.28;

      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 3, now);
      g3.gain.value = 0.08;

      osc1.connect(filter);
      osc2.connect(g2); g2.connect(filter);
      osc3.connect(g3); g3.connect(filter);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.36 * velocity, now + 0.01);
      noteGain.gain.exponentialRampToValueAtTime(0.14 * velocity, now + 0.18);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      filter.connect(noteGain);
      noteGain.connect(masterGain);

      [osc1, osc2, osc3].forEach(o => {
        o.start(now);
        o.stop(now + dur + 0.05);
      });
    } else if (currentTimbre === 'epiano') {
      // Electric Rhodes-like bell + warm sine
      filter.frequency.setValueAtTime(3200, now);
      filter.frequency.exponentialRampToValueAtTime(900, now + dur);

      const osc1 = ac.createOscillator();
      const osc2 = ac.createOscillator();
      const g2 = ac.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now);
      g2.gain.setValueAtTime(0.22, now);
      g2.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

      osc1.connect(filter);
      osc2.connect(g2); g2.connect(filter);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.38 * velocity, now + 0.008);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.1);

      filter.connect(noteGain);
      noteGain.connect(masterGain);

      osc1.start(now); osc2.start(now);
      osc1.stop(now + dur * 1.15); osc2.stop(now + dur * 1.15);
    } else {
      // Music Box: sparkling high sine + 4th harmonic
      const osc1 = ac.createOscillator();
      const osc2 = ac.createOscillator();
      const g2 = ac.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 4, now);
      g2.gain.setValueAtTime(0.14, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.34 * velocity, now + 0.005);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.25);

      osc1.connect(noteGain);
      osc2.connect(g2); g2.connect(noteGain);
      noteGain.connect(masterGain);

      osc1.start(now); osc2.start(now);
      osc1.stop(now + dur * 1.3); osc2.stop(now + dur * 1.3);
    }
  }

  function playWrong() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.linearRampToValueAtTime(115, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  root.PIANO_SYNTH = {
    midiToFreq,
    midiToName,
    midiToJianpu,
    playNote,
    playWrong,
    setTimbre(t) { currentTimbre = t; },
    getTimbre() { return currentTimbre; },
    setSustain(s) { sustain = !!s; },
    getSustain() { return sustain; }
  };
})(window);
