import type { PanelTexts } from './en';

export const ptBR: PanelTexts = {
  ui: {
    ready: 'Comece a escrever e sua pontuação aparece aqui.',
    readyLabel: 'O ReachOS está pronto',
    openPanel: 'Pontuação do ReachOS: {n}. Abrir o painel',
    scoreLabel: 'Pontuação: {n} de 100',
    hide: 'Ocultar',
    minimize: 'Minimizar',
    close: 'Fechar',
    tier_critical: 'Melhor não postar',
    tier_below_average: 'Abaixo da média',
    tier_good: 'Na média',
    tier_excellent: 'Muito bom',
    tier_perfect: 'Excepcional',
    goodTimeNow: 'Boa hora para postar',
    bestTime: 'Melhor horário: {when}',
    limitedScore: 'Pontuação menos precisa neste idioma',
    limitedScoreWhy: 'Por enquanto, a análise de palavras só entende inglês.',
    serverUnavailable: 'Servidor indisponível. Só a análise local está disponível.',
    engagement: 'Interação',
    curiosity: 'Curiosidade',
    dwell: 'Leitura',
    risk: 'Risco',
    noRisk: 'Nenhum',
    trending: 'Em alta: {name}',
    fixFirst: 'Corrija estes pontos primeiro',
    upTo: 'até +{n}',
    moreTips: 'Mais dicas ({n})',
    fewerTips: 'Mostrar menos',
    noIssues: 'Nenhum problema, ficou ótimo!',
    rewrite: 'Reescrever',
    rewriteAgain: 'Outra versão',
    writing: 'Escrevendo...',
    vsYours: 'em relação ao seu',
    copy: 'Copiar',
    copied: 'Copiado',
    alreadyStrong: 'Seu post já está muito bom',
    alreadyStrongDetail: 'A IA não achou uma versão com mais pontos. Mude o conteúdo ou coloque uma pergunta.',
    needKey: 'Para usar este recurso, adicione sua chave de API da Anthropic na aba Settings da extensão.',
    localSignedOut: 'O programa de IA do seu computador não está conectado à sua conta. Abra-o em um terminal, faça login e tente de novo.',
    localNoAnswer: 'O programa de IA do seu computador não respondeu. Teste-o na aba Settings da extensão.',
    aiNoAnswer: 'O Claude não deu uma resposta útil. Tente de novo ou teste sua chave na aba Settings da extensão.',
    serverNoAnswer: 'O servidor não respondeu. Tente de novo ou adicione sua própria chave de API da Anthropic na aba Settings da extensão.',
    firstReply: '1ª resposta',
    firstReplyHint: 'Publique seu post primeiro e depois cole isso como primeira resposta:',
    reachForecast: 'Previsão de alcance',
    notYet: 'Ainda não',
    uncalibratedDetail: 'Um número aparece aqui quando, nos seus posts, a previsão for mais precisa do que uma estimativa baseada no seu alcance de sempre.',
    outdatedDetail: 'Sua previsão foi feita com outras regras de pontuação. Ela volta em até um dia, quando a extensão e o servidor estiverem atualizados.',
    estimatedReach: 'de alcance estimado',
    vsYourAvg: 'em relação à sua média',
    engagementRate: 'Taxa de engajamento',
    whatIf: 'E se...',
    addImage: 'Colocar uma imagem',
    addVideo: 'Colocar um vídeo',
    postAt: 'Postar: {when}',
    alreadyActive: 'já tem',
    basedOn: 'Com base em {n} posts monitorados',
    holdoutCoverage: 'acertou em {n}% dos posts de teste',
    aiCheck: 'Parece IA?',
    aiInScore: 'Incluída na pontuação',
    checking: 'Verificando...',
    ai_person: 'parece humano',
    ai_some: 'alguns sinais de IA',
    ai_like: 'parece IA',
    replyCoach: '{n} respostas em {m} posts. Responda para a conversa continuar.',
    getReplyIdeas: 'Ideias de resposta',
  },
  signals: {
    favorite: 'Curtidas',
    reply: 'Respostas',
    retweet: 'Reposts',
    quote: 'Citações',
    share: 'Compartilhamentos',
    share_via_dm: 'Envios por DM',
    share_via_copy_link: 'Links copiados',
    click: 'Cliques no link',
    profile_click: 'Visitas ao perfil',
    follow_author: 'Novos seguidores',
    photo_expand: 'Ampliações da imagem',
    vqv: 'Visualizações do vídeo',
    dwell: 'Lido até o fim',
    cont_dwell_time: 'Tempo de leitura',
    cont_click_dwell_time: 'Tempo depois do clique',
    quoted_click: 'Cliques no post citado',
    quoted_vqv: 'Visualizações do vídeo citado',
    topic_consistency: 'Seus temas de sempre',
    not_dwelled: 'Passam direto',
    not_interested: 'Não tenho interesse',
    block_author: 'Bloqueios',
    mute_author: 'Silenciamentos',
    report: 'Denúncias',
    ad_disclosure: 'Aviso de publicidade',
    post_frequency: 'Posts demais',
  },
  tips: {
    'Looks like a promo. Add #ad or "(sponsored)" — undisclosed ads tank reach on X.':
      'Parece propaganda. Use #ad ou "(sponsored)": no X, anúncio sem identificação perde muito alcance.',
    'Tone is hostile. Replace attacks with a critique of ideas to avoid block-triggering language.':
      'O tom está agressivo. Critique a ideia, não a pessoa, para evitar bloqueios.',
    'Frame the link with a curiosity gap and a value promise to drive clicks.':
      'Desperte curiosidade sobre o link e diga o que a pessoa ganha ao abrir.',
    'Adding a link with a descriptive anchor is now a positive signal in X v4.':
      'Coloque um link com um texto que diga para onde ele leva. Agora o X conta isso a favor.',
    'Promise concrete value behind the click or "Show more" expand.':
      'Deixe claro o que a pessoa ganha ao clicar no link ou em "Mostrar mais".',
    'Add concrete numbers or a short list so time spent on the post keeps accumulating.':
      'Coloque números concretos ou uma lista curta para as pessoas ficarem mais tempo no post.',
    'Break the post with line gaps and land a takeaway on the last line so readers finish it.':
      'Deixe linhas em branco entre os parágrafos e feche com a ideia principal, para que leiam até o fim.',
    'Add an identifiable emotion or take a clear stance to drive likes.':
      'Expresse uma emoção ou deixe clara a sua posição.',
    'Signal continuity (series marker, daily cadence) so readers expect more from you.':
      'Mostre que vem mais por aí, por exemplo numerando os posts de uma série.',
    'Repetition triggers mutes. Vary phrasing and reduce cadence-bragging.':
      'Repetição faz as pessoas silenciarem você. Varie as frases e não se gabe da frequência com que posta.',
    'Reduce scroll-past risk: break up the wall of text, replace the generic opener, and pay off your hook.':
      'Para não passarem direto: quebre o bloco de texto, troque a abertura batida e cumpra o que prometeu no começo.',
    'Add a takeaway or fix so readers don\'t mark this as "not interested".':
      'Inclua uma conclusão ou uma solução para não marcarem "Não tenho interesse".',
    'Tease the image in text so readers tap to expand it.':
      'Dê uma pista sobre a imagem no texto para que as pessoas queiram abri-la.',
    "You've posted a lot today. Each extra post gets less distribution — let this one breathe.":
      'Você já postou muito hoje. Espere um pouco: cada post a mais chega a menos gente.',
    'Add a specific achievement or credential so readers want to know who you are.':
      'Mencione uma conquista ou qualificação específica que desperte a curiosidade sobre você.',
    'Take a confident position people can react to with their own commentary.':
      'Defenda seu ponto de vista com firmeza para que outros queiram comentar.',
    'Frame the commentary so readers want to read the quoted post too.':
      'Escreva um comentário que dê vontade de ler também o post citado.',
    'Reference a specific moment in the quoted video so readers press play.':
      'Destaque um momento específico do vídeo citado para dar vontade de apertar o play.',
    'Replies are the king signal. End with a question or take a stance.':
      'Respostas são o sinal mais forte. Termine com uma pergunta ou tome partido.',
    'Spam-shaped content. Remove repeated chars, mass tags, or solicitation patterns.':
      'Parece spam. Remova caracteres repetidos, marcações em massa e pedidos insistentes.',
    'Tighten the message and make it quotable to drive retweets.':
      'Enxugue a mensagem até virar uma frase marcante, que dê vontade de repostar.',
    'Add a framework, list, or reference resource for save-and-share value.':
      'Inclua um método, uma lista ou um material que valha a pena salvar e compartilhar.',
    'DM-shares are scored separately. Add insider framing or niche-targeted value.':
      'Os envios por DM contam à parte. Inclua algo útil para um grupo específico, daquilo que a gente manda para um amigo.',
    'Add a surprising data point or news-shaped framing to drive broadcast shares.':
      'Inclua um dado surpreendente ou dê ao post um tom de notícia.',
    'This post drifts from your usual topics. Microniches compound — stay on theme.':
      'Este post foge dos seus temas de sempre. Manter o foco no seu nicho compensa com o tempo.',
    'On-brand for your microniche — the topic graph will keep amplifying you.':
      'Tem tudo a ver com os seus temas: o X vai continuar impulsionando seus posts.',
    'Add a caption hook so the video starts a quality view.':
      'Coloque uma legenda que prenda a atenção e dê vontade de assistir ao vídeo.',
    'Asking for replies outright ("comment below", "reply YES and I\'ll...") gets the post labeled as reply bait. X then ignores predicted replies and clicks. Ask a real question instead.':
      'Se você pede respostas diretamente ("comenta aí", "responda SIM que eu mando"), o X marca o post como bait e ignora as respostas e os cliques previstos. Faça uma pergunta de verdade.',
    'Asking for shares ("RT if", "share this", "send this to a friend") gets the post labeled as share bait. X then ignores predicted shares.':
      'Se você pede compartilhamentos ("RT se...", "manda para um amigo"), o X marca o post como bait e ignora os compartilhamentos previstos.',
    'Asking for clicks ("click here", "link in bio") gets the post labeled as click bait. X then ignores predicted clicks and time spent after the click.':
      'Se você pede cliques ("clique aqui", "link na bio"), o X marca o post como clickbait e ignora os cliques previstos e o tempo depois do clique.',
  },
};
