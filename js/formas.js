// Cada pieza es un polígono [[x,y],...] en coordenadas de la imagen.
const azar = k => (Math.random() - .5) * k;

function pestana(a, b) {
  const s = Math.random() < .5 ? -1 : 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const curvas = [
    [[0,0],[.35,0],[.45,.05],[.4,.11]],
    [[.4,.11],[.3,.27],[.7,.27],[.6,.11]],
    [[.6,.11],[.55,.05],[.65,0],[1,0]]
  ];
  const pts = [a];
  for (const p of curvas) for (let i = 1; i <= 8; i++) {
    const t = i / 8, u = 1 - t;
    const f = j => u*u*u*p[0][j] + 3*u*u*t*p[1][j] + 3*u*t*t*p[2][j] + t*t*t*p[3][j];
    const x = f(0), y = f(1) * s;
    pts.push([a[0] + dx*x - dy*y, a[1] + dy*x + dx*y]);
  }
  return pts;
}

function rejilla(W, H, cols, filas, forma) {
  const w = W / cols, h = H / filas, irregular = forma === 'irregular';
  const v = Array.from({length: filas + 1}, (_, r) => Array.from({length: cols + 1}, (_, c) => [
    c * w + (irregular && c > 0 && c < cols ? azar(w * .4) : 0),
    r * h + (irregular && r > 0 && r < filas ? azar(h * .4) : 0)
  ]));
  const borde = (a, b, interior) => {
    if (interior && forma === 'clasica') return pestana(a, b);
    if (interior && irregular)
      return [a, [(a[0]+b[0])/2 + azar(w * .2), (a[1]+b[1])/2 + azar(h * .2)], b];
    return [a, b];
  };
  const hor = v.map((fila, r) => fila.slice(0, -1).map((p, c) => borde(p, fila[c+1], r > 0 && r < filas)));
  const ver = v.slice(0, -1).map((fila, r) => fila.map((p, c) => borde(p, v[r+1][c], c > 0 && c < cols)));
  const piezas = [];
  for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {
    if (forma === 'triangular') {
      const [a, b, d, e] = [v[r][c], v[r][c+1], v[r+1][c+1], v[r+1][c]];
      piezas.push([a, b, d], [a, d, e]);
    } else {
      piezas.push([...hor[r][c], ...ver[r][c+1],
        ...[...hor[r+1][c]].reverse(), ...[...ver[r][c]].reverse()]);
    }
  }
  return piezas;
}

function recortar(pts, eje, limite, signo) {
  const dentro = p => (p[eje] - limite) * signo >= 0;
  const res = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    if (dentro(p)) res.push(p);
    if (dentro(p) !== dentro(q)) {
      const t = (limite - p[eje]) / (q[eje] - p[eje]);
      res.push([p[0] + (q[0]-p[0]) * t, p[1] + (q[1]-p[1]) * t]);
    }
  });
  return res;
}

function hexagonos(W, H, n) {
  const R = Math.sqrt(W * H / n / 2.598), w = Math.sqrt(3) * R, piezas = [];
  for (let r = 0; r * 1.5 * R - R < H; r++) {
    for (let cx = r % 2 ? w / 2 : 0; cx - w / 2 < W - 1; cx += w) {
      const cy = r * 1.5 * R;
      let p = Array.from({length: 6}, (_, i) => {
        const a = Math.PI / 3 * i + Math.PI / 6;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      });
      p = recortar(recortar(recortar(recortar(p, 0, 0, 1), 0, W, -1), 1, 0, 1), 1, H, -1);
      const area = Math.abs(p.reduce((s, a, i) => {
        const b = p[(i + 1) % p.length];
        return s + a[0] * b[1] - b[0] * a[1];
      }, 0)) / 2;
      if (area > 1) piezas.push(p);
    }
  }
  return piezas;
}

export function generar(forma, W, H, n) {
  if (forma === 'hexagonal') return hexagonos(W, H, n);
  const total = forma === 'triangular' ? n / 2 : n;
  const cols = Math.max(2, Math.round(Math.sqrt(total * W / H)));
  return rejilla(W, H, cols, Math.max(2, Math.round(total / cols)), forma);
}
