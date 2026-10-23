import { QuizCategoryInfo, QuizQuestion, QuizLeaderboardEntry } from './quizTypes';

export const QUIZ_CATEGORIES: QuizCategoryInfo[] = [
  {
    id: 'misto',
    name: 'Desafio Misto (Todas)',
    shortName: 'Misto',
    description: 'Um mix dinâmico com perguntas aleatórias de todas as áreas.',
    iconName: 'Sparkles',
    color: '#8b5cf6',
    bgGradient: 'from-purple-600 to-indigo-600',
  },
  {
    id: 'conhecimentos-gerais',
    name: 'Conhecimentos Gerais',
    shortName: 'Gerais',
    description: 'Geografia, história global e curiosidades fascinantes do mundo.',
    iconName: 'Globe',
    color: '#3b82f6',
    bgGradient: 'from-blue-600 to-cyan-600',
  },
  {
    id: 'esportes',
    name: 'Esportes',
    shortName: 'Esportes',
    description: 'Futebol, recordes olímpicos, atletismo e grandes momentos do esporte.',
    iconName: 'Trophy',
    color: '#10b981',
    bgGradient: 'from-emerald-600 to-teal-600',
  },
  {
    id: 'entretenimento',
    name: 'Entretenimento',
    shortName: 'Entretenimento',
    description: 'Cinema, música brasileira e mundial, literatura e cultura pop.',
    iconName: 'Film',
    color: '#f59e0b',
    bgGradient: 'from-amber-500 to-orange-600',
  },
  {
    id: 'ciencia',
    name: 'Ciência & Natureza',
    shortName: 'Ciência',
    description: 'Astronomia, biologia, física quântica e maravilhas do universo.',
    iconName: 'Atom',
    color: '#ec4899',
    bgGradient: 'from-pink-600 to-rose-600',
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // ================= CONHECIMENTOS GERAIS =================
  {
    id: 'cg-01',
    categoryId: 'conhecimentos-gerais',
    question: 'Qual é o maior oceano em extensão territorial do planeta Terra?',
    options: ['Oceano Atlântico', 'Oceano Pacífico', 'Oceano Índico', 'Oceano Ártico'],
    correctIndex: 1,
    explanation:
      'O Oceano Pacífico cobre mais de 165 milhões de km², ocupando quase um terço de toda a superfície do planeta.',
    difficulty: 'facil',
  },
  {
    id: 'cg-02',
    categoryId: 'conhecimentos-gerais',
    question: 'Qual país possui a maior quantidade de fusos horários oficiais em seu território?',
    options: ['Rússia', 'Estados Unidos', 'França', 'China'],
    correctIndex: 2,
    explanation:
      'A França possui 12 fusos horários diferentes devido aos seus numerosos territórios ultramarinos espalhados pelo globo.',
    difficulty: 'medio',
  },
  {
    id: 'cg-03',
    categoryId: 'conhecimentos-gerais',
    question: 'Em que ano ocorreu a Proclamação da República no Brasil?',
    options: ['1822', '1888', '1889', '1930'],
    correctIndex: 2,
    explanation:
      'A Proclamação da República ocorreu no dia 15 de novembro de 1889, liderada pelo Marechal Deodoro da Fonseca na Praça da Aclamação.',
    difficulty: 'facil',
  },
  {
    id: 'cg-04',
    categoryId: 'conhecimentos-gerais',
    question: 'Qual é a capital oficial da Austrália?',
    options: ['Sydney', 'Melbourne', 'Camberra', 'Brisbane'],
    correctIndex: 2,
    explanation:
      'Embora Sydney e Melbourne sejam as cidades mais populosas, Camberra foi planejada e escolhida em 1908 como a capital federal.',
    difficulty: 'facil',
  },
  {
    id: 'cg-05',
    categoryId: 'conhecimentos-gerais',
    question: 'Qual rio é reconhecido como o mais extenso e com maior volume de água do mundo?',
    options: ['Rio Nilo', 'Rio Amazonas', 'Rio Yangtzé', 'Rio Mississippi'],
    correctIndex: 1,
    explanation:
      'O Rio Amazonas lidera com folga tanto em volume hídrico (cerca de 20% da vazão fluvial mundial) quanto em extensão total mapeada por satélites.',
    difficulty: 'facil',
  },
  {
    id: 'cg-06',
    categoryId: 'conhecimentos-gerais',
    question: 'Qual monumento histórico mundial foi construído pelo imperador Shah Jahan como mausoléu em homenagem à sua esposa?',
    options: ['Palácio de Versalhes', 'Taj Mahal', 'Alhambra', 'Grande Mesquita de Samarra'],
    correctIndex: 1,
    explanation:
      'O Taj Mahal, na Índia, foi erguido entre 1632 e 1653 em mármore branco em memória de Mumtaz Mahal.',
    difficulty: 'medio',
  },
  {
    id: 'cg-07',
    categoryId: 'conhecimentos-gerais',
    question: 'Qual é o ponto terrestre natural de maior altitude em relação ao nível do mar?',
    options: ['Monte K2', 'Monte Everest', 'Monte Aconcágua', 'Monte Kilimanjaro'],
    correctIndex: 1,
    explanation:
      'O Monte Everest atinge 8.848,86 metros de altitude na cordilheira do Himalaia, na fronteira entre Nepal e Tibete.',
    difficulty: 'facil',
  },
  {
    id: 'cg-08',
    categoryId: 'conhecimentos-gerais',
    question: 'Qual tratado diplomático internacional em 1494 dividiu as terras descobertas entre Portugal e Castela?',
    options: ['Tratado de Madri', 'Tratado de Tordesilhas', 'Tratado de Utrecht', 'Tratado de Versalhes'],
    correctIndex: 1,
    explanation:
      'O Tratado de Tordesilhas estabeleceu uma linha imaginária a 370 léguas a oeste do arquipélago de Cabo Verde para partilha marítima.',
    difficulty: 'medio',
  },
  {
    id: 'cg-09',
    categoryId: 'conhecimentos-gerais',
    question: 'Qual é a língua com maior número de falantes nativos no planeta Terra?',
    options: ['Inglês', 'Espanhol', 'Mandarim', 'Hindi'],
    correctIndex: 2,
    explanation:
      'O mandarim conta com mais de 900 milhões de falantes como primeira língua (língua materna), concentrados na Ásia.',
    difficulty: 'medio',
  },
  {
    id: 'cg-10',
    categoryId: 'conhecimentos-gerais',
    question: 'Em qual continente se localiza o deserto mais seco do planeta, o Deserto do Atacama?',
    options: ['África', 'América do Sul', 'Oceania', 'Ásia'],
    correctIndex: 1,
    explanation:
      'O Deserto do Atacama fica no norte do Chile, na América do Sul, apresentando regiões que passaram mais de 40 anos sem precipitações registradas.',
    difficulty: 'facil',
  },

  // ================= ESPORTES =================
  {
    id: 'esp-01',
    categoryId: 'esportes',
    question: 'Qual seleção masculina de futebol venceu o primeiro torneio da Copa do Mundo FIFA em 1930?',
    options: ['Brasil', 'Uruguai', 'Argentina', 'Itália'],
    correctIndex: 1,
    explanation:
      'O Uruguai foi o país anfitrião e sagrou-se o primeiro campeão mundial ao bater a Argentina por 4 a 2 no Estádio Centenário.',
    difficulty: 'facil',
  },
  {
    id: 'esp-02',
    categoryId: 'esportes',
    question: 'Quantos títulos mundiais de Fórmula 1 conquistou o piloto brasileiro Ayrton Senna?',
    options: ['2 títulos', '3 títulos', '4 títulos', '5 títulos'],
    correctIndex: 1,
    explanation:
      'Ayrton Senna foi tricampeão mundial pela McLaren nos anos de 1988, 1990 e 1991.',
    difficulty: 'facil',
  },
  {
    id: 'esp-03',
    categoryId: 'esportes',
    question: 'Qual atleta detém o recorde mundial masculino dos 100 metros rasos com a marca de 9,58 segundos?',
    options: ['Carl Lewis', 'Usain Bolt', 'Tyson Gay', 'Justin Gatlin'],
    correctIndex: 1,
    explanation:
      'O velocista jamaicano Usain Bolt cravou 9,58 segundos no Campeonato Mundial de Atletismo de Berlim em 2009.',
    difficulty: 'facil',
  },
  {
    id: 'esp-04',
    categoryId: 'esportes',
    question: 'Em uma partida oficial de voleibol de quadra, quantos jogadores de cada equipe ficam dentro da quadra?',
    options: ['5 jogadores', '6 jogadores', '7 jogadores', '8 jogadores'],
    correctIndex: 1,
    explanation:
      'No voleibol tradicional jogam 6 atletas de cada lado, que realizam o rodízio obrigatório em sentido horário.',
    difficulty: 'facil',
  },
  {
    id: 'esp-05',
    categoryId: 'esportes',
    question: 'Em que cidade foram realizadas as primeiras Olimpíadas da Era Moderna no ano de 1896?',
    options: ['Paris', 'Londres', 'Atenas', 'Roma'],
    correctIndex: 2,
    explanation:
      'Inspirados pelos Jogos da Antiguidade e pelo Barão Pierre de Coubertin, os Jogos renasceram em Atenas, na Grécia.',
    difficulty: 'medio',
  },
  {
    id: 'esp-06',
    categoryId: 'esportes',
    question: 'Qual tenista é conhecido como o "Rei do Saibro" por ter conquistado 14 títulos de Roland Garros?',
    options: ['Roger Federer', 'Novak Djokovic', 'Rafael Nadal', 'Gustavo Kuerten'],
    correctIndex: 2,
    explanation:
      'O espanhol Rafael Nadal venceu Roland Garros 14 vezes, um dos recordes mais dominantes da história do esporte individual.',
    difficulty: 'facil',
  },
  {
    id: 'esp-07',
    categoryId: 'esportes',
    question: 'Qual nadador olímpico detém o maior número total de medalhas de ouro na história dos Jogos Olímpicos?',
    options: ['Mark Spitz', 'Michael Phelps', 'Ian Thorpe', 'Caeleb Dressel'],
    correctIndex: 1,
    explanation:
      'O americano Michael Phelps acumulou 23 medalhas de ouro olímpicas (e 28 medalhas no total) entre 2004 e 2016.',
    difficulty: 'medio',
  },
  {
    id: 'esp-08',
    categoryId: 'esportes',
    question: 'Qual é a distância exata oficial de uma corrida de maratona?',
    options: ['40 km', '41,195 km', '42,195 km', '45 km'],
    correctIndex: 2,
    explanation:
      'A distância foi padronizada em 42.195 metros nos Jogos Olímpicos de Londres em 1908, partindo do Castelo de Windsor até o estádio.',
    difficulty: 'medio',
  },
  {
    id: 'esp-09',
    categoryId: 'esportes',
    question: 'No basquete da NBA, quantos segundos um time tem para arremessar a bola antes de estourar o cronômetro de posse?',
    options: ['20 segundos', '24 segundos', '30 segundos', '35 segundos'],
    correctIndex: 1,
    explanation:
      'O shot clock da NBA e da FIBA é de 24 segundos para acelerar a dinâmica e a pontuação do jogo.',
    difficulty: 'facil',
  },
  {
    id: 'esp-10',
    categoryId: 'esportes',
    question: 'Em que ano a Seleção Brasileira masculina de futebol conquistou seu primeiro título da Copa do Mundo?',
    options: ['1950', '1958', '1962', '1970'],
    correctIndex: 1,
    explanation:
      'O Brasil foi campeão em 1958 na Suécia, com atuações consagradoras de Pelé, Garrincha, Didi e Zagallo.',
    difficulty: 'facil',
  },

  // ================= ENTRETENIMENTO =================
  {
    id: 'ent-01',
    categoryId: 'entretenimento',
    question: 'Quem pintou a obra-prima renascentista "Mona Lisa" (La Gioconda)?',
    options: ['Michelangelo', 'Leonardo da Vinci', 'Rafael Sanzio', 'Sandro Botticelli'],
    correctIndex: 1,
    explanation:
      'Leonardo da Vinci começou a pintar a Mona Lisa no início do século XVI, exposta hoje no Museu do Louvre em Paris.',
    difficulty: 'facil',
  },
  {
    id: 'ent-02',
    categoryId: 'entretenimento',
    question: 'Qual filme foi o primeiro a ultrapassar a marca de US$ 2 bilhões em bilheteria mundial nos cinemas?',
    options: ['Titanic', 'Avatar', 'Vingadores: Ultimato', 'Star Wars: O Despertar da Força'],
    correctIndex: 0,
    explanation:
      'Lançado em 1997 e dirigido por James Cameron, Titanic foi o pioneiro a cruzar o marco histórico de dois bilhões de dólares.',
    difficulty: 'medio',
  },
  {
    id: 'ent-03',
    categoryId: 'entretenimento',
    question: 'Qual compositor e instrumentista brasileiro compôs a célebre canção "Águas de Março"?',
    options: ['Chico Buarque', 'Tom Jobim', 'Caetano Veloso', 'Vinicius de Moraes'],
    correctIndex: 1,
    explanation:
      'Antônio Carlos Jobim compôs letra e música de "Águas de Março" em 1972, imortalizada no álbum clássico com Elis Regina.',
    difficulty: 'facil',
  },
  {
    id: 'ent-04',
    categoryId: 'entretenimento',
    question: 'Qual célebre autor escreveu o clássico da literatura "Dom Quixote de la Mancha"?',
    options: ['Gabriel García Márquez', 'Miguel de Cervantes', 'Jorge Luis Borges', 'Federico García Lorca'],
    correctIndex: 1,
    explanation:
      'Miguel de Cervantes publicou a obra em duas partes (1605 e 1615), considerada a pedra fundamental do romance moderno.',
    difficulty: 'facil',
  },
  {
    id: 'ent-05',
    categoryId: 'entretenimento',
    question: 'Qual instrumento musical de cordas possui tradicionalmente 88 teclas entre brancas e pretas?',
    options: ['Cravo', 'Órgão', 'Piano acústico', 'Acordeom'],
    correctIndex: 2,
    explanation:
      'O piano padrão moderno tem 88 teclas: 52 brancas (notas naturais) e 36 pretas (acidentes sustenidos/bemóis).',
    difficulty: 'facil',
  },
  {
    id: 'ent-06',
    categoryId: 'entretenimento',
    question: 'Qual cineasta dirigiu obras consagradas como "Pulp Fiction", "Kill Bill" e "Bastardos Inglórios"?',
    options: ['Christopher Nolan', 'Martin Scorsese', 'Quentin Tarantino', 'Steven Spielberg'],
    correctIndex: 2,
    explanation:
      'Quentin Tarantino é reconhecido por diálogos ágeis, cronologia não linear e trilhas sonoras marcantes.',
    difficulty: 'facil',
  },
  {
    id: 'ent-07',
    categoryId: 'entretenimento',
    question: 'Em que cidade do Brasil ocorre anualmente o famoso espetáculo teatral da Paixão de Cristo em Nova Jerusalém?',
    options: ['Ouro Preto (MG)', 'Brejo da Madre de Deus (PE)', 'Paraty (RJ)', 'Pirenópolis (GO)'],
    correctIndex: 1,
    explanation:
      'Nova Jerusalém, localizada no município pernambucano de Brejo da Madre de Deus, é considerado o maior teatro a céu aberto do planeta.',
    difficulty: 'dificil',
  },
  {
    id: 'ent-08',
    categoryId: 'entretenimento',
    question: 'Qual grupo de rock britânico lançou o álbum conceitual lendário "The Dark Side of the Moon" em 1973?',
    options: ['The Beatles', 'Pink Floyd', 'Led Zeppelin', 'Queen'],
    correctIndex: 1,
    explanation:
      'Pink Floyd gravou a obra com temas de tempo, loucura e existência, permanecendo mais de 900 semanas na parada da Billboard.',
    difficulty: 'medio',
  },
  {
    id: 'ent-09',
    categoryId: 'entretenimento',
    question: 'Qual pintor pós-impressionista holandês é o autor da pintura "A Noite Estrelada"?',
    options: ['Rembrandt', 'Vincent van Gogh', 'Claude Monet', 'Paul Cézanne'],
    correctIndex: 1,
    explanation:
      'Vincent van Gogh pintou "A Noite Estrelada" em 1889 enquanto estava no asilo de Saint-Paul-de-Mausole em Saint-Rémy.',
    difficulty: 'facil',
  },
  {
    id: 'ent-10',
    categoryId: 'entretenimento',
    question: 'Qual romance de Machado de Assis é narrado por um "defunto autor" chamado Brás Cubas?',
    options: ['Dom Casmurro', 'Memórias Póstumas de Brás Cubas', 'Quincas Borba', 'Helena'],
    correctIndex: 1,
    explanation:
      'Publicado em 1881, inaugurou o Realismo na literatura brasileira com ironia brilhante e quebra da quarta parede.',
    difficulty: 'facil',
  },

  // ================= CIÊNCIA & NATUREZA =================
  {
    id: 'cie-01',
    categoryId: 'ciencia',
    question: 'Qual é o elemento químico mais abundante em todo o Universo observável?',
    options: ['Oxigênio', 'Hélio', 'Hidrogênio', 'Carbono'],
    correctIndex: 2,
    explanation:
      'O hidrogênio responde por cerca de 75% de toda a matéria bariônica do cosmos e é o combustível primordial das estrelas.',
    difficulty: 'facil',
  },
  {
    id: 'cie-02',
    categoryId: 'ciencia',
    question: 'Qual organela celular é conhecida como a "usina de energia" da célula por sintetizar a maior parte do ATP?',
    options: ['Ribossomo', 'Complexo de Golgi', 'Mitocôndria', 'Lisossomo'],
    correctIndex: 2,
    explanation:
      'As mitocôndrias realizam a respiração celular que converte glicose e oxigênio em adenosina trifosfato (ATP).',
    difficulty: 'facil',
  },
  {
    id: 'cie-03',
    categoryId: 'ciencia',
    question: 'A que velocidade aproximada a luz se propaga no vácuo?',
    options: ['150.000 km/s', '300.000 km/s', '500.000 km/s', '1.000.000 km/s'],
    correctIndex: 1,
    explanation:
      'A velocidade da luz no vácuo é de exatamente 299.792.458 metros por segundo (aprox. 300 mil quilômetros por segundo).',
    difficulty: 'facil',
  },
  {
    id: 'cie-04',
    categoryId: 'ciencia',
    question: 'Qual planeta do nosso Sistema Solar é famoso por possuir o maior sistema de anéis visíveis e complexos?',
    options: ['Júpiter', 'Saturno', 'Urano', 'Netuno'],
    correctIndex: 1,
    explanation:
      'Saturno possui majestosos anéis formados predominantemente por partículas de gelo de água, poeira rochosa e silicatos.',
    difficulty: 'facil',
  },
  {
    id: 'cie-05',
    categoryId: 'ciencia',
    question: 'Quem propôs a Teoria da Relatividade Geral em 1915, redefinindo a gravidade como a curvatura do espaço-tempo?',
    options: ['Isaac Newton', 'Albert Einstein', 'Niels Bohr', 'Stephen Hawking'],
    correctIndex: 1,
    explanation:
      'Albert Einstein demonstrou que a massa e a energia deformam o tecido quadridimensional do espaço-tempo, gerando o que sentimos como gravidade.',
    difficulty: 'facil',
  },
  {
    id: 'cie-06',
    categoryId: 'ciencia',
    question: 'Quantos ossos compõem o esqueleto de um ser humano adulto em condições anatômicas normais?',
    options: ['186 ossos', '206 ossos', '226 ossos', '246 ossos'],
    correctIndex: 1,
    explanation:
      'Bebês nascem com cerca de 270 ossos que se fundem durante o crescimento, totalizando 206 ossos na fase adulta.',
    difficulty: 'facil',
  },
  {
    id: 'cie-07',
    categoryId: 'ciencia',
    question: 'Qual gás compõe a maior porcentagem da atmosfera da Terra (cerca de 78%)?',
    options: ['Oxigênio', 'Nitrogênio', 'Dióxido de Carbono', 'Argônio'],
    correctIndex: 1,
    explanation:
      'O gás nitrogênio (N₂) forma aproximadamente 78% do ar seco, enquanto o oxigênio (O₂) responde por cerca de 21%.',
    difficulty: 'medio',
  },
  {
    id: 'cie-08',
    categoryId: 'ciencia',
    question: 'Qual cientista descobriu a penicilina em 1928, inaugurando a era dos antibióticos modernos na medicina?',
    options: ['Louis Pasteur', 'Alexander Fleming', 'Robert Koch', 'Edward Jenner'],
    correctIndex: 1,
    explanation:
      'Alexander Fleming observou que o fungo Penicillium notatum inibia o crescimento de colônias bacterianas de Staphylococcus.',
    difficulty: 'medio',
  },
  {
    id: 'cie-09',
    categoryId: 'ciencia',
    question: 'Qual é o mineral natural de maior dureza conhecida na escala de Mohs (nível 10)?',
    options: ['Quartzo', 'Topázio', 'Coríndon', 'Diamante'],
    correctIndex: 3,
    explanation:
      'O diamante é composto por carbono puro em arranjo cristalino cúbico e ocupa o topo da escala de dureza de Mohs com valor 10.',
    difficulty: 'facil',
  },
  {
    id: 'cie-10',
    categoryId: 'ciencia',
    question: 'Qual fenômeno natural oceânico é causado primariamente pela atração gravitacional combinada da Lua e do Sol sobre a Terra?',
    options: ['Correntes oceânicas', 'Tsunamis', 'Marés', 'Efeito Coriolis'],
    correctIndex: 2,
    explanation:
      'As marés periódicas decorrem do gradiente gravitacional exercido pela Lua (principalmente) e pelo Sol sobre a massa líquida planetária.',
    difficulty: 'facil',
  },
];

// Initial realistic community leaderboard
export const INITIAL_QUIZ_LEADERBOARD: QuizLeaderboardEntry[] = [
  {
    id: 'lead-01',
    playerName: 'Camila Rocha',
    playerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    categoryId: 'misto',
    categoryName: 'Desafio Misto',
    score: 1480,
    correctCount: 10,
    totalQuestions: 10,
    accuracyPercentage: 100,
    timeTakenSeconds: 42,
    timedMode: true,
    createdAt: '2026-09-14T14:15:00Z',
  },
  {
    id: 'lead-02',
    playerName: 'Rafael Albuquerque',
    playerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    categoryId: 'ciencia',
    categoryName: 'Ciência & Natureza',
    score: 1390,
    correctCount: 10,
    totalQuestions: 10,
    accuracyPercentage: 100,
    timeTakenSeconds: 48,
    timedMode: true,
    createdAt: '2026-09-14T11:20:00Z',
  },
  {
    id: 'lead-03',
    playerName: 'Beatriz Vasconcelos',
    playerAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
    categoryId: 'esportes',
    categoryName: 'Esportes',
    score: 1250,
    correctCount: 9,
    totalQuestions: 10,
    accuracyPercentage: 90,
    timeTakenSeconds: 52,
    timedMode: true,
    createdAt: '2026-09-13T19:40:00Z',
  },
  {
    id: 'lead-04',
    playerName: 'Lucas Mendes',
    playerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    categoryId: 'conhecimentos-gerais',
    categoryName: 'Conhecimentos Gerais',
    score: 1180,
    correctCount: 9,
    totalQuestions: 10,
    accuracyPercentage: 90,
    timeTakenSeconds: 61,
    timedMode: true,
    createdAt: '2026-09-13T16:10:00Z',
  },
  {
    id: 'lead-05',
    playerName: 'Mariana Duarte',
    playerAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    categoryId: 'entretenimento',
    categoryName: 'Entretenimento',
    score: 1120,
    correctCount: 9,
    totalQuestions: 10,
    accuracyPercentage: 90,
    timeTakenSeconds: 65,
    timedMode: true,
    createdAt: '2026-09-12T22:30:00Z',
  },
  {
    id: 'lead-06',
    playerName: 'Thiago Nogueira',
    playerAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&auto=format&fit=crop&q=80',
    categoryId: 'misto',
    categoryName: 'Desafio Misto',
    score: 980,
    correctCount: 8,
    totalQuestions: 10,
    accuracyPercentage: 80,
    timeTakenSeconds: 70,
    timedMode: true,
    createdAt: '2026-09-12T15:05:00Z',
  },
];
