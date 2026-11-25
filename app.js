'use strict';
/* Diario de Inglés — avance por paralelo, temas con audio y pronunciación figurada.
   Todo se guarda en este celular: el texto en localStorage y las fotos en IndexedDB. */
const VERSION_APP = 1;
const CLAVE = 'diario_ingles_v1';
const C = CONTENIDO;
const COLORES = ['#2F6FDE','#D9731A','#1F9A5A','#9B4DCA','#C23B5A','#0F8B9A'];
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const DIAS_C = ['dom','lun','mar','mié','jue','vie','sáb'];
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MESES_C = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const HAY_VOZ = 'speechSynthesis' in window;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ahora = () => Date.now();
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:«»"“”'’]/g, ' ').replace(/\s+/g, ' ').trim();
const esperar = ms => new Promise(r => setTimeout(r, ms));

const IC = {
  parla:'<svg viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  atras:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  engr:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
  lapiz:'<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
  mic:'<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
  prev:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  next:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
  pausa:'<svg viewBox="0 0 24 24"><path d="M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z"/></svg>',
  lupa:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
};

// ---------- Fechas ----------
function iso(d){ return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
const hoyISO = () => iso(new Date());
function aFecha(s){ const [y,m,d] = String(s).split('-').map(Number); return new Date(y, (m||1)-1, d||1); }
function fCorta(s){ const d = aFecha(s); return DIAS_C[d.getDay()] + ' ' + d.getDate() + ' ' + MESES_C[d.getMonth()]; }
function fLarga(s){ const d = aFecha(s); return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
function haceDias(ms){ if(!ms) return null; return Math.floor((ahora() - ms) / 86400000); }
function minutos(hhmm){ const [h,m] = String(hhmm||'0:0').split(':').map(Number); return (h||0)*60 + (m||0); }

// ---------- Estado ----------
const pal = a => ({en:a[0], es:a[1], fig:a[2] || '', say:a[3] || ''});
function temasIniciales(){
  return C.temas.map((t, i) => ({id:t.id, icono:t.icono, es:t.es, en:t.en, yt:t.yt,
    vocab:t.vocab.map(pal), frases:t.frases.map(pal), video:'', notas:'', orden:i}));
}
function estadoInicial(){
  return {
    v:1,
    paralelos:['A','B','C'].map((l, i) => ({id:l, nombre:'7.º ' + l, color:COLORES[i], horario:[]})),
    temas:temasIniciales(),
    est:{}, clases:[],
    ajustes:{vel:0.9, pausa:3, veces:1, voz:'', tema:'auto'},
    ultCopia:0, creado:ahora(),
  };
}
let E;
function cargar(){
  try{ E = JSON.parse(localStorage.getItem(CLAVE)); }catch(e){ E = null; }
  if(!E || !Array.isArray(E.paralelos) || !Array.isArray(E.temas)) E = estadoInicial();
  const base = estadoInicial();
  E.est = E.est || {}; E.clases = E.clases || [];
  E.ajustes = Object.assign(base.ajustes, E.ajustes || {});
  for(const p of E.paralelos){ p.horario = p.horario || []; if(!E.est[p.id]) E.est[p.id] = {}; }
}
function guardar(){
  try{ localStorage.setItem(CLAVE, JSON.stringify(E)); return true; }
  catch(e){ toast('No se pudo guardar: la memoria del navegador está llena. Guarda una copia y borra fotos viejas.'); return false; }
}

// ---------- Consultas ----------
const parPorId = id => E.paralelos.find(p => p.id === id);
const temaPorId = id => E.temas.find(t => t.id === id);
const temasOrden = () => E.temas.slice().sort((a, b) => a.orden - b.orden);
const estDe = (par, tema) => (E.est[par] && E.est[par][tema]) || '';
const ordenClase = (a, b) => (b.fecha.localeCompare(a.fecha)) || (b.creado - a.creado);
function clasesDe(par){ return E.clases.filter(c => c.par === par).sort(ordenClase); }
function ultimoRegistro(par){ return clasesDe(par)[0] || null; }
function notaProxima(par){
  for(const c of clasesDe(par)){ if(c.proximo) return c.proximo; if(c.tipo === 'clase') return ''; }
  return '';
}
function ultimaClase(par){ return clasesDe(par).find(c => c.tipo === 'clase') || null; }
function temaActual(par){
  const enCurso = E.temas.filter(t => estDe(par, t.id) === 'curso');
  if(!enCurso.length) return null;
  for(const c of clasesDe(par)) if(c.temaId && enCurso.some(t => t.id === c.temaId)) return temaPorId(c.temaId);
  return enCurso.sort((a, b) => a.orden - b.orden)[0];
}
function siguienteTema(par){ return temasOrden().find(t => !estDe(par, t.id)) || null; }
function temaSugerido(par){ const t = temaActual(par) || siguienteTema(par); return t ? t.id : ''; }
function deberPendiente(par, excepto){
  const c = clasesDe(par).find(x => x.deber && x.id !== excepto);
  return c && !c.deberRev ? c : null;
}
function clasesConTema(par, tema){ return E.clases.filter(c => c.par === par && c.temaId === tema && c.tipo === 'clase').length; }
function listos(par){ return E.temas.filter(t => estDe(par, t.id) === 'listo').length; }
function nombrePar(id){ const p = parPorId(id); return p ? p.nombre : id; }
function badge(id, sm){ const p = parPorId(id); return `<span class="badge${sm?' sm':''}" style="background:${p?p.color:'#888'}">${esc(p ? (sm ? p.id : p.nombre) : id)}</span>`; }
function textoEst(s){ return s === 'listo' ? 'terminado' : s === 'curso' ? 'en curso' : 'sin empezar'; }

// Horario de hoy: [{par, hora, estado:'ahora'|'siguiente'|'pasada'|''}]
function horarioHoy(){
  const d = new Date(), dia = d.getDay(), m = d.getHours()*60 + d.getMinutes();
  const lista = [];
  for(const p of E.paralelos) for(const h of p.horario) if(h.dia === dia) lista.push({par:p.id, hora:h.hora});
  lista.sort((a, b) => minutos(a.hora) - minutos(b.hora));
  let sigMarcada = false;
  for(const x of lista){
    const ini = minutos(x.hora);
    if(m >= ini - 10 && m < ini + 45) x.estado = 'ahora';
    else if(m >= ini + 45) x.estado = 'pasada';
    else if(!sigMarcada){ x.estado = 'siguiente'; sigMarcada = true; }
    else x.estado = '';
  }
  return lista;
}
function parDelMomento(){
  const m = new Date().getHours()*60 + new Date().getMinutes();
  const hoy = horarioHoy().filter(x => minutos(x.hora) <= m + 10);
  return hoy.length ? hoy[hoy.length-1].par : null;
}

// ---------- Fotos (IndexedDB) ----------
const FDB = {
  _db:null,
  abrir(){
    if(this._db) return Promise.resolve(this._db);
    return new Promise((ok, mal) => {
      const r = indexedDB.open('diario_ingles_fotos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fotos');
      r.onsuccess = () => { this._db = r.result; ok(r.result); };
      r.onerror = () => mal(r.error);
    });
  },
  async tx(modo, fn){
    const db = await this.abrir();
    return new Promise((ok, mal) => {
      const t = db.transaction('fotos', modo), req = fn(t.objectStore('fotos'));
      t.oncomplete = () => ok(req ? req.result : undefined);
      t.onerror = () => mal(t.error); t.onabort = () => mal(t.error);
    });
  },
  put(id, blob){ return this.tx('readwrite', s => s.put(blob, id)); },
  get(id){ return this.tx('readonly', s => s.get(id)); },
  del(id){ return this.tx('readwrite', s => s.delete(id)); },
  claves(){ return this.tx('readonly', s => s.getAllKeys()); },
  vaciar(){ return this.tx('readwrite', s => s.clear()); },
};
const URLS = {};
async function urlFoto(id){
  if(URLS[id]) return URLS[id];
  const b = await FDB.get(id).catch(() => null);
  if(!b) return null;
  URLS[id] = URL.createObjectURL(b); return URLS[id];
}
function cargarFotos(raiz){
  $$('img[data-foto]', raiz).forEach(async img => { const u = await urlFoto(img.dataset.foto); if(u) img.src = u; else img.alt = 'Foto no encontrada'; });
}
async function comprimir(file){
  try{
    const bmp = await createImageBitmap(file, {imageOrientation:'from-image'});
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    return await new Promise(r => cv.toBlob(b => r(b || file), 'image/jpeg', 0.78));
  }catch(e){ return file; }
}
async function limpiarFotos(ids){
  const usadas = new Set(E.clases.flatMap(c => c.fotos || []));
  for(const id of ids) if(!usadas.has(id)){ await FDB.del(id).catch(() => {}); if(URLS[id]){ URL.revokeObjectURL(URLS[id]); delete URLS[id]; } }
}

// ---------- Voz ----------
const VOZ = {lista:[], elegida:null, cargada:!HAY_VOZ};
function cargarVoces(){
  if(!HAY_VOZ) return;
  const vs = speechSynthesis.getVoices();
  if(!vs.length) return;
  VOZ.cargada = true;
  VOZ.lista = vs.filter(v => /^en([-_]|$)/i.test(v.lang));
  elegirVoz();
}
function elegirVoz(){
  const pref = E.ajustes.voz;
  VOZ.elegida = VOZ.lista.find(v => v.voiceURI === pref)
    || VOZ.lista.find(v => /en[-_]US/i.test(v.lang) && /google/i.test(v.name))
    || VOZ.lista.find(v => /en[-_]US/i.test(v.lang))
    || VOZ.lista[0] || null;
}
if(HAY_VOZ){
  cargarVoces();
  speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', () => { const antes = VOZ.lista.length; cargarVoces(); if(!antes && U.tab === 'inicio' && !pila.length) render(); })
    : (speechSynthesis.onvoiceschanged = cargarVoces);
  setTimeout(() => { if(!VOZ.cargada){ VOZ.cargada = true; if(U.tab === 'inicio' && !pila.length) render(); } }, 2500);
}
function hablar(txt, op = {}){
  if(!HAY_VOZ){ toast('Este navegador no tiene voz. Usa Chrome.'); if(op.fin) op.fin(); return; }
  try{ speechSynthesis.cancel(); }catch(e){}
  const u = new SpeechSynthesisUtterance(txt);
  u.lang = VOZ.elegida ? VOZ.elegida.lang : 'en-US';
  if(VOZ.elegida) u.voice = VOZ.elegida;
  u.rate = op.vel || E.ajustes.vel;
  if(op.fin){ u.onend = op.fin; u.onerror = op.fin; }
  speechSynthesis.speak(u);
}
// Dice un texto y espera a que termine (con tiempo máximo, porque en algunos Android no avisa el final)
function decir(txt, vel){
  return new Promise(res => {
    let listo = false; const fin = () => { if(!listo){ listo = true; res(); } };
    hablar(txt, {vel, fin});
    setTimeout(fin, Math.max(2200, txt.length * 150 / (vel || E.ajustes.vel)) + 1200);
  });
}

// Bloqueo de pantalla encendida mientras se usa el modo clase
let WL = null;
async function pedirPantalla(){ try{ if(navigator.wakeLock) WL = await navigator.wakeLock.request('screen'); }catch(e){} }
function soltarPantalla(){ try{ if(WL) WL.release(); }catch(e){} WL = null; }
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && $('.modo')) pedirPantalla(); });

// ---------- Capas (hojas, diálogos) con botón Atrás de Android ----------
const pila = [];
function abrirCapa(html, op = {}){
  const d = document.createElement('div');
  d.className = op.cls || 'hoja';
  d.innerHTML = html;
  $('#capas').appendChild(d);
  pila.push({el:d, alCerrar:op.alCerrar});
  history.pushState({capa:pila.length}, '');
  document.body.classList.add('bloqueo');
  return d;
}
function cerrarCapa(desdeAtras){
  const c = pila.pop();
  if(!c) return;
  try{ c.alCerrar && c.alCerrar(); }catch(e){}
  c.el.remove();
  if(!pila.length) document.body.classList.remove('bloqueo');
  if(!desdeAtras) history.back();
}
window.addEventListener('popstate', e => {
  const prof = (e.state && e.state.capa) || 0;
  while(pila.length > prof) cerrarCapa(true);
});
function cabecera(titulo, extra = ''){
  return `<header class="hoja-cab"><button class="icon-btn" data-act="cerrar" aria-label="Cerrar">${IC.x}</button><h2>${titulo}</h2>${extra}</header>`;
}
function confirmar(titulo, texto, ok = 'Sí', peligro = false){
  return new Promise(res => {
    let r = false;
    const d = abrirCapa(`<div class="dlg" role="dialog" aria-modal="true"><h3>${esc(titulo)}</h3><p>${texto}</p>
      <div class="fila"><button class="btn ghost" data-r="0">Cancelar</button><button class="btn ${peligro?'danger':''}" data-r="1">${esc(ok)}</button></div></div>`,
      {cls:'dlg-fondo', alCerrar:() => res(r)});
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if(b){ r = b.dataset.r === '1'; cerrarCapa(); }
      else if(e.target === d){ cerrarCapa(); }
    });
  });
}
let tToast;
function toast(msg){
  let t = $('#toast');
  if(!t){ t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false;
  clearTimeout(tToast); tToast = setTimeout(() => { t.hidden = true; }, 3400);
}

// ---------- Vistas principales ----------
const U = {tab:'inicio', avVista:'mapa', diarioPar:'todos', q:''};

function render(){
  const app = $('#app');
  app.innerHTML = U.tab === 'inicio' ? vInicio() : U.tab === 'avance' ? vAvance() : U.tab === 'temas' ? vTemas() : vFrases();
  $$('.nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === U.tab));
  $('#fab').hidden = !(U.tab === 'inicio' || U.tab === 'avance');
  cargarFotos(app);
}

function vInicio(){
  let h = `<div class="top"><div><h1>Diario de Inglés</h1><div class="sub">${esc(fLarga(hoyISO()))}</div></div>
    <button class="icon-btn" data-act="ajustes" aria-label="Ajustes">${IC.engr}</button></div>`;

  const dc = haceDias(E.ultCopia);
  if(E.clases.length >= 3 && (dc === null || dc >= 7))
    h += `<div class="aviso warn"><div>💾 ${dc === null ? 'Aún no guardas una copia de tu diario.' : 'Tu última copia es de hace ' + dc + ' días.'} Si se borran los datos del navegador, la copia es lo que te salva.</div>
      <div class="fila"><button class="btn sm" data-act="copia" data-fotos="1">Guardar copia ahora</button></div></div>`;

  if(HAY_VOZ && VOZ.cargada && !VOZ.lista.length)
    h += `<div class="aviso warn"><div>🔇 Tu celular no tiene una voz en inglés, así que los botones 🔊 no van a sonar bien. En los Ajustes del celular busca «Salida de texto a voz» e instala el idioma <b>Inglés (Estados Unidos)</b>.</div></div>`;

  const hh = horarioHoy();
  const algunHorario = E.paralelos.some(p => p.horario.length);
  if(hh.length){
    h += `<section class="card"><h3>Hoy te toca</h3><div class="hoy-lista">` + hh.map(x =>
      `<div class="hoy-item ${x.estado==='pasada'?'pasada':''}"><span class="hora num">${esc(x.hora)}</span>${badge(x.par)}
        ${x.estado==='ahora' ? '<span class="tag">Ahora</span>' : x.estado==='siguiente' ? '<span class="tag" style="background:var(--muted)">Siguiente</span>' : ''}</div>`).join('') + `</div></section>`;
  } else if(!algunHorario){
    h += `<div class="aviso"><div>🕒 Agrega tu horario de Inglés y la app te dirá qué paralelo te toca y lo dejará elegido al anotar.</div>
      <div class="fila"><button class="btn sm soft" data-act="ajustes">Agregar horario</button></div></div>`;
  }

  // Aviso de paralelos desparejos
  if(E.paralelos.length > 1 && E.clases.length){
    const cuenta = E.paralelos.map(p => ({p, n:listos(p.id)})).sort((a, b) => b.n - a.n);
    const dif = cuenta[0].n - cuenta[cuenta.length-1].n;
    if(dif >= 1){
      const atras = cuenta.filter(x => x.n === cuenta[cuenta.length-1].n).map(x => x.p.nombre).join(' y ');
      h += `<div class="aviso"><div>⚖️ <b>${esc(atras)}</b> ${atras.includes(' y ')?'van':'va'} ${dif} ${dif===1?'tema':'temas'} detrás de <b>${esc(cuenta[0].p.nombre)}</b>. Míralo en Avance → Mapa de temas.</div></div>`;
    }
  }

  for(const p of E.paralelos) h += tarjetaPar(p);
  return h;
}

function tarjetaPar(p){
  const ult = ultimoRegistro(p.id), ultC = ultimaClase(p.id);
  const act = temaActual(p.id), sig = siguienteTema(p.id);
  const tot = E.temas.length, ls = listos(p.id), nCl = E.clases.filter(c => c.par === p.id && c.tipo === 'clase').length;
  const pend = deberPendiente(p.id);
  let tema;
  if(act) tema = `<div class="par-tema"><span class="ico">${esc(act.icono)}</span><div><b>${esc(act.es)}</b><span>En curso · ${clasesConTema(p.id, act.id)} ${clasesConTema(p.id, act.id)===1?'clase':'clases'}</span></div></div>`;
  else if(sig) tema = `<div class="par-tema"><span class="ico">${esc(sig.icono)}</span><div><b>Próximo tema: ${esc(sig.es)}</b><span>Todavía no empieza</span></div></div>`;
  else tema = `<div class="par-tema"><span class="ico">🎉</span><div><b>Terminó todos los temas</b></div></div>`;
  const temaBtn = act || sig;
  return `<section class="par">
    <div class="par-head">${badge(p.id)}<div class="ult">${ult ? 'Última clase<br><b>' + esc(fCorta((ultC || ult).fecha)) + '</b>' : 'Sin clases<br>anotadas'}</div></div>
    <div class="par-body">${tema}
      ${notaProxima(p.id) ? `<div class="nota"><b>Para la próxima:</b> ${esc(notaProxima(p.id))}</div>` : ''}
      ${pend ? `<div class="nota deber"><b>Deber por revisar:</b> ${esc(pend.deber)} <span class="muted">(${esc(fCorta(pend.fecha))})</span></div>` : ''}
      <div class="barra"><i style="width:${tot ? Math.round(ls/tot*100) : 0}%;background:${p.color}"></i></div>
      <div class="par-pie"><span>${ls} de ${tot} temas terminados</span><span>${nCl} ${nCl===1?'clase':'clases'}</span></div>
    </div>
    <div class="par-acc">
      <button data-act="anotar" data-par="${p.id}">Anotar clase</button>
      ${temaBtn ? `<button data-act="abrirTema" data-id="${temaBtn.id}">Ver tema</button>` : ''}
      <button data-act="verDiario" data-par="${p.id}">Diario</button>
    </div></section>`;
}

function vAvance(){
  let h = `<div class="top"><div><h1>Avance</h1><div class="sub">Qué temas dio cada paralelo y cada clase anotada</div></div></div>
    <div class="seg" role="tablist"><button class="${U.avVista==='mapa'?'on':''}" data-act="avVista" data-v="mapa">Mapa de temas</button><button class="${U.avVista==='diario'?'on':''}" data-act="avVista" data-v="diario">Diario de clases</button></div>`;
  if(U.avVista === 'mapa'){
    const cols = `grid-template-columns:1fr repeat(${E.paralelos.length}, 54px)`;
    h += `<div class="mapa"><div class="mapa-fila cab" style="${cols}"><span style="padding-left:12px">Tema</span>${E.paralelos.map(p => `<span class="celda" style="border-left:none">${badge(p.id, true)}</span>`).join('')}</div>`;
    for(const t of temasOrden()){
      h += `<div class="mapa-fila" style="${cols}"><button class="mapa-tema" data-act="abrirTema" data-id="${t.id}"><span class="ico">${esc(t.icono)}</span><span class="n">${esc(t.es)}</span></button>` +
        E.paralelos.map(p => { const s = estDe(p.id, t.id); return `<button class="celda" data-act="ciclo" data-par="${p.id}" data-tema="${t.id}" aria-label="${esc(p.nombre)}: ${textoEst(s)}"><span class="est ${s}" style="color:${p.color}"></span></button>`; }).join('') + `</div>`;
    }
    h += `</div><div class="leyenda"><span><span class="est"></span>Sin empezar</span><span><span class="est curso"></span>En curso</span><span><span class="est listo"></span>Terminado</span></div>
      <div class="peq muted">Se marca solo al anotar clases. Si necesitas corregir, toca el círculo para cambiarlo.</div>
      <button class="btn ghost full" data-act="resumen">📤 Enviar resumen del avance</button>`;
  } else {
    h += `<div class="chips"><button class="chip ${U.diarioPar==='todos'?'on':''}" data-act="diarioPar" data-par="todos">Todos</button>` +
      E.paralelos.map(p => `<button class="chip par-chip ${U.diarioPar===p.id?'on':''}" data-act="diarioPar" data-par="${p.id}"><span class="pt" style="background:${p.color}"></span>${esc(p.nombre)}</button>`).join('') + `</div>`;
    const lista = E.clases.filter(c => U.diarioPar === 'todos' || c.par === U.diarioPar).sort(ordenClase);
    if(!lista.length) h += `<div class="vacio">Todavía no hay clases anotadas${U.diarioPar!=='todos' ? ' en ' + esc(nombrePar(U.diarioPar)) : ''}.<br>Toca <b>＋ Anotar clase</b> al terminar cada clase.</div>`;
    let mes = '';
    for(const c of lista){
      const m = c.fecha.slice(0, 7);
      if(m !== mes){ mes = m; const d = aFecha(c.fecha); h += `<div class="mes-tit">${MESES[d.getMonth()]} ${d.getFullYear()}</div>`; }
      h += registroHTML(c);
    }
  }
  return h;
}

function registroHTML(c){
  const t = c.temaId ? temaPorId(c.temaId) : null;
  const titulo = c.tipo === 'sin' ? `No hubo clase${c.motivo ? ' · ' + esc(c.motivo) : ''}` : t ? `${esc(t.icono)} ${esc(t.es)}` : (c.temaId ? '(tema borrado)' : 'Clase sin tema');
  const chips = (c.hicimos || []).map(x => `<span>${esc(x)}</span>`).join('');
  const extra = [c.deber ? `<span class="${c.deberRev?'ok':'d'}">${c.deberRev?'✓ ':''}Deber: ${esc(c.deber)}</span>` : '', (c.fotos||[]).length ? `<span>📷 ${c.fotos.length}</span>` : ''].join('');
  return `<button class="reg ${c.tipo==='sin'?'sin':''}" data-act="editarClase" data-id="${c.id}">
    <div class="reg-cab">${badge(c.par, true)}<span class="f">${esc(fCorta(c.fecha))}</span></div>
    <div class="t">${titulo}</div>
    ${chips ? `<div class="mini-chips">${chips}</div>` : ''}
    ${c.resumen ? `<div class="r">${esc(c.resumen)}</div>` : ''}
    ${c.proximo ? `<div class="r"><b>Próxima:</b> ${esc(c.proximo)}</div>` : ''}
    ${extra ? `<div class="mini-chips">${extra}</div>` : ''}</button>`;
}

function vTemas(){
  let h = `<div class="top"><div><h1>Temas</h1><div class="sub">Vocabulario con audio y pronunciación para cada clase</div></div></div>`;
  for(const t of temasOrden()){
    h += `<button class="tema-item" data-act="abrirTema" data-id="${t.id}"><span class="ico">${esc(t.icono)}</span>
      <span class="tx"><b>${esc(t.es)}</b><span class="en">${esc(t.en)} · ${t.vocab.length} palabras</span></span>
      <span class="dots">${E.paralelos.map(p => `<span class="est ${estDe(p.id, t.id)}" style="color:${p.color}" title="${esc(p.nombre)}"></span>`).join('')}</span></button>`;
  }
  h += `<button class="btn ghost full" data-act="editarTema">＋ Agregar un tema propio</button>
    <div class="peq muted" style="text-align:center">Los temas vienen como ruta sugerida. Puedes editarlos, cambiarles el orden o agregar los tuyos.</div>`;
  return h;
}

function palabraHTML(p, origen){
  return `<div class="palabra"><div class="txt">${origen ? `<div class="origen">${esc(origen)}</div>` : ''}<div class="en">${esc(p.en)}</div>${p.fig ? `<div class="fig">${esc(p.fig)}</div>` : ''}<div class="es">${esc(p.es)}</div></div>
    <button class="parla" data-act="hablar" data-t="${esc(p.say || p.en)}" aria-label="Escuchar ${esc(p.en)}">${IC.parla}</button></div>`;
}

function vFrases(){
  let h = `<div class="top"><div><h1>Frases del aula</h1><div class="sub">Lo que dices en clase, con audio</div></div></div>
    <label class="buscar">${IC.lupa}<input type="search" id="qBuscar" placeholder="¿Cómo se dice…? (español o inglés)" value="${esc(U.q)}" autocomplete="off"></label>
    <div id="resBuscar">${resultadosBusqueda()}</div>`;
  return h;
}
function resultadosBusqueda(){
  const q = norm(U.q);
  if(!q){
    let h = C.aula.map((g, i) => `<details class="plega" ${i===0?'open':''}><summary>${g.icono} ${esc(g.grupo)}</summary><div class="dentro">${g.items.map(a => palabraHTML(pal(a))).join('')}</div></details>`).join('');
    h += `<details class="plega"><summary>📖 Cómo leer la pronunciación</summary><div class="dentro">` +
      C.guiaPron.map(g => `<div class="paso"><span class="e" style="font-weight:800;color:var(--accent)">${esc(g[0])}</span><span>${esc(g[1])}</span></div>`).join('') +
      `<div class="paso"><span class="e">🔊</span><span><b>Lo más seguro es el audio.</b> La pronunciación escrita es aproximada.</span></div></div></details>`;
    return `<div style="display:flex;flex-direction:column;gap:10px">${h}</div>`;
  }
  const res = [];
  for(const g of C.aula) for(const a of g.items){ const p = pal(a); if(norm(p.en).includes(q) || norm(p.es).includes(q)) res.push([p, 'Aula · ' + g.grupo]); }
  for(const t of temasOrden()) for(const p of t.vocab.concat(t.frases)) if(norm(p.en).includes(q) || norm(p.es).includes(q)) res.push([p, t.icono + ' ' + t.es]);
  if(!res.length){
    const enc = encodeURIComponent(U.q.trim());
    return `<div class="card"><div>No está en la app. Con internet puedes buscarlo en el traductor:</div>
      <div class="chips"><a class="btn sm soft" href="https://translate.google.com/?sl=es&tl=en&text=${enc}&op=translate" target="_blank" rel="noopener">Español → Inglés</a>
      <a class="btn sm ghost" href="https://translate.google.com/?sl=en&tl=es&text=${enc}&op=translate" target="_blank" rel="noopener">Inglés → Español</a></div>
      <div class="peq muted">Si la palabra te sirve, agrégala a un tema (Temas → el tema → ✎ Editar).</div></div>`;
  }
  return `<div class="card" style="gap:0"><div class="peq muted" style="padding-bottom:4px">${res.length} ${res.length===1?'resultado':'resultados'}</div>${res.slice(0, 60).map(r => palabraHTML(r[0], r[1])).join('')}</div>`;
}

// ---------- Tema ----------
function abrirTema(id){
  const t = temaPorId(id); if(!t) return;
  const d = abrirCapa('', {alCerrar:() => { try{ speechSynthesis.cancel(); }catch(e){} }});
  d.dataset.tema = id;
  pintarTema(d);
}
function pintarTema(d){
  const t = temaPorId(d.dataset.tema); if(!t){ cerrarCapa(); return; }
  const estados = E.paralelos.map(p => `<span class="chip par-chip" style="pointer-events:none"><span class="pt" style="background:${p.color}"></span>${esc(p.nombre)}: ${textoEst(estDe(p.id, t.id))}</span>`).join('');
  const usadas = E.clases.filter(c => c.temaId === t.id && c.tipo === 'clase').sort(ordenClase);
  d.innerHTML = cabecera(`${esc(t.icono)} ${esc(t.es)}`, `<button class="icon-btn" data-act="editarTema" data-id="${t.id}" aria-label="Editar tema">${IC.lapiz}</button>`) +
  `<div class="hoja-cuerpo"><div class="hoja-in">
    <div class="muted" style="font-weight:700">${esc(t.en)}</div>
    <div class="chips">${estados}</div>
    <div class="acciones3">
      <button class="btn" data-act="repetir" data-id="${t.id}"><span class="e">🔁</span>Escuchar y repetir</button>
      <button class="btn soft" data-act="practicar" data-id="${t.id}"><span class="e">🃏</span>Practicar yo</button>
      <button class="btn soft" data-act="video" data-id="${t.id}"><span class="e">📺</span>Buscar video</button>
    </div>
    <details class="plega"><summary>💡 Idea de clase (paso a paso)</summary><div class="dentro">${C.guiaClase.map(g => `<div class="paso"><span class="e">${g[0]}</span><span><b>${esc(g[1])}</b>${esc(g[2])}</span></div>`).join('')}</div></details>
    <section class="card" style="gap:0"><h3 style="margin-bottom:6px">Vocabulario (${t.vocab.length})</h3>${t.vocab.length ? t.vocab.map(p => palabraHTML(p)).join('') : '<div class="muted peq">Sin palabras. Toca ✎ para agregar.</div>'}</section>
    ${t.frases.length ? `<section class="card" style="gap:0"><h3 style="margin-bottom:6px">Frases modelo</h3>${t.frases.map(p => palabraHTML(p)).join('')}</section>` : ''}
    <section class="card"><h3>Mi video</h3>
      ${t.video ? `<a class="btn soft" href="${esc(t.video)}" target="_blank" rel="noopener">▶ Abrir mi video</a>` : ''}
      <div class="campo"><input type="url" id="tVideo" placeholder="Pega aquí el enlace del video que usas" value="${esc(t.video)}"></div>
      <button class="btn sm ghost" data-act="guardarVideo" data-id="${t.id}">Guardar enlace</button></section>
    <section class="card"><h3>Mis notas del tema</h3>
      <div class="campo con-mic"><textarea id="tNotas" placeholder="Qué funcionó, qué costó, ideas para la próxima vez…">${esc(t.notas)}</textarea>${micBtn('tNotas')}</div>
      <div class="peq muted">Se guarda solo.</div></section>
    <section class="card"><h3>Clases donde lo diste</h3>
      ${usadas.length ? `<div class="chips">${usadas.map(c => `<button class="chip par-chip" data-act="editarClase" data-id="${c.id}"><span class="pt" style="background:${parPorId(c.par)?.color||'#888'}"></span>${esc(parPorId(c.par)?.id||c.par)} · ${esc(fCorta(c.fecha))}</button>`).join('')}</div>` : '<div class="muted peq">Todavía no lo anotas en ninguna clase.</div>'}</section>
  </div></div>`;
  const notas = $('#tNotas', d);
  let tN;
  notas.addEventListener('input', () => { clearTimeout(tN); tN = setTimeout(() => { t.notas = notas.value; guardar(); }, 500); });
  notas.addEventListener('blur', () => { t.notas = notas.value; guardar(); });
}

// ---------- Escuchar y repetir ----------
let R = null;
function abrirRepetir(id){
  const t = temaPorId(id); if(!t) return;
  const cual = t.vocab.length ? 'vocab' : 'frases';
  if(!t[cual].length){ toast('Este tema no tiene palabras todavía'); return; }
  R = {t, cual, i:0, play:false, token:0, fin:false, lento:false};
  const d = abrirCapa('', {cls:'modo', alCerrar:() => { R.play = false; R.token++; try{ speechSynthesis.cancel(); }catch(e){} soltarPantalla(); R = null; }});
  pedirPantalla();
  pintarRepetir(d);
}
function pintarRepetir(d = $('.modo')){
  if(!R || !d) return;
  const items = R.t[R.cual], it = items[R.i];
  d.innerHTML = cabecera(`🔁 ${esc(R.t.es)}`) +
    `<div class="modo-cuerpo">
      ${R.t.vocab.length && R.t.frases.length ? `<div class="seg" style="width:min(100%,360px)"><button class="${R.cual==='vocab'?'on':''}" data-act="rCual" data-v="vocab">Palabras</button><button class="${R.cual==='frases'?'on':''}" data-act="rCual" data-v="frases">Frases</button></div>` : ''}
      <div class="cont num">${R.i + 1} de ${items.length}</div>
      <button class="grande" data-act="rDecir">${esc(it.en)}</button>
      ${it.fig ? `<div class="fig">${esc(it.fig)}</div>` : ''}
      <div class="es">${esc(it.es)}</div>
      <div class="estado" id="rEstado">${R.fin ? '✅ ¡Terminamos! Toca ▶ para empezar otra vez' : R.play ? '' : 'Toca ▶ y el celular dirá cada palabra con una pausa para que repitan'}</div>
    </div>
    <div class="modo-ctrl"><div class="in">
      <div class="ctrl-fila">
        <button class="redondo" data-act="rMover" data-d="-1" aria-label="Anterior">${IC.prev}</button>
        <button class="redondo grande" data-act="rPlay" aria-label="${R.play?'Pausar':'Empezar'}">${R.play ? IC.pausa : IC.play}</button>
        <button class="redondo" data-act="rMover" data-d="1" aria-label="Siguiente">${IC.next}</button>
      </div>
      <div class="ajuste-fila">
        ${[2,3,5].map(s => `<button class="chip ${E.ajustes.pausa===s?'on':''}" data-act="rPausa" data-s="${s}">Pausa ${s} s</button>`).join('')}
      </div>
      <div class="ajuste-fila">
        <button class="chip ${E.ajustes.veces===2?'on':''}" data-act="rVeces">Decir 2 veces</button>
        <button class="chip ${R.lento?'on':''}" data-act="rLento">🐢 Despacio</button>
      </div>
    </div></div>`;
}
function rEstado(txt){ const e = $('#rEstado'); if(e) e.textContent = txt; }
async function rCiclo(){
  const tk = ++R.token;
  const vivo = () => R && R.play && tk === R.token;
  while(vivo()){
    const items = R.t[R.cual], it = items[R.i];
    for(let v = 0; v < E.ajustes.veces; v++){
      rEstado('🔊 Escuchen…');
      await decir(it.say || it.en, R.lento ? 0.6 : E.ajustes.vel);
      if(!vivo()) return;
      rEstado('🗣️ ¡Repitan!');
      await esperar(E.ajustes.pausa * 1000 + (it.en.length > 14 ? 1500 : 0));
      if(!vivo()) return;
    }
    if(R.i < items.length - 1){ R.i++; pintarRepetir(); }
    else { R.play = false; R.fin = true; pintarRepetir(); return; }
  }
}

// ---------- Practicar yo (tarjetas) ----------
let P = null;
function abrirPracticar(id){
  const t = temaPorId(id); if(!t) return;
  const items = t.vocab.concat(t.frases);
  if(!items.length){ toast('Este tema no tiene palabras todavía'); return; }
  const cola = items.map((x, i) => i).sort(() => Math.random() - .5);
  P = {t, items, cola, ver:false, primera:0, fallo:new Set(), total:items.length};
  const d = abrirCapa('', {cls:'modo', alCerrar:() => { try{ speechSynthesis.cancel(); }catch(e){} P = null; }});
  pintarPracticar(d);
}
function pintarPracticar(d = $('.modo')){
  if(!P || !d) return;
  if(!P.cola.length){
    d.innerHTML = cabecera(`🃏 ${esc(P.t.es)}`) + `<div class="modo-cuerpo"><div style="font-size:3.4rem">🎉</div>
      <div class="grande" style="font-size:2rem">¡Listo!</div>
      <div class="es">Te supiste <b>${P.primera} de ${P.total}</b> a la primera.</div>
      <div class="ctrl-fila" style="margin-top:12px"><button class="btn" data-act="practicar" data-id="${P.t.id}" data-otra="1">Otra vez</button><button class="btn ghost" data-act="cerrar">Cerrar</button></div></div>`;
    return;
  }
  const it = P.items[P.cola[0]];
  d.innerHTML = cabecera(`🃏 ${esc(P.t.es)}`) +
    `<div class="modo-cuerpo">
      <div class="cont num">Faltan ${P.cola.length} · sabidas a la primera: ${P.primera}</div>
      <div class="muted" style="font-weight:700">¿Cómo se dice en inglés?</div>
      <div class="grande" style="font-size:clamp(1.8rem,9vw,3.4rem)">${esc(it.es)}</div>
      ${P.ver ? `<button class="grande" data-act="pDecir" style="color:var(--accent)">${esc(it.en)}</button>${it.fig ? `<div class="fig">${esc(it.fig)}</div>` : ''}`
        : `<button class="oculto-tarjeta" data-act="pVer">Piénsalo y toca aquí para ver la respuesta</button>`}
    </div>
    <div class="modo-ctrl"><div class="in">${P.ver
      ? `<div class="ctrl-fila"><button class="btn ghost" style="flex:1" data-act="pResp" data-ok="0">↻ Repasar otra vez</button><button class="btn" style="flex:1" data-act="pResp" data-ok="1">✓ Ya la sé</button></div>`
      : `<div class="peq muted" style="text-align:center">Di la palabra en voz alta antes de ver la respuesta.</div>`}</div></div>`;
}

// ---------- Anotar / editar clase ----------
let F = null;
function abrirForm(id, parPre){
  const c = id ? E.clases.find(x => x.id === id) : null;
  if(id && !c) return;
  if(c){
    F = {id:c.id, pars:[c.par], fecha:c.fecha, tipo:c.tipo, motivo:c.motivo || '', temaId:c.temaId || '', terminado:estDe(c.par, c.temaId) === 'listo',
      hicimos:(c.hicimos || []).slice(), resumen:c.resumen || '', deber:c.deber || '', proximo:c.proximo || '', fotos:(c.fotos || []).slice(),
      nuevas:[], quitadas:[], cerrar:{}, revisar:{}, temaManual:true};
  } else {
    const p = parPre || parDelMomento();
    F = {id:null, pars:p ? [p] : [], fecha:hoyISO(), tipo:'clase', motivo:'', temaId:p ? temaSugerido(p) : '', terminado:false,
      hicimos:[], resumen:'', deber:'', proximo:'', fotos:[], nuevas:[], quitadas:[], cerrar:{}, revisar:{}, temaManual:false};
  }
  const d = abrirCapa('', {alCerrar:() => {
    if(F && !F.guardado && F.nuevas.length) limpiarFotos(F.nuevas);
    if(REC) try{ REC.stop(); }catch(e){}
    F = null;
  }});
  d.innerHTML = cabecera(c ? 'Editar clase' : 'Anotar clase') + `<div class="hoja-cuerpo"><div class="hoja-in" id="fCuerpo"></div></div>
    <footer class="hoja-pie"><div class="in"><button class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn" data-act="guardarClase">Guardar</button></div></footer>`;
  pintarForm();
}
function leerForm(){
  if(!F) return;
  const v = s => { const e = document.getElementById(s); return e ? e.value : null; };
  const fe = v('fFecha'); if(fe !== null) F.fecha = fe;
  for(const [k, s] of [['resumen','fResumen'],['deber','fDeber'],['proximo','fProximo']]){ const x = v(s); if(x !== null) F[k] = x; }
  const tm = v('fTema'); if(tm !== null) F.temaId = tm;
  const tr = document.getElementById('fTerminado'); if(tr) F.terminado = tr.checked;
}
function pintarForm(){
  const cu = $('#fCuerpo'); if(!cu || !F) return;
  const scroll = cu.parentElement.scrollTop;
  const editando = !!F.id;
  const p0 = F.pars[0];
  let h = `<div class="campo"><span class="lbl">${editando ? 'Paralelo' : 'Paralelo · puedes elegir varios si diste lo mismo'}</span><div class="chips">` +
    E.paralelos.map(p => `<button class="chip par-chip ${F.pars.includes(p.id)?'on':''}" data-act="fPar" data-par="${p.id}"><span class="pt" style="background:${p.color}"></span>${esc(p.nombre)}</button>`).join('') + `</div></div>
    <div class="campo"><label for="fFecha">Fecha</label><input type="date" id="fFecha" value="${esc(F.fecha)}" max="${hoyISO()}"><span class="fecha-dia" id="fDia">${F.fecha ? esc(fLarga(F.fecha)) : ''}</span></div>
    <div class="seg"><button class="${F.tipo==='clase'?'on':''}" data-act="fTipo" data-v="clase">Hubo clase</button><button class="${F.tipo==='sin'?'on':''}" data-act="fTipo" data-v="sin">No hubo clase</button></div>`;

  if(F.tipo === 'sin'){
    h += `<div class="campo"><span class="lbl">¿Por qué?</span><div class="chips">${C.motivosSin.map(m => `<button class="chip ${F.motivo===m?'on':''}" data-act="fMotivo" data-v="${esc(m)}">${esc(m)}</button>`).join('')}</div></div>
      <div class="campo con-mic"><label for="fResumen">Detalle (opcional)</label><textarea id="fResumen" placeholder="Ej.: Hubo minuto cívico y no alcanzó el tiempo.">${esc(F.resumen)}</textarea>${micBtn('fResumen', 32)}</div>`;
  } else {
    const opc = temasOrden().map(t => { const s = p0 ? estDe(p0, t.id) : ''; return `<option value="${t.id}" ${F.temaId===t.id?'selected':''}>${esc(t.icono)} ${esc(t.es)}${s ? ' — ' + textoEst(s) : ''}</option>`; }).join('');
    h += `<div class="campo"><label for="fTema">Tema</label><select id="fTema"><option value="">— Sin tema —</option>${opc}</select>
      ${F.temaId ? `<label class="check"><input type="checkbox" id="fTerminado" ${F.terminado?'checked':''}><span><b>Terminé este tema</b> ${F.pars.length > 1 ? 'en los paralelos elegidos' : ''}<br><span class="muted peq">Si aún falta, déjalo sin marcar: quedará «en curso».</span></span></label>` : ''}</div>`;
    // Temas en curso distintos al elegido: ofrecer darlos por terminados
    if(!editando && F.temaId){
      const otros = [];
      for(const par of F.pars){ const a = temaActual(par); if(a && a.id !== F.temaId) otros.push([par, a]); }
      if(otros.length) h += otros.map(([par, a]) => `<label class="check"><input type="checkbox" data-act="fCerrar" data-k="${par}|${a.id}" ${F.cerrar[par + '|' + a.id] ? 'checked' : ''}><span>En <b>${esc(nombrePar(par))}</b> sigue «en curso»: ${esc(a.icono)} ${esc(a.es)}. <b>Darlo por terminado</b></span></label>`).join('');
    }
    h += `<div class="campo"><span class="lbl">¿Qué hicimos?</span><div class="chips">${C.hicimos.map(x => `<button class="chip ${F.hicimos.includes(x)?'on':''}" data-act="fHice" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
      <div class="campo con-mic"><label for="fResumen">Resumen de la clase</label><textarea id="fResumen" placeholder="Ej.: Vimos el video de los colores, practicamos 6 colores y los copiaron con dibujo.">${esc(F.resumen)}</textarea>${micBtn('fResumen', 32)}</div>`;
    // Deber anterior por revisar
    for(const par of F.pars){
      const dp = deberPendiente(par, F.id);
      if(dp) h += `<label class="check warn"><input type="checkbox" data-act="fRevisar" data-id="${dp.id}" ${F.revisar[dp.id]?'checked':''}><span><b>${esc(nombrePar(par))}</b> tenía deber del ${esc(fCorta(dp.fecha))}: «${esc(dp.deber)}». <b>Ya lo revisé</b></span></label>`;
    }
    h += `<div class="campo con-mic"><label for="fDeber">Deber que envié (opcional)</label><input type="text" id="fDeber" value="${esc(F.deber)}" placeholder="Ej.: Dibujar y escribir 5 colores">${micBtn('fDeber', 32)}</div>`;
  }
  h += `<div class="campo con-mic"><label for="fProximo">Para la próxima clase (opcional)</label><input type="text" id="fProximo" value="${esc(F.proximo)}" placeholder="Ej.: Terminar la canción y revisar el deber">${micBtn('fProximo', 32)}</div>
    <div class="campo"><span class="lbl">Fotos del pizarrón o del trabajo (opcional)</span><div class="fotos">` +
    F.fotos.map(id => `<span class="foto"><img data-foto="${id}" alt="Foto" data-act="verFoto" data-id="${id}"><button class="x" data-act="fQuitarFoto" data-id="${id}" aria-label="Quitar foto">✕</button></span>`).join('') +
    `<button class="foto-add" data-act="fFoto" data-src="camara"><span>📷</span>Tomar foto</button><button class="foto-add" data-act="fFoto" data-src="galeria"><span>🖼️</span>De la galería</button></div>
    <span class="ayuda">Las fotos se quedan solo en este celular.</span></div>`;
  if(editando) h += `<button class="btn danger full" data-act="borrarClase" style="margin-top:6px">Eliminar este registro</button>`;
  cu.innerHTML = h;
  cu.parentElement.scrollTop = scroll;
  cargarFotos(cu);
  const fe = $('#fFecha');
  fe.addEventListener('change', () => { F.fecha = fe.value; $('#fDia').textContent = fe.value ? fLarga(fe.value) : ''; });
  const ft = $('#fTema');
  if(ft) ft.addEventListener('change', () => { leerForm(); F.temaManual = true; F.terminado = F.pars.length ? F.pars.every(p => estDe(p, F.temaId) === 'listo') : false; pintarForm(); });
}
function micBtn(campo, top){
  if(!SR) return '';
  return `<button type="button" class="mic" data-act="dictar" data-campo="${campo}" aria-label="Dictar con la voz" ${top ? `style="top:${top}px"` : ''}>${IC.mic}</button>`;
}
async function guardarClase(){
  leerForm();
  if(!F.pars.length){ toast('Elige el paralelo'); return; }
  if(!F.fecha){ toast('Elige la fecha'); return; }
  if(F.fecha > hoyISO()){ toast('La fecha no puede ser futura'); return; }
  const t = ahora();
  const base = {fecha:F.fecha, tipo:F.tipo, motivo:F.tipo === 'sin' ? F.motivo : '',
    temaId:F.tipo === 'clase' ? F.temaId : '', hicimos:F.tipo === 'clase' ? F.hicimos.slice() : [],
    resumen:F.resumen.trim(), deber:F.tipo === 'clase' ? F.deber.trim() : '', proximo:F.proximo.trim(), fotos:F.fotos.slice(), mod:t};
  if(F.id){
    const c = E.clases.find(x => x.id === F.id);
    if(c.deber !== base.deber) c.deberRev = false;
    Object.assign(c, base);
  } else {
    for(const par of F.pars) E.clases.push(Object.assign({id:uid(), par, creado:t, deberRev:false}, base));
  }
  if(F.tipo === 'clase' && F.temaId){
    for(const par of F.pars){
      E.est[par] = E.est[par] || {};
      E.est[par][F.temaId] = F.terminado ? 'listo' : 'curso';
    }
  }
  for(const k of Object.keys(F.cerrar)) if(F.cerrar[k]){ const [par, tid] = k.split('|'); E.est[par][tid] = 'listo'; }
  for(const id of Object.keys(F.revisar)) if(F.revisar[id]){ const c = E.clases.find(x => x.id === id); if(c) c.deberRev = true; }
  if(!guardar()) return;
  F.guardado = true;
  const quitadas = F.quitadas.slice(), nombres = F.pars.map(nombrePar).join(' y '), editado = !!F.id;
  cerrarCapa();
  if(quitadas.length) limpiarFotos(quitadas);
  refrescarCapas();
  toast(editado ? 'Cambios guardados' : 'Clase guardada en ' + nombres);
}
function refrescarCapas(){
  render();
  const h = $$('#capas .hoja').pop();
  if(h && h.dataset.tema) pintarTema(h);
}

// ---------- Dictado ----------
let REC = null;
function dictar(btn){
  if(!SR){ toast('Este celular no permite dictar aquí'); return; }
  if(REC){ try{ REC.stop(); }catch(e){} return; }
  const campo = document.getElementById(btn.dataset.campo); if(!campo) return;
  const r = new SR();
  r.lang = 'es-EC'; r.interimResults = false; r.maxAlternatives = 1; r.continuous = false;
  REC = r; btn.classList.add('on');
  r.onresult = ev => {
    const t = Array.from(ev.results).map(x => x[0].transcript).join(' ').trim();
    if(!t) return;
    const v = campo.value.trim();
    campo.value = v ? v + (/[.!?]$/.test(v) ? ' ' : '. ') + cap(t) : cap(t);
    campo.dispatchEvent(new Event('input', {bubbles:true}));
  };
  r.onerror = ev => {
    if(ev.error === 'not-allowed') toast('Permite el micrófono para poder dictar');
    else if(ev.error === 'no-speech') toast('No te escuché. Toca 🎤 y habla');
    else if(ev.error === 'network') toast('El dictado necesita internet en este celular');
  };
  r.onend = () => { btn.classList.remove('on'); REC = null; };
  try{ r.start(); }catch(e){ btn.classList.remove('on'); REC = null; }
}

// ---------- Editar tema ----------
let T = null;
function abrirEditarTema(id){
  const t = id ? temaPorId(id) : null;
  T = t ? {id:t.id, icono:t.icono, es:t.es, en:t.en, yt:t.yt || '', vocab:t.vocab.map(x => ({...x})), frases:t.frases.map(x => ({...x}))}
        : {id:null, icono:'⭐', es:'', en:'', yt:'', vocab:[{en:'', es:'', fig:'', say:''}], frases:[]};
  const d = abrirCapa('', {alCerrar:() => { T = null; }});
  d.innerHTML = cabecera(t ? 'Editar tema' : 'Tema nuevo') + `<div class="hoja-cuerpo"><div class="hoja-in" id="tCuerpo"></div></div>
    <footer class="hoja-pie"><div class="in"><button class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn" data-act="guardarTema">Guardar</button></div></footer>`;
  pintarEditarTema();
}
function leerTema(){
  if(!T) return;
  const v = s => (document.getElementById(s) || {}).value;
  T.icono = (v('eIcono') || '').trim() || '⭐'; T.es = v('eEs') ?? T.es; T.en = v('eEn') ?? T.en; T.yt = v('eYt') ?? T.yt;
  for(const lista of ['vocab', 'frases']) $$(`.ed-palabra[data-lista="${lista}"]`).forEach((row, i) => {
    const x = T[lista][i]; if(!x) return;
    x.en = $('[data-c="en"]', row).value; x.es = $('[data-c="es"]', row).value; x.fig = $('[data-c="fig"]', row).value;
  });
}
function pintarEditarTema(){
  const cu = $('#tCuerpo'); if(!cu || !T) return;
  const scroll = cu.parentElement.scrollTop;
  const filas = lista => T[lista].map((x, i) => `<div class="ed-palabra" data-lista="${lista}"><div class="cols">
      <input type="text" data-c="en" placeholder="En inglés" value="${esc(x.en)}" autocapitalize="off" spellcheck="false">
      <input type="text" data-c="es" placeholder="En español" value="${esc(x.es)}">
      <input type="text" data-c="fig" placeholder="Cómo se pronuncia (opcional)" value="${esc(x.fig)}" autocapitalize="off"></div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:center"><button class="quitar" data-act="eQuitar" data-lista="${lista}" data-i="${i}" aria-label="Quitar">✕</button>
      <button class="parla" style="width:38px;height:38px" data-act="eProbar" data-lista="${lista}" data-i="${i}" aria-label="Escuchar">${IC.parla}</button></div></div>`).join('');
  const i = T.id ? temasOrden().findIndex(t => t.id === T.id) : -1;
  cu.innerHTML = `<div class="fila2"><div class="campo"><label for="eIcono">Ícono (un emoji)</label><input type="text" id="eIcono" value="${esc(T.icono)}" maxlength="8"></div>
      <div class="campo"><label for="eYt">Para buscar video</label><input type="text" id="eYt" value="${esc(T.yt)}" placeholder="Ej.: colors" autocapitalize="off"></div></div>
    <div class="campo"><label for="eEs">Nombre del tema</label><input type="text" id="eEs" value="${esc(T.es)}" placeholder="Ej.: Los colores"></div>
    <div class="campo"><label for="eEn">Nombre en inglés (opcional)</label><input type="text" id="eEn" value="${esc(T.en)}" placeholder="Ej.: Colors" autocapitalize="off"></div>
    <h3 class="sec-tit">Vocabulario</h3>${filas('vocab')}<button class="btn sm soft" data-act="eAgregar" data-lista="vocab">＋ Agregar palabra</button>
    <h3 class="sec-tit">Frases modelo</h3>${filas('frases') || '<div class="muted peq">Sin frases.</div>'}<button class="btn sm soft" data-act="eAgregar" data-lista="frases">＋ Agregar frase</button>
    <div class="peq muted">Si no sabes cómo se pronuncia, déjalo vacío y toca 🔊: el celular lo dice.</div>
    ${T.id ? `<h3 class="sec-tit">Orden en la lista</h3><div class="fila2"><button class="btn ghost" data-act="eMover" data-d="-1" ${i<=0?'disabled':''}>↑ Subir</button><button class="btn ghost" data-act="eMover" data-d="1" ${i>=E.temas.length-1?'disabled':''}>↓ Bajar</button></div>
      <button class="btn danger full" data-act="eBorrar">Eliminar este tema</button>` : ''}`;
  cu.parentElement.scrollTop = scroll;
}
function guardarTema(){
  leerTema();
  if(!T.es.trim()){ toast('Escribe el nombre del tema'); return; }
  const limpia = l => l.filter(x => x.en.trim() || x.es.trim()).map(x => ({en:x.en.trim(), es:x.es.trim(), fig:x.fig.trim(), say:x.say || ''}));
  const datos = {icono:T.icono, es:T.es.trim(), en:T.en.trim(), yt:T.yt.trim(), vocab:limpia(T.vocab), frases:limpia(T.frases)};
  let id = T.id;
  if(id){
    const t = temaPorId(id);
    // Si cambió el texto en inglés, la voz debe leer el texto nuevo
    datos.vocab.forEach(x => { const prev = t.vocab.find(y => y.en === x.en); x.say = prev ? prev.say : ''; });
    datos.frases.forEach(x => { const prev = t.frases.find(y => y.en === x.en); x.say = prev ? prev.say : ''; });
    Object.assign(t, datos);
  } else {
    id = 'p' + uid();
    E.temas.push(Object.assign({id, video:'', notas:'', orden:Math.max(-1, ...E.temas.map(t => t.orden)) + 1}, datos));
  }
  guardar();
  const nuevo = !T.id;
  cerrarCapa();
  refrescarCapas();
  toast(nuevo ? 'Tema agregado' : 'Tema guardado');
}

// ---------- Ajustes ----------
function abrirAjustes(){
  const d = abrirCapa('', {alCerrar:() => render()});
  d.dataset.ajustes = '1';
  pintarAjustes(d);
}
function pintarAjustes(d = $$('#capas .hoja').find(x => x.dataset.ajustes)){
  if(!d) return;
  const cu = $('.hoja-cuerpo', d), scroll = cu ? cu.scrollTop : 0;
  const dc = haceDias(E.ultCopia);
  const nFotos = new Set(E.clases.flatMap(c => c.fotos || [])).size;
  const horario = E.paralelos.map(p => `<div class="horario-par">
      <div style="display:flex;gap:8px;align-items:center">${badge(p.id, true)}<input type="text" value="${esc(p.nombre)}" data-act-input="nombrePar" data-par="${p.id}" aria-label="Nombre del paralelo" style="padding:9px"></div>
      <div class="chips">${p.horario.slice().sort((a, b) => a.dia - b.dia || minutos(a.hora) - minutos(b.hora)).map(hh => `<span class="hora-chip">${DIAS_C[hh.dia]} ${esc(hh.hora)}<button data-act="quitarHora" data-par="${p.id}" data-dia="${hh.dia}" data-hora="${esc(hh.hora)}" aria-label="Quitar">✕</button></span>`).join('') || '<span class="muted peq">Sin horas</span>'}</div>
      <div class="agregar-hora"><select data-dia-de="${p.id}">${[1,2,3,4,5].map(n => `<option value="${n}">${cap(DIAS[n])}</option>`).join('')}</select><input type="time" data-hora-de="${p.id}" value="07:00" step="300"><button class="btn sm soft" data-act="agregarHora" data-par="${p.id}">Agregar</button></div></div>`).join('');
  const voces = VOZ.lista.map(v => `<option value="${esc(v.voiceURI)}" ${VOZ.elegida && VOZ.elegida.voiceURI===v.voiceURI?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('');
  d.innerHTML = cabecera('Ajustes') + `<div class="hoja-cuerpo"><div class="hoja-in">
    <section class="card"><h3>🕒 Mi horario de Inglés</h3><div class="peq muted">Agrega el día y la hora en que empieza cada clase. Así la app sabe qué paralelo te toca.</div>${horario}
      <button class="btn sm ghost" data-act="agregarPar">＋ Agregar otro paralelo</button></section>

    <section class="card"><h3>🔊 Voz en inglés</h3>
      ${!HAY_VOZ ? '<div class="peq">Este navegador no tiene voz. Abre la app en Chrome.</div>' : VOZ.lista.length ? `<div class="campo"><label for="aVoz">Voz</label><select id="aVoz">${voces}</select></div>` : '<div class="peq">No encontré voces en inglés en este celular. Busca «Salida de texto a voz» en los Ajustes del celular e instala Inglés (Estados Unidos).</div>'}
      <div class="campo"><span class="lbl">Velocidad</span><div class="seg">${[[0.9,'Normal'],[0.7,'Despacio'],[0.5,'Muy despacio']].map(([v, n]) => `<button class="${E.ajustes.vel===v?'on':''}" data-act="aVel" data-v="${v}">${n}</button>`).join('')}</div></div>
      <button class="btn sm soft" data-act="hablar" data-t="Good morning, class! How are you today?">▶ Probar voz</button></section>

    <section class="card"><h3>💾 Copia de seguridad</h3>
      <div class="peq">${dc === null ? 'Todavía no guardas ninguna copia.' : dc === 0 ? 'Última copia: hoy.' : 'Última copia: hace ' + dc + (dc===1?' día.':' días.')} Todo vive solo en este celular: la copia te salva si se borran los datos del navegador o cambias de celular. Envíatela por WhatsApp o Telegram, o guárdala en Drive.</div>
      <div class="peq muted" id="aProt"></div>
      <button class="btn" data-act="copia" data-fotos="1">Guardar copia completa${nFotos ? ' (con ' + nFotos + (nFotos===1?' foto)':' fotos)') : ''}</button>
      ${nFotos ? '<button class="btn soft" data-act="copia" data-fotos="0">Guardar copia sin fotos (más liviana)</button>' : ''}
      <button class="btn ghost" data-act="restaurar">Restaurar una copia</button></section>

    <section class="card"><h3>🎨 Apariencia</h3><div class="seg">${[['auto','Automático'],['light','Claro'],['dark','Oscuro']].map(([v, n]) => `<button class="${E.ajustes.tema===v?'on':''}" data-act="aTema" data-v="${v}">${n}</button>`).join('')}</div></section>

    <details class="plega"><summary>⚙️ Avanzado</summary><div class="dentro" style="display:flex;flex-direction:column;gap:10px">
      <button class="btn ghost" data-act="actualizar">Actualizar la app ahora</button>
      <div class="peq muted">Úsalo si después de una mejora algo no responde. No borra tus datos.</div>
      <div class="campo" style="margin-top:8px"><label for="aBorrarTxt">Borrar clases, avance y fotos (deja el horario y los temas). Escribe BORRAR para confirmar:</label>
        <input type="text" id="aBorrarTxt" autocomplete="off" autocapitalize="characters"></div>
      <button class="btn danger" data-act="borrarTodo" id="aBorrar" disabled>Borrar clases y avance</button>
      <div class="peq muted" style="text-align:center">Diario de Inglés · versión ${VERSION_APP}</div></div></details>
  </div></div>`;
  $('.hoja-cuerpo', d).scrollTop = scroll;
  const sv = $('#aVoz', d);
  if(sv) sv.addEventListener('change', () => { E.ajustes.voz = sv.value; guardar(); elegirVoz(); hablar('Hello! This is my voice.'); });
  const bt = $('#aBorrarTxt', d);
  bt.addEventListener('input', () => { $('#aBorrar', d).disabled = bt.value.trim().toUpperCase() !== 'BORRAR'; });
  $$('[data-act-input="nombrePar"]', d).forEach(inp => inp.addEventListener('change', () => {
    const p = parPorId(inp.dataset.par), v = inp.value.trim();
    if(p && v){ p.nombre = v; guardar(); toast('Nombre guardado'); } else inp.value = p.nombre;
  }));
  pintarProteccion();
}
async function pintarProteccion(){
  const el = $('#aProt'); if(!el) return;
  let prot = null;
  try{ if(navigator.storage && navigator.storage.persisted){ prot = await navigator.storage.persisted(); if(!prot && navigator.storage.persist) prot = await navigator.storage.persist(); } }catch(e){}
  el.textContent = prot === true ? '✓ El navegador protege los datos de esta app: no los borrará solo por falta de espacio.'
    : prot === false ? 'El navegador todavía no marca esta app como protegida. Úsala desde el ícono instalado y guarda copias.' : '';
}

// ---------- Copias ----------
function descargar(texto, nombre){
  const url = URL.createObjectURL(new Blob([texto], {type:'text/plain'}));
  const a = document.createElement('a'); a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const aDataURL = b => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => mal(r.error); r.readAsDataURL(b); });
async function guardarCopia(conFotos){
  toast('Preparando la copia…');
  const paquete = {app:'diario-ingles', v:1, generado:new Date().toISOString(), datos:E, fotos:{}};
  if(conFotos){
    for(const id of new Set(E.clases.flatMap(c => c.fotos || []))){
      const b = await FDB.get(id).catch(() => null);
      if(b) paquete.fotos[id] = await aDataURL(b);
    }
  }
  const texto = JSON.stringify(paquete);
  const nombre = 'copia-diario-ingles-' + hoyISO() + (conFotos ? '' : '-sin-fotos') + '.txt';
  let hecho = false;
  try{
    const f = new File([texto], nombre, {type:'text/plain'});
    if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], title:'Copia del Diario de Inglés'}); hecho = true; }
  }catch(e){ if(e && e.name === 'AbortError'){ toast('Copia cancelada'); return; } }
  if(!hecho){ descargar(texto, nombre); toast('Copia guardada en Descargas: ' + nombre); }
  else toast('Copia lista. Si elegiste Drive, WhatsApp o Telegram, queda guardada ahí.');
  E.ultCopia = ahora(); guardar();
  pintarAjustes();
  if(!pila.length) render();
}
function dataURLaBlob(u){
  const [cab, b64] = u.split(','); const tipo = (cab.match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], {type:tipo});
}
async function restaurarDesde(file){
  let p;
  try{ p = JSON.parse(await file.text()); }catch(e){ toast('Ese archivo no es una copia del Diario de Inglés'); return; }
  if(!p || p.app !== 'diario-ingles' || !p.datos || !Array.isArray(p.datos.clases)){ toast('Ese archivo no es una copia del Diario de Inglés'); return; }
  const fecha = p.generado ? fLarga(iso(new Date(p.generado))) : 'fecha desconocida';
  const nF = Object.keys(p.fotos || {}).length;
  const ok = await confirmar('¿Restaurar esta copia?',
    `La copia es del <b>${esc(fecha)}</b> y tiene <b>${p.datos.clases.length}</b> clases${nF ? ' y ' + nF + ' fotos' : ''}. En este celular hay <b>${E.clases.length}</b> clases.<br><br>Lo de este celular se reemplaza por lo de la copia.`, 'Restaurar', true);
  if(!ok) return;
  const viejas = new Set(E.clases.flatMap(c => c.fotos || []));
  E = p.datos; cargarNormalizar();
  for(const [id, u] of Object.entries(p.fotos || {})){ try{ await FDB.put(id, dataURLaBlob(u)); }catch(e){} }
  // Las fotos que ya no se usan se borran; las que faltan en una copia sin fotos se conservan si estaban
  const usadas = new Set(E.clases.flatMap(c => c.fotos || []));
  for(const id of viejas) if(!usadas.has(id)) await FDB.del(id).catch(() => {});
  guardar(); elegirVoz(); aplicarTema();
  while(pila.length) cerrarCapa();
  render();
  toast('Copia restaurada');
}
function cargarNormalizar(){ localStorage.setItem(CLAVE, JSON.stringify(E)); cargar(); }

// ---------- Resumen para enviar ----------
function textoResumen(){
  let t = `📘 Inglés — avance al ${fLarga(hoyISO())}\n`;
  for(const p of E.paralelos){
    const cl = clasesDe(p.id), nCl = cl.filter(c => c.tipo === 'clase').length, nSin = cl.length - nCl;
    const term = temasOrden().filter(x => estDe(p.id, x.id) === 'listo').map(x => x.es);
    const curso = temasOrden().filter(x => estDe(p.id, x.id) === 'curso').map(x => x.es);
    const sig = siguienteTema(p.id), ult = ultimaClase(p.id);
    t += `\n*${p.nombre}* (${nCl} ${nCl===1?'clase':'clases'}${nSin ? ', ' + nSin + ' sin clase' : ''})\n`;
    t += `✅ Terminados: ${term.length ? term.join(', ') : 'ninguno todavía'}\n`;
    if(curso.length) t += `▶️ En curso: ${curso.join(', ')}\n`;
    if(sig) t += `⏭️ Sigue: ${sig.es}\n`;
    if(ult){
      const tm = ult.temaId ? temaPorId(ult.temaId) : null;
      t += `📝 Última clase (${fCorta(ult.fecha)}): ${tm ? tm.es : 'sin tema'}${ult.resumen ? ' — ' + ult.resumen : ''}${ult.deber ? '. Deber: ' + ult.deber : ''}\n`;
    }
  }
  return t.trim();
}
async function compartirTexto(t){
  try{ if(navigator.share){ await navigator.share({text:t}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  try{ await navigator.clipboard.writeText(t); toast('Resumen copiado. Pégalo en WhatsApp o Telegram.'); }
  catch(e){ toast('No se pudo compartir en este navegador'); }
}

// ---------- Tema visual ----------
function aplicarTema(){
  const v = E.ajustes.tema;
  if(v === 'light' || v === 'dark') document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#3B4CC0';
}

// ---------- Acciones ----------
const ACT = {
  tab(b){ U.tab = b.dataset.tab; window.scrollTo(0, 0); render(); },
  cerrar(){ cerrarCapa(); },
  ajustes(){ abrirAjustes(); },
  anotar(b){ abrirForm(null, b.dataset.par); },
  verDiario(b){ U.tab = 'avance'; U.avVista = 'diario'; U.diarioPar = b.dataset.par; window.scrollTo(0, 0); render(); },
  avVista(b){ U.avVista = b.dataset.v; render(); },
  diarioPar(b){ U.diarioPar = b.dataset.par; render(); },
  ciclo(b){
    const par = b.dataset.par, tema = b.dataset.tema, s = estDe(par, tema);
    const n = s === '' ? 'curso' : s === 'curso' ? 'listo' : '';
    E.est[par] = E.est[par] || {};
    if(n) E.est[par][tema] = n; else delete E.est[par][tema];
    guardar(); render();
    toast(`${nombrePar(par)} · ${temaPorId(tema).es}: ${textoEst(n)}`);
  },
  resumen(){ compartirTexto(textoResumen()); },
  abrirTema(b){ abrirTema(b.dataset.id); },
  hablar(b){ hablar(b.dataset.t); },
  repetir(b){ abrirRepetir(b.dataset.id); },
  practicar(b){
    if(b.dataset.otra && P){ P.cola = P.items.map((x, i) => i).sort(() => Math.random() - .5); P.ver = false; P.primera = 0; P.fallo = new Set(); pintarPracticar(); return; }
    abrirPracticar(b.dataset.id);
  },
  video(b){
    const t = temaPorId(b.dataset.id);
    if(!navigator.onLine){ toast('Necesitas internet para buscar videos'); return; }
    window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent('English Singsing ' + (t.yt || t.en || t.es)), '_blank', 'noopener');
  },
  guardarVideo(b){
    const t = temaPorId(b.dataset.id), v = ($('#tVideo') || {}).value || '';
    const limpio = v.trim();
    if(limpio && !/^https?:\/\//i.test(limpio)){ toast('Pega un enlace que empiece con https://'); return; }
    t.video = limpio; guardar(); pintarTema($$('#capas .hoja').filter(x => x.dataset.tema).pop()); toast(limpio ? 'Enlace guardado' : 'Enlace quitado');
  },
  editarTema(b){ abrirEditarTema(b.dataset.id); },
  // Escuchar y repetir
  rPlay(){
    if(!R) return;
    if(R.play){ R.play = false; R.token++; try{ speechSynthesis.cancel(); }catch(e){} pintarRepetir(); return; }
    if(R.fin){ R.fin = false; R.i = 0; }
    R.play = true; pintarRepetir(); rCiclo();
  },
  rMover(b){
    if(!R) return;
    const n = R.t[R.cual].length;
    R.i = Math.min(n - 1, Math.max(0, R.i + Number(b.dataset.d))); R.fin = false;
    if(R.play){ pintarRepetir(); rCiclo(); } else { pintarRepetir(); const it = R.t[R.cual][R.i]; hablar(it.say || it.en, {vel:R.lento ? 0.6 : E.ajustes.vel}); }
  },
  rDecir(){ if(!R) return; const it = R.t[R.cual][R.i]; hablar(it.say || it.en, {vel:R.lento ? 0.6 : E.ajustes.vel}); },
  rCual(b){ if(!R) return; R.cual = b.dataset.v; R.i = 0; R.fin = false; R.play = false; R.token++; try{ speechSynthesis.cancel(); }catch(e){} pintarRepetir(); },
  rPausa(b){ E.ajustes.pausa = Number(b.dataset.s); guardar(); pintarRepetir(); },
  rVeces(){ E.ajustes.veces = E.ajustes.veces === 2 ? 1 : 2; guardar(); pintarRepetir(); },
  rLento(){ if(R){ R.lento = !R.lento; pintarRepetir(); } },
  // Practicar
  pVer(){ if(!P) return; P.ver = true; pintarPracticar(); const it = P.items[P.cola[0]]; hablar(it.say || it.en); },
  pDecir(){ if(!P) return; const it = P.items[P.cola[0]]; hablar(it.say || it.en); },
  pResp(b){
    if(!P) return;
    const i = P.cola.shift();
    if(b.dataset.ok === '1'){ if(!P.fallo.has(i)) P.primera++; }
    else { P.fallo.add(i); P.cola.push(i); }
    P.ver = false; pintarPracticar();
  },
  // Formulario de clase
  fPar(b){
    leerForm();
    const id = b.dataset.par;
    if(F.id){ F.pars = [id]; }
    else if(F.pars.includes(id)) F.pars = F.pars.filter(x => x !== id);
    else F.pars.push(id);
    if(!F.temaManual && !F.id) F.temaId = F.pars.length ? temaSugerido(F.pars[0]) : '';
    pintarForm();
  },
  fTipo(b){ leerForm(); F.tipo = b.dataset.v; pintarForm(); },
  fMotivo(b){ leerForm(); F.motivo = F.motivo === b.dataset.v ? '' : b.dataset.v; pintarForm(); },
  fHice(b){ leerForm(); const v = b.dataset.v; F.hicimos = F.hicimos.includes(v) ? F.hicimos.filter(x => x !== v) : F.hicimos.concat(v); pintarForm(); },
  fCerrar(b){ F.cerrar[b.dataset.k] = b.checked; },
  fRevisar(b){ F.revisar[b.dataset.id] = b.checked; },
  fFoto(b){ leerForm(); const i = b.dataset.src === 'camara' ? $('#inFoto') : $('#inGaleria'); i.value = ''; i.click(); },
  fQuitarFoto(b){ leerForm(); const id = b.dataset.id; F.fotos = F.fotos.filter(x => x !== id); if(F.nuevas.includes(id)){ F.nuevas = F.nuevas.filter(x => x !== id); limpiarFotos([id]); } else F.quitadas.push(id); pintarForm(); },
  verFoto(b){ verFoto(b.dataset.id); },
  guardarClase(){ guardarClase(); },
  editarClase(b){ abrirForm(b.dataset.id); },
  async borrarClase(){
    if(!F || !F.id) return;
    const id = F.id;
    if(!(await confirmar('¿Eliminar este registro?', 'Se borra la clase y sus fotos. El avance del tema no cambia; si hace falta, corrígelo en el Mapa de temas.', 'Eliminar', true))) return;
    const c = E.clases.find(x => x.id === id);
    E.clases = E.clases.filter(x => x.id !== id);
    guardar();
    cerrarCapa();
    if(c) limpiarFotos(c.fotos || []);
    refrescarCapas();
    toast('Registro eliminado');
  },
  dictar(b){ dictar(b); },
  // Editar tema
  eAgregar(b){ leerTema(); T[b.dataset.lista].push({en:'', es:'', fig:'', say:''}); pintarEditarTema(); const rows = $$(`.ed-palabra[data-lista="${b.dataset.lista}"]`); const u = rows[rows.length-1]; if(u) $('input', u).focus(); },
  eQuitar(b){ leerTema(); T[b.dataset.lista].splice(Number(b.dataset.i), 1); pintarEditarTema(); },
  eProbar(b){ leerTema(); const x = T[b.dataset.lista][Number(b.dataset.i)]; if(x && x.en.trim()) hablar(x.en.trim()); else toast('Escribe primero la palabra en inglés'); },
  eMover(b){
    leerTema();
    const lista = temasOrden(), i = lista.findIndex(t => t.id === T.id), j = i + Number(b.dataset.d);
    if(j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    lista.forEach((t, k) => { t.orden = k; });
    guardar(); pintarEditarTema(); toast('Orden cambiado');
  },
  async eBorrar(){
    const t = temaPorId(T.id); if(!t) return;
    const n = E.clases.filter(c => c.temaId === t.id).length;
    if(!(await confirmar('¿Eliminar el tema?', `«${esc(t.es)}» se quita de la lista.${n ? ' Las ' + n + ' clases donde lo anotaste se conservan, pero dirán «tema borrado».' : ''}`, 'Eliminar', true))) return;
    E.temas = E.temas.filter(x => x.id !== t.id);
    for(const p of Object.keys(E.est)) delete E.est[p][t.id];
    guardar();
    while(pila.length) cerrarCapa();
    render(); toast('Tema eliminado');
  },
  guardarTema(){ guardarTema(); },
  // Ajustes
  agregarHora(b){
    const p = parPorId(b.dataset.par), d = $(`[data-dia-de="${p.id}"]`), h = $(`[data-hora-de="${p.id}"]`);
    const dia = Number(d.value), hora = h.value;
    if(!hora){ toast('Elige la hora'); return; }
    if(p.horario.some(x => x.dia === dia && x.hora === hora)){ toast('Esa hora ya está'); return; }
    p.horario.push({dia, hora}); guardar(); pintarAjustes(); toast(`${p.nombre}: ${DIAS[dia]} ${hora}`);
  },
  quitarHora(b){ const p = parPorId(b.dataset.par); p.horario = p.horario.filter(x => !(x.dia === Number(b.dataset.dia) && x.hora === b.dataset.hora)); guardar(); pintarAjustes(); },
  agregarPar(){
    const usados = new Set(E.paralelos.map(p => p.id));
    const letra = 'ABCDEFGH'.split('').find(l => !usados.has(l));
    if(!letra){ toast('Ya no hay más letras disponibles'); return; }
    E.paralelos.push({id:letra, nombre:'7.º ' + letra, color:COLORES[E.paralelos.length % COLORES.length], horario:[]});
    E.est[letra] = {};
    guardar(); pintarAjustes(); toast('Paralelo agregado. Puedes cambiarle el nombre.');
  },
  aVel(b){ E.ajustes.vel = Number(b.dataset.v); guardar(); pintarAjustes(); hablar('Listen and repeat.'); },
  aTema(b){ E.ajustes.tema = b.dataset.v; guardar(); aplicarTema(); pintarAjustes(); },
  copia(b){ guardarCopia(b.dataset.fotos === '1'); },
  restaurar(){ const i = $('#inCopia'); i.value = ''; i.click(); },
  async actualizar(){
    try{
      const ks = await caches.keys();
      await Promise.all(ks.filter(k => k.startsWith('di-')).map(k => caches.delete(k)));
      if(navigator.serviceWorker){ const r = await navigator.serviceWorker.getRegistration(); if(r) await r.update().catch(() => {}); }
    }catch(e){}
    location.reload();
  },
  async borrarTodo(){
    if(($('#aBorrarTxt') || {}).value.trim().toUpperCase() !== 'BORRAR') return;
    E.clases = []; E.est = {}; for(const p of E.paralelos) E.est[p.id] = {};
    guardar();
    await FDB.vaciar().catch(() => {});
    pintarAjustes(); toast('Se borraron las clases, el avance y las fotos');
  },
};

function verFoto(id){
  const d = abrirCapa(`<img data-foto="${id}" alt="Foto">
    <div class="bar"><button class="btn ghost" data-act="cerrar">Cerrar</button><button class="btn" data-act="bajarFoto" data-id="${id}">Guardar en el celular</button></div>`, {cls:'visor'});
  cargarFotos(d);
}
ACT.bajarFoto = async b => {
  const blob = await FDB.get(b.dataset.id).catch(() => null);
  if(!blob){ toast('No se encontró la foto'); return; }
  const f = new File([blob], 'pizarra-' + hoyISO() + '.jpg', {type:'image/jpeg'});
  try{ if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f]}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Foto guardada en Descargas');
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if(!b || b.disabled) return;
  const f = ACT[b.dataset.act];
  if(f) f(b, e);
});
const CAMPOS_F = {fResumen:'resumen', fDeber:'deber', fProximo:'proximo'};
document.addEventListener('input', e => {
  if(e.target.id === 'qBuscar'){ U.q = e.target.value; const r = $('#resBuscar'); if(r) r.innerHTML = resultadosBusqueda(); }
  // Lo que se escribe en el formulario queda guardado al instante (no se pierde al agregar fotos o tocar botones)
  if(F && CAMPOS_F[e.target.id]) F[CAMPOS_F[e.target.id]] = e.target.value;
});
async function recibirFotos(files){
  if(!F || !files || !files.length) return;
  toast(files.length > 1 ? 'Guardando ' + files.length + ' fotos…' : 'Guardando foto…');
  for(const f of files){
    try{
      const b = await comprimir(f), id = 'f' + uid();
      await FDB.put(id, b);
      if(!F){ await FDB.del(id); return; }
      F.fotos.push(id); F.nuevas.push(id);
    }catch(e){ toast('No se pudo guardar la foto'); }
  }
  leerForm(); pintarForm();
}
$('#inFoto').addEventListener('change', e => recibirFotos(Array.from(e.target.files || [])));
$('#inGaleria').addEventListener('change', e => recibirFotos(Array.from(e.target.files || [])));
$('#inCopia').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if(f) restaurarDesde(f); });

// ---------- Arranque ----------
cargar();
aplicarTema();
try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }catch(e){}
if(window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', aplicarTema);
render();
// Al volver a la app (por ejemplo, al día siguiente), se actualiza «Hoy te toca»
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && !pila.length) render(); });
