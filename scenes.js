// SCENES: biblioteca reutilizável de cenários do canal/projeto.
//   - SCENES.camp(ctx, t, opts): aldeia no topo da colina, poço de pedra e tenda de pastor
//   - SCENES.palace(ctx, t, opts): pátio do palácio real com muralha, colunas e tapete vermelho
//   - Peças modulares expostas para compor novos cenários facilmente.
// Tudo é função pura (nenhum estado), compatível com renderização paralela.
(function () {
  const INK = '#1E1915';

  // ---------- utilitários ----------
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixHex = (a, b, k) => {
    const A = hex(a), B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`;
  };

  function metric(ctx, opts = {}) {
    const W = opts.W ?? ctx.canvas.width;
    const H = opts.H ?? ctx.canvas.height;
    const K = opts.K ?? Math.max(0.68, Math.min(W / 1920, H / 1080));
    const groundY = opts.groundY ?? Math.round((H * 800) / 1080);
    return { W, H, K, groundY };
  }

  function poly(ctx, pts, fill, lw = 4, stroke = INK) {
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
