import { useState, useEffect } from 'react';
import type { GameState } from '../hooks/useGameState';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface ShipDetailsProps {
  gameState: GameState;
  onRepair: (amount: number) => void;
  onBuySupplies: (amount: number) => void;
}

const REPAIR_COST = 10;
const SUPPLIES_COST = 10;

const SEA_STATE: Record<GameState['weather'], string> = {
  clear: 'Mer calme - Beaufort 2',
  cloudy: 'Mer peu agitée - Beaufort 3',
  rain: 'Mer agitée - Beaufort 5',
  storm: 'Mer forte - Beaufort 7',
  fog: 'Mer calme, visibilité réduite - Beaufort 2',
};

export default function ShipDetails({ gameState, onRepair, onBuySupplies }: ShipDetailsProps) {
  const [crewMessages, setCrewMessages] = useState<string[]>([]);
  const [wavePhase, setWavePhase] = useState(0);
  const reducedMotion = usePrefersReducedMotion();
  const hullColor = gameState.shipCondition > 60 ? '#10b981' : gameState.shipCondition > 30 ? '#f59e0b' : '#ef4444';
  const suppliesColor = gameState.supplies > 60 ? '#10b981' : gameState.supplies > 30 ? '#f59e0b' : '#ef4444';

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
    if (reducedMotion) {
      setWavePhase(0);
      return;
    }
    const interval = setInterval(() => {
      setWavePhase(prev => (prev + 0.1) % (Math.PI * 2));
    }, 100);
    return () => clearInterval(interval);
  }, [reducedMotion]);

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
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-gradient-to-br from-amber-900/40 to-black/60 rounded-xl p-4 border border-amber-800/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-amber-300/60 text-xs">ÉTAT DE LA COQUE</span>
            <span className="text-2xl" aria-hidden="true">🚢</span>
          </div>
          <div className={`text-2xl font-bold ${gameState.shipCondition < 35 ? 'text-red-300' : 'text-amber-200'}`}>{gameState.shipCondition}%</div>
          {gameState.shipCondition < 35 && <div className="text-[10px] font-bold text-red-300">Coque critique</div>}
          <div className="h-2 bg-gray-800 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${gameState.shipCondition}%`, background: hullColor }}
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
              className="h-full transition-all duration-500"
              style={{ width: `${gameState.supplies}%`, background: suppliesColor }}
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
        {gameState.supplies <= 0 && (
          <p className="mt-2 text-center text-xs font-bold text-red-300">Réserves vides : la mutinerie menace.</p>
        )}
      </div>

      <div className="bg-black/30 border border-amber-800/20 rounded-xl p-4">
        <h3 className="text-amber-300/80 text-xs tracking-wider mb-3 text-center">
          🌊 ÉTAT DE LA MER
        </h3>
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
          {SEA_STATE[gameState.weather]}
        </p>
      </div>

      <div className="bg-black/30 border border-amber-800/20 rounded-xl p-4">
        <h3 className="text-amber-300/80 text-xs tracking-wider mb-3 flex items-center gap-2">
          <span aria-hidden="true">📜</span> PAROLES D'ÉQUIPAGE
        </h3>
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
