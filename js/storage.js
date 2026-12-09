const abrir = () => new Promise((ok, error) => {
  const r = indexedDB.open('rompecabezas', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('records', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => error(r.error);
});

export async function leer() {
  const db = await abrir();
  return new Promise((ok, error) => {
    const r = db.transaction('records').objectStore('records').getAll();
    r.onsuccess = () => ok(r.result);
    r.onerror = () => error(r.error);
  });
}

export async function guardar(lista) {
  const db = await abrir();
  return new Promise((ok, error) => {
    const t = db.transaction('records', 'readwrite');
    lista.forEach(x => t.objectStore('records').put(x));
    t.oncomplete = () => ok();
    t.onerror = () => error(t.error);
  });
}

export const valido = x => x && typeof x.id === 'string' && typeof x.dificultad === 'string'
  && typeof x.forma === 'string' && Number.isFinite(x.tiempo) && Number.isFinite(x.movimientos);
