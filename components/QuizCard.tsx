import React, { useState, useEffect, useRef } from 'react';
import { Question, UILabels } from '../types';
import { Button } from './Button';
import { preloadSpeech, playAudioBuffer, stopAudio } from '../services/geminiService';

interface QuizCardProps {
  question: Question;
  onAnswer: (answer: string) => void;
  onNext: () => void;
  disabled: boolean;
  selectedAnswer: string | null;
  showFeedback: boolean;
  timeLeft: number;
  maxTime: number;
  isGameOverNext: boolean;
  uiLabels: UILabels; // Received translations
}

export const QuizCard: React.FC<QuizCardProps> = ({ 
  question, 
  onAnswer, 
  onNext,
  disabled, 
  selectedAnswer,
  showFeedback,
  timeLeft,
  maxTime,
  isGameOverNext,
  uiLabels
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isAudioReady, setIsAudioReady] = useState(false);
  const audioBufferRef = useRef<AudioBuffer | null>(null);

  // Preload audio as soon as the question changes
  useEffect(() => {
    let isMounted = true;
    setIsAudioReady(false);
    audioBufferRef.current = null;
    setIsPlayingAudio(false);
    
    // Ensure any previous audio is stopped when a new card loads
    stopAudio();

    const loadAudio = async () => {
      // Use localized text for speech
      const textToSpeak = `${selectedAnswer === question.correctAnswer ? uiLabels.correct : uiLabels.wrong}. ${uiLabels.correct} ${question.correctAnswer}. ${question.explanation}`;
      try {
        const buffer = await preloadSpeech(textToSpeak);
        if (isMounted) {
          audioBufferRef.current = buffer;
          setIsAudioReady(true);
        }
      } catch (e) {
        console.error("Failed to preload audio", e);
      }
    };

    // Only preload if we haven't answered yet, but actually we need the text *after* answer.
    // Optimization: We can try to guess or just load when feedback is shown, 
    // but preloading the explanation part is hard before knowing if it's correct/wrong context.
    // Simplified: Let's preload just the explanation + "Correct answer is X". 
    // The "Correct/Wrong" prefix can be skipped or added dynamically if we accept slight latency.
    
    // Better strategy for this specific flow:
    // Generate speech for: "The correct answer is [Answer]. [Explanation]"
    // This is neutral and works for both win/loss states.
    const neutralText = `${question.correctAnswer}. ${question.explanation}`;
    
    preloadSpeech(neutralText).then(buffer => {
       if(isMounted) {
         audioBufferRef.current = buffer;
         setIsAudioReady(true);
       }
    }).catch(e => console.error(e));

    return () => {
      isMounted = false;
      stopAudio(); // Clean up audio if component unmounts
    };
  }, [question, uiLabels]);

  // Calculate progress percentage
  const timePercentage = (timeLeft / maxTime) * 100;
  
  // Determine color based on time left
  let timerColor = 'bg-dino-green';
  if (timePercentage < 60) timerColor = 'bg-yellow-500';
  if (timePercentage < 30) timerColor = 'bg-red-600';

  const handleSpeak = async () => {
    if (isPlayingAudio) return;

    if (audioBufferRef.current) {
      setIsPlayingAudio(true);
      await playAudioBuffer(audioBufferRef.current, () => {
        setIsPlayingAudio(false);
      });
    } else {
      setIsPlayingAudio(true); 
      const textToSpeak = `${question.correctAnswer}. ${question.explanation}`;
      try {
        const buffer = await preloadSpeech(textToSpeak);
        audioBufferRef.current = buffer;
        await playAudioBuffer(buffer, () => {
           setIsPlayingAudio(false);
        });
      } catch (e) {
        setIsPlayingAudio(false);
      }
    }
  };

  const handleNextClick = () => {
    stopAudio(); 
    setIsPlayingAudio(false);
    onNext();
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4 md:space-y-6 animate-[fadeIn_0.5s_ease-out]">
      
      {/* Timer Bar */}
      <div className="w-full bg-dino-dark/50 h-3 md:h-4 rounded-full overflow-hidden border border-dino-brown relative shadow-inner">
        <div 
          className={`h-full transition-all duration-1000 ease-linear ${timerColor}`}
          style={{ width: `${timePercentage}%` }}
        />
        <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center text-[10px] font-bold tracking-widest text-white/80 shadow-sm">
          {timeLeft} {uiLabels.seconds}
        </div>
      </div>

      <div className="bg-dino-brown p-4 md:p-6 rounded-2xl shadow-xl border-2 border-dino-light/20 relative overflow-hidden">
         {/* Decorative fossil background effect */}
         <div className="absolute top-0 right-0 opacity-5 pointer-events-none transform translate-x-10 -translate-y-10">
           <svg width="200" height="200" viewBox="0 0 100 100" fill="currentColor">
             <path d="M50 0 L100 100 L0 100 Z" />
           </svg>
         </div>

        <div className="relative z-10">
          <div className="flex justify-between items-start mb-3 md:mb-4">
            <span className="inline-block px-3 py-1 text-[10px] md:text-xs font-bold tracking-wider uppercase bg-dino-dark rounded-full text-dino-accent">
              {question.difficulty === 'hard' ? uiLabels.hard : question.difficulty === 'medium' ? uiLabels.medium : uiLabels.easy}
            </span>
          </div>

          {/* Image Display */}
          {question.imageUrl && (
            <div className={`mb-4 md:mb-6 w-full aspect-video rounded-xl overflow-hidden bg-dino-dark/30 border-2 md:border-4 border-dino-dark/20 shadow-inner items-center justify-center relative ${showFeedback ? 'hidden md:flex' : 'flex'}`}>
              <img 
                src={question.imageUrl} 
                alt="Dinosaur" 
                className="w-full h-full object-contain p-2 md:p-4 hover:scale-105 transition-transform duration-500"
              />
            </div>
          )}

          <h2 className="text-xl md:text-3xl font-bold text-white mb-4 md:mb-6 leading-tight">
            {question.questionText}
          </h2>

          {/* INTEGRATED FEEDBACK SECTION */}
          {showFeedback && (
            <div className={`mb-6 p-4 rounded-xl border-2 animate-[slideUp_0.3s_ease-out] shadow-lg ${
              (selectedAnswer === question.correctAnswer || (selectedAnswer === null && showFeedback)) && selectedAnswer !== null
                ? 'bg-dino-green/20 border-dino-green text-green-100' 
                : 'bg-red-900/20 border-red-800 text-red-100'
            }`}>
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-2 md:gap-3">
                      <span className="text-2xl md:text-3xl">{selectedAnswer === question.correctAnswer ? '🦖' : '☄️'}</span>
                      <span className="font-bold text-lg md:text-xl">
                        {selectedAnswer === null 
                          ? uiLabels.timeout 
                          : selectedAnswer === question.correctAnswer 
                            ? uiLabels.correct 
                            : uiLabels.wrong}
                      </span>
                   </div>
                   <button 
                      onClick={handleSpeak}
                      disabled={isPlayingAudio}
                      className={`p-2 rounded-full transition-all duration-300 ${
                        isPlayingAudio 
                          ? 'bg-dino-accent text-dino-dark scale-110' 
                          : isAudioReady 
                            ? 'bg-white/20 hover:bg-white/30 text-white' 
                            : 'bg-white/10 opacity-50'
                      }`}
                      title="Speak"
                    >
                      {isPlayingAudio ? '🔊' : isAudioReady ? '🔈' : '⏳'}
                    </button>
                </div>
                
                <p className="text-sm md:text-base opacity-90 leading-relaxed border-t border-white/10 pt-2">
                  {question.explanation}
                </p>

                <Button onClick={handleNextClick} variant="primary" fullWidth className="mt-2 animate-bounce-short shadow-xl">
                  {isGameOverNext ? uiLabels.seeResults : uiLabels.nextQuestion}
                </Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            {question.options.map((option, idx) => {
              let variant: 'outline' | 'primary' | 'danger' | 'secondary' = 'outline';
              
              if (showFeedback) {
                if (option === question.correctAnswer) {
                  variant = 'secondary';
                } else if (option === selectedAnswer) {
                  variant = 'danger';
                } else {
                  variant = 'outline';
                }
              } else if (selectedAnswer === option) {
                variant = 'primary';
              }

              const opacityClass = showFeedback && option !== question.correctAnswer && option !== selectedAnswer ? 'opacity-40 scale-95 grayscale' : 'opacity-100';

              return (
                <Button
                  key={idx}
                  variant={variant}
                  onClick={() => onAnswer(option)}
                  disabled={disabled}
                  fullWidth
                  className={`text-left justify-start h-full min-h-[60px] md:min-h-[80px] py-3 px-4 md:py-4 md:px-6 text-sm sm:text-base md:text-xl font-medium md:font-bold whitespace-normal leading-tight flex items-center transition-all duration-300 ${opacityClass}`}
                >
                  {option}
                </Button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};