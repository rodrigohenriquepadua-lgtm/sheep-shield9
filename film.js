// O FILME: desenha o quadro t. Tudo é função pura de t (nenhum estado),
// então qualquer quadro pode ser renderizado em qualquer ordem, por qualquer worker.
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs;
  const CAST = globalThis.CAST;
  const SCENES = globalThis.SCENES;
  const { clamp, lerp, ease } = U;
  const { clock, ev, david: DV } = S;
  const W = G.W, H = G.H;
  const WIDE = W / H > 1.2;
  const K = Math.min(W, H) / 1080;
  const GROUND = Math.round((H * 800) / 1080);
  const INK = G.C.ink;
  const SCALE = WIDE ? 1.2 : 0.84;

  // 'camp' = aldeia, poço e tenda | 'palace' = pátio do palácio real
  const SCENE = 'camp';

  let SUBS = [];

  // ---------- rebanho redondinho cel-shaded ouvindo a harpa ----------
  function flock(ctx, t) {
    const listening = t >= DV.play;
    const peaceful = t >= ev.peace;
    const bobA = listening && !peaceful ? 6 * Math.abs(Math.sin(Math.PI * clock.phase(t))) : 0;
    const bobB = listening && !peaceful ? 5 * Math.abs(Math.sin(Math.PI * (clock.phase(t) + 0.5))) : 0;

    // no 16:9 e no 9:16 ficam entre a harpa de Davi e a tenda/barris
    const pBrown = WIDE ? { x: 0.61, dy: 8, sc: 0.78 } : { x: 0.54, dy: 8, sc: 0.56 };
    const pGray  = WIDE ? { x: 0.65, dy: 26, sc: 0.74 } : { x: 0.59, dy: 24, sc: 0.52 };
    const pLamb  = WIDE ? { x: 0.57, dy: 44, sc: 1.05 } : { x: 0.49, dy: 40, sc: 0.76 };

    CAST.sheep(ctx, {
      x: W * pBrown.x, y: GROUND + pBrown.dy * K, scale: pBrown.sc * K, flip: -1,
      fur: '#B89572', faceColor: '#594233', shade: 'rgba(55, 36, 22, 0.28)',
      resting: peaceful, blink: !peaceful && (t % 4.1) > 3.96, hop: bobB,
    });
    CAST.sheep(ctx, {
      x: W * pGray.x, y: GROUND + pGray.dy * K, scale: pGray.sc * K, flip: -1,
      fur: '#DCDAD3', faceColor: '#413B38',
      resting: peaceful, blink: !peaceful && (t % 3.3) > 3.16, hop: bobA * 0.7,
    });
    const lambX = W * pLamb.x, lambY = GROUND + pLamb.dy * K;
    CAST.sheep(ctx, {
      x: lambX, y: lambY, scale: pLamb.sc * K, flip: -1,
      fur: '#FAF8F2', faceColor: '#433833',
      resting: peaceful, blink: !peaceful && (t % 3.8) > 3.66, hop: bobA,
    });

    if (t >= ev.chord) {
      const dt = (t - ev.chord) % 2.4;
      const u = clamp(dt / 2.2);
      CAST.emote(ctx, 'heart', lambX - 24 * pLamb.sc * K, lambY - (107 * pLamb.sc + u * 55) * K, {
        size: (0.85 + 0.25 * Math.sin(u * Math.PI)) * (WIDE ? 1 : 0.85) * K,
        alpha: Math.sin(u * Math.PI),
        rot: Math.sin(t * 4) * 0.14,
      });
    }
  }

  function davidX(t) {
    const k = clamp((t - ev.walk) / Math.max(0.01, ev.arrive - ev.walk));
    const endX = WIDE ? DV.endX : Math.min(DV.endX, 0.35);
    return lerp(W * DV.startX, W * endX, ease.inOutCubic(k));
  }

  // pulso curto e marcado para o verify medir o quadro exato do acorde
  function chordFlash(t) {
    if (t < ev.chord || t >= ev.chord + 0.28) return 0;
    return Math.pow(1 - (t - ev.chord) / 0.28, 2);
  }

  function david(ctx, t) {
    const x = davidX(t);
    const walking = t >= ev.walk && t < ev.arrive;
    const playing = t >= DV.play && t < ev.chord - 0.6;
    const peaceful = t >= ev.peace;
    const hop = walking ? 12 * Math.abs(Math.sin(Math.PI * clock.phase(t))) : 0;
    const walkPhase = walking ? Math.PI * clock.beatPos(t) : null;
    const chordPulse = chordFlash(t);
    const lift = chordPulse * 38;
    const lean = playing ? Math.sin(2 * Math.PI * clock.phase(t)) * 0.035 : 0;

    // raios dourados alinhados ao centro da harpa em CAST.david
    if (chordPulse > 0) {
      G.rays(ctx, x + 56 * K * SCALE, GROUND + 36 * K - (148 + lift) * K * SCALE, {
        n: 18, r0: 45, r1: 145 + chordPulse * 85, color: G.C.gold, lw: 6, seed: 88, alpha: chordPulse * 0.95, spin: t * 0.6,
      });
    }

    CAST.david(ctx, {
      x,
      y: GROUND + 36 * K,
      scale: K * SCALE,
      t,
      playing,
      peaceful,
      chordPulse,
      walkPhase,
      bob: hop + lift,
      lean,
    });

    // notas musicais saindo da harpa
    DV.notes.forEach((tn, i) => {
      const dt = t - tn;
      if (dt < 0 || dt > 1.8) return;
      const u = dt / 1.8;
      const nx = x + (60 + Math.sin(u * 5 + i) * 26 + i * 6) * K * SCALE;
      const ny = GROUND + 36 * K - (165 + u * 180) * K * SCALE;
      CAST.emote(ctx, i % 2 === 0 ? 'note' : 'notes', nx, ny, {
        size: (1.05 + 0.35 * u) * (WIDE ? 1 : 0.85) * K,
        alpha: 1 - u,
        rot: Math.sin(u * 6 + i) * 0.16,
      });
    });
  }

  function chordGlow(ctx, t) {
    const p = chordFlash(t);
    if (p <= 0) return;
    ctx.save();
    ctx.fillStyle = `rgba(255, 232, 155, ${(0.45 * p).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // acompanha automaticamente a duração entre ev.arrive e ev.title
  function birds(ctx, t) {
    const start = ev.arrive;
    const end = ev.title;
    const span = Math.max(1.5, end - start);
    if (t < start || t > end) return;
    for (let i = 0; i < 3; i++) {
      const u = (t - start - i * 0.4) / span;
      if (u < 0 || u > 1) continue;
      const x = lerp(-80, W * 0.72, u) + i * 60 * K;
      const y = H * ((WIDE ? 0.20 : 0.24) + i * 0.04) - Math.sin(u * 3) * 20 * K;
      const flap = Math.sin(t * 14 + i) * 0.5 + 0.5;
      G.line(ctx, [[x - 34 * K, y - flap * 14 * K], [x, y], [x + 34 * K, y - flap * 14 * K]], { color: INK, lw: 5 * K, seed: 90 + i, amp: 0.3, step: 6 });
    }
  }

  function title(ctx, t) {
    if (t < ev.title) return;
    const a = ease.inOutQuad(clamp((t - ev.title) / 0.8));
    G.text(ctx, 'Uma canção de paz', W / 2, S.SAFE.y + (WIDE ? 120 : 140) * K, {
      size: (WIDE ? 150 : 108) * K, fam: 'Caveat', weight: 700, color: INK, align: 'center', alpha: a,
    });
  }

  Studio.film({
    async init() {
      const VO = await Studio.loadJSON('out/voice.json');
      SUBS = Subs.fromVoice(VO, { maxWords: WIDE ? 6 : 4 });
    },
    draw(ctx, t) {
      if (t < 0.25) return;
      const daylight = ease.inOutQuad(clamp((t - 0.6) / 2.6));
      const sunRise = ease.outQuad(clamp(t / 2.5));

      if (SCENE === 'palace') {
        SCENES.palace(ctx, t, { W, H, groundY: GROUND, daylight });
      } else {
        SCENES.camp(ctx, t, { W, H, groundY: GROUND, daylight, sunRise });
      }

      birds(ctx, t);
      flock(ctx, t);
      david(ctx, t);
      chordGlow(ctx, t);
      title(ctx, t);
      Subs.draw(ctx, t, SUBS, { style: 'box', size: WIDE ? 54 : 46 });
    },
    fadeOut: 0.6,
    post: { paper: 0.3, vignette: 0.22, grain: 0.04 },
  });
})();
