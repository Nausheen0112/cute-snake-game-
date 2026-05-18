import React, { useState, useEffect, useRef } from 'react';
import { Gamepad2, Upload, Play, Pause, SkipForward, SkipBack, Volume2 } from 'lucide-react';
import SnakeGame from './components/SnakeGame';

import bgImage from './assets/images/barbie_doll_background_1779111835698.png';

const DUMMY_TRACKS = [
  { id: 1, title: "Neon Drive", artist: "AI Core Synthwave", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "Cybernetic Core", artist: "Algorhythm", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "Midnight Grid", artist: "Neural Net Audio", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

// We'll manage high score and score here so the header can show them
export default function App() {
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(30);
  
  const [speedLevel, setSpeedLevel] = useState<'SLOW' | 'MEDIUM' | 'FAST'>('SLOW');
  
  // Audio state
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [playlist, setPlaylist] = useState([...DUMMY_TRACKS]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  const currentTrack = playlist[currentTrackIndex];
  const audioUrl = currentTrack?.url;
  const audioName = currentTrack?.title || 'No Track Selected';
  const audioSubtext = currentTrack?.artist || 'Waiting for audio...';

  const handleScore = (newScore: number) => {
    setScore(newScore);
    if (newScore > highScore) {
      setHighScore(newScore);
    }
  };

  const togglePlay = () => {
    if (!audioUrl || !audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  };

  const playNext = () => {
    if (playlist.length === 0) return;
    setCurrentTrackIndex((prev) => (prev + 1) % playlist.length);
  };

  const playPrev = () => {
    if (playlist.length === 0) return;
    setCurrentTrackIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      const newTrack = {
        id: Date.now(),
        title: file.name,
        artist: "Local Audio",
        url
      };
      setPlaylist(prev => [...prev, newTrack]);
      setCurrentTrackIndex(playlist.length); // Play the newly added track
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const triggerKey = (key: string) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
  };

  return (
    <div className="min-h-screen bg-pink-50 text-pink-900 flex flex-col font-sans overflow-hidden selection:bg-pink-300/30 relative">
      
      {/* Immersive layered backgrounds */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-pink-400/30 rounded-full blur-[120px] pointer-events-none animate-[pulse_0.5s_ease-in-out_infinite]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-fuchsia-400/30 rounded-full blur-[120px] pointer-events-none animate-[pulse_0.6s_ease-in-out_infinite]" />
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-black" style={{ backgroundImage: 'radial-gradient(#ec4899 1.5px, transparent 1.5px)', backgroundSize: '40px 40px' }} />

      {/* Header */}
      <header className="h-24 w-full px-10 flex items-center justify-between bg-white/40 backdrop-blur-2xl border-b border-pink-200 z-10 shrink-0 shadow-sm">
        <div className="flex items-center gap-5">
          <div className="w-14 h-14 bg-gradient-to-br from-pink-400 to-rose-400 rounded-2xl flex items-center justify-center shadow-[0_8px_30px_rgba(236,72,153,0.3)] border border-pink-100">
            <Gamepad2 className="w-8 h-8 text-white" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-3xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-rose-500 uppercase">
              Cute Snake <span className="text-pink-400 text-3xl">💕</span>
            </h1>
            <span className="text-[10px] font-bold tracking-[0.2em] text-pink-400/80 uppercase">Barbie Dream UI</span>
          </div>
        </div>
        
        <div className="flex items-center gap-8">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold text-pink-500 tracking-[0.2em] mb-1">HIGH SCORE</span>
            <span className="text-3xl font-bold font-mono text-pink-600 drop-shadow-sm">
              {highScore.toString().padStart(4, '0')}
            </span>
          </div>
          <div className="h-10 w-px bg-pink-200" />
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold text-rose-500 tracking-[0.2em] mb-1">CURRENT SCORE</span>
            <span className="text-3xl font-bold font-mono text-pink-600 drop-shadow-sm">
              {score.toString().padStart(4, '0')}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex p-8 gap-8 overflow-hidden h-full z-10">
        
        {/* Left Sidebar */}
        <aside className="w-72 flex flex-col gap-6 shrink-0 h-full">
          
          {/* Speed Selector */}
          <div className="bg-white/60 backdrop-blur-xl border border-pink-100 rounded-3xl p-6 flex flex-col gap-5 shadow-xl shadow-pink-200/20">
             <span className="text-[10px] font-black text-pink-400 tracking-[0.2em]">GAME SPEED</span>
             <div className="flex items-center justify-between bg-white/50 border border-pink-100 rounded-xl p-1.5 shadow-inner">
               {(['SLOW', 'MEDIUM', 'FAST'] as const).map(level => (
                 <button 
                   key={level}
                   onClick={() => setSpeedLevel(level)}
                   className={`flex-1 py-2.5 text-[10px] font-bold tracking-widest rounded-lg transition-all ${
                     speedLevel === level 
                       ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-[0_4px_15px_rgba(236,72,153,0.4)]' 
                       : 'text-pink-400 hover:text-pink-600 hover:bg-pink-50 border border-transparent'
                   }`}
                 >
                   {level}
                 </button>
               ))}
             </div>
          </div>

          {/* Playlist */}
          <div className="bg-white/60 backdrop-blur-xl border border-pink-100 rounded-3xl p-6 flex flex-col gap-4 shadow-xl shadow-pink-200/20 flex-1 min-h-0">
             <div className="flex items-center justify-between">
               <span className="text-[10px] font-black text-pink-400 tracking-[0.2em]">AUDIO QUEUE</span>
               
               <label className="flex items-center justify-center w-8 h-8 text-pink-500 bg-white border border-pink-200 rounded-full hover:bg-pink-50 cursor-pointer transition-all shadow-md group">
                 <Upload size={14} className="group-hover:scale-110 transition-transform" />
                 <input type="file" accept="audio/*" className="hidden" onChange={handleFileUpload} />
               </label>
             </div>
             
             <div className="flex-1 flex flex-col overflow-y-auto overflow-x-hidden gap-2 pr-2 custom-scrollbar">
                {playlist.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-center">
                    <p className="text-xs text-pink-400/70 leading-relaxed font-medium">
                      No tracks loaded.<br/>Use the upload button<br/>to load local files.
                    </p>
                  </div>
                ) : (
                  playlist.map((track, idx) => (
                    <div 
                      key={idx}
                      onClick={() => {
                        setCurrentTrackIndex(idx);
                        setIsPlaying(true);
                      }}
                      className={`flex items-center gap-4 p-3 rounded-2xl cursor-pointer transition-all border ${
                        idx === currentTrackIndex 
                          ? 'bg-pink-100/50 border-pink-300 shadow-sm' 
                          : 'bg-white/40 hover:bg-white/80 border-transparent hover:border-pink-200'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center transition-colors shadow-sm ${idx === currentTrackIndex ? 'bg-pink-400 text-white' : 'bg-white text-pink-300 border border-pink-100'}`}>
                         <Play size={14} className={idx === currentTrackIndex ? 'ml-1' : ''} fill={idx === currentTrackIndex ? "currentColor" : "none"} />
                      </div>
                      <div className="flex-1 overflow-hidden">
                         <p className={`text-sm font-bold truncate ${idx === currentTrackIndex ? 'text-pink-700' : 'text-pink-600'}`}>{track.title}</p>
                         <p className="text-[10px] text-pink-400 truncate mt-0.5 tracking-wide font-medium">{track.artist}</p>
                      </div>
                      {idx === currentTrackIndex && isPlaying && (
                        <div className="w-1.5 h-1.5 rounded-full bg-pink-500 shadow-[0_0_8px_#ec4899] animate-pulse" />
                      )}
                    </div>
                  ))
                )}
             </div>
          </div>
        </aside>

        {/* Game Area */}
        <section 
          className="flex-1 bg-white/40 border border-pink-300 backdrop-blur-2xl rounded-3xl relative flex items-center justify-end shadow-[0_0_40px_rgba(236,72,153,0.3)] hover:shadow-[0_0_60px_rgba(236,72,153,0.5)] overflow-hidden p-8 lg:pr-16 bg-cover bg-[position:15%_center] transition-shadow duration-1000"
          style={{ backgroundImage: `url(${bgImage})` }}
        >
           
           {/* Shining overlay */}
           <div className="absolute inset-0 bg-pink-500/20 mix-blend-overlay pointer-events-none animate-[pulse_0.4s_ease-in-out_infinite]" />

           {/* Stylish glowing text over the background image */}
           <div className="absolute top-[20%] left-[8%] pointer-events-none z-10 max-w-[45%] text-center">
              <h2 className="text-[40px] leading-tight font-stylish text-white -rotate-6 select-none drop-shadow-[0_0_20px_rgba(236,72,153,1)]">
                NAUSHEEN'S 1st TASK❤️😁
              </h2>
           </div>
           
           <div className="z-10 w-full max-w-[550px]">
             <SnakeGame 
               speedLevel={speedLevel} 
               onScore={handleScore} 
             />
           </div>
           
           {/* On-screen controls overlay for desktop */}
           <div className="absolute left-8 bottom-8 flex flex-col items-center gap-2 opacity-60 hover:opacity-100 transition-opacity backdrop-blur-md bg-white/50 p-4 rounded-3xl border border-pink-200 text-mono shadow-xl shadow-pink-200/30 z-20">
              <button onClick={() => triggerKey('w')} className="w-12 h-12 border border-pink-200 rounded-xl bg-white text-xs font-bold text-pink-500 hover:bg-pink-50 hover:text-pink-600 transition-all shadow-sm active:scale-95">W</button>
              <div className="flex gap-2">
                <button onClick={() => triggerKey('a')} className="w-12 h-12 border border-pink-200 rounded-xl bg-white text-xs font-bold text-pink-500 hover:bg-pink-50 hover:text-pink-600 transition-all shadow-sm active:scale-95">A</button>
                <button onClick={() => triggerKey('s')} className="w-12 h-12 border border-pink-200 rounded-xl bg-white text-xs font-bold text-pink-500 hover:bg-pink-50 hover:text-pink-600 transition-all shadow-sm active:scale-95">S</button>
                <button onClick={() => triggerKey('d')} className="w-12 h-12 border border-pink-200 rounded-xl bg-white text-xs font-bold text-pink-500 hover:bg-pink-50 hover:text-pink-600 transition-all shadow-sm active:scale-95">D</button>
              </div>
              <span className="text-[9px] tracking-[0.3em] text-pink-400 mt-2 font-bold uppercase">Control</span>
           </div>
        </section>

      </main>

      {/* Footer / Music Player */}
      <footer className="h-28 w-full bg-white/60 border-t border-pink-200 backdrop-blur-3xl flex items-center justify-between px-10 shrink-0 z-10 mt-auto shadow-[0_-4px_25px_rgba(236,72,153,0.05)]">
        
        {/* Track Info */}
        <div className="flex items-center gap-5 w-1/3">
           <div className="w-16 h-16 bg-gradient-to-br from-pink-100 to-rose-100 rounded-2xl flex items-center justify-center shrink-0 border border-pink-200 shadow-sm relative overflow-hidden">
              <div className="absolute inset-0 flex items-end justify-between px-2 pb-2 gap-0.5 opacity-60">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div 
                    key={i}
                    className="w-1.5 bg-pink-400 rounded-t-sm transition-all duration-300"
                    style={{ 
                      height: isPlaying ? `${Math.random() * 80 + 20}%` : '10%',
                    }}
                  />
                ))}
              </div>
              <div className="w-6 h-6 border-2 border-pink-400 bg-white/50 rounded-full z-10 backdrop-blur-sm shadow-inner" />
           </div>
           <div className="flex flex-col">
              <span className="text-base font-bold text-pink-800 tracking-wide truncate max-w-[250px]">{audioName}</span>
              <span className="text-xs text-pink-500 tracking-wider truncate max-w-[250px] mt-1 font-medium">{audioSubtext}</span>
           </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center justify-center gap-8 w-1/3">
           <button onClick={playPrev} className="text-pink-400 hover:text-pink-600 transition-colors active:scale-90">
             <SkipBack size={24} fill="currentColor" />
           </button>
           <button onClick={togglePlay} className="w-16 h-16 bg-gradient-to-br from-pink-400 to-rose-400 text-white rounded-full flex items-center justify-center shadow-[0_8px_20px_rgba(236,72,153,0.4)] hover:scale-105 active:scale-95 transition-all">
             {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
           </button>
           <button onClick={playNext} className="text-pink-400 hover:text-pink-600 transition-colors active:scale-90">
             <SkipForward size={24} fill="currentColor" />
           </button>
        </div>

        {/* Volume */}
        <div className="flex items-center justify-end gap-4 w-1/3 group">
          <Volume2 size={20} className="text-pink-400 group-hover:text-pink-600 transition-colors" />
          <input 
            type="range" 
            min="0" 
            max="1" 
            step="0.01"
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="w-32 h-2 bg-pink-100 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-pink-500 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(236,72,153,0.5)] border border-pink-200"
          />
        </div>

      </footer>
      
      {/* Hidden Audio Element */}
      {audioUrl && (
        <audio 
          ref={audioRef} 
          src={audioUrl} 
          onEnded={playNext}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}
    </div>
  );
}
