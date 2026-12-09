import { cargarImagen } from './imagen.js';
import { iniciar } from './juego.js';
import { leer, guardar, valido } from './storage.js';

const $ = id => document.getElementById(id);
let config, imagen, reloj;
const reloj_ = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

async function mostrarRecords() {
  const lista = (await leer()).sort((a, b) => a.tiempo - b.tiempo).slice(0, 10);
  $('records').replaceChildren(...(lista.length ? lista : [null]).map(r => {
    const li = document.createElement('li');
    li.textContent = r
      ? `${r.dificultad}, ${r.forma}: ${reloj_(r.tiempo)} (${r.movimientos} movimientos)`
      : 'Completa un rompecabezas para ver tu primer récord.';
    return li;
  }));
}

async function elegir(archivo) {
  if (!archivo) return;
  try {
    imagen = await cargarImagen(archivo, config.imagenMaxPx);
    $('muestra').src = $('previa').src = imagen.toDataURL('image/jpeg', .9);
    $('muestra').hidden = false;
    $('texto').textContent = 'Cambiar imagen';
    $('jugar').disabled = false;
    $('aviso').textContent = '';
  } catch {
    $('aviso').textContent = 'No se pudo abrir ese archivo. Usa una imagen JPG, PNG o WebP.';
  }
}

$('archivo').onchange = e => elegir(e.target.files[0]);
$('zona').ondragover = e => e.preventDefault();
$('zona').ondrop = e => { e.preventDefault(); if (config) elegir(e.dataTransfer.files[0]); };

$('jugar').onclick = () => {
  const dif = config.dificultades.find(d => d.id === $('dificultad').value);
  const forma = config.formas.find(f => f.id === $('forma').value);
  let segundos = 0, movs = 0;
  const marcar = () => $('marcador').textContent = `${reloj_(segundos)}, ${movs} movimientos`;
  $('inicio').hidden = true;
  $('juego').hidden = false;
  $('previa').hidden = true;
  $('ver').hidden = !dif.vistaPrevia;
  marcar();
  clearInterval(reloj);
  reloj = setInterval(() => { segundos++; marcar(); }, 1000);
  iniciar($('lienzo'), imagen, dif, forma.id,
    m => { movs = m; marcar(); },
    async m => {
      clearInterval(reloj);
      $('marcador').textContent = `¡Completado! ${reloj_(segundos)}, ${m} movimientos`;
      await guardar([{ id: String(Date.now()), dificultad: dif.nombre, forma: forma.nombre,
        tiempo: segundos, movimientos: m, fecha: new Date().toISOString() }]);
      mostrarRecords();
    });
};

$('salir').onclick = () => {
  clearInterval(reloj);
  $('juego').hidden = true;
  $('inicio').hidden = false;
};
$('ver').onclick = () => $('previa').hidden = !$('previa').hidden;
$('previa').onclick = () => $('previa').hidden = true;

$('exportar').onclick = async () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ records: await leer() }, null, 2)], { type: 'application/json' }));
  a.download = 'records.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('importar').onchange = async e => {
  try {
    const { records } = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(records) || !records.every(valido)) throw new Error();
    await guardar(records);
    await mostrarRecords();
    $('aviso').textContent = 'Récords importados.';
  } catch {
    $('aviso').textContent = 'Ese JSON no es una exportación de récords válida.';
  }
  e.target.value = '';
};

try {
  const r = await fetch('data/config.json');
  config = await r.json();
  for (const [id, lista] of [['dificultad', config.dificultades], ['forma', config.formas]])
    $(id).replaceChildren(...lista.map(x => new Option(x.piezas ? `${x.nombre} (${x.piezas} piezas aprox.)` : x.nombre, x.id)));
} catch {
  $('aviso').textContent = 'No se pudo leer la configuración. Abre la app desde un servidor o GitHub Pages.';
}
mostrarRecords().catch(() => $('aviso').textContent = 'Este navegador no permite guardar récords.');
