'use strict';
/* Diario de Clases — avance de cada asignatura y curso: Inglés, Matemática, ECA y Estudios Sociales.
   Todo se guarda en este celular: el texto en localStorage y las fotos en IndexedDB.
   La versión 1 era solo de Inglés. Al abrir la 2 se agregan las otras asignaturas sin tocar lo ya anotado,
   y antes se guarda aparte una copia intacta de los datos de la versión 1.
   La versión 3 agrega las ideas para adelantar (con documentos), el envío del diario a Jarvis por Telegram
   y la recepción de archivos compartidos desde otras apps. No cambia nada de lo ya anotado.
   La versión 5 trae el horario de diciembre de 2026, la asignatura Animación a la lectura, la lista desplegable
   de unidades y la opción de ocultar las asignaturas o cursos que ya no da (lo anotado nunca se borra).
   Antes de cambiar el horario se guarda aparte una copia intacta de los datos. */
const VERSION_APP = 5;
const CLAVE = 'diario_ingles_v1';               // la misma clave de la versión 1: así no se pierde nada
const CLAVE_ANTES_V2 = 'diario_ingles_antes_de_v2';
const CLAVE_ANTES_V5 = 'diario_ingles_antes_de_v5';
const C = CONTENIDO, T2 = TEMARIOS;
const COLORES = ['#2F6FDE','#D9731A','#1F9A5A','#9B4DCA','#C23B5A','#0F8B9A'];
const COLOR_HOY = '#3B4CC0';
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
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
const listaY = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : (l[0] || '');

const IC = {
  parla:'<svg viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  engr:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
  lapiz:'<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
  mic:'<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
  prev:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  next:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
  pausa:'<svg viewBox="0 0 24 24"><path d="M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z"/></svg>',
  lupa:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
};
// Íconos de la barra de abajo
const NAVI = {
  hoy:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h3v3H8z"/></svg>',
  ing:'<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 01-11.6 7.1L4 21l1.9-5.4A8 8 0 1121 12z"/></svg>',
  mat:'<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/></svg>',
  eca:'<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 100 18c1.1 0 1.6-.8 1.6-1.6 0-1.3-1.1-1.6-1.1-2.6 0-.9.7-1.6 1.6-1.6H16a5 5 0 005-5c0-4-4-7.2-9-7.2z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/></svg>',
  soc:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>',
  libro:'<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5M9 8h6"/></svg>',
  mas:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
};
const navIco = k => NAVI[k] || NAVI.libro;
// Ejemplos para los campos del formulario, según la asignatura
const PH = {
  ing:{resumen:'Ej.: Vimos el video de los colores, practicamos 6 colores y los copiaron con dibujo.', deber:'Ej.: Dibujar y escribir 5 colores'},
  mat:{resumen:'Ej.: Suma de enteros con la recta; hicieron 10 ejercicios y 3 pasaron a la pizarra.', deber:'Ej.: Ficha, ejercicios 1 al 6'},
  eca:{resumen:'Ej.: Leímos sobre la caricatura y empezaron el dibujo en la cuadrícula; falta pintar.', deber:'Ej.: Terminar de pintar el dibujo'},
  soc:{resumen:'Ej.: Abrimos con la pregunta de Beringia, hicimos el juicio de las teorías y llenaron el boleto de salida.', deber:'Ej.: Preguntar a un familiar qué recuerda de 1995'},
  lec:{resumen:'Ej.: Conté el inicio de Tío Conejo de memoria, lo leyeron en parejas con voces y conversamos.', deber:'Ej.: Preguntar en casa otro cuento de Tío Conejo'},
  otro:{resumen:'Ej.: Qué se explicó, qué hicieron y cómo respondieron.', deber:'Ej.: Ejercicios de la página 20'},
};

// ---------- Fechas ----------
function iso(d){ return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
const hoyISO = () => iso(new Date());
function aFecha(s){ const [y,m,d] = String(s).split('-').map(Number); return new Date(y, (m||1)-1, d||1); }
function fCorta(s){ const d = aFecha(s); return DIAS_C[d.getDay()] + ' ' + d.getDate() + ' ' + MESES_C[d.getMonth()]; }
function fLarga(s){ const d = aFecha(s); return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
function haceDias(ms){ if(!ms) return null; return Math.floor((ahora() - ms) / 86400000); }
function minutos(hhmm){ const [h,m] = String(hhmm||'0:0').split(':').map(Number); return (h||0)*60 + (m||0); }
function aHora(min){ min = ((min % 1440) + 1440) % 1440; return String(Math.floor(min/60)).padStart(2,'0') + ':' + String(min%60).padStart(2,'0'); }
const ORD = n => n === 1 ? '1.er' : n === 3 ? '3.er' : n + '.º';

// ---------- Estado ----------
const pal = a => ({en:a[0], es:a[1], fig:a[2] || '', say:a[3] || ''});
function temasIngles(){
  return C.temas.map((t, i) => ({id:t.id, prog:'ing7', unidad:'', icono:t.icono, es:t.es, en:t.en, yt:t.yt,
    vocab:t.vocab.map(pal), frases:t.frases.map(pal), video:'', notas:'', orden:i}));
}
function materiaSemilla(m){
  return {id:m.id, nombre:m.nombre, corto:m.corto, icono:m.icono, ico:m.ico, color:m.color,
    hicimos:(m.hicimos || (m.id === 'ing' ? C.hicimos : T2.hicimosGenerico)).slice()};
}
// Agrega lo nuevo de la versión 2 (asignaturas, cursos, temas, horario sugerido). Nunca borra ni cambia lo que ya existe.
function sembrarV2(X){
  for(const m of T2.materias) if(!X.materias.some(x => x.id === m.id)) X.materias.push(materiaSemilla(m));
  for(const p of T2.programas) if(!X.programas.some(x => x.id === p.id)) X.programas.push({...p});
  const ocupado = (dia, hora) => X.paralelos.some(p => (p.horario || []).some(h => h.dia === dia && h.hora === hora));
  const ingles = X.paralelos.filter(p => p.prog === 'ing7');
  if(ingles.every(p => !(p.horario || []).length))
    for(const p of ingles){ const h = T2.horarioIngles[p.id]; if(h) p.horario = h.filter(([d, hr]) => !ocupado(d, hr)).map(([dia, hora]) => ({dia, hora})); }
  for(const c of T2.cursos) if(!X.paralelos.some(x => x.id === c.id))
    X.paralelos.push({id:c.id, prog:c.prog, nombre:c.nombre, color:c.color, horario:c.horario.filter(([d, hr]) => !ocupado(d, hr)).map(([dia, hora]) => ({dia, hora}))});
  for(const [prog, unidades] of Object.entries(T2.temas)){
    let orden = Math.max(-1, ...X.temas.filter(t => t.prog === prog).map(t => t.orden || 0));
    let n = 0;
    for(const [unidad, lista] of unidades) for(const [icono, es, en] of lista){
      const id = prog + '-' + String(++n).padStart(2, '0');
      if(X.temas.some(t => t.id === id)) continue;
      X.temas.push({id, prog, unidad, icono, es, en:en || '', yt:'', vocab:[], frases:[], video:'', notas:'', orden:++orden});
    }
  }
}
// ---------- Versión 5: horario de diciembre de 2026 y Animación a la lectura ----------
// Se aplica una sola vez (marca X.horarioV5). Reemplaza las horas de todos los cursos por las del horario nuevo
// y oculta los cursos que quedan sin horas: son los que ya no da. No borra clases, temas, avance ni ideas.
function nuevoCambio(X, tipo, texto, t){
  X.cambios = Array.isArray(X.cambios) ? X.cambios : [];
  X.cambios.push({t:t || ahora(), tipo, texto});
  if(X.cambios.length > 40) X.cambios = X.cambios.slice(-40);
}
function nombreCursoEn(X, p){
  const pr = X.programas.find(q => q.id === p.prog), m = pr && X.materias.find(x => x.id === pr.materia);
  return (m ? m.corto + ' ' : '') + p.nombre;
}
// Usa la asignatura de lectura que ya exista (si Jonathan la creó a mano) o la crea
function asegurarLectura(X){
  const L = T2.lectura.materia;
  let m = X.materias.find(x => x.id === L.id) || X.materias.find(x => /lectura|animacion/.test(norm(x.nombre)));
  if(m) return {m, creada:false};
  m = {...L, hicimos:L.hicimos.slice(), color:colorLibre(T2.coloresMateria, X.materias.map(x => x.color))};
  X.materias.push(m);
  return {m, creada:true};
}
// Busca el curso del horario entre los de la app (por su id, o por asignatura, grado y paralelo); si no está, lo crea
function cursoParaHorario(X, spec, mid){
  const progDe = p => X.programas.find(q => q.id === p.prog);
  const materiaDe = p => (progDe(p) || {}).materia || '';
  const gradoDe = p => norm((progDe(p) || {}).nombre).replace(/\D/g, '');
  const letraDe = p => norm(p.nombre).split(' ').pop();
  let p = X.paralelos.find(x => x.id === spec.id && materiaDe(x) === mid)
    || X.paralelos.find(x => materiaDe(x) === mid && gradoDe(x) === spec.grado && letraDe(x) === spec.letra.toLowerCase());
  if(!p){ const cand = X.paralelos.filter(x => materiaDe(x) === mid && gradoDe(x) === spec.grado); if(cand.length === 1) p = cand[0]; }
  if(p) return p;
  let pr = X.programas.find(q => q.materia === mid && norm(q.nombre).replace(/\D/g, '') === spec.grado);
  if(!pr){
    pr = {id:mid + spec.grado, materia:mid, nombre:spec.grado + '.º'};
    if(X.programas.some(q => q.id === pr.id)) pr.id = 'g' + uid();
    X.programas.push(pr);
  }
  const m = X.materias.find(x => x.id === mid);
  const id = X.paralelos.some(x => x.id === spec.id) ? 'c' + uid() : spec.id;
  p = {id, prog:pr.id, nombre:pr.nombre + ' ' + spec.letra, color:m ? m.color : '#888', horario:[]};
  X.paralelos.push(p);
  X.est[id] = X.est[id] || {};
  return p;
}
// Los 12 temas del plan de lectura, solo si ese grado todavía no tiene temas
function sembrarTemasLectura(X, pid){
  if(X.temas.some(t => t.prog === pid)) return 0;
  let n = 0;
  for(const [unidad, lista] of T2.lectura.temas) for(const [icono, es, en] of lista){
    X.temas.push({id:pid + '-' + String(n + 1).padStart(2, '0'), prog:pid, unidad, icono, es, en:en || '', yt:'', vocab:[], frases:[], video:'', notas:'', orden:n});
    n++;
  }
  return n;
}
function aplicarHorarioV5(X){
  const H = T2.horarioDic2026, t = ahora();
  const lec = asegurarLectura(X);
  const cursos = {};
  for(const [k, spec] of Object.entries(H.cursos)) cursos[k] = cursoParaHorario(X, spec, spec.materia === 'lec' ? lec.m.id : spec.materia);
  const nTemasLec = cursos.lec9A ? sembrarTemasLectura(X, cursos.lec9A.prog) : 0;
  // El horario nuevo reemplaza al anterior
  for(const p of X.paralelos) p.horario = [];
  for(const [dia, hora, k] of H.celdas){ const p = cursos[k]; if(p && !p.horario.some(h => h.dia === dia && h.hora === hora)) p.horario.push({dia, hora}); }
  for(const [, hora] of H.celdas) if(!X.periodos.includes(hora)) X.periodos.push(hora);
  X.periodos.sort((a, b) => minutos(a) - minutos(b));
  // Los cursos del horario se muestran; los que no tienen ninguna hora se ocultan: ya no los da
  const usados = new Set(Object.values(cursos).map(p => p.id));
  const ocultos = [];
  for(const p of X.paralelos){
    if(usados.has(p.id)){ if(p.oculto){ p.oculto = false; delete p.ocultoEn; delete p.horarioAntes; } }
    else if(!p.oculto){ p.oculto = true; p.ocultoEn = t; p.horarioAntes = []; ocultos.push(nombreCursoEn(X, p)); }
  }
  nuevoCambio(X, 'horario', `Horario nuevo desde el ${fLarga(H.desde)} (${H.celdas.length} períodos por semana)`, t);
  if(lec.creada) nuevoCambio(X, 'nueva', `Asignatura nueva: ${lec.m.nombre} ${cursos.lec9A ? cursos.lec9A.nombre : ''}`.trim(), t);
  if(ocultos.length) nuevoCambio(X, 'oculto', `Ya no da: ${ocultos.join(', ')} (no están en el horario nuevo)`, t);
  X.aviso5 = {ocultos, lectura:lec.creada ? nTemasLec : -1, visto:!X.clases.length && !ocultos.length};
  X.horarioV5 = t;
}
function estadoInicial(){
  const X = {v:2, materias:[], programas:[],
    paralelos:['A','B','C'].map((l, i) => ({id:l, prog:'ing7', nombre:'7.º ' + l, color:COLORES[i], horario:[]})),
    temas:temasIngles(), est:{}, clases:[], periodos:T2.periodos.slice(), trimestres:T2.trimestres.map(t => ({...t})),
    ajustes:{vel:0.9, pausa:3, veces:1, voz:'', tema:'auto'}, ultCopia:0, ideas:[], ultJarvis:0, creado:ahora()};
  sembrarV2(X);
  return X;
}
// Deja cualquier dato (de la versión 1, de una copia o de la 2) listo para usar
function normalizar(X){
  if(!X || !Array.isArray(X.paralelos) || !Array.isArray(X.temas)) return null;
  X.est = X.est || {}; X.clases = Array.isArray(X.clases) ? X.clases : [];
  X.materias = Array.isArray(X.materias) ? X.materias : []; X.programas = Array.isArray(X.programas) ? X.programas : [];
  if(!X.v || X.v < 2){
    for(const p of X.paralelos) if(!p.prog) p.prog = 'ing7';
    for(const t of X.temas) if(!t.prog) t.prog = 'ing7';
    sembrarV2(X);
    X.v = 2;
  }
  X.ajustes = Object.assign({vel:0.9, pausa:3, veces:1, voz:'', tema:'auto'}, X.ajustes || {});
  for(const p of X.paralelos){ p.horario = p.horario || []; if(!X.est[p.id]) X.est[p.id] = {}; }
  for(const t of X.temas){ t.vocab = t.vocab || []; t.frases = t.frases || []; if(t.unidad == null) t.unidad = ''; t.notas = t.notas || ''; t.video = t.video || ''; t.en = t.en || ''; }
  for(const m of X.materias) if(!Array.isArray(m.hicimos)) m.hicimos = T2.hicimosGenerico.slice();
  if(!Array.isArray(X.periodos) || !X.periodos.length) X.periodos = T2.periodos.slice();
  if(!Array.isArray(X.trimestres) || !X.trimestres.length) X.trimestres = T2.trimestres.map(t => ({...t}));
  // Versión 3: ideas para adelantar y envío a Jarvis (se agregan vacías; nada de lo anterior cambia)
  X.ideas = Array.isArray(X.ideas) ? X.ideas : [];
  for(const i of X.ideas){
    i.docs = Array.isArray(i.docs) ? i.docs : []; i.material = Array.isArray(i.material) ? i.material : [];
    if(!(i.estado in ESTADOS_IDEA)) i.estado = 'nueva';
    i.titulo = i.titulo || ''; i.que = i.que || ''; i.para = i.para || ''; i.temaId = i.temaId || '';
  }
  X.ultJarvis = X.ultJarvis || 0;
  // Versión 5: cursos ocultos (ya no los da), registro de cambios para Jarvis y horario de diciembre
  X.cambios = Array.isArray(X.cambios) ? X.cambios : [];
  for(const p of X.paralelos){ p.oculto = !!p.oculto; if(p.oculto && !Array.isArray(p.horarioAntes)) p.horarioAntes = []; }
  if(!X.horarioV5) aplicarHorarioV5(X);
  return X;
}
let E;
function cargar(){
  let crudo = null, X = null;
  try{ crudo = localStorage.getItem(CLAVE); X = JSON.parse(crudo); }catch(e){ X = null; }
  const migra = !X || !X.v || X.v < 2;
  const migra5 = !X || !X.horarioV5;
  if(X && migra && crudo){ try{ if(!localStorage.getItem(CLAVE_ANTES_V2)) localStorage.setItem(CLAVE_ANTES_V2, crudo); }catch(e){} }
  // Copia intacta de lo que había antes del horario de diciembre, por si algo hiciera falta
  if(X && migra5 && crudo){ try{ if(!localStorage.getItem(CLAVE_ANTES_V5)) localStorage.setItem(CLAVE_ANTES_V5, crudo); }catch(e){} }
  E = normalizar(X) || normalizar(estadoInicial());
  if(migra || migra5) guardar();
}
function guardar(){
  try{ localStorage.setItem(CLAVE, JSON.stringify(E)); return true; }
  catch(e){ toast('No se pudo guardar: la memoria del navegador está llena. Guarda una copia y borra fotos viejas.'); return false; }
}

// ---------- Consultas ----------
const parPorId = id => E.paralelos.find(p => p.id === id);
const temaPorId = id => E.temas.find(t => t.id === id);
const progPorId = id => E.programas.find(p => p.id === id);
const matPorId = id => E.materias.find(m => m.id === id);
const matDeProg = pid => { const p = progPorId(pid); return p ? matPorId(p.materia) : null; };
const matDePar = id => { const p = parPorId(id); return p ? matDeProg(p.prog) : null; };
const temasProg = pid => E.temas.filter(t => t.prog === pid).sort((a, b) => a.orden - b.orden);
// Versión 5: un curso oculto es uno que ya no da. No sale en la barra, en Hoy, en el horario, en los mapas
// ni en el avance; sus clases y su avance se conservan y vuelve todo si se muestra otra vez.
const cursosProg = pid => E.paralelos.filter(p => p.prog === pid && !p.oculto).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
function cursosDe(mid, conOcultos){
  const progs = E.programas.filter(p => p.materia === mid).map(p => p.id);
  return E.paralelos.filter(p => progs.includes(p.prog) && (conOcultos || !p.oculto)).sort((a, b) => progs.indexOf(a.prog) - progs.indexOf(b.prog) || a.nombre.localeCompare(b.nombre, 'es'));
}
const programasDe = mid => E.programas.filter(p => p.materia === mid && E.paralelos.some(c => c.prog === p.id && !c.oculto));
const materiasActivas = () => E.materias.filter(m => cursosDe(m.id).length);
const cursosOcultos = () => E.paralelos.filter(p => p.oculto);
// Asignatura que ya no da: tiene cursos, pero todos están ocultos
const materiaOculta = m => !cursosDe(m.id).length && cursosDe(m.id, true).length > 0;
const horasSemana = mid => cursosDe(mid).reduce((s, p) => s + p.horario.length, 0);
const esIngles = t => { const m = t && matDeProg(t.prog); return !!m && m.id === 'ing'; };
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
  const p = parPorId(par); if(!p) return null;
  const enCurso = temasProg(p.prog).filter(t => estDe(par, t.id) === 'curso');
  if(!enCurso.length) return null;
  for(const c of clasesDe(par)) if(c.temaId && enCurso.some(t => t.id === c.temaId)) return temaPorId(c.temaId);
  return enCurso[0];
}
function siguienteTema(par){ const p = parPorId(par); return p ? temasProg(p.prog).find(t => !estDe(par, t.id)) || null : null; }
function temaSugerido(par){ const t = temaActual(par) || siguienteTema(par); return t ? t.id : ''; }
function deberPendiente(par, excepto){
  const c = clasesDe(par).find(x => x.deber && x.id !== excepto);
  return c && !c.deberRev ? c : null;
}
function clasesConTema(par, tema){ return E.clases.filter(c => c.par === par && c.temaId === tema && c.tipo === 'clase').length; }
function listos(par){ const p = parPorId(par); return p ? temasProg(p.prog).filter(t => estDe(par, t.id) === 'listo').length : 0; }
function totalTemas(par){ const p = parPorId(par); return p ? temasProg(p.prog).length : 0; }
// Temas cuya última clase anotada quedó en «hay que repasar»
function paraRepasar(par){
  const vistos = new Set(), res = [];
  for(const c of clasesDe(par)) if(c.tipo === 'clase' && c.temaId && !vistos.has(c.temaId)){
    vistos.add(c.temaId);
    if(c.como === 'repasar'){ const t = temaPorId(c.temaId); if(t) res.push(t); }
  }
  return res;
}
function nombrePar(id){ const p = parPorId(id); return p ? p.nombre : id; }
function nombreLargo(id){ const p = parPorId(id), m = matDePar(id); return p ? (m ? m.corto + ' ' : '') + p.nombre : id; }
function etiquetaCorta(p){ return cursosProg(p.prog).length > 1 ? p.nombre.split(' ').pop() : p.nombre; }
function badge(id, modo){
  const p = parPorId(id), m = p ? matDeProg(p.prog) : null;
  const txt = !p ? id : modo === 'sm' ? etiquetaCorta(p) : modo === 'largo' ? (m ? m.corto + ' ' : '') + p.nombre : p.nombre;
  return `<span class="badge${modo==='sm'?' sm':''}" style="background:${p?p.color:'#888'}">${esc(txt)}</span>`;
}
function textoEst(s){ return s === 'listo' ? 'terminado' : s === 'curso' ? 'en curso' : 'sin empezar'; }
const comoDe = v => T2.como.find(x => x[0] === v);

// ---------- Horario ----------
function clasesDelDia(dia){
  const l = [];
  for(const p of E.paralelos) if(!p.oculto) for(const h of p.horario) if(h.dia === dia) l.push({par:p.id, hora:h.hora});
  return l.sort((a, b) => minutos(a.hora) - minutos(b.hora));
}
// Une los períodos seguidos de la misma clase en un solo bloque
function bloquesDelDia(dia){
  const res = [];
  for(const x of clasesDelDia(dia)){
    const u = res[res.length - 1];
    if(u && u.par === x.par && minutos(x.hora) - minutos(u.horas[u.horas.length-1]) <= 50) u.horas.push(x.hora);
    else res.push({par:x.par, hora:x.hora, horas:[x.hora]});
  }
  return res;
}
function horarioHoy(){
  const d = new Date(), m = d.getHours()*60 + d.getMinutes();
  const lista = bloquesDelDia(d.getDay());
  let sig = false;
  for(const x of lista){
    const ini = minutos(x.hora), fin = minutos(x.horas[x.horas.length-1]) + 45;
    if(m >= ini - 10 && m < fin) x.estado = 'ahora';
    else if(m >= fin) x.estado = 'pasada';
    else if(!sig){ x.estado = 'siguiente'; sig = true; }
    else x.estado = '';
  }
  return lista;
}
// Registro de hoy que corresponde a un bloque del horario. Cada registro guarda la hora de su clase;
// los que no la tienen se reparten, en orden, entre los bloques de ese curso que quedan libres.
function registroDeBloque(x){
  const hoy = E.clases.filter(c => c.par === x.par && c.fecha === hoyISO()).sort((a, b) => a.creado - b.creado);
  const exacto = hoy.find(c => c.hora === x.hora); if(exacto) return exacto;
  const bloques = bloquesDelDia(new Date().getDay()).filter(b => b.par === x.par);
  const sinHora = hoy.filter(c => !c.hora || !bloques.some(b => b.hora === c.hora));
  const libres = bloques.filter(b => !hoy.some(c => c.hora === b.hora));
  const i = libres.findIndex(b => b.hora === x.hora);
  return i >= 0 ? sinHora[i] || null : null;
}
// Bloques de hoy que ya empezaron (o empiezan en 10 minutos)
function bloquesEmpezados(mid){
  const m = new Date().getHours()*60 + new Date().getMinutes();
  return horarioHoy().filter(x => minutos(x.hora) <= m + 10 && (!mid || (matDePar(x.par) || {}).id === mid));
}
// La clase que conviene anotar ahora: la última que ya empezó hoy y que aún no se anota
function bloqueDelMomento(mid){
  const hoy = bloquesEmpezados(mid);
  if(!hoy.length) return null;
  const sin = hoy.filter(x => !registroDeBloque(x));
  return (sin.length ? sin : hoy)[(sin.length ? sin : hoy).length - 1];
}
// Hora de la clase de hoy de un curso que todavía no tiene registro (para guardarla con la clase)
function horaParaHoy(par){
  const sin = bloquesEmpezados().filter(x => x.par === par && !registroDeBloque(x));
  return sin.length ? sin[sin.length - 1].hora : '';
}
function proximoDiaConClases(){
  const hoy = new Date().getDay();
  for(let k = 1; k <= 7; k++){ const dia = (hoy + k) % 7; if(clasesDelDia(dia).length) return {k, dia}; }
  return null;
}
function trimestreActual(){
  const h = hoyISO(), i = E.trimestres.findIndex(t => t.ini && t.fin && t.ini <= h && h <= t.fin);
  return i < 0 ? null : {n:i + 1, ini:E.trimestres[i].ini, fin:E.trimestres[i].fin};
}
function lineaTrimestre(){
  const t = trimestreActual(); if(!t) return '';
  const dias = Math.round((aFecha(t.fin) - aFecha(hoyISO())) / 86400000);
  const sem = Math.ceil((dias + 1) / 7);
  return `${ORD(t.n)} trimestre · ${sem <= 1 ? 'última semana' : 'quedan ' + sem + ' semanas'} (termina el ${aFecha(t.fin).getDate()} ${MESES_C[aFecha(t.fin).getMonth()]})`;
}

// ---------- Fotos y documentos (IndexedDB) ----------
// La base tiene tres cajones: «fotos» (pizarrón), «docs» (documentos de las ideas) y «entrada»
// (archivos que llegan desde otras apps con Compartir → Diario; los deja ahí el service worker).
// sw.js abre la misma base: si cambia la versión, hay que cambiarla en los dos archivos.
const BD_NOMBRE = 'diario_ingles_fotos', BD_VERSION = 2;
let BD = null;
function abrirBD(){
  if(BD) return Promise.resolve(BD);
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BD_NOMBRE, BD_VERSION);
    r.onupgradeneeded = () => { for(const s of ['fotos', 'docs', 'entrada']) if(!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
    r.onsuccess = () => { BD = r.result; BD.onversionchange = () => { try{ BD.close(); }catch(e){} BD = null; }; ok(BD); };
    r.onerror = () => mal(r.error);
  });
}
function almacen(nombre){
  const tx = async (modo, fn) => {
    const db = await abrirBD();
    return new Promise((ok, mal) => {
      const t = db.transaction(nombre, modo), req = fn(t.objectStore(nombre));
      t.oncomplete = () => ok(req ? req.result : undefined);
      t.onerror = () => mal(t.error); t.onabort = () => mal(t.error);
    });
  };
  return {
    put:(id, blob) => tx('readwrite', s => s.put(blob, id)),
    get:id => tx('readonly', s => s.get(id)),
    del:id => tx('readwrite', s => s.delete(id)),
    claves:() => tx('readonly', s => s.getAllKeys()),
    vaciar:() => tx('readwrite', s => s.clear()),
  };
}
const FDB = almacen('fotos'), DDB = almacen('docs'), EDB = almacen('entrada');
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
// Achica una foto. Las del pizarrón van a 1600 px; las páginas de libro a 2000 px para que se lea la letra.
async function comprimir(file, max = 1600, calidad = 0.78){
  try{
    const bmp = await createImageBitmap(file, {imageOrientation:'from-image'});
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    return await new Promise(r => cv.toBlob(b => r(b || file), 'image/jpeg', calidad));
  }catch(e){ return file; }
}
async function limpiarFotos(ids){
  const usadas = new Set(E.clases.flatMap(c => c.fotos || []));
  for(const id of ids) if(!usadas.has(id)){ await FDB.del(id).catch(() => {}); if(URLS[id]){ URL.revokeObjectURL(URLS[id]); delete URLS[id]; } }
}

// ---------- Ideas para adelantar (datos) ----------
// Una idea = un tema futuro que Jonathan quiere ir preparando, con lo que quiere que Jarvis le haga
// y, si hace falta, documentos (foto de la página del libro, PDF, Word).
const MATERIALES = ['Ficha', 'Guion de clase', 'Juego', 'Evaluación', 'Planificación', 'Material para imprimir'];
const ESTADOS_IDEA = {nueva:['Por enviar', 'warn'], enviada:['Enviada a Jarvis', ''], lista:['✓ Material listo', 'ok'], archivada:['Archivada', 'gris']};
const ORDEN_IDEA = {nueva:0, enviada:1, lista:2, archivada:3};
// Telegram no deja que un bot descargue archivos de más de 20 MB
const LIMITE_TG = 20 * 1048576;
const ideaPorId = id => E.ideas.find(i => i.id === id);
const progNombre = pid => { const p = progPorId(pid), m = p ? matPorId(p.materia) : null; return p ? (m ? m.corto + ' ' : '') + p.nombre : '(grado borrado)'; };
const progColor = pid => { const m = matDeProg(pid); return m ? m.color : '#888'; };
const matDeIdea = i => matDeProg(i.prog) || {};
const tituloIdea = i => i.titulo || (i.temaId && temaPorId(i.temaId) ? temaPorId(i.temaId).es : 'Idea sin título');
function ordenIdeas(l){
  return l.slice().sort((a, b) => (ORDEN_IDEA[a.estado] - ORDEN_IDEA[b.estado]) || (a.para || '9999').localeCompare(b.para || '9999') || (b.creado - a.creado));
}
function ideasActivas(mid){ return ordenIdeas(E.ideas.filter(i => i.estado !== 'archivada' && (!mid || matDeIdea(i).id === mid))); }
function tamTxt(n){ n = n || 0; return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
function icoDoc(tipo, nombre){
  const t = (tipo || '') + ' ' + (nombre || '').toLowerCase();
  return /pdf/.test(t) ? '📄' : /image|\.jpe?g|\.png|\.webp/.test(t) ? '🖼️' : /word|\.docx?\b/.test(t) ? '📝' : /presentation|powerpoint|\.pptx?\b/.test(t) ? '📊' : /sheet|excel|\.xlsx?\b/.test(t) ? '📈' : '📎';
}
// Chrome en Android solo deja compartir fotos, PDF, texto, audio y video. Word, PowerPoint o Excel
// se guardan igual, pero para mandarlos a Jarvis hay que hacerlo a mano desde la app Archivos.
function compartible(tipo, nombre){
  return /^(image\/(jpeg|png|webp|gif)|application\/pdf|text\/plain|audio\/|video\/)/.test(tipo || '') || (!tipo && /\.(pdf|jpe?g|png|webp|gif|txt)$/i.test(nombre || ''));
}
// Guarda un archivo en el cajón de documentos. Las fotos grandes se achican (2000 px) para que pesen poco.
async function guardarDoc(f, nombre){
  let b = f, n = (nombre || f.name || '').trim();
  const esFoto = /^image\//.test(f.type || '');
  if(!n) n = (esFoto ? 'pagina-' : 'documento-') + hoyISO() + '-' + uid().slice(-4) + (esFoto ? '.jpg' : '');
  if(esFoto && (f.size > 600 * 1024 || !/jpeg|png|webp|gif/.test(f.type))){
    b = await comprimir(f, 2000, 0.85);
    if(b !== f) n = n.replace(/\.[a-z0-9]{2,5}$/i, '') + '.jpg';
  }
  const id = 'd' + uid();
  await DDB.put(id, b);
  return {id, nombre:n, tipo:b.type || f.type || '', tam:b.size || 0, enviado:false};
}
// Borra del celular los documentos que ya no usa ninguna idea
async function borrarDocs(ids){
  const usados = new Set(E.ideas.flatMap(i => (i.docs || []).map(x => x.id)));
  for(const id of ids) if(!usados.has(id)) await DDB.del(id).catch(() => {});
}
// Próxima fecha (desde mañana) en que hay clase de ese grado según el horario
function proximaClaseDe(pid){
  const dias = new Set(cursosProg(pid).flatMap(p => p.horario.map(h => h.dia)));
  if(!dias.size) return '';
  const d = new Date();
  for(let k = 1; k <= 7; k++){ const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k); if(dias.has(x.getDay())) return iso(x); }
  return '';
}
const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
function cuandoTxt(ms){
  const d = new Date(ms), ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
  if(iso(d) === hoyISO()) return 'hoy a las ' + hhmm(d);
  if(iso(d) === iso(ayer)) return 'ayer a las ' + hhmm(d);
  return 'el ' + fCorta(iso(d));
}

// ---------- Voz (Inglés) ----------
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
const hojaCon = clave => $$('#capas .hoja').filter(x => x.dataset[clave]).pop();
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
// Diálogo con campos de texto. campos: [{k, label, v, ph, max, lista:[opciones]}]
function pedirDatos(titulo, campos, ok = 'Guardar', nota = ''){
  return new Promise(res => {
    let r = null;
    const d = abrirCapa(`<div class="dlg" role="dialog" aria-modal="true"><h3>${esc(titulo)}</h3>${nota ? `<p class="peq muted">${nota}</p>` : ''}
      ${campos.map(c => `<div class="campo"><label for="pd_${c.k}">${esc(c.label)}</label><input type="text" id="pd_${c.k}" value="${esc(c.v || '')}" placeholder="${esc(c.ph || '')}" ${c.max ? `maxlength="${c.max}"` : ''} autocomplete="off">
        ${c.lista && c.lista.length ? `<div class="chips">${[...new Set(c.lista)].map(o => `<button type="button" class="chip" data-llenar="pd_${c.k}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}</div>`).join('')}
      <div class="fila"><button class="btn ghost" data-r="0">Cancelar</button><button class="btn" data-r="1">${esc(ok)}</button></div></div>`,
      {cls:'dlg-fondo', alCerrar:() => res(r)});
    d.addEventListener('click', e => {
      // Las opciones que ya existen van como botones (en Android las sugerencias del teclado no las muestran todas)
      const ll = e.target.closest('[data-llenar]');
      if(ll){ const inp = $('#' + ll.dataset.llenar, d); if(inp) inp.value = ll.dataset.v; return; }
      const b = e.target.closest('[data-r]');
      if(b){ if(b.dataset.r === '1'){ r = {}; for(const c of campos) r[c.k] = ($('#pd_' + c.k, d).value || '').trim(); } cerrarCapa(); }
      else if(e.target === d) cerrarCapa();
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
// tab: 'hoy' o el id de una asignatura. seg: sección dentro de cada asignatura.
const U = {tab:'hoy', seg:{}, prog:{}, diarioPar:{}, abiertas:{}, q:''};
const segDe = mid => U.seg[mid] || 'cursos';

function render(){
  if(U.tab !== 'hoy' && !materiasActivas().some(m => m.id === U.tab)) U.tab = 'hoy';
  const m = U.tab === 'hoy' ? null : matPorId(U.tab);
  document.documentElement.style.setProperty('--mcol', m ? m.color : COLOR_HOY);
  const app = $('#app');
  app.innerHTML = m ? vMateria(m) : vHoy();
  pintarNav();
  const seg = m ? segDe(m.id) : '';
  $('#fab').hidden = !(!m || seg === 'cursos' || seg === 'diario');
  cargarFotos(app);
}
// Si hay más de 4 asignaturas, en la barra van las 3 con más horas en el horario (en su orden de siempre)
// y las demás quedan en «Más».
function navMaterias(){
  const ms = materiasActivas();
  if(ms.length <= 4) return {visibles:ms, extra:[]};
  const top = ms.slice().sort((a, b) => horasSemana(b.id) - horasSemana(a.id) || ms.indexOf(a) - ms.indexOf(b)).slice(0, 3);
  return {visibles:ms.filter(m => top.includes(m)), extra:ms.filter(m => !top.includes(m))};
}
function pintarNav(){
  const {visibles, extra} = navMaterias();
  const items = [{id:'hoy', nombre:'Hoy', ico:'hoy', color:COLOR_HOY}].concat(visibles.map(m => ({id:m.id, nombre:m.corto, ico:m.ico, color:m.color})));
  let h = items.map(it => `<button data-act="tab" data-tab="${esc(it.id)}" class="${U.tab===it.id?'on':''}" style="--c:${it.color}" ${U.tab===it.id?'aria-current="page"':''}><span class="ni">${navIco(it.ico)}</span><span class="lb">${esc(it.nombre)}</span></button>`).join('');
  if(extra.length) h += `<button data-act="mas" class="${extra.some(m => m.id === U.tab)?'on':''}"><span class="ni">${NAVI.mas}</span><span class="lb">Más</span></button>`;
  const nav = $('.nav-in');
  nav.style.gridTemplateColumns = `repeat(${items.length + (extra.length ? 1 : 0)},1fr)`;
  nav.innerHTML = h;
}

function avisoCopia(){
  const dc = haceDias(E.ultCopia);
  if(E.clases.length >= 3 && (dc === null || dc >= 7))
    return `<div class="aviso warn"><div>💾 ${dc === null ? 'Aún no guardas una copia de tu diario.' : 'Tu última copia es de hace ' + dc + ' días.'} Si se borran los datos del navegador, la copia es lo que te salva.</div>
      <div class="fila"><button class="btn sm" data-act="copia" data-fotos="1">Guardar copia ahora</button></div></div>`;
  return '';
}

// Aviso de una sola vez: qué cambió con el horario de diciembre (versión 5)
function avisoHorarioNuevo(){
  const a = E.aviso5;
  if(!a || a.visto) return '';
  const partes = [`🗓️ <b>Tu horario nuevo ya está cargado</b> (desde el ${esc(fLarga(T2.horarioDic2026.desde))}).`];
  if(a.lectura >= 0) partes.push(`Agregué <b>Animación a la lectura 9.º A</b>${a.lectura ? ' con los ' + a.lectura + ' temas de tu plan del trimestre' : ''}.`);
  if(a.ocultos.length) partes.push(`Oculté lo que ya no está en tu horario: <b>${a.ocultos.map(esc).join(', ')}</b>. No se borró nada de lo anotado; si alguna sí la das, muéstrala otra vez en Ajustes.`);
  partes.push('Jarvis se entera de estos cambios en tu próximo envío.');
  return `<div class="aviso"><div>${partes.join(' ')}</div>
    <div class="fila"><button class="btn sm soft" data-act="avisoHorario" data-v="ver">Ver mi horario</button>${a.ocultos.length ? '<button class="btn sm ghost" data-act="avisoHorario" data-v="ajustes">Revisar asignaturas</button>' : ''}<button class="btn sm ghost" data-act="avisoHorario" data-v="ok">Entendido</button></div></div>`;
}
function vHoy(){
  let h = `<div class="top"><div><h1>Diario de Clases</h1><div class="sub">${esc(fLarga(hoyISO()))}</div></div>
    <button class="icon-btn" data-act="ajustes" aria-label="Ajustes">${IC.engr}</button></div>`;
  h += avisoHorarioNuevo();
  h += avisoCopia();
  const tri = lineaTrimestre();
  if(tri) h += `<div class="tri">📅 ${esc(tri)}</div>`;
  const algun = E.paralelos.some(p => p.horario.length);
  const hh = horarioHoy();
  if(!algun){
    h += `<div class="aviso"><div>🕒 Copia tu horario en la app. Así cada día te dice qué clase te toca y, al anotar, la deja elegida.</div>
      <div class="fila"><button class="btn sm soft" data-act="horario">Llenar mi horario</button></div></div>`;
  }
  if(hh.length){
    h += `<section class="card"><h3>Hoy te toca</h3><div class="hoy-lista">${hh.map(x => filaHoy(x)).join('')}</div>
      <div class="peq muted">Al terminar cada clase, tócala para anotar qué diste.</div></section>`;
  } else if(algun){
    const pd = proximoDiaConClases();
    h += `<section class="card"><h3>Hoy no tienes clases en el horario</h3>${pd ? `<div class="peq muted">${pd.k === 1 ? 'Mañana' : 'El ' + DIAS[pd.dia]} te toca:</div>
      <div class="hoy-lista">${bloquesDelDia(pd.dia).map(x => filaHoy(x, true)).join('')}</div>` : ''}</section>`;
  }
  h += pendientesHTML();
  h += jarvisHTML();
  h += ideasHoyHTML();
  h += `<h3 class="sec-tit">Por asignatura</h3>`;
  for(const m of materiasActivas()) h += filaMateria(m);
  h += `<button class="btn ghost full" data-act="resumen" data-m="">📤 Enviar resumen de todas las asignaturas</button>`;
  return h;
}
function filaHoy(x, futuro){
  const p = parPorId(x.par); if(!p) return '';
  const m = matDePar(x.par);
  const hecha = !futuro && registroDeBloque(x);
  const act = temaActual(x.par), sig = siguienteTema(x.par);
  const tema = act ? 'Va en: ' + act.es : sig ? 'Próximo tema: ' + sig.es : 'Terminó la lista de temas';
  let tag = '';
  if(!futuro){
    if(hecha) tag = '<span class="tag ok">✓ Anotada</span>';
    else if(x.estado === 'ahora') tag = '<span class="tag">Ahora</span>';
    else if(x.estado === 'siguiente') tag = '<span class="tag gris">Siguiente</span>';
    else if(x.estado === 'pasada') tag = '<span class="tag warn">Falta anotar</span>';
  }
  const horas = x.horas.length > 1 ? `${esc(x.hora)}<small>${x.horas.length} períodos</small>` : esc(x.hora);
  const accion = futuro ? `data-act="tab" data-tab="${m ? esc(m.id) : 'hoy'}"` : hecha ? `data-act="editarClase" data-id="${hecha.id}"` : `data-act="anotar" data-par="${esc(p.id)}" data-hora="${esc(x.hora)}"`;
  return `<button class="hoy-fila" ${accion}>
    <span class="hora num">${horas}</span>
    <span class="hoy-tx"><span class="hoy-cab">${m ? `<span>${esc(m.icono)} ${esc(m.corto)}</span>` : ''}${badge(p.id)}</span><span class="hoy-tema">${esc(tema)}</span></span>
    ${tag}</button>`;
}
function pendientesHTML(){
  const hoyPars = horarioHoy().map(x => x.par);
  const items = [];
  for(const p of E.paralelos.filter(x => !x.oculto)){
    const np = notaProxima(p.id);
    if(np && hoyPars.includes(p.id)) items.push([0, `<div class="pend info">${badge(p.id, 'largo')}<span><b>Para hoy:</b> ${esc(np)}</span></div>`]);
    const d = deberPendiente(p.id);
    if(d) items.push([hoyPars.includes(p.id) ? 1 : 2, `<button class="pend" data-act="revisarDeber" data-id="${d.id}">${badge(p.id, 'largo')}<span><b>Deber por revisar:</b> ${esc(d.deber)} <span class="muted">(${esc(fCorta(d.fecha))})</span></span><span class="pend-ok">✓</span></button>`]);
  }
  if(!items.length) return '';
  items.sort((a, b) => a[0] - b[0]);
  return `<section class="card"><h3>Pendientes</h3><div class="pend-lista">${items.slice(0, 8).map(x => x[1]).join('')}</div>
    ${items.some(x => x[0]) ? '<div class="peq muted">Toca un deber cuando ya lo revisaste.</div>' : ''}</section>`;
}
// Aviso de lo que Jarvis todavía no tiene (clases anotadas o ideas nuevas desde el último envío)
function jarvisHTML(){
  const desde = E.ultJarvis || 0;
  const nCl = E.clases.filter(c => (c.mod || c.creado || 0) > desde).length;
  const nId = E.ideas.filter(i => i.estado === 'nueva').length;
  const nCa = E.cambios.filter(x => x.t > desde).length;
  if(!nCl && !nId && !nCa) return desde ? `<div class="tri">🤖 Jarvis está al día · último envío ${esc(cuandoTxt(desde))}</div>` : '';
  const partes = [nCl ? plural(nCl, 'clase anotada', 'clases anotadas') : '', nId ? plural(nId, 'idea nueva', 'ideas nuevas') : '', nCa ? 'los cambios de asignaturas y horario' : ''].filter(Boolean);
  return `<div class="aviso jarvis"><div>🤖 <b>Jarvis todavía no tiene:</b> ${listaY(partes)}. ${desde ? 'Último envío ' + esc(cuandoTxt(desde)) + '.' : 'Aún no le envías el diario.'}</div>
    <div class="fila"><button class="btn sm" data-act="enviarJarvis">📨 Enviar a Jarvis</button></div></div>`;
}
function ideaHTML(i){
  const [eTxt, eCls] = ESTADOS_IDEA[i.estado] || ESTADOS_IDEA.nueva;
  const vencida = i.para && i.para < hoyISO() && (i.estado === 'nueva' || i.estado === 'enviada');
  const extra = (i.material || []).map(x => `<span>${esc(x)}</span>`).join('') +
    (i.para ? `<span class="${vencida ? 'd' : ''}">Para: ${esc(fCorta(i.para))}</span>` : '') +
    ((i.docs || []).length ? `<span>📎 ${i.docs.length}</span>` : '');
  return `<button class="reg idea" data-act="abrirIdea" data-id="${esc(i.id)}">
    <div class="reg-cab"><span class="badge sm" style="background:${progColor(i.prog)}">${esc(progNombre(i.prog))}</span><span class="tag ${eCls}">${esc(eTxt)}</span></div>
    <div class="t">💡 ${esc(tituloIdea(i))}</div>
    ${i.que ? `<div class="r">${esc(i.que)}</div>` : ''}
    ${extra ? `<div class="mini-chips">${extra}</div>` : ''}</button>`;
}
function ideasHoyHTML(){
  const act = ideasActivas();
  return `<section class="card"><div class="card-cab"><h3>💡 Ideas para adelantar</h3>${act.length ? `<span class="tag gris">${act.length}</span>` : ''}</div>
    ${act.length ? `<div class="lista-ideas">${act.slice(0, 3).map(ideaHTML).join('')}</div>`
      : '<div class="peq muted">Anota los temas que quieres ir preparando. Puedes adjuntar la foto de la página, un PDF o un Word, y Jarvis te prepara un borrador.</div>'}
    <div class="${E.ideas.length ? 'fila2' : ''}"><button class="btn sm soft ${E.ideas.length ? '' : 'full'}" data-act="nuevaIdea">＋ Nueva idea</button>${E.ideas.length ? `<button class="btn sm ghost" data-act="verIdeas">Ver todas${E.ideas.length > 3 ? ' (' + E.ideas.length + ')' : ''}</button>` : ''}</div></section>`;
}
function filaMateria(m){
  const cs = cursosDe(m.id);
  return `<button class="mat-fila" data-act="tab" data-tab="${esc(m.id)}" style="--c:${m.color}">
    <span class="mat-ico">${esc(m.icono)}</span>
    <span class="mat-tx"><b>${esc(m.nombre)}</b>${cs.map(p => {
      const a = temaActual(p.id) || siguienteTema(p.id);
      return `<span class="mat-curso">${badge(p.id)}<span class="mc-tema">${esc(a ? a.es : 'Terminó la lista')}</span><span class="mc-num num">${listos(p.id)}/${totalTemas(p.id)}</span></span>`;
    }).join('')}</span><span class="chev">›</span></button>`;
}

function vMateria(m){
  const cs = cursosDe(m.id), seg = segDe(m.id);
  let h = `<div class="top"><div><h1>${esc(m.icono)} ${esc(m.nombre)}</h1><div class="sub">${cs.map(p => esc(p.nombre)).join(' · ')}</div></div>
    <button class="icon-btn" data-act="ajustes" aria-label="Ajustes">${IC.engr}</button></div>`;
  const segs = [['cursos','Cursos'],['temas','Temas'],['diario','Diario'],['ideas','Ideas']].concat(m.id === 'ing' ? [['frases','Frases']] : []);
  h += `<div class="seg" role="tablist">${segs.map(([v, n]) => `<button role="tab" aria-selected="${seg===v}" class="${seg===v?'on':''}" data-act="seg" data-v="${v}">${n}</button>`).join('')}</div>`;
  if(seg === 'temas') h += vTemas(m);
  else if(seg === 'diario') h += vDiario(m, cs);
  else if(seg === 'ideas') h += vIdeas(m);
  else if(seg === 'frases' && m.id === 'ing') h += vFrases();
  else h += vCursos(m, cs);
  return h;
}
function vCursos(m, cs){
  let h = '';
  if(m.id === 'ing' && HAY_VOZ && VOZ.cargada && !VOZ.lista.length)
    h += `<div class="aviso warn"><div>🔇 Tu celular no tiene una voz en inglés, así que los botones 🔊 no van a sonar bien. En los Ajustes del celular busca «Salida de texto a voz» e instala el idioma <b>Inglés (Estados Unidos)</b>.</div></div>`;
  const tri = lineaTrimestre();
  if(tri) h += `<div class="tri">📅 ${esc(tri)}</div>`;
  // Paralelos del mismo grado que van desparejos
  for(const pr of programasDe(m.id)){
    const cc = cursosProg(pr.id);
    if(cc.length < 2 || !E.clases.some(c => cc.some(p => p.id === c.par))) continue;
    const cuenta = cc.map(p => ({p, n:listos(p.id)})).sort((a, b) => b.n - a.n);
    const dif = cuenta[0].n - cuenta[cuenta.length-1].n;
    if(dif >= 1){
      const atras = cuenta.filter(x => x.n === cuenta[cuenta.length-1].n).map(x => x.p.nombre).join(' y ');
      h += `<div class="aviso"><div>⚖️ <b>${esc(atras)}</b> ${atras.includes(' y ')?'van':'va'} ${plural(dif, 'tema', 'temas')} detrás de <b>${esc(cuenta[0].p.nombre)}</b>. Míralo en Temas.</div></div>`;
    }
  }
  for(const p of cs) h += tarjetaPar(p);
  h += `<button class="btn ghost full" data-act="resumen" data-m="${esc(m.id)}">📤 Enviar resumen de ${esc(m.corto)}</button>`;
  return h;
}
function tarjetaPar(p){
  const ult = ultimoRegistro(p.id), ultC = ultimaClase(p.id);
  const act = temaActual(p.id), sig = siguienteTema(p.id);
  const tot = totalTemas(p.id), ls = listos(p.id), nCl = E.clases.filter(c => c.par === p.id && c.tipo === 'clase').length;
  const pend = deberPendiente(p.id), rep = paraRepasar(p.id);
  const sinNada = !nCl && !ls && !act;
  let tema;
  if(act) tema = `<div class="par-tema"><span class="ico">${esc(act.icono)}</span><div><b>${esc(act.es)}</b><span>En curso · ${plural(clasesConTema(p.id, act.id), 'clase', 'clases')}</span></div></div>`;
  else if(sig) tema = `<div class="par-tema"><span class="ico">${esc(sig.icono)}</span><div><b>Próximo tema: ${esc(sig.es)}</b><span>Todavía no empieza</span></div></div>`;
  else tema = `<div class="par-tema"><span class="ico">🎉</span><div><b>Terminó todos los temas</b></div></div>`;
  const temaBtn = act || sig;
  return `<section class="par">
    <div class="par-head">${badge(p.id)}<div class="ult">${ult ? 'Última clase<br><b>' + esc(fCorta((ultC || ult).fecha)) + '</b>' : 'Sin clases<br>anotadas'}</div></div>
    <div class="par-body">${tema}
      ${sinNada && tot ? `<button class="btn sm soft" data-act="voyAqui" data-prog="${esc(p.prog)}" data-par="${esc(p.id)}">📍 ¿En qué tema vas? Márcalo en un toque</button>` : ''}
      ${notaProxima(p.id) ? `<div class="nota"><b>Para la próxima:</b> ${esc(notaProxima(p.id))}</div>` : ''}
      ${pend ? `<button class="nota deber" data-act="revisarDeber" data-id="${pend.id}"><b>Deber por revisar:</b> ${esc(pend.deber)} <span class="muted">(${esc(fCorta(pend.fecha))})</span></button>` : ''}
      ${rep.length ? `<div class="nota repasar"><b>🔁 Para repasar:</b> ${rep.map(t => esc(t.es)).join(', ')}</div>` : ''}
      <div class="barra"><i style="width:${tot ? Math.round(ls/tot*100) : 0}%;background:${p.color}"></i></div>
      <div class="par-pie"><span>${ls} de ${tot} temas terminados${tot - ls > 0 ? ' · faltan ' + (tot - ls) : ''}</span><span>${plural(nCl, 'clase', 'clases')}</span></div>
    </div>
    <div class="par-acc">
      <button data-act="anotar" data-par="${esc(p.id)}">Anotar clase</button>
      ${temaBtn ? `<button data-act="abrirTema" data-id="${temaBtn.id}">Ver tema</button>` : ''}
      <button data-act="verDiario" data-par="${esc(p.id)}">Diario</button>
    </div></section>`;
}

// Mapa de temas: filas = temas (agrupados por unidad), columnas = paralelos
function progElegido(m){
  const progs = programasDe(m.id);
  let pid = U.prog[m.id];
  if(!progs.some(p => p.id === pid)) pid = progs[0] ? progs[0].id : null;
  U.prog[m.id] = pid;
  return pid;
}
function gruposDe(temas){
  const g = [];
  for(const t of temas){ const u = t.unidad || ''; const ult = g[g.length - 1]; if(ult && ult.u === u) ult.temas.push(t); else g.push({u, temas:[t]}); }
  return g;
}
function vTemas(m){
  const progs = programasDe(m.id), pid = progElegido(m);
  if(!pid) return '<div class="vacio">Esta asignatura no tiene cursos. Agrégalos en Ajustes.</div>';
  let h = '';
  if(progs.length > 1) h += `<div class="chips">${progs.map(p => `<button class="chip ${p.id===pid?'on':''}" data-act="prog" data-v="${esc(p.id)}">${esc(m.corto)} ${esc(p.nombre)}</button>`).join('')}</div>`;
  const cc = cursosProg(pid), temas = temasProg(pid);
  const cols = `grid-template-columns:1fr repeat(${cc.length}, ${cc.length > 1 ? 50 : 66}px)`;
  h += `<div class="mapa"><div class="mapa-fila cab" style="${cols}"><span style="padding-left:12px">Tema</span>${cc.map(p => `<span class="celda" style="border-left:none">${badge(p.id, 'sm')}</span>`).join('')}</div>`;
  for(const g of gruposDe(temas)){
    const clave = pid + '|' + g.u;
    const completo = g.temas.every(t => cc.every(p => estDe(p.id, t.id) === 'listo'));
    const abierto = g.u ? (U.abiertas[clave] ?? !completo) : true;
    if(g.u) h += `<button class="mapa-fila uni" style="${cols}" data-act="uni" data-k="${esc(clave)}" aria-expanded="${abierto}"><span class="uni-n"><span class="flecha">${abierto ? '▾' : '▸'}</span>${esc(g.u)}</span>${cc.map(p => `<span class="celda num">${g.temas.filter(t => estDe(p.id, t.id) === 'listo').length}/${g.temas.length}</span>`).join('')}</button>`;
    if(!abierto) continue;
    for(const t of g.temas){
      h += `<div class="mapa-fila" style="${cols}"><button class="mapa-tema" data-act="abrirTema" data-id="${t.id}"><span class="ico">${esc(t.icono)}</span><span class="n">${esc(t.es)}</span></button>` +
        cc.map(p => { const s = estDe(p.id, t.id); return `<button class="celda" data-act="ciclo" data-par="${esc(p.id)}" data-tema="${t.id}" aria-label="${esc(p.nombre)}: ${textoEst(s)}"><span class="est ${s}" style="color:${p.color}"></span></button>`; }).join('') + `</div>`;
    }
  }
  if(!temas.length) h += `<div class="vacio">Todavía no hay temas. Agrega el primero.</div>`;
  h += `</div><div class="leyenda"><span><span class="est"></span>Sin empezar</span><span><span class="est curso"></span>En curso</span><span><span class="est listo"></span>Terminado</span></div>
    <div class="peq muted">Se marca solo al anotar clases. Para corregir, toca el círculo. Toca el nombre del tema para ver sus notas${m.id === 'ing' ? ', vocabulario y audio' : ''}.</div>
    <div class="fila2"><button class="btn ghost" data-act="voyAqui" data-prog="${esc(pid)}">📍 Marcar avance</button><button class="btn ghost" data-act="editarTema" data-prog="${esc(pid)}">＋ Agregar tema</button></div>`;
  return h;
}
function vDiario(m, cs){
  const sel = cs.some(p => p.id === U.diarioPar[m.id]) ? U.diarioPar[m.id] : 'todos';
  let h = '';
  if(cs.length > 1) h += `<div class="chips"><button class="chip ${sel==='todos'?'on':''}" data-act="diarioPar" data-par="todos">Todos</button>` +
    cs.map(p => `<button class="chip par-chip ${sel===p.id?'on':''}" data-act="diarioPar" data-par="${esc(p.id)}"><span class="pt" style="background:${p.color}"></span>${esc(p.nombre)}</button>`).join('') + `</div>`;
  const ids = new Set(cs.map(p => p.id));
  const lista = E.clases.filter(c => ids.has(c.par) && (sel === 'todos' || c.par === sel)).sort(ordenClase);
  if(!lista.length) h += `<div class="vacio">Todavía no hay clases anotadas${sel !== 'todos' ? ' en ' + esc(nombrePar(sel)) : ''}.<br>Toca <b>＋ Anotar clase</b> al terminar cada clase.</div>`;
  let mes = '';
  for(const c of lista){
    const mm = c.fecha.slice(0, 7);
    if(mm !== mes){ mes = mm; const d = aFecha(c.fecha); h += `<div class="mes-tit">${MESES[d.getMonth()]} ${d.getFullYear()}</div>`; }
    h += registroHTML(c);
  }
  return h;
}
function vIdeas(m){
  const todas = ordenIdeas(E.ideas.filter(i => matDeIdea(i).id === m.id));
  const act = todas.filter(i => i.estado !== 'archivada'), arch = todas.filter(i => i.estado === 'archivada');
  let h = `<button class="btn soft full" data-act="nuevaIdea" data-m="${esc(m.id)}">＋ Nueva idea de ${esc(m.corto)}</button>`;
  if(!todas.length) h += `<div class="vacio">Todavía no hay ideas de ${esc(m.corto)}.<br>Anota un tema que quieras ir preparando y, si quieres, adjunta la página del libro o un documento.</div>`;
  h += act.map(ideaHTML).join('');
  if(arch.length) h += `<details class="plega"><summary>📦 Archivadas (${arch.length})</summary><div class="dentro lista-ideas">${arch.map(ideaHTML).join('')}</div></details>`;
  return h;
}
function registroHTML(c){
  const t = c.temaId ? temaPorId(c.temaId) : null;
  const titulo = c.tipo === 'sin' ? `No hubo clase${c.motivo ? ' · ' + esc(c.motivo) : ''}` : t ? `${esc(t.icono)} ${esc(t.es)}` : (c.temaId ? '(tema borrado)' : 'Clase sin tema');
  const chips = (c.hicimos || []).map(x => `<span>${esc(x)}</span>`).join('');
  const co = comoDe(c.como);
  const extra = [co ? `<span class="${c.como==='repasar'?'d':c.como==='bien'?'ok':''}">${co[1]} ${esc(co[2])}</span>` : '',
    c.deber ? `<span class="${c.deberRev?'ok':'d'}">${c.deberRev?'✓ ':''}Deber: ${esc(c.deber)}</span>` : '', (c.fotos||[]).length ? `<span>📷 ${c.fotos.length}</span>` : ''].join('');
  return `<button class="reg ${c.tipo==='sin'?'sin':''}" data-act="editarClase" data-id="${c.id}">
    <div class="reg-cab">${badge(c.par, 'sm')}<span class="f">${esc(fCorta(c.fecha))}</span></div>
    <div class="t">${titulo}</div>
    ${chips ? `<div class="mini-chips">${chips}</div>` : ''}
    ${c.resumen ? `<div class="r">${esc(c.resumen)}</div>` : ''}
    ${c.funciono ? `<div class="r"><b>Funcionó:</b> ${esc(c.funciono)}</div>` : ''}
    ${c.proximo ? `<div class="r"><b>Próxima:</b> ${esc(c.proximo)}</div>` : ''}
    ${extra ? `<div class="mini-chips">${extra}</div>` : ''}</button>`;
}

function palabraHTML(p, origen){
  return `<div class="palabra"><div class="txt">${origen ? `<div class="origen">${esc(origen)}</div>` : ''}<div class="en">${esc(p.en)}</div>${p.fig ? `<div class="fig">${esc(p.fig)}</div>` : ''}<div class="es">${esc(p.es)}</div></div>
    <button class="parla" data-act="hablar" data-t="${esc(p.say || p.en)}" aria-label="Escuchar ${esc(p.en)}">${IC.parla}</button></div>`;
}
function vFrases(){
  return `<div class="sub muted" style="margin:-4px 2px 0">Lo que dices en clase, con audio</div>
    <label class="buscar">${IC.lupa}<input type="search" id="qBuscar" placeholder="¿Cómo se dice…? (español o inglés)" value="${esc(U.q)}" autocomplete="off"></label>
    <div id="resBuscar">${resultadosBusqueda()}</div>`;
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
  for(const t of E.temas.filter(esIngles).sort((a, b) => a.orden - b.orden)) for(const p of t.vocab.concat(t.frases)) if(norm(p.en).includes(q) || norm(p.es).includes(q)) res.push([p, t.icono + ' ' + t.es]);
  if(!res.length){
    const enc = encodeURIComponent(U.q.trim());
    return `<div class="card"><div>No está en la app. Con internet puedes buscarlo en el traductor:</div>
      <div class="chips"><a class="btn sm soft" href="https://translate.google.com/?sl=es&tl=en&text=${enc}&op=translate" target="_blank" rel="noopener">Español → Inglés</a>
      <a class="btn sm ghost" href="https://translate.google.com/?sl=en&tl=es&text=${enc}&op=translate" target="_blank" rel="noopener">Inglés → Español</a></div>
      <div class="peq muted">Si la palabra te sirve, agrégala a un tema (Temas → el tema → ✎ Editar).</div></div>`;
  }
  return `<div class="card" style="gap:0"><div class="peq muted" style="padding-bottom:4px">${plural(res.length, 'resultado', 'resultados')}</div>${res.slice(0, 60).map(r => palabraHTML(r[0], r[1])).join('')}</div>`;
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
  const ing = esIngles(t), cc = cursosProg(t.prog);
  const estados = cc.map(p => `<span class="chip par-chip" style="pointer-events:none"><span class="pt" style="background:${p.color}"></span>${esc(p.nombre)}: ${textoEst(estDe(p.id, t.id))}</span>`).join('');
  const usadas = E.clases.filter(c => c.temaId === t.id && c.tipo === 'clase').sort(ordenClase);
  const m = matDeProg(t.prog), pr = progPorId(t.prog);
  let h = cabecera(`${esc(t.icono)} ${esc(t.es)}`, `<button class="icon-btn" data-act="editarTema" data-id="${t.id}" aria-label="Editar tema">${IC.lapiz}</button>`) +
    `<div class="hoja-cuerpo"><div class="hoja-in">`;
  if(t.en) h += `<div class="muted" style="font-weight:700">${esc(t.en)}</div>`;
  if(!ing && m) h += `<div class="peq muted">${esc(m.nombre)} ${esc(pr ? pr.nombre : '')}${t.unidad ? ' · ' + esc(t.unidad) : ''}</div>`;
  h += `<div class="chips">${estados}</div>`;
  if(ing){
    h += `<div class="acciones3">
      <button class="btn" data-act="repetir" data-id="${t.id}"><span class="e">🔁</span>Escuchar y repetir</button>
      <button class="btn soft" data-act="practicar" data-id="${t.id}"><span class="e">🃏</span>Practicar yo</button>
      <button class="btn soft" data-act="video" data-id="${t.id}"><span class="e">📺</span>Buscar video</button>
    </div>
    <details class="plega"><summary>💡 Idea de clase (paso a paso)</summary><div class="dentro">${C.guiaClase.map(g => `<div class="paso"><span class="e">${g[0]}</span><span><b>${esc(g[1])}</b>${esc(g[2])}</span></div>`).join('')}</div></details>
    <section class="card" style="gap:0"><h3 style="margin-bottom:6px">Vocabulario (${t.vocab.length})</h3>${t.vocab.length ? t.vocab.map(p => palabraHTML(p)).join('') : '<div class="muted peq">Sin palabras. Toca ✎ para agregar.</div>'}</section>
    ${t.frases.length ? `<section class="card" style="gap:0"><h3 style="margin-bottom:6px">Frases modelo</h3>${t.frases.map(p => palabraHTML(p)).join('')}</section>` : ''}`;
  }
  h += `<section class="card"><h3>${ing ? 'Mi video' : 'Mi material (enlace)'}</h3>
      ${t.video ? `<a class="btn soft" href="${esc(t.video)}" target="_blank" rel="noopener">▶ Abrir ${ing ? 'mi video' : 'el enlace'}</a>` : ''}
      <div class="campo"><input type="url" id="tVideo" placeholder="${ing ? 'Pega aquí el enlace del video que usas' : 'Video, documento o PDF que usas (opcional)'}" value="${esc(t.video)}"></div>
      <button class="btn sm ghost" data-act="guardarVideo" data-id="${t.id}">Guardar enlace</button></section>
    <section class="card"><h3>Mis notas del tema</h3>
      <div class="campo con-mic"><textarea id="tNotas" placeholder="Qué funcionó, qué costó, ideas para la próxima vez…">${esc(t.notas)}</textarea>${micBtn('tNotas')}</div>
      <div class="peq muted">Se guarda solo.</div></section>
    <section class="card"><h3>Clases donde lo diste</h3>
      ${usadas.length ? `<div class="chips">${usadas.map(c => { const p = parPorId(c.par), co = comoDe(c.como);
        return `<button class="chip par-chip" data-act="editarClase" data-id="${c.id}"><span class="pt" style="background:${p ? p.color : '#888'}"></span>${esc(p ? etiquetaCorta(p) : c.par)} · ${esc(fCorta(c.fecha))}${co ? ' ' + co[1] : ''}</button>`; }).join('')}</div>` : '<div class="muted peq">Todavía no lo anotas en ninguna clase.</div>'}</section>
  </div></div>`;
  d.innerHTML = h;
  const notas = $('#tNotas', d);
  let tN;
  notas.addEventListener('input', () => { clearTimeout(tN); tN = setTimeout(() => { t.notas = notas.value; guardar(); }, 500); });
  notas.addEventListener('blur', () => { t.notas = notas.value; guardar(); });
}

// ---------- Escuchar y repetir (Inglés) ----------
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

// ---------- Practicar yo (tarjetas, Inglés) ----------
let P = null;
function abrirPracticar(id){
  const t = temaPorId(id); if(!t) return;
  const items = t.vocab.concat(t.frases);
  if(!items.length){ toast('Este tema no tiene palabras todavía'); return; }
  const cola = items.map((x, i) => i).sort(() => Math.random() - .5);
  P = {t, items, cola, ver:false, primera:0, fallo:new Set(), total:items.length};
  abrirCapa('', {cls:'modo', alCerrar:() => { try{ speechSynthesis.cancel(); }catch(e){} P = null; }});
  pintarPracticar();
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
function abrirForm(id, parPre, mid, horaPre){
  const c = id ? E.clases.find(x => x.id === id) : null;
  if(id && !c) return;
  if(c){
    F = {id:c.id, pars:[c.par], fecha:c.fecha, tipo:c.tipo, motivo:c.motivo || '', temaId:c.temaId || '', terminado:estDe(c.par, c.temaId) === 'listo',
      hora:c.hora || '', hicimos:(c.hicimos || []).slice(), como:c.como || '', resumen:c.resumen || '', funciono:c.funciono || '', deber:c.deber || '', proximo:c.proximo || '', fotos:(c.fotos || []).slice(),
      nuevas:[], quitadas:[], cerrar:{}, revisar:{}, temaManual:true, pedir:false};
  } else {
    const bm = parPre ? null : bloqueDelMomento(mid);
    let p = parPre || (bm && bm.par), hora = parPre ? horaPre || '' : bm ? bm.hora : '';
    if(!p && mid){ const cs = cursosDe(mid); if(cs.length === 1) p = cs[0].id; }
    F = {id:null, pars:p ? [p] : [], horaPar:p || '', hora, fecha:hoyISO(), tipo:'clase', motivo:'', temaId:p ? temaSugerido(p) : '', terminado:false,
      hicimos:[], como:'', resumen:'', funciono:'', deber:'', proximo:'', fotos:[], nuevas:[], quitadas:[], cerrar:{}, revisar:{}, temaManual:false, pedir:false};
  }
  const d = abrirCapa('', {alCerrar:() => {
    if(F && !F.guardado && F.nuevas.length) limpiarFotos(F.nuevas);
    if(REC) try{ REC.stop(); }catch(e){}
    F = null;
  }});
  d.dataset.form = '1';
  d.innerHTML = cabecera(c ? 'Editar clase' : 'Anotar clase') + `<div class="hoja-cuerpo"><div class="hoja-in" id="fCuerpo"></div></div>
    <footer class="hoja-pie"><div class="in"><button class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn" data-act="guardarClase">Guardar</button></div></footer>`;
  pintarForm();
}
function leerForm(){
  if(!F) return;
  const v = s => { const e = document.getElementById(s); return e ? e.value : null; };
  const fe = v('fFecha'); if(fe !== null) F.fecha = fe;
  for(const [k, s] of [['resumen','fResumen'],['funciono','fFunciono'],['deber','fDeber'],['proximo','fProximo']]){ const x = v(s); if(x !== null) F[k] = x; }
  const tm = v('fTema'); if(tm !== null) F.temaId = tm;
  const tr = document.getElementById('fTerminado'); if(tr) F.terminado = tr.checked;
  const pd = document.getElementById('fPedir'); if(pd) F.pedir = pd.checked;
}
function opcionesTemas(pid, sel, par){
  let h = '', abierto = false, u = null;
  for(const t of temasProg(pid)){
    const un = t.unidad || '';
    if(un !== u){ if(abierto){ h += '</optgroup>'; abierto = false; } if(un){ h += `<optgroup label="${esc(un)}">`; abierto = true; } u = un; }
    const s = par ? estDe(par, t.id) : '';
    h += `<option value="${t.id}" ${sel===t.id?'selected':''}>${esc(t.icono)} ${esc(t.es)}${s ? ' — ' + textoEst(s) : ''}</option>`;
  }
  if(abierto) h += '</optgroup>';
  return h;
}
function pintarForm(){
  const cu = $('#fCuerpo'); if(!cu || !F) return;
  const scroll = cu.parentElement.scrollTop;
  const editando = !!F.id;
  const p0 = F.pars[0], cur0 = p0 ? parPorId(p0) : null, m0 = p0 ? matDePar(p0) : null;
  const ph = PH[m0 ? m0.id : ''] || PH.otro;
  let h = `<div class="campo"><span class="lbl">${editando ? 'Curso' : 'Curso · si diste lo mismo en otro paralelo, elígelo también'}</span><div class="grupo-cursos">` +
    materiasActivas().map(m => `<div class="gc-fila"><span class="gc-m">${esc(m.icono)} ${esc(m.corto)}</span><div class="chips">${cursosDe(m.id).map(p =>
      `<button class="chip par-chip ${F.pars.includes(p.id)?'on':''}" data-act="fPar" data-par="${esc(p.id)}"><span class="pt" style="background:${p.color}"></span>${esc(p.nombre)}</button>`).join('')}</div></div>`).join('') +
    // Al editar una clase vieja de un curso que ya no da, ese curso aparece aparte
    F.pars.map(parPorId).filter(p => p && p.oculto).map(p => `<div class="gc-fila"><span class="gc-m">🙈 Ya no la doy</span><div class="chips"><button class="chip par-chip on" data-act="fPar" data-par="${esc(p.id)}"><span class="pt" style="background:${p.color}"></span>${esc(nombreLargo(p.id))}</button></div></div>`).join('') + `</div></div>
    <div class="campo"><label for="fFecha">Fecha</label><input type="date" id="fFecha" value="${esc(F.fecha)}" max="${hoyISO()}"><span class="fecha-dia" id="fDia">${F.fecha ? esc(fLarga(F.fecha)) : ''}</span></div>
    <div class="seg"><button class="${F.tipo==='clase'?'on':''}" data-act="fTipo" data-v="clase">Hubo clase</button><button class="${F.tipo==='sin'?'on':''}" data-act="fTipo" data-v="sin">No hubo clase</button></div>`;

  if(F.tipo === 'sin'){
    h += `<div class="campo"><span class="lbl">¿Por qué?</span><div class="chips">${C.motivosSin.map(m => `<button class="chip ${F.motivo===m?'on':''}" data-act="fMotivo" data-v="${esc(m)}">${esc(m)}</button>`).join('')}</div></div>
      <div class="campo con-mic"><label for="fResumen">Detalle (opcional)</label><textarea id="fResumen" placeholder="Ej.: Hubo minuto cívico y no alcanzó el tiempo.">${esc(F.resumen)}</textarea>${micBtn('fResumen', 32)}</div>`;
  } else if(!cur0){
    h += `<div class="aviso"><div>👆 Elige primero el curso para ver sus temas.</div></div>`;
  } else {
    h += `<div class="campo"><label for="fTema">Tema</label><select id="fTema"><option value="">— Sin tema —</option>${opcionesTemas(cur0.prog, F.temaId, p0)}</select>
      ${F.temaId ? `<label class="check"><input type="checkbox" id="fTerminado" ${F.terminado?'checked':''}><span><b>Terminé este tema</b> ${F.pars.length > 1 ? 'en los paralelos elegidos' : ''}<br><span class="muted peq">Si aún falta, déjalo sin marcar: quedará «en curso».</span></span></label>` : ''}</div>`;
    // Temas en curso distintos al elegido: ofrecer darlos por terminados
    if(!editando && F.temaId){
      const otros = [];
      for(const par of F.pars){ const a = temaActual(par); if(a && a.id !== F.temaId) otros.push([par, a]); }
      if(otros.length) h += otros.map(([par, a]) => `<label class="check"><input type="checkbox" data-act="fCerrar" data-k="${esc(par)}|${a.id}" ${F.cerrar[par + '|' + a.id] ? 'checked' : ''}><span>En <b>${esc(nombreLargo(par))}</b> sigue «en curso»: ${esc(a.icono)} ${esc(a.es)}. <b>Darlo por terminado</b></span></label>`).join('');
    }
    const lista = (m0 && m0.hicimos) || T2.hicimosGenerico;
    h += `<div class="campo"><span class="lbl">¿Qué hicimos?</span><div class="chips">${lista.concat(F.hicimos.filter(x => !lista.includes(x))).map(x => `<button class="chip ${F.hicimos.includes(x)?'on':''}" data-act="fHice" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
      <div class="campo"><span class="lbl">¿Cómo les fue? (opcional)</span><div class="chips">${T2.como.map(([v, e, n]) => `<button class="chip ${F.como===v?'on':''}" data-act="fComo" data-v="${v}">${e} ${esc(n)}</button>`).join('')}</div></div>
      <div class="campo con-mic"><label for="fResumen">Resumen de la clase</label><textarea id="fResumen" placeholder="${esc(ph.resumen)}">${esc(F.resumen)}</textarea>${micBtn('fResumen', 32)}</div>
      <div class="campo con-mic"><label for="fFunciono">✨ Qué funcionó bien (opcional)</label><input type="text" id="fFunciono" value="${esc(F.funciono)}" placeholder="Ej.: El juego de las tarjetas los enganchó">${micBtn('fFunciono', 32)}</div>`;
    // Deber anterior por revisar
    for(const par of F.pars){
      const dp = deberPendiente(par, F.id);
      if(dp) h += `<label class="check warn"><input type="checkbox" data-act="fRevisar" data-id="${dp.id}" ${F.revisar[dp.id]?'checked':''}><span><b>${esc(nombreLargo(par))}</b> tenía deber del ${esc(fCorta(dp.fecha))}: «${esc(dp.deber)}». <b>Ya lo revisé</b></span></label>`;
    }
    h += `<div class="campo con-mic"><label for="fDeber">Deber que envié (opcional)</label><input type="text" id="fDeber" value="${esc(F.deber)}" placeholder="${esc(ph.deber)}">${micBtn('fDeber', 32)}</div>`;
  }
  h += `<div class="campo con-mic"><label for="fProximo">Para la próxima clase (opcional)</label><input type="text" id="fProximo" value="${esc(F.proximo)}" placeholder="Ej.: Terminar la actividad y revisar el deber">${micBtn('fProximo', 32)}</div>`;
  if(!editando && F.tipo === 'clase' && F.temaId)
    h += `<label class="check"><input type="checkbox" id="fPedir" ${F.pedir ? 'checked' : ''}><span><b>💡 Pedirle material a Jarvis</b> para seguir con este tema<br><span class="muted peq">Se crea una idea «Por enviar» con lo que anotaste. Se la mandas con el próximo envío.</span></span></label>`;
  h += `<div class="campo"><span class="lbl">Fotos del pizarrón o del trabajo (opcional)</span><div class="fotos">` +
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
  if(!F.pars.length){ toast('Elige el curso'); return; }
  if(!F.fecha){ toast('Elige la fecha'); return; }
  if(F.fecha > hoyISO()){ toast('La fecha no puede ser futura'); return; }
  const t = ahora();
  const base = {fecha:F.fecha, tipo:F.tipo, motivo:F.tipo === 'sin' ? F.motivo : '',
    temaId:F.tipo === 'clase' ? F.temaId : '', hicimos:F.tipo === 'clase' ? F.hicimos.slice() : [], como:F.tipo === 'clase' ? F.como : '',
    resumen:F.resumen.trim(), funciono:F.tipo === 'clase' ? F.funciono.trim() : '', deber:F.tipo === 'clase' ? F.deber.trim() : '', proximo:F.proximo.trim(), fotos:F.fotos.slice(), mod:t};
  if(F.id){
    const c = E.clases.find(x => x.id === F.id);
    if(c.deber !== base.deber) c.deberRev = false;
    c.par = F.pars[0];
    Object.assign(c, base);
  } else {
    for(const par of F.pars){
      const hora = F.fecha !== hoyISO() ? '' : par === F.horaPar && F.hora ? F.hora : horaParaHoy(par);
      E.clases.push(Object.assign({id:uid(), par, hora, creado:t, deberRev:false}, base));
    }
  }
  if(F.tipo === 'clase' && F.temaId){
    for(const par of F.pars){
      E.est[par] = E.est[par] || {};
      E.est[par][F.temaId] = F.terminado ? 'listo' : 'curso';
    }
  }
  for(const k of Object.keys(F.cerrar)) if(F.cerrar[k]){ const [par, tid] = k.split('|'); E.est[par] = E.est[par] || {}; E.est[par][tid] = 'listo'; }
  for(const id of Object.keys(F.revisar)) if(F.revisar[id]){ const c = E.clases.find(x => x.id === id); if(c) c.deberRev = true; }
  // «Pedirle material a Jarvis»: queda una idea por enviar con lo que se anotó en la clase
  let conIdea = false;
  if(!F.id && F.pedir && F.tipo === 'clase' && F.temaId){
    const p0 = parPorId(F.pars[0]), co = comoDe(F.como);
    const que = [`Desde la clase del ${fCorta(F.fecha)} en ${F.pars.map(nombrePar).join(' y ')}.`,
      co ? `Les fue: ${co[2].toLowerCase()}.` : '', F.resumen.trim() ? `Resumen: ${F.resumen.trim().replace(/[.\s]+$/, '')}.` : '',
      F.proximo.trim() ? `Para la próxima: ${F.proximo.trim().replace(/[.\s]+$/, '')}.` : ''].filter(Boolean).join(' ');
    if(p0){ E.ideas.push({id:'i' + uid(), prog:p0.prog, temaId:F.temaId, titulo:'', que, material:[], para:proximaClaseDe(p0.prog), estado:'nueva', docs:[], creado:t, mod:t, enviadaEn:0}); conIdea = true; }
  }
  if(!guardar()) return;
  F.guardado = true;
  const quitadas = F.quitadas.slice(), nombres = F.pars.map(nombreLargo).join(' y '), editado = !!F.id;
  cerrarCapa();
  if(quitadas.length) limpiarFotos(quitadas);
  refrescarCapas();
  toast(editado ? 'Cambios guardados' : 'Clase guardada en ' + nombres + (conIdea ? ' · idea para Jarvis creada' : ''));
}
function refrescarCapas(){
  render();
  const h = $$('#capas .hoja').pop();
  if(h && h.dataset.tema) pintarTema(h);
  if(h && h.dataset.ajustes) pintarAjustes(h);
  if(h && h.dataset.horario) pintarHorario(h);
  if(h && h.dataset.ideas) pintarListaIdeas(h);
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

// ---------- Diálogos de apoyo ----------
// Diálogo con varias opciones en botones. opciones: [[valor, texto, clase]]. Devuelve el valor o null.
// cancelar: texto del botón de salida (null = sin ese botón, para avisos de un solo botón).
function elegir(titulo, texto, opciones, cancelar = 'Cancelar'){
  const tt = $('#toast'); if(tt) tt.hidden = true;
  return new Promise(res => {
    let r = null;
    const d = abrirCapa(`<div class="dlg" role="dialog" aria-modal="true"><h3>${esc(titulo)}</h3>${texto ? `<p>${texto}</p>` : ''}
      <div class="opciones">${opciones.map(([v, n, cls]) => `<button class="btn ${cls || 'soft'} full" data-r="${esc(v)}">${esc(n)}</button>`).join('')}</div>
      ${cancelar ? `<div class="fila"><button class="btn ghost" data-r="·">${esc(cancelar)}</button></div>` : ''}</div>`, {cls:'dlg-fondo', alCerrar:() => res(r)});
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if(b){ r = b.dataset.r === '·' ? null : b.dataset.r; cerrarCapa(); }
      else if(e.target === d) cerrarCapa();
    });
  });
}
// Espera a que termine el «Atrás» de un diálogo recién cerrado antes de abrir otra hoja
function tras(){
  return new Promise(r => {
    let listo = false;
    const fin = () => { if(!listo){ listo = true; window.removeEventListener('popstate', fin); r(); } };
    window.addEventListener('popstate', fin); setTimeout(fin, 500);
  });
}
function descargarBlob(blob, nombre){
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ---------- Ideas para adelantar (pantallas) ----------
function abrirListaIdeas(){ const d = abrirCapa(''); d.dataset.ideas = '1'; pintarListaIdeas(d); }
function pintarListaIdeas(d = hojaCon('ideas')){
  if(!d) return;
  const cu = $('.hoja-cuerpo', d), scroll = cu ? cu.scrollTop : 0;
  const act = ideasActivas(), arch = ordenIdeas(E.ideas.filter(i => i.estado === 'archivada'));
  let h = cabecera('💡 Ideas para adelantar') + `<div class="hoja-cuerpo"><div class="hoja-in">
    <button class="btn soft full" data-act="nuevaIdea">＋ Nueva idea</button>`;
  for(const m of E.materias){
    const l = act.filter(i => matDeIdea(i).id === m.id);
    if(l.length) h += `<div class="mes-tit">${esc(m.icono)} ${esc(m.nombre)}</div>` + l.map(ideaHTML).join('');
  }
  const sueltas = act.filter(i => !matDeIdea(i).id);
  if(sueltas.length) h += `<div class="mes-tit">Sin asignatura</div>` + sueltas.map(ideaHTML).join('');
  if(!act.length) h += '<div class="vacio">No hay ideas pendientes.</div>';
  if(arch.length) h += `<details class="plega"><summary>📦 Archivadas (${arch.length})</summary><div class="dentro lista-ideas">${arch.map(ideaHTML).join('')}</div></details>`;
  d.innerHTML = h + `</div></div>`;
  const cuN = $('.hoja-cuerpo', d); if(cuN) cuN.scrollTop = scroll;
}

let I = null;
// pre: {m: asignatura, prog, temaId, titulo, que, docs: documentos ya guardados (por ejemplo, recibidos de otra app)}
function abrirIdea(id, pre = {}){
  const i = id ? ideaPorId(id) : null;
  if(id && !i) return;
  const docsPre = pre.docs || [];
  if(i){
    I = {id:i.id, prog:i.prog, temaId:i.temaId || '', titulo:i.titulo || '', que:i.que || '', material:(i.material || []).slice(), para:i.para || '',
      estado:i.estado || 'nueva', docs:(i.docs || []).map(x => ({...x})).concat(docsPre), nuevos:docsPre.map(x => x.id), quitados:[]};
  } else {
    let prog = pre.prog || '';
    const mid = pre.m || (U.tab !== 'hoy' ? U.tab : '');
    if(!prog && mid){ const ps = programasDe(mid); if(ps.length === 1) prog = ps[0].id; }
    I = {id:null, prog, temaId:pre.temaId || '', titulo:pre.titulo || '', que:pre.que || '', material:[], para:'', estado:'nueva',
      docs:docsPre.slice(), nuevos:docsPre.map(x => x.id), quitados:[], mid};
  }
  const d = abrirCapa('', {alCerrar:() => {
    if(I && !I.guardado && I.nuevos.length) borrarDocs(I.nuevos);
    if(REC) try{ REC.stop(); }catch(e){}
    I = null;
  }});
  d.dataset.idea = '1';
  d.innerHTML = cabecera(i ? '💡 Idea' : '💡 Nueva idea') + `<div class="hoja-cuerpo"><div class="hoja-in" id="iCuerpo"></div></div>
    <footer class="hoja-pie"><div class="in"><button class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn" data-act="guardarIdea">Guardar</button></div></footer>`;
  pintarIdea();
}
function leerIdea(){
  if(!I) return;
  const v = s => { const e = document.getElementById(s); return e ? e.value : null; };
  const t = v('iTitulo'); if(t !== null) I.titulo = t;
  const q = v('iQue'); if(q !== null) I.que = q;
  const p = v('iPara'); if(p !== null) I.para = p;
  const tm = v('iTema'); if(tm !== null) I.temaId = tm;
}
function pintarIdea(){
  const cu = $('#iCuerpo'); if(!cu || !I) return;
  const scroll = cu.parentElement.scrollTop;
  // Grados con cursos (Matemática 10.º, ECA 9.º…). Si la idea venía de una asignatura, esa va primero.
  const progs = E.programas.filter(p => E.paralelos.some(c => c.prog === p.id && !c.oculto) || p.id === I.prog);
  let h = `<div class="campo"><span class="lbl">Asignatura y grado</span><div class="chips">` +
    progs.map(p => `<button class="chip par-chip ${I.prog === p.id ? 'on' : ''}" data-act="iProg" data-v="${esc(p.id)}"><span class="pt" style="background:${progColor(p.id)}"></span>${esc(progNombre(p.id))}</button>`).join('') + `</div></div>`;
  if(I.prog){
    const par0 = (cursosProg(I.prog)[0] || {}).id;
    h += `<div class="campo"><label for="iTema">Tema de tu lista (opcional)</label><select id="iTema"><option value="">— Otro tema: escríbelo abajo —</option>${opcionesTemas(I.prog, I.temaId, par0)}</select></div>`;
  }
  const pc = I.prog ? proximaClaseDe(I.prog) : '';
  h += `<div class="campo con-mic"><label for="iTitulo">${I.temaId ? 'Título (opcional)' : 'Tema o idea'}</label><input type="text" id="iTitulo" value="${esc(I.titulo)}" placeholder="${I.temaId ? 'Vacío = nombre del tema' : 'Ej.: Juego de signos con tarjetas'}">${micBtn('iTitulo', 32)}</div>
    <div class="campo"><span class="lbl">¿Qué quieres que te prepare?</span><div class="chips">${MATERIALES.concat(I.material.filter(x => !MATERIALES.includes(x))).map(x => `<button class="chip ${I.material.includes(x) ? 'on' : ''}" data-act="iMat" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
    <div class="campo con-mic"><label for="iQue">Detalles para Jarvis</label><textarea id="iQue" placeholder="Ej.: Ficha de media hoja de refuerzo con los ejercicios de la página 40. Les cuesta la regla de los signos.">${esc(I.que)}</textarea>${micBtn('iQue', 32)}</div>
    <div class="campo"><label for="iPara">¿Para cuándo? (opcional)</label><input type="date" id="iPara" value="${esc(I.para)}"><span class="fecha-dia" id="iDia">${I.para ? esc(fLarga(I.para)) : ''}</span>
      ${pc ? `<div class="chips"><button class="chip ${I.para === pc ? 'on' : ''}" data-act="iParaProx" data-v="${pc}">Próxima clase: ${esc(fCorta(pc))}</button></div>` : ''}</div>
    <div class="campo"><span class="lbl">Documentos (opcional)</span>
      ${I.docs.length ? `<div class="docs">${I.docs.map(docFilaHTML).join('')}</div>` : ''}
      <div class="fotos"><button class="foto-add" data-act="iDoc" data-src="archivo"><span>📎</span>Archivo</button><button class="foto-add" data-act="iDoc" data-src="camara"><span>📷</span>Foto de página</button><button class="foto-add" data-act="iDoc" data-src="galeria"><span>🖼️</span>De la galería</button></div>
      <span class="ayuda">PDF, fotos o Word. Desde WhatsApp o Archivos también puedes tocar Compartir y elegir «Diario». Jarvis no recibe archivos de más de 20 MB.</span></div>`;
  if(I.id) h += `<div class="campo"><span class="lbl">Estado</span><div class="chips">${Object.entries(ESTADOS_IDEA).map(([k, [n]]) => `<button class="chip ${I.estado === k ? 'on' : ''}" data-act="iEstado" data-v="${k}">${esc(n)}</button>`).join('')}</div></div>`;
  h += `<button class="btn soft full" data-act="guardarEnviarIdea">📨 Guardar y enviar esta idea a Jarvis</button>`;
  if(!I.id) h += `<div class="peq muted">Si solo tocas Guardar, queda «Por enviar» y se va con el próximo envío del diario a Jarvis.</div>`;
  else h += `<button class="btn danger full" data-act="borrarIdea">Eliminar idea</button>`;
  cu.innerHTML = h;
  cu.parentElement.scrollTop = scroll;
  const it = $('#iTema');
  if(it) it.addEventListener('change', () => { leerIdea(); pintarIdea(); });
  const ip = $('#iPara');
  ip.addEventListener('change', () => { I.para = ip.value; $('#iDia').textContent = ip.value ? fLarga(ip.value) : ''; });
}
function docFilaHTML(x){
  const notas = [tamTxt(x.tam), x.enviado ? 'enviado a Jarvis' : '', x.tam > LIMITE_TG ? 'muy grande para Telegram' : !compartible(x.tipo, x.nombre) ? 'a Jarvis se manda a mano' : ''].filter(Boolean).join(' · ');
  return `<div class="doc-fila ${x.tam > LIMITE_TG ? 'grande' : ''}"><span class="doc-ico">${icoDoc(x.tipo, x.nombre)}</span>
    <button class="doc-tx" data-act="abrirDoc" data-id="${esc(x.id)}"><b>${esc(x.nombre)}</b><span>${esc(notas)}</span></button>
    <button class="x-doc" data-act="iQuitarDoc" data-id="${esc(x.id)}" aria-label="Quitar ${esc(x.nombre)}">✕</button></div>`;
}
async function recibirDocs(files){
  if(!I || !files || !files.length) return;
  leerIdea();
  toast(files.length > 1 ? 'Guardando ' + files.length + ' archivos…' : 'Guardando archivo…');
  const grandes = [];
  for(const f of files){
    try{
      const x = await guardarDoc(f);
      if(!I){ await DDB.del(x.id).catch(() => {}); return; }
      I.docs.push(x); I.nuevos.push(x.id);
      if(x.tam > LIMITE_TG) grandes.push(x);
    }catch(e){ toast('No se pudo guardar el archivo'); }
  }
  pintarIdea();
  if(grandes.length) toast(`«${grandes[0].nombre}» pesa ${tamTxt(grandes[0].tam)}: Jarvis no lo puede recibir por Telegram. Mejor una foto de las páginas que necesitas.`);
}
// Abre un documento: las fotos se ven en pantalla; lo demás se comparte o se descarga para abrirlo con otra app
async function abrirDoc(id){
  const x = (I && I.docs.find(d => d.id === id)) || E.ideas.flatMap(i => i.docs || []).find(d => d.id === id);
  const b = await DDB.get(id).catch(() => null);
  if(!x || !b){ toast('No se encontró el documento'); return; }
  if(/^image\//.test(b.type || x.tipo)){
    const url = URL.createObjectURL(b);
    abrirCapa(`<img src="${url}" alt="${esc(x.nombre)}">
      <div class="bar"><button class="btn ghost" data-act="cerrar">Cerrar</button><button class="btn" data-act="bajarDoc" data-id="${esc(id)}">Guardar en el celular</button></div>`, {cls:'visor', alCerrar:() => URL.revokeObjectURL(url)});
    return;
  }
  await bajarDoc(id);
}
async function bajarDoc(id){
  const x = (I && I.docs.find(d => d.id === id)) || E.ideas.flatMap(i => i.docs || []).find(d => d.id === id);
  const b = await DDB.get(id).catch(() => null);
  if(!x || !b){ toast('No se encontró el documento'); return; }
  const f = new File([b], x.nombre, {type:b.type || x.tipo || 'application/octet-stream'});
  try{ if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], title:x.nombre}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  descargarBlob(f, x.nombre);
  toast('Guardado en Descargas: ' + x.nombre);
}
async function guardarIdea(enviar){
  leerIdea();
  if(!I) return;
  if(!I.prog){ toast('Elige la asignatura y el grado'); return; }
  if(!I.titulo.trim() && !I.temaId){ toast('Escribe el tema o la idea'); return; }
  const t = ahora();
  const datos = {prog:I.prog, temaId:I.temaId, titulo:I.titulo.trim(), que:I.que.trim(), material:I.material.slice(), para:I.para, estado:I.estado, docs:I.docs.map(x => ({...x})), mod:t};
  let idea;
  if(I.id){ idea = ideaPorId(I.id); if(!idea) return; Object.assign(idea, datos); }
  else { idea = Object.assign({id:'i' + uid(), creado:t, enviadaEn:0}, datos); E.ideas.push(idea); }
  if(!guardar()) return;
  I.guardado = true;
  const quitados = I.quitados.slice(), nueva = !I.id;
  cerrarCapa();
  if(quitados.length) borrarDocs(quitados);
  refrescarCapas();
  if(enviar) await enviarIdea(idea);
  else toast(nueva ? 'Idea guardada: queda por enviar a Jarvis' : 'Cambios guardados');
}

// ---------- Envío a Jarvis ----------
// Todo sale por el menú Compartir del celular: se elige Telegram y el chat de Jarvis.
// Va un archivo de texto (resumen arriba + bloque DATOS en JSON) y, si hay, fotos y documentos.
async function compartirVarios(files, titulo){
  try{
    if(navigator.canShare && navigator.canShare({files})){ await navigator.share({files, title:titulo}); return 'compartido'; }
  }catch(e){ return e && e.name === 'AbortError' ? 'cancelado' : 'error'; }
  return 'no';
}
// Si el celular no abrió el menú (pasó mucho tiempo desde el toque), se pide un toque nuevo
function ofrecerCompartir(files, titulo){
  return new Promise(res => {
    let r = 'cancelado';
    const d = abrirCapa(`<div class="dlg" role="dialog" aria-modal="true"><h3>Listo para enviar</h3><p>Toca <b>Compartir</b> y elige Telegram → el chat de Jarvis.</p>
      <div class="fila"><button class="btn ghost" data-r="0">Cancelar</button><button class="btn" data-r="1">Compartir</button></div></div>`, {cls:'dlg-fondo', alCerrar:() => res(r)});
    d.addEventListener('click', async e => {
      const b = e.target.closest('[data-r]');
      if(!b){ if(e.target === d) cerrarCapa(); return; }
      if(b.dataset.r === '1'){ try{ await navigator.share({files, title:titulo}); r = 'compartido'; }catch(err){ r = err && err.name === 'AbortError' ? 'cancelado' : 'error'; } }
      cerrarCapa();
    });
  });
}
async function compartirConRespaldo(files, titulo){
  let r = await compartirVarios(files, titulo);
  if(r === 'error') r = await ofrecerCompartir(files, titulo);
  if(r === 'no' || r === 'error'){
    for(const f of files) descargarBlob(f, f.name);
    return 'descargado';
  }
  return r;
}
// Las imágenes de las ideas van a Jarvis como PDF de una página con el mismo nombre
// (Screenshot_x.jpg → Screenshot_x.pdf). Telegram manda las fotos comprimidas y sin su nombre;
// un PDF llega como documento, tal cual y con su nombre, y así Jarvis sabe de qué idea es.
// El PDF se arma aquí mismo, sin servicios externos. Un JPEG entra sin recomprimir; lo demás
// (PNG, WebP, GIF, o un JPEG girado o en CMYK) pasa por un lienzo a JPEG de calidad 0,95.
// Las fotos del pizarrón no pasan por aquí: siguen yendo como fotos.
const esImagenDoc = x => /^image\//.test(x.tipo || '') || /\.(jpe?g|png|webp|gif)$/i.test(x.nombre || '');
const nombrePDF = n => n.replace(/\.[a-z0-9]{2,5}$/i, '') + '.pdf';
// ¿El JPEG trae una rotación EXIF distinta de la normal? (si la trae, el PDF lo mostraría acostado)
function exifGirado(u8, ini, fin){
  if(ini + 14 > fin || String.fromCharCode(u8[ini], u8[ini + 1], u8[ini + 2], u8[ini + 3]) !== 'Exif') return false;
  const t = ini + 6, le = u8[t] === 0x49;
  const v16 = p => le ? u8[p] | (u8[p + 1] << 8) : (u8[p] << 8) | u8[p + 1];
  const v32 = p => (le ? (u8[p] | (u8[p + 1] << 8) | (u8[p + 2] << 16) | (u8[p + 3] << 24)) : ((u8[p] << 24) | (u8[p + 1] << 16) | (u8[p + 2] << 8) | u8[p + 3])) >>> 0;
  const ifd = t + v32(t + 4);
  if(ifd + 2 > fin) return false;
  for(let k = 0, n = v16(ifd); k < n; k++){
    const e = ifd + 2 + k * 12;
    if(e + 12 > fin) break;
    if(v16(e) === 0x0112) return v16(e + 8) > 1;
  }
  return false;
}
// Ancho, alto y canales de un JPEG (marcador SOF), sin decodificarlo; null si no es un JPEG legible
function infoJPEG(u8){
  if(u8.length < 4 || u8[0] !== 0xFF || u8[1] !== 0xD8) return null;
  let i = 2, girado = false;
  while(i + 9 < u8.length){
    if(u8[i] !== 0xFF){ i++; continue; }
    const m = u8[i + 1];
    if(m === 0xFF){ i++; continue; }
    if(m === 0x01 || (m >= 0xD0 && m <= 0xD8)){ i += 2; continue; }
    if(m === 0xD9 || m === 0xDA) break;
    const largo = (u8[i + 2] << 8) | u8[i + 3];
    if(m === 0xE1 && exifGirado(u8, i + 4, i + 2 + largo)) girado = true;
    if(m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC)
      return {alto:(u8[i + 5] << 8) | u8[i + 6], ancho:(u8[i + 7] << 8) | u8[i + 8], canales:u8[i + 9], girado};
    i += 2 + largo;
  }
  return null;
}
// PDF 1.4 de una página del tamaño de la imagen (96 puntos por pulgada), con el JPEG adentro tal cual
function pdfConJPEG(jpeg, ancho, alto, canales){
  const W = Math.round(ancho * 75) / 100, H = Math.round(alto * 75) / 100;
  const enc = new TextEncoder(), partes = [], pos = [];
  let tam = 0;
  const add = p => { const b = typeof p === 'string' ? enc.encode(p) : p; partes.push(b); tam += b.length; };
  add(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));  // %PDF-1.4 y una línea binaria
  const obj = (n, cuerpo) => { pos[n] = tam; add(`${n} 0 obj\n${cuerpo}\nendobj\n`); };
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  pos[4] = tam;
  add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${ancho} /Height ${alto} /ColorSpace /${canales === 1 ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  add(jpeg);
  add('\nendstream\nendobj\n');
  const dibujo = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  obj(5, `<< /Length ${dibujo.length} >>\nstream\n${dibujo}\nendstream`);
  const xref = tam;
  let x = 'xref\n0 6\n0000000000 65535 f \n';
  for(let n = 1; n <= 5; n++) x += String(pos[n]).padStart(10, '0') + ' 00000 n \n';
  add(x + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(partes, {type:'application/pdf'});
}
async function imagenAPDF(blob){
  let u8 = new Uint8Array(await blob.arrayBuffer());
  let info = infoJPEG(u8);
  if(!info || info.girado || !(info.canales === 1 || info.canales === 3) || !info.ancho || !info.alto){
    const bmp = await createImageBitmap(blob, {imageOrientation:'from-image'});
    const cv = document.createElement('canvas');
    cv.width = bmp.width; cv.height = bmp.height;
    const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);   // lo transparente de un PNG queda blanco
    g.drawImage(bmp, 0, 0);
    const j = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.95));
    if(!j) throw new Error('El lienzo no dio un JPEG');
    u8 = new Uint8Array(await j.arrayBuffer());
    info = infoJPEG(u8);
    if(!info) throw new Error('JPEG ilegible');
  }
  return pdfConJPEG(u8, info.ancho, info.alto, info.canales);
}
// Documentos de las ideas que se pueden mandar por el menú Compartir (y los que no).
// comoPDF: {id del documento: {nombre, tipo, tam, original}} de las imágenes que van convertidas en PDF.
async function docsParaEnviar(ideas, soloNuevos){
  const files = [], enviados = [], aMano = [], grandes = [], comoPDF = {};
  for(const i of ideas){
    const nombres = new Set((i.docs || []).map(x => (x.nombre || '').toLowerCase()));
    for(const x of (i.docs || [])){
      if(soloNuevos && x.enviado) continue;
      if(x.tam > LIMITE_TG){ grandes.push(x); continue; }
      if(!compartible(x.tipo, x.nombre)){ aMano.push(x); continue; }
      const b = await DDB.get(x.id).catch(() => null);
      if(!b) continue;
      if(esImagenDoc(x)){
        try{
          let n = nombrePDF(x.nombre);
          if(nombres.has(n.toLowerCase())) n = n.replace(/\.pdf$/, '') + '-imagen.pdf';   // la idea ya tiene un PDF con ese nombre
          const pdf = await imagenAPDF(b);
          if(pdf.size <= LIMITE_TG){
            files.push(new File([pdf], n, {type:'application/pdf'}));
            comoPDF[x.id] = {nombre:n, tipo:'application/pdf', tam:pdf.size, original:x.nombre};
            enviados.push(x);
            continue;
          }
        }catch(e){}   // si no se pudo convertir, va la imagen tal cual
      }
      files.push(new File([b], x.nombre, {type:b.type || x.tipo}));
      enviados.push(x);
    }
  }
  return {files, enviados, aMano, grandes, comoPDF};
}
function avisoNoEnviados(aMano, grandes){
  const partes = [];
  if(aMano.length) partes.push(`${aMano.map(x => x.nombre).join(', ')}: el celular no deja compartirlo desde aquí. En la idea, toca su nombre para guardarlo en Descargas y mándalo a Jarvis desde Archivos.`);
  if(grandes.length) partes.push(`${grandes.map(x => x.nombre).join(', ')}: pesa más de 20 MB y Jarvis no lo puede recibir.`);
  return partes.join(' ');
}
const nombreArchivo = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'idea';
// comoPDF (de docsParaEnviar): las imágenes que van en PDF figuran con el nombre del PDF, el mismo del archivo enviado
function lineaIdea(i, docsAqui, docsAMano, comoPDF = {}){
  const tm = i.temaId ? temaPorId(i.temaId) : null;
  const est = (ESTADOS_IDEA[i.estado] || ESTADOS_IDEA.nueva)[0];
  let t = `- [${est}] ${progNombre(i.prog)} · ${tituloIdea(i)}${tm ? ' (tema de la lista)' : ''}`;
  if(i.material && i.material.length) t += ` · Quiere: ${i.material.join(', ')}`;
  if(i.para) t += ` · Para: ${fCorta(i.para)}`;
  if(i.que) t += `\n  Detalles: ${i.que.replace(/\s+/g, ' ')}`;
  if((i.docs || []).length) t += `\n  Documentos: ${i.docs.map(x => comoPDF[x.id] ? `${comoPDF[x.id].nombre} (va con este envío; es la imagen ${x.nombre} en PDF)`
    : x.nombre + (docsAqui.includes(x.id) ? ' (va con este envío)' : docsAMano.includes(x.id) ? ' (te lo manda a mano)' : x.enviado ? ' (ya enviado antes)' : '')).join(', ')}`;
  return t + '\n';
}
function datosIdea(i, comoPDF = {}){
  return {id:i.id, programa:i.prog, asignatura:progNombre(i.prog), tema:i.temaId || null, titulo:tituloIdea(i), material:i.material, detalles:i.que,
    para:i.para || null, estado:i.estado, creada:i.creado ? new Date(i.creado).toISOString() : null,
    documentos:(i.docs || []).map(x => comoPDF[x.id] ? {...comoPDF[x.id], enviado:!!x.enviado} : {nombre:x.nombre, tipo:x.tipo, tam:x.tam, enviado:!!x.enviado})};
}
function proximaClaseCurso(par){
  const p = parPorId(par); if(!p || !p.horario.length) return '';
  const d = new Date();
  for(let k = 1; k <= 7; k++){
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
    const b = bloquesDelDia(x.getDay()).find(z => z.par === par);
    if(b) return `${fCorta(iso(x))} ${b.hora}${b.horas.length > 1 ? ' (' + b.horas.length + ' períodos)' : ''}`;
  }
  return '';
}
function avanceCursoTxt(p){
  const temas = temasProg(p.prog);
  const term = temas.filter(x => estDe(p.id, x.id) === 'listo'), curso = temas.filter(x => estDe(p.id, x.id) === 'curso');
  const faltan = temas.filter(x => !estDe(p.id, x.id));
  const rep = paraRepasar(p.id), dp = deberPendiente(p.id), np = notaProxima(p.id), pc = proximaClaseCurso(p.id);
  const hace28 = iso(new Date(Date.now() - 28 * 86400000));
  const nRec = E.clases.filter(c => c.par === p.id && c.tipo === 'clase' && c.fecha >= hace28).length;
  let t = `\n${nombreLargo(p.id)}\n`;
  t += `- Terminados: ${term.length} de ${temas.length}${term.length ? ' (el último de la lista: ' + term[term.length - 1].es + ')' : ''}\n`;
  if(curso.length) t += `- En curso: ${curso.map(x => x.es).join(', ')}\n`;
  if(faltan.length) t += `- Siguen en la lista: ${faltan.slice(0, 5).map(x => x.es).join(' · ')}${faltan.length > 5 ? ' (y ' + (faltan.length - 5) + ' más)' : ''}\n`;
  if(rep.length) t += `- Para repasar: ${rep.map(x => x.es).join(', ')}\n`;
  if(dp) t += `- Deber sin revisar: «${dp.deber}» (del ${fCorta(dp.fecha)})\n`;
  if(np) t += `- Para la próxima clase: ${np}\n`;
  if(pc) t += `- Próxima clase en el horario: ${pc}\n`;
  t += `- Clases anotadas en las últimas 4 semanas: ${nRec}\n`;
  return t;
}
function lineaClase(c, desde){
  const tm = c.temaId ? temaPorId(c.temaId) : null, co = comoDe(c.como);
  const pc = parPorId(c.par);
  let t = `- ${(c.mod || c.creado || 0) > desde ? '[NUEVA] ' : ''}${fCorta(c.fecha)}${c.hora ? ' ' + c.hora : ''} · ${nombreLargo(c.par)}${pc && pc.oculto ? ' (ya no la da)' : ''} · `;
  if(c.tipo === 'sin') return t + `No hubo clase${c.motivo ? ' (' + c.motivo + ')' : ''}${c.resumen ? ' · ' + c.resumen.replace(/\s+/g, ' ') : ''}\n`;
  t += tm ? `${tm.es} (${textoEst(estDe(c.par, tm.id))})` : 'sin tema';
  if((c.hicimos || []).length) t += ` · Hicimos: ${c.hicimos.join(', ')}`;
  if(co) t += ` · Les fue: ${co[2].toLowerCase()}`;
  if(c.resumen) t += `\n  Resumen: ${c.resumen.replace(/\s+/g, ' ')}`;
  if(c.funciono) t += `\n  Funcionó: ${c.funciono.replace(/\s+/g, ' ')}`;
  if(c.deber) t += `\n  Deber: ${c.deber}${c.deberRev ? ' (revisado)' : ''}`;
  if(c.proximo) t += `\n  Para la próxima: ${c.proximo}`;
  if((c.fotos || []).length) t += `\n  Fotos: ${c.fotos.length}`;
  return t + '\n';
}
function datosJarvis(desde, comoPDF = {}){
  const hace60 = iso(new Date(Date.now() - 60 * 86400000));
  return {
    formato:'diario-para-jarvis', version:1, generado:new Date().toISOString(),
    envioAnterior:desde ? new Date(desde).toISOString() : null,
    trimestres:E.trimestres, periodos:E.periodos,
    // Versión 5: «activa/activo: false» = ya no la da (la ocultó). Sus temas no van en «temas».
    materias:E.materias.map(m => ({id:m.id, nombre:m.nombre, activa:cursosDe(m.id).length > 0})),
    programas:E.programas.map(p => ({id:p.id, materia:p.materia, grado:p.nombre, nombre:progNombre(p.id), activo:cursosProg(p.id).length > 0})),
    cursos:E.paralelos.map(p => ({id:p.id, programa:p.prog, nombre:nombreLargo(p.id), activo:!p.oculto, yaNoLaDaDesde:p.oculto && p.ocultoEn ? iso(new Date(p.ocultoEn)) : null, horario:p.horario})),
    yaNoDa:cursosOcultos().map(p => ({curso:p.id, nombre:nombreLargo(p.id), desde:p.ocultoEn ? iso(new Date(p.ocultoEn)) : null})),
    cambios:E.cambios.slice(-15).map(x => ({fecha:new Date(x.t).toISOString(), tipo:x.tipo, texto:x.texto, nuevo:x.t > desde})),
    temas:E.temas.filter(t => cursosProg(t.prog).length).sort((a, b) => a.prog.localeCompare(b.prog) || a.orden - b.orden).map(t => ({id:t.id, programa:t.prog, unidad:t.unidad || '', nombre:t.es, detalle:t.en || '',
      estado:Object.fromEntries(cursosProg(t.prog).map(p => [p.id, textoEst(estDe(p.id, t.id))])), notas:t.notas || ''})),
    clases:E.clases.filter(c => c.fecha >= hace60).sort(ordenClase).map(c => ({id:c.id, fecha:c.fecha, hora:c.hora || '', curso:c.par, cursoActivo:!(parPorId(c.par) || {}).oculto, tipo:c.tipo,
      motivo:c.motivo || '', tema:c.temaId || null, temaNombre:(temaPorId(c.temaId) || {}).es || null, hicimos:c.hicimos || [], como:c.como || '', resumen:c.resumen || '', funciono:c.funciono || '',
      deber:c.deber || '', deberRevisado:!!c.deberRev, proximo:c.proximo || '', fotos:(c.fotos || []).length, nueva:(c.mod || c.creado || 0) > desde})),
    ideas:ordenIdeas(E.ideas).map(i => datosIdea(i, comoPDF)),
  };
}
// Cambios de asignaturas y de horario, para que Jarvis no los confunda con datos que faltan
function cambiosTxt(desde){
  const nuevos = E.cambios.filter(x => x.t > desde), oc = cursosOcultos();
  if(!nuevos.length && !oc.length) return '';
  let t = `\n== CAMBIOS EN ASIGNATURAS Y HORARIO ==\n`;
  t += nuevos.length ? nuevos.map(x => `- [NUEVO] ${fCorta(iso(new Date(x.t)))}: ${x.texto}\n`).join('') : '- Sin cambios desde el envío anterior.\n';
  if(oc.length){
    t += `- YA NO DA (las ocultó en el Diario): ${oc.map(p => nombreLargo(p.id) + (p.ocultoEn ? ' (desde el ' + fCorta(iso(new Date(p.ocultoEn))) + ')' : '')).join(', ')}.\n`;
    t += `  Si esos cursos ya no aparecen en el avance ni en el horario es porque dejó de darlos, no porque falten datos. No le prepares material de ellos ni los cuentes como pendientes. Sus clases anteriores se conservan como historial.\n`;
  }
  return t;
}
function horarioTxt(){
  let t = `\n== HORARIO SEMANAL ==\n`, alguno = false;
  for(let dia = 1; dia <= 5; dia++){
    const b = bloquesDelDia(dia);
    if(!b.length) continue;
    alguno = true;
    t += `- ${cap(DIAS[dia])}: ${b.map(x => `${x.hora} ${nombreLargo(x.par)}${x.horas.length > 1 ? ' (' + x.horas.length + ' períodos)' : ''}`).join(' · ')}\n`;
  }
  return alguno ? t : '';
}
function paqueteJarvis(desde, docsAqui, docsAMano, nFotos, comoPDF = {}){
  const ahoraD = new Date();
  const hace14 = iso(new Date(Date.now() - 14 * 86400000));
  let t = `DIARIO DE CLASES → JARVIS\n`;
  t += `Generado: ${fLarga(hoyISO())} de ${ahoraD.getFullYear()}, ${hhmm(ahoraD)}\n`;
  t += `Formato: diario-para-jarvis v1. Arriba va un resumen para leer rápido; el bloque DATOS (JSON) del final tiene todo y es la fuente.\n`;
  if(desde) t += `Envío anterior: ${fCorta(iso(new Date(desde)))} ${hhmm(new Date(desde))}. Lo marcado [NUEVA] llegó después.\n`;
  const tri = lineaTrimestre(); if(tri) t += `Trimestre: ${tri}\n`;
  if(nFotos) t += `Con este archivo ${nFotos === 1 ? 'va 1 foto' : 'van ' + nFotos + ' fotos'} del pizarrón.\n`;
  t += cambiosTxt(desde);
  t += horarioTxt();
  t += `\n== AVANCE POR CURSO ==`;
  for(const m of materiasActivas()) for(const p of cursosDe(m.id)) t += avanceCursoTxt(p);
  const cl = E.clases.filter(c => c.fecha >= hace14).sort(ordenClase);
  t += `\n== CLASES ANOTADAS (últimos 14 días) ==\n` + (cl.length ? cl.map(c => lineaClase(c, desde)).join('') : '- Ninguna\n');
  const act = ideasActivas();
  t += `\n== IDEAS PARA ADELANTAR ==\n` + (act.length ? act.map(i => lineaIdea(i, docsAqui, docsAMano, comoPDF)).join('') : '- Ninguna\n');
  t += `\n== DATOS (JSON) ==\n` + JSON.stringify(datosJarvis(desde, comoPDF), null, 1) + '\n';
  return t;
}
// Envío del día: el diario completo, las ideas nuevas con sus documentos y, si quiere, las fotos nuevas
async function enviarJarvis(){
  const desde = E.ultJarvis || 0;
  const fotoIds = [...new Set(E.clases.filter(c => (c.mod || c.creado || 0) > desde).flatMap(c => c.fotos || []))];
  let conFotos = false;
  if(fotoIds.length){
    const r = await elegir('📨 Enviar a Jarvis', `Desde el último envío anotaste ${plural(fotoIds.length, 'foto', 'fotos')} del pizarrón. ¿Las mandas también?`,
      [['1', `Enviar con ${plural(fotoIds.length, 'foto', 'fotos')}`, ''], ['0', 'Enviar sin fotos', 'soft']]);
    if(r === null) return;
    conFotos = r === '1';
  }
  toast('Preparando el envío…');
  const nuevas = E.ideas.filter(i => i.estado === 'nueva');
  const {files:docs, enviados, aMano, grandes, comoPDF} = await docsParaEnviar(nuevas, true);
  const fotos = [];
  if(conFotos) for(const id of fotoIds){ const b = await FDB.get(id).catch(() => null); if(b) fotos.push(new File([b], 'pizarra-' + id + '.jpg', {type:'image/jpeg'})); }
  const texto = paqueteJarvis(desde, enviados.map(x => x.id), aMano.map(x => x.id), fotos.length, comoPDF);
  const archivo = new File([texto], 'diario-para-jarvis-' + hoyISO() + '.txt', {type:'text/plain'});
  const r = await compartirConRespaldo([archivo, ...fotos, ...docs], 'Diario de Clases para Jarvis');
  if(r === 'cancelado'){ toast('Envío cancelado'); return; }
  const t = ahora();
  E.ultJarvis = t;
  for(const i of nuevas){ i.estado = 'enviada'; i.enviadaEn = t; }
  const ids = new Set(enviados.map(x => x.id));
  for(const i of nuevas) for(const x of i.docs) if(ids.has(x.id)) x.enviado = true;
  guardar();
  refrescarCapas();
  const aviso = avisoNoEnviados(aMano, grandes);
  if(aviso) await elegir('Casi todo enviado', esc(aviso), [['ok', 'Entendido', '']], null);
  else toast(r === 'descargado' ? 'Se guardó en Descargas: mándalo a Jarvis desde Archivos' : 'Listo: Jarvis tiene tu diario');
}
// Envío de una sola idea con todos sus documentos
async function enviarIdea(idea){
  toast('Preparando la idea…');
  const {files:docs, enviados, aMano, grandes, comoPDF} = await docsParaEnviar([idea], false);
  let t = `IDEA PARA ADELANTAR → JARVIS\nGenerado: ${fLarga(hoyISO())} de ${new Date().getFullYear()}, ${hhmm(new Date())}\n`;
  t += `Formato: idea-para-jarvis v1. El bloque DATOS (JSON) del final es la fuente.\n\n`;
  t += lineaIdea(idea, enviados.map(x => x.id), aMano.map(x => x.id), comoPDF);
  const cs = cursosProg(idea.prog);
  if(cs.length){ t += `\nAvance de los cursos de este grado:`; for(const p of cs) t += avanceCursoTxt(p); }
  t += `\n== DATOS (JSON) ==\n` + JSON.stringify({formato:'idea-para-jarvis', version:1, generado:new Date().toISOString(), idea:datosIdea(idea, comoPDF)}, null, 1) + '\n';
  const archivo = new File([t], 'idea-para-jarvis-' + nombreArchivo(tituloIdea(idea)) + '.txt', {type:'text/plain'});
  const r = await compartirConRespaldo([archivo, ...docs], 'Idea para Jarvis');
  if(r === 'cancelado'){ toast('Envío cancelado'); return; }
  const i = ideaPorId(idea.id); if(!i) return;
  if(i.estado === 'nueva') i.estado = 'enviada';
  i.enviadaEn = ahora();
  const ids = new Set(enviados.map(x => x.id));
  for(const x of i.docs) if(ids.has(x.id)) x.enviado = true;
  guardar();
  refrescarCapas();
  const aviso = avisoNoEnviados(aMano, grandes);
  if(aviso) await elegir('Casi todo enviado', esc(aviso), [['ok', 'Entendido', '']], null);
  else toast(r === 'descargado' ? 'Se guardó en Descargas: mándalo a Jarvis desde Archivos' : 'Idea enviada a Jarvis');
}

// ---------- Archivos que llegan desde otras apps (Compartir → Diario) ----------
async function revisarEntrada(){
  if(/[?&]recibido=1/.test(location.search)) try{ history.replaceState(history.state, '', location.pathname); }catch(e){}
  let claves = [];
  try{ claves = await EDB.claves(); }catch(e){ return; }
  if(!claves.length) return;
  const items = [];
  for(const k of claves){ const v = await EDB.get(k).catch(() => null); if(v) items.push({k, v}); }
  const archivos = items.filter(x => x.v.blob), textos = items.filter(x => !x.v.blob);
  const texto = textos.map(x => [x.v.texto, x.v.url].filter(Boolean).join(' ')).join('\n').trim();
  const titulo = (textos.map(x => x.v.titulo).find(Boolean) || '').trim();
  if(!archivos.length && !texto && !titulo){ for(const x of items) await EDB.del(x.k).catch(() => {}); return; }
  const act = ideasActivas().slice(0, 6);
  const lista = archivos.length ? archivos.map(x => esc(x.v.nombre || 'archivo')).join('<br>') : esc((titulo + ' ' + texto).trim().slice(0, 160));
  const r = await elegir(archivos.length ? `📥 Recibiste ${plural(archivos.length, 'archivo', 'archivos')}` : '📥 Recibiste un texto',
    `${lista}<br><br>¿Dónde lo guardo?`,
    [['nueva', '💡 Crear una idea nueva', '']].concat(act.map(i => ['i:' + i.id, 'Agregar a: ' + tituloIdea(i).slice(0, 34) + ' (' + progNombre(i.prog) + ')', 'soft']), [['borrar', 'Descartar', 'ghost']]), 'Ahora no');
  if(r === null) return;   // se pregunta otra vez la próxima vez que abra la app
  const docs = [];
  if(r !== 'borrar') for(const x of archivos){ try{ docs.push(await guardarDoc(x.v.blob, x.v.nombre)); }catch(e){} }
  for(const x of items) await EDB.del(x.k).catch(() => {});
  if(r === 'borrar'){ toast('Descartado'); return; }
  await tras();
  if(r === 'nueva') abrirIdea(null, {titulo: titulo || (!archivos.length ? texto.split('\n')[0].slice(0, 80) : ''), que:texto, docs});
  else abrirIdea(r.slice(2), {docs});
  const g = docs.find(x => x.tam > LIMITE_TG);
  if(g) toast(`«${g.nombre}» pesa ${tamTxt(g.tam)}: Jarvis no lo puede recibir por Telegram.`);
}

// ---------- Editar tema ----------
let T = null;
const UNI_NUEVA = '__nueva__';
function abrirEditarTema(id, prog, unidad){
  const t = id ? temaPorId(id) : null;
  const pid = t ? t.prog : prog;
  if(!pid || !progPorId(pid)) return;
  if(!unidad && !t){ const l = temasProg(pid); unidad = l.length ? l[l.length - 1].unidad || '' : ''; }
  T = t ? {id:t.id, prog:pid, icono:t.icono, es:t.es, en:t.en, unidad:t.unidad || '', yt:t.yt || '', vocab:t.vocab.map(x => ({...x})), frases:t.frases.map(x => ({...x}))}
        : {id:null, prog:pid, icono:'⭐', es:'', en:'', unidad:unidad || '', yt:'', vocab:esIngles({prog:pid}) ? [{en:'', es:'', fig:'', say:''}] : [], frases:[]};
  const d = abrirCapa('', {alCerrar:() => { T = null; }});
  d.innerHTML = cabecera(t ? 'Editar tema' : 'Tema nuevo') + `<div class="hoja-cuerpo"><div class="hoja-in" id="tCuerpo"></div></div>
    <footer class="hoja-pie"><div class="in"><button class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn" data-act="guardarTema">Guardar</button></div></footer>`;
  pintarEditarTema();
}
function leerTema(){
  if(!T) return;
  const v = s => (document.getElementById(s) || {}).value;
  T.icono = (v('eIcono') || '').trim() || '⭐'; T.es = v('eEs') ?? T.es; T.en = v('eEn') ?? T.en; T.yt = v('eYt') ?? T.yt;
  const su = v('eUniSel');
  if(su === UNI_NUEVA){ T.uniNueva = true; T.unidad = v('eUni') ?? ''; }
  else if(su != null){ T.uniNueva = false; T.unidad = su; }
  for(const lista of ['vocab', 'frases']) $$(`.ed-palabra[data-lista="${lista}"]`).forEach((row, i) => {
    const x = T[lista][i]; if(!x) return;
    x.en = $('[data-c="en"]', row).value; x.es = $('[data-c="es"]', row).value; x.fig = $('[data-c="fig"]', row).value;
  });
}
function pintarEditarTema(){
  const cu = $('#tCuerpo'); if(!cu || !T) return;
  const scroll = cu.parentElement.scrollTop;
  const ing = esIngles({prog:T.prog}), m = matDeProg(T.prog), pr = progPorId(T.prog);
  // Lista desplegable de unidades (versión 5). Antes era un campo de texto con sugerencias, y en Android
  // solo aparecían las que coincidían con lo ya escrito: con una unidad puesta, no se veían las demás.
  const unidades = [...new Set(temasProg(T.prog).map(t => t.unidad || '').filter(Boolean))];
  if(!T.uniNueva && T.unidad && !unidades.includes(T.unidad)) unidades.push(T.unidad);
  const filas = lista => T[lista].map((x, i) => `<div class="ed-palabra" data-lista="${lista}"><div class="cols">
      <input type="text" data-c="en" placeholder="En inglés" value="${esc(x.en)}" autocapitalize="off" spellcheck="false">
      <input type="text" data-c="es" placeholder="En español" value="${esc(x.es)}">
      <input type="text" data-c="fig" placeholder="Cómo se pronuncia (opcional)" value="${esc(x.fig)}" autocapitalize="off"></div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:center"><button class="quitar" data-act="eQuitar" data-lista="${lista}" data-i="${i}" aria-label="Quitar">✕</button>
      <button class="parla" style="width:38px;height:38px" data-act="eProbar" data-lista="${lista}" data-i="${i}" aria-label="Escuchar">${IC.parla}</button></div></div>`).join('');
  const lista = temasProg(T.prog), i = T.id ? lista.findIndex(t => t.id === T.id) : -1;
  cu.innerHTML = `<div class="peq muted">${esc(m ? m.nombre : '')} ${esc(pr ? pr.nombre : '')}</div>
    <div class="fila2"><div class="campo"><label for="eIcono">Ícono (un emoji)</label><input type="text" id="eIcono" value="${esc(T.icono)}" maxlength="8"></div>
      ${ing ? `<div class="campo"><label for="eYt">Para buscar video</label><input type="text" id="eYt" value="${esc(T.yt)}" placeholder="Ej.: colors" autocapitalize="off"></div>` : '<div></div>'}</div>
    <div class="campo"><label for="eEs">Nombre del tema</label><input type="text" id="eEs" value="${esc(T.es)}" placeholder="${ing ? 'Ej.: Los colores' : 'Ej.: Suma de enteros'}"></div>
    <div class="campo"><label for="eEn">${ing ? 'Nombre en inglés (opcional)' : 'Detalle (opcional)'}</label><input type="text" id="eEn" value="${esc(T.en)}" placeholder="${ing ? 'Ej.: Colors' : 'Ej.: Libro p. 40 · destreza M.4.1.3'}" ${ing ? 'autocapitalize="off"' : ''}></div>
    <div class="campo"><label for="eUniSel">Unidad o sección (opcional)</label>
      <select id="eUniSel"><option value="">— Sin unidad —</option>${unidades.map(u => `<option value="${esc(u)}" ${!T.uniNueva && T.unidad === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}<option value="${UNI_NUEVA}" ${T.uniNueva ? 'selected' : ''}>＋ Nueva unidad…</option></select>
      ${T.uniNueva ? `<input type="text" id="eUni" value="${esc(T.unidad)}" placeholder="Nombre de la unidad nueva. Ej.: Sección 5" autocomplete="off">` : ''}
      <span class="ayuda">Toca la lista para ver tus unidades. Los temas con la misma unidad se agrupan en el mapa.</span></div>
    ${ing ? `<h3 class="sec-tit">Vocabulario</h3>${filas('vocab')}<button class="btn sm soft" data-act="eAgregar" data-lista="vocab">＋ Agregar palabra</button>
    <h3 class="sec-tit">Frases modelo</h3>${filas('frases') || '<div class="muted peq">Sin frases.</div>'}<button class="btn sm soft" data-act="eAgregar" data-lista="frases">＋ Agregar frase</button>
    <div class="peq muted">Si no sabes cómo se pronuncia, déjalo vacío y toca 🔊: el celular lo dice.</div>` : ''}
    ${T.id ? `<h3 class="sec-tit">Orden en la lista</h3><div class="fila2"><button class="btn ghost" data-act="eMover" data-d="-1" ${i<=0?'disabled':''}>↑ Subir</button><button class="btn ghost" data-act="eMover" data-d="1" ${i>=lista.length-1?'disabled':''}>↓ Bajar</button></div>
      <button class="btn danger full" data-act="eBorrar">Eliminar este tema</button>` : ''}`;
  cu.parentElement.scrollTop = scroll;
  const su = $('#eUniSel', cu);
  if(su) su.addEventListener('change', () => { leerTema(); pintarEditarTema(); const n = $('#eUni'); if(n) n.focus(); });
}
function reordenar(pid, lista){ lista.forEach((t, k) => { t.orden = k; }); }
function guardarTema(){
  leerTema();
  if(!T.es.trim()){ toast('Escribe el nombre del tema'); return; }
  const limpia = l => l.filter(x => x.en.trim() || x.es.trim()).map(x => ({en:x.en.trim(), es:x.es.trim(), fig:x.fig.trim(), say:x.say || ''}));
  const datos = {icono:T.icono, es:T.es.trim(), en:T.en.trim(), yt:T.yt.trim(), unidad:T.unidad.trim(), vocab:limpia(T.vocab), frases:limpia(T.frases)};
  if(T.id){
    const t = temaPorId(T.id);
    // Si cambió el texto en inglés, la voz debe leer el texto nuevo
    datos.vocab.forEach(x => { const prev = t.vocab.find(y => y.en === x.en); x.say = prev ? prev.say : ''; });
    datos.frases.forEach(x => { const prev = t.frases.find(y => y.en === x.en); x.say = prev ? prev.say : ''; });
    const cambioUnidad = (t.unidad || '') !== datos.unidad;
    Object.assign(t, datos);
    if(cambioUnidad){
      // Lo deja al final de su nueva unidad para que el mapa siga agrupado
      const lista = temasProg(t.prog).filter(x => x.id !== t.id);
      let pos = -1; lista.forEach((x, k) => { if((x.unidad || '') === datos.unidad) pos = k; });
      lista.splice(pos < 0 ? lista.length : pos + 1, 0, t);
      reordenar(t.prog, lista);
    }
  } else {
    const t = Object.assign({id:'p' + uid(), prog:T.prog, video:'', notas:'', orden:0}, datos);
    E.temas.push(t);
    const lista = temasProg(T.prog).filter(x => x.id !== t.id);
    let pos = -1; lista.forEach((x, k) => { if((x.unidad || '') === datos.unidad) pos = k; });
    lista.splice(pos < 0 ? lista.length : pos + 1, 0, t);
    reordenar(T.prog, lista);
  }
  guardar();
  const nuevo = !T.id;
  cerrarCapa();
  refrescarCapas();
  toast(nuevo ? 'Tema agregado' : 'Tema guardado');
}

// ---------- ¿En qué tema voy? (para empezar a mitad de año) ----------
let V = null;
function abrirVoyAqui(prog, par){
  const cc = cursosProg(prog); if(!cc.length) return;
  V = {prog, par:cc.some(p => p.id === par) ? par : cc[0].id};
  const d = abrirCapa('', {alCerrar:() => { V = null; }});
  d.dataset.voy = '1';
  pintarVoyAqui(d);
}
function pintarVoyAqui(d = hojaCon('voy')){
  if(!d || !V) return;
  const cc = cursosProg(V.prog), temas = temasProg(V.prog);
  let h = cabecera('📍 ¿En qué tema vas?') + `<div class="hoja-cuerpo"><div class="hoja-in">`;
  if(cc.length > 1) h += `<div class="chips">${cc.map(p => `<button class="chip par-chip ${V.par===p.id?'on':''}" data-act="vPar" data-par="${esc(p.id)}"><span class="pt" style="background:${p.color}"></span>${esc(p.nombre)}</button>`).join('')}</div>`;
  h += `<div class="aviso"><div>Toca el tema que estás dando ahora en <b>${esc(nombreLargo(V.par))}</b>. Los temas de arriba quedarán como terminados. Después puedes corregir cualquiera en el mapa.</div></div>`;
  for(const g of gruposDe(temas)){
    if(g.u) h += `<div class="mes-tit">${esc(g.u)}</div>`;
    for(const t of g.temas){ const s = estDe(V.par, t.id);
      h += `<button class="tema-item" data-act="vElegir" data-id="${t.id}"><span class="ico">${esc(t.icono)}</span><span class="tx"><b>${esc(t.es)}</b>${t.en ? `<span class="en">${esc(t.en)}</span>` : ''}</span><span class="dots"><span class="est ${s}" style="color:${parPorId(V.par).color}"></span></span></button>`; }
  }
  d.innerHTML = h + `</div></div>`;
}
async function voyElegir(id){
  if(!V) return;
  const lista = temasProg(V.prog), i = lista.findIndex(t => t.id === id);
  if(i < 0) return;
  const par = V.par;
  const ok = await confirmar('¿Marcar el avance?', `En <b>${esc(nombreLargo(par))}</b>: ${i ? `los <b>${i}</b> temas de arriba quedan como terminados y ` : ''}«${esc(lista[i].es)}» queda en curso.`, 'Sí, marcar');
  if(!ok) return;
  E.est[par] = E.est[par] || {};
  lista.forEach((t, k) => { if(k < i) E.est[par][t.id] = 'listo'; else if(k === i) E.est[par][t.id] = 'curso'; });
  guardar();
  cerrarCapa();
  refrescarCapas();
  toast(`${nombreLargo(par)}: va en «${lista[i].es}»`);
}

// ---------- Horario semanal ----------
function filasHorario(){
  const s = new Set(E.periodos);
  for(const p of E.paralelos) for(const h of p.horario) s.add(h.hora);
  return [...s].sort((a, b) => minutos(a) - minutos(b));
}
const cursoEn = (dia, hora) => E.paralelos.find(p => !p.oculto && p.horario.some(h => h.dia === dia && h.hora === hora)) || null;
function abrirHorario(){ const d = abrirCapa('', {alCerrar:() => render()}); d.dataset.horario = '1'; pintarHorario(d); }
function pintarHorario(d = hojaCon('horario')){
  if(!d) return;
  const cu = $('.hoja-cuerpo', d), scroll = cu ? cu.scrollTop : 0, abierto = !!$('details.plega[open]', d);
  const filas = filasHorario();
  let g = `<div class="hgrid"><div></div>${[1,2,3,4,5].map(n => `<div class="hg-cab">${cap(DIAS_C[n])}</div>`).join('')}`;
  filas.forEach((hora, i) => {
    if(i && minutos(hora) - minutos(filas[i-1]) >= 75) g += `<div class="hg-receso">Receso</div>`;
    g += `<div class="hg-hora num">${esc(hora)}</div>` + [1,2,3,4,5].map(dia => {
      const p = cursoEn(dia, hora), m = p ? matDeProg(p.prog) : null;
      return `<button class="hg-celda ${p ? 'llena' : ''}" data-act="hCelda" data-dia="${dia}" data-hora="${esc(hora)}" ${p ? `style="--c:${p.color}"` : ''} aria-label="${cap(DIAS[dia])} ${esc(hora)}: ${p ? esc(nombreLargo(p.id)) : 'libre'}">${p ? `<b>${esc(p.nombre)}</b><small>${esc(m ? m.corto : '')}</small>` : '<span class="mas">＋</span>'}</button>`;
    }).join('');
  });
  g += '</div>';
  const nSem = E.paralelos.reduce((s, p) => s + p.horario.length, 0);
  d.innerHTML = cabecera('🕒 Mi horario') + `<div class="hoja-cuerpo"><div class="hoja-in">
    <div class="peq muted">Toca un casillero para poner qué clase tuya es a esa hora. Cada clase dura 45 minutos. ${nSem ? 'Tienes ' + plural(nSem, 'período', 'períodos') + ' por semana en esta app.' : ''}</div>
    ${g}
    <details class="plega" ${abierto ? 'open' : ''}><summary>⏰ Horas de inicio de los períodos</summary><div class="dentro" style="display:flex;flex-direction:column;gap:8px">
      ${E.periodos.map((h, i) => `<div class="per-fila"><span class="peq muted" style="min-width:70px">Período ${i + 1}</span><input type="time" value="${esc(h)}" data-per="${i}" step="300"><button class="btn sm ghost" data-act="quitarPeriodo" data-i="${i}">Quitar</button></div>`).join('')}
      <button class="btn sm soft" data-act="agregarPeriodo">＋ Agregar período</button>
      <div class="peq muted">Si cambias una hora, las clases de esa hora se mueven solas.</div></div></details>
  </div></div>`;
  const cuN = $('.hoja-cuerpo', d); if(cuN) cuN.scrollTop = scroll;
  $$('[data-per]', d).forEach(inp => inp.addEventListener('change', () => cambiarPeriodo(Number(inp.dataset.per), inp.value)));
}
function cambiarPeriodo(i, nueva){
  const vieja = E.periodos[i];
  if(!nueva || nueva === vieja){ pintarHorario(); return; }
  if(E.periodos.includes(nueva)){ toast('Ya hay un período a esa hora'); pintarHorario(); return; }
  E.periodos[i] = nueva;
  E.periodos.sort((a, b) => minutos(a) - minutos(b));
  for(const p of E.paralelos) for(const h of p.horario.concat(p.horarioAntes || [])) if(h.hora === vieja) h.hora = nueva;
  guardar(); pintarHorario(); toast('Hora cambiada');
}
function elegirCursoCelda(dia, hora){
  const actual = cursoEn(dia, hora);
  const d = abrirCapa(`<div class="dlg" role="dialog" aria-modal="true"><h3>${cap(DIAS[dia])} · ${esc(hora)}</h3><p class="peq muted">¿Qué clase tuya es a esta hora?</p>
    ${materiasActivas().map(m => `<div class="campo"><span class="lbl">${esc(m.icono)} ${esc(m.nombre)}</span><div class="chips">${cursosDe(m.id).map(p =>
      `<button class="chip par-chip ${actual && actual.id === p.id ? 'on' : ''}" data-r="${esc(p.id)}"><span class="pt" style="background:${p.color}"></span>${esc(p.nombre)}</button>`).join('')}</div></div>`).join('')}
    <div class="fila"><button class="btn ghost" data-r="">Libre</button><button class="btn ghost" data-r="·">Cancelar</button></div></div>`, {cls:'dlg-fondo'});
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-r]');
    if(b){ if(b.dataset.r !== '·') ponerCelda(dia, hora, b.dataset.r); cerrarCapa(); }
    else if(e.target === d) cerrarCapa();
  });
}
function ponerCelda(dia, hora, par){
  for(const p of E.paralelos) p.horario = p.horario.filter(h => !(h.dia === dia && h.hora === hora));
  const p = par ? parPorId(par) : null;
  if(p) p.horario.push({dia, hora});
  guardar(); pintarHorario();
  toast(p ? `${cap(DIAS[dia])} ${hora}: ${nombreLargo(p.id)}` : `${cap(DIAS[dia])} ${hora}: libre`);
}

// ---------- Ajustes ----------
function abrirAjustes(){
  const d = abrirCapa('', {alCerrar:() => render()});
  d.dataset.ajustes = '1';
  pintarAjustes(d);
}
function pintarAjustes(d = hojaCon('ajustes')){
  if(!d) return;
  const cu = $('.hoja-cuerpo', d), scroll = cu ? cu.scrollTop : 0, abierto = !!$('details.plega[open]', d);
  const dc = haceDias(E.ultCopia);
  const nFotos = new Set(E.clases.flatMap(c => c.fotos || [])).size;
  const nDocs = E.ideas.reduce((s, i) => s + (i.docs || []).length, 0);
  const nSem = E.paralelos.reduce((s, p) => s + p.horario.length, 0);
  // Asignaturas que da (con sus cursos) y, aparte, lo que ya no da (oculto)
  const cursos = E.materias.filter(m => !materiaOculta(m)).map(m => {
    const cs = cursosDe(m.id);
    return `<div class="horario-par"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:1.3rem">${esc(m.icono)}</span><b style="flex:1;min-width:0">${esc(m.nombre)}</b><button class="btn sm soft" data-act="agregarCurso" data-m="${esc(m.id)}">＋ Curso</button>${cs.length ? `<button class="btn sm ghost" data-act="ocultarMateria" data-m="${esc(m.id)}">Ocultar</button>` : ''}</div>
      ${cs.map(p => { const usado = E.clases.some(c => c.par === p.id) || Object.keys(E.est[p.id] || {}).length;
        return `<div class="curso-fila">${badge(p.id, 'sm')}<input type="text" value="${esc(p.nombre)}" data-nombre-par="${esc(p.id)}" aria-label="Nombre del curso">${cs.length > 1 ? `<button class="btn sm ghost" data-act="ocultarCurso" data-par="${esc(p.id)}">Ocultar</button>` : ''}${usado ? '' : `<button class="btn sm ghost" data-act="quitarCurso" data-par="${esc(p.id)}">Quitar</button>`}</div>`; }).join('') || '<div class="peq muted">Sin cursos: no aparece en la barra de abajo.</div>'}</div>`;
  }).join('');
  const ocultos = cursosOcultos();
  const ocultosHTML = ocultos.length ? `<div class="horario-par"><b>🙈 Ya no las doy (ocultas)</b>
      ${ocultos.map(p => `<div class="oculta-fila">${badge(p.id, 'sm')}<span class="tx"><b>${esc(nombreLargo(p.id))}</b><span>${p.ocultoEn ? 'Oculta desde el ' + esc(fCorta(iso(new Date(p.ocultoEn)))) : 'Oculta'}</span></span><button class="btn sm soft" data-act="mostrarCurso" data-par="${esc(p.id)}">Mostrar</button></div>`).join('')}
      <div class="peq muted">No salen en la barra, en Hoy, en el horario ni en el avance. Sus clases y su avance se conservan. Jarvis sabe que ya no las das.</div></div>` : '';
  const tri = E.trimestres.map((t, i) => `<div class="tri-fila"><b>${ORD(i + 1)}</b><input type="date" value="${esc(t.ini)}" data-tri="${i}" data-k="ini" aria-label="Inicio del ${ORD(i + 1)} trimestre"><span class="muted">al</span><input type="date" value="${esc(t.fin)}" data-tri="${i}" data-k="fin" aria-label="Fin del ${ORD(i + 1)} trimestre"></div>`).join('');
  const voces = VOZ.lista.map(v => `<option value="${esc(v.voiceURI)}" ${VOZ.elegida && VOZ.elegida.voiceURI===v.voiceURI?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('');
  let antesV2 = false, antesV5 = false; try{ antesV2 = !!localStorage.getItem(CLAVE_ANTES_V2); antesV5 = !!localStorage.getItem(CLAVE_ANTES_V5); }catch(e){}
  d.innerHTML = cabecera('Ajustes') + `<div class="hoja-cuerpo"><div class="hoja-in">
    <section class="card"><h3>🕒 Mi horario</h3><div class="peq muted">${nSem ? plural(nSem, 'período', 'períodos') + ' por semana.' : 'Todavía no tiene horas.'} Con el horario, la pantalla Hoy te dice qué clase toca y cuál falta anotar.</div>
      <button class="btn soft" data-act="horario">Ver y editar mi horario</button></section>

    <section class="card"><h3>📚 Asignaturas y cursos</h3><div class="peq muted">Cambia el nombre de un curso o agrega otro. Si ya no das una asignatura o un curso, tócale <b>Ocultar</b>: desaparece de la app sin borrar lo anotado, y puedes volver a mostrarlo cuando quieras.</div>
      ${cursos}${ocultosHTML}<button class="btn sm ghost" data-act="agregarMateria">＋ Agregar otra asignatura</button></section>

    <section class="card"><h3>📅 Trimestres</h3><div class="peq muted">Con estas fechas la app te dice cuántas semanas quedan. Vienen las del régimen Costa 2026-2027.</div>${tri}</section>

    ${cursosDe('ing').length ? `<section class="card"><h3>🔊 Voz en inglés</h3>
      ${!HAY_VOZ ? '<div class="peq">Este navegador no tiene voz. Abre la app en Chrome.</div>' : VOZ.lista.length ? `<div class="campo"><label for="aVoz">Voz</label><select id="aVoz">${voces}</select></div>` : '<div class="peq">No encontré voces en inglés en este celular. Busca «Salida de texto a voz» en los Ajustes del celular e instala Inglés (Estados Unidos).</div>'}
      <div class="campo"><span class="lbl">Velocidad</span><div class="seg">${[[0.9,'Normal'],[0.7,'Despacio'],[0.5,'Muy despacio']].map(([v, n]) => `<button class="${E.ajustes.vel===v?'on':''}" data-act="aVel" data-v="${v}">${n}</button>`).join('')}</div></div>
      <button class="btn sm soft" data-act="hablar" data-t="Good morning, class! How are you today?">▶ Probar voz</button></section>` : ''}

    <section class="card"><h3>🤖 Jarvis</h3>
      <div class="peq">${E.ultJarvis ? 'Último envío: ' + esc(cuandoTxt(E.ultJarvis)) + '.' : 'Todavía no le envías el diario.'} Al tocar el botón se abre el menú Compartir: elige Telegram y el chat de Jarvis. Va tu avance, tu horario, las clases de las últimas dos semanas, las ideas nuevas con sus documentos y lo que ya no das.</div>
      <button class="btn" data-act="enviarJarvis">📨 Enviar el diario a Jarvis</button>
      <div class="peq muted">Para guardar un documento que te llegó por WhatsApp: toca Compartir y elige «Diario». Si no aparece, abre el Diario desde su ícono con internet: el celular actualiza la app solo en uno o dos días.</div></section>

    <section class="card"><h3>💾 Copia de seguridad</h3>
      <div class="peq">${dc === null ? 'Todavía no guardas ninguna copia.' : dc === 0 ? 'Última copia: hoy.' : 'Última copia: hace ' + plural(dc, 'día.', 'días.')} Todo vive solo en este celular: la copia te salva si se borran los datos del navegador o cambias de celular. Envíatela por WhatsApp o Telegram, o guárdala en Drive.</div>
      <div class="peq muted" id="aProt"></div>
      <button class="btn" data-act="copia" data-fotos="1">Guardar copia completa${nFotos || nDocs ? ' (con ' + [nFotos ? plural(nFotos, 'foto', 'fotos') : '', nDocs ? plural(nDocs, 'documento', 'documentos') : ''].filter(Boolean).join(' y ') + ')' : ''}</button>
      ${nFotos || nDocs ? '<button class="btn soft" data-act="copia" data-fotos="0">Guardar copia sin fotos ni documentos (más liviana)</button>' : ''}
      <button class="btn ghost" data-act="restaurar">Restaurar una copia</button></section>

    <section class="card"><h3>🎨 Apariencia</h3><div class="seg">${[['auto','Automático'],['light','Claro'],['dark','Oscuro']].map(([v, n]) => `<button class="${E.ajustes.tema===v?'on':''}" data-act="aTema" data-v="${v}">${n}</button>`).join('')}</div></section>

    <details class="plega" ${abierto ? 'open' : ''}><summary>⚙️ Avanzado</summary><div class="dentro" style="display:flex;flex-direction:column;gap:10px">
      <button class="btn ghost" data-act="actualizar">Actualizar la app ahora</button>
      <div class="peq muted">Úsalo si después de una mejora algo no responde. No borra tus datos.</div>
      ${antesV2 ? `<button class="btn ghost" data-act="bajarV1">Descargar los datos de la versión 1</button>
      <div class="peq muted">Es la copia intacta de lo que tenías antes de esta versión, por si algo hiciera falta.</div>` : ''}
      ${antesV5 ? `<button class="btn ghost" data-act="bajarAntes5">Descargar los datos de antes del horario de diciembre</button>
      <div class="peq muted">Copia intacta de cómo estaba todo antes de cargar el horario nuevo. Se puede restaurar como cualquier copia.</div>` : ''}
      <div class="campo" style="margin-top:8px"><label for="aBorrarTxt">Borrar clases, avance y fotos de todas las asignaturas (deja el horario, los temas y las ideas). Escribe BORRAR para confirmar:</label>
        <input type="text" id="aBorrarTxt" autocomplete="off" autocapitalize="characters"></div>
      <button class="btn danger" data-act="borrarTodo" id="aBorrar" disabled>Borrar clases y avance</button>
      <div class="peq muted" style="text-align:center">Diario de Clases · versión ${VERSION_APP}</div></div></details>
  </div></div>`;
  $('.hoja-cuerpo', d).scrollTop = scroll;
  const sv = $('#aVoz', d);
  if(sv) sv.addEventListener('change', () => { E.ajustes.voz = sv.value; guardar(); elegirVoz(); hablar('Hello! This is my voice.'); });
  const bt = $('#aBorrarTxt', d);
  bt.addEventListener('input', () => { $('#aBorrar', d).disabled = bt.value.trim().toUpperCase() !== 'BORRAR'; });
  $$('[data-nombre-par]', d).forEach(inp => inp.addEventListener('change', () => {
    const p = parPorId(inp.dataset.nombrePar), v = inp.value.trim();
    if(p && v){ p.nombre = v; guardar(); toast('Nombre guardado'); } else if(p) inp.value = p.nombre;
  }));
  $$('[data-tri]', d).forEach(inp => inp.addEventListener('change', () => {
    const t = E.trimestres[Number(inp.dataset.tri)]; if(!t) return;
    t[inp.dataset.k] = inp.value; guardar(); toast('Fecha guardada');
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
function colorLibre(lista, usados){ return lista.find(c => !usados.includes(c)) || lista[usados.length % lista.length]; }
async function agregarCurso(mid){
  const m = matPorId(mid); if(!m) return;
  const progs = E.programas.filter(p => p.materia === mid);
  const r = await pedirDatos(`Nuevo curso de ${m.nombre}`, [
    {k:'grado', label:'Grado', v:progs.length ? progs[progs.length - 1].nombre : '', ph:'Ej.: 9.º', lista:progs.map(p => p.nombre), max:12},
    {k:'par', label:'Paralelo', ph:'Ej.: B', max:6},
  ], 'Agregar', 'Si el grado ya existe, el curso nuevo comparte su lista de temas.');
  if(!r) return;
  if(!r.grado || !r.par){ toast('Escribe el grado y el paralelo'); return; }
  const gnorm = norm(r.grado).replace(/\s/g, '');
  let pr = progs.find(p => norm(p.nombre).replace(/\s/g, '') === gnorm);
  if(!pr){ pr = {id:'g' + uid(), materia:mid, nombre:r.grado}; E.programas.push(pr); }
  const nombre = pr.nombre + ' ' + r.par.toUpperCase();
  const existe = E.paralelos.find(p => p.prog === pr.id && norm(p.nombre) === norm(nombre));
  if(existe && existe.oculto){ mostrarCurso(existe.id); return; }   // estaba oculto: vuelve con lo que tenía anotado
  if(existe){ toast('Ese curso ya existe'); return; }
  const hermanos = cursosProg(pr.id);
  const color = hermanos.length ? colorLibre(COLORES, hermanos.map(p => p.color)) : m.color;
  const id = 'c' + uid();
  E.paralelos.push({id, prog:pr.id, nombre, color, horario:[]});
  E.est[id] = {};
  guardar(); pintarAjustes(); pintarNav();
  toast(`Curso agregado: ${m.corto} ${nombre}${temasProg(pr.id).length ? '' : '. Agrega sus temas en ' + m.corto + ' → Temas'}`);
}
async function agregarMateria(){
  const r = await pedirDatos('Nueva asignatura', [
    {k:'nombre', label:'Nombre', ph:'Ej.: Educación Física', max:30},
    {k:'icono', label:'Ícono (un emoji)', v:'📘', max:8},
    {k:'grado', label:'Grado', ph:'Ej.: 1.º', max:12},
    {k:'par', label:'Paralelo', ph:'Ej.: A', max:6},
  ], 'Agregar');
  if(!r) return;
  if(!r.nombre || !r.grado || !r.par){ toast('Escribe el nombre, el grado y el paralelo'); return; }
  const color = colorLibre(T2.coloresMateria, E.materias.map(m => m.color));
  const mid = 'm' + uid(), pid = 'g' + uid(), id = 'c' + uid();
  const corto = r.nombre.length > 11 ? r.nombre.split(' ')[0].slice(0, 11) : r.nombre;
  E.materias.push({id:mid, nombre:r.nombre, corto, icono:r.icono || '📘', ico:'libro', color, hicimos:T2.hicimosGenerico.slice()});
  E.programas.push({id:pid, materia:mid, nombre:r.grado});
  E.paralelos.push({id, prog:pid, nombre:r.grado + ' ' + r.par.toUpperCase(), color, horario:[]});
  E.est[id] = {};
  guardar(); pintarAjustes(); pintarNav();
  toast(`${r.nombre} agregada. Ponle sus horas en Mi horario y sus temas en la pestaña Temas.`);
}
async function quitarCurso(par){
  const p = parPorId(par); if(!p) return;
  if(E.clases.some(c => c.par === par) || Object.keys(E.est[par] || {}).length){ toast('Ese curso tiene clases o avance anotado: no se puede quitar'); return; }
  if(!(await confirmar('¿Quitar el curso?', `Se quita <b>${esc(nombreLargo(par))}</b> y sus horas del horario. Los temas de la asignatura se conservan.`, 'Quitar', true))) return;
  E.paralelos = E.paralelos.filter(x => x.id !== par);
  delete E.est[par];
  guardar(); pintarAjustes(); pintarNav();
  toast('Curso quitado');
}

// ---------- Ocultar lo que ya no da (versión 5) ----------
// Ocultar no borra nada: guarda sus horas aparte (para devolverlas si se muestra otra vez) y deja una nota
// en el registro de cambios, que va en el próximo envío a Jarvis.
function ocultarCursos(ids){
  const t = ahora(), nombres = [];
  for(const id of ids){
    const p = parPorId(id); if(!p || p.oculto) continue;
    nombres.push(nombreLargo(p.id));
    p.oculto = true; p.ocultoEn = t; p.horarioAntes = p.horario.slice(); p.horario = [];
  }
  if(nombres.length) nuevoCambio(E, 'oculto', `Ya no da: ${nombres.join(', ')}`, t);
  return nombres;
}
const TXT_OCULTAR = 'de la barra de abajo, de Hoy, del horario y del avance que va a Jarvis. <b>No se borra nada</b> de lo anotado. En el próximo envío, Jarvis sabrá que ya no la das. Puedes volver a mostrarla en Ajustes cuando quieras.';
async function ocultarMateria(mid){
  const m = matPorId(mid), cs = cursosDe(mid); if(!m || !cs.length) return;
  const ok = await confirmar(`¿Ya no das ${m.nombre}?`, `${cs.length > 1 ? `Se ocultan sus cursos (${cs.map(p => esc(p.nombre)).join(', ')})` : 'Se oculta'} ${TXT_OCULTAR}`, 'Sí, ocultar');
  if(!ok) return;
  const n = ocultarCursos(cs.map(p => p.id));
  guardar(); pintarAjustes(); pintarNav();
  toast(`${m.nombre} quedó oculta${n.length > 1 ? ' (' + n.length + ' cursos)' : ''}`);
}
async function ocultarCurso(par){
  const p = parPorId(par); if(!p || p.oculto) return;
  if(!(await confirmar(`¿Ya no das ${nombreLargo(par)}?`, `Se oculta ${TXT_OCULTAR}`, 'Sí, ocultar'))) return;
  ocultarCursos([par]);
  guardar(); pintarAjustes(); pintarNav();
  toast(`${nombreLargo(par)} quedó oculto`);
}
function mostrarCurso(par){
  const p = parPorId(par); if(!p || !p.oculto) return;
  // Sus horas vuelven al horario solo donde el casillero sigue libre
  const devueltas = [], ocupadas = [];
  for(const h of p.horarioAntes || []){
    if(cursoEn(h.dia, h.hora) || devueltas.some(x => x.dia === h.dia && x.hora === h.hora)) ocupadas.push(h); else devueltas.push({dia:h.dia, hora:h.hora});
  }
  p.oculto = false; delete p.ocultoEn; delete p.horarioAntes; p.horario = devueltas;
  E.est[p.id] = E.est[p.id] || {};
  nuevoCambio(E, 'visible', `Vuelve a dar: ${nombreLargo(p.id)}`);
  guardar(); pintarAjustes(); pintarNav();
  toast(`${nombreLargo(p.id)} se muestra otra vez` + (devueltas.length ? ` con ${plural(devueltas.length, 'hora', 'horas')} en el horario` : '. Ponle sus horas en Mi horario') + (ocupadas.length ? ` (${plural(ocupadas.length, 'hora ya estaba ocupada', 'horas ya estaban ocupadas')})` : ''));
}

// ---------- Copias ----------
function descargar(texto, nombre){
  const url = URL.createObjectURL(new Blob([texto], {type:'text/plain'}));
  const a = document.createElement('a'); a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const aDataURL = b => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => mal(r.error); r.readAsDataURL(b); });
async function compartirArchivo(texto, nombre, titulo){
  try{
    const f = new File([texto], nombre, {type:'text/plain'});
    if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], title:titulo}); return 'compartido'; }
  }catch(e){ if(e && e.name === 'AbortError') return 'cancelado'; }
  descargar(texto, nombre); return 'descargado';
}
async function guardarCopia(conFotos){
  toast('Preparando la copia…');
  const paquete = {app:'diario-ingles', v:2, generado:new Date().toISOString(), datos:E, fotos:{}, docs:{}};
  if(conFotos){
    for(const id of new Set(E.clases.flatMap(c => c.fotos || []))){
      const b = await FDB.get(id).catch(() => null);
      if(b) paquete.fotos[id] = await aDataURL(b);
    }
    for(const id of new Set(E.ideas.flatMap(i => (i.docs || []).map(x => x.id)))){
      const b = await DDB.get(id).catch(() => null);
      if(b) paquete.docs[id] = await aDataURL(b);
    }
  }
  const nombre = 'copia-diario-clases-' + hoyISO() + (conFotos ? '' : '-sin-fotos') + '.txt';
  const r = await compartirArchivo(JSON.stringify(paquete), nombre, 'Copia del Diario de Clases');
  if(r === 'cancelado'){ toast('Copia cancelada'); return; }
  toast(r === 'descargado' ? 'Copia guardada en Descargas: ' + nombre : 'Copia lista. Si elegiste Drive, WhatsApp o Telegram, queda guardada ahí.');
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
  try{ p = JSON.parse(await file.text()); }catch(e){ toast('Ese archivo no es una copia del Diario'); return; }
  if(!p || p.app !== 'diario-ingles' || !p.datos || !Array.isArray(p.datos.clases)){ toast('Ese archivo no es una copia del Diario'); return; }
  const fecha = p.generado ? fLarga(iso(new Date(p.generado))) : 'fecha desconocida';
  const nF = Object.keys(p.fotos || {}).length;
  const ok = await confirmar('¿Restaurar esta copia?',
    `La copia es del <b>${esc(fecha)}</b> y tiene <b>${p.datos.clases.length}</b> clases${nF ? ', ' + nF + ' fotos' : ''}${(p.datos.ideas || []).length ? ' y ' + plural(p.datos.ideas.length, 'idea', 'ideas') : ''}. En este celular hay <b>${E.clases.length}</b> clases.<br><br>Lo de este celular se reemplaza por lo de la copia.${(!p.datos.v || p.datos.v < 2) ? '<br><br>Es una copia de la versión 1 (solo Inglés): se le agregan las otras asignaturas.' : ''}`, 'Restaurar', true);
  if(!ok) return;
  const nuevo = normalizar(p.datos);
  if(!nuevo){ toast('La copia está dañada: no se restauró nada'); return; }
  const viejas = new Set(E.clases.flatMap(c => c.fotos || []));
  const viejosDocs = new Set(E.ideas.flatMap(i => (i.docs || []).map(x => x.id)));
  E = nuevo;
  for(const [id, u] of Object.entries(p.fotos || {})){ try{ await FDB.put(id, dataURLaBlob(u)); }catch(e){} }
  for(const [id, u] of Object.entries(p.docs || {})){ try{ await DDB.put(id, dataURLaBlob(u)); }catch(e){} }
  // Las fotos que ya no se usan se borran; las que faltan en una copia sin fotos se conservan si estaban
  const usadas = new Set(E.clases.flatMap(c => c.fotos || []));
  for(const id of viejas) if(!usadas.has(id)) await FDB.del(id).catch(() => {});
  const usadosDocs = new Set(E.ideas.flatMap(i => (i.docs || []).map(x => x.id)));
  for(const id of viejosDocs) if(!usadosDocs.has(id)) await DDB.del(id).catch(() => {});
  guardar(); elegirVoz(); aplicarTema();
  while(pila.length) cerrarCapa();
  render();
  toast('Copia restaurada');
}
async function bajarV1(){ await bajarAntes(CLAVE_ANTES_V2, 'copia-diario-ingles-version-1.txt', 'Datos de la versión 1'); }
// Descarga una de las copias intactas guardadas antes de una actualización (se puede restaurar como copia)
async function bajarAntes(clave, nombre, titulo){
  let crudo = null; try{ crudo = localStorage.getItem(clave); }catch(e){}
  if(!crudo){ toast('No hay esa copia en este celular'); return; }
  let datos; try{ datos = JSON.parse(crudo); }catch(e){ toast('Esa copia está dañada'); return; }
  const r = await compartirArchivo(JSON.stringify({app:'diario-ingles', v:datos.v || 1, generado:new Date().toISOString(), datos, fotos:{}}), nombre, titulo);
  if(r === 'descargado') toast('Guardado en Descargas: ' + nombre);
}

// ---------- Resumen para enviar ----------
function resumenCurso(p){
  const cl = clasesDe(p.id), nCl = cl.filter(c => c.tipo === 'clase').length, nSin = cl.length - nCl;
  const temas = temasProg(p.prog);
  const term = temas.filter(x => estDe(p.id, x.id) === 'listo').map(x => x.es);
  const curso = temas.filter(x => estDe(p.id, x.id) === 'curso').map(x => x.es);
  const sig = siguienteTema(p.id), ult = ultimaClase(p.id), rep = paraRepasar(p.id);
  let t = `\n*${p.nombre}* (${plural(nCl, 'clase', 'clases')}${nSin ? ', ' + nSin + ' sin clase' : ''})\n`;
  t += `✅ Terminados: ${!term.length ? 'ninguno todavía' : term.length > 8 ? term.length + ' de ' + temas.length + ' temas (el último: ' + term[term.length - 1] + ')' : term.join(', ')}\n`;
  if(curso.length) t += `▶️ En curso: ${curso.join(', ')}\n`;
  if(sig) t += `⏭️ Sigue: ${sig.es}\n`;
  if(rep.length) t += `🔁 Para repasar: ${rep.map(x => x.es).join(', ')}\n`;
  if(ult){
    const tm = ult.temaId ? temaPorId(ult.temaId) : null;
    t += `📝 Última clase (${fCorta(ult.fecha)}): ${tm ? tm.es : 'sin tema'}${ult.resumen ? ' — ' + ult.resumen.replace(/[.\s]+$/, '') : ''}${ult.deber ? '. Deber: ' + ult.deber : ''}\n`;
  }
  return t;
}
function textoResumen(mid){
  const ms = mid ? [matPorId(mid)].filter(Boolean) : materiasActivas();
  let t = `📘 Avance al ${fLarga(hoyISO())}\n`;
  for(const m of ms){
    t += `\n${m.icono} *${m.nombre.toUpperCase()}*`;
    for(const p of cursosDe(m.id)) t += resumenCurso(p);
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
  mas(){
    const extra = navMaterias().extra;
    const d = abrirCapa(`<div class="dlg" role="dialog" aria-modal="true"><h3>Más asignaturas</h3>${extra.map(m => `<button class="mat-fila" data-r="${esc(m.id)}" style="--c:${m.color}"><span class="mat-ico">${esc(m.icono)}</span><span class="mat-tx"><b>${esc(m.nombre)}</b></span><span class="chev">›</span></button>`).join('')}
      <div class="fila"><button class="btn ghost" data-r="">Cerrar</button></div></div>`, {cls:'dlg-fondo'});
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if(b){ const v = b.dataset.r; cerrarCapa(); if(v){ U.tab = v; window.scrollTo(0, 0); render(); } }
      else if(e.target === d) cerrarCapa();
    });
  },
  seg(b){ U.seg[U.tab] = b.dataset.v; render(); },
  prog(b){ U.prog[U.tab] = b.dataset.v; render(); },
  uni(b){ const k = b.dataset.k; U.abiertas[k] = b.getAttribute('aria-expanded') !== 'true'; render(); },
  cerrar(){ cerrarCapa(); },
  ajustes(){ abrirAjustes(); },
  horario(){ abrirHorario(); },
  anotar(b){ abrirForm(null, b.dataset.par, U.tab === 'hoy' ? null : U.tab, b.dataset.hora); },
  verDiario(b){ const m = matDePar(b.dataset.par); if(!m) return; U.tab = m.id; U.seg[m.id] = 'diario'; U.diarioPar[m.id] = b.dataset.par; window.scrollTo(0, 0); render(); },
  diarioPar(b){ U.diarioPar[U.tab] = b.dataset.par; render(); },
  ciclo(b){
    const par = b.dataset.par, tema = b.dataset.tema, s = estDe(par, tema);
    const n = s === '' ? 'curso' : s === 'curso' ? 'listo' : '';
    E.est[par] = E.est[par] || {};
    if(n) E.est[par][tema] = n; else delete E.est[par][tema];
    guardar(); render();
    toast(`${nombreLargo(par)} · ${temaPorId(tema).es}: ${textoEst(n)}`);
  },
  async revisarDeber(b){
    const c = E.clases.find(x => x.id === b.dataset.id); if(!c) return;
    if(!(await confirmar('¿Ya revisaste este deber?', `<b>${esc(nombreLargo(c.par))}</b> · ${esc(fCorta(c.fecha))}<br>«${esc(c.deber)}»`, 'Sí, ya lo revisé'))) return;
    c.deberRev = true; guardar(); render(); toast('Deber marcado como revisado');
  },
  resumen(b){ compartirTexto(textoResumen(b.dataset.m || '')); },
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
    t.video = limpio; guardar(); pintarTema(hojaCon('tema')); toast(limpio ? 'Enlace guardado' : 'Enlace quitado');
  },
  editarTema(b){ abrirEditarTema(b.dataset.id, b.dataset.prog); },
  voyAqui(b){ abrirVoyAqui(b.dataset.prog, b.dataset.par); },
  vPar(b){ if(V){ V.par = b.dataset.par; pintarVoyAqui(); } },
  vElegir(b){ voyElegir(b.dataset.id); },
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
    const id = b.dataset.par, p = parPorId(id), p0 = parPorId(F.pars[0]);
    const mismoGrado = p0 && p0.prog === p.prog;
    if(F.id){ F.pars = [id]; if(!mismoGrado){ F.temaId = ''; F.terminado = false; } }
    else if(F.pars.includes(id)) F.pars = F.pars.filter(x => x !== id);
    else if(p0 && !mismoGrado){ F.pars = [id]; F.temaManual = false; }
    else F.pars.push(id);
    if(p0 && !mismoGrado){ const m = matDePar(id); F.hicimos = F.hicimos.filter(x => m && m.hicimos.includes(x)); }
    if(!F.temaManual && !F.id) F.temaId = F.pars.length ? temaSugerido(F.pars[0]) : '';
    pintarForm();
  },
  fTipo(b){ leerForm(); F.tipo = b.dataset.v; pintarForm(); },
  fMotivo(b){ leerForm(); F.motivo = F.motivo === b.dataset.v ? '' : b.dataset.v; pintarForm(); },
  fHice(b){ leerForm(); const v = b.dataset.v; F.hicimos = F.hicimos.includes(v) ? F.hicimos.filter(x => x !== v) : F.hicimos.concat(v); pintarForm(); },
  fComo(b){ leerForm(); F.como = F.como === b.dataset.v ? '' : b.dataset.v; pintarForm(); },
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
    if(!(await confirmar('¿Eliminar este registro?', 'Se borra la clase y sus fotos. El avance del tema no cambia; si hace falta, corrígelo en el mapa de Temas.', 'Eliminar', true))) return;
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
    const lista = temasProg(T.prog), i = lista.findIndex(t => t.id === T.id), j = i + Number(b.dataset.d);
    if(i < 0 || j < 0 || j >= lista.length) return;
    const t = lista[i], vecino = lista[j];
    if((vecino.unidad || '') !== (t.unidad || '')){
      // Al pasar el borde de una unidad, el tema entra a la unidad vecina
      t.unidad = vecino.unidad || ''; T.unidad = t.unidad;
    } else { [lista[i], lista[j]] = [lista[j], lista[i]]; reordenar(T.prog, lista); }
    guardar(); pintarEditarTema(); render(); toast(t.unidad ? 'Ahora está en ' + t.unidad : 'Orden cambiado');
  },
  async eBorrar(){
    const t = temaPorId(T.id); if(!t) return;
    const n = E.clases.filter(c => c.temaId === t.id).length;
    if(!(await confirmar('¿Eliminar el tema?', `«${esc(t.es)}» se quita de la lista.${n ? ' Las ' + n + ' clases donde lo anotaste se conservan, pero dirán «tema borrado».' : ''}`, 'Eliminar', true))) return;
    E.temas = E.temas.filter(x => x.id !== t.id);
    for(const p of Object.keys(E.est)) delete E.est[p][t.id];
    // Las ideas de ese tema se quedan, con su nombre escrito
    for(const i of E.ideas) if(i.temaId === t.id){ if(!i.titulo) i.titulo = t.es; i.temaId = ''; }
    guardar();
    while(pila.length) cerrarCapa();
    render(); toast('Tema eliminado');
  },
  guardarTema(){ guardarTema(); },
  // Horario
  hCelda(b){ elegirCursoCelda(Number(b.dataset.dia), b.dataset.hora); },
  agregarPeriodo(){
    const ult = E.periodos.length ? minutos(E.periodos[E.periodos.length - 1]) : 7 * 60 - 45;
    let h = aHora(ult + 45);
    while(E.periodos.includes(h)) h = aHora(minutos(h) + 5);
    E.periodos.push(h); E.periodos.sort((a, b) => minutos(a) - minutos(b));
    guardar(); pintarHorario(); toast('Período agregado a las ' + h + '. Cambia la hora si hace falta.');
  },
  async quitarPeriodo(b){
    const i = Number(b.dataset.i), h = E.periodos[i];
    const n = E.paralelos.reduce((s, p) => s + p.horario.filter(x => x.hora === h).length, 0);
    if(n && !(await confirmar('¿Quitar el período?', `A las ${esc(h)} tienes ${plural(n, 'clase', 'clases')} en el horario. Se quitan del horario (lo anotado no se toca).`, 'Quitar', true))) return;
    E.periodos.splice(i, 1);
    for(const p of E.paralelos) p.horario = p.horario.filter(x => x.hora !== h);
    guardar(); pintarHorario();
  },
  // Ajustes
  agregarCurso(b){ agregarCurso(b.dataset.m); },
  agregarMateria(){ agregarMateria(); },
  quitarCurso(b){ quitarCurso(b.dataset.par); },
  ocultarMateria(b){ ocultarMateria(b.dataset.m); },
  ocultarCurso(b){ ocultarCurso(b.dataset.par); },
  mostrarCurso(b){ mostrarCurso(b.dataset.par); },
  avisoHorario(b){
    if(E.aviso5){ E.aviso5.visto = true; guardar(); }
    render();
    if(b.dataset.v === 'ver') abrirHorario(); else if(b.dataset.v === 'ajustes') abrirAjustes();
  },
  bajarAntes5(){ bajarAntes(CLAVE_ANTES_V5, 'copia-diario-antes-del-horario-de-diciembre.txt', 'Datos de antes del horario de diciembre'); },
  aVel(b){ E.ajustes.vel = Number(b.dataset.v); guardar(); pintarAjustes(); hablar('Listen and repeat.'); },
  aTema(b){ E.ajustes.tema = b.dataset.v; guardar(); aplicarTema(); pintarAjustes(); },
  copia(b){ guardarCopia(b.dataset.fotos === '1'); },
  restaurar(){ const i = $('#inCopia'); i.value = ''; i.click(); },
  bajarV1(){ bajarV1(); },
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

// Ideas, documentos y Jarvis
Object.assign(ACT, {
  nuevaIdea(b){ abrirIdea(null, {m:b.dataset.m || ''}); },
  verIdeas(){ abrirListaIdeas(); },
  abrirIdea(b){ abrirIdea(b.dataset.id); },
  iProg(b){ leerIdea(); if(I.prog !== b.dataset.v){ I.prog = b.dataset.v; I.temaId = ''; } pintarIdea(); },
  iMat(b){ leerIdea(); const v = b.dataset.v; I.material = I.material.includes(v) ? I.material.filter(x => x !== v) : I.material.concat(v); pintarIdea(); },
  iEstado(b){ leerIdea(); I.estado = b.dataset.v; pintarIdea(); },
  iParaProx(b){ leerIdea(); I.para = I.para === b.dataset.v ? '' : b.dataset.v; pintarIdea(); },
  iDoc(b){
    leerIdea();
    const i = b.dataset.src === 'camara' ? $('#inDocFoto') : b.dataset.src === 'galeria' ? $('#inDocGaleria') : $('#inDoc');
    i.value = ''; i.click();
  },
  iQuitarDoc(b){
    leerIdea();
    const id = b.dataset.id;
    I.docs = I.docs.filter(x => x.id !== id);
    if(I.nuevos.includes(id)){ I.nuevos = I.nuevos.filter(x => x !== id); DDB.del(id).catch(() => {}); } else I.quitados.push(id);
    pintarIdea();
  },
  abrirDoc(b){ abrirDoc(b.dataset.id); },
  bajarDoc(b){ bajarDoc(b.dataset.id); },
  guardarIdea(){ guardarIdea(false); },
  guardarEnviarIdea(){ guardarIdea(true); },
  async borrarIdea(){
    if(!I || !I.id) return;
    const id = I.id, idea = ideaPorId(id); if(!idea) return;
    if(!(await confirmar('¿Eliminar la idea?', `Se borra «${esc(tituloIdea(idea))}»${idea.docs.length ? ' y sus ' + plural(idea.docs.length, 'documento', 'documentos') : ''}. Si ya tienes el material, mejor márcala «Archivada».`, 'Eliminar', true))) return;
    const docs = idea.docs.map(x => x.id).concat(I ? I.nuevos : []);
    E.ideas = E.ideas.filter(x => x.id !== id);
    guardar();
    if(I) I.guardado = true;
    cerrarCapa();
    borrarDocs(docs);
    refrescarCapas();
    toast('Idea eliminada');
  },
  enviarJarvis(){ enviarJarvis(); },
});

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if(!b || b.disabled) return;
  const f = ACT[b.dataset.act];
  if(f) f(b, e);
});
const CAMPOS_F = {fResumen:'resumen', fFunciono:'funciono', fDeber:'deber', fProximo:'proximo'};
const CAMPOS_I = {iTitulo:'titulo', iQue:'que'};
document.addEventListener('input', e => {
  if(e.target.id === 'qBuscar'){ U.q = e.target.value; const r = $('#resBuscar'); if(r) r.innerHTML = resultadosBusqueda(); }
  // Lo que se escribe en el formulario queda guardado al instante (no se pierde al agregar fotos o tocar botones)
  if(F && CAMPOS_F[e.target.id]) F[CAMPOS_F[e.target.id]] = e.target.value;
  if(I && CAMPOS_I[e.target.id]) I[CAMPOS_I[e.target.id]] = e.target.value;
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
for(const s of ['#inDoc', '#inDocFoto', '#inDocGaleria']) $(s).addEventListener('change', e => recibirDocs(Array.from(e.target.files || [])));

// ---------- Arranque ----------
cargar();
aplicarTema();
if(HAY_VOZ){
  cargarVoces();
  const alCargar = () => { const antes = VOZ.lista.length; cargarVoces(); if(!antes && U.tab === 'ing' && !pila.length) render(); };
  speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', alCargar) : (speechSynthesis.onvoiceschanged = alCargar);
  setTimeout(() => { if(!VOZ.cargada){ VOZ.cargada = true; if(U.tab === 'ing' && !pila.length) render(); } }, 2500);
}
try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }catch(e){}
if(window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', aplicarTema);
render();
// Si llegaron archivos desde otra app (Compartir → Diario), se ofrece guardarlos en una idea
revisarEntrada();
// Al volver a la app (por ejemplo, al día siguiente), se actualiza «Hoy te toca»
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && !pila.length) render(); });
