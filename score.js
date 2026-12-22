// A PARTITURA: fonte única de verdade para a música E para a imagem.
// Cada evento visual e sonoro é definido aqui; song.js (som) e film.js (imagem) leem estes mesmos tempos.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock, placeBar, makeChords } = MU;

  const FPS = 30;
  // Formato vertical para Reels/Shorts/TikTok. Troque por '16:9' se quiser voltar a horizontal.
  const FORMAT = U.pickFormat('9:16');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;

  // 96 BPM: 1 batida = 0.625 s, 1 compasso = 2.5 s. Sem defasagem: o compasso 0 começa em t = 0.
  const clock = makeClock({ bpm: 96, offset: 0 });
  const { T, BEAT } = clock;

  // Duração total do vídeo em segundos (basta alterar este número: ex. 13, 15, 20, 30, 45, 60).
  const DURATION = 20;

  const round2 = (v) => Number(v.toFixed(2));
  const BAR_SEC = BEAT * 4;
  const BARS = Math.max(1, Math.ceil(DURATION / BAR_SEC));

  // ---------- seções (calculadas automaticamente a partir de DURATION) ----------
  const fimDur = Math.min(2.2, DURATION * 0.14);
  const pazDur = Math.min(2.0, DURATION * 0.13);
  const titleT = round2(DURATION - fimDur);
  const peaceT = round2(titleT - pazDur);
  const walkT = round2(Math.min(0.8, DURATION * 0.06));
  const arriveT = round2(Math.min(5.0, Math.max(walkT + 1.5, DURATION * 0.28)));
  const chordT = round2(Math.max(arriveT + 1.5, peaceT - 0.8));

  const S = {
    amanhecer: [0, round2(Math.min(2.5, DURATION * 0.2))],
    chegada: [walkT, arriveT],
    harpa: [arriveT, chordT],
    paz: [peaceT, titleT],
    fim: [titleT, DURATION],
  };

  // ---------- harmonia: cobre toda a duração e resolve em F a partir do acorde brilhante ----------
  const CHORD_DEFS = {
    F:  { notes: ['A3', 'C4', 'F4'], bass: 'F2' },
    C:  { notes: ['G3', 'C4', 'E4'], bass: 'C2' },
    Dm: { notes: ['A3', 'D4', 'F4'], bass: 'D2' },
    Bb: { notes: ['Bb3', 'D4', 'F4'], bass: 'Bb1' },
  };
  const PROG = ['F', 'C', 'Dm', 'Bb'];
  const chordBar = Math.floor(chordT / BAR_SEC);
  const barNames = Array.from({ length: BARS }, (_, b) => (b >= chordBar ? 'F' : PROG[b % PROG.length]));
  const { chords, chordAt } = makeChords(
    clock,
    CHORD_DEFS,
    barNames.map((name, b) => [b, 0, 4, name]),
  );

  // ---------- a melodia da harpa (grade de colcheias: [nota, início, duração]) ----------
  const TUNE = {
    F:  [['F4', 0, 2], ['A4', 2, 2], ['C5', 4, 2], ['A4', 6, 2]],
    C:  [['G4', 0, 2], ['C5', 2, 2], ['E5', 4, 2], ['C5', 6, 2]],
    Dm: [['A4', 0, 2], ['D5', 2, 1], ['F5', 3, 1], ['E5', 4, 2], ['D5', 6, 2]],
    Bb: [['D5', 0, 2], ['F5', 2, 2], ['D5', 4, 2], ['C5', 6, 2]],
  };
  const harp = [];
  for (let b = 0; b < BARS; b++) {
    const name = barNames[b];
    const pat = b === chordBar - 1 && name === 'F'
      ? [['A4', 0, 4], ['C5', 4, 2], ['F5', 6, 2]]
      : b >= chordBar
        ? [['F5', 0, 8]]
        : TUNE[name];
    harp.push(...placeBar(clock, pat, b));
  }

  // ---------- Davi: onde ele caminha, para e toca a harpa ----------
  const notes = [];
  for (let t = S.harpa[0] + 0.3; t <= chordT + 0.25; t += 0.65) {
    notes.push(round2(t));
  }
  const david = {
    startX: -0.18, // fora da tela, à esquerda (fração da largura)
    endX: WIDE ? 0.46 : 0.35, // no 9:16 para mais à esquerda para caber com o rebanho
    play: S.harpa[0], // começa a dedilhar a harpa quando para
    notes, // instantes das notas que sobem da harpa no ar
  };

  // ---------- momentos nomeados ----------
  // sync: 'av' faz o `verify` medir que o som E a imagem caem exatamente no mesmo instante.
  const ev = {
    sun: 0,
    walk: S.chegada[0],
    arrive: S.chegada[1],
    chord: chordT, // acorde/glissando brilhante da harpa
    peace: S.paz[0],
    title: S.fim[0],
    end: DURATION,
  };
  const markers = {
    arrive: ev.arrive,
    chord: ev.chord,
    title: ev.title,
    end: ev.end,
  };

  // ---------- a narração (pt-br): o texto também vira legenda ----------
  const vo = [
    { at: 1.0, text: 'Davi tocava sua harpa, e o campo encontrava paz.', voice: 'pt-br', who: 'narrador' },
  ];

  const SCORE = {
    FPS, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, S, m,
    chords, chordAt, harp, david, ev, markers, vo,
  };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
