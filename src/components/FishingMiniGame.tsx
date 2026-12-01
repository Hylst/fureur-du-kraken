import { useState, useEffect, useCallback, useRef } from 'react';
import { useAudio } from '../hooks/useAudio';

interface FishingMiniGameProps {
  onCatch: (value: number) => void;
}

const FISH_MIN = 8;
const FISH_MAX = 92;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export default function FishingMiniGame({ onCatch }: FishingMiniGameProps) {
  const { play } = useAudio();
  const [isFishing, setIsFishing] = useState(false);
  const [fishPosition, setFishPosition] = useState(80);
  const [hookPosition, setHookPosition] = useState(20);
  const [progress, setProgress] = useState(45);
  const [caught, setCaught] = useState(false);
  const [lost, setLost] = useState(false);
  const [message, setMessage] = useState('');
  const fishRef = useRef(80);
  const hookRef = useRef(20);
  const progressRef = useRef(45);

  const reset = useCallback(() => {
    fishRef.current = 80;
    hookRef.current = 20;
    progressRef.current = 45;
    setFishPosition(80);
    setHookPosition(20);
    setProgress(45);
    setCaught(false);
    setLost(false);
    setMessage('');
  }, []);

  useEffect(() => {
    if (!isFishing || caught || lost) return;

    const interval = window.setInterval(() => {
      const fish = clamp(fishRef.current + (Math.random() - 0.5) * 28, FISH_MIN, FISH_MAX);
      fishRef.current = fish;
      setFishPosition(fish);

      const distance = Math.abs(fish - hookRef.current);
      const next = clamp(progressRef.current + (distance < 12 ? 3 : -2), 0, 100);
      progressRef.current = next;
      setProgress(next);

      if (next >= 100) {
        const value = Math.floor(Math.random() * 50) + 10;
        setCaught(true);
        setMessage(`🐟 Belle prise ! +${value} pièces et 4 % de vivres`);
        play('loot', 0.8);
        onCatch(value);
      } else if (next <= 0) {
        setLost(true);
        setMessage("Le poisson s'est échappé... La ligne s'est détendue.");
      }
    }, 120);

    return () => window.clearInterval(interval);
  }, [isFishing, caught, lost, onCatch, play]);

  useEffect(() => {
    if (!caught && !lost) return;
    const timer = window.setTimeout(() => {
      setIsFishing(false);
      reset();
    }, caught ? 2200 : 1600);
    return () => window.clearTimeout(timer);
  }, [caught, lost, reset]);

  const handleReel = useCallback(() => {
    play('click', 0.3);
    setHookPosition(prev => {
      const target = fishRef.current;
      const distance = target - prev;
      const step = Math.max(5, Math.abs(distance) * 0.4);
      const next = clamp(prev + Math.sign(distance) * step, FISH_MIN, FISH_MAX);
      hookRef.current = next;
      return next;
    });
  }, [play]);

  const startFishing = () => {
    play('splash', 0.5);
    reset();
    setIsFishing(true);
  };

  if (!isFishing) {
    return (
      <div className="flex flex-col items-center gap-4 p-4 sm:p-6 bg-black/40 rounded-xl border border-amber-800/50 w-full max-w-md">
        <h4 className="text-amber-200 font-bold" style={{ fontFamily: 'Georgia, serif' }}>
          🎣 Le poisson mordra-t-il ?
        </h4>
        <p className="text-amber-400/60 text-sm text-center max-w-xs">
          Jetez votre ligne, suivez le poisson et moulinez sans laisser la prise retomber à zéro.
        </p>
        <button
          type="button"
          onClick={startFishing}
          className="min-h-12 px-6 py-3 bg-amber-800/80 hover:bg-amber-700 text-amber-100 rounded-lg border-2 border-amber-600 transition-all active:scale-95 shadow-lg"
        >
          Lancer la ligne
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 p-4 sm:p-6 bg-black/60 rounded-xl border border-amber-800/50 w-full max-w-md">
      <h4 className="text-amber-200 font-bold" style={{ fontFamily: 'Georgia, serif' }}>
        {caught ? '🎉 Pris !' : lost ? '💨 Échappé' : '🎣 En train de pêcher...'}
      </h4>

      <div className="relative w-full h-40 bg-gradient-to-b from-blue-900/50 to-blue-950 rounded-lg overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-8 bg-blue-400/20" aria-hidden="true" />

        <div
          className="absolute transition-all duration-100"
          style={{
            left: `${fishPosition}%`,
            top: '40%',
            transform: 'translateX(-50%)',
          }}
          aria-hidden="true"
        >
          <img src="./images/fish.webp" alt="" className="h-10 w-14 rounded object-cover" />
        </div>

        <div
          className="absolute transition-all duration-75"
          style={{
            left: `${hookPosition}%`,
            top: '30%',
            transform: 'translateX(-50%)',
          }}
          aria-hidden="true"
        >
          <div className="w-0.5 h-16 bg-amber-200/50 mx-auto" />
          <span className="text-xl">🪝</span>
        </div>

        <div
          className="absolute bottom-2 left-2 right-2 h-4 bg-gray-800 rounded-full overflow-hidden"
          role="progressbar"
          aria-label="Progression de la prise"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <div
            className="h-full transition-all duration-100"
            style={{
              width: `${progress}%`,
              background: progress < 30 ? '#ef4444' : progress < 70 ? '#f59e0b' : '#10b981',
            }}
          />
        </div>
      </div>

      {!caught && !lost && (
        <button
          type="button"
          onClick={handleReel}
          className="min-h-12 px-8 py-4 bg-blue-800/80 hover:bg-blue-700 text-white rounded-lg border-2 border-blue-600 transition-all active:scale-95 shadow-lg text-lg font-bold"
        >
          🎣 Mouliner !
        </button>
      )}

      {message && (
        <p className="text-amber-300 text-center animate-pulse" aria-live="polite">{message}</p>
      )}
    </div>
  );
}
