/* Guarda la app en el celular para que abra sin internet.
   Con internet trae la versión nueva; sin internet, o si la red tarda más de 4 segundos, usa la copia guardada.
   Solo toca sus propias copias (las que empiezan con «di-»): en el mismo sitio vive también Cuentas de la casa.
   Versión 3: también recibe los archivos que se comparten desde otras apps (Compartir → Diario),
   los deja en el cajón «entrada» de la base del Diario y abre la app para que elija en qué idea guardarlos.
   Versión 4: las imágenes de las ideas van a Jarvis como PDF con su nombre (cambia solo app.js).
   Versión 5: horario de diciembre, Animación a la lectura, lista de unidades y ocultar asignaturas (app.js y temarios.js).
   Versión 6: Anotar clase más corto y sin deberes ni resumen por WhatsApp (app.js e index.html).
   Versión 7: botón «＋ Tema nuevo» con su unidad dentro de Anotar clase (app.js e index.html). */
const VERSION = 'di-v7';
const ARCHIVOS = ['./', './index.html', './contenido.js?v=3', './temarios.js?v=4', './app.js?v=7', './manifest.webmanifest', './icono-192.png', './icono-512.png'];
// La misma base que usa app.js: si cambia la versión, hay que cambiarla en los dos archivos
const BD_NOMBRE = 'diario_ingles_fotos', BD_VERSION = 2;

function guardarTodo(){
  return caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, {cache: 'reload'}))));
}
self.addEventListener('install', e => {
  e.waitUntil(guardarTodo().then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(
    ks.filter(k => k.startsWith('di-') && k !== VERSION).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
// La página pide revisar la copia al abrir con internet: si falta algo, se vuelve a guardar
self.addEventListener('message', e => {
  if (e.data !== 'revisar') return;
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    const faltan = [];
    for (const u of ARCHIVOS) if (!(await c.match(u))) faltan.push(u);
    if (faltan.length) await c.addAll(faltan.map(u => new Request(u, {cache: 'reload'}))).catch(() => {});
  })());
});

// ---------- Archivos compartidos desde otras apps ----------
function abrirBD(){
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BD_NOMBRE, BD_VERSION);
    r.onupgradeneeded = () => { for (const s of ['fotos', 'docs', 'entrada']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
    r.onblocked = () => mal(new Error('La base está ocupada'));
  });
}
async function guardarEntrada(items){
  const db = await abrirBD();
  try {
    await new Promise((ok, mal) => {
      const t = db.transaction('entrada', 'readwrite'), s = t.objectStore('entrada');
      const base = 'e' + Date.now().toString(36);
      items.forEach((v, i) => s.put(v, base + '-' + i));
      t.oncomplete = ok; t.onerror = () => mal(t.error); t.onabort = () => mal(t.error);
    });
  } finally { db.close(); }
}
async function recibirCompartido(req){
  try {
    const fd = await req.formData();
    const items = [];
    for (const f of fd.getAll('archivos')) if (f && typeof f !== 'string' && f.size) items.push({nombre: f.name || 'archivo', tipo: f.type || '', blob: f, t: Date.now()});
    const titulo = String(fd.get('title') || ''), texto = String(fd.get('text') || ''), url = String(fd.get('url') || '');
    if (titulo || texto || url) items.push({titulo, texto, url, t: Date.now()});
    if (items.length) await guardarEntrada(items);
  } catch (err) {}
  return Response.redirect(new URL('./?recibido=1', self.registration.scope).href, 303);
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname === new URL('./recibir', self.registration.scope).pathname) {
    e.respondWith(recibirCompartido(e.request));
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const nav = e.request.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const clave = nav ? './index.html' : e.request;
    const red = fetch(nav ? url.origin + url.pathname : e.request.url, {cache: 'no-cache', credentials: 'same-origin'})
      .then(r => { if (r && r.ok) c.put(clave, r.clone()); return r; })
      .catch(() => null);
    e.waitUntil(red);
    const espera = new Promise(r => setTimeout(() => r(null), 4000));
    const r = await Promise.race([red, espera]);
    if (r && r.ok) return r;
    const guardado = await c.match(clave, {ignoreSearch: false});
    if (guardado) return guardado;
    return (await red) || new Response('Sin conexión', {status: 503});
  })());
});
