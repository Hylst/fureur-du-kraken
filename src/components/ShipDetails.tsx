import { useState, useEffect } from 'react';
import type { GameState } from '../hooks/useGameState';

interface ShipDetailsProps {
  isDay: boolean;
  onToggleDay: () => void;
  gameState: GameState;
  onRepair: (amount: number) => void;
  onBuySupplies: (amount: number) => void;
}

const REPAIR_COST = 10;
const SUPPLIES_COST = 10;

export default function ShipDetails({ isDay, onToggleDay, gameState, onRepair, onBuySupplies }: ShipDetailsProps) {
  const [crewMessages, setCrewMessages] = useState<string[]>([]);
  const [wavePhase, setWavePhase] = useState(0);

  useEffect(() => {
    const messages = [
      'Hissez la grand-voile, moussaillons !',
      'Il y a du vent dans les voiles !',
      'On ne fera jamais le port à ce rythme !',
      'Tonnerre de Brest !',
      'Tout le monde sur le pont !',
      'Le Kraken se réveille !',
      "Plus de rhum pour l'équipage, monsieur Smee !",
      "C'est un galion espagnol !",
      "Jetez l'ancre avant que la tempête ne tombe !",
      'Gardez votre poudre au sec !',
    ];
    setCrewMessages(messages.slice(0, 3));

    const interval = setInterval(() => {
      const newMsg = messages[Math.floor(Math.random() * messages.length)];
      setCrewMessages(prev => [newMsg, ...prev].slice(0, 3));
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setWavePhase(prev => (prev + 0.1) % (Math.PI * 2));
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const getMoodDescription = (mood: GameState['crewMood']) => {
    switch (mood) {
      case 'happy': return "L'équipage chante et danse !";
      case 'neutral': return 'Le moral est stable.';
      case 'restless': return "Des murmures s'élèvent...";
      case 'mutinous': return 'RISQUE DE MUTINERIE !';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center gap-4 p-4 bg-black/40 rounded-xl border border-amber-800/30">
        <span className={`text-sm transition-colors ${isDay ? 'text-amber-200 font-bold' : 'text-sky-300/50'}`} style={{ fontFamily: 'Georgia, serif' }}>
          ☀️ Jour
        </span>
        <button
          type="button"
          onClick={onToggleDay}
          aria-pressed={!isDay}
          aria-label="Basculer entre le jour et la nuit"
          className="w-20 h-11 rounded-full relative transition-all shadow-inner overflow-hidden"
          style={{ background: isDay ? '#c9971e' : '#1a3a5c' }}
        >
          <span
            className="absolute top-1.5 w-8 h-8 rounded-full transition-all shadow-md"
            aria-hidden="true"
            style={{
              left: isDay ? '42px' : '6px',
              background: isDay
                ? 'radial-gradient(circle at 35% 35%, #FFF7A0, #F7D070)'
                : 'radial-gradient(circle at 35% 35%, #e0e0e0, #999)',
            }}
          />
        </button>
        <span className={`text-sm transition-colors ${!isDay ? 'text-sky-200 font-bold' : 'text-amber-300/50'}`} style={{ fontFamily: 'Georgia, serif' }}>
          🌙 Nuit
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-gradient-to-br from-amber-900/40 to-black/60 rounded-xl p-4 border border-amber-800/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-amber-300/60 text-xs">ÉTAT DE LA COQUE</span>
            <span className="text-2xl" aria-hidden="true">🚢</span>
          </div>
          <div className="text-2xl font-bold text-amber-200">{gameState.shipCondition}%</div>
          <div className="h-2 bg-gray-800 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-600 via-yellow-500 to-green-500 transition-all duration-500"
              style={{ width: `${gameState.shipCondition}%` }}
            />
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-900/40 to-black/60 rounded-xl p-4 border border-amber-800/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-amber-300/60 text-xs">RÉSERVES</span>
            <span className="text-2xl" aria-hidden="true">🍖</span>
          </div>
          <div className="text-2xl font-bold text-amber-200">{gameState.supplies}%</div>
          <div className="h-2 bg-gray-800 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-600 via-yellow-500 to-green-500 transition-all duration-500"
              style={{ width: `${gameState.supplies}%` }}
            />
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-900/40 to-black/60 rounded-xl p-4 border border-amber-800/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-amber-300/60 text-xs">TRÉSOR</span>
            <span className="text-2xl" aria-hidden="true">💰</span>
          </div>
          <div className="text-2xl font-bold text-amber-200">{gameState.gold}</div>
          <div className="text-amber-500/40 text-xs">doublons</div>
        </div>

        <div className="bg-gradient-to-br from-amber-900/40 to-black/60 rounded-xl p-4 border border-amber-800/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-amber-300/60 text-xs">RENOMMÉE</span>
            <span className="text-2xl" aria-hidden="true">🏴‍☠️</span>
          </div>
          <div className="text-2xl font-bold text-amber-200">{gameState.reputation}</div>
          <div className="text-amber-500/40 text-xs">points</div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onRepair(20)}
          disabled={gameState.gold < REPAIR_COST || gameState.shipCondition >= 100}
          className="min-h-11 px-4 py-2 rounded-lg border border-amber-700/50 bg-amber-900/50 hover:bg-amber-800/70 text-amber-100 text-sm transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          🔧 Réparer la coque <span className="text-amber-400/70">({REPAIR_COST} or)</span>
        </button>
        <button
          type="button"
          onClick={() => onBuySupplies(30)}
          disabled={gameState.gold < SUPPLIES_COST || gameState.supplies >= 100}
          className="min-h-11 px-4 py-2 rounded-lg border border-amber-700/50 bg-amber-900/50 hover:bg-amber-800/70 text-amber-100 text-sm transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          🍖 Acheter des vivres <span className="text-amber-400/70">({SUPPLIES_COST} or)</span>
        </button>
      </div>

      <div className="bg-gradient-to-r from-red-900/30 via-amber-900/30 to-green-900/30 rounded-xl p-4 border border-amber-800/30">
        <div className="flex items-center justify-between mb-3">
          <span className="text-amber-300/80 text-sm">MORAL DE L'ÉQUIPAGE</span>
          <span className="text-2xl" aria-hidden="true">
            {gameState.crewMood === 'happy' && '😊'}
            {gameState.crewMood === 'neutral' && '😐'}
            {gameState.crewMood === 'restless' && '😤'}
            {gameState.crewMood === 'mutinous' && '☠️'}
          </span>
        </div>
        <p className="text-amber-200 text-center font-bold">{getMoodDescription(gameState.crewMood)}</p>
      </div>

      <div className="bg-black/30 border border-amber-800/20 rounded-xl p-4">
        <h4 className="text-amber-300/80 text-xs tracking-wider mb-3 text-center">
          🌊 ÉTAT DE LA MER
        </h4>
        <svg width="100%" height="60" viewBox="0 0 200 60" className="overflow-visible" aria-hidden="true">
          {Array.from({ length: 3 }).map((_, layer) => (
            <path
              key={layer}
              d={`M0,30 ${Array.from({ length: 20 }, (_, i) => {
                const x = i * 10;
                const y = 30 + Math.sin(i * 0.5 + wavePhase + layer) * (10 - layer * 2);
                return `L${x},${y}`;
              }).join(' ')} L200,60 L0,60 Z`}
              fill={`rgba(46,134,171,${0.3 - layer * 0.1})`}
              stroke={`rgba(46,134,171,${0.5 - layer * 0.1})`}
              strokeWidth="0.5"
            />
          ))}
        </svg>
        <p className="text-amber-400/60 text-xs text-center mt-2">
          Mers modérées - Échelle Beaufort 4
        </p>
      </div>

      <div className="bg-black/30 border border-amber-800/20 rounded-xl p-4">
        <h4 className="text-amber-300/80 text-xs tracking-wider mb-3 flex items-center gap-2">
          <span aria-hidden="true">📜</span> PAROLES D'ÉQUIPAGE
        </h4>
        <div className="space-y-2">
          {crewMessages.map((msg, i) => (
            <div
              key={`${i}-${msg}`}
              className={`text-sm transition-all duration-500 ${i === 0 ? 'text-amber-200' : 'text-amber-400/40'}`}
              style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}
            >
              {msg}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
