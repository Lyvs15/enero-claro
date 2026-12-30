/**
 * ============================================================================
 * CONTENIDO CLÍNICO OFICIAL DE LOS 21 DÍAS
 * ENERO CLARO: ESTRUCTURA FLEXIBLE
 * https://enero.psicologoscercadeti.com
 * ============================================================================
 * Nota: Se expone en `window.PROGRAM_DAYS`, `window.CHECKIN_CONFIG` y
 * `window.NOTAS_CONSULTORIO` para cargarse directo en navegador sin bundler.
 */

window.PROGRAM_DAYS = [
  // ==========================================
  // FASE 1: LIMPIEZA, ENFOQUE Y DIRECCIÓN (DÍAS 1–7)
  // ==========================================
  {
    dia: 1,
    fase: "Fase 1: Limpieza y Enfoque",
    tiempoEstimado: "3 min",
    titulo: "Soltar el 'más de lo mismo'",
    lectura:
      "Cada enero repetimos el mismo guion: queremos compensar el cansancio de diciembre con listas imposibles de propósitos y el doble de exigencia. Cuando una estrategia ya falló en años anteriores, insistir en ella con más fuerza no genera disciplina, solo desgaste.\n\nHoy no vas a planear todo tu año. Solo vas a identificar qué intento repetitivo del pasado ya demostró que no funciona contigo para dejar de invertir energía ahí.",
    baseClinica: {
      tecnica: "Interrupción de soluciones intentadas ('Más de lo mismo')",
      autores: "Paul Watzlawick, John Weakland y Richard Fisch (MRI de Palo Alto)",
      explicacion:
        "En la terapia breve estratégica el problema suele mantenerse por los intentos fallidos y repetitivos de resolverlo. Detectar ese patrón libera energía para probar una ruta distinta."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan libre te sientes hoy de la presión de 'tener que lograr todo' al mismo tiempo este año?",
    escala: {
      min: "Mucha presión",
      max: "Con calma y foco"
    },
    microAccion:
      "Escribe UNA estrategia que usaste en eneros pasados y te llevó a abandonar (ej. 'empezar dieta estricta, gym y madrugar el mismo lunes') y declárala oficialmente descartada.",
    planB:
      "Escribe en 3 palabras una exigencia que hoy decides soltar (ej. 'todo al mismo tiempo')."
  },
  {
    dia: 2,
    fase: "Fase 1: Limpieza y Enfoque",
    tiempoEstimado: "3 min",
    titulo: "Tus mejores esperanzas y valores",
    lectura:
      "Una meta se tacha ('bajar 5 kilos' o 'ahorrar X'); un valor es una brújula ('cuidar mi energía para disfrutar a mi familia' o 'tener paz financiera'). Cuando tus propósitos nacen de la comparación en redes o de lo que 'deberías' hacer a tu edad, pesan el doble.\n\nElegir máximo dos prioridades conectadas con lo que hoy realmente necesitas baja el ruido mental y devuelve dirección.",
    baseClinica: {
      tecnica: "Mejores Esperanzas (Best Hopes) y Clarificación de Valores",
      autores: "Chris Iveson, Evan George y Harvey Ratner (BRIEF) / Steven C. Hayes (ACT)",
      explicacion:
        "La TBOS contemporánea parte de las 'mejores esperanzas' del usuario, y ACT demuestra que la constancia sostenida surge al vincular acciones pequeñas con valores genuinos, no con fuerza de voluntad."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tanto sientes que tus prioridades actuales son realmente tuyas y no impuestas por el entorno?",
    escala: {
      min: "Impuestas por otros",
      max: "100% mías"
    },
    microAccion:
      "Elige SOLO 2 áreas clave para este mes (ej. descanso y orden de gastos) y escribe en una frase qué cambiaría para bien en tu vida si las cuidas.",
    planB:
      "Elige 1 sola palabra que represente lo que más necesitas cuidar este mes (ej. 'descanso', 'orden' o 'salud')."
  },
  {
    dia: 3,
    fase: "Fase 1: Limpieza y Enfoque",
    tiempoEstimado: "3 min",
    titulo: "Cómo se ve un día que sí funciona",
    lectura:
      "Es difícil avanzar hacia ideas abstractas como 'ser más disciplinado'. Tu cerebro responde mucho mejor a escenas concretas y observables.\n\nSi mañana despertaras y tu rutina ya fluyera con calma y sin lucha constante, ¿qué sería lo primero diferente que harías al levantarte? ¿Y qué notaría alguien cercano a ti que le indicaría que vas bien?",
    baseClinica: {
      tecnica: "Descripción del Futuro Preferido y Perspectiva Relacional",
      autores: "Steve de Shazer, Insoo Kim Berg y enfoque BRIEF contemporáneo",
      explicacion:
        "Traducir el bienestar en conductas visibles —incluyendo cómo lo percibiría tu entorno cercano— saca a la mente del análisis del problema y activa soluciones inmediatas."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan clara tienes la imagen concreta de cómo se ve una semana funcional y tranquila para ti?",
    escala: {
      min: "Muy borrosa",
      max: "Totalmente clara"
    },
    microAccion:
      "Describe 2 señales visibles de que tu día salió bien (ej. 'ceno sin revisar pendientes del trabajo' o 'me acuesto antes de las 11 PM') y 1 cosa que notaría alguien que convive contigo.",
    planB:
      "Escribe 1 sola escena breve de cómo termina un buen día para ti (ej. 'me acuesto tranquilo antes de las 11 PM')."
  },
  {
    dia: 4,
    fase: "Fase 1: Limpieza y Enfoque",
    tiempoEstimado: "3 min",
    titulo: "El cambio mínimo viable",
    lectura:
      "El perfeccionismo te hace creer que si no haces la hora completa, el menú perfecto o el presupuesto detallado, no cuenta. Pero en los sistemas humanos, un ajuste pequeño sostenido en el tiempo transforma mucho más que un esfuerzo heroico de tres días.\n\nHoy vas a definir tu 'Mínimo Viable': una versión tan ligera de tu hábito que puedas cumplirla incluso después de una jornada larga o con el tráfico encima.",
    baseClinica: {
      tecnica: "Principio del Cambio Mínimo y Reducción de Fricción",
      autores: "Milton H. Erickson / BJ Fogg (Universidad de Stanford)",
      explicacion:
        "Erickson observó que un cambio pequeño en una parte del sistema modifica el equilibrio completo. Fogg demostró que bajar la barrera de inicio al mínimo consolida la identidad del hábito."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan realista se siente tu plan actual pensando en un día laboral pesado?",
    escala: {
      min: "Poco realista",
      max: "Totalmente viable"
    },
    microAccion:
      "Reduce una de tus metas a su versión de 2 minutos (ej. 'anotar los gastos hormiga del día', 'estirar 3 minutos al llegar a casa' o 'leer 1 página').",
    planB:
      "Define una versión de 30 segundos de tu hábito principal (ej. 'abrir mi libreta de gastos' o 'tomar un vaso de agua')."
  },
  {
    dia: 5,
    fase: "Fase 1: Limpieza y Enfoque",
    tiempoEstimado: "3 min",
    titulo: "Estudiar lo que ya te ha funcionado",
    lectura:
      "Incluso en tus meses más revueltos, hubo días en los que sí cumpliste, dormiste mejor o te sentiste en paz. En terapia breve a eso le llamamos 'excepciones': evidencia real de que no empiezas de cero.\n\nEn lugar de investigar por qué fallas, hoy vas a estudiar qué condiciones estuvieron presentes los días en los que sí pudiste.",
    baseClinica: {
      tecnica: "Búsqueda y Amplificación de Excepciones",
      autores: "Steve de Shazer e Insoo Kim Berg (TBOS)",
      explicacion:
        "Ningún patrón problemático ocurre el 100% del tiempo con igual intensidad. Rastrear las excepciones permite replicar estrategias que ya encajan con tu realidad y personalidad."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tanto confías hoy en que ya cuentas con recursos propios para retomar un hábito?",
    escala: {
      min: "Poca confianza",
      max: "Plena confianza"
    },
    microAccion:
      "Recuerda un día reciente en el que sí hiciste algo que te propusiste. Anota 2 condiciones que lo hicieron posible (hora, lugar, haber descansado bien, haberlo dejado listo antes).",
    planB:
      "Anota 1 solo factor que te ha ayudado a cumplir en el pasado (ej. 'hacerlo en la mañana' o 'dejarlo listo la noche anterior')."
  },
  {
    dia: 6,
    fase: "Fase 1: Limpieza y Enfoque",
    tiempoEstimado: "3 min",
    titulo: "Lo que ya está bien y merece cuidarse",
    lectura:
      "Al iniciar el año —justo cuando terminan las fiestas, la rosca y las visitas— solemos tratarnos como un proyecto descompuesto que hay que arreglar por completo. Esa postura agota antes de empezar.\n\nAntes de exigirte cambios nuevos, detente a reconocer qué partes de tu vida, tus vínculos o tu rutina actual ya funcionan y quieres proteger.",
    baseClinica: {
      tecnica: "Tarea de la Fórmula de la Primera Sesión (FFST)",
      autores: "Steve de Shazer y equipo de Milwaukee (BFTC)",
      explicacion:
        "Dirigir la atención hacia lo que la persona desea conservar estabiliza el sistema, fortalece el sentido de agencia y evita destruir rutinas que ya sostienen su bienestar."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan consciente y agradecido/a estás hoy con las cosas que ya funcionan en tu día a día?",
    escala: {
      min: "Solo veo faltas",
      max: "Reconozco lo bueno"
    },
    microAccion:
      "Escribe 2 hábitos, espacios o acuerdos que ya existen en tu vida (ej. 'mi café tranquilo en la mañana' o 'caminar con calma') y decide protegerlos todo este mes.",
    planB:
      "Nombra 1 sola cosa buena de tu rutina actual que quieres conservar tal como está."
  },
  {
    dia: 7,
    fase: "Fase 1: Limpieza y Enfoque",
    tiempoEstimado: "3 min",
    titulo: "Subir solo medio punto",
    lectura:
      "Cerraste tu primera semana. En lugar de calificarte con un 'lo hice bien' o 'lo hice mal', usa una herramienta mucho más útil: la escala progresiva.\n\nEl truco clínico tiene dos pasos: primero reconocer por qué estás en el número actual y no más abajo (eso muestra tu esfuerzo real), y después preguntarte qué pequeño ajuste te subiría apenas medio punto la próxima semana.",
    baseClinica: {
      tecnica: "Preguntas de Escala y Rastreo de Recursos",
      autores: "Insoo Kim Berg y Steve de Shazer (TBOS)",
      explicacion:
        "Preguntar qué sostiene el puntaje actual visibiliza competencias que el usuario suele pasar por alto; definir el siguiente medio punto evita el pensamiento todo-o-nada."
    },
    preguntaEscala:
      "Del 1 al 10, ¿en qué número ubicas hoy tu claridad y calma al cerrar esta primera semana?",
    escala: {
      min: "Aún con ruido",
      max: "Mucha claridad"
    },
    microAccion:
      "Responde dos cosas breves: 1) ¿Qué hiciste esta semana para estar en ese número y no en un 1? 2) ¿Qué acción mínima te subiría medio punto la próxima semana?",
    planB:
      "Escribe 1 solo logro pequeño de esta semana que merece reconocimiento."
  },

  // ==========================================
  // FASE 2: DISEÑO SISTÉMICO Y FRICCIÓN REAL (DÍAS 8–14)
  // ==========================================
  {
    dia: 8,
    fase: "Fase 2: Diseño Sistémico",
    tiempoEstimado: "3 min",
    titulo: "Tu entorno manda más que tu voluntad",
    lectura:
      "No tomas decisiones en el vacío: tu casa, las notificaciones de WhatsApp, tus horarios y el desorden visual moldean tu conducta todo el día. Depender solo de fuerza de voluntad en un entorno lleno de distracciones termina agotándote.\n\nHoy vas a rediseñar un detalle de tu ambiente para que lo importante sea fácil de empezar y lo que te drena tenga un paso extra.",
    baseClinica: {
      tecnica: "Control de Estímulos y Ecología del Entorno",
      autores: "Psicología Conductual Aplicada / Enfoque Sistémico",
      explicacion:
        "Ajustar la fricción física y digital reduce la fatiga de decisión, permitiendo que las conductas deseadas ocurran con menos desgaste cognitivo."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tanto te facilita tu entorno actual (casa, celular, espacio de trabajo) cumplir tus prioridades?",
    escala: {
      min: "Me sabotea",
      max: "Me facilita avanzar"
    },
    microAccion:
      "Haz 1 ajuste físico o digital hoy: deja a la vista lo que sí quieres usar (tenis, libro, libreta, agua) o agrega fricción a un distractor (silencia grupos no urgentes o quita una app de tu pantalla principal).",
    planB:
      "Silencia 1 chat o deja 1 objeto útil a la vista ahora mismo y anótalo aquí."
  },
  {
    dia: 9,
    fase: "Fase 2: Diseño Sistémico",
    tiempoEstimado: "3 min",
    titulo: "Anclar lo nuevo a lo que ya haces",
    lectura:
      "Los hábitos nuevos suelen abandonarse porque dependen de 'acordarte cuando tengas tiempo', y en la rutina real el tiempo libre casi nunca aparece solo.\n\nLa estrategia más efectiva es pegar tu micro-acción a algo que ya haces en automático todos los días (preparar el café, lavarte los dientes, estacionarte al llegar a casa).",
    baseClinica: {
      tecnica: "Anclaje de Hábitos (Habit Stacking) y Señales Contextuales",
      autores: "Wendy Wood (USC) y BJ Fogg",
      explicacion:
        "La investigación contemporánea de Wendy Wood confirma que los hábitos duraderos se sostienen por señales contextuales estables, no por memoria ni motivación constante."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan fácil te resulta recordar tus micro-acciones sin que el día te absorba por completo?",
    escala: {
      min: "Se me olvidan",
      max: "Fluyen en automático"
    },
    microAccion:
      "Completa tu ancla: 'Inmediatamente después de [hábito que ya hago todos los días], voy a [mi micro-acción de 2 minutos]'.",
    planB:
      "Elige solo el momento ancla de tu día (ej. 'después del café de la mañana') y escríbelo."
  },
  {
    dia: 10,
    fase: "Fase 2: Diseño Sistémico",
    tiempoEstimado: "3 min",
    titulo: "Plan B para la 'cuesta' y los días caóticos",
    lectura:
      "Alrededor del día 10 de enero llega el choque con la realidad: regreso total al trabajo o escuela, pendientes atrasados, cuesta de enero y cansancio físico. La mayoría abandona aquí no por falta de carácter, sino porque su plan solo funcionaba en días ideales.\n\nSi hoy traes la batería baja, sobrevivir el día con calma ya es un logro. Anticipar tu respuesta de respaldo te protege de tirar la toalla.",
    baseClinica: {
      tecnica: "Intenciones de Implementación (WOOP) y Preguntas de Afrontamiento",
      autores: "Peter Gollwitzer, Gabriele Oettingen / Insoo Kim Berg",
      explicacion:
        "Programar respuestas anticipadas ('Si pasa X, haré Y') multiplica la adherencia bajo estrés, mientras que las preguntas de afrontamiento validan los recursos usados en días difíciles."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan preparado/a te sientes hoy para sostener lo básico en un día imprevisto sin abandonar?",
    escala: {
      min: "Improviso al límite",
      max: "Tengo respaldo claro"
    },
    microAccion:
      "Escribe tu regla de emergencia: 'Si hoy llego agotado/a o se me complica el horario, entonces mi versión mínima será [escribe tu Plan B de 1 a 3 minutos]'.",
    planB:
      "Escribe 1 sola acción de rescate para días agotadores (ej. '3 respiraciones lentas y acostarme 15 min antes')."
  },
  {
    dia: 11,
    fase: "Fase 2: Diseño Sistémico",
    tiempoEstimado: "3 min",
    titulo: "Límites claros sin culpa ni ruptura",
    lectura:
      "En nuestra cultura familiar y laboral suele costar trabajo decir que no por miedo a 'quedar mal', parecer egoístas o incomodar a alguien que queremos. Terminamos cediendo nuestro descanso a urgencias ajenas y luego acumulamos resentimiento.\n\nEn terapia estructural, un límite claro no es una pared para alejar a la gente: es un acuerdo respetuoso que cuida tanto tu bienestar como la relación.",
    baseClinica: {
      tecnica: "Límites Claros vs. Difusos en Contexto Relacional",
      autores: "Salvador Minuchin (Terapia Familiar Estructural)",
      explicacion:
        "Los sistemas sanos equilibran pertenencia y autonomía. Comunicar límites con calidez y firmeza evita el agotamiento y previene conflictos silenciosos en familia, pareja o trabajo."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan capaz te sientes hoy de proteger un bloque de tu tiempo sin cargar culpa?",
    escala: {
      min: "Me cuesta decir no",
      max: "Pongo límites en paz"
    },
    microAccion:
      "Redacta una frase amable y firme para un límite real que necesites esta semana (ej. 'Con gusto lo veo mañana temprano, hoy ya cerré pendientes' o 'Paso a saludarlos un rato, pero hoy salgo a las 8').",
    planB:
      "Escribe 1 sola situación donde esta semana necesitas proteger tu tiempo o energía."
  },
  {
    dia: 12,
    fase: "Fase 2: Diseño Sistémico",
    tiempoEstimado: "3 min",
    titulo: "Destrabar la procrastinación",
    lectura:
      "Cuando te descubres viendo el celular 40 minutos en vez de hacer algo pendiente, solemos etiquetarlo como 'flojera'. En realidad, la ciencia actual muestra que procrastinar es una forma rápida de evitar incomodidad, cansancio o estrés.\n\nDiscutir contigo mismo en tu cabeza rara vez te mueve; cambiar el patrón físico en ese instante rompe el piloto automático mucho más rápido.",
    baseClinica: {
      tecnica: "Regulación Emocional en Procrastinación + 'Haz Algo Diferente'",
      autores: "Tim Pychyl (Carleton University) / Steve de Shazer",
      explicacion:
        "Reconocer que la postergación busca alivio emocional reduce la vergüenza, y alterar cualquier pieza física de la secuencia repetitiva desactiva el bucle automático."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan rápido logras cacharte cuando caes en el piloto automático de las distracciones?",
    escala: {
      min: "Me doy cuenta tarde",
      max: "Lo noto al instante"
    },
    microAccion:
      "Define tu interruptor físico para hoy: si te atrapa el scroll o el bloqueo, haz algo distinto por 60 segundos (pon el celular boca abajo en otra mesa, estírate o toma agua) y haz solo el primer paso de 1 minuto.",
    planB:
      "Deja el celular boca abajo 30 segundos, estira los hombros y anota aquí cuál fue tu interruptor."
  },
  {
    dia: 13,
    fase: "Fase 2: Diseño Sistémico",
    tiempoEstimado: "3 min",
    titulo: "Protocolo anti-culpa",
    lectura:
      "Cuando fallas un día, aparece una voz interna muy conocida: 'ya lo echaste a perder, nunca terminas nada'. En terapia narrativa separamos a la persona del problema: tú no eres 'indisciplinado/a', simplemente estás escuchando a tu juez interno.\n\nLa culpa severa no te organiza; te paraliza. Tratar un tropiezo como un dato práctico te permite retomar al día siguiente sin drama.",
    baseClinica: {
      tecnica: "Externalización del Problema y Autocompasión Basada en Evidencia",
      autores: "Michael White (Terapia Narrativa) / Kristin Neff",
      explicacion:
        "Externalizar la autoexigencia reduce la vergüenza identitaria, y la autocompasión demuestra mayor responsabilidad y recuperación conductual que la autocrítica dura."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan respetuoso/a y realista logras ser contigo mismo/a cuando algo no sale como planeaste?",
    escala: {
      min: "Me juzgo muy duro",
      max: "Me trato con respeto"
    },
    microAccion:
      "Ponle un apodo a tu voz autocrítica (ej. 'el prefecto' o 'el regañón') y escribe la frase firme y amable que le dirías a un buen amigo si hoy se hubiera saltado su rutina.",
    planB:
      "Escribe 1 frase amable para ti mismo/a hoy: 'Un tropiezo es un dato, no una sentencia'."
  },
  {
    dia: 14,
    fase: "Fase 2: Diseño Sistémico",
    tiempoEstimado: "3 min",
    titulo: "Tu balance de 14 días (Cierre de Fase)",
    lectura:
      "Llegaste al día 14: cruzaste la frontera donde la mayoría abandona sus propósitos de enero. Más importante que haber cumplido el 100% es que ahora sabes leer tu entorno, poner límites y usar tu Plan B.\n\nLos avances de estas dos semanas no fueron suerte: fueron resultado de decisiones concretas tuyas.",
    baseClinica: {
      tecnica: "Consolidación y Atribución Interna de Logros",
      autores: "Insoo Kim Berg / Enfoque BRIEF",
      explicacion:
        "Hacer explícitos los cambios y atribuirlos directamente a las acciones de la persona consolida la autoeficacia percibida y sostiene la motivación a mediano plazo."
    },
    preguntaEscala:
      "Del 1 al 10, ¿cómo calificas hoy tu sensación de orden y estructura flexible comparada con el Día 1?",
    escala: {
      min: "Igual que al inicio",
      max: "Mucho más orden"
    },
    microAccion:
      "Escribe cuál fue la herramienta de estos 14 días que mejor te funcionó y en qué momento específico la seguirás usando la próxima semana.",
    planB:
      "Nombra 1 sola herramienta de estas dos semanas que te quieres quedar."
  },

  // ==========================================
  // FASE 3: CONSOLIDACIÓN Y MANTENIMIENTO (DÍAS 15–21 - PLAN 21 DÍAS)
  // ==========================================
  {
    dia: 15,
    fase: "Fase 3: Consolidación",
    tiempoEstimado: "3 min",
    titulo: "Desarmar el 'mejor empiezo el lunes'",
    lectura:
      "Existe una trampa muy común en psicología de hábitos llamada Efecto de Violación de la Abstinencia: fallar un día y pensar que todo el mes ya se arruinó, posponiendo el regreso hasta 'el lunes' o 'el próximo mes'.\n\nTu regla a partir de hoy es clara: nunca fallar dos días seguidos. Un día fuera de rutina es solo una pausa; volver al día siguiente es el verdadero hábito.",
    baseClinica: {
      tecnica: "Prevención de Recaídas (Desliz vs. Abandono)",
      autores: "G. Alan Marlatt y Judith R. Gordon",
      explicacion:
        "Distinguir un desliz temporal (lapse) de una recaída total (relapse) corta el efecto dominó del pensamiento dicotómico y acelera la recuperación."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan ágil te sientes hoy para retomar tu rutina después de un día de pausa?",
    escala: {
      min: "Me cuesta volver",
      max: "Retomo sin drama"
    },
    microAccion:
      "Escribe tu 'regla de los 2 días': qué gesto mínimo de 1 minuto harás para reconectar de inmediato si alguna vez te saltas un día.",
    planB:
      "Escribe tu gesto de reconexión de 30 segundos para no encadenar dos días sin pausa."
  },
  {
    dia: 16,
    fase: "Fase 3: Consolidación",
    tiempoEstimado: "3 min",
    titulo: "Cuando tu mente negocia contigo",
    lectura:
      "Incluso con una buena estructura, tu mente lanzará frases convincentes: 'hoy trabajé demasiado, me merezco no hacer nada' o 'no me da la vida'. El error es creer que tienes que ganar esa discusión mental antes de moverte.\n\nPuedes notar la excusa como radio de fondo y aun así dar tu paso mínimo.",
    baseClinica: {
      tecnica: "Defusión Cognitiva",
      autores: "Steven C. Hayes y Russ Harris (ACT)",
      explicacion:
        "Tomar distancia del contenido literal de los pensamientos reduce su control automático sobre la conducta sin necesidad de pelear contra ellos."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tanto logras actuar a favor de tus valores incluso en los días en los que no tienes ganas?",
    escala: {
      min: "Dependo de ganas",
      max: "Actúo con valores"
    },
    microAccion:
      "Identifica la excusa que más repite tu mente esta semana y reescríbela empezando con: 'Estoy notando el pensamiento de que...' — y luego realiza 1 acción de 2 minutos.",
    planB:
      "Escribe 1 frase: 'Estoy notando el pensamiento de que hoy no tengo ganas, y aun así respiro y cumplo mi mínimo'."
  },
  {
    dia: 17,
    fase: "Fase 3: Consolidación",
    tiempoEstimado: "3 min",
    titulo: "Trabajar con tu energía, no contra ella",
    lectura:
      "Muchos sistemas fallan porque te exigen copiar rutinas ajenas (como levantarte a las 5 AM cuando duermes tarde o tu trabajo te exprime en la mañana). Además, ningún hábito sobrevive si tu sistema nervioso vive agotado por falta de descanso.\n\nEn vez de pelear contra tu ritmo natural, acomoda tus prioridades en las horas donde realmente tienes batería.",
    baseClinica: {
      tecnica: "Principio de Utilización y Regulación de Energía",
      autores: "Milton H. Erickson / Psicología Clínica Basada en Evidencia",
      explicacion:
        "Erickson enseñó que el cambio fluye mucho mejor cuando se aprovechan los ritmos, recursos y preferencias reales del paciente en lugar de forzar un molde rígido."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tanto respeta tu horario actual tus momentos reales de energía y descanso?",
    escala: {
      min: "Voy a contracorriente",
      max: "Alineado a mi ritmo"
    },
    microAccion:
      "Ubica tu bloque de mejor energía del día (mañana, mediodía o tarde) y mueve tu prioridad #1 a ese espacio, o protege hoy 20 minutos reales de descanso sin pantallas.",
    planB:
      "Anota simplemente cuál es tu mejor bloque de energía del día (mañana, mediodía o tarde)."
  },
  {
    dia: 18,
    fase: "Fase 3: Consolidación",
    tiempoEstimado: "3 min",
    titulo: "Reencuadrar la calma y el aburrimiento",
    lectura:
      "En la tercera semana se apaga la emoción de lo nuevo. La rutina se vuelve normal o incluso un poco aburrida, y es fácil confundir eso con 'ya no está sirviendo'.\n\nEn realidad, la falta de drama y adrenalina es señal clínica de que tu sistema nervioso está saliendo del modo urgencia y el hábito ya forma parte de tu estabilidad.",
    baseClinica: {
      tecnica: "Reencuadre Estratégico (Reframing)",
      autores: "Paul Watzlawick y Giorgio Nardone (Terapia Breve Estratégica)",
      explicacion:
        "Cambiar el significado de una sensación cotidiana (de 'qué aburrido' a 'señal de estabilidad') transforma la respuesta emocional y evita sabotear procesos que sí están funcionando."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan estable y natural (aunque menos emocionante) se siente hoy tu rutina?",
    escala: {
      min: "Aún inestable",
      max: "Se siente natural"
    },
    microAccion:
      "Suma un toque ligero de disfrute a tu rutina de hoy (música, un café rico, cambiar de lugar) sin alterar la esencia del hábito.",
    planB:
      "Elige 1 pequeño detalle agradable para acompañar tu rutina de hoy (ej. música tranquila o tu bebida favorita)."
  },
  {
    dia: 19,
    fase: "Fase 3: Consolidación",
    tiempoEstimado: "3 min",
    titulo: "Acuerdos y el 'jalón' de tu sistema",
    lectura:
      "Cuando cambias un hábito (cuidas tus gastos, duermes antes o dices no a un compromiso), a veces las personas que quieres reaccionan jalándote de vuelta a lo conocido: 'ándale, por hoy no pasa nada' o 'ya te pusiste muy estricto'. No suele ser mala intención: todo sistema busca conservar su equilibrio anterior.\n\nAnticipar esto y pedir un acuerdo claro convierte a tu entorno cercano en aliado en lugar de obstáculo.",
    baseClinica: {
      tecnica: "Manejo de Homeostasis y Apoyo Sistémico",
      autores: "Don D. Jackson / Enfoque Sistémico Relacional Contemporáneo",
      explicacion:
        "Los sistemas humanos tienden a la homeostasis (resistencia natural al cambio de uno de sus miembros). Transparentar tus prioridades y negociar micro-acuerdos estabiliza el cambio."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan respaldado/a —o en paz con las reacciones de tu entorno— te sientes respecto a tus cambios?",
    escala: {
      min: "Siento fricción",
      max: "Me siento respaldado/a"
    },
    microAccion:
      "Comparte hoy con 1 persona cercana algo positivo que has notado este mes y pídele un acuerdo simple que te ayude a cuidarlo (ej. horarios, comidas o espacios de descanso).",
    planB:
      "Escribe el nombre de 1 persona de confianza con quien puedas compartir un avance pequeño esta semana."
  },
  {
    dia: 20,
    fase: "Fase 3: Consolidación",
    tiempoEstimado: "3 min",
    titulo: "Vacuna contra febrero (Señales tempranas)",
    lectura:
      "Febrero suele traer de vuelta la carga completa de chamba, trámites y pendientes acumulados. Hoy vas a armar tu 'botiquín de mantenimiento' antes de que llegue la saturación.\n\nReconocer a tiempo qué señales físicas o conductuales te avisan que te estás desbalanceando (dormir menos, irritabilidad, saltarte comidas, gastar por impulso) te permite frenar antes de colapsar.",
    baseClinica: {
      tecnica: "Detección Temprana de Señales de Alerta y Prevención de Recaídas",
      autores: "Terapia Cognitivo-Conductual / Terapia Breve Sistémica",
      explicacion:
        "Identificar indicadores tempranos —tanto corporales como relacionales— permite aplicar micro-ajustes preventivos cuando el desgaste todavía es reversible."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan capaz te sientes de detectar a tiempo cuándo estás empezando a saturarte?",
    escala: {
      min: "Me doy cuenta tarde",
      max: "Lo detecto a tiempo"
    },
    microAccion:
      "Escribe 2 señales tempranas muy tuyas que te avisan que estás perdiendo el equilibrio y qué ajuste concreto harás el mismo día que aparezcan.",
    planB:
      "Anota 1 señal física temprana de que te estás saturando (ej. 'tensión en hombros' o 'dormir mal')."
  },
  {
    dia: 21,
    fase: "Fase 3: Consolidación",
    tiempoEstimado: "3 min",
    titulo: "Tu Mapa de Mantenimiento",
    lectura:
      "Completaste los 21 días. No construiste una rutina rígida e imposible, sino algo mucho más valioso: una estructura flexible que sabe doblarse sin romperse en tus días pesados.\n\nLo que sigue el resto del año no es exigirte más, sino recordar que siempre puedes volver a tus 2 valores clave y a tu versión mínima en menos de 24 horas.",
    baseClinica: {
      tecnica: "Cierre Orientado al Futuro y Autonomía Estratégica",
      autores: "Steve de Shazer / Terapia Breve Orientada a Soluciones (BRIEF)",
      explicacion:
        "El objetivo de toda intervención breve basada en evidencia es transferir las herramientas al usuario para que sea su propio estratega frente a futuros ciclos de estrés."
    },
    preguntaEscala:
      "Del 1 al 10, ¿qué tan listo/a te sientes para continuar el resto del año con esta estructura flexible?",
    escala: {
      min: "Con dudas",
      max: "Listo/a para seguir"
    },
    microAccion:
      "Escribe una frase corta que sea tu 'brújula del año' y una nota breve para tu yo de marzo recordándole cómo retomar si algún mes se desordena.",
    planB:
      "Escribe tu brújula del año en menos de 8 palabras (ej. 'Constancia amable antes que perfección')."
  }
];

/**
 * Check-in del día anterior (se muestra a partir del Día 2)
 */
window.CHECKIN_CONFIG = {
  pregunta: "Antes de empezar hoy: ¿qué pasó con tu micro-acción de ayer?",
  opciones: [
    { id: "hecha", label: "La hice" },
    { id: "plan_b", label: "Usé mi Plan B" },
    { id: "retomo", label: "Ayer no pude, hoy retomo" }
  ],
  respuestas: {
    hecha: [
      "Cada micro-acción cumplida le enseña a tu sistema nervioso que sí puedes sostener acuerdos contigo.",
      "Excelente señal: la constancia pequeña pesa mucho más que un arranque perfecto.",
      "Bien hecho. Mantener el ritmo en días normales es justo lo que construye estructura real.",
      "Eso cuenta y mucho. Estás acumulando evidencia práctica de lo que sí funciona contigo."
    ],
    plan_b: [
      "Usar el Plan B es exactamente de lo que trata la estructura flexible: doblarse sin romperse.",
      "Cumplir en versión mínima en un día pesado vale doble. No rompiste la cadena.",
      "Gran decisión clínica: sostener el hábito con poca batería evita el abandono total.",
      "Elegir tu versión de 30 segundos en lugar de rendirte es una señal madura de constancia."
    ],
    retomo: [
      "Pausar un día no borra tu avance; volver hoy sin culpa es el verdadero hábito.",
      "Cero drama: un día fuera de rutina es solo un dato. Hoy retomamos ligero.",
      "Estar aquí hoy demuestra que la autocrítica no ganó. Vamos paso a paso.",
      "Retomar después de una pausa es la habilidad más importante de todo el programa."
    ]
  }
};

/**
 * Notas de consultorio (días clave: 2, 11, 13, 16 y 19)
 * Regla anti-duplicado: si el día actual tiene Nota de consultorio, no se muestra
 * el puente clínico genérico (escala 1–3) para evitar dos tarjetas seguidas.
 */
window.NOTAS_CONSULTORIO = {
  2: {
    etiqueta: "Nota de consultorio",
    texto:
      "Si llevas meses sintiendo que cumples con las expectativas de todos menos con las tuyas, un espacio terapéutico breve te ayuda a ordenar prioridades sin culpa.",
    ctaTexto: "Conocer cómo trabajamos en consulta",
    whatsappTopic: "Hola, vengo de Enero Claro (Día 2) y me gustaría conocer cómo trabajan en consulta."
  },
  11: {
    etiqueta: "Nota de consultorio",
    texto:
      "Poner límites en familia, pareja o trabajo suele despertar culpa antigua. En terapia sistémica trabajamos acuerdos concretos para cuidarte sin romper tus vínculos.",
    ctaTexto: "Explorar terapia individual o familiar",
    whatsappTopic: "Hola, vengo de Enero Claro (Día 11 sobre límites) y me gustaría información sobre consulta."
  },
  13: {
    etiqueta: "Nota de consultorio",
    texto:
      "Cuando la voz autocrítica lleva años marcando el paso con desgaste o ansiedad, acompañarla en terapia profesional cambia la historia mucho más rápido que cargar solo/a.",
    ctaTexto: "Agendar una sesión de valoración",
    whatsappTopic: "Hola, vengo de Enero Claro (Día 13) y me gustaría agendar una valoración psicológica."
  },
  16: {
    etiqueta: "Nota de consultorio",
    texto:
      "Si sientes que tu mente entra en bucles de bloqueo, rumiación o autoexigencia que te quitan paz cada semana, la psicoterapia basada en evidencia te da herramientas a medida.",
    ctaTexto: "Preguntar por disponibilidad de citas",
    whatsappTopic: "Hola, vengo de Enero Claro (Día 16) y me gustaría preguntar por disponibilidad de citas."
  },
  19: {
    etiqueta: "Nota de consultorio",
    texto:
      "Cambiar hábitos cuando el entorno jala hacia atrás es uno de los retos más comunes en consultorio. Podemos diseñar juntos estrategias prácticas para tu contexto real.",
    ctaTexto: "Escribir por WhatsApp sobre consulta",
    whatsappTopic: "Hola, vengo de Enero Claro (Día 19) y me gustaría conocer cómo funciona la consulta."
  }
};
