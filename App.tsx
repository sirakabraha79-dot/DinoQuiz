import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, Question, ScoreEntry, Difficulty, Language, UILabels } from './types';
import { generateDinoQuestion, playWinSound, playLossSound } from './services/geminiService';
import { Button } from './components/Button';
import { Lives } from './components/Lives';
import { QuizCard } from './components/QuizCard';

const MAX_LIVES = 5;
const QUESTION_TIMER_SECONDS = 20;
const HISTORY_LIMIT = 30;

// --- Translations Map ---
const TRANSLATIONS: Record<Language, UILabels> = {
  sv: {
    score: "Poäng", lives: "Liv", quit: "Avsluta", quitConfirmTitle: "Vill du avsluta?",
    quitConfirmText: "Din nuvarande poäng sparas till topplistan.", cancel: "Fortsätt", confirm: "Avsluta",
    menuTitle: "DINO QUIZ", menuSubtitle: "Hur mycket kan du om jättarna från förr?", selectDifficulty: "Välj Svårighetsgrad",
    easy: "Lätt", easyDesc: "Enkla frågor", medium: "Medel", mediumDesc: "Blandat", hard: "Svår", hardDesc: "Expert",
    howToPlay: "Hur spelar man?", leaderboard: "Topplista", rulesTitle: "Regler & Poäng",
    rulesGoalTitle: "Målet", rulesGoalText: "Svara rätt på så många frågor som möjligt innan liven tar slut.",
    rulesLivesTitle: "Liv & Tid", rulesLivesText: "Du börjar med 5 liv. -1 liv vid fel svar eller tidsslut (20s).",
    rulesControlsTitle: "Styrning", rulesControlsText: "Klicka eller använd 1-4 på tangentbordet.",
    rulesPointsTitle: "Poäng", rulesPointsText: "10p bas + tidsbonus. Högre nivå ger mer poäng.",
    backToMenu: "Tillbaks till Menyn", loading: "Hittar en fossil...", error: "Något gick fel. Försök igen.",
    gameOver: "Spelet Slut!", gameOverText: "Dinosaurierna dog ut... och du fick slut på liv.",
    finalScore: "Slutpoäng", playAgain: "Spela Igen", leaderboardTitle: "Topplista", noScores: "Inga poäng än.",
    seconds: "SEKUNDER", correct: "Rätt svar!", wrong: "Fel svar.", timeout: "Tiden är ute!",
    nextQuestion: "Nästa fråga ➔", seeResults: "Se Resultat", language: "Språk"
  },
  en: {
    score: "Score", lives: "Lives", quit: "Quit", quitConfirmTitle: "Quit Game?",
    quitConfirmText: "Your current score will be saved to the leaderboard.", cancel: "Resume", confirm: "Quit",
    menuTitle: "DINO QUIZ", menuSubtitle: "How much do you know about the ancient giants?", selectDifficulty: "Select Difficulty",
    easy: "Easy", easyDesc: "Simple questions", medium: "Medium", mediumDesc: "Mixed", hard: "Hard", hardDesc: "Expert",
    howToPlay: "How to Play?", leaderboard: "Leaderboard", rulesTitle: "Rules & Scoring",
    rulesGoalTitle: "Goal", rulesGoalText: "Answer correctly to survive. Questions are endless.",
    rulesLivesTitle: "Lives & Time", rulesLivesText: "Start with 5 lives. -1 life for wrong answer or timeout (20s).",
    rulesControlsTitle: "Controls", rulesControlsText: "Click or use keys 1-4.",
    rulesPointsTitle: "Points", rulesPointsText: "10p base + time bonus. Harder difficulty = more points.",
    backToMenu: "Back to Menu", loading: "Digging for fossils...", error: "Something went wrong. Try again.",
    gameOver: "Game Over!", gameOverText: "The dinosaurs went extinct... and so did you.",
    finalScore: "Final Score", playAgain: "Play Again", leaderboardTitle: "Leaderboard", noScores: "No scores yet.",
    seconds: "SECONDS", correct: "Correct!", wrong: "Wrong Answer.", timeout: "Time's Up!",
    nextQuestion: "Next Question ➔", seeResults: "See Results", language: "Language"
  },
  es: {
    score: "Puntos", lives: "Vidas", quit: "Salir", quitConfirmTitle: "¿Salir del juego?",
    quitConfirmText: "Tu puntuación actual se guardará.", cancel: "Seguir", confirm: "Salir",
    menuTitle: "DINO QUIZ", menuSubtitle: "¿Cuánto sabes sobre los gigantes antiguos?", selectDifficulty: "Dificultad",
    easy: "Fácil", easyDesc: "Preguntas simples", medium: "Medio", mediumDesc: "Mezclado", hard: "Difícil", hardDesc: "Experto",
    howToPlay: "¿Cómo jugar?", leaderboard: "Clasificación", rulesTitle: "Reglas",
    rulesGoalTitle: "Objetivo", rulesGoalText: "Responde correctamente. El juego termina si pierdes todas las vidas.",
    rulesLivesTitle: "Vidas y Tiempo", rulesLivesText: "5 vidas. Pierdes una si fallas o se acaba el tiempo (20s).",
    rulesControlsTitle: "Controles", rulesControlsText: "Haz clic o usa 1-4.",
    rulesPointsTitle: "Puntos", rulesPointsText: "10p base + bono de tiempo.",
    backToMenu: "Volver al Menú", loading: "Buscando fósiles...", error: "Error. Inténtalo de nuevo.",
    gameOver: "¡Juego Terminado!", gameOverText: "Los dinosaurios se extinguieron... tú también.",
    finalScore: "Puntuación", playAgain: "Jugar de Nuevo", leaderboardTitle: "Clasificación", noScores: "Sin puntuaciones.",
    seconds: "SEGUNDOS", correct: "¡Correcto!", wrong: "Incorrecto.", timeout: "¡Tiempo agotado!",
    nextQuestion: "Siguiente ➔", seeResults: "Ver Resultados", language: "Idioma"
  },
  fr: {
    score: "Score", lives: "Vies", quit: "Quitter", quitConfirmTitle: "Quitter le jeu ?",
    quitConfirmText: "Votre score sera sauvegardé.", cancel: "Reprendre", confirm: "Quitter",
    menuTitle: "DINO QUIZ", menuSubtitle: "Connaissez-vous les géants antiques ?", selectDifficulty: "Difficulté",
    easy: "Facile", easyDesc: "Questions simples", medium: "Moyen", mediumDesc: "Mixte", hard: "Difficile", hardDesc: "Expert",
    howToPlay: "Comment jouer ?", leaderboard: "Classement", rulesTitle: "Règles",
    rulesGoalTitle: "But", rulesGoalText: "Répondez correctement pour survivre.",
    rulesLivesTitle: "Vies & Temps", rulesLivesText: "5 vies. -1 vie si erreur ou temps écoulé (20s).",
    rulesControlsTitle: "Contrôles", rulesControlsText: "Cliquez ou utilisez 1-4.",
    rulesPointsTitle: "Points", rulesPointsText: "10p base + bonus temps.",
    backToMenu: "Menu Principal", loading: "Recherche de fossiles...", error: "Erreur. Réessayez.",
    gameOver: "Jeu Terminé !", gameOverText: "Les dinosaures sont éteints... et vous aussi.",
    finalScore: "Score Final", playAgain: "Rejouer", leaderboardTitle: "Classement", noScores: "Aucun score.",
    seconds: "SECONDES", correct: "Correct !", wrong: "Faux.", timeout: "Temps écoulé !",
    nextQuestion: "Suivant ➔", seeResults: "Voir Résultats", language: "Langue"
  },
  de: {
    score: "Punkte", lives: "Leben", quit: "Beenden", quitConfirmTitle: "Spiel beenden?",
    quitConfirmText: "Dein Punktestand wird gespeichert.", cancel: "Weiter", confirm: "Beenden",
    menuTitle: "DINO QUIZ", menuSubtitle: "Wie gut kennst du die Urzeit-Giganten?", selectDifficulty: "Schwierigkeit",
    easy: "Leicht", easyDesc: "Einfach", medium: "Mittel", mediumDesc: "Gemischt", hard: "Schwer", hardDesc: "Experte",
    howToPlay: "Anleitung", leaderboard: "Bestenliste", rulesTitle: "Regeln",
    rulesGoalTitle: "Ziel", rulesGoalText: "Antworte richtig, um zu überleben.",
    rulesLivesTitle: "Leben & Zeit", rulesLivesText: "5 Leben. -1 bei Fehler oder Zeitablauf (20s).",
    rulesControlsTitle: "Steuerung", rulesControlsText: "Klicken oder Tasten 1-4.",
    rulesPointsTitle: "Punkte", rulesPointsText: "10p Basis + Zeitbonus.",
    backToMenu: "Hauptmenü", loading: "Grabe nach Fossilien...", error: "Fehler. Versuche es erneut.",
    gameOver: "Spiel Vorbei!", gameOverText: "Die Dinosaurier sind ausgestorben... du auch.",
    finalScore: "Endstand", playAgain: "Nochmal Spielen", leaderboardTitle: "Bestenliste", noScores: "Keine Einträge.",
    seconds: "SEKUNDEN", correct: "Richtig!", wrong: "Falsch.", timeout: "Zeit abgelaufen!",
    nextQuestion: "Nächste Frage ➔", seeResults: "Ergebnisse", language: "Sprache"
  },
  it: {
    score: "Punti", lives: "Vite", quit: "Esci", quitConfirmTitle: "Uscire?",
    quitConfirmText: "Il punteggio verrà salvato.", cancel: "Annulla", confirm: "Esci",
    menuTitle: "DINO QUIZ", menuSubtitle: "Quanto conosci i giganti preistorici?", selectDifficulty: "Difficoltà",
    easy: "Facile", easyDesc: "Semplice", medium: "Medio", mediumDesc: "Misto", hard: "Difficile", hardDesc: "Esperto",
    howToPlay: "Come giocare", leaderboard: "Classifica", rulesTitle: "Regole",
    rulesGoalTitle: "Obiettivo", rulesGoalText: "Rispondi correttamente per sopravvivere.",
    rulesLivesTitle: "Vite & Tempo", rulesLivesText: "5 vite. -1 per errore o tempo scaduto (20s).",
    rulesControlsTitle: "Controlli", rulesControlsText: "Clicca o usa 1-4.",
    rulesPointsTitle: "Punti", rulesPointsText: "10p base + bonus tempo.",
    backToMenu: "Menu", loading: "Scavando fossili...", error: "Errore. Riprova.",
    gameOver: "Game Over!", gameOverText: "I dinosauri si sono estinti... e anche tu.",
    finalScore: "Punteggio", playAgain: "Gioca ancora", leaderboardTitle: "Classifica", noScores: "Nessun punteggio.",
    seconds: "SECONDI", correct: "Corretto!", wrong: "Sbagliato.", timeout: "Tempo scaduto!",
    nextQuestion: "Prossima ➔", seeResults: "Risultati", language: "Lingua"
  },
  pt: {
    score: "Pontos", lives: "Vidas", quit: "Sair", quitConfirmTitle: "Sair do jogo?",
    quitConfirmText: "Sua pontuação será salva.", cancel: "Voltar", confirm: "Sair",
    menuTitle: "DINO QUIZ", menuSubtitle: "O quanto você sabe sobre dinossauros?", selectDifficulty: "Dificuldade",
    easy: "Fácil", easyDesc: "Simples", medium: "Médio", mediumDesc: "Misto", hard: "Difícil", hardDesc: "Expert",
    howToPlay: "Como jogar", leaderboard: "Ranking", rulesTitle: "Regras",
    rulesGoalTitle: "Objetivo", rulesGoalText: "Responda corretamente para sobreviver.",
    rulesLivesTitle: "Vidas & Tempo", rulesLivesText: "5 vidas. -1 por erro ou tempo (20s).",
    rulesControlsTitle: "Controles", rulesControlsText: "Clique ou use 1-4.",
    rulesPointsTitle: "Pontos", rulesPointsText: "10p base + bônus de tempo.",
    backToMenu: "Menu", loading: "Procurando fósseis...", error: "Erro. Tente novamente.",
    gameOver: "Fim de Jogo!", gameOverText: "Os dinossauros foram extintos... e você também.",
    finalScore: "Pontuação", playAgain: "Jogar Novamente", leaderboardTitle: "Ranking", noScores: "Sem pontuações.",
    seconds: "SEGUNDOS", correct: "Correto!", wrong: "Errado.", timeout: "Tempo Esgotado!",
    nextQuestion: "Próxima ➔", seeResults: "Ver Resultados", language: "Idioma"
  },
  // Defaulting other languages to English for UI labels if explicit translation missing, 
  // but prompts will still generate in target language.
  nl: { ...null as any }, pl: { ...null as any }, ru: { ...null as any }, ja: { ...null as any },
  zh: { ...null as any }, ko: { ...null as any }, ar: { ...null as any }, hi: { ...null as any }, tr: { ...null as any }
};

// Fill in defaults
['nl', 'pl', 'ru', 'ja', 'zh', 'ko', 'ar', 'hi', 'tr'].forEach(lang => {
  TRANSLATIONS[lang as Language] = TRANSLATIONS.en;
});


const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [leaderboard, setLeaderboard] = useState<ScoreEntry[]>([]);
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('easy');
  const [recentAnswers, setRecentAnswers] = useState<string[]>([]);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  
  // Language State
  const [language, setLanguage] = useState<Language>('sv');

  // Derived labels based on current language
  const T = TRANSLATIONS[language];
  
  const nextQuestionPromise = useRef<Promise<Question> | null>(null);

  // Timer State
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIMER_SECONDS);

  useEffect(() => {
    const saved = localStorage.getItem('dino_leaderboard');
    if (saved) {
      setLeaderboard(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    if (gameState === GameState.PLAYING && !loading && !showFeedback && currentQuestion && timeLeft > 0 && !showQuitConfirm) {
      const timerId = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timerId);
    } else if (timeLeft === 0 && !showFeedback && gameState === GameState.PLAYING && !showQuitConfirm) {
      handleTimeout();
    }
  }, [timeLeft, gameState, loading, showFeedback, currentQuestion, showQuitConfirm]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showQuitConfirm) return;

      if (gameState === GameState.PLAYING && currentQuestion && !showFeedback && !loading) {
        const key = e.key;
        const index = parseInt(key) - 1;
        
        if (index >= 0 && index < currentQuestion.options.length) {
          handleAnswer(currentQuestion.options[index]);
        }
      }
      if (gameState === GameState.PLAYING && showFeedback && e.key === 'Enter') {
        handleNextClick();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, currentQuestion, showFeedback, loading, lives, selectedDifficulty, recentAnswers, showQuitConfirm]);


  const saveScore = (newScore: number) => {
    const newEntry: ScoreEntry = {
      name: `Player ${new Date().toLocaleTimeString(language === 'sv' ? 'sv-SE' : 'en-US', { hour: '2-digit', minute: '2-digit' })}`,
      score: newScore,
      date: new Date().toISOString(),
      difficulty: selectedDifficulty
    };
    const updated = [...leaderboard, newEntry].sort((a, b) => b.score - a.score).slice(0, 10);
    setLeaderboard(updated);
    localStorage.setItem('dino_leaderboard', JSON.stringify(updated));
  };

  const startPreload = useCallback((difficulty: Difficulty, history: string[]) => {
    // Pass current language to service
    nextQuestionPromise.current = generateDinoQuestion(difficulty, language, history)
      .catch(e => {
        console.error("Background preload failed:", e);
        throw e;
      });
  }, [language]);

  const startGame = async (difficulty: Difficulty) => {
    setSelectedDifficulty(difficulty);
    setScore(0);
    setLives(MAX_LIVES);
    setGameState(GameState.PLAYING);
    setRecentAnswers([]); 
    setShowQuitConfirm(false);
    
    setLoading(true);
    try {
      // Pass language
      const firstQ = await generateDinoQuestion(difficulty, language, []);
      setCurrentQuestion(firstQ);
      
      const newHistory = [firstQ.correctAnswer];
      setRecentAnswers(newHistory);
      
      setSelectedAnswer(null);
      setShowFeedback(false);
      setTimeLeft(QUESTION_TIMER_SECONDS);
      
      startPreload(difficulty, newHistory);
      
    } catch (e) {
      console.error("Failed to start game", e);
    } finally {
      setLoading(false);
    }
  };

  const loadNextQuestion = async () => {
    setLoading(true);
    
    try {
      let nextQ: Question;

      if (nextQuestionPromise.current) {
        nextQ = await nextQuestionPromise.current;
      } else {
        nextQ = await generateDinoQuestion(selectedDifficulty, language, recentAnswers);
      }

      setCurrentQuestion(nextQ);
      setSelectedAnswer(null);
      setShowFeedback(false);
      setTimeLeft(QUESTION_TIMER_SECONDS);

      const updatedHistory = [...recentAnswers, nextQ.correctAnswer];
      if (updatedHistory.length > HISTORY_LIMIT) {
        updatedHistory.splice(0, updatedHistory.length - HISTORY_LIMIT);
      }
      setRecentAnswers(updatedHistory);

      startPreload(selectedDifficulty, updatedHistory);

    } catch (e) {
      console.error("Error loading next question", e);
      try {
        const retryQ = await generateDinoQuestion(selectedDifficulty, language, recentAnswers);
        setCurrentQuestion(retryQ);
        setSelectedAnswer(null);
        setShowFeedback(false);
        setTimeLeft(QUESTION_TIMER_SECONDS);
      } catch (retryError) {
        console.error("Retry failed", retryError);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTimeout = () => {
    if (showFeedback) return;
    playLossSound(); 
    setShowFeedback(true);
    setSelectedAnswer(null); 
    setLives(l => l - 1);
  };

  const handleAnswer = (answer: string) => {
    if (showFeedback || !currentQuestion) return;

    setSelectedAnswer(answer);
    setShowFeedback(true);

    const isCorrect = answer === currentQuestion.correctAnswer;
    
    if (isCorrect) {
      playWinSound();
      const timeBonus = Math.floor(timeLeft / 2);
      const difficultyMultiplier = selectedDifficulty === 'hard' ? 2 : selectedDifficulty === 'medium' ? 1.5 : 1;
      setScore(s => s + Math.floor((10 + timeBonus) * difficultyMultiplier)); 
    } else {
      playLossSound();
      setLives(l => l - 1);
    }
  };

  const handleNextClick = () => {
    if (lives <= 0) {
      setGameState(GameState.GAME_OVER);
      saveScore(score);
      nextQuestionPromise.current = null; 
    } else {
      loadNextQuestion();
    }
  };

  const requestQuit = () => {
    setShowQuitConfirm(true);
  };

  const confirmQuit = () => {
    setGameState(GameState.GAME_OVER);
    saveScore(score);
    nextQuestionPromise.current = null;
    setShowQuitConfirm(false);
  };

  const cancelQuit = () => {
    setShowQuitConfirm(false);
  };

  const languageOptions: {code: Language, label: string}[] = [
    { code: 'sv', label: '🇸🇪 Svenska' },
    { code: 'en', label: '🇬🇧 English' },
    { code: 'es', label: '🇪🇸 Español' },
    { code: 'de', label: '🇩🇪 Deutsch' },
    { code: 'fr', label: '🇫🇷 Français' },
    { code: 'it', label: '🇮🇹 Italiano' },
    { code: 'pt', label: '🇵🇹 Português' },
    { code: 'nl', label: '🇳🇱 Nederlands' },
    { code: 'pl', label: '🇵🇱 Polski' },
    { code: 'ru', label: '🇷🇺 Русский' },
    { code: 'ja', label: '🇯🇵 日本語' },
    { code: 'zh', label: '🇨🇳 中文' },
    { code: 'ko', label: '🇰🇷 한국어' },
    { code: 'ar', label: '🇸🇦 العربية' },
    { code: 'hi', label: '🇮🇳 हिन्दी' },
    { code: 'tr', label: '🇹🇷 Türkçe' },
  ];

  return (
    <div className="min-h-screen bg-dino-dark text-dino-light p-3 md:p-4 flex flex-col items-center font-sans">
      {/* Header */}
      <header className="w-full max-w-4xl flex justify-between items-center py-2 md:py-6 mb-4 md:mb-8 border-b border-dino-brown/50">
        <div 
          className="flex items-center gap-1 md:gap-2 cursor-pointer transition-transform hover:scale-105" 
          onClick={() => {
            if (gameState === GameState.PLAYING) {
              requestQuit();
            } else {
              setGameState(GameState.MENU);
            }
          }}
        >
           <span className="text-2xl md:text-4xl">🦖</span>
           <h1 className="text-base md:text-2xl font-bold text-dino-accent leading-tight">
             DinoQuiz <span className="hidden sm:inline">Master</span>
           </h1>
        </div>
        
        {gameState === GameState.PLAYING && (
          <div className="flex items-center gap-1 md:gap-4">
            <div className="flex flex-col items-end md:items-center mr-1">
              <span className="text-[8px] md:text-xs uppercase tracking-widest text-dino-light/60 block leading-none mb-0.5">{T.score}</span>
              <span className="text-lg md:text-2xl font-bold text-white leading-none">{score}</span>
            </div>
            
            <Lives current={lives} max={MAX_LIVES} />

            <button 
              onClick={requestQuit}
              className="bg-red-900/40 hover:bg-red-800 text-red-100 border border-red-500/30 rounded-lg px-2 py-1 md:px-4 md:py-2 text-[10px] md:text-sm font-bold transition-all ml-1 md:ml-2 whitespace-nowrap"
              title={T.quit}
            >
              {T.quit}
            </button>
          </div>
        )}
      </header>

      <main className="w-full max-w-4xl flex-1 flex flex-col justify-center relative">
        
        {/* Quit Confirmation Modal */}
        {showQuitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-[fadeIn_0.2s]">
             <div className="bg-dino-brown p-6 md:p-8 rounded-2xl shadow-2xl max-w-sm w-full border border-dino-light/20 text-center space-y-6 transform scale-100">
                <div className="text-4xl">🛑</div>
                <div>
                  <h3 className="text-2xl font-bold text-white mb-2">{T.quitConfirmTitle}</h3>
                  <p className="text-dino-light/80">{T.quitConfirmText}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" onClick={cancelQuit}>
                    {T.cancel}
                  </Button>
                  <Button variant="danger" onClick={confirmQuit}>
                    {T.confirm}
                  </Button>
                </div>
             </div>
          </div>
        )}

        {/* MENU STATE */}
        {gameState === GameState.MENU && (
          <div className="text-center space-y-6 md:space-y-8 animate-[fadeIn_0.5s]">
            <div className="mb-4 md:mb-8">
              <h1 className="text-4xl md:text-7xl font-black text-dino-accent mb-2 md:mb-4 tracking-tight drop-shadow-lg">
                {T.menuTitle}
              </h1>
              <p className="text-lg md:text-2xl text-dino-light/80 px-4">
                {T.menuSubtitle}
              </p>
            </div>
            
            {/* Language Selector */}
            <div className="max-w-[280px] mx-auto mb-4">
              <div className="relative">
                <select 
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  className="w-full bg-dino-dark text-dino-light border-2 border-dino-brown rounded-lg py-2 pl-3 pr-8 appearance-none cursor-pointer hover:border-dino-accent transition-colors focus:outline-none focus:border-dino-accent"
                >
                  {languageOptions.map((opt) => (
                    <option key={opt.code} value={opt.code}>{opt.label}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-dino-light">
                  <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                </div>
              </div>
            </div>

            <div className="max-w-md mx-auto space-y-4 md:space-y-6 w-full">
              <div className="space-y-3 md:space-y-4">
                <h3 className="text-dino-light/60 uppercase tracking-widest text-xs md:text-sm font-bold">{T.selectDifficulty}</h3>
                <div className="grid grid-cols-1 gap-3 px-2">
                  <Button 
                    variant="secondary" 
                    onClick={() => startGame('easy')} 
                    fullWidth 
                    className="text-base md:text-lg py-3 md:py-4 flex justify-between items-center px-4 md:px-6"
                  >
                    <span>🟢 {T.easy}</span>
                    <span className="text-xs md:text-sm opacity-70 font-normal">{T.easyDesc}</span>
                  </Button>
                  
                  <Button 
                    variant="primary" 
                    onClick={() => startGame('medium')} 
                    fullWidth 
                    className="text-base md:text-lg py-3 md:py-4 flex justify-between items-center px-4 md:px-6"
                  >
                    <span>🟡 {T.medium}</span>
                    <span className="text-xs md:text-sm opacity-70 font-normal">{T.mediumDesc}</span>
                  </Button>
                  
                  <Button 
                    variant="danger" 
                    onClick={() => startGame('hard')} 
                    fullWidth 
                    className="text-base md:text-lg py-3 md:py-4 flex justify-between items-center px-4 md:px-6"
                  >
                    <span>🔴 {T.hard}</span>
                    <span className="text-xs md:text-sm opacity-70 font-normal">{T.hardDesc}</span>
                  </Button>
                </div>
              </div>

              <div className="pt-4 border-t border-dino-light/10 px-2 flex flex-col gap-3">
                 <Button variant="outline" onClick={() => setGameState(GameState.RULES)} fullWidth>
                  ❓ {T.howToPlay}
                </Button>
                <Button variant="outline" onClick={() => setGameState(GameState.LEADERBOARD)} fullWidth>
                  🏆 {T.leaderboard}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* RULES STATE */}
        {gameState === GameState.RULES && (
          <div className="max-w-2xl mx-auto w-full animate-[fadeIn_0.5s] p-2">
            <div className="bg-dino-brown/40 p-6 md:p-8 rounded-2xl border border-dino-brown shadow-xl space-y-6">
              <h2 className="text-2xl md:text-3xl font-bold text-dino-accent text-center mb-4">{T.rulesTitle}</h2>
              
              <div className="space-y-4 text-dino-light/90">
                <div className="flex gap-4 items-start">
                  <span className="text-2xl">🎮</span>
                  <div>
                    <h3 className="font-bold text-white mb-1">{T.rulesGoalTitle}</h3>
                    <p className="text-sm md:text-base">{T.rulesGoalText}</p>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <span className="text-2xl">❤️</span>
                  <div>
                    <h3 className="font-bold text-white mb-1">{T.rulesLivesTitle}</h3>
                    <p className="text-sm md:text-base">{T.rulesLivesText}</p>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <span className="text-2xl">⌨️</span>
                  <div>
                    <h3 className="font-bold text-white mb-1">{T.rulesControlsTitle}</h3>
                    <p className="text-sm md:text-base">{T.rulesControlsText}</p>
                  </div>
                </div>
              </div>

              <div className="bg-black/20 p-4 rounded-xl mt-6">
                <h3 className="font-bold text-dino-accent mb-3 text-center uppercase tracking-widest text-sm">{T.rulesPointsTitle}</h3>
                <div className="grid grid-cols-3 gap-2 text-center text-sm mb-4">
                  <div className="bg-dino-green/20 p-2 rounded">
                    <div className="font-bold text-white">{T.easy}</div>
                    <div className="text-xs opacity-70">x1</div>
                  </div>
                  <div className="bg-dino-accent/20 p-2 rounded">
                    <div className="font-bold text-white">{T.medium}</div>
                    <div className="text-xs opacity-70">x1.5</div>
                  </div>
                  <div className="bg-red-500/20 p-2 rounded">
                    <div className="font-bold text-white">{T.hard}</div>
                    <div className="text-xs opacity-70">x2</div>
                  </div>
                </div>
                <div className="text-xs md:text-sm text-center opacity-80 italic">
                  "{T.rulesPointsText}"
                </div>
              </div>

              <Button variant="outline" onClick={() => setGameState(GameState.MENU)} fullWidth className="mt-4">
                {T.backToMenu}
              </Button>
            </div>
          </div>
        )}

        {/* PLAYING STATE */}
        {gameState === GameState.PLAYING && (
          <>
            {loading ? (
              <div className="flex flex-col items-center justify-center space-y-4 min-h-[50vh]">
                <div className="w-12 h-12 md:w-16 md:h-16 border-4 border-dino-accent border-t-transparent rounded-full animate-spin"></div>
                <p className="text-dino-accent font-bold animate-pulse text-sm md:text-base">
                  {T.loading}
                </p>
              </div>
            ) : currentQuestion ? (
              <QuizCard 
                question={currentQuestion}
                onAnswer={handleAnswer}
                onNext={handleNextClick}
                disabled={showFeedback}
                selectedAnswer={selectedAnswer}
                showFeedback={showFeedback}
                timeLeft={timeLeft}
                maxTime={QUESTION_TIMER_SECONDS}
                isGameOverNext={lives <= 0}
                uiLabels={T}
              />
            ) : (
              <div className="text-center text-red-400">{T.error}</div>
            )}
          </>
        )}

        {/* GAME OVER STATE */}
        {gameState === GameState.GAME_OVER && (
          <div className="text-center space-y-6 md:space-y-8 animate-[fadeIn_0.5s]">
             <div className="mb-4 md:mb-8 relative">
               <span className="text-6xl md:text-8xl block mb-4 animate-bounce-short">☄️</span>
               <h2 className="text-3xl md:text-5xl font-black text-red-500 mb-2">{T.gameOver}</h2>
               <p className="text-base md:text-xl">{T.gameOverText}</p>
             </div>

             <div className="bg-dino-brown/30 p-6 md:p-8 rounded-2xl max-w-md mx-auto border border-dino-brown mx-4">
                <p className="text-xs md:text-sm uppercase tracking-widest text-dino-light/60 mb-2">{T.finalScore} ({selectedDifficulty === 'hard' ? T.hard : selectedDifficulty === 'medium' ? T.medium : T.easy})</p>
                <div className="text-5xl md:text-6xl font-bold text-white mb-6">{score}</div>
                <div className="space-y-3">
                  <Button onClick={() => setGameState(GameState.MENU)} fullWidth>{T.playAgain}</Button>
                </div>
             </div>
          </div>
        )}

        {/* LEADERBOARD STATE */}
        {gameState === GameState.LEADERBOARD && (
          <div className="max-w-md mx-auto w-full animate-[fadeIn_0.5s]">
            <h2 className="text-2xl md:text-3xl font-bold text-dino-accent mb-6 md:mb-8 text-center">{T.leaderboardTitle}</h2>
            
            <div className="bg-dino-brown rounded-xl overflow-hidden shadow-2xl border border-dino-light/10 mx-2">
              {leaderboard.length === 0 ? (
                <div className="p-8 text-center text-dino-light/50">{T.noScores}</div>
              ) : (
                <div className="divide-y divide-dino-dark/30">
                  {leaderboard.map((entry, index) => (
                    <div key={index} className="flex items-center justify-between p-3 md:p-4 hover:bg-dino-dark/10 transition-colors">
                       <div className="flex items-center gap-3 md:gap-4 overflow-hidden">
                         <span className={`w-6 h-6 md:w-8 md:h-8 flex-shrink-0 flex items-center justify-center rounded-full text-xs md:text-sm font-bold ${
                           index === 0 ? 'bg-yellow-500 text-black' :
                           index === 1 ? 'bg-gray-400 text-black' :
                           index === 2 ? 'bg-orange-700 text-white' :
                           'bg-dino-dark text-dino-light'
                         }`}>
                           {index + 1}
                         </span>
                         <div className="flex flex-col text-left overflow-hidden">
                           <span className="font-medium truncate max-w-[120px] sm:max-w-xs">{entry.name}</span>
                           {entry.difficulty && (
                             <span className="text-[10px] md:text-xs text-dino-light/50 uppercase">
                               {entry.difficulty === 'hard' ? 'Hard' : entry.difficulty === 'medium' ? 'Medium' : 'Easy'}
                             </span>
                           )}
                         </div>
                       </div>
                       <span className="font-bold text-dino-accent whitespace-nowrap ml-2">{entry.score} p</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8 text-center px-4">
              <Button variant="outline" onClick={() => setGameState(GameState.MENU)} fullWidth>
                {T.backToMenu}
              </Button>
            </div>
          </div>
        )}

      </main>
      
      <footer className="w-full py-4 md:py-6 text-center text-dino-light/30 text-xs md:text-sm mt-auto">
        <p>© 2024 DinoQuiz Master. Powered by Gemini.</p>
      </footer>
    </div>
  );
};

export default App;