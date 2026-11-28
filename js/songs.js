// 《指尖钢琴》 10 首精选经典曲谱库（全部落在 C4-C6 两八度内，旋律准确）

(function (root) {
  'use strict';

  const NOTE_MAP = {
    'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
    'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8,
    'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11
  };

  function n(name, beats = 1) {
    const m = /^([A-G][#b]?)(\d)$/.exec(name);
    if (!m) throw new Error('Invalid note: ' + name);
    const midi = (parseInt(m[2], 10) + 1) * 12 + NOTE_MAP[m[1]];
    return { midi, name, beats };
  }

  // Parse compact score notation: "C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2"
  function parseScore(str) {
    return str.trim().split(/\s+/).map(tok => {
      const [name, b] = tok.split(':');
      return n(name, b ? parseFloat(b) : 1);
    });
  }

  const SONGS = [
    {
      id: 'twinkle',
      title: '小星星',
      composer: '法国传统儿歌',
      difficulty: 1,
      bpm: 108,
      notes: parseScore(`
        C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2
        F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2
        G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2
        G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2
        C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2
        F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2
      `)
    },
    {
      id: 'ode-to-joy',
      title: '欢乐颂',
      composer: '贝多芬',
      difficulty: 1,
      bpm: 112,
      notes: parseScore(`
        E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1
        C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:0.5 D4:2
        E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1
        C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:0.5 C4:2
        D4:1 D4:1 E4:1 C4:1 D4:1 E4:0.5 F4:0.5 E4:1 C4:1
        D4:1 E4:0.5 F4:0.5 E4:1 D4:1 C4:1 D4:1 G4:2
        E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1
        C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:0.5 C4:2
      `)
    },
    {
      id: 'jasmine',
      title: '茉莉花',
      composer: '江苏民歌',
      difficulty: 2,
      bpm: 96,
      notes: parseScore(`
        E4:1 E4:0.5 G4:0.5 A4:0.5 C5:0.5 C5:0.5 A4:0.5 G4:1 G4:0.5 A4:0.5 G4:2
        E4:1 E4:0.5 G4:0.5 A4:0.5 C5:0.5 C5:0.5 A4:0.5 G4:1 G4:0.5 A4:0.5 G4:2
        G4:1 G4:1 G4:1 E4:0.5 G4:0.5 A4:1 A4:1 G4:2
        E4:1 D4:0.5 E4:0.5 G4:1 E4:0.5 D4:0.5 C4:1 C4:0.5 D4:0.5 C4:2
        E4:1 D4:0.5 C4:0.5 D4:1 E4:1 G4:1 A4:0.5 C5:0.5 G4:2
        D4:1 E4:0.5 G4:0.5 E4:0.5 D4:0.5 C4:0.5 D4:0.5 C4:2
      `)
    },
    {
      id: 'happy-birthday',
      title: '生日快乐',
      composer: '传统旋律',
      difficulty: 2,
      bpm: 108,
      notes: parseScore(`
        G4:0.75 G4:0.25 A4:1 G4:1 C5:1 B4:2
        G4:0.75 G4:0.25 A4:1 G4:1 D5:1 C5:2
        G4:0.75 G4:0.25 G5:1 E5:1 C5:1 B4:1 A4:2
        F5:0.75 F5:0.25 E5:1 C5:1 D5:1 C5:2
      `)
    },
    {
      id: 'farewell',
      title: '送别（长亭外）',
      composer: 'J. P. Ordway / 李叔同',
      difficulty: 2,
      bpm: 86,
      notes: parseScore(`
        G4:1 E4:0.5 G4:0.5 C5:2 A4:1 C5:1 G4:2
        G4:1 C4:0.5 D4:0.5 E4:1 D4:0.5 C4:0.5 D4:4
        G4:1 E4:0.5 G4:0.5 C5:1.5 B4:0.5 A4:1 C5:1 G4:2
        G4:1 D4:0.5 E4:0.5 F4:1.5 B4:0.5 C5:4
        A4:1 C5:1 C5:2 B4:1 A4:0.5 B4:0.5 C5:2
        A4:0.5 B4:0.5 C5:0.5 A4:0.5 G4:0.5 E4:0.5 C4:0.5 E4:0.5 D4:4
        G4:1 E4:0.5 G4:0.5 C5:1.5 B4:0.5 A4:1 C5:1 G4:2
        G4:1 D4:0.5 E4:0.5 F4:1.5 B4:0.5 C5:4
      `)
    },
    {
      id: 'canon',
      title: '卡农（C大调旋律）',
      composer: '帕赫贝尔',
      difficulty: 3,
      bpm: 92,
      notes: parseScore(`
        E5:2 D5:2 C5:2 B4:2 A4:2 G4:2 A4:2 B4:2
        G5:1 E5:0.5 F5:0.5 G5:1 E5:0.5 F5:0.5 G5:0.5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 F5:0.5
        E5:1 C5:0.5 D5:0.5 E5:1 E4:0.5 F4:0.5 G4:0.5 A4:0.5 G4:0.5 F4:0.5 G4:0.5 C5:0.5 B4:0.5 C5:0.5
        A4:1 C5:0.5 B4:0.5 A4:1 G4:0.5 F4:0.5 G4:0.5 F4:0.5 E4:0.5 F4:0.5 G4:0.5 A4:0.5 B4:0.5 C5:0.5
        A4:1 C5:0.5 B4:0.5 C5:1 B4:0.5 A4:0.5 B4:0.5 C5:0.5 D5:0.5 C5:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5
        C5:2
      `)
    },
    {
      id: 'fur-elise',
      title: '致爱丽丝',
      composer: '贝多芬',
      difficulty: 3,
      bpm: 118,
      notes: parseScore(`
        E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1.5
        C4:0.5 E4:0.5 A4:0.5 B4:1.5
        E4:0.5 G#4:0.5 B4:0.5 C5:1.5
        E4:0.5 E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1.5
        C4:0.5 E4:0.5 A4:0.5 B4:1.5
        E4:0.5 C5:0.5 B4:0.5 A4:2
        B4:0.5 C5:0.5 D5:0.5 E5:1.5 G4:0.5 F5:0.5 E5:0.5 D5:1.5
        F4:0.5 E5:0.5 D5:0.5 C5:1.5 E4:0.5 D5:0.5 C5:0.5 B4:1.5
      `)
    },
    {
      id: 'greensleeves',
      title: '绿袖子',
      composer: '英格兰传统民谣',
      difficulty: 3,
      bpm: 96,
      notes: parseScore(`
        A4:1 C5:2 D5:1 E5:1.5 F5:0.5 E5:1 D5:2 B4:1 G4:1.5 A4:0.5 B4:1
        C5:2 A4:1 A4:1.5 G#4:0.5 A4:1 B4:2 G#4:1 E4:2
        A4:1 C5:2 D5:1 E5:1.5 F5:0.5 E5:1 D5:2 B4:1 G4:1.5 A4:0.5 B4:1
        C5:1.5 B4:0.5 A4:1 G#4:1.5 F#4:0.5 G#4:1 A4:3
        G5:3 G5:1.5 F#5:0.5 E5:1 D5:2 B4:1 G4:1.5 A4:0.5 B4:1
        C5:2 A4:1 A4:1.5 G#4:0.5 A4:1 B4:2 G#4:1 E4:2
      `)
    },
    {
      id: 'moonlight',
      title: '月光奏鸣曲（片段）',
      composer: '贝多芬',
      difficulty: 4,
      bpm: 76,
      notes: parseScore(`
        G#4:0.5 C#5:0.5 E5:0.5 G#4:0.5 C#5:0.5 E5:0.5 G#4:0.5 C#5:0.5 E5:0.5 G#4:0.5 C#5:0.5 E5:0.5
        A4:0.5 C#5:0.5 E5:0.5 A4:0.5 C#5:0.5 E5:0.5 A4:0.5 D5:0.5 F#5:0.5 A4:0.5 D5:0.5 F#5:0.5
        G#4:0.5 C5:0.5 F#5:0.5 G#4:0.5 C#5:0.5 E5:0.5 G#4:0.5 C#5:0.5 D#5:0.5 F#4:0.5 C5:0.5 D#5:0.5
        E4:0.5 G#4:0.5 C#5:0.5 G#4:0.5 C#5:0.5 E5:0.5 G#4:0.5 C#5:0.5 E5:0.5 G#4:0.5 C#5:0.5 E5:0.5
        C#5:2
      `)
    },
    {
      id: 'turkish-march',
      title: '土耳其进行曲（主题）',
      composer: '莫扎特',
      difficulty: 4,
      bpm: 132,
      notes: parseScore(`
        B4:0.5 A4:0.5 G#4:0.5 A4:0.5 C5:1
        D5:0.5 C5:0.5 B4:0.5 C5:0.5 E5:1
        F5:0.5 E5:0.5 D#5:0.5 E5:0.5 B5:0.5 A5:0.5 G#5:0.5 A5:0.5 B5:0.5 A5:0.5 G#5:0.5 A5:0.5 C6:1
        A5:0.5 C6:0.5 B5:0.5 A5:0.5 G5:0.5 A5:0.5 B5:0.5 A5:0.5 G5:0.5 A5:0.5 B5:0.5 A5:0.5 G5:0.5 F#5:0.5 E5:2
      `)
    }
  ];

  root.PIANO_SONGS = SONGS;
})(window);
