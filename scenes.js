// SCENES: História animada de Davi e Golias — formato vertical 9:16 (1080x1920), 60 segundos.
// 100% função pura de t (sem estado mutável), compatível com renderização paralela no GitHub Actions.
(function () {
  const W = 1080;
  const H = 1920;
  const FPS = 30;
  const DURATION = 60.0;

  // Config global compartilhada (utilizada opcionalmente por cast.js)
  globalThis.G = {
    W,
    H,
    C: {
      ink: '#1E1915',
    },
  };

  const SCENES = [
    {
      id: 1,
      title: 'O Pastor e Jessé',
      start: 0.0,
      end: 11.0,
      previewTime: 6.2,
      narration: 'Nas colinas de Belém, o jovem Davi cuidava das ovelhas tocando sua harpa. Então, seu pai Jessé chegou com um chamado urgente.',
    },
    {
      id: 2,
      title: 'O Exército de Israel',
      start: 11.0,
      end: 21.0,
      previewTime: 15.5,
      narration: 'No vale de Elá, o exército de Israel tremia de medo. O rei Saul encarava o desafio do gigante filisteu.',
    },
    {
      id: 3,
      title: 'O Gigante Golias',
      start: 21.0,
      end: 31.0,
      previewTime: 26.8,
      narration: 'Golias gritava todos os dias, coberto de bronze e armado até os dentes. Nenhum soldado tinha coragem de enfrentá-lo.',
    },
    {
      id: 4,
      title: 'As Cinco Pedras',
      start: 31.0,
      end: 41.0,
      previewTime: 36.8,
      narration: 'Sem armadura pesada, Davi confiou em Deus. No riacho, ele escolheu cinco pedras lisas e preparou a sua funda.',
    },
    {
      id: 5,
      title: 'O Confronto',
      start: 41.0,
      end: 52.0,
      previewTime: 46.3,
      narration: 'Davi girou a funda e lançou a pedra com fé. Ela acertou bem na testa de Golias, e o gigante tombou.',
    },
    {
      id: 6,
      title: 'A Vitória',
      start: 52.0,
      end: 60.0,
      previewTime: 56.2,
      narration: 'Israel celebrou a grande vitória. Naquele dia, todos aprenderam que a verdadeira força vem da fé.',
    },
  ];

  // ---------- matemática e determinismo ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const smooth = (k) => k * k * (3 - 2 * k);
  const easeOutCubic = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const easeInCubic = (k) => Math.pow(clamp(k, 0, 1), 3);
  const easeInQuad = (k) => clamp(k, 0, 1) * clamp(k, 0, 1);
  const hash1 = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  function fadeEnvelope(lt, dur, fin = 0.45, fout = 0.45) {
    const a = fin > 0 ? smooth(clamp(lt / fin, 0, 1)) : 1;
    const b = fout > 0 ? smooth(clamp((dur - lt) / fout, 0, 1)) : 1;
    return Math.min(a, b);
  }

  // ---------- cenários e elementos vetoriais ----------
  function drawSky(ctx, top, mid, bot, stop = 0.52) {
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.85);
    g.addColorStop(0, top);
    g.addColorStop(stop, mid);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawSun(ctx, x, y, r, t, rayAlpha = 0.16, rayCount = 12, color = '#FFF5C4') {
    ctx.save();
    ctx.translate(x, y);

    // raios rotativos suaves
    if (rayAlpha > 0) {
      ctx.save();
      ctx.rotate(t * 0.06);
      ctx.fillStyle = `rgba(255, 240, 180, ${rayAlpha})`;
      for (let i = 0; i < rayCount; i++) {
        const a0 = (i / rayCount) * Math.PI * 2;
        const a1 = a0 + (Math.PI / rayCount) * 0.65;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a0) * 1400, Math.sin(a0) * 1400);
        ctx.lineTo(Math.cos(a1) * 1400, Math.sin(a1) * 1400);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // halo
    const hg = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.5);
    hg.addColorStop(0, 'rgba(255, 248, 200, 0.75)');
    hg.addColorStop(0.5, 'rgba(255, 224, 145, 0.25)');
    hg.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // disco
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCloud(ctx, x, y, scale = 1, color = '#FFFBF0', alpha = 0.88) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(-58, 12, 34, 0, Math.PI * 2);
    ctx.arc(-20, -10, 46, 0, Math.PI * 2);
    ctx.arc(30, -4, 42, 0, Math.PI * 2);
    ctx.arc(68, 14, 30, 0, Math.PI * 2);
    ctx.roundRect ? ctx.roundRect(-80, 12, 162, 34, 16) : ctx.rect(-80, 12, 162, 34);
    ctx.fill();
    ctx.restore();
  }

  function drawBirds(ctx, t, yBase = 480, count = 4, color = '#3A322A', speed = 42, scale = 1) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5 * scale;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const bx = ((i * 290 + t * speed + hash1(i * 9) * 180) % (W + 240)) - 120;
      const by = yBase + Math.sin(t * 1.4 + i * 2.1) * 24 + (hash1(i * 17) - 0.5) * 110;
      const flap = Math.sin(t * 6.5 + i * 1.7) * 9 * scale;
      const wing = 16 * scale;
      ctx.beginPath();
      ctx.moveTo(bx - wing, by - flap);
      ctx.quadraticCurveTo(bx - wing * 0.45, by - 8 * scale, bx, by);
      ctx.quadraticCurveTo(bx + wing * 0.45, by - 8 * scale, bx + wing, by - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHill(ctx, yBase, amp, freq, phase, color, strokeColor = null, lw = 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-20, H + 20);
    for (let x = -20; x <= W + 20; x += 24) {
      const y = yBase + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.45 + phase * 1.7) * (amp * 0.35);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 20, H + 20);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (strokeColor && lw > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRock(ctx, x, y, rx, ry, col = '#8F8578', hi = '#B4AA9D', lw = 4.2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(28, 22, 16, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 4, rx * 1.05, ry * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col;
    ctx.strokeStyle = '#1E1915';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(-rx * 1.05, -ry * 1.15, -rx * 0.2, -ry * 1.25);
    ctx.quadraticCurveTo(rx * 0.8, -ry * 1.3, rx, -ry * 0.2);
    ctx.quadraticCurveTo(rx * 1.02, 4, rx * 0.72, 4);
    ctx.lineTo(-rx * 0.78, 4);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.ellipse(-rx * 0.24, -ry * 0.82, rx * 0.62, ry * 0.42, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.stroke();
    ctx.restore();
  }

  function drawOliveTree(ctx, x, y, scale = 1, t = 0) {
    const sway = Math.sin(t * 1.1) * 5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // sombra no chão
    ctx.fillStyle = 'rgba(28, 34, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(6, 4, 108, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // tronco retorcido de oliveira
    ctx.fillStyle = '#6D4A2E';
    ctx.strokeStyle = '#1E1915';
    ctx.lineWidth = 4.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(-18, -110, -28, -210);
    ctx.lineTo(-68, -268);
    ctx.lineTo(-48, -280);
    ctx.lineTo(-6, -225);
    ctx.lineTo(42, -285);
    ctx.lineTo(62, -270);
    ctx.lineTo(18, -208);
    ctx.quadraticCurveTo(22, -108, 34, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // textura casca
    ctx.strokeStyle = '#4B311B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -20);
    ctx.quadraticCurveTo(-4, -95, -8, -165);
    ctx.moveTo(12, -12);
    ctx.quadraticCurveTo(10, -85, 6, -150);
    ctx.stroke();

    // copa em camadas suaves (verde-oliva mediterrâneo)
    const puffs = [
      [-86 + sway * 0.6, -286, 68, 52, '#5E7C41'],
      [84 + sway * 0.7, -284, 72, 54, '#56733A'],
      [-2 + sway * 0.8, -328, 92, 66, '#6E8F4E'],
      [-52 + sway, -342, 64, 48, '#7CA058'],
      [48 + sway, -340, 62, 46, '#719450'],
      [2 + sway * 1.1, -372, 70, 50, '#88AD63'],
    ];
    puffs.forEach(([px, py, rx, ry, col]) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#1E1915';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.restore();
  }

  function drawGrassTuft(ctx, x, y, scale = 1, t = 0, color = '#4F7A33') {
    const sw = Math.sin(t * 2.0 + x * 0.03) * 5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-18 + sw * 0.5, -18, -22 + sw, -30);
    ctx.moveTo(0, 0);   ctx.quadraticCurveTo(sw * 0.4, -22, 2 + sw, -38);
    ctx.moveTo(10, 0);  ctx.quadraticCurveTo(18 + sw * 0.5, -16, 24 + sw, -26);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlower(ctx, x, y, scale = 1, petalCol = '#FFF5D2', t = 0) {
    const sw = Math.sin(t * 2.1 + x * 0.04) * 3;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#4B7531';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sw * 0.5, -14, sw, -26);
    ctx.stroke();
    ctx.translate(sw, -26);
    ctx.fillStyle = petalCol;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 6, Math.sin(a) * 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#F2B83B';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDustPuff(ctx, x, y, r, alpha, col = '#D9B98C') {
    if (alpha <= 0 || r <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.arc(x - r * 0.65, y + r * 0.16, r * 0.72, 0, Math.PI * 2);
    ctx.arc(x + r * 0.68, y + r * 0.14, r * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDistantSoldiers(ctx, yBase, count, xMin, xMax, color, bannerColor) {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? i / (count - 1) : 0.5;
      const sx = lerp(xMin, xMax, frac) + (hash1(i * 11) - 0.5) * 14;
      const h = 34 + hash1(i * 7) * 12;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(sx - 7, yBase - h, 14, h, 4) : ctx.rect(sx - 7, yBase - h, 14, h);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx, yBase - h - 7, 7, 0, Math.PI * 2);
      ctx.fill();
      // lança fina
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx + 9, yBase);
      ctx.lineTo(sx + 9, yBase - h - 38);
      ctx.stroke();

      if (i % 4 === 1 && bannerColor) {
        ctx.fillStyle = bannerColor;
        ctx.beginPath();
        ctx.moveTo(sx + 9, yBase - h - 38);
        ctx.lineTo(sx + 34, yBase - h - 29);
        ctx.lineTo(sx + 9, yBase - h - 18);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawShepherdPouch(ctx, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#7A4A24';
    ctx.strokeStyle = '#1E1915';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, -14);
    ctx.lineTo(18, -14);
    ctx.quadraticCurveTo(24, 18, 0, 22);
    ctx.quadraticCurveTo(-24, 18, -18, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // aba da bolsa
    ctx.fillStyle = '#9A6032';
    ctx.beginPath();
    ctx.moveTo(-19, -15);
    ctx.lineTo(19, -15);
    ctx.quadraticCurveTo(0, 4, -19, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawSling(ctx, hx, hy, angle, len = 76, withStone = true, glow = 0, trail = 0) {
    ctx.save();
    ctx.translate(hx, hy);

    // arco de movimento ao girar
    if (trail > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 228, 132, ${0.42 * trail})`;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, len, angle - 1.9 * trail, angle);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 250, 220, ${0.7 * trail})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, len, angle - 1.1 * trail, angle);
      ctx.stroke();
      ctx.restore();
    }

    const px = Math.cos(angle) * len;
    const py = Math.sin(angle) * len;
    const nx = -Math.sin(angle) * 6;
    const ny = Math.cos(angle) * 6;

    // duas cordas
    ctx.strokeStyle = '#6A3F1D';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(px + nx, py + ny);
    ctx.moveTo(0, 0); ctx.lineTo(px - nx, py - ny);
    ctx.stroke();

    // berço de couro
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = '#523015';
    ctx.strokeStyle = '#1E1915';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (withStone) {
      if (glow > 0) {
        ctx.fillStyle = `rgba(255, 232, 130, ${0.55 * glow})`;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#E5DED0';
      ctx.strokeStyle = '#1E1915';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawTitleBadge(ctx, alpha, mainText, subText, cy = 285) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // placa discreta quente com contorno fino dourado
    ctx.font = '800 68px "DejaVu Sans", "Liberation Sans", "Noto Sans", system-ui, sans-serif';
    const mw = Math.max(ctx.measureText(mainText).width + 92, 540);
    const bh = subText ? 168 : 112;
    const bx = W / 2 - mw / 2;
    const by = cy - bh / 2;

    ctx.fillStyle = 'rgba(24, 19, 14, 0.56)';
    ctx.strokeStyle = 'rgba(246, 204, 102, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx, by, mw, bh, 32) : ctx.rect(bx, by, mw, bh);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1E1915';
    const ty = subText ? cy - 22 : cy;
    ctx.strokeText(mainText, W / 2, ty);
    ctx.fillStyle = '#FFF4CF';
    ctx.fillText(mainText, W / 2, ty);

    if (subText) {
      ctx.font = '600 34px "DejaVu Sans", "Liberation Sans", "Noto Sans", system-ui, sans-serif';
      ctx.fillStyle = '#F3C75D';
      ctx.fillText(subText, W / 2, cy + 44);
    }
    ctx.restore();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawSubtitle(ctx, text, alpha) {
    if (!text || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 40px "DejaVu Sans", "Liberation Sans", "Noto Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxTextW = 860;
    const lines = wrapLines(ctx, text, maxTextW);
    const lineH = 54;
    const padX = 42;
    const padY = 26;
    const maxLineW = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
    const boxW = Math.min(960, maxLineW + padX * 2);
    const boxH = lines.length * lineH + padY * 2 - 8;
    const centerY = 1615;
    const boxX = W / 2 - boxW / 2;
    const boxY = centerY - boxH / 2;

    ctx.fillStyle = 'rgba(18, 15, 12, 0.72)';
    ctx.strokeStyle = 'rgba(242, 193, 78, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(boxX, boxY, boxW, boxH, 28) : ctx.rect(boxX, boxY, boxW, boxH);
    ctx.fill();
    ctx.stroke();

    lines.forEach((line, i) => {
      const ly = boxY + padY + lineH * (i + 0.44);
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(14, 11, 8, 0.9)';
      ctx.lineJoin = 'round';
      ctx.strokeText(line, W / 2, ly);
      ctx.fillStyle = '#FFFDF7';
      ctx.fillText(line, W / 2, ly);
    });
    ctx.restore();
  }

  // ---------- CENA 1: Davi no campo com as ovelhas + chegada de Jessé (0-11s) ----------
  function scene1(ctx, t, lt) {
    const camZ = lerp(1.0, 1.035, smooth(lt / 11.0));
    ctx.save();
    ctx.translate(W / 2, 1220);
    ctx.scale(camZ, camZ);
    ctx.translate(-W / 2, -1220);

    drawSky(ctx, '#4B89CC', '#91C8EC', '#FCE7AC', 0.56);
    drawSun(ctx, 840, 420, 92, t, 0.14, 12);

    // nuvens suaves
    drawCloud(ctx, 180 + lt * 16, 360, 1.05, '#FFFDF5', 0.9);
    drawCloud(ctx, 690 + lt * 11, 290, 0.85, '#FFFBF0', 0.82);
    drawCloud(ctx, 420 + lt * 8, 560, 0.72, '#FFF8E6', 0.7);
    drawBirds(ctx, t, 540, 4, '#4B5146', 36, 1.0);

    // colinas de Belém
    drawHill(ctx, 960, 56, 0.0042, 0.4, '#8DB36F');
    drawHill(ctx, 1110, 48, 0.0052, 2.2, '#739D54');
    drawHill(ctx, 1285, 36, 0.0046, 0.9, '#5E8A42', '#3D5F2A', 3.5);

    // ovelha distante na colina
    CAST.sheep(ctx, {
      x: 420 + Math.sin(t * 0.4) * 8,
      y: 1295,
      scale: 0.62,
      flip: 1,
      fur: '#F1E9DA',
      blink: (t % 4.3) > 4.15,
    });

    // oliveira enquadrando a esquerda (bem atrás de Jessé)
    drawOliveTree(ctx, 118, 1320, 1.18, t);

    // chão / prado frontal
    ctx.fillStyle = '#538038';
    ctx.fillRect(-40, 1320, W + 80, H - 1280);
    ctx.fillStyle = '#477030';
    ctx.fillRect(-40, 1465, W + 80, H - 1420);

    // trilha suave onde Jessé caminha
    ctx.save();
    ctx.fillStyle = 'rgba(205, 174, 124, 0.45)';
    ctx.beginPath();
    ctx.ellipse(320, 1378, 430, 36, -0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // pedra onde Davi descansa enquanto toca
    drawRock(ctx, 745, 1368, 72, 42, '#9A9081', '#C4BAA8');

    // Davi: 0-5.8s toca harpa sentado; 5.8-11s levanta para ouvir o pai
    const jesseEnter = invLerp(3.0, 6.7, lt);
    const jesseX = lerp(-130, 290, easeOutCubic(jesseEnter));
    const jesseWalking = lt >= 3.0 && lt < 6.7;
    const davidStanding = lt >= 5.8;
    const davidPlaying = lt < 5.6;

    // animais no campo
    CAST.sheep(ctx, {
      x: 520,
      y: 1388,
      scale: 1.0,
      flip: 1,
      resting: lt < 6.3,
      hop: lt >= 6.3 && lt < 6.7 ? Math.sin(invLerp(6.3, 6.7, lt) * Math.PI) * 18 : 0,
      fur: '#FAF8F2',
      faceColor: '#433833',
      blink: (t % 3.9) > 3.74,
    });
    CAST.sheep(ctx, {
      x: 915,
      y: 1396,
      scale: 0.96,
      flip: -1,
      fur: '#F4EDE0',
      faceColor: '#4B3E36',
      hop: davidPlaying ? Math.max(0, Math.sin(t * 3.1)) * 6 : 0,
      blink: (t % 4.7) > 4.55,
    });
    CAST.bunny(ctx, {
      x: 632,
      y: 1418,
      scale: 0.72,
      flip: lt > 5.0 ? -1 : 1,
      hop: davidPlaying ? Math.abs(Math.sin(t * 4.4)) * 16 : 0,
      blink: (t % 3.2) > 3.05,
    });

    // Davi
    const davidProps = {
      x: 745,
      y: 1365,
      scale: 1.15,
      flip: -1,
      t,
      sit: !davidStanding,
      playing: davidPlaying,
      chordPulse: davidPlaying ? Math.pow(Math.max(0, Math.sin(t * 3.2)), 4) * 0.65 : 0,
      bob: davidStanding && lt < 6.2 ? Math.sin(invLerp(5.8, 6.2, lt) * Math.PI) * 14 : Math.sin(t * 2.2) * 2,
      lightDir: 1,
    };
    if (!davidPlaying) {
      davidProps.expr = lt < 7.8 ? 'surprised' : 'happy';
    }
    CAST.david(ctx, davidProps);

    // notas musicais e corações enquanto toca harpa
    if (lt < 6.0) {
      const noteFade = smooth(invLerp(6.0, 5.1, lt));
      for (let i = 0; i < 4; i++) {
        const p = ((t * 0.45 + i * 0.25) % 1);
        const nx = 685 - p * 120 + Math.sin(p * 6 + i) * 24;
        const ny = 1135 - p * 230;
        const a = Math.sin(p * Math.PI) * noteFade;
        CAST.emote(ctx, i % 2 === 0 ? 'notes' : 'note', nx, ny, { size: 0.85 + p * 0.25, alpha: a });
      }
      const ha = Math.sin(clamp((lt % 3.0) / 3.0, 0, 1) * Math.PI) * noteFade;
      CAST.emote(ctx, 'heart', 525, 1270 - (lt % 3.0) * 32, { size: 0.72, alpha: ha });
    }

    // chegada de Jessé (pai de Davi)
    if (lt >= 2.8) {
      CAST.jesse(ctx, {
        x: jesseX,
        y: 1372,
        scale: 1.18,
        flip: 1,
        t,
        walkPhase: jesseWalking ? t * 6.0 : null,
        bob: jesseWalking ? Math.abs(Math.sin(t * 6.0)) * 7 : Math.sin(t * 2.0) * 2,
        mood: lt < 6.7 ? 'frown' : 'talk',
        blink: (t % 3.8) > 3.65,
      });

      // pequeno balão/sinal de urgência quando Jessé para para chamar Davi
      if (lt >= 6.8 && lt < 9.5) {
        const pulse = Math.sin(invLerp(6.8, 7.2, lt) * Math.PI * 0.5);
        const exAlpha = fadeEnvelope(lt - 6.8, 2.7, 0.25, 0.4);
        ctx.save();
        ctx.globalAlpha = exAlpha;
        ctx.translate(382, 1020 - Math.sin(t * 4) * 5);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#FFF5D0';
        ctx.strokeStyle = '#1E1915';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#C9382C';
        ctx.font = '900 44px "DejaVu Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', 0, 2);
        ctx.restore();
      }
    }

    // flores e tufos de grama em primeiro plano
    [70, 210, 410, 580, 770, 960, 1025].forEach((gx, i) => {
      drawGrassTuft(ctx, gx, 1448 + (i % 2) * 34, 0.95 + hash1(i) * 0.35, t, '#3A6325');
    });
    [150, 345, 675, 865, 1005].forEach((fx, i) => {
      drawFlower(ctx, fx, 1485 + (i % 3) * 28, 1.0, i % 2 === 0 ? '#FFF6D6' : '#F8B9C4', t);
    });

    ctx.restore();

    // Título inicial limpo no céu
    const titleAlpha = fadeEnvelope(lt, 4.1, 0.55, 0.75);
    if (lt < 4.2) {
      drawTitleBadge(ctx, titleAlpha, 'DAVI E GOLIAS', 'Uma história de coragem e fé', 290);
    }
  }

  // ---------- CENA 2: Exército de Israel, Saul e Jônatas (11-21s) ----------
  function scene2(ctx, t, lt) {
    const camZ = lerp(1.0, 1.065, smooth(lt / 10.0));
    ctx.save();
    ctx.translate(W / 2, 1140);
    ctx.scale(camZ, camZ);
    ctx.translate(-W / 2, -1140);

    drawSky(ctx, '#4C688A', '#C3A68A', '#F1C688', 0.52);
    drawSun(ctx, 250, 460, 88, t, 0.1, 10, '#FFEAB2');
    drawCloud(ctx, 740 - lt * 10, 340, 1.1, '#EBD8C0', 0.65);
    drawCloud(ctx, 220 - lt * 6, 620, 0.85, '#E4CCB0', 0.52);

    // colina filisteia ao fundo
    drawHill(ctx, 885, 50, 0.0046, 1.8, '#8B7058');
    drawDistantSoldiers(ctx, 885, 14, 100, 980, '#5A3A2E', '#B42E26');

    // vale de Elá
    drawHill(ctx, 1070, 38, 0.004, 0.5, '#A98A5C', '#6F5432', 3.5);
    ctx.fillStyle = '#9C7E52';
    ctx.fillRect(-40, 1140, W + 80, H - 1100);
    ctx.fillStyle = '#85673E';
    ctx.fillRect(-40, 1340, W + 80, H - 1300);

    // poeira levada pelo vento
    for (let i = 0; i < 6; i++) {
      const dx = ((i * 220 + lt * 70) % (W + 260)) - 130;
      const dy = 1180 + (i % 3) * 90 + Math.sin(t + i) * 18;
      drawDustPuff(ctx, dx, dy, 65 + (i % 2) * 28, 0.18, '#E6C99E');
    }

    // pelotão completo de Israel com estandarte
    CAST.israelArmy(ctx, {
      x: 540,
      y: 1255,
      scale: 1.46,
      t,
      bob: Math.sin(t * 2.2) * 2.5,
    });

    // sombra suave para destacar o primeiro plano
    const fg = ctx.createLinearGradient(0, 1180, 0, 1500);
    fg.addColorStop(0, 'rgba(72, 48, 24, 0)');
    fg.addColorStop(1, 'rgba(66, 44, 22, 0.35)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 1180, W, 360);

    // Rei Saul e Príncipe Jônatas tensos
    CAST.saul(ctx, {
      x: 345,
      y: 1438,
      scale: 1.24,
      flip: 1,
      mood: lt < 5.5 ? 'frown' : 'stern',
      t,
      blink: (t % 4.1) > 3.96,
      bob: Math.sin(t * 2.0) * 2,
    });

    CAST.jonathan(ctx, {
      x: 745,
      y: 1438,
      scale: 1.18,
      flip: -1,
      mood: 'frown',
      t,
      blink: (t % 3.6) > 3.46,
      bob: Math.sin(t * 2.0 + 0.8) * 2,
    });

    // gota de suor discreta ao lado do Rei Saul mostrando apreensão
    const sweatP = (lt * 0.8) % 1;
    ctx.save();
    ctx.globalAlpha = Math.sin(sweatP * Math.PI) * 0.9;
    ctx.fillStyle = '#9AD4F5';
    ctx.strokeStyle = '#1E1915';
    ctx.lineWidth = 2.6;
    const sx = 415;
    const sy = 1138 + sweatP * 24;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 16);
    ctx.quadraticCurveTo(sx + 10, sy + 2, sx, sy + 10);
    ctx.quadraticCurveTo(sx - 10, sy + 2, sx, sy - 16);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // tufos secos e pedrinhas
    [95, 225, 535, 920, 1005].forEach((gx, i) => {
      drawGrassTuft(ctx, gx, 1468 + (i % 2) * 22, 0.85, t, '#6C5932');
    });

    ctx.restore();
  }

  // ---------- CENA 3: O Gigante Golias (21-31s) ----------
  function scene3(ctx, t, lt) {
    // tremor nos dois passos pesados do gigante
    const step1 = Math.max(0, 1 - Math.abs(lt - 1.25) / 0.28);
    const step2 = Math.max(0, 1 - Math.abs(lt - 2.65) / 0.28);
    const stomp = Math.max(step1, step2);
    const shakeX = Math.sin(t * 58) * stomp * 12;
    const shakeY = Math.cos(t * 49) * stomp * 10;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    drawSky(ctx, '#382238', '#9F3C2A', '#EC9844', 0.56);
    drawSun(ctx, 540, 620, 165, t, 0.12, 16, '#FFD282');

    // nuvens pesadas
    drawCloud(ctx, 200 + lt * 12, 340, 1.35, '#6A3132', 0.65);
    drawCloud(ctx, 840 - lt * 10, 420, 1.25, '#78362F', 0.62);

    // montanha dramática
    drawHill(ctx, 1050, 74, 0.0042, 2.5, '#593424');
    drawHill(ctx, 1215, 42, 0.005, 0.8, '#6B432B', '#2A1911', 4);

    ctx.fillStyle = '#7C5332';
    ctx.fillRect(-40, 1240, W + 80, H - 1200);
    ctx.fillStyle = '#623F24';
    ctx.fillRect(-40, 1410, W + 80, H - 1380);

    // exército filisteu distante no lado direito
    drawDistantSoldiers(ctx, 1185, 9, 680, 1040, '#3C221B', '#B81C1C');

    // movimento de entrada do gigante Golias
    const walkP = invLerp(0, 3.0, lt);
    const goliathX = lerp(615, 560, smooth(walkP));
    const walking = lt < 3.0;
    const spearRaise = lt >= 3.2 ? 18 + Math.sin((lt - 3.2) * 3.8) * 14 : 0;

    CAST.goliath(ctx, {
      x: goliathX,
      y: 1410,
      scale: 1.56,
      flip: -1,
      t,
      walkPhase: walking ? t * 4.4 : null,
      bob: walking ? Math.abs(Math.sin(t * 4.4)) * 12 : Math.sin(t * 2.2) * 3,
      mood: 'shout',
      spearRaise,
      blink: (t % 5.0) > 4.86,
    });

    // poeira nos passos pesados
    if (lt > 1.0 && lt < 2.2) {
      const p = invLerp(1.0, 2.2, lt);
      drawDustPuff(ctx, goliathX - 65, 1405, 34 + p * 68, (1 - p) * 0.58, '#C89B6E');
    }
    if (lt > 2.4 && lt < 3.7) {
      const p = invLerp(2.4, 3.7, lt);
      drawDustPuff(ctx, goliathX + 55, 1408, 36 + p * 74, (1 - p) * 0.62, '#C89B6E');
    }

    // marcas de fúria ao lado do elmo de Golias
    if (lt > 3.0) {
      const angSize = 1.05 + Math.sin(t * 8) * 0.14;
      CAST.emote(ctx, 'anger', goliathX + 128, 930, { size: angSize, alpha: 0.92, color: '#FF6A4A' });
      CAST.emote(ctx, 'anger', goliathX - 135, 960, { size: angSize * 0.85, alpha: 0.78, color: '#FFB852' });
    }

    // silhueta pequena e corajosa de Davi surgindo no fim da cena
    if (lt > 6.5) {
      const dp = easeOutCubic(invLerp(6.5, 7.8, lt));
      ctx.save();
      ctx.translate(lerp(-40, 128, dp), 1245);
      ctx.globalAlpha = dp;
      CAST.stickman(ctx, {
        scale: 0.52,
        flip: 1,
        outfit: 'tunic',
        shirtColor: '#E5D3B3',
        accentColor: '#9C4230',
        hairStyle: 'shepherd',
        hairColor: '#4E2F1B',
        expr: 'determined',
        drawShadow: true,
        leftArm: { elbow: [-12, 32], hand: [-4, 62] },
        rightArm: { elbow: [16, 26], hand: [26, 48] },
      });
      ctx.restore();
    }

    drawRock(ctx, 130, 1465, 58, 34, '#6E4C32', '#946B48');
    drawRock(ctx, 940, 1475, 68, 38, '#66452E', '#8C6242');

    ctx.restore();
  }

  // ---------- CENA 4: As Cinco Pedras no Riacho (31-41s) ----------
  function scene4(ctx, t, lt) {
    drawSky(ctx, '#387AC0', '#83C2E8', '#F7EFCE', 0.56);
    drawSun(ctx, 860, 320, 84, t, 0.14, 12, '#FFF7CC');
    drawCloud(ctx, 210 + lt * 12, 330, 1.0, '#FFFDF5', 0.88);
    drawCloud(ctx, 640 + lt * 8, 490, 0.8, '#FFF9E8', 0.78);
    drawBirds(ctx, t, 460, 3, '#4B575E', 38, 0.9);

    drawHill(ctx, 945, 52, 0.0044, 1.2, '#86AE69');
    drawHill(ctx, 1085, 38, 0.005, 3.1, '#6C984E', '#3D6229', 3.5);

    // margem verde
    ctx.fillStyle = '#5D8D41';
    ctx.fillRect(0, 1090, W, H - 1090);

    // riacho azul cristalino serpenteando
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-20, 1215);
    ctx.bezierCurveTo(320, 1185, 660, 1295, W + 20, 1255);
    ctx.lineTo(W + 20, 1510);
    ctx.bezierCurveTo(660, 1565, 320, 1405, -20, 1460);
    ctx.closePath();
    const wg = ctx.createLinearGradient(0, 1210, 0, 1510);
    wg.addColorStop(0, '#4FA9D8');
    wg.addColorStop(0.5, '#3790C4');
    wg.addColorStop(1, '#2B729E');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = '#D6C49D';
    ctx.lineWidth = 18;
    ctx.stroke();

    // linhas brilhantes da correnteza
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const rx = ((i * 170 + lt * 95) % (W + 180)) - 90;
      const ry = 1275 + (i % 4) * 52 + Math.sin(rx * 0.008) * 28;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 68, ry + Math.sin(t * 2 + i) * 6);
      ctx.stroke();
    }
    ctx.restore();

    // juncos nas margens
    [110, 138, 920, 950, 976].forEach((rx, i) => {
      const sway = Math.sin(t * 1.9 + i) * 7;
      ctx.strokeStyle = '#3B6627';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx, 1235 + (i > 1 ? 35 : 0));
      ctx.quadraticCurveTo(rx + sway * 0.5, 1145, rx + sway, 1085 + (i % 2) * 26);
      ctx.stroke();
      ctx.fillStyle = '#6A4122';
      ctx.beginPath();
      ctx.ellipse(rx + sway, 1098 + (i % 2) * 26, 7, 18, sway * 0.015, 0, Math.PI * 2);
      ctx.fill();
    });

    // tempos de coleta das 5 pedras
    const pickTimes = [1.0, 2.2, 3.4, 4.6, 5.8];
    const stonePositions = [
      [595, 1348],
      [655, 1378],
      [718, 1336],
      [775, 1382],
      [832, 1352],
    ];
    let pickedCount = 0;
    let activeDip = 0;
    pickTimes.forEach((pt, i) => {
      if (lt >= pt + 0.35) pickedCount = i + 1;
      const dist = Math.abs(lt - pt);
      if (dist < 0.45) {
        activeDip = Math.max(activeDip, Math.cos((dist / 0.45) * Math.PI * 0.5));
      }
      // desenha pedra no riacho se ainda não foi pega
      if (lt < pt) {
        const [sx, sy] = stonePositions[i];
        ctx.fillStyle = '#EDE6D8';
        ctx.strokeStyle = '#1E1915';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 18, 12, (i - 2) * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });

    // Davi (sem harpa, com bolsa de pastor e funda!)
    const standingProud = lt >= 6.8;
    const armAngle = standingProud ? -0.9 + Math.sin((lt - 6.8) * 3.5) * 0.25 : lerp(0.8, 1.3, activeDip);
    const lean = standingProud ? 0 : activeDip * 0.24;

    CAST.stickman(ctx, {
      x: 418,
      y: 1320,
      scale: 1.24,
      flip: 1,
      outfit: 'tunic',
      shirtColor: '#E5D3B3',
      accentColor: '#9C4230',
      hairStyle: 'shepherd',
      hairColor: '#4E2F1B',
      expr: standingProud ? 'determined' : 'happy',
      blink: (t % 3.6) > 3.46,
      lean,
      bob: Math.sin(t * 2.2) * 2,
      leftArm: { elbow: [-22, 34], hand: [-12, 66] },
      rightArm: standingProud
        ? { elbow: [28, 6], hand: [52, -26] }
        : { elbow: [24 + activeDip * 18, 34 + activeDip * 14], hand: [34 + activeDip * 36, 56 + activeDip * 28] },
      drawFront: (c, { shY, hipY }) => {
        drawShepherdPouch(c, -6, hipY + 14, 0.92);
        if (standingProud) {
          drawSling(c, 74, shY - 12, armAngle + Math.PI * 0.5, 62, true, 0.85, 0.35);
        }
      },
    });

    // animação das pedras voando do riacho para a bolsa de Davi
    pickTimes.forEach((pt, i) => {
      if (lt >= pt && lt <= pt + 0.55) {
        const p = invLerp(pt, pt + 0.55, lt);
        const [sx, sy] = stonePositions[i];
        const tx = 412;
        const ty = 1228;
        const x = lerp(sx, tx, p);
        const y = lerp(sy, ty, p) - Math.sin(p * Math.PI) * 165;
        ctx.fillStyle = '#FFF3CC';
        ctx.strokeStyle = '#1E1915';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x, y, 16, 12, p * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        CAST.emote(ctx, 'spark', x, y - 22, { size: 0.72, alpha: 1 - p * 0.3 });
      }
    });

    // contador visual elegante das 5 pedras lisas
    const counterAlpha = fadeEnvelope(lt, 9.6, 0.5, 0.6);
    if (counterAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = counterAlpha;
      const bw = 490;
      const bh = 112;
      const bx = W / 2 - bw / 2;
      const by = 430;
      ctx.fillStyle = 'rgba(20, 28, 36, 0.62)';
      ctx.strokeStyle = 'rgba(245, 208, 108, 0.8)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 56) : ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < 5; i++) {
        const cx = bx + 84 + i * 80;
        const cy = by + bh / 2;
        const lit = i < pickedCount;
        ctx.fillStyle = lit ? '#F2E7CA' : 'rgba(255, 255, 255, 0.16)';
        ctx.strokeStyle = lit ? '#1E1915' : 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 24, 18, (i % 2 === 0 ? -0.14 : 0.12), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (lit) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.beginPath();
          ctx.ellipse(cx - 7, cy - 6, 8, 4.5, -0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawGrassTuft(ctx, 180, 1465, 1.0, t, '#366124');
    drawGrassTuft(ctx, 885, 1480, 0.95, t, '#366124');
    drawFlower(ctx, 255, 1485, 1.0, '#FFF5D2', t);

    ctx.restore();
  }

  // ---------- CENA 5: O Confronto e a Queda de Golias (41-52s) ----------
  function scene5(ctx, t, lt) {
    // tempos locais dos eventos
    const tRelease = 3.5;
    const tHit = 5.1;
    const tFallStart = 5.7;
    const tFallLand = 7.4;

    // tremor no impacto e na queda
    let shake = 0;
    if (lt >= tHit && lt < tHit + 0.55) {
      shake = (1 - (lt - tHit) / 0.55) * 18;
    } else if (lt >= tFallLand && lt < tFallLand + 0.75) {
      shake = (1 - (lt - tFallLand) / 0.75) * 24;
    }
    const sx = Math.sin(t * 70) * shake;
    const sy = Math.cos(t * 62) * shake * 0.85;

    ctx.save();
    ctx.translate(sx, sy);

    // céu tempestuoso que abre em luz dourada após a queda
    const afterWin = smooth(invLerp(tFallLand, 10.2, lt));
    drawSky(
      ctx,
      afterWin > 0.5 ? '#3D6DA6' : '#313F5C',
      afterWin > 0.5 ? '#C4AE84' : '#8C684D',
      '#F2C06C',
      0.54
    );
    drawSun(ctx, 250, 480, 110, t, 0.12 + afterWin * 0.14, 14, '#FFE9A8');
    drawCloud(ctx, 180 - afterWin * 70, 310, 1.2, '#4A556E', 0.65 - afterWin * 0.25);
    drawCloud(ctx, 820 + afterWin * 90, 370, 1.28, '#53454E', 0.65 - afterWin * 0.25);

    // colinas e exércitos distantes assistindo ao duelo
    drawHill(ctx, 1120, 45, 0.0046, 0.3, '#88724B');
    drawDistantSoldiers(ctx, 1120, 8, 25, 290, '#2C4968', '#1F5FA8');
    drawDistantSoldiers(ctx, 1120, 8, 790, 1055, '#592B24', '#B81C1C');

    // solo do campo de batalha
    ctx.fillStyle = '#AE8B58';
    ctx.fillRect(-40, 1260, W + 80, H - 1220);
    ctx.fillStyle = '#927042';
    ctx.fillRect(-40, 1388, W + 80, H - 1348);

    // linhas de velocidade sutis durante o voo da pedra
    if (lt >= tRelease && lt < tHit) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 240, 185, 0.28)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const y = 900 + i * 70;
        const x = ((lt - tRelease) * 900 + i * 190) % W;
        ctx.beginPath();
        ctx.moveTo(x - 160, y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Davi à esquerda
    const throwing = lt >= tRelease && lt < tRelease + 0.65;
    const victoryPose = lt >= tFallLand;
    const spinAngle = lt < tRelease ? (lt * lt * 7.8 + lt * 4.5) : 0.2;
    const spinTrail = lt < tRelease ? clamp(lt / 1.5, 0.3, 1.0) : 0;

    CAST.stickman(ctx, {
      x: 195,
      y: 1388,
      scale: 1.08,
      flip: 1,
      outfit: 'tunic',
      shirtColor: '#E5D3B3',
      accentColor: '#9C4230',
      hairStyle: 'shepherd',
      hairColor: '#4E2F1B',
      expr: victoryPose ? 'happy' : 'determined',
      lean: throwing ? 0.16 : (lt < tRelease ? -0.05 : 0),
      bob: victoryPose ? Math.abs(Math.sin((lt - tFallLand) * 5.2)) * 8 : 0,
      leftArm: { elbow: [-18, 28], hand: [-4, 52] },
      rightArm: throwing
        ? { elbow: [36, 4], hand: [74, -22] }
        : victoryPose
          ? { elbow: [22, -4], hand: [36, -54] }
          : { elbow: [24, -4], hand: [42, -48] },
      drawFront: (c, { shY, hipY }) => {
        drawShepherdPouch(c, -6, hipY + 14, 0.88);
        if (lt < tRelease) {
          drawSling(c, 64, shY - 34, spinAngle, 72, true, 0.8, spinTrail);
        } else if (victoryPose) {
          drawSling(c, 58, shY - 40, Math.PI * 0.48, 56, false, 0, 0);
        }
      },
    });

    // Golias à direita (vivo -> atordoado -> tombando face ao chão)
    const fallProg = easeInQuad(invLerp(tFallStart, tFallLand, lt));
    const fallAngle = -fallProg * Math.PI * 0.49;
    const stunned = lt >= tHit;
    const gx = 860 - fallProg * 12;
    const gy = 1386;

    ctx.save();
    ctx.translate(gx, gy - 14);
    ctx.rotate(fallAngle);
    CAST.goliath(ctx, {
      x: 0,
      y: 14,
      scale: 1.26,
      flip: -1,
      t,
      mood: stunned ? 'frown' : 'shout',
      blink: stunned,
      spearRaise: stunned ? 0 : 22 + Math.sin(t * 5) * 8,
    });
    ctx.restore();

    // pedra voadora do lançamento até a testa exata de Golias
    const targetX = 845;
    const targetY = 1042;
    if (lt >= tRelease && lt <= tHit) {
      const p = invLerp(tRelease, tHit, lt);
      const x = lerp(292, targetX, p);
      const y = lerp(1122, targetY, p) - Math.sin(p * Math.PI) * 145;

      // rastro dourado
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 118, 0.72)';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const tailP = Math.max(0, p - 0.24);
      const tx = lerp(292, targetX, tailP);
      const ty = lerp(1122, targetY, tailP) - Math.sin(tailP * Math.PI) * 145;
      ctx.moveTo(tx, ty);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#FFF5D0';
      ctx.strokeStyle = '#1E1915';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // ondas de choque e estrelinhas no impacto
    if (lt >= tHit && lt < tHit + 0.85) {
      const ip = invLerp(tHit, tHit + 0.85, lt);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 244, 190, ${1 - ip})`;
      ctx.lineWidth = (1 - ip) * 14 + 2;
      ctx.beginPath();
      ctx.arc(targetX, targetY, 24 + ip * 185, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + ip * 2.4;
        CAST.emote(ctx, 'spark', targetX + Math.cos(a) * (40 + ip * 120), targetY + Math.sin(a) * (40 + ip * 120), {
          size: 1.0 - ip * 0.4,
          alpha: 1 - ip,
        });
      }
    }

    // nuvem grande de poeira quando o gigante tomba
    if (lt >= tFallLand && lt < tFallLand + 2.8) {
      const dp = invLerp(tFallLand, tFallLand + 2.8, lt);
      const da = Math.sin(clamp(dp * 1.4, 0, 1) * Math.PI) * (1 - dp * 0.65);
      drawDustPuff(ctx, 470, 1368 - dp * 42, 72 + dp * 68, da * 0.72, '#D9BA8E');
      drawDustPuff(ctx, 645, 1358 - dp * 55, 86 + dp * 82, da * 0.76, '#E2C69C');
      drawDustPuff(ctx, 815, 1372 - dp * 35, 62 + dp * 56, da * 0.66, '#D1B184');
    }

    // flash breve no instante do impacto
    if (lt >= tHit && lt < tHit + 0.24) {
      const fa = (1 - (lt - tHit) / 0.24) * 0.5;
      ctx.fillStyle = `rgba(255, 250, 224, ${fa})`;
      ctx.fillRect(-40, -40, W + 80, H + 80);
    }

    ctx.restore();
  }

  // ---------- CENA 6: Vitória e Paz (52-60s) ----------
  function scene6(ctx, t, lt) {
    drawSky(ctx, '#3274BE', '#8AC8EC', '#FFE8AA', 0.55);
    drawSun(ctx, 540, 560, 135, t, 0.2, 16, '#FFF7C8');
    drawBirds(ctx, t, 460, 6, '#FFFFFF', 46, 1.05);
    drawCloud(ctx, 180 + lt * 12, 340, 1.0, '#FFFDF5', 0.9);
    drawCloud(ctx, 860 - lt * 10, 380, 0.92, '#FFFBF0', 0.85);

    // colinas verdes iluminadas
    drawHill(ctx, 1020, 48, 0.0044, 0.7, '#7FA963');
    drawHill(ctx, 1170, 36, 0.0048, 2.3, '#649348', '#3B5E27', 3.5);

    ctx.fillStyle = '#57873B';
    ctx.fillRect(0, 1210, W, H - 1210);
    ctx.fillStyle = '#487430';
    ctx.fillRect(0, 1455, W, H - 1455);

    // exército de Israel celebrando ao fundo
    CAST.israelArmy(ctx, {
      x: 540,
      y: 1218,
      scale: 1.02,
      t,
      bob: Math.abs(Math.sin(t * 6.5)) * 10,
    });

    // Saul e Jônatas sorrindo e erguendo as lanças
    CAST.saul(ctx, {
      x: 195,
      y: 1345,
      scale: 0.92,
      flip: 1,
      mood: 'smile',
      spearRaise: 16 + Math.abs(Math.sin(t * 5.2)) * 10,
      t,
    });
    CAST.jonathan(ctx, {
      x: 885,
      y: 1345,
      scale: 0.88,
      flip: -1,
      mood: 'smile',
      spearRaise: 16 + Math.abs(Math.sin(t * 5.2 + 0.6)) * 10,
      t,
    });

    // animais felizes pulando ao redor de Davi
    CAST.sheep(ctx, {
      x: 292,
      y: 1438,
      scale: 0.98,
      flip: 1,
      hop: Math.abs(Math.sin(t * 4.6)) * 14,
      fur: '#FAF8F2',
    });
    CAST.sheep(ctx, {
      x: 782,
      y: 1436,
      scale: 0.92,
      flip: -1,
      hop: Math.abs(Math.sin(t * 4.6 + 1.3)) * 12,
      fur: '#F4EDE0',
    });
    CAST.bunny(ctx, {
      x: 655,
      y: 1456,
      scale: 0.72,
      flip: -1,
      hop: Math.abs(Math.sin(t * 6.2)) * 20,
    });

    // Davi tocando sua harpa em paz e alegria
    CAST.david(ctx, {
      x: 510,
      y: 1425,
      scale: 1.18,
      flip: 1,
      t,
      playing: true,
      chordPulse: Math.pow(Math.max(0, Math.sin(t * 3.5)), 3) * 0.75,
      bob: Math.abs(Math.sin(t * 3.5)) * 6,
    });

    // notas musicais, corações e brilhos subindo
    for (let i = 0; i < 6; i++) {
      const p = ((t * 0.4 + i * 0.17) % 1);
      const ex = 210 + hash1(i * 13) * 660 + Math.sin(p * 5 + i) * 28;
      const ey = 1220 - p * 540;
      const kind = i % 3 === 0 ? 'spark' : (i % 3 === 1 ? 'heart' : 'notes');
      CAST.emote(ctx, kind, ex, ey, { size: 0.9, alpha: Math.sin(p * Math.PI) });
    }

    // flores em primeiro plano
    [95, 220, 415, 695, 920, 1005].forEach((fx, i) => {
      drawFlower(ctx, fx, 1485 + (i % 2) * 22, 1.05, i % 2 === 0 ? '#FFF6D8' : '#FFD0DC', t);
    });

    // mensagem final no céu
    const msgAlpha = smooth(invLerp(1.6, 2.7, lt));
    if (msgAlpha > 0.01) {
      drawTitleBadge(ctx, msgAlpha, 'A força vem da fé', '1 Samuel 17', 300);
    }
  }

  const DRAWERS = [scene1, scene2, scene3, scene4, scene5, scene6];

  function getSceneAt(t) {
    const tc = clamp(t, 0, DURATION - 0.0001);
    return SCENES.find((s) => tc >= s.start && tc < s.end) || SCENES[SCENES.length - 1];
  }

  function draw(ctx, t, opts = {}) {
    const showSubtitles = opts.subtitles !== false;
    const tc = clamp(t, 0, DURATION);
    const scene = getSceneAt(tc);
    const lt = tc - scene.start;
    const dur = scene.end - scene.start;

    ctx.save();
    ctx.clearRect(0, 0, W, H);
    DRAWERS[scene.id - 1](ctx, tc, lt);

    // vinheta sutil de cinema
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, W * 0.34, W / 2, H * 0.5, H * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(18, 12, 8, 0.28)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // legendas queimadas dentro da safe-zone vertical 9:16
    if (showSubtitles) {
      const subAlpha = fadeEnvelope(lt, dur, 0.35, 0.35);
      drawSubtitle(ctx, scene.narration, subAlpha);
    }

    // transições suaves (fade in abertura, cross-dip sutil entre cenas, fade out final)
    let fade = 0;
    if (tc < 0.45) {
      fade = 1 - smooth(tc / 0.45);
    } else if (tc > DURATION - 0.85) {
      fade = smooth((tc - (DURATION - 0.85)) / 0.85);
    } else if (scene.id > 1 && lt < 0.25) {
      fade = (1 - smooth(lt / 0.25)) * 0.65;
    } else if (scene.id < SCENES.length && dur - lt < 0.22) {
      fade = (1 - smooth((dur - lt) / 0.22)) * 0.65;
    }
    if (fade > 0.005) {
      ctx.fillStyle = `rgba(14, 11, 9, ${fade})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  globalThis.STORY = {
    width: W,
    height: H,
    fps: FPS,
    duration: DURATION,
    scenes: SCENES,
    getSceneAt,
    draw,
  };
})();
