/* Temarios iniciales de las otras asignaturas (versión 2 del Diario).
   Se cargan una sola vez, al pasar de la versión 1 a la 2. Después, todo se edita en la app:
   cambiar nombres, agregar, borrar o reordenar temas no se pisa con estos datos.
   Cada tema: [ícono, nombre, detalle]. El detalle es opcional (páginas, destreza, idea central). */
const TEMARIOS = {
  materias: [
    {id:'ing', nombre:'Inglés', corto:'Inglés', icono:'🗣️', ico:'ing', color:'#3B4CC0'},
    {id:'mat', nombre:'Matemática', corto:'Matemática', icono:'➗', ico:'mat', color:'#0E7C66',
      hicimos:['Explicación','Ejemplos resueltos','Ejercicios en clase','Pasaron a la pizarra','Ficha','Trabajo en grupo','Juego','Revisión de deber','Lección o prueba','Repaso']},
    {id:'eca', nombre:'ECA', corto:'ECA', icono:'🎨', ico:'eca', color:'#C2410C',
      hicimos:['Guion o juego de inicio','Lectura','Preguntas','Dibujo','Pintar','Terminar dibujo pendiente','Trabajo en grupo','Exposición','Revisión de trabajos']},
    {id:'soc', nombre:'Estudios Sociales', corto:'Sociales', icono:'🌎', ico:'soc', color:'#7B3FB0',
      hicimos:['Pregunta gancho','Lectura','Mapa','Línea de tiempo','Debate o juicio','Trabajo en grupo','Ficha','Video','Exposición','Evaluación','Repaso']},
  ],
  // Un programa = una asignatura en un grado (todos sus paralelos comparten la lista de temas)
  programas: [
    {id:'ing7', materia:'ing', nombre:'7.º'},
    {id:'mat10', materia:'mat', nombre:'10.º'},
    {id:'eca9', materia:'eca', nombre:'9.º'},
    {id:'soc9', materia:'soc', nombre:'9.º'},
    {id:'soc10', materia:'soc', nombre:'10.º'},
  ],
  // Horario de octubre de 2026 (foto del horario). Sociales es nueva: su hora se agrega en la app.
  // dia: 1 = lunes … 5 = viernes
  cursos: [
    {id:'M10A', prog:'mat10', nombre:'10.º A', color:'#0E7C66', horario:[[1,'10:30'],[1,'11:15'],[3,'07:00'],[3,'11:15'],[4,'07:00'],[4,'07:45']]},
    {id:'E9A', prog:'eca9', nombre:'9.º A', color:'#C2410C', horario:[[2,'11:15'],[4,'11:15']]},
    {id:'S9A', prog:'soc9', nombre:'9.º A', color:'#7B3FB0', horario:[]},
    {id:'S10A', prog:'soc10', nombre:'10.º A', color:'#5B2C8F', horario:[]},
  ],
  // Solo se usa si en la versión 1 el Inglés todavía no tenía horario
  horarioIngles: {A:[[2,'07:45'],[5,'08:30']], B:[[1,'07:45'],[5,'07:00']], C:[[2,'07:00'],[5,'07:45']]},
  // Horas reales de la jornada matutina (receso 09:15 a 09:45)
  periodos: ['07:00','07:45','08:30','09:45','10:30','11:15'],
  // Régimen Costa-Galápagos 2026-2027 (cronograma del Ministerio de Educación)
  trimestres: [
    {ini:'2026-05-04', fin:'2026-08-07'},
    {ini:'2026-08-11', fin:'2026-11-13'},
    {ini:'2026-11-16', fin:'2027-02-24'},
  ],
  temas: {
    // Texto del estudiante de Matemática 10.º (Mineduc, transición curricular 2024), en el orden de su índice
    mat10: [
      ['Sección 1', [
        ['🔢','Números irracionales'],
        ['🔢','Números racionales'],
        ['⚡','Leyes de potenciación'],
        ['🔢','Números reales'],
        ['√','Radicación'],
        ['↔️','Intervalos'],
        ['📈','Funciones'],
        ['🧠','Lógica matemática'],
        ['📐','Semejanza y congruencia de triángulos'],
        ['📐','Construcción de triángulos'],
        ['📐','Razones trigonométricas'],
        ['📊','Medidas de tendencia central'],
        ['🎲','Probabilidades'],
        ['🧠','Leyes de Morgan'],
      ]],
      ['Sección 2', [
        ['➖','Operaciones con números enteros'],
        ['⚖️','Ecuaciones e inecuaciones de primer grado'],
        ['🔢','Orden y operaciones con números racionales e irracionales'],
        ['⚖️','Ecuaciones e inecuaciones con números racionales'],
        ['🧩','Problemas con números enteros, racionales e irracionales'],
        ['🔤','Monomios y polinomios'],
        ['🔬','Notación científica'],
        ['↔️','Intervalos (operaciones)'],
        ['🔤','Productos notables, factoreo y racionalización'],
      ]],
      ['Sección 3', [
        ['🔗','Conjuntos, relaciones y funciones'],
        ['📈','Características de las funciones'],
        ['⚖️','Sistemas de ecuaciones 2×2 y ecuaciones de segundo grado'],
        ['📈','Funciones lineales y cuadráticas'],
        ['🧠','Proposiciones, tablas de verdad y leyes de Morgan'],
        ['📐','Semejanza y congruencia de figuras geométricas'],
        ['📐','Puntos y líneas notables de triángulos'],
        ['🗺️','Escalas y simetrías'],
      ]],
      ['Sección 4', [
        ['📐','Triángulo rectángulo'],
        ['📐','Teorema de Pitágoras y funciones trigonométricas'],
        ['🧊','Volumen y capacidad de figuras geométricas'],
        ['📊','Datos agrupados, no agrupados y gráficos'],
        ['📊','Tipos de variables, medidas de tendencia central y de dispersión'],
        ['🎲','Introducción a probabilidades'],
      ]],
      ['Refuerzo con temas de 8.º', [
        ['➖','Números enteros: orden, valor absoluto y recta','Ficha de media hoja 1'],
      ]],
    ],
    // Fichas de ECA 9.º armadas con el libro de ECA de 7.º (PDF «CamScanner 05-10-2026»)
    eca9: [
      ['Fichas preparadas', [
        ['😄','La caricatura','PDF p. 1 · cuadrícula 6×7 · Bonil · ECA.3.1.11'],
        ['🏞️','El paisaje','PDF p. 2 · tres planos · Rafael Troya · ECA.3.1.2'],
        ['🏺','La simetría','PDF p. 3-4 · vasija y mariposa con eje · ECA.3.1.2'],
        ['🔷','Cuadriláteros superpuestos','PDF p. 7 · escala de valores · Araceli Gilbert · ECA.3.1.9'],
        ['🌀','Arte óptico','PDF p. 12 · Vasarely · ECA.3.2.16'],
        ['🦋','Mariposa por pasos y sombreado','PDF p. 13 · degradado, achurado, puntillismo · ECA.3.1.9'],
        ['🌳','Árbol en tres pasos','PDF p. 14 · sombra propia y proyectada · ECA.3.1.9'],
      ]],
      ['Páginas del PDF por preparar', [
        ['🌫️','Paisaje difuminado','PDF p. 5'],
        ['⭕','Círculos superpuestos','PDF p. 6'],
        ['🏙️','Perspectiva con 1 y 2 puntos de fuga','PDF p. 8-10'],
        ['🎸','Instrumentos musicales','PDF p. 11'],
        ['🐕','Perro con figuras base','PDF p. 15'],
        ['🧍','Canon humano de 7½ cabezas','PDF p. 16-17'],
      ]],
    ],
    // Temas elegidos del texto de Estudios Sociales (Mineduc 2024) por ser los que más enganchan
    soc9: [
      ['Plan de temas', [
        ['🧊','Los primeros humanos en América','Beringia y las teorías del poblamiento'],
        ['🪢','Los incas: un imperio sin letras','Organización y quipus'],
        ['⚜️','Revolución Francesa','Los tres estados'],
        ['🛶','Los cimarrones de Esmeraldas','Alonso de Illescas, siglo XVI'],
        ['🕊️','Guerras mundiales y derechos humanos','Creación de la ONU'],
        ['📣','Movimientos que cambiaron el mundo','Ecologista, pacifista y de mujeres · Matilde Hidalgo'],
        ['🌊','El fondo del océano','Océanos y mares · fosa de las Marianas'],
        ['🇪🇨','Conflicto con Perú','Cenepa 1995 y paz de Brasilia 1998'],
      ]],
    ],
    soc10: [
      ['Plan de temas', [
        ['🎯','Primera Guerra Mundial','Causas y consecuencias'],
        ['🚀','Guerra Fría y carrera espacial','Sputnik, la Luna y 1962'],
        ['📻','De la radio al celular','Avances científicos y cambios culturales'],
        ['🍌','El boom bananero','Los Ríos en la historia, desde 1948'],
        ['✈️','Migraciones y el feriado bancario','Migraciones de ayer y de hoy'],
        ['🌍','Si el mundo fuera un curso de 40','Población, pobreza y desigualdad'],
        ['📜','Hagamos nuestra Constitución','Democracia y participación ciudadana'],
      ]],
    ],
  },
  // Versión 5: horario de diciembre de 2026 (foto del horario de Jonathan).
  // Corrección que pidió: el viernes a la 4.ª hora (09:45) es Estudios Sociales con 10.º, no Matemática.
  // Se aplica una sola vez: reemplaza las horas de todos los cursos y oculta los que ya no tienen horas.
  horarioDic2026: {
    desde: '2026-12-10',
    cursos: {
      ing7A: {id:'A', materia:'ing', grado:'7', letra:'A'},
      ing7B: {id:'B', materia:'ing', grado:'7', letra:'B'},
      ing7C: {id:'C', materia:'ing', grado:'7', letra:'C'},
      mat10A: {id:'M10A', materia:'mat', grado:'10', letra:'A'},
      eca9A: {id:'E9A', materia:'eca', grado:'9', letra:'A'},
      soc9A: {id:'S9A', materia:'soc', grado:'9', letra:'A'},
      soc10A: {id:'S10A', materia:'soc', grado:'10', letra:'A'},
      lec9A: {id:'L9A', materia:'lec', grado:'9', letra:'A'},
    },
    // [día (1 = lunes … 5 = viernes), hora de inicio, curso]
    celdas: [
      [1,'07:45','soc10A'], [1,'08:30','ing7B'], [1,'10:30','mat10A'], [1,'11:15','mat10A'],
      [2,'07:00','ing7C'], [2,'07:45','ing7A'], [2,'10:30','mat10A'], [2,'11:15','eca9A'],
      [3,'07:00','mat10A'], [3,'08:30','lec9A'], [3,'09:45','soc9A'], [3,'10:30','soc10A'], [3,'11:15','soc10A'],
      [4,'07:00','mat10A'], [4,'07:45','mat10A'], [4,'08:30','soc9A'], [4,'10:30','soc9A'], [4,'11:15','eca9A'],
      [5,'07:00','ing7B'], [5,'07:45','ing7C'], [5,'08:30','ing7A'], [5,'09:45','soc10A'], [5,'11:15','soc9A'],
    ],
  },
  // Animación a la lectura 9.º (asignatura nueva de diciembre de 2026). Se crea solo si no existe ya en la app.
  // Temas: el plan de 12 semanas del documento «Plan de Animación a la lectura — 9.º EGB — Trimestre».
  lectura: {
    materia: {id:'lec', nombre:'Animación a la lectura', corto:'Lectura', icono:'📖', ico:'libro',
      hicimos:['Gancho','Lectura en voz alta','Lectura en parejas','Lectura silenciosa','Conversación','Escritura creativa','Dibujo o cartel','Dramatización','Juego','Votación']},
    temas: [
      ['Plan del trimestre', [
        ['📚','¿Qué nos gusta leer?','Microcuentos de humor con final sorpresa'],
        ['😂','Humor','«La célebre rana saltadora del condado de Calaveras», Mark Twain'],
        ['🚀','Ciencia ficción','«El nuevo acelerador», H. G. Wells'],
        ['🐇','Cuentos de astucia','Tío Tigre y Tío Conejo · cartel de «Se busca»'],
        ['🎒','Historias reales de supervivencia','Los cuatro niños en la selva de Colombia (2023)'],
        ['🎤','Amorfinos','Duelo de amorfinos en parejas'],
        ['🏅','Deporte y superación','Jefferson Pérez · carta a su yo del futuro'],
        ['👑','Presión de grupo','«El traje nuevo del emperador», Andersen'],
        ['🤝','Amistad','«El amigo fiel», Oscar Wilde'],
        ['📱','Redes sociales','«Mil me gusta», cuento escrito para la clase'],
        ['💬','Del cuento al cómic','Historieta de 6 viñetas en grupos'],
        ['🎉','Festival de lectura','Leen en voz alta los textos que escribieron'],
      ]],
    ],
  },
  hicimosGenerico: ['Explicación','Lectura','Ejercicios','Trabajo en grupo','Ficha','Juego','Exposición','Evaluación','Repaso'],
  como: [['bien','😊','Entendieron'],['medio','😐','A medias'],['repasar','😟','Hay que repasar']],
  coloresMateria: ['#0E7C66','#C2410C','#7B3FB0','#B4235A','#1F6FB2','#8A5A00','#2F7D32'],
};
