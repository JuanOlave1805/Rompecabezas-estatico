import { generar } from './formas.js';

export function iniciar(lienzo, img, dif, forma, alCambiar, alGanar) {
  const ctx = lienzo.getContext('2d');
  const W = img.width, H = img.height;
  const apaisado = innerWidth > innerHeight;
  lienzo.width = apaisado ? W * 2.2 : W * 1.15;
  lienzo.height = apaisado ? H * 1.15 : H * 2.2;
  const ox = W * .075, oy = H * .075;
  const entre = (a, b) => a + Math.random() * Math.max(0, b - a);

  const piezas = generar(forma, W, H, dif.piezas).map(pts => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    const w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const ruta = new Path2D();
    pts.forEach(([x, y], i) => ruta[i ? 'lineTo' : 'moveTo'](x - x0, y - y0));
    ruta.closePath();
    const dib = document.createElement('canvas');
    dib.width = Math.ceil(w); dib.height = Math.ceil(h);
    const d = dib.getContext('2d');
    d.save(); d.clip(ruta); d.drawImage(img, -x0, -y0); d.restore();
    d.strokeStyle = 'rgba(255,255,255,.8)';
    d.lineWidth = Math.max(2, W / 400);
    d.stroke(ruta);
    return {
      dib, ruta, w, h, fija: false,
      metaX: ox + x0 + w / 2, metaY: oy + y0 + h / 2,
      x: apaisado ? entre(W * 1.15 + w / 2, lienzo.width - w / 2) : entre(w / 2, lienzo.width - w / 2),
      y: apaisado ? entre(h / 2, lienzo.height - h / 2) : entre(H * 1.15 + h / 2, lienzo.height - h / 2),
      giro: dif.rotacion ? Math.floor(Math.random() * 4) : 0
    };
  });

  let activa = null, movimientos = 0;

  function pintar() {
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    if (dif.fondoGuia) { ctx.globalAlpha = .22; ctx.drawImage(img, ox, oy); ctx.globalAlpha = 1; }
    ctx.strokeStyle = '#888';
    ctx.lineWidth = Math.max(2, W / 300);
    ctx.strokeRect(ox, oy, W, H);
    for (const p of [...piezas].sort((a, b) => b.fija - a.fija)) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.giro * Math.PI / 2);
      ctx.drawImage(p.dib, -p.w / 2, -p.h / 2);
      ctx.restore();
    }
  }

  function punto(e) {
    const r = lienzo.getBoundingClientRect();
    const k = Math.min(r.width / lienzo.width, r.height / lienzo.height);
    return [(e.clientX - r.left - (r.width - lienzo.width * k) / 2) / k,
            (e.clientY - r.top - (r.height - lienzo.height * k) / 2) / k];
  }

  function toca(p, x, y) {
    const a = -p.giro * Math.PI / 2, dx = x - p.x, dy = y - p.y;
    return ctx.isPointInPath(p.ruta,
      dx * Math.cos(a) - dy * Math.sin(a) + p.w / 2,
      dx * Math.sin(a) + dy * Math.cos(a) + p.h / 2);
  }

  lienzo.onpointerdown = e => {
    if (activa) return;
    const [x, y] = punto(e);
    for (let i = piezas.length - 1; i >= 0; i--) {
      const p = piezas[i];
      if (p.fija || !toca(p, x, y)) continue;
      piezas.push(...piezas.splice(i, 1));
      activa = { p, id: e.pointerId, dx: p.x - x, dy: p.y - y, cx: e.clientX, cy: e.clientY, movida: false };
      lienzo.setPointerCapture(e.pointerId);
      pintar();
      break;
    }
  };
  lienzo.onpointermove = e => {
    if (!activa || e.pointerId !== activa.id) return;
    if (Math.hypot(e.clientX - activa.cx, e.clientY - activa.cy) > 6) activa.movida = true;
    if (!activa.movida) return;
    const [x, y] = punto(e);
    activa.p.x = Math.min(lienzo.width, Math.max(0, x + activa.dx));
    activa.p.y = Math.min(lienzo.height, Math.max(0, y + activa.dy));
    pintar();
  };
  lienzo.onpointerup = lienzo.onpointercancel = e => {
    if (!activa || e.pointerId !== activa.id) return;
    const { p, movida } = activa;
    activa = null;
    if (!movida && dif.rotacion && e.type === 'pointerup') p.giro = (p.giro + 1) % 4;
    if (movida) movimientos++;
    const margen = dif.toleranciaEncaje * Math.max(p.w, p.h);
    if (p.giro === 0 && Math.hypot(p.x - p.metaX, p.y - p.metaY) < margen) {
      p.x = p.metaX; p.y = p.metaY; p.fija = true;
    }
    pintar();
    alCambiar(movimientos);
    if (piezas.every(q => q.fija)) alGanar(movimientos);
  };
  pintar();
}
