// CAST: biblioteca reutilizável unificada de personagens do canal/projeto.
//   - Humanos: estilo palito-cartoon (cabeça branca grande, contorno grosso, roupas detalhadas)
//   - Animais: estilo redondinho fofo com cel-shading suave e sombra no chão
//   - Reações: coração, notas musicais, brilho e marca de raiva
//   - Personagens chibi cel-shaded (extras): israelBanner, israelSoldier, israelArmy,
//     goliath, jesse, saul e jonathan
// Tudo é função pura (nenhum estado), compatível com renderização paralela.
// Convenção chibi: (x, y) = ponto central dos pés no chão (y = 0 local).
(function () {
  const INK = '#171717';
  const WHITE_HEAD = '#FAF9F5';

  // ---------- utilitários ----------
  function rrectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function shadow(ctx, x, y, rx, ry, alpha = 0.28) {
    ctx.save();
    ctx.fillStyle = `rgba(28, 24, 18, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Elipse com cel-shading suave (luz vinda de lightDir: 1 = direita, -1 = esquerda)
  function celEllipse(ctx, cx, cy, rx, ry, opts = {}) {
    if (rx <= 0 || ry <= 0) return;
    const {
      fill = WHITE_HEAD,
      ink = INK,
      lw = 5,
      lightDir = 1,
      shade = 'rgba(55, 50, 44, 0.22)',
      highlight = 0.22,
      rot = 0,
      stroke = true,
    } = opts;
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();

    if (shade) {
      ctx.save();
      ctx.clip();
      const lx = lightDir * rx * 0.34;
      const ly = -ry * 0.36;
      const sx = -lightDir * rx * 0.14;
      const sy = ry * 0.18;
      const g = ctx.createRadialGradient(lx, ly, Math.min(rx, ry) * 0.12, sx, sy, Math.max(rx, ry) * 1.32);
      g.addColorStop(0, `rgba(255, 255, 255, ${highlight})`);
      g.addColorStop(0.50, 'rgba(255, 255, 255, 0)');
      g.addColorStop(0.56, shade);
      g.addColorStop(1, shade);
      ctx.fillStyle = g;
      ctx.fillRect(-rx - 6, -ry - 6, rx * 2 + 12, ry * 2 + 12);
      ctx.restore();
    }

    if (stroke && lw > 0) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = ink;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  // Membro palito suave com pontas arredondadas (p0 -> p1 -> p2)
  function stickLimb(ctx, p0, p1, p2, lw = 11, color = INK) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
    ctx.stroke();
    ctx.restore();
  }

  function stickFoot(ctx, x, y, dir = 1, lw = 11, color = INK) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - dir * 2, y);
    ctx.lineTo(x + dir * 15, y);
    ctx.stroke();
    ctx.restore();
  }

  // ---------- olhos / expressões dos humanos palito-cartoon ----------
  function drawStickFace(ctx, fx, fy, expr, blink, glasses, ink, lw) {
    const lx = fx - 14;
    const rx = fx + 15;
    const ey = fy - 4;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const closed = blink || expr === 'peaceful';

    // Olhos
    if (closed) {
      ctx.lineWidth = Math.max(3, lw * 0.72);
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 7, ey + 1);
        ctx.quadraticCurveTo(ex, ey + (expr === 'peaceful' ? 6 : 2), ex + 7, ey + 1);
        ctx.stroke();
      });
    } else if (expr === 'sad' || expr === 'tired') {
      // Olho semicerrado com pálpebra reta (expressão clássica de tristeza/cansaço)
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, ey + 2, 5.2, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = Math.max(2.6, lw * 0.55);
        ctx.beginPath();
        ctx.moveTo(ex - 8, ey + 1);
        ctx.lineTo(ex + 8, ey + 1);
        ctx.stroke();
      });
    } else if (expr === 'surprised') {
      [lx, rx].forEach((ex) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(ex, ey, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(ex, ey, 3.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.ellipse(ex, ey, 4.6, expr === 'happy' || expr === 'singing' ? 6.2 : 5.6, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Óculos redondos opcionais (ex.: vovô/sábio)
    if (glasses) {
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(lx, ey + 1, 11.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 1, 11.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lx + 11.5, ey);
      ctx.lineTo(rx - 11.5, ey);
      ctx.stroke();
    }

    // Sobrancelhas (carregam a emoção)
    ctx.lineWidth = Math.max(3.2, lw * 0.78);
    if (expr === 'angry' || expr === 'determined') {
      ctx.beginPath();
      ctx.moveTo(lx - 9, ey - 17);
      ctx.lineTo(lx + 7, ey - 11);
      ctx.moveTo(rx + 9, ey - 17);
      ctx.lineTo(rx - 7, ey - 11);
      ctx.stroke();
    } else if (expr === 'sad' || expr === 'tired') {
      ctx.beginPath();
      ctx.moveTo(lx - 8, ey - 12);
      ctx.lineTo(lx + 7, ey - 17);
      ctx.moveTo(rx + 8, ey - 12);
      ctx.lineTo(rx - 7, ey - 17);
      ctx.stroke();
    } else if (expr === 'surprised') {
      ctx.beginPath();
      ctx.moveTo(lx - 7, ey - 19);
      ctx.quadraticCurveTo(lx, ey - 24, lx + 7, ey - 19);
      ctx.moveTo(rx - 7, ey - 19);
      ctx.quadraticCurveTo(rx, ey - 24, rx + 7, ey - 19);
      ctx.stroke();
    } else if (expr === 'peaceful' || expr === 'happy' || expr === 'singing') {
      ctx.beginPath();
      ctx.moveTo(lx - 7, ey - 14);
      ctx.quadraticCurveTo(lx, ey - 18, lx + 7, ey - 14);
      ctx.moveTo(rx - 7, ey - 14);
      ctx.quadraticCurveTo(rx, ey - 18, rx + 7, ey - 14);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(lx - 7, ey - 14);
      ctx.lineTo(lx + 7, ey - 14);
      ctx.moveTo(rx - 7, ey - 14);
      ctx.lineTo(rx + 7, ey - 14);
      ctx.stroke();
    }

    // Boca
    const mx = fx + 1;
    const my = fy + 19;
    ctx.lineWidth = Math.max(3, lw * 0.72);
    if (expr === 'happy' || expr === 'peaceful') {
      ctx.beginPath();
      ctx.moveTo(mx - 10, my - 2);
      ctx.quadraticCurveTo(mx, my + 8, mx + 11, my - 3);
      ctx.stroke();
    } else if (expr === 'singing') {
      ctx.fillStyle = '#6E2828';
      ctx.beginPath();
      ctx.ellipse(mx, my + 2, 7.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.stroke();
    } else if (expr === 'sad') {
      ctx.beginPath();
      ctx.moveTo(mx - 9, my + 4);
      ctx.quadraticCurveTo(mx, my - 4, mx + 9, my + 4);
      ctx.stroke();
    } else if (expr === 'angry') {
      ctx.beginPath();
      ctx.moveTo(mx - 10, my + 3);
      ctx.quadraticCurveTo(mx, my - 2, mx + 10, my + 2);
      ctx.stroke();
    } else if (expr === 'surprised') {
      ctx.fillStyle = '#5B2222';
      ctx.beginPath();
      ctx.ellipse(mx, my + 2, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(mx - 8, my);
      ctx.lineTo(mx + 8, my);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- cabelos e chapéus ----------
  function drawHair(ctx, hy, style, color, ink, lw) {
    if (!style || style === 'none') return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (style === 'shepherd' || style === 'curly') {
      ctx.beginPath();
      ctx.moveTo(-45, hy + 6);
      ctx.quadraticCurveTo(-56, hy - 18, -42, hy - 34);
      ctx.quadraticCurveTo(-30, hy - 54, -8, hy - 51);
      ctx.quadraticCurveTo(10, hy - 60, 28, hy - 44);
      ctx.quadraticCurveTo(50, hy - 36, 46, hy - 14);
      ctx.quadraticCurveTo(28, hy - 28, 12, hy - 22);
      ctx.quadraticCurveTo(-6, hy - 34, -22, hy - 18);
      ctx.quadraticCurveTo(-36, hy - 8, -38, hy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'grandpa') {
      ctx.beginPath();
      ctx.moveTo(-45, hy + 4);
      ctx.quadraticCurveTo(-55, hy - 20, -38, hy - 36);
      ctx.quadraticCurveTo(-22, hy - 56, 2, hy - 50);
      ctx.quadraticCurveTo(26, hy - 56, 42, hy - 36);
      ctx.quadraticCurveTo(55, hy - 20, 44, hy + 2);
      ctx.quadraticCurveTo(32, hy - 22, 16, hy - 28);
      ctx.quadraticCurveTo(0, hy - 32, -16, hy - 28);
      ctx.quadraticCurveTo(-32, hy - 22, -45, hy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHat(ctx, hy, hat, hatColor, ink, lw) {
    if (!hat || hat === 'none') return;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (hat === 'beanie') {
      ctx.fillStyle = hatColor || '#E8C538';
      ctx.beginPath();
      ctx.arc(0, hy - 18, 46, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // barra do gorro
      rrectPath(ctx, -49, hy - 26, 98, 18, 8);
      ctx.fill();
      ctx.stroke();
      // riscos do tricô
      ctx.lineWidth = 2.4;
      for (let x = -34; x <= 34; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, hy - 26);
        ctx.lineTo(x, hy - 9);
        ctx.stroke();
      }
    } else if (hat === 'cap') {
      // quepe (estilo policial)
      ctx.fillStyle = hatColor || '#2C426B';
      ctx.beginPath();
      ctx.moveTo(-46, hy - 22);
      ctx.lineTo(-56, hy - 48);
      ctx.lineTo(2, hy - 64);
      ctx.lineTo(54, hy - 44);
      ctx.lineTo(44, hy - 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // aba preta brilhante
      ctx.fillStyle = '#181C24';
      ctx.beginPath();
      ctx.ellipse(6, hy - 20, 48, 10, 0.04, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // brasão dourado
      ctx.fillStyle = '#F2C14E';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(6, hy - 48);
      ctx.lineTo(14, hy - 44);
      ctx.lineTo(12, hy - 33);
      ctx.lineTo(6, hy - 29);
      ctx.lineTo(0, hy - 33);
      ctx.lineTo(-2, hy - 44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hat === 'miner') {
      ctx.fillStyle = hatColor || '#7E5E3E';
      // aba
      ctx.beginPath();
      ctx.ellipse(2, hy - 24, 62, 14, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // copa
      ctx.beginPath();
      ctx.moveTo(-36, hy - 26);
      ctx.quadraticCurveTo(-30, hy - 64, 0, hy - 60);
      ctx.quadraticCurveTo(32, hy - 64, 38, hy - 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // lanterna
      ctx.fillStyle = '#FFF2A8';
      ctx.beginPath();
      ctx.arc(28, hy - 42, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- roupas no torso ----------
  function drawOutfit(ctx, shY, hipY, outfit, shirtColor, accentColor, lightDir, ink, lw) {
    const h = hipY - shY;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const buildPath = () => {
      ctx.beginPath();
      if (outfit === 'tunic') {
        ctx.moveTo(-26, shY + 6);
        ctx.quadraticCurveTo(0, shY - 4, 26, shY + 6);
        ctx.lineTo(39, hipY + 18);
        ctx.quadraticCurveTo(0, hipY + 26, -39, hipY + 18);
        ctx.closePath();
      } else {
        ctx.moveTo(-26, shY + 6);
        ctx.quadraticCurveTo(0, shY - 4, 26, shY + 6);
        ctx.lineTo(32, hipY + 4);
        ctx.quadraticCurveTo(0, hipY + 10, -32, hipY + 4);
        ctx.closePath();
      }
    };

    buildPath();
    ctx.fillStyle = shirtColor;
    ctx.fill();

    // clip para estampas, dobras e sombra
    ctx.save();
    ctx.clip();

    if (outfit === 'plaid') {
      ctx.fillStyle = 'rgba(20, 12, 12, 0.72)';
      for (let x = -30; x <= 30; x += 18) ctx.fillRect(x, shY - 6, 7, h + 30);
      for (let y = shY + 8; y <= hipY + 10; y += 18) ctx.fillRect(-45, y, 90, 6);
    } else if (outfit === 'tunic') {
      // faixa diagonal e cinto de pastor
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-30, shY + 2);
      ctx.lineTo(-14, shY + 2);
      ctx.lineTo(34, hipY - 12);
      ctx.lineTo(22, hipY - 2);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = ink;
      ctx.stroke();

      // faixa na cintura
      ctx.fillStyle = accentColor;
      ctx.fillRect(-44, hipY - 20, 88, 16);
      ctx.strokeRect(-44, hipY - 20, 88, 16);

      // pequenas dobras verticais na barra
      ctx.strokeStyle = 'rgba(60, 42, 24, 0.35)';
      ctx.lineWidth = 2.4;
      [-14, 2, 18].forEach((fx) => {
        ctx.beginPath();
        ctx.moveTo(fx, hipY - 1);
        ctx.lineTo(fx + fx * 0.14, hipY + 22);
        ctx.stroke();
      });
    } else if (outfit === 'uniform') {
      // gravata, bolsos e cinto com fivela dourada
      ctx.fillStyle = '#151924';
      ctx.beginPath();
      ctx.moveTo(-5, shY + 6);
      ctx.lineTo(5, shY + 6);
      ctx.lineTo(8, hipY - 22);
      ctx.lineTo(0, hipY - 12);
      ctx.lineTo(-8, hipY - 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-40, hipY - 14, 80, 14);
      ctx.fillStyle = '#F2C14E';
      ctx.fillRect(-8, hipY - 12, 16, 10);
      // distintivo
      ctx.beginPath();
      ctx.arc(16, shY + 34, 6.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit === 'sweater') {
      // gola branca de camisa por baixo do suéter
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-16, shY);
      ctx.lineTo(0, shY + 14);
      ctx.lineTo(16, shY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // cel-shade sutil lateral do tronco
    ctx.fillStyle = 'rgba(20, 18, 15, 0.14)';
    if (lightDir >= 0) ctx.fillRect(-45, shY - 8, 32, h + 40);
    else ctx.fillRect(13, shY - 8, 32, h + 40);
    ctx.restore();

    // contorno grosso final do torso
    buildPath();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.stroke();

    // pontinha solta da faixa da túnica
    if (outfit === 'tunic') {
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(2.6, lw * 0.65);
      ctx.beginPath();
      ctx.moveTo(-14, hipY - 5);
      ctx.lineTo(-22, hipY + 26);
      ctx.lineTo(-10, hipY + 22);
      ctx.lineTo(-4, hipY - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- 1. HUMANO PALITO-CARTOON ----------
  function stickman(ctx, o = {}) {
    const {
      x = 0, y = 0, scale = 1, flip = 1,
      lw = 5.5, limbLw = 10.5, ink = INK,
      headColor = WHITE_HEAD,
      shirtColor = '#D9C39E', accentColor = '#8C3B2B',
      outfit = 'tunic',
      hairStyle = 'shepherd', hairColor = '#4A2E1B',
      hat = 'none', hatColor = '#2C426B',
      glasses = false, expr = 'happy', blink = false,
      lean = 0, bob = 0, walkPhase = null, sit = false,
      leftArm = null, rightArm = null,
      lightDir = 1, drawShadow = true,
      drawProp = null, drawFront = null,
    } = o;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (drawShadow) shadow(ctx, 0, 2, sit ? 42 : 38, 10, 0.25);

    ctx.save();
    ctx.translate(0, -bob);
    ctx.scale(flip, 1);
    if (lean) ctx.rotate(lean);

    const hipY = sit ? -46 : -88;
    const shY = hipY - 90;
    const headY = shY - 50;

    // pernas
    if (sit) {
      stickLimb(ctx, [-14, hipY], [22, hipY + 4], [24, 0], limbLw, ink);
      stickFoot(ctx, 24, 0, 1, limbLw, ink);
      stickLimb(ctx, [12, hipY], [44, hipY + 6], [46, 0], limbLw, ink);
      stickFoot(ctx, 46, 0, 1, limbLw, ink);
    } else if (walkPhase !== null) {
      const s = Math.sin(walkPhase);
      const liftL = Math.max(0, s) * 10;
      const liftR = Math.max(0, -s) * 10;
      const fxL = -10 + s * 28;
      const fxR = 10 - s * 28;
      stickLimb(ctx, [-12, hipY], [-12 + s * 16, hipY * 0.48 - liftL * 0.5], [fxL, -liftL], limbLw, ink);
      stickFoot(ctx, fxL, -liftL, 1, limbLw, ink);
      stickLimb(ctx, [12, hipY], [12 - s * 16, hipY * 0.48 - liftR * 0.5], [fxR, -liftR], limbLw, ink);
      stickFoot(ctx, fxR, -liftR, 1, limbLw, ink);
    } else {
      stickLimb(ctx, [-14, hipY], [-16, hipY * 0.5], [-16, 0], limbLw, ink);
      stickFoot(ctx, -16, 0, -1, limbLw, ink);
      stickLimb(ctx, [14, hipY], [16, hipY * 0.5], [16, 0], limbLw, ink);
      stickFoot(ctx, 16, 0, 1, limbLw, ink);
    }

    // braço de trás (esquerdo)
    const swing = walkPhase !== null ? Math.sin(walkPhase) * 20 : 0;
    const lA = leftArm || { elbow: [-22 - swing * 0.4, 34], hand: [-12 - swing, 68] };
    stickLimb(ctx, [-24, shY + 14], [-24 + lA.elbow[0], shY + 14 + lA.elbow[1]], [-24 + lA.hand[0], shY + 14 + lA.hand[1]], limbLw * 0.92, ink);

    // tronco / roupa
    drawOutfit(ctx, shY, hipY, outfit, shirtColor, accentColor, lightDir, ink, lw);

    // prop (ex.: harpa na frente do corpo, atrás do braço direito)
    if (drawProp) drawProp(ctx, { shY, hipY, headY });

    // braço da frente (direito)
    const rA = rightArm || { elbow: [22 + swing * 0.4, 34], hand: [14 + swing, 68] };
    stickLimb(ctx, [22, shY + 14], [22 + rA.elbow[0], shY + 14 + rA.elbow[1]], [22 + rA.hand[0], shY + 14 + rA.hand[1]], limbLw * 0.92, ink);

    // cabeça branca grande
    celEllipse(ctx, 0, headY, 48, 46, {
      fill: headColor,
      ink,
      lw,
      lightDir: lightDir * flip,
      shade: 'rgba(130, 138, 152, 0.16)',
      highlight: 0.12,
    });

    // rosto em 3/4 (voltado para +X)
    drawStickFace(ctx, 8, headY + 4, expr, blink, glasses, ink, lw);

    // cabelo e chapéu
    drawHair(ctx, headY, hairStyle, hairColor, ink, lw * 0.85);
    drawHat(ctx, headY, hat, hatColor, ink, lw * 0.9);

    if (drawFront) drawFront(ctx, { shY, hipY, headY });

    ctx.restore();
    ctx.restore();
  }

  // ---------- 2. PROPS ----------
  const props = {
    // harpa dourada estilo lira (kinnor) para Davi
    harp(ctx, x, y, opts = {}) {
      const { t = 0, playing = false, pulse = 0, lw = 4.6, scale = 1 } = opts;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // base/caixa de ressonância
      celEllipse(ctx, 4, 24, 30, 17, { fill: '#B57B3A', ink: INK, lw, lightDir: 1, shade: 'rgba(55,28,8,0.28)' });

      // braços laterais e barra superior dourada
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(-20, 20);
      ctx.quadraticCurveTo(-30, -28, -14, -74);
      ctx.lineTo(28, -68);
      ctx.quadraticCurveTo(38, -26, 28, 20);
      ctx.stroke();

      ctx.strokeStyle = '#E6B348';
      ctx.lineWidth = 7;
      ctx.stroke();

      // 5 cordas vibrantes
      for (let i = 0; i < 5; i++) {
        const sx = -12 + i * 9;
        const topY = -69 + i * 1.4;
        const botY = 12;
        const vib = playing ? Math.sin(t * 38 + i * 1.6) * (2.4 + pulse * 6) : 0;
        ctx.strokeStyle = pulse > 0.1 ? '#FFFFFF' : '#FFF4C8';
        ctx.lineWidth = 2.4 + pulse * 1.2;
        ctx.beginPath();
        ctx.moveTo(sx, topY);
        ctx.quadraticCurveTo(sx + vib, (topY + botY) * 0.5, sx, botY);
        ctx.stroke();
      }
      ctx.restore();
    },
  };

  // ---------- 3. ANIMAIS REDONDINHOS CEL-SHADED ----------
  function drawCuteFace(ctx, fx, fy, species, resting, blink, noseColor, ink) {
    const closed = resting || blink;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // bochechas rosadas
    ctx.fillStyle = 'rgba(240, 122, 134, 0.45)';
    ctx.beginPath();
    ctx.ellipse(fx - 15, fy + 6, 7, 4.2, 0, 0, Math.PI * 2);
    ctx.ellipse(fx + 15, fy + 6, 7, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // olhos pretos grandes com brilho
    [-12, 12].forEach((dx) => {
      if (closed) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(fx + dx - 5, fy - 1);
        ctx.quadraticCurveTo(fx + dx, fy + 4, fx + dx + 5, fy - 1);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#181414';
        ctx.beginPath();
        ctx.arc(fx + dx, fy - 2, species === 'bunny' ? 5.6 : 5.0, 0, Math.PI * 2);
        ctx.fill();
        // pontinho de brilho branco
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(fx + dx + 1.8, fy - 4, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // focinho / narizinho
    ctx.fillStyle = noseColor;
    ctx.beginPath();
    ctx.ellipse(fx, fy + 5, 4.2, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // boquinha 'w' discreta
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(fx - 5, fy + 10);
    ctx.quadraticCurveTo(fx - 2.5, fy + 13, fx, fy + 9.5);
    ctx.quadraticCurveTo(fx + 2.5, fy + 13, fx + 5, fy + 10);
    ctx.stroke();
    ctx.restore();
  }

  function roundCritter(ctx, o = {}) {
    const {
      species = 'bunny', // 'bunny' | 'sheep'
      x = 0, y = 0, scale = 1, flip = 1,
      fur = '#FAF8F2', faceColor = null,
      shade = 'rgba(65, 62, 56, 0.24)',
      earInner = '#F2B5BE', noseColor = '#D98C98',
      resting = false, blink = false, hop = 0, tilt = 0,
      hat = false, hatColor = '#23232A',
      lw = 4.2, lightDir = 1,
    } = o;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    shadow(ctx, 0, 2, species === 'sheep' ? 44 : 38, 10, 0.28);

    ctx.save();
    ctx.translate(0, -hop);
    ctx.scale(flip, 1);
    if (tilt) ctx.rotate(tilt);

    const ld = lightDir * flip;

    if (species === 'bunny') {
      // orelhas longas arredondadas atrás da cabeça
      [-13, 13].forEach((ex, i) => {
        const rot = i === 0 ? -0.14 : 0.14;
        celEllipse(ctx, ex, -104, 10.5, 29, { fill: fur, lw, rot, lightDir: ld, shade });
        celEllipse(ctx, ex, -102, 5.2, 18, { fill: earInner, lw: 0, rot, shade: null, stroke: false });
      });

      // pezinhos redondos
      celEllipse(ctx, -18, -5, 11, 7, { fill: fur, lw: lw * 0.85, lightDir: ld, shade });
      celEllipse(ctx, 18, -5, 11, 7, { fill: fur, lw: lw * 0.85, lightDir: ld, shade });

      // corpo bolinha sentado
      celEllipse(ctx, 0, -32, 36, 30, { fill: fur, lw, lightDir: ld, shade });

      // patinhas dobradas no peito
      celEllipse(ctx, -11, -34, 9, 13, { fill: fur, lw: lw * 0.72, rot: 0.2, lightDir: ld, shade: 'rgba(65,62,56,0.12)' });
      celEllipse(ctx, 11, -34, 9, 13, { fill: fur, lw: lw * 0.72, rot: -0.2, lightDir: ld, shade: 'rgba(65,62,56,0.12)' });

      // cabeça redonda fofa
      celEllipse(ctx, 0, -68, 30, 25, { fill: fur, lw, lightDir: ld, shade });
      drawCuteFace(ctx, 0, -64, 'bunny', resting, blink, noseColor, INK);

      // boina/chapeuzinho opcional (estilo protagonista da referência)
      if (hat) {
        ctx.save();
        ctx.fillStyle = hatColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = lw * 0.8;
        ctx.beginPath();
        ctx.ellipse(0, -88, 22, 8, 0, Math.PI, 0, false);
        ctx.quadraticCurveTo(0, -100, -22, -88);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (species === 'sheep') {
      const fCol = faceColor || '#433833';
      const squashY = resting ? 0.86 : 1;

      // patinhas / casquinhos
      if (!resting) {
        celEllipse(ctx, -22, -6, 8, 8, { fill: '#332A26', lw: lw * 0.8, shade: null });
        celEllipse(ctx, -6, -5, 8, 8, { fill: '#332A26', lw: lw * 0.8, shade: null });
        celEllipse(ctx, 12, -5, 8, 8, { fill: '#332A26', lw: lw * 0.8, shade: null });
        celEllipse(ctx, 26, -6, 8, 8, { fill: '#332A26', lw: lw * 0.8, shade: null });
      }

      // corpinho fofo de lã em nuvem arredondada
      ctx.save();
      ctx.scale(1, squashY);
      celEllipse(ctx, -2, -34, 42, 32, { fill: fur, lw, lightDir: ld, shade });
      // rabinho bolinha
      celEllipse(ctx, -41, -34, 11, 10, { fill: fur, lw: lw * 0.85, lightDir: ld, shade });

      // orelhinhas caídas laterais
      celEllipse(ctx, 4, -64, 14, 7.5, { fill: fCol, lw: lw * 0.8, rot: -0.45, shade: null });
      celEllipse(ctx, 48, -64, 14, 7.5, { fill: fCol, lw: lw * 0.8, rot: 0.45, shade: null });

      // rosto redondinho da ovelha
      celEllipse(ctx, 26, -60, 26, 23, { fill: fCol, lw, lightDir: ld, shade: 'rgba(15,10,8,0.28)', highlight: 0.14 });
      // rostinho interno claro suave ou olhos brilhantes + bochechas
      const eyeShade = fCol === '#433833' || fCol === '#2A2320' ? '#FAF8F2' : '#181414';
      drawSheepFace(ctx, 28, -58, resting, blink, eyeShade, noseColor);

      // topete fofo de lã no alto da testa
      celEllipse(ctx, 26, -80, 17, 10.5, { fill: fur, lw: lw * 0.85, lightDir: ld, shade });
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  function drawSheepFace(ctx, fx, fy, resting, blink, eyeColor, noseColor) {
    const closed = resting || blink;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(242, 130, 142, 0.48)';
    ctx.beginPath();
    ctx.ellipse(fx - 13, fy + 6, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(fx + 13, fy + 6, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    [-10, 10].forEach((dx) => {
      if (closed) {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx + dx - 4.5, fy);
        ctx.quadraticCurveTo(fx + dx, fy + 4.5, fx + dx + 4.5, fy);
        ctx.stroke();
      } else {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(fx + dx, fy - 2, 4.8, 0, Math.PI * 2);
        ctx.fill();
        if (eyeColor !== '#FAF8F2') {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(fx + dx + 1.6, fy - 3.6, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    ctx.fillStyle = noseColor;
    ctx.beginPath();
    ctx.ellipse(fx, fy + 5, 3.8, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---------- 4. REAÇÕES / EMOTES (coração, nota, brilho, raiva) ----------
  function emote(ctx, type, x, y, opts = {}) {
    const { size = 1, alpha = 1, rot = 0, color = null } = opts;
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(size, size);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (type === 'heart') {
      ctx.fillStyle = color || '#EC4E6D';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.bezierCurveTo(-20, 2, -20, -16, 0, -6);
      ctx.bezierCurveTo(20, -16, 20, 2, 0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'note' || type === 'notes') {
      ctx.fillStyle = color || '#F2C14E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      const drawOne = (ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(ox - 5, oy + 8, 7.5, 5.8, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ox + 2, oy + 6);
        ctx.lineTo(ox + 2, oy - 16);
        if (type === 'note') {
          ctx.quadraticCurveTo(ox + 14, oy - 12, ox + 10, oy - 2);
        }
        ctx.stroke();
      };
      if (type === 'notes') {
        drawOne(-8, 2);
        drawOne(10, -2);
        ctx.beginPath();
        ctx.moveTo(-6, -14);
        ctx.lineTo(12, -18);
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = color || '#F2C14E';
        ctx.stroke();
      } else {
        drawOne(0, 0);
      }
    } else if (type === 'spark') {
      ctx.fillStyle = color || '#FFF4B0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(2, -2, 14, 0);
      ctx.quadraticCurveTo(2, 2, 0, 14);
      ctx.quadraticCurveTo(-2, 2, -14, 0);
      ctx.quadraticCurveTo(-2, -2, 0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'anger') {
      ctx.strokeStyle = color || '#DF4A4A';
      ctx.lineWidth = 4;
      [[-8, -8, -2, -2], [8, -8, 2, -2], [-8, 8, -2, 2], [8, 8, 2, 2]].forEach(([x1, y1, cx, cy]) => {
        ctx.beginPath();
        ctx.moveTo(x1, cy);
        ctx.quadraticCurveTo(cx, cy, cx, y1);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  // ---------- 5. PRESETS PRONTOS ----------
  function david(ctx, opts = {}) {
    const {
      t = 0, playing = false, peaceful = false, chordPulse = 0,
      walkPhase = null, bob = 0, lean = 0,
      ...rest
    } = opts;
    const strum = playing ? Math.sin(t * Math.PI * 3.2) * 18 : (chordPulse > 0 ? -34 * chordPulse : 0);
    const expr = peaceful ? 'peaceful' : (playing ? 'singing' : 'happy');
    const blink = !peaceful && (t % 3.6) > 3.46;

    stickman(ctx, {
      outfit: 'tunic',
      shirtColor: '#E5D3B3',
      accentColor: '#9C4230',
      hairStyle: 'shepherd',
      hairColor: '#4E2F1B',
      expr,
      blink,
      walkPhase,
      bob,
      lean,
      leftArm: { elbow: [14, 34], hand: [34, 48] },
      rightArm: { elbow: [22, 28 + strum * 0.3], hand: [42, 34 + strum] },
      drawProp: (c, { shY }) => {
        props.harp(c, 50, shY + 56, { t, playing: playing || chordPulse > 0, pulse: chordPulse, scale: 0.92 });
      },
      ...rest,
    });
  }

  const sheep = (ctx, opts = {}) => roundCritter(ctx, { species: 'sheep', ...opts });
  const bunny = (ctx, opts = {}) => roundCritter(ctx, { species: 'bunny', ...opts });

  globalThis.CAST = {
    INK, WHITE_HEAD,
    shadow, celEllipse, stickLimb,
    stickman, roundCritter, props, emote,
    david, sheep, bunny,
  };

  // ---------- 6. PERSONAGENS CHIBI CEL-SHADED (EXTRA) ----------
  // Novos personagens adicionados em globalThis.CAST:
  //   - CAST.israelBanner(ctx, opts)   -> estandarte azul de Israel com Estrela de Davi
  //   - CAST.israelSoldier(ctx, opts)  -> variant: 'captain' | 'bearded' | 'hooded' | 'young'
  //   - CAST.israelArmy(ctx, opts)     -> pelotão completo (fundo + estandarte + 5 soldados)
  //   - CAST.goliath(ctx, opts)        -> gigante Golias (~1.3x maior naturalmente)
  //   - CAST.jesse(ctx, opts)          -> pai de Davi / Jessé (personagem secundário)
  //   - CAST.saul(ctx, opts)           -> Rei Saul (coroa dourada, manto vermelho, lança)
  //   - CAST.jonathan(ctx, opts)       -> Príncipe Jônatas (tiara dourada, manto azul, lança)
  // Escopo isolado para preservar o INK próprio desta secção sem conflitar com o INK acima.
  (function (CAST) {
    const INK = (globalThis.G && globalThis.G.C && globalThis.G.C.ink) || '#1E1915';
    const SKIN = '#F7CAA0';
    const SKIN_SH = '#E2A67A';

    // ---------- helpers geométricos ----------
    function poly(ctx, pts, fill, lw = 4.2, stroke = INK) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (lw > 0 && stroke) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = stroke;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    function rrect(ctx, x, y, w, h, r, fill, lw = 4.2, stroke = INK) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (lw > 0 && stroke) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = stroke;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    function ellipse(ctx, cx, cy, rx, ry, fill, lw = 0, rot = 0, stroke = INK) {
      ctx.save();
      ctx.translate(cx, cy);
      if (rot) ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (lw > 0 && stroke) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
      ctx.restore();
    }

    function groundShadow(ctx, rx = 56, ry = 12) {
      ellipse(ctx, 0, 2, rx, ry, 'rgba(65, 38, 18, 0.28)', 0);
    }

    function beginChar(ctx, opts = {}) {
      const { x = 0, y = 0, scale = 1, flip = 1, bob = 0, lean = 0 } = opts;
      ctx.save();
      ctx.translate(x, y - bob);
      ctx.scale(scale * flip, scale);
      if (lean) ctx.rotate(lean);
    }

    function endChar(ctx) {
      ctx.restore();
    }

    // ---------- peças compartilhadas ----------
    function sandalLegs(ctx, opts = {}) {
      const {
        spread = 24, hipY = -66, legW = 22, footW = 36,
        strapCol = '#5E361E', soleCol = '#3D2212', lw = 4.2,
        walkPhase = null, laces = 3,
      } = opts;

      const swing = walkPhase !== null ? Math.sin(walkPhase) * 9 : 0;
      const liftL = walkPhase !== null ? Math.max(0, Math.cos(walkPhase)) * 7 : 0;
      const liftR = walkPhase !== null ? Math.max(0, -Math.cos(walkPhase)) * 7 : 0;

      [
        { side: -1, dx: -spread + swing * 0.5, lift: liftL },
        { side: 1, dx: spread - swing * 0.5, lift: liftR },
      ].forEach(({ side, dx, lift }) => {
        ctx.save();
        ctx.translate(dx, -lift);

        // perna
        const hw = legW / 2;
        poly(ctx, [
          [-hw - side * 2, hipY],
          [hw - side * 2, hipY],
          [hw + side * 2, -14],
          [-hw + side * 2, -14],
        ], SKIN, lw);

        // faixa sutil de sombra lateral na perna
        ctx.fillStyle = SKIN_SH;
        ctx.fillRect(side > 0 ? -hw + 1 : hw - 6, hipY + 4, 5, Math.abs(hipY) - 22);

        // amarrações cruzadas da sandália na canela
        ctx.strokeStyle = INK;
        ctx.lineWidth = lw + 2.4;
        ctx.lineCap = 'round';
        for (let i = 0; i < laces; i++) {
          const y0 = -16 - i * 11;
          const y1 = y0 - 8;
          ctx.beginPath();
          ctx.moveTo(-hw + side, y0);
          ctx.lineTo(hw + side, y1);
          ctx.moveTo(hw + side, y0);
          ctx.lineTo(-hw + side, y1);
          ctx.stroke();
        }
        ctx.strokeStyle = strapCol;
        ctx.lineWidth = 3.2;
        for (let i = 0; i < laces; i++) {
          const y0 = -16 - i * 11;
          const y1 = y0 - 8;
          ctx.beginPath();
          ctx.moveTo(-hw + side, y0);
          ctx.lineTo(hw + side, y1);
          ctx.moveTo(hw + side, y0);
          ctx.lineTo(-hw + side, y1);
          ctx.stroke();
        }

        // pé + sola + tiras da sandália
        const fx = side * 4;
        const fhw = footW / 2;
        rrect(ctx, fx - fhw, -17, footW, 17, 7, SKIN, lw);
        ctx.strokeStyle = strapCol;
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(fx - fhw + 4, -10);
        ctx.quadraticCurveTo(fx, -16, fx + fhw - 4, -10);
        ctx.stroke();
        // sola marrom escura (base exatamente em y = 0)
        rrect(ctx, fx - fhw - 1, -6, footW + 2, 6, 3, soleCol, lw * 0.85);
        // traços de dedos
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        [-4, 4].forEach((tx) => {
          ctx.beginPath();
          ctx.moveTo(fx + tx, -12);
          ctx.lineTo(fx + tx, -7);
          ctx.stroke();
        });

        ctx.restore();
      });
    }

    function spear(ctx, x, yBot, yTop, opts = {}) {
      const { shaftW = 8.5, tipW = 28, tipH = 66, lw = 4.0, angle = 0, pivotY = -140 } = opts;
      ctx.save();
      if (angle) {
        ctx.translate(x, pivotY);
        ctx.rotate(angle);
        ctx.translate(-x, -pivotY);
      }

      // haste de madeira
      rrect(ctx, x - shaftW / 2, yTop + tipH * 0.72, shaftW, yBot - (yTop + tipH * 0.72), shaftW * 0.4, '#7D4822', lw);
      // brilho fino na haste
      ctx.strokeStyle = '#A86A38';
      ctx.lineWidth = shaftW * 0.28;
      ctx.beginPath();
      ctx.moveTo(x - shaftW * 0.16, yTop + tipH * 0.78);
      ctx.lineTo(x - shaftW * 0.16, yBot - 6);
      ctx.stroke();

      // base metálica da ponta
      rrect(ctx, x - shaftW * 0.78, yTop + tipH * 0.74, shaftW * 1.56, 12, 3, '#697580', lw * 0.85);

      // lâmina prateada em folha (face clara + face sombreada)
      const tipMid = yTop + tipH * 0.56;
      poly(ctx, [[x, yTop], [x - tipW / 2, tipMid], [x, yTop + tipH * 0.78]], '#CBD5DC', 0);
      poly(ctx, [[x, yTop], [x + tipW / 2, tipMid], [x, yTop + tipH * 0.78]], '#7C8994', 0);
      poly(ctx, [[x, yTop], [x - tipW / 2, tipMid], [x, yTop + tipH * 0.78], [x + tipW / 2, tipMid]], null, lw);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, yTop + 4);
      ctx.lineTo(x, yTop + tipH * 0.75);
      ctx.stroke();

      ctx.restore();
    }

    function roundShield(ctx, cx, cy, rx = 34, ry = 54, opts = {}) {
      const {
        rot = -0.18, lw = 4.4,
        wood = '#774926', woodSh = '#5A3418',
        rim = '#E5B13E', rimSh = '#B47C22', boss = '#F5CB5E',
      } = opts;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      ellipse(ctx, -4, 3, rx + 4, ry + 4, rimSh, lw);
      ellipse(ctx, 0, 0, rx + 4, ry + 4, rim, lw);

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, rx - 5, ry - 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = wood;
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = woodSh;
      ctx.fillRect(4, -ry, rx, ry * 2);
      ctx.strokeStyle = 'rgba(42, 22, 10, 0.55)';
      ctx.lineWidth = 2.4;
      [-rx * 0.42, 0, rx * 0.42].forEach((px) => {
        ctx.beginPath();
        ctx.moveTo(px, -ry);
        ctx.lineTo(px, ry);
        ctx.stroke();
      });
      ctx.restore();
      ellipse(ctx, 0, 0, rx - 5, ry - 6, null, lw * 0.85);

      ellipse(ctx, 3, 0, rx * 0.44, ry * 0.34, rimSh, lw * 0.85);
      ellipse(ctx, 2, -1, rx * 0.39, ry * 0.3, rim, lw * 0.8);
      ellipse(ctx, 3, -1, rx * 0.22, ry * 0.17, boss, lw * 0.72);

      ctx.restore();
    }

    function fist(ctx, x, y, r = 13, lw = 4.0) {
      ellipse(ctx, x, y, r, r * 0.96, SKIN, lw);
      ellipse(ctx, x, y + r * 0.25, r * 0.78, r * 0.5, SKIN_SH, 0);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - r * 0.45, y - r * 0.15);
      ctx.lineTo(x + r * 0.35, y - r * 0.15);
      ctx.moveTo(x - r * 0.4, y + r * 0.2);
      ctx.lineTo(x + r * 0.3, y + r * 0.2);
      ctx.stroke();
    }

    function goldClasp(ctx, x, y, r = 11, lw = 3.4) {
      ellipse(ctx, x, y, r, r, '#EBB842', lw);
      ellipse(ctx, x, y, r * 0.52, r * 0.52, '#B57B1B', 2.0);
    }

    function backCape(ctx, topL, topR, botL, botR, yTop, yBot, colDark, lw = 4.4) {
      poly(ctx, [
        [topL, yTop],
        [topR, yTop],
        [botR, yBot],
        [(topL + topR) * 0.5, yBot + 8],
        [botL, yBot],
      ], colDark, lw);
    }

    // cabeça chibi redonda com barba/boca/sobrancelhas/piscada
    function chibiFace(ctx, cx, cy, opts = {}) {
      const {
        w = 94, h = 84, lookX = 5, lw = 4.4,
        beard = false, beardCol = '#4A2C1B', beardSh = '#321C10',
        browCol = '#24140D',
        mood = 'shout', // 'shout' | 'frown' | 'calm' | 'smile' | 'talk' | 'hidden'
        blink = false, t = 0,
        ears = true,
        hairSides = false, hairCol = '#4A2C1B', hairTopY = -18,
      } = opts;

      ctx.save();
      ctx.translate(cx, cy);

      // cabelos laterais (atrás das orelhas/bochechas)
      if (hairSides) {
        [-1, 1].forEach((s) => {
          ellipse(ctx, s * (w * 0.46), (hairTopY + 34) * 0.5, 18, Math.max(24, (34 - hairTopY) * 0.58), hairCol, lw);
        });
      }

      // orelhas
      if (ears) {
        [-1, 1].forEach((s) => {
          ellipse(ctx, s * (w * 0.49), 4, 11, 13, SKIN, lw);
          ellipse(ctx, s * (w * 0.47), 5, 5, 6, SKIN_SH, 0);
        });
      }

      // rosto arredondado
      rrect(ctx, -w / 2, -h / 2, w, h, 26, SKIN, lw);
      ctx.save();
      rrect(ctx, -w / 2, -h / 2, w, h, 26, null, 0);
      ctx.clip();
      ctx.fillStyle = SKIN_SH;
      ctx.fillRect(-w / 2, -h / 2, 13, h);
      ctx.restore();
      rrect(ctx, -w / 2, -h / 2, w, h, 26, null, lw);

      // barba cheia com bigode
      if (beard) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.48, -4);
        ctx.quadraticCurveTo(-w * 0.52, h * 0.24, -w * 0.36, h * 0.42);
        ctx.quadraticCurveTo(-w * 0.2, h * 0.62, 0, h * 0.58);
        ctx.quadraticCurveTo(w * 0.24, h * 0.62, w * 0.42, h * 0.40);
        ctx.quadraticCurveTo(w * 0.52, h * 0.20, w * 0.48, -4);
        ctx.lineTo(w * 0.38, -2);
        ctx.quadraticCurveTo(w * 0.36, h * 0.16, w * 0.26, h * 0.18);
        ctx.lineTo(-w * 0.24, h * 0.18);
        ctx.quadraticCurveTo(-w * 0.36, h * 0.16, -w * 0.38, -2);
        ctx.closePath();
        ctx.fillStyle = beardCol;
        ctx.fill();
        ctx.lineWidth = lw;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ellipse(ctx, lookX * 0.4, h * 0.40, w * 0.28, 10, beardSh, 0);

        // bigode sobre o lábio superior
        ctx.beginPath();
        ctx.moveTo(lookX - 24, 16);
        ctx.quadraticCurveTo(lookX, -2, lookX + 24, 16);
        ctx.quadraticCurveTo(lookX + 18, 25, lookX, 14);
        ctx.quadraticCurveTo(lookX - 18, 25, lookX - 24, 16);
        ctx.closePath();
        ctx.fillStyle = beardCol;
        ctx.fill();
        ctx.lineWidth = lw * 0.72;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }

      // olhos
      const eyeY = -4;
      const eyeOff = 17;
      if (blink) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        [-eyeOff, eyeOff].forEach((ox) => {
          ctx.beginPath();
          ctx.moveTo(lookX + ox - 7, eyeY + 1);
          ctx.quadraticCurveTo(lookX + ox, eyeY + 5, lookX + ox + 7, eyeY + 1);
          ctx.stroke();
        });
      } else {
        ellipse(ctx, lookX - eyeOff, eyeY, 5.8, 9.5, INK, 0);
        ellipse(ctx, lookX + eyeOff, eyeY, 5.8, 9.5, INK, 0);
      }

      // sobrancelhas grossas
      const angry = mood === 'shout' || mood === 'stern';
      const browSlope = mood === 'shout' ? 8 : mood === 'stern' || mood === 'frown' ? 6 : -1;
      ctx.strokeStyle = browCol;
      ctx.lineWidth = angry ? 8.2 : 6.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lookX - eyeOff - 10, eyeY - 15 - browSlope * 0.5);
      ctx.lineTo(lookX - eyeOff + 9, eyeY - 13 + browSlope * 0.6);
      ctx.moveTo(lookX + eyeOff + 10, eyeY - 15 - browSlope * 0.5);
      ctx.lineTo(lookX + eyeOff - 9, eyeY - 13 + browSlope * 0.6);
      ctx.stroke();

      // boca
      if (mood !== 'hidden') {
        const my = beard ? 22 : 18;
        if (mood === 'shout' || (mood === 'talk' && Math.sin(t * 11) > -0.25)) {
          const mh = mood === 'shout' ? 18 : 10 + 6 * Math.abs(Math.sin(t * 11));
          const mw = mood === 'shout' ? 20 : 14;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(lookX - mw, my - 2);
          ctx.quadraticCurveTo(lookX, my - 7, lookX + mw, my - 2);
          ctx.quadraticCurveTo(lookX + mw * 0.9, my + mh, lookX, my + mh);
          ctx.quadraticCurveTo(lookX - mw * 0.9, my + mh, lookX - mw, my - 2);
          ctx.closePath();
          ctx.fillStyle = '#3A1316';
          ctx.fill();
          ctx.clip();
          ctx.fillStyle = '#F7F3EA';
          ctx.fillRect(lookX - mw, my - 8, mw * 2, 10);
          ellipse(ctx, lookX + 2, my + mh - 1, mw * 0.65, mh * 0.45, '#CC4A4A', 0);
          ctx.restore();

          ctx.beginPath();
          ctx.moveTo(lookX - mw, my - 2);
          ctx.quadraticCurveTo(lookX, my - 7, lookX + mw, my - 2);
          ctx.quadraticCurveTo(lookX + mw * 0.9, my + mh, lookX, my + mh);
          ctx.quadraticCurveTo(lookX - mw * 0.9, my + mh, lookX - mw, my - 2);
          ctx.closePath();
          ctx.lineWidth = lw * 0.78;
          ctx.strokeStyle = INK;
          ctx.stroke();
        } else if (mood === 'frown' || mood === 'stern') {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(lookX - 13, my + 4);
          ctx.quadraticCurveTo(lookX, my - 5, lookX + 13, my + 4);
          ctx.stroke();
        } else if (mood === 'smile') {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(lookX - 12, my - 2);
          ctx.quadraticCurveTo(lookX, my + 10, lookX + 12, my - 2);
          ctx.stroke();
        } else {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(lookX - 9, my + 1);
          ctx.lineTo(lookX + 9, my + 1);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    function crestedHelmet(ctx, cx, cy, opts = {}) {
      const {
        w = 98, h = 44, lw = 4.4,
        dome = '#8E99A3', domeHi = '#C2CDD6', domeSh = '#616C76',
        rim = '#A4B0BA', cheek = '#DAC096',
        plume = '#1F60AD', plumeHi = '#3481D6',
        mount = '#E5B03B',
        hasPlume = true,
        topKnob = false,
      } = opts;

      ctx.save();
      ctx.translate(cx, cy);

      if (hasPlume) {
        ctx.beginPath();
        ctx.moveTo(-10, -h + 4);
        ctx.quadraticCurveTo(-48, -h - 24, -40, -h - 60);
        ctx.quadraticCurveTo(4, -h - 76, 36, -h - 46);
        ctx.quadraticCurveTo(22, -h - 14, 14, -h + 4);
        ctx.closePath();
        ctx.fillStyle = plume;
        ctx.fill();
        ctx.lineWidth = lw;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.strokeStyle = plumeHi;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-18, -h - 8); ctx.lineTo(-28, -h - 46);
        ctx.moveTo(-4, -h - 10); ctx.lineTo(-8, -h - 54);
        ctx.moveTo(10, -h - 10); ctx.lineTo(14, -h - 48);
        ctx.stroke();

        rrect(ctx, -18, -h - 8, 36, 13, 5, mount, lw * 0.85);
      }

      if (!hasPlume && topKnob) {
        ellipse(ctx, 0, -h - 2, 10, 12, dome, lw * 0.9);
      }

      // protetores de bochecha laterais
      poly(ctx, [[-w * 0.49, 2], [-w * 0.36, 2], [-w * 0.34, 42], [-w * 0.56, 36]], cheek, lw * 0.9);
      poly(ctx, [[w * 0.49, 2], [w * 0.36, 2], [w * 0.34, 42], [w * 0.54, 34]], cheek, lw * 0.9);

      // cúpula principal
      ctx.beginPath();
      ctx.moveTo(-w / 2, 2);
      ctx.quadraticCurveTo(-w / 2, -h, 0, -h);
      ctx.quadraticCurveTo(w / 2, -h, w / 2, 2);
      ctx.closePath();
      ctx.fillStyle = dome;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ellipse(ctx, -w * 0.16, -h * 0.56, w * 0.28, h * 0.32, domeHi, 0, -0.3);
      ctx.fillStyle = domeSh;
      ctx.fillRect(w * 0.22, -h, w * 0.35, h + 4);
      ctx.restore();
      ctx.lineWidth = lw;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // aba/faixa frontal
      rrect(ctx, -w / 2 - 4, -8, w + 8, 13, 6, rim, lw * 0.92);

      ctx.restore();
    }

    // ---------- 1. ESTANDARTE DE ISRAEL ----------
    CAST.israelBanner = function israelBanner(ctx, opts = {}) {
      const { height = 310, width = 128, t = 0, lw = 4.2 } = opts;
      const sway = Math.sin(t * 2.1 + (opts.x || 0) * 0.02) * 5;
      beginChar(ctx, opts);

      rrect(ctx, -6, -height, 12, height, 4, '#7D4822', lw);
      rrect(ctx, -width * 0.62, -height + 16, width * 1.24, 11, 5, '#8F5328', lw * 0.9);
      ellipse(ctx, -width * 0.64, -height + 21.5, 6, 7, '#E6B23C', 2.8);
      ellipse(ctx, width * 0.64, -height + 21.5, 6, 7, '#E6B23C', 2.8);

      const topY = -height + 27;
      const bh = width * 1.08;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-width / 2, topY);
      ctx.lineTo(width / 2, topY);
      ctx.quadraticCurveTo(width / 2 + sway, topY + bh * 0.55, width / 2 + sway * 1.15, topY + bh);
      ctx.lineTo(-width / 2 + sway * 1.15, topY + bh);
      ctx.quadraticCurveTo(-width / 2 + sway, topY + bh * 0.55, -width / 2, topY);
      ctx.closePath();
      ctx.fillStyle = '#1E5BA6';
      ctx.fill();
      ctx.clip();

      // duas faixas brancas horizontais
      ctx.fillStyle = '#F3EEE3';
      ctx.fillRect(-width, topY + bh * 0.09, width * 2, bh * 0.095);
      ctx.fillRect(-width, topY + bh * 0.81, width * 2, bh * 0.095);

      // estrela de Davi branca (dois triângulos entrelaçados)
      const scx = sway * 0.55;
      const scy = topY + bh * 0.495;
      const sr = width * 0.23;
      ctx.strokeStyle = '#F5F0E6';
      ctx.lineWidth = Math.max(5, width * 0.048);
      ctx.lineJoin = 'miter';
      for (let k = 0; k < 2; k++) {
        const dir = k === 0 ? -1 : 1;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = (Math.PI / 2) * dir + (i * Math.PI * 2) / 3;
          const px = scx + Math.cos(a) * sr;
          const py = scy + Math.sin(a) * sr;
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(-width / 2, topY);
      ctx.lineTo(width / 2, topY);
      ctx.quadraticCurveTo(width / 2 + sway, topY + bh * 0.55, width / 2 + sway * 1.15, topY + bh);
      ctx.lineTo(-width / 2 + sway * 1.15, topY + bh);
      ctx.quadraticCurveTo(-width / 2 + sway, topY + bh * 0.55, -width / 2, topY);
      ctx.closePath();
      ctx.lineWidth = lw;
      ctx.strokeStyle = INK;
      ctx.stroke();

      endChar(ctx);
    };

    // ---------- 2. SOLDADO DO EXÉRCITO DE ISRAEL ----------
    CAST.israelSoldier = function israelSoldier(ctx, opts = {}) {
      const {
        variant = 'captain', // 'captain' | 'bearded' | 'hooded' | 'young'
        t = 0, walkPhase = null, blink = false,
        spearAngle = 0,
        mood = variant === 'captain' || variant === 'young' ? 'shout' : 'frown',
      } = opts;
      const isCap = variant === 'captain';
      const isHood = variant === 'hooded';
      const isBearded = variant === 'captain' || variant === 'bearded';
      const lw = 4.2;
      const sway = Math.sin(t * 2.4) * 3;

      beginChar(ctx, opts);
      groundShadow(ctx, isCap ? 58 : 50, 11);

      // 1. capa traseira azul escura
      backCape(ctx, -40, 40, -56 + sway, 56 + sway, -148, -42, '#113B70', lw);

      // 2. lança (lado esquerdo do observador)
      spear(ctx, -56, -2, isCap ? -342 : -298, { shaftW: 8.5, tipW: 28, tipH: 64, lw, angle: spearAngle });

      // 3. pernas & sandálias
      sandalLegs(ctx, { spread: isCap ? 26 : 22, hipY: -62, legW: 22, footW: 36, walkPhase, lw });

      // 4. túnica creme + faixas azuis frontais
      poly(ctx, [[-34, -146], [34, -146], [42, -52], [-42, -52]], '#F0E4CC', lw);
      poly(ctx, [[12, -144], [34, -144], [42, -52], [18, -52]], '#D9C6A2', 0);
      rrect(ctx, -18, -90, 14, 42, 3, '#1E5CA6', 3.4);
      rrect(ctx, 4, -90, 14, 40, 3, '#184C8B', 3.4);
      poly(ctx, [[-34, -146], [34, -146], [42, -52], [-42, -52]], null, lw);

      // 5. cinto de couro + fivela dourada
      rrect(ctx, -37, -100, 74, 15, 4, '#6A3B1E', lw * 0.9);
      rrect(ctx, -10, -102, 20, 19, 6, '#E4AF38', 3.2);

      // 6. manto azul nos ombros + broche dourado
      poly(ctx, [[-44, -144], [44, -144], [46, -110], [8, -118], [-44, -108]], '#1D5CA8', lw);
      ctx.strokeStyle = '#337FD4';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-36, -138); ctx.quadraticCurveTo(0, -124, 34, -136);
      ctx.stroke();
      goldClasp(ctx, -12, -138, 10, 3.2);

      // 7. braço direito (esquerdo do observador) segurando a lança
      poly(ctx, [[-36, -142], [-54, -134], [-58, -152], [-34, -156]], SKIN, lw * 0.9);
      rrect(ctx, -58, -150, 17, 19, 4, '#6C3C1E', 3.2);
      fist(ctx, -56, -156, 13, lw * 0.92);

      // 8. cabeça & elmo / lenço
      if (isHood) {
        ctx.beginPath();
        ctx.moveTo(-48, -196);
        ctx.quadraticCurveTo(-48, -238, 0, -238);
        ctx.quadraticCurveTo(48, -238, 48, -196);
        ctx.lineTo(48, -154);
        ctx.quadraticCurveTo(0, -138, -48, -154);
        ctx.closePath();
        ctx.fillStyle = '#1D5CA8';
        ctx.fill();
        ctx.lineWidth = lw;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // janela de pele (olhos e sobrancelhas confortavelmente dentro)
        rrect(ctx, -30, -210, 60, 32, 10, SKIN, lw * 0.88);
        if (blink) {
          ctx.strokeStyle = INK; ctx.lineWidth = 4.2;
          [-12, 16].forEach((ox) => {
            ctx.beginPath(); ctx.moveTo(ox - 6, -191); ctx.lineTo(ox + 6, -191); ctx.stroke();
          });
        } else {
          ellipse(ctx, -10, -191, 5.2, 8.2, INK, 0);
          ellipse(ctx, 18, -191, 5.2, 8.2, INK, 0);
        }
        ctx.strokeStyle = INK; ctx.lineWidth = 6.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-21, -203); ctx.lineTo(-3, -197);
        ctx.moveTo(27, -203); ctx.lineTo(9, -197);
        ctx.stroke();

        ctx.strokeStyle = '#317CD1'; ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-40, -218); ctx.quadraticCurveTo(0, -230, 40, -218);
        ctx.moveTo(-38, -165); ctx.quadraticCurveTo(0, -153, 38, -165);
        ctx.stroke();
        ctx.strokeStyle = '#113A70'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-42, -172); ctx.quadraticCurveTo(0, -181, 42, -172);
        ctx.stroke();
      } else {
        chibiFace(ctx, 0, -188, {
          w: 92, h: 82, lookX: 5, lw, t, blink,
          beard: isBearded, mood, hairSides: isCap, hairTopY: -28,
        });
        // aba posicionada em y = -222 (folga limpa acima das sobrancelhas em ~-211)
        crestedHelmet(ctx, 0, -222, {
          w: 96, h: 40, lw,
          hasPlume: isCap,
          topKnob: !isCap,
          cheek: isCap ? '#D9BC90' : '#95A0AA',
        });
      }

      // 9. escudo de madeira com aro dourado (lado direito do observador)
      roundShield(ctx, 50, -104, 33, 52, { rot: -0.2, lw });

      endChar(ctx);
    };

    // ---------- 3. PELOTÃO / EXÉRCITO DE ISRAEL ----------
    CAST.israelArmy = function israelArmy(ctx, opts = {}) {
      const { t = 0, bob = 0 } = opts;
      beginChar(ctx, opts);

      // fileira de fundo (silhuetas simples de lanças e capacetes)
      [-250, -155, -75, 65, 165, 255].forEach((bx, i) => {
        const by = -22 + (i % 2) * 4;
        spear(ctx, bx - 22, by, by - 255, { shaftW: 6, tipW: 18, tipH: 44, lw: 3 });
        rrect(ctx, bx - 20, by - 122, 40, 82, 10, '#4E5A63', 3);
        ellipse(ctx, bx, by - 150, 22, 22, '#6A757F', 3);
        ellipse(ctx, bx, by - 142, 14, 14, '#A88263', 0);
      });

      // estandarte de Israel ao fundo à direita
      CAST.israelBanner(ctx, { x: 118, y: -14, scale: 0.92, t, height: 325, width: 126 });

      // 5 soldados em primeiro plano (inspirados em israel.png)
      CAST.israelSoldier(ctx, { x: -206, y: -8, scale: 0.86, variant: 'hooded', t, bob: bob * 0.5 });
      CAST.israelSoldier(ctx, { x: -118, y: -2, scale: 0.92, variant: 'bearded', mood: 'frown', t, bob: bob * 0.7 });
      CAST.israelSoldier(ctx, { x: 132, y: -4, scale: 0.90, variant: 'bearded', mood: 'frown', t, bob: bob * 0.6 });
      CAST.israelSoldier(ctx, { x: 214, y: -6, scale: 0.86, variant: 'young', mood: 'shout', t, bob: bob * 0.5 });
      CAST.israelSoldier(ctx, { x: 0, y: 12, scale: 1.10, variant: 'captain', mood: 'shout', t, bob });

      endChar(ctx);
    };

    // ---------- 4. GOLIAS (gigante campeão filisteu) ----------
    CAST.goliath = function goliath(ctx, opts = {}) {
      const {
        t = 0, walkPhase = null, blink = false,
        mood = 'shout', spearRaise = 0,
      } = opts;
      const lw = 5.0;
      const sway = Math.sin(t * 1.9) * 4;

      beginChar(ctx, opts);
      groundShadow(ctx, 102, 18);

      // 1. capa vermelha ampla atrás do corpo
      backCape(ctx, -64, 64, -108 + sway, 92 + sway, -204, -56, '#9B1616', lw);
      poly(ctx, [[-48, -196], [48, -196], [62, -62], [-74, -62]], '#730F0F', 0);

      // 2. lança gigante (lado esquerdo do observador)
      spear(ctx, -96, -2, -418 - spearRaise, { shaftW: 11.5, tipW: 36, tipH: 82, lw });

      // 3. pernas robustas + sandálias altas com tiras cruzadas
      sandalLegs(ctx, { spread: 42, hipY: -94, legW: 36, footW: 58, walkPhase, lw, laces: 4 });

      // 4. saia vermelha por baixo da armadura
      poly(ctx, [[-56, -124], [56, -124], [68, -68], [-68, -68]], '#B81C1C', lw);

      // 5. tiras de couro (pteruges) com tachas douradas
      for (let i = -2; i <= 2; i++) {
        const tx = i * 24;
        const tilt = i * 3.5;
        poly(ctx, [
          [tx - 11, -122],
          [tx + 11, -122],
          [tx + 13 + tilt, -72 - Math.abs(i) * 4],
          [tx - 10 + tilt, -72 - Math.abs(i) * 4],
        ], i % 2 === 0 ? '#875429' : '#6A3F1D', lw * 0.85);
        ellipse(ctx, tx + 1 + tilt * 0.85, -86 - Math.abs(i) * 4, 6, 7.5, '#EBB844', 2.4);
      }

      // 6. couraça de bronze segmentada
      poly(ctx, [[-58, -198], [58, -198], [50, -122], [-50, -122]], '#7C4F28', lw);
      ctx.save();
      poly(ctx, [[-58, -198], [58, -198], [50, -122], [-50, -122]], null, 0);
      ctx.clip();
      ctx.fillStyle = '#9D6835';
      ctx.fillRect(-58, -198, 56, 76);
      ctx.fillStyle = '#563317';
      ctx.fillRect(16, -198, 46, 76);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.6;
      [-168, -146].forEach((sy) => {
        ctx.beginPath();
        ctx.moveTo(-60, sy);
        ctx.quadraticCurveTo(0, sy + 14, 60, sy);
        ctx.stroke();
      });
      ctx.restore();
      poly(ctx, [[-58, -198], [58, -198], [50, -122], [-50, -122]], null, lw);
      ctx.strokeStyle = '#EBB742';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-44, -196);
      ctx.quadraticCurveTo(0, -172, 44, -196);
      ctx.stroke();

      // 7. cinto largo + fivela dourada redonda
      rrect(ctx, -56, -134, 112, 20, 6, '#62381C', lw * 0.92);
      ellipse(ctx, 0, -124, 18, 17, '#E8B33C', 3.8);
      ellipse(ctx, 0, -124, 10, 9.5, '#C48B22', 2.2);

      // 8. ombreiras (pauldrons) com borda dourada + manto vermelho superior
      [-1, 1].forEach((s) => {
        poly(ctx, [
          [s * 42, -198],
          [s * 86, -184],
          [s * 82, -158],
          [s * 44, -166],
        ], '#8A5629', lw);
        ctx.strokeStyle = '#EBB844';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(s * 44, -168);
        ctx.lineTo(s * 81, -160);
        ctx.stroke();
      });
      poly(ctx, [[-64, -206], [64, -206], [56, -190], [-56, -190]], '#C42222', lw);
      goldClasp(ctx, -40, -196, 11, 3.4);
      goldClasp(ctx, 40, -196, 11, 3.4);

      // 9. braço musculoso + bracelete + mão segurando a lança
      poly(ctx, [[-64, -172], [-88, -164], [-96, -206], [-74, -214]], SKIN, lw * 0.9);
      rrect(ctx, -100, -198, 26, 26, 6, '#6E411F', 3.8);
      fist(ctx, -96, -216 - spearRaise * 0.5, 19, lw * 0.92);

      // 10. cabeça grande + barba cheia + elmo bronze com penacho vermelho
      chibiFace(ctx, 0, -244, {
        w: 118, h: 102, lookX: 6, lw, t, blink,
        beard: true, mood, hairSides: true, hairTopY: -32,
      });
      // folga limpa acima das sobrancelhas (-267)
      crestedHelmet(ctx, 0, -284, {
        w: 122, h: 52, lw,
        dome: '#C99036', domeHi: '#F3CB5E', domeSh: '#8B5B1B',
        rim: '#E8B33E', cheek: '#D9A13B',
        plume: '#B81C1C', plumeHi: '#E2372C',
        mount: '#EBB844',
        hasPlume: true,
      });

      // 11. escudo enorme oval (lado direito do observador)
      roundShield(ctx, 84, -142, 44, 74, { rot: -0.18, lw });

      endChar(ctx);
    };

    // ---------- 5. PAI DE DAVI / JESSÉ (personagem secundário) ----------
    CAST.jesse = function jesse(ctx, opts = {}) {
      const {
        t = 0, walkPhase = null, blink = false,
        mood = 'frown',
      } = opts;
      const lw = 4.4;

      beginChar(ctx, opts);
      groundShadow(ctx, 56, 11);

      // 1. ponta traseira do lenço de cabeça (keffiyeh) atrás do ombro
      poly(ctx, [[-44, -172], [-70, -138], [-46, -126], [38, -130], [52, -168]], '#D5BC94', lw);

      // 2. pernas & sandálias
      sandalLegs(ctx, { spread: 24, hipY: -50, legW: 22, footW: 36, walkPhase, lw, laces: 2 });

      // 3. túnica longa creme
      poly(ctx, [[-34, -150], [34, -150], [44, -30], [-44, -30]], '#EFE2CA', lw);
      poly(ctx, [[12, -148], [34, -148], [44, -30], [18, -30]], '#D6C2A0', 0);
      poly(ctx, [[-34, -150], [34, -150], [44, -30], [-44, -30]], null, lw);

      // 4. faixa marrom da cintura + ponta pendente
      rrect(ctx, -38, -98, 76, 15, 4, '#5B331A', lw * 0.9);
      poly(ctx, [[8, -86], [24, -86], [27, -48], [10, -48]], '#4D2B15', 3.4);

      // 5. colete / manto aberto marrom de pastor (duas abas)
      poly(ctx, [[-42, -152], [-14, -148], [-12, -26], [-62, -32]], '#7E4722', lw);
      poly(ctx, [[42, -152], [14, -148], [14, -28], [58, -36]], '#6B3A1B', lw);
      poly(ctx, [[-42, -152], [-22, -150], [-20, -44], [-40, -46]], '#9A5B2F', 0);
      poly(ctx, [[-42, -152], [-14, -148], [-12, -26], [-62, -32]], null, lw);

      // 6. braço direito (esquerdo do observador) caído com punho fechado
      poly(ctx, [[-40, -146], [-62, -110], [-46, -102], [-28, -138]], '#EFE2CA', lw * 0.92);
      fist(ctx, -50, -94, 14, lw * 0.92);

      // 7. cajado de pastor (lado direito do observador)
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 17;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(64, -2);
      ctx.lineTo(64, -196);
      ctx.arc(48, -196, 16, 0, Math.PI, true);
      ctx.lineTo(32, -184);
      ctx.stroke();
      ctx.strokeStyle = '#7C4722';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(64, -2);
      ctx.lineTo(64, -196);
      ctx.arc(48, -196, 16, 0, Math.PI, true);
      ctx.lineTo(32, -184);
      ctx.stroke();
      ctx.restore();

      // 8. braço esquerdo (direito do observador) segurando o cajado
      poly(ctx, [[36, -142], [58, -124], [52, -106], [28, -126]], '#D9C4A0', lw * 0.9);
      fist(ctx, 60, -114, 13, lw * 0.92);

      // 9. cabeça barbada com keffiyeh creme e agal marrom (folga acima das sobrancelhas em ~-209)
      chibiFace(ctx, 0, -188, {
        w: 94, h: 84, lookX: 6, lw, t, blink,
        beard: true, mood,
      });
      ctx.beginPath();
      ctx.moveTo(-48, -194);
      ctx.quadraticCurveTo(-50, -252, 0, -254);
      ctx.quadraticCurveTo(50, -252, 48, -194);
      ctx.lineTo(42, -190);
      ctx.quadraticCurveTo(42, -220, 0, -224);
      ctx.quadraticCurveTo(-40, -220, -40, -190);
      ctx.closePath();
      ctx.fillStyle = '#EFE0C3';
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = INK;
      ctx.stroke();
      rrect(ctx, -50, -234, 100, 14, 7, '#643A1C', lw * 0.94);

      endChar(ctx);
    };

    // ---------- 6. REI SAUL ----------
    CAST.saul = function saul(ctx, opts = {}) {
      const {
        t = 0, walkPhase = null, blink = false,
        mood = 'shout', spearRaise = 0,
      } = opts;
      const lw = 4.6;
      const sway = Math.sin(t * 2.0) * 3;

      beginChar(ctx, opts);
      groundShadow(ctx, 64, 12);

      // 1. capa real carmesim traseira
      backCape(ctx, -46, 46, -68 + sway, 68 + sway, -158, -44, '#731010', lw);

      // 2. lança real (lado esquerdo do observador)
      spear(ctx, -62, -2, -326 - spearRaise, { shaftW: 9, tipW: 30, tipH: 68, lw });

      // 3. pernas & sandálias
      sandalLegs(ctx, { spread: 28, hipY: -64, legW: 24, footW: 38, walkPhase, lw });

      // 4. túnica creme interna
      poly(ctx, [[-36, -156], [36, -156], [42, -52], [-42, -52]], '#F0E4CC', lw);

      // 5. túnica real vermelha aberta com bordas douradas
      poly(ctx, [[-38, -104], [-10, -104], [-22, -48], [-50, -52]], '#A61B1B', lw);
      poly(ctx, [[38, -104], [10, -104], [22, -48], [50, -52]], '#8D1616', lw);
      ctx.strokeStyle = '#E8B53E';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-11, -102); ctx.lineTo(-22, -50); ctx.lineTo(-48, -53);
      ctx.moveTo(11, -102); ctx.lineTo(22, -50); ctx.lineTo(48, -53);
      ctx.stroke();

      // 6. cinto de couro + grande fivela dourada
      rrect(ctx, -40, -108, 80, 17, 5, '#6A3B1E', lw * 0.9);
      rrect(ctx, -13, -110, 26, 21, 7, '#EBB63E', 3.4);

      // 7. manto vermelho real nos ombros + broche dourado
      poly(ctx, [[-48, -156], [48, -156], [52, -118], [4, -124], [-48, -116]], '#BA1E1E', lw);
      ctx.strokeStyle = '#DE3730';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-38, -148); ctx.quadraticCurveTo(0, -134, 38, -148);
      ctx.stroke();
      goldClasp(ctx, -10, -148, 12, 3.4);

      // 8. braço direito (esquerdo do observador) segurando a lança
      poly(ctx, [[-42, -150], [-60, -142], [-64, -162], [-38, -166]], SKIN, lw * 0.9);
      rrect(ctx, -64, -156, 18, 19, 4, '#E2AA38', 3.2);
      fist(ctx, -62, -166 - spearRaise * 0.35, 14, lw * 0.92);

      // 9. braço esquerdo (direito do observador) com bracelete dourado
      poly(ctx, [[40, -148], [62, -114], [48, -106], [30, -138]], '#F0E4CC', lw * 0.9);
      rrect(ctx, 44, -116, 20, 16, 4, '#E5B03B', 3.2);
      fist(ctx, 56, -98, 14, lw * 0.92);

      // 10. cabeça com cabelos longos, barba cheia e coroa real com rubis
      chibiFace(ctx, 0, -198, {
        w: 98, h: 86, lookX: 6, lw, t, blink,
        beard: true, mood, hairSides: true, hairTopY: -36,
      });
      // faixa de cabelo castanho escuro sob a base da coroa
      rrect(ctx, -50, -242, 100, 16, 7, '#4A2C1B', lw * 0.9);
      // lamela dourada lateral presa direto à coroa (-234 até -184)
      poly(ctx, [[-50, -234], [-38, -234], [-40, -184], [-56, -188]], '#E6B23C', 3.6);
      // coroa dourada de 3 pontas com pedras vermelhas (folga limpa acima das sobrancelhas em ~-221)
      ctx.save();
      ctx.translate(0, -234);
      poly(ctx, [
        [-48, 0],
        [-52, -34],
        [-24, -18],
        [0, -48],
        [24, -18],
        [52, -34],
        [48, 0],
      ], '#EBB73E', lw);
      rrect(ctx, -50, -12, 100, 15, 5, '#D49A28', lw * 0.9);
      ellipse(ctx, 0, -22, 6, 8.5, '#C82222', 2.4);
      ellipse(ctx, -28, -5, 4.5, 5, '#C82222', 2.0);
      ellipse(ctx, 28, -5, 4.5, 5, '#C82222', 2.0);
      ellipse(ctx, 0, -4, 4.5, 5, '#F9DE78', 0);
      ctx.restore();

      endChar(ctx);
    };

    // ---------- 7. PRÍNCIPE JÔNATAS ----------
    CAST.jonathan = function jonathan(ctx, opts = {}) {
      const {
        t = 0, walkPhase = null, blink = false,
        mood = 'shout', spearRaise = 0,
      } = opts;
      const lw = 4.4;
      const sway = Math.sin(t * 2.3 + 0.6) * 3;

      beginChar(ctx, opts);
      groundShadow(ctx, 54, 11);

      // 1. capa traseira azul real
      backCape(ctx, -40, 40, -58 + sway, 58 + sway, -148, -42, '#113A70', lw);

      // 2. lança (lado direito do observador, combinando com a cena ao lado de Saul)
      spear(ctx, 58, -2, -304 - spearRaise, { shaftW: 8.5, tipW: 28, tipH: 64, lw });

      // 3. pernas & sandálias
      sandalLegs(ctx, { spread: 24, hipY: -62, legW: 22, footW: 36, walkPhase, lw });

      // 4. túnica creme + faixas azuis frontais
      poly(ctx, [[-34, -148], [34, -148], [42, -52], [-42, -52]], '#F0E4CC', lw);
      rrect(ctx, -18, -90, 14, 42, 3, '#1E5CA6', 3.4);
      rrect(ctx, 4, -90, 14, 40, 3, '#174A88', 3.4);
      poly(ctx, [[-34, -148], [34, -148], [42, -52], [-42, -52]], null, lw);

      // 5. cinto marrom + fivela dourada
      rrect(ctx, -37, -100, 74, 15, 4, '#683A1E', lw * 0.9);
      rrect(ctx, -10, -102, 20, 19, 6, '#E5B03B', 3.2);

      // 6. manto azul nos ombros + broche dourado
      poly(ctx, [[-44, -146], [44, -146], [46, -108], [-4, -118], [-44, -108]], '#1D5CA8', lw);
      ctx.strokeStyle = '#3481D6';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-36, -138); ctx.quadraticCurveTo(0, -124, 34, -138);
      ctx.stroke();
      goldClasp(ctx, 8, -138, 10, 3.2);

      // 7. braço direito (esquerdo do observador) caído com punho
      poly(ctx, [[-38, -140], [-56, -108], [-42, -100], [-28, -132]], SKIN, lw * 0.9);
      fist(ctx, -48, -94, 13, lw * 0.92);

      // 8. braço esquerdo (direito do observador) segurando a lança
      poly(ctx, [[36, -142], [54, -134], [58, -152], [34, -156]], SKIN, lw * 0.9);
      rrect(ctx, 42, -150, 17, 19, 4, '#6B3B1E', 3.2);
      fist(ctx, 58, -156 - spearRaise * 0.35, 13, lw * 0.92);

      // 9. cabeça jovem sem barba + cabelo castanho ondulado + tiara dourada
      chibiFace(ctx, 0, -188, {
        w: 92, h: 82, lookX: 6, lw, t, blink,
        beard: false, mood, hairSides: true, hairCol: '#5B341C', hairTopY: -36,
      });
      // topo do cabelo ondulado
      ctx.beginPath();
      ctx.moveTo(-48, -214);
      ctx.quadraticCurveTo(-50, -254, -6, -256);
      ctx.quadraticCurveTo(46, -256, 48, -214);
      ctx.lineTo(40, -216);
      ctx.quadraticCurveTo(8, -230, -40, -216);
      ctx.closePath();
      ctx.fillStyle = '#5B341C';
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = INK;
      ctx.stroke();
      // tiara dourada na testa (folga limpa acima das sobrancelhas em ~-211)
      rrect(ctx, -49, -231, 98, 13, 6, '#EBB73E', lw * 0.9);
      ctx.strokeStyle = '#FCE183';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-38, -226); ctx.lineTo(38, -226);
      ctx.stroke();

      endChar(ctx);
    };
  })(globalThis.CAST);
})();
