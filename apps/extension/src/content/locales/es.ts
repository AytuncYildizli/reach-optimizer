import type { PanelTexts } from './en';

export const es: PanelTexts = {
  ui: {
    ready: 'Empieza a escribir y tu puntuación aparecerá aquí.',
    readyLabel: 'ReachOS está listo',
    openPanel: 'Puntuación de ReachOS: {n}. Abrir el panel',
    scoreLabel: 'Puntuación: {n} de 100',
    hide: 'Ocultar',
    minimize: 'Minimizar',
    close: 'Cerrar',
    tier_critical: 'Mejor no lo publiques',
    tier_below_average: 'Por debajo del promedio',
    tier_good: 'Promedio',
    tier_excellent: 'Muy bueno',
    tier_perfect: 'Excepcional',
    goodTimeNow: 'Buen momento para publicar',
    bestTime: 'Mejor momento: {when}',
    limitedScore: 'Menor precisión en este idioma',
    limitedScoreWhy: 'Por ahora, la revisión de palabras solo funciona en inglés.',
    serverUnavailable: 'Servidor no disponible. Solo se muestra el análisis local.',
    engagement: 'Interacción',
    curiosity: 'Curiosidad',
    dwell: 'Lectura',
    risk: 'Riesgo',
    noRisk: 'Ninguno',
    trending: 'Tendencia: {name}',
    fixFirst: 'Corrige esto primero',
    upTo: 'hasta +{n}',
    moreTips: 'Más consejos ({n})',
    fewerTips: 'Ver menos',
    noIssues: 'Sin problemas, ¡se ve muy bien!',
    rewrite: 'Reescribir',
    rewriteAgain: 'Otra versión',
    writing: 'Escribiendo...',
    vsYours: 'frente al tuyo',
    copy: 'Copiar',
    copied: 'Copiado',
    alreadyStrong: 'Tu post ya es muy bueno',
    alreadyStrongDetail: 'La IA no encontró una versión con más puntos. Cambia el contenido o añade una pregunta.',
    needKey: 'Para usar esta función, abre la extensión y añade tu clave de API de Anthropic en Settings.',
    localSignedOut: 'El programa de IA de tu equipo no tiene la sesión iniciada. Ábrelo en una terminal, inicia sesión e inténtalo de nuevo.',
    localNoAnswer: 'El programa de IA de tu equipo no respondió. Abre la extensión y pruébalo en Settings.',
    aiNoAnswer: 'Claude no dio una respuesta útil. Inténtalo de nuevo o abre la extensión y prueba tu clave en Settings.',
    serverNoAnswer: 'El servidor no respondió. Inténtalo de nuevo o abre la extensión y añade tu propia clave de API de Anthropic en Settings.',
    firstReply: '1.ª respuesta',
    firstReplyHint: 'Publica tu post y luego pega esto como primera respuesta:',
    reachForecast: 'Pronóstico de alcance',
    notYet: 'Todavía no',
    uncalibratedDetail: 'Aquí verás un número cuando el pronóstico acierte más en tus posts que una estimación con tu alcance habitual.',
    outdatedDetail: 'Tu pronóstico se hizo con otras reglas de puntuación. Vuelve en un día, cuando la extensión y el servidor estén actualizados.',
    estimatedReach: 'de alcance estimado',
    vsYourAvg: 'respecto a tu promedio',
    engagementRate: 'Tasa de interacción',
    whatIf: '¿Y si...?',
    addImage: 'Añadir una imagen',
    addVideo: 'Añadir un video',
    postAt: 'Publicar: {when}',
    alreadyActive: 'ya está',
    basedOn: 'Según el seguimiento de {n} posts',
    holdoutCoverage: 'acertó en el {n}% de los posts de prueba',
    aiCheck: '¿Suena a IA?',
    aiInScore: 'Incluido en la puntuación',
    checking: 'Revisando...',
    ai_person: 'suena humano',
    ai_some: 'algunos indicios de IA',
    ai_like: 'suena a IA',
    replyCoach: '{n} respuestas en {m} posts. Contesta para que siga la conversación.',
    getReplyIdeas: 'Ideas para responder',
  },
  signals: {
    favorite: 'Me gusta',
    reply: 'Respuestas',
    retweet: 'Reposts',
    quote: 'Citas',
    share: 'Compartidos',
    share_via_dm: 'Envíos por DM',
    share_via_copy_link: 'Enlaces copiados',
    click: 'Clics en enlaces',
    profile_click: 'Visitas al perfil',
    follow_author: 'Nuevos seguidores',
    photo_expand: 'Aperturas de la imagen',
    vqv: 'Reproducciones del video',
    dwell: 'Lecturas completas',
    cont_dwell_time: 'Tiempo de lectura',
    cont_click_dwell_time: 'Tiempo tras el clic',
    quoted_click: 'Clics en el post citado',
    quoted_vqv: 'Reproducciones del video citado',
    topic_consistency: 'Tus temas de siempre',
    not_dwelled: 'Pasan de largo',
    not_interested: 'No me interesa',
    block_author: 'Te bloquean',
    mute_author: 'Te silencian',
    report: 'Te denuncian',
    ad_disclosure: 'Etiqueta de publicidad',
    post_frequency: 'Demasiados posts',
  },
  tips: {
    'Looks like a promo. Add #ad or "(sponsored)" — undisclosed ads tank reach on X.':
      'Parece publicidad. Añade #ad o "(sponsored)": en X, los anuncios sin identificar pierden mucho alcance.',
    'Tone is hostile. Replace attacks with a critique of ideas to avoid block-triggering language.':
      'El tono es agresivo. Critica la idea, no a la persona, para que no te bloqueen.',
    'Frame the link with a curiosity gap and a value promise to drive clicks.':
      'Despierta curiosidad por el enlace y di qué se gana al abrirlo.',
    'Adding a link with a descriptive anchor is now a positive signal in X v4.':
      'Añade un enlace con un texto que diga adónde lleva. Ahora X lo cuenta a favor.',
    'Promise concrete value behind the click or "Show more" expand.':
      'Di qué ganarán, en concreto, al hacer clic o al abrir "Mostrar más".',
    'Add concrete numbers or a short list so time spent on the post keeps accumulating.':
      'Añade cifras concretas o una lista corta para que se queden más tiempo leyendo.',
    'Break the post with line gaps and land a takeaway on the last line so readers finish it.':
      'Deja líneas en blanco y cierra con la idea principal para que lo lean entero.',
    'Add an identifiable emotion or take a clear stance to drive likes.':
      'Expresa una emoción concreta o deja clara tu postura.',
    'Signal continuity (series marker, daily cadence) so readers expect more from you.':
      'Da a entender que habrá más, por ejemplo numerando los posts de una serie.',
    'Repetition triggers mutes. Vary phrasing and reduce cadence-bragging.':
      'Repetirte hace que te silencien. Varía las frases y no presumas de la frecuencia con que publicas.',
    'Reduce scroll-past risk: break up the wall of text, replace the generic opener, and pay off your hook.':
      'Para que no pasen de largo, divide el bloque de texto, cambia el inicio genérico y cumple lo que prometes al principio.',
    'Add a takeaway or fix so readers don\'t mark this as "not interested".':
      'Incluye una idea clave o una solución para que no marquen "No me interesa".',
    'Tease the image in text so readers tap to expand it.':
      'Despierta curiosidad por la imagen en el texto para que la abran.',
    "You've posted a lot today. Each extra post gets less distribution — let this one breathe.":
      'Hoy ya publicaste mucho. Espera un poco: cada post extra llega a menos gente.',
    'Add a specific achievement or credential so readers want to know who you are.':
      'Menciona un logro concreto o algo que demuestre tu experiencia para que quieran saber quién eres.',
    'Take a confident position people can react to with their own commentary.':
      'Defiende tu postura con seguridad para que otros se animen a opinar.',
    'Frame the commentary so readers want to read the quoted post too.':
      'Haz que tu comentario invite a leer también el post que citas.',
    'Reference a specific moment in the quoted video so readers press play.':
      'Menciona un momento concreto del video citado para que se animen a verlo.',
    'Replies are the king signal. End with a question or take a stance.':
      'Las respuestas son la señal más fuerte. Termina con una pregunta o toma partido.',
    'Spam-shaped content. Remove repeated chars, mass tags, or solicitation patterns.':
      'Parece spam. Quita los caracteres repetidos, las menciones masivas y las peticiones insistentes.',
    'Tighten the message and make it quotable to drive retweets.':
      'Acorta el mensaje y haz que sea fácil de citar.',
    'Add a framework, list, or reference resource for save-and-share value.':
      'Añade un método, una lista o un recurso que valga la pena guardar y compartir.',
    'DM-shares are scored separately. Add insider framing or niche-targeted value.':
      'Los envíos por DM cuentan aparte. Aporta algo útil para un grupo concreto, de lo que se le manda a un amigo.',
    'Add a surprising data point or news-shaped framing to drive broadcast shares.':
      'Añade un dato sorprendente o preséntalo como una noticia.',
    'This post drifts from your usual topics. Microniches compound — stay on theme.':
      'Este post se aleja de tus temas habituales. Centrarte en tu nicho da resultado con el tiempo.',
    'On-brand for your microniche — the topic graph will keep amplifying you.':
      'Encaja muy bien con tus temas: X seguirá impulsando tus posts.',
    'Add a caption hook so the video starts a quality view.':
      'Acompaña el video con una frase que enganche para que se queden a verlo.',
    'Asking for replies outright ("comment below", "reply YES and I\'ll...") gets the post labeled as reply bait. X then ignores predicted replies and clicks. Ask a real question instead.':
      'Si pides respuestas directamente ("comenta abajo", "responde SÍ y te lo envío"), X lo marca como bait e ignora las respuestas y los clics previstos. Mejor haz una pregunta de verdad.',
    'Asking for shares ("RT if", "share this", "send this to a friend") gets the post labeled as share bait. X then ignores predicted shares.':
      'Si pides que compartan ("RT si...", "envíaselo a un amigo"), X lo marca como bait e ignora los compartidos previstos.',
    'Asking for clicks ("click here", "link in bio") gets the post labeled as click bait. X then ignores predicted clicks and time spent after the click.':
      'Si pides clics ("haz clic aquí", "link en la bio"), X lo marca como clickbait e ignora los clics previstos y el tiempo después del clic.',
  },
};
