import React, { useState, useEffect, useRef } from 'react';
import {
  Trophy,
  Timer,
  Sparkles,
  HelpCircle,
  RotateCcw,
  Volume2,
  VolumeX,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Flame,
  Award,
  Share2,
  Users,
  Play,
  ArrowLeft,
  BookOpen,
  Zap,
  Globe,
  Film,
  Atom,
  Clock,
  Check,
  X,
  User,
} from 'lucide-react';
import {
  QuizCategoryId,
  QuizCategoryInfo,
  QuizQuestion,
  QuizAnswerRecord,
  QuizLeaderboardEntry,
} from './quizTypes';
import { QUIZ_CATEGORIES, QUIZ_QUESTIONS } from './quizData';
import { getQuizLeaderboard, saveQuizScore, quizAudio } from './quizStorage';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Badge } from '../../design-system/Badge';

interface QuizGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategory?: QuizCategoryId;
}

type GameState = 'lobby' | 'playing' | 'result' | 'leaderboard';

const SECONDS_PER_QUESTION = 15;

export const QuizGameModal: React.FC<QuizGameModalProps> = ({
  isOpen,
  onClose,
  initialCategory = 'misto',
}) => {
  const { currentUser } = useAuth();

  // Game flow state
  const [gameState, setGameState] = useState<GameState>('lobby');
  const [selectedCategory, setSelectedCategory] = useState<QuizCategoryId>(initialCategory);
  const [isTimedMode, setIsTimedMode] = useState<boolean>(true);
  const [questionsCount, setQuestionsCount] = useState<number>(10);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Active match state
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState<boolean>(false);
  const [answerRecords, setAnswerRecords] = useState<QuizAnswerRecord[]>([]);

  // Scoring & timer
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [currentCombo, setCurrentCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [timeRemaining, setTimeRemaining] = useState<number>(SECONDS_PER_QUESTION);
  const [totalTimeSpent, setTotalTimeSpent] = useState<number>(0);

  // Results & Leaderboard
  const [playerName, setPlayerName] = useState<string>(currentUser?.name || 'Jogador');
  const [hasSavedScore, setHasSavedScore] = useState<boolean>(false);
  const [leaderboardFilter, setLeaderboardFilter] = useState<QuizCategoryId | 'todos'>('todos');
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  // Question review accordion state
  const [showReviewList, setShowReviewList] = useState<boolean>(false);

  // Audio synch
  useEffect(() => {
    quizAudio.enabled = soundEnabled;
  }, [soundEnabled]);

  // Set initial player name if user logs in
  useEffect(() => {
    if (currentUser?.name) {
      setPlayerName(currentUser.name);
    }
  }, [currentUser]);

  // Timer interval ref
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Handle question timer
  useEffect(() => {
    if (gameState !== 'playing' || !isTimedMode || isAnswerRevealed) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    setTimeRemaining(SECONDS_PER_QUESTION);

    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          handleTimeExpired();
          return 0;
        }
        if (prev <= 4) {
          quizAudio.playTick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState, currentIndex, isTimedMode, isAnswerRevealed]);

  // Start new match
  const handleStartGame = (catId?: QuizCategoryId) => {
    const targetCat = catId || selectedCategory;
    setSelectedCategory(targetCat);

    // Filter questions
    let pool =
      targetCat === 'misto'
        ? [...QUIZ_QUESTIONS]
        : QUIZ_QUESTIONS.filter((q) => q.categoryId === targetCat);

    // Shuffle pool
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, Math.min(questionsCount, shuffled.length));

    setActiveQuestions(chosen);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswerRevealed(false);
    setAnswerRecords([]);
    setCurrentScore(0);
    setCurrentCombo(0);
    setMaxCombo(0);
    setTotalTimeSpent(0);
    setHasSavedScore(false);
    setTimeRemaining(SECONDS_PER_QUESTION);
    startTimeRef.current = Date.now();

    setGameState('playing');
  };

  // When time expires without selection
  const handleTimeExpired = () => {
    if (isAnswerRevealed) return;
    const currentQ = activeQuestions[currentIndex];
    if (!currentQ) return;

    quizAudio.playWrong();
    setIsAnswerRevealed(true);
    setSelectedOption(-1); // No selection
    setCurrentCombo(0);

    const record: QuizAnswerRecord = {
      questionId: currentQ.id,
      questionText: currentQ.question,
      options: currentQ.options,
      selectedIndex: -1,
      correctIndex: currentQ.correctIndex,
      isCorrect: false,
      explanation: currentQ.explanation,
      timeSpentSeconds: SECONDS_PER_QUESTION,
      pointsAwarded: 0,
    };

    setAnswerRecords((prev) => [...prev, record]);
  };

  // User picks an option
  const handleSelectOption = (index: number) => {
    if (isAnswerRevealed) return;
    if (timerRef.current) clearInterval(timerRef.current);

    const currentQ = activeQuestions[currentIndex];
    if (!currentQ) return;

    const isCorrect = index === currentQ.correctIndex;
    setSelectedOption(index);
    setIsAnswerRevealed(true);

    const secondsSpent = isTimedMode ? SECONDS_PER_QUESTION - timeRemaining : 5;
    setTotalTimeSpent((prev) => prev + secondsSpent);

    let points = 0;
    let newCombo = 0;

    if (isCorrect) {
      quizAudio.playCorrect();
      newCombo = currentCombo + 1;
      setCurrentCombo(newCombo);
      if (newCombo > maxCombo) setMaxCombo(newCombo);

      // Base: 100 pts
      let questionScore = 100;
      // Speed bonus if timed: up to 50 pts
      if (isTimedMode) {
        const speedBonus = Math.max(0, Math.round((timeRemaining / SECONDS_PER_QUESTION) * 50));
        questionScore += speedBonus;
      }
      // Combo multiplier: 2x => +20%, 3x => +40%, 4+ => +60%
      if (newCombo >= 4) {
        questionScore = Math.round(questionScore * 1.6);
      } else if (newCombo >= 3) {
        questionScore = Math.round(questionScore * 1.4);
      } else if (newCombo >= 2) {
        questionScore = Math.round(questionScore * 1.2);
      }

      points = questionScore;
      setCurrentScore((prev) => prev + points);
    } else {
      quizAudio.playWrong();
      setCurrentCombo(0);
    }

    const record: QuizAnswerRecord = {
      questionId: currentQ.id,
      questionText: currentQ.question,
      options: currentQ.options,
      selectedIndex: index,
      correctIndex: currentQ.correctIndex,
      isCorrect,
      explanation: currentQ.explanation,
      timeSpentSeconds: secondsSpent,
      pointsAwarded: points,
    };

    setAnswerRecords((prev) => [...prev, record]);
  };

  // Next question or finish
  const handleNextQuestion = () => {
    if (currentIndex + 1 < activeQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswerRevealed(false);
      setTimeRemaining(SECONDS_PER_QUESTION);
    } else {
      // Game ended
      finishGame();
    }
  };

  // Finish match & compute final statistics
  const finishGame = () => {
    quizAudio.playWin();
    setGameState('result');
  };

  // Automatically or manually save score to leaderboard
  const handleSaveScoreToLeaderboard = (customName?: string) => {
    if (hasSavedScore) return;
    const finalName = customName || playerName || 'Jogador';
    const correctCount = answerRecords.filter((r) => r.isCorrect).length;
    const accuracy = Math.round((correctCount / activeQuestions.length) * 100) || 0;

    const catObj = QUIZ_CATEGORIES.find((c) => c.id === selectedCategory);

    saveQuizScore({
      playerName: finalName,
      playerAvatar:
        currentUser?.avatarUrl ||
        `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80`,
      categoryId: selectedCategory,
      categoryName: catObj ? catObj.name : 'Geral',
      score: currentScore,
      correctCount,
      totalQuestions: activeQuestions.length,
      accuracyPercentage: accuracy,
      timeTakenSeconds: totalTimeSpent || 40,
      timedMode: isTimedMode,
    });

    setHasSavedScore(true);
  };

  // Share score
  const handleShareResult = () => {
    const correctCount = answerRecords.filter((r) => r.isCorrect).length;
    const shareText = `🧠 Concluí o Mente Ágil Quiz no App Store Premium!\n🏆 Pontuação: ${currentScore} pontos\n✅ Acertos: ${correctCount}/${activeQuestions.length} perguntas\n🔥 Maior Combo: ${maxCombo}x\nVenha jogar grátis na plataforma!`;

    if (navigator.share) {
      navigator
        .share({
          title: 'Meu Resultado no Mente Ágil Quiz',
          text: shareText,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(shareText);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    }
  };

  const activeCategory = QUIZ_CATEGORIES.find((c) => c.id === selectedCategory) || QUIZ_CATEGORIES[0];
  const currentQ = activeQuestions[currentIndex];
  const correctCount = answerRecords.filter((r) => r.isCorrect).length;
  const accuracy = activeQuestions.length > 0 ? Math.round((correctCount / activeQuestions.length) * 100) : 0;
  const leaderboardEntries = getQuizLeaderboard(leaderboardFilter);

  // Performance badge based on score
  const getPerformanceBadge = () => {
    if (accuracy === 100) return { title: 'Mente Genial!', icon: '🏆', color: 'text-amber-500' };
    if (accuracy >= 80) return { title: 'Mente Brilhante!', icon: '⭐', color: 'text-purple-500' };
    if (accuracy >= 60) return { title: 'Bom Raciocínio!', icon: '💡', color: 'text-blue-500' };
    return { title: 'Continue Praticando!', icon: '🎯', color: 'text-emerald-500' };
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="xl" showCloseButton={false}>
      <div className="relative min-h-[520px] flex flex-col justify-between">
        {/* Game Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            {gameState !== 'lobby' && (
              <button
                onClick={() => {
                  if (gameState === 'playing') {
                    if (confirm('Deseja interromper a partida atual e voltar ao menu?')) {
                      setGameState('lobby');
                    }
                  } else {
                    setGameState('lobby');
                  }
                }}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition cursor-pointer"
                title="Voltar ao início do Quiz"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center text-white shadow-xs">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-tight">
                  Mente Ágil Quiz
                </h3>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold tracking-wide uppercase">
                  Jogo Original Gratuito
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title={soundEnabled ? 'Desativar Sons' : 'Ativar Sons'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {gameState === 'lobby' && (
              <button
                onClick={() => setGameState('leaderboard')}
                className="flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 px-2.5 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800/80 transition cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Ranking</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              aria-label="Fechar Quiz"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ================= VIEW: LOBBY ================= */}
        {gameState === 'lobby' && (
          <div className="py-4 space-y-6 flex-1 flex flex-col justify-between">
            {/* Hero / Banner */}
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-purple-950 text-white relative overflow-hidden shadow-md">
              <div className="relative z-10 space-y-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-md text-indigo-200 text-xs font-medium border border-white/10">
                  <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Desafio de Conhecimento
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Teste seu raciocínio e conquiste o topo!
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md leading-relaxed">
                  Escolha uma categoria, enfrente o cronômetro opcional e dispute recordes no ranking
                  da plataforma.
                </p>
              </div>

              <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
            </div>

            {/* Category Selection */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                1. Escolha a Categoria:
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {QUIZ_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  const IconComp =
                    cat.id === 'conhecimentos-gerais'
                      ? Globe
                      : cat.id === 'esportes'
                      ? Trophy
                      : cat.id === 'entretenimento'
                      ? Film
                      : cat.id === 'ciencia'
                      ? Atom
                      : Sparkles;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between gap-1.5 ${
                        isSelected
                          ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50 shadow-sm ring-2 ring-indigo-500/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                          style={{ backgroundColor: cat.color }}
                        >
                          <IconComp className="w-4 h-4" />
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block truncate">
                          {cat.shortName}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 leading-tight">
                          {cat.description}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Game Settings */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                2. Configurações da Partida:
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Timer Toggle */}
                <div
                  onClick={() => setIsTimedMode(!isTimedMode)}
                  className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <Timer className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                        Cronômetro por Pergunta
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {isTimedMode ? '15 segundos + Bônus de Velocidade' : 'Sem limite de tempo'}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`w-10 h-6 flex items-center rounded-full p-1 duration-300 cursor-pointer ${
                      isTimedMode ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                    }`}
                  >
                    <div className="bg-white w-4 h-4 rounded-full shadow-md transform" />
                  </div>
                </div>

                {/* Questions Count Picker */}
                <div className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                        Perguntas
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Tamanho da rodada
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setQuestionsCount(5)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        questionsCount === 5
                          ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      5
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuestionsCount(10)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        questionsCount === 10
                          ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      10
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Launch Action */}
            <div className="pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={() => handleStartGame()}
                className="w-full font-bold shadow-md shadow-indigo-500/20 py-3.5 text-base"
                leftIcon={<Play className="w-5 h-5 fill-current" />}
              >
                Jogar Agora ({activeCategory.name})
              </Button>
            </div>
          </div>
        )}

        {/* ================= VIEW: PLAYING ================= */}
        {gameState === 'playing' && currentQ && (
          <div className="py-3 space-y-4 flex-1 flex flex-col justify-between">
            {/* Question Status Header */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                    Pergunta {currentIndex + 1} de {activeQuestions.length}
                  </span>
                  <span className="text-slate-400 dark:text-slate-600">•</span>
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    {activeCategory.name}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  {currentCombo > 1 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800/80 animate-pulse">
                      <Flame className="w-3.5 h-3.5 fill-amber-500" />
                      Combo {currentCombo}x
                    </span>
                  )}
                  <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                    {currentScore} pts
                  </span>
                </div>
              </div>

              {/* Progress and Timer Bar */}
              <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / activeQuestions.length) * 100}%` }}
                />
              </div>

              {/* Timer Bar (if active) */}
              {isTimedMode && (
                <div className="mt-2 flex items-center gap-2">
                  <Timer
                    className={`w-3.5 h-3.5 ${
                      timeRemaining <= 4
                        ? 'text-rose-500 animate-bounce'
                        : timeRemaining <= 8
                        ? 'text-amber-500'
                        : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  />
                  <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-1000 ${
                        timeRemaining <= 4
                          ? 'bg-rose-500'
                          : timeRemaining <= 8
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${(timeRemaining / SECONDS_PER_QUESTION) * 100}%` }}
                    />
                  </div>
                  <span
                    className={`text-xs font-mono font-bold w-7 text-right ${
                      timeRemaining <= 4
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {timeRemaining}s
                  </span>
                </div>
              )}
            </div>

            {/* Question Text Box */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {currentQ.question}
              </h3>
            </div>

            {/* Options List */}
            <div className="space-y-2.5">
              {currentQ.options.map((option, idx) => {
                const letters = ['A', 'B', 'C', 'D'];
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQ.correctIndex;

                let optionClasses =
                  'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700 text-slate-800 dark:text-slate-200';
                let letterClasses =
                  'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';

                if (isAnswerRevealed) {
                  if (isCorrect) {
                    optionClasses =
                      'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200 ring-2 ring-emerald-500/20 font-semibold';
                    letterClasses = 'bg-emerald-600 text-white border-emerald-600';
                  } else if (isSelected && !isCorrect) {
                    optionClasses =
                      'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-950 dark:text-rose-200 ring-2 ring-rose-500/20';
                    letterClasses = 'bg-rose-600 text-white border-rose-600';
                  } else {
                    optionClasses =
                      'opacity-50 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswerRevealed}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full p-3 sm:p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${optionClasses}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-xl border flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${letterClasses}`}
                      >
                        {letters[idx]}
                      </span>
                      <span className="text-xs sm:text-sm font-medium leading-normal break-words">
                        {option}
                      </span>
                    </div>

                    {isAnswerRevealed && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {isAnswerRevealed && isSelected && !isCorrect && (
                      <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Answer Feedback & Explanation Card */}
            {isAnswerRevealed ? (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5" /> Você sabia?
                  </span>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {currentQ.explanation}
                  </p>
                </div>

                <Button
                  variant="primary"
                  size="md"
                  onClick={handleNextQuestion}
                  className="w-full font-bold shadow-md shadow-indigo-500/20"
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                >
                  {currentIndex + 1 < activeQuestions.length ? 'Próxima Pergunta' : 'Ver Resultado Final'}
                </Button>
              </div>
            ) : (
              <div className="text-center py-2">
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Toque na resposta que considera correta
                </span>
              </div>
            )}
          </div>
        )}

        {/* ================= VIEW: RESULT ================= */}
        {gameState === 'result' && (
          <div className="py-4 space-y-5 flex-1 flex flex-col justify-between">
            {/* Celebration Header */}
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-400 via-orange-500 to-rose-500 flex items-center justify-center text-white shadow-lg mx-auto transform hover:scale-105 transition">
                <Award className="w-8 h-8" />
              </div>

              <div>
                <span className="text-xs uppercase font-bold tracking-widest text-slate-400 block">
                  Partida Concluída
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
                  {getPerformanceBadge().title}
                </h3>
              </div>
            </div>

            {/* Score Cards Grid */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
              <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60">
                <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 block">
                  Pontos
                </span>
                <span className="text-lg sm:text-xl font-mono font-black text-indigo-950 dark:text-indigo-200 block mt-0.5">
                  {currentScore}
                </span>
                <span className="text-[10px] text-slate-400">Total acumulado</span>
              </div>

              <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 block">
                  Acertos
                </span>
                <span className="text-lg sm:text-xl font-mono font-black text-emerald-950 dark:text-emerald-200 block mt-0.5">
                  {correctCount}/{activeQuestions.length}
                </span>
                <span className="text-[10px] text-slate-400">{accuracy}% precisão</span>
              </div>

              <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60">
                <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 block">
                  Maior Combo
                </span>
                <span className="text-lg sm:text-xl font-mono font-black text-amber-950 dark:text-amber-200 block mt-0.5">
                  {maxCombo}x
                </span>
                <span className="text-[10px] text-slate-400">Sequência máxima</span>
              </div>
            </div>

            {/* Save to Leaderboard Form */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-500" /> Registrar Pontuação no Ranking:
                </span>
                {hasSavedScore && (
                  <Badge variant="success" size="sm">
                    Registrado no Top!
                  </Badge>
                )}
              </div>

              {!hasSavedScore ? (
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      maxLength={20}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Seu nome ou apelido"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleSaveScoreToLeaderboard()}
                    className="text-xs font-bold px-3.5"
                  >
                    Salvar
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Pontuação gravada como <strong>{playerName}</strong> ({currentScore} pts)!
                </p>
              )}
            </div>

            {/* Review Questions Toggle */}
            <div>
              <button
                onClick={() => setShowReviewList(!showReviewList)}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  {showReviewList ? 'Ocultar Revisão das Perguntas' : 'Ver Revisão Detalhada das Respostas'}
                </span>
                <span>{showReviewList ? '▲' : '▼'}</span>
              </button>

              {showReviewList && (
                <div className="mt-2 space-y-2 max-h-48 overflow-y-auto pr-1">
                  {answerRecords.map((rec, i) => (
                    <div
                      key={i}
                      className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                        rec.isCorrect
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                          : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          #{i + 1}. {rec.questionText}
                        </span>
                        {rec.isCorrect ? (
                          <span className="text-emerald-600 font-bold shrink-0">Correto</span>
                        ) : (
                          <span className="text-rose-600 font-bold shrink-0">Incorreto</span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        Resposta certa: <strong>{rec.options[rec.correctIndex]}</strong>
                      </div>
                      <p className="text-[10px] text-slate-500 italic mt-0.5">{rec.explanation}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => setGameState('lobby')}
                className="text-xs font-bold"
              >
                Menu / Categoria
              </Button>

              <Button
                variant="outline"
                size="md"
                onClick={handleShareResult}
                leftIcon={<Share2 className="w-3.5 h-3.5" />}
                className="text-xs font-bold"
              >
                {copiedShare ? 'Copiado!' : 'Compartilhar'}
              </Button>

              <Button
                variant="primary"
                size="md"
                onClick={() => handleStartGame(selectedCategory)}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                className="text-xs font-bold"
              >
                Jogar Novamente
              </Button>
            </div>
          </div>
        )}

        {/* ================= VIEW: LEADERBOARD ================= */}
        {gameState === 'leaderboard' && (
          <div className="py-3 space-y-4 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Ranking dos Melhores Jogadores
                  </h3>
                </div>

                <Badge variant="purple" size="sm">
                  Top Recordistas
                </Badge>
              </div>

              {/* Category Filter Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setLeaderboardFilter('todos')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    leaderboardFilter === 'todos'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  Geral
                </button>
                {QUIZ_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setLeaderboardFilter(c.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      leaderboardFilter === c.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {c.shortName}
                  </button>
                ))}
              </div>
            </div>

            {/* Top 3 Podium (if at least 3 entries) */}
            {leaderboardEntries.length >= 3 && (
              <div className="grid grid-cols-3 gap-2 pt-1 pb-2">
                {/* Silver - 2nd */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center flex flex-col items-center justify-end">
                  <div className="relative">
                    <img
                      src={leaderboardEntries[1].playerAvatar}
                      alt={leaderboardEntries[1].playerName}
                      className="w-10 h-10 rounded-full object-cover border-2 border-slate-300"
                    />
                    <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-300 text-slate-800 text-[10px] font-bold flex items-center justify-center">
                      2
                    </span>
                  </div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate w-full mt-1">
                    {leaderboardEntries[1].playerName}
                  </span>
                  <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {leaderboardEntries[1].score} pts
                  </span>
                </div>

                {/* Gold - 1st */}
                <div className="p-3 rounded-2xl bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/40 dark:to-slate-900 border-2 border-amber-300 dark:border-amber-700 text-center flex flex-col items-center justify-end shadow-sm">
                  <div className="relative">
                    <img
                      src={leaderboardEntries[0].playerAvatar}
                      alt={leaderboardEntries[0].playerName}
                      className="w-12 h-12 rounded-full object-cover border-2 border-amber-400"
                    />
                    <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-bold flex items-center justify-center">
                      👑
                    </span>
                  </div>
                  <span className="text-xs font-black text-slate-900 dark:text-slate-100 truncate w-full mt-1">
                    {leaderboardEntries[0].playerName}
                  </span>
                  <span className="text-xs font-mono font-black text-amber-600 dark:text-amber-400">
                    {leaderboardEntries[0].score} pts
                  </span>
                </div>

                {/* Bronze - 3rd */}
                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center flex flex-col items-center justify-end">
                  <div className="relative">
                    <img
                      src={leaderboardEntries[2].playerAvatar}
                      alt={leaderboardEntries[2].playerName}
                      className="w-10 h-10 rounded-full object-cover border-2 border-amber-700"
                    />
                    <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-700 text-white text-[10px] font-bold flex items-center justify-center">
                      3
                    </span>
                  </div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate w-full mt-1">
                    {leaderboardEntries[2].playerName}
                  </span>
                  <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {leaderboardEntries[2].score} pts
                  </span>
                </div>
              </div>
            )}

            {/* Complete Table List */}
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {leaderboardEntries.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 text-center font-bold text-slate-400 dark:text-slate-500">
                      #{idx + 1}
                    </span>
                    <img
                      src={entry.playerAvatar}
                      alt={entry.playerName}
                      className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                    />
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block truncate">
                        {entry.playerName}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        {entry.categoryName} • {entry.accuracyPercentage}% acertos
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 block">
                      {entry.score} pts
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center justify-end gap-1">
                      <Clock className="w-3 h-3" /> {entry.timeTakenSeconds}s
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Back & Play Buttons */}
            <div className="pt-2 flex gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => setGameState('lobby')}
                className="flex-1 font-bold"
              >
                Voltar ao Menu
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => handleStartGame()}
                className="flex-1 font-bold"
                leftIcon={<Play className="w-4 h-4 fill-current" />}
              >
                Jogar Agora
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
