import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause } from 'lucide-react';

export function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);
  
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);
  
  useEffect(() => {
    if (delay !== null) {
      const id = setInterval(() => savedCallback.current(), delay);
      return () => clearInterval(id);
    }
  }, [delay]);
}

const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 15 },
  { x: 10, y: 16 },
  { x: 10, y: 17 }
];
const INITIAL_DIR = { x: 0, y: -1 };

type SpeedLevel = 'SLOW' | 'MEDIUM' | 'FAST';

interface SnakeGameProps {
  speedLevel: SpeedLevel;
  onScore: (score: number) => void;
}

const getSpeedMs = (level: SpeedLevel) => {
  switch (level) {
    case 'SLOW': return 200;
    case 'MEDIUM': return 120;
    case 'FAST': return 60;
    default: return 150;
  }
};

const playSound = (type: 'success' | 'error' | 'win') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.15);
      gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.15);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.2);
      gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.2);
    } else if (type === 'win') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(554, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(659, ctx.currentTime + 0.2);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.3);
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.5);
    }
  } catch(e) {
    console.error(e);
  }
};

const QUIZ_QUESTIONS = [
  { hint: 'A _ P L E', answer: 'APPLE', emoji: '🍎', color: 'from-red-400 to-rose-500' },
  { hint: 'B A N _ N A', answer: 'BANANA', emoji: '🍌', color: 'from-yellow-400 to-amber-500' },
  { hint: 'O R A _ G E', answer: 'ORANGE', emoji: '🍊', color: 'from-orange-400 to-amber-500' },
  { hint: 'M A N _ O', answer: 'MANGO', emoji: '🥭', color: 'from-amber-400 to-orange-500' },
  { hint: 'P I N E _ P P L E', answer: 'PINEAPPLE', emoji: '🍍', color: 'from-yellow-300 to-yellow-500' },
];

const generateFood = (snake: {x: number, y: number}[]) => {
  let x = 0, y = 0, valid = false;
  while(!valid) {
    x = Math.floor(Math.random() * GRID_SIZE);
    y = Math.floor(Math.random() * GRID_SIZE);
    valid = !snake.some(s => s.x === x && s.y === y);
  }
  return {x, y};
};

export default function SnakeGame({ speedLevel, onScore }: SnakeGameProps) {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 10, y: 5 });
  const [timeBomb, setTimeBomb] = useState<{x: number, y: number} | null>(null);
  const [timeBombLeft, setTimeBombLeft] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [isPendingStart, setIsPendingStart] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  // Quiz states
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizInput, setQuizInput] = useState('');
  const [quizFeedback, setQuizFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [quizUsed, setQuizUsed] = useState(false);
  const [quizWin, setQuizWin] = useState(false);
  const [invincibleTicks, setInvincibleTicks] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const dirRef = useRef(INITIAL_DIR);
  const lastDirRef = useRef(INITIAL_DIR);
  const scoreRef = useRef(0);
  const foodsEatenRef = useRef(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (['Escape', 'p', 'P'].includes(e.key) && !isPendingStart && !gameOver && !showQuiz) {
        setIsPaused(p => !p);
        return;
      }

      if (showQuiz) return;

      if (isPendingStart || gameOver) {
        return;
      }

      if (isPaused) {
        return;
      }

      switch(e.key.toLowerCase()) {
        case 'arrowup':
        case 'w':
          if (lastDirRef.current.y !== 1) dirRef.current = { x: 0, y: -1 };
          break;
        case 'arrowdown':
        case 's':
          if (lastDirRef.current.y !== -1) dirRef.current = { x: 0, y: 1 };
          break;
        case 'arrowleft':
        case 'a':
          if (lastDirRef.current.x !== 1) dirRef.current = { x: -1, y: 0 };
          break;
        case 'arrowright':
        case 'd':
          if (lastDirRef.current.x !== -1) dirRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPendingStart, gameOver, isPaused]);

  const startGame = () => {
    setSnake(INITIAL_SNAKE);
    scoreRef.current = 0;
    foodsEatenRef.current = 0;
    onScore(0);
    dirRef.current = INITIAL_DIR;
    lastDirRef.current = INITIAL_DIR;
    setGameOver(false);
    setIsPendingStart(false);
    setIsPaused(false);
    setFood(generateFood(INITIAL_SNAKE));
    setTimeBomb(null);
    setTimeBombLeft(null);
    setShowQuiz(false);
    setQuizUsed(false);
    setQuizIndex(0);
    setQuizInput('');
    setQuizFeedback('none');
    setQuizWin(false);
    setInvincibleTicks(0);
  };

  const handleStartQuiz = () => {
    setShowQuiz(true);
    setQuizIndex(0);
    setQuizInput('');
    setQuizFeedback('none');
    setQuizWin(false);
  };

  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quizFeedback !== 'none') return;

    const currentQ = QUIZ_QUESTIONS[quizIndex];
    if (quizInput.toUpperCase().trim() === currentQ.answer) {
        setQuizFeedback('correct');
        playSound('success');
        setTimeout(() => {
            if (quizIndex === QUIZ_QUESTIONS.length - 1) {
                setQuizWin(true);
                playSound('win');
                setTimeout(() => {
                    setQuizUsed(true);
                    setShowQuiz(false);
                    setGameOver(false);
                    setIsPaused(true);
                    setQuizWin(false);
                    setInvincibleTicks(25); // Gives player 25 ticks of invincibility to untangle themselves safely
                }, 2500);
            } else {
                setQuizIndex(prev => prev + 1);
                setQuizInput('');
                setQuizFeedback('none');
                setTimeout(() => {
                  if (inputRef.current) inputRef.current.focus();
                }, 50);
            }
        }, 1000);
    } else {
        setQuizFeedback('wrong');
        playSound('error');
        setTimeout(() => {
            setShowQuiz(false);
            startGame();
        }, 2000);
    }
  };

  const gameTick = useCallback(() => {
    if (gameOver || isPendingStart || isPaused) return;

    lastDirRef.current = dirRef.current;
    
    const head = snake[0];
    let newX = head.x + dirRef.current.x;
    let newY = head.y + dirRef.current.y;

    // Wall collision wrap (allow moving through walls)
    if (newX < 0) newX = GRID_SIZE - 1;
    else if (newX >= GRID_SIZE) newX = 0;
    
    if (newY < 0) newY = GRID_SIZE - 1;
    else if (newY >= GRID_SIZE) newY = 0;

    const newHead = { x: newX, y: newY };

    // Self collision
    if (invincibleTicks === 0 && snake.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
      setGameOver(true);
      return;
    }

    if (invincibleTicks > 0) {
      setInvincibleTicks(prev => prev - 1);
    }

    const newSnake = [newHead, ...snake];

    // Check collision with food or bomb
    let ateFood = false;
    let ateBomb = false;
    let nextBomb = timeBomb;

    if (newHead.x === food.x && newHead.y === food.y) {
      scoreRef.current += 10;
      foodsEatenRef.current += 1;
      ateFood = true;

      if (foodsEatenRef.current > 0 && foodsEatenRef.current % 5 === 0) {
        nextBomb = generateFood([...newSnake]);
        setTimeBomb(nextBomb);
        setTimeBombLeft(10);
      }

      const occupied = [...newSnake];
      if (nextBomb) occupied.push(nextBomb);
      setFood(generateFood(occupied));
    } else if (timeBomb && newHead.x === timeBomb.x && newHead.y === timeBomb.y) {
      scoreRef.current += 50;
      ateBomb = true;
      setTimeBomb(null);
      setTimeBombLeft(null);
      nextBomb = null;
    }

    if (ateFood || ateBomb) {
      onScore(scoreRef.current);
    } else {
      newSnake.pop(); // Remove tail if no food eaten
    }

    setSnake(newSnake);
  }, [snake, food, timeBomb, gameOver, isPendingStart, isPaused, onScore]);

  useInterval(gameTick, (gameOver || isPendingStart || isPaused) ? null : getSpeedMs(speedLevel));

  useInterval(() => {
    setTimeBombLeft(prev => {
      if (prev !== null && prev <= 1) {
        setTimeBomb(null);
        return null;
      }
      return prev !== null ? prev - 1 : null;
    });
  }, (gameOver || isPendingStart || isPaused || timeBombLeft === null) ? null : 1000);

  // Generate grid cells
  const cells = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const isFood = (food.x === x && food.y === y) && !isPendingStart;
      const isBomb = (timeBomb && timeBomb.x === x && timeBomb.y === y) && !isPendingStart;
      const isHead = snake[0].x === x && snake[0].y === y;
      const isBody = !isHead && snake.some(s => s.x === x && s.y === y);

      let cellClasses = 'w-full h-full transition-colors duration-[50ms] ';
      let cellContent = null;
      
      if (isHead) {
        if (invincibleTicks > 0) {
          cellClasses += 'bg-white rounded-[4px] shadow-[0_0_25px_#fff,0_0_35px_#fff] z-30 relative scale-125 animate-pulse';
        } else {
          cellClasses += 'bg-pink-300 rounded-[4px] shadow-[0_0_20px_#fbcfe8,0_0_30px_#f9a8d4] z-20 relative scale-110';
        }
        
        let rotation = 'rotate-0';
        if (dirRef.current.y === 1) rotation = 'rotate-180';
        else if (dirRef.current.x === 1) rotation = 'rotate-90';
        else if (dirRef.current.x === -1) rotation = '-rotate-90';

        cellContent = (
          <div className={`absolute inset-0 flex flex-col items-center justify-start ${rotation} transition-transform duration-[50ms]`}>
            {/* Eyes */}
            <div className="flex justify-between w-full px-[15%] pt-[15%]">
              <div className="w-[30%] aspect-square bg-white rounded-full flex items-center justify-center shadow-sm">
                <div className="w-[50%] aspect-square bg-black rounded-full translate-y-[-10%] translate-x-[10%]">
                   <div className="w-[40%] aspect-square bg-white rounded-full translate-x-[10%] translate-y-[10%]"></div>
                </div>
              </div>
              <div className="w-[30%] aspect-square bg-white rounded-full flex items-center justify-center shadow-sm">
                <div className="w-[50%] aspect-square bg-black rounded-full translate-y-[-10%] translate-x-[10%]">
                   <div className="w-[40%] aspect-square bg-white rounded-full translate-x-[10%] translate-y-[10%]"></div>
                </div>
              </div>
            </div>
            {/* Blush */}
            <div className="flex justify-between w-full px-[10%] mt-[5%]">
              <div className="w-[25%] aspect-square bg-rose-500/60 rounded-full blur-[1px]"></div>
              <div className="w-[25%] aspect-square bg-rose-500/60 rounded-full blur-[1px]"></div>
            </div>
          </div>
        );
      } else if (isBody) {
        if (invincibleTicks > 0) {
           cellClasses += 'bg-pink-200/90 rounded-[4px] shadow-[0_0_15px_rgba(255,255,255,0.6)] animate-pulse opacity-60';
        } else {
           cellClasses += 'bg-pink-400/90 rounded-[4px] shadow-[0_0_15px_rgba(236,72,153,0.8),0_0_25px_rgba(244,114,182,0.6)]';
        }
      } else if (isFood) {
        cellClasses += 'bg-cyan-400 rounded-full shadow-[0_0_15px_rgba(34,211,238,0.8)] animate-bounce';
      } else if (isBomb) {
        cellClasses += 'bg-cyan-400 rounded-full shadow-[0_0_20px_rgba(34,211,238,1)] animate-[pulse_0.4s_ease-in-out_infinite] flex items-center justify-center select-none overflow-visible relative z-30 scale-[1.7]';
        cellContent = <span className="text-[8px] font-black text-slate-900 drop-shadow-[0_0_4px_rgba(255,255,255,0.5)]">{timeBombLeft}</span>;
      } else {
        cellClasses += 'bg-white/[0.03] rounded-[4px]';
      }

      cells.push(
        <div key={`${x}-${y}`} className={cellClasses}>
          {cellContent}
        </div>
      );
    }
  }

  return (
    <div className="relative w-full h-full flex items-center justify-center p-8">
      {/* Game Board Container */}
      <div 
        className="relative bg-slate-950/80 backdrop-blur-xl border border-pink-400/50 shadow-[0_0_40px_rgba(236,72,153,0.4),inset_0_0_40px_rgba(236,72,153,0.2)] hover:shadow-[0_0_70px_rgba(236,72,153,0.6),inset_0_0_60px_rgba(236,72,153,0.3)] transition-shadow duration-1000 w-full max-w-[550px] aspect-square flex items-center justify-center rounded-3xl overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-pink-500/0 via-pink-400/10 to-pink-500/0 pointer-events-none animate-[pulse_0.4s_ease-in-out_infinite]" />
        {/* Heart Pattern Background */}
        <div 
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{ 
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 33.5l-1.35-1.23C13.4 27.56 10 24.49 10 20.5 10 17.42 12.42 15 15.5 15c1.74 0 3.41.81 4.5 2.09C21.09 15.81 22.76 15 24.5 15 27.58 15 30 17.42 30 20.5c0 3.99-3.4 7.06-8.65 11.77L20 33.5z' fill='%23ec4899' fill-opacity='1' fill-rule='evenodd'/%3E%3C/svg%3E")`,
            backgroundSize: '40px 40px'
          }}
        />

        {/* Pause Button */}
        {!isPendingStart && !gameOver && (
          <button 
            onClick={() => setIsPaused(p => !p)}
            className="absolute top-4 right-4 z-30 w-10 h-10 bg-slate-800/90 backdrop-blur-md border border-pink-500/40 rounded-full flex items-center justify-center text-pink-400 shadow-[0_0_15px_rgba(236,72,153,0.3)] hover:scale-110 active:scale-95 transition-transform"
          >
            {isPaused ? <Play size={18} className="ml-0.5" fill="currentColor"/> : <Pause size={18} fill="currentColor"/>}
          </button>
        )}

        <div 
          className="grid z-10 w-full h-full p-4 md:p-6"
          style={{
            gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
            gap: '2px'
          }}
        >
          {cells}
        </div>

        {/* Status Overlay */}
        {(isPendingStart || gameOver || isPaused || showQuiz) && (
           <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-sm px-4 md:px-8 text-center transition-all">
              {showQuiz ? (
                <div className={`bg-slate-900/90 p-8 rounded-[2rem] border ${quizFeedback === 'correct' ? 'border-green-500 shadow-[0_0_40px_rgba(34,197,94,0.4)]' : quizFeedback === 'wrong' ? 'border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.4)] animate-[shake_0.5s_cubic-bezier(.36,.07,.19,.97)_both]' : 'border-cyan-400/50 shadow-[0_10px_40px_rgba(0,0,0,0.6),0_0_20px_rgba(34,211,238,0.2)]'} flex flex-col items-center w-full max-w-md bg-cover overflow-hidden relative transition-colors duration-300`}>
                  
                  {quizWin ? (
                     <div className="flex flex-col items-center animate-[bounce_1s_infinite]">
                        <span className="text-[6rem] mb-4 drop-shadow-2xl">🎉</span>
                        <h2 className="text-3xl font-black text-green-400 tracking-wider drop-shadow-md">AMAZING!</h2>
                        <p className="text-lg text-green-200 mt-2 font-bold drop-shadow-sm">Resuming game...</p>
                     </div>
                  ) : (
                    <>
                      <div className="absolute top-4 left-6 text-xs font-bold text-slate-400 uppercase tracking-widest text-left">
                        Question {quizIndex + 1} of {QUIZ_QUESTIONS.length}
                      </div>

                      <div className="mt-6 flex flex-col items-center relative z-10 w-full transition-all">
                         <div className={`w-36 h-36 flex items-center justify-center rounded-3xl bg-gradient-to-br ${QUIZ_QUESTIONS[quizIndex].color} shadow-xl mb-6 shadow-black/40`}>
                            <span className="text-[5rem] translate-y-1 filter drop-shadow-md">{QUIZ_QUESTIONS[quizIndex].emoji}</span>
                         </div>
                         
                         <h3 className="text-3xl font-mono font-black text-white tracking-[0.2em] mb-8 drop-shadow-[0_0_10px_rgba(255,255,255,0.4)]">
                            {QUIZ_QUESTIONS[quizIndex].hint}
                         </h3>

                         <form onSubmit={handleQuizSubmit} className="w-full flex max-w-[280px]">
                            <input
                               ref={inputRef}
                               type="text"
                               value={quizInput}
                               onChange={(e) => setQuizInput(e.target.value.toUpperCase())}
                               disabled={quizFeedback !== 'none'}
                               className={`flex-1 min-w-0 bg-slate-950/80 border-2 ${quizFeedback === 'correct' ? 'border-green-400 text-green-400' : quizFeedback === 'wrong' ? 'border-red-400 text-red-400' : 'border-pink-500/50 text-white focus:border-cyan-400'} rounded-l-xl px-4 py-4 font-mono font-black text-xl text-center outline-none uppercase placeholder-slate-600 transition-colors uppercase`}
                               placeholder="SPELL IT"
                               autoFocus
                               autoComplete="off"
                            />
                            <button type="submit" disabled={quizFeedback !== 'none'} className={`bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold px-4 py-4 rounded-r-xl transition-colors ${quizFeedback !== 'none' ? 'opacity-50 cursor-not-allowed' : ''}`}>
                              OK
                            </button>
                         </form>
                         
                         <div className="h-6 mt-4 flex items-center justify-center">
                           {quizFeedback === 'correct' && <span className="text-green-400 font-bold text-lg animate-pulse uppercase tracking-widest text-center">Correct! ✨</span>}
                           {quizFeedback === 'wrong' && <span className="text-red-400 font-bold text-lg uppercase tracking-widest text-center">Oh no! Game Over 💔</span>}
                         </div>
                      </div>
                    </>
                  )}
                </div>
              ) : isPendingStart ? (
                <>
                  <div className="bg-slate-900/90 p-8 rounded-[2rem] border border-pink-500/30 shadow-[0_10px_40px_rgba(0,0,0,0.6),0_0_20px_rgba(236,72,153,0.2)] flex flex-col items-center">
                    <h2 className="text-3xl md:text-4xl font-black tracking-widest text-pink-400 mb-6 uppercase drop-shadow-[0_0_12px_rgba(236,72,153,0.6)]">Ready to play? <span className="text-3xl">🌸</span></h2>
                    
                    <button 
                      onClick={startGame}
                      className="bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black tracking-widest uppercase px-10 py-4 rounded-full shadow-[0_0_20px_rgba(236,72,153,0.5)] hover:shadow-[0_0_30px_rgba(236,72,153,0.8)] hover:scale-105 active:scale-95 transition-all"
                    >
                      Start Game
                    </button>
                  </div>
                </>
              ) : isPaused ? (
                <>
                  <div className="bg-slate-900/90 p-8 rounded-[2rem] border border-cyan-500/30 shadow-[0_10px_40px_rgba(0,0,0,0.6),0_0_20px_rgba(34,211,238,0.2)] flex flex-col items-center">
                    <h2 className="text-3xl md:text-4xl font-black tracking-widest text-cyan-400 mb-6 uppercase drop-shadow-[0_0_12px_rgba(34,211,238,0.6)]">Paused <span className="text-3xl">⏸️</span></h2>
                    
                    <button 
                      onClick={() => setIsPaused(false)}
                      className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-black tracking-widest uppercase px-10 py-4 rounded-full shadow-[0_0_20px_rgba(34,211,238,0.5)] hover:shadow-[0_0_30px_rgba(34,211,238,0.8)] hover:scale-105 active:scale-95 transition-all"
                    >
                      Resume
                    </button>
                    <p className="text-sm font-bold text-cyan-500/80 mt-6 tracking-wide uppercase">or press P</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-slate-900/90 p-8 rounded-[2rem] border border-rose-500/30 shadow-[0_10px_40px_rgba(0,0,0,0.6),0_0_20px_rgba(244,63,94,0.2)] flex flex-col items-center w-full max-w-sm">
                    <h2 className="text-3xl md:text-4xl font-black tracking-widest text-rose-400 mb-6 drop-shadow-[0_0_12px_rgba(244,63,94,0.6)] uppercase">Oops! <span className="text-3xl">💔</span></h2>
                    
                    <div className="flex flex-col items-center bg-slate-950 border border-pink-500/20 rounded-2xl p-6 mb-8 w-full shadow-inner shadow-black/50">
                       <span className="text-xs text-pink-500/80 tracking-[0.2em] uppercase font-bold mb-2">Final Score</span>
                       <span className="text-5xl font-bold font-mono text-pink-400 drop-shadow-[0_0_15px_rgba(236,72,153,0.5)]">{scoreRef.current.toString().padStart(4, '0')}</span>
                    </div>
                    
                    <div className="flex flex-col gap-3 w-full">
                        <button 
                          onClick={startGame}
                          className="bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black tracking-widest uppercase w-full py-4 rounded-xl shadow-[0_0_20px_rgba(236,72,153,0.5)] hover:shadow-[0_0_30px_rgba(236,72,153,0.8)] hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center"
                        >
                          Play Again
                        </button>
                        
                        {!quizUsed && (
                          <button 
                            onClick={handleStartQuiz}
                            className="bg-slate-800 border-[3px] border-cyan-400 text-cyan-400 font-black tracking-widest uppercase w-full py-4 rounded-xl hover:bg-cyan-400 hover:text-slate-900 shadow-[0_0_15px_rgba(34,211,238,0.2)] hover:shadow-[0_0_30px_rgba(34,211,238,0.6)] hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-2"
                          >
                            ⭐ Continue by Quiz
                          </button>
                        )}
                    </div>
                  </div>
                </>
              )}
           </div>
        )}
      </div>
    </div>
  );
}
