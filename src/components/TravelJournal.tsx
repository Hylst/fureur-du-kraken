import { useState } from 'react';
import type { GameState, LogEntry } from '../hooks/useGameState';

interface TravelJournalProps {
  gameState: GameState;
  onRestart: () => void;
}

const TONE_CLASS: Record<LogEntry['tone'], string> = {
  info: 'text-amber-200/80',
  good: 'text-emerald-300',
  bad: 'text-red-300',
  epic: 'text-amber-300 font-bold',
};

export default function TravelJournal({ gameState, onRestart }: TravelJournalProps) {
  const [activeTab, setActiveTab] = useState<'journal' | 'discoveries' | 'crew'>('journal');

  const getMoodEmoji = (mood: GameState['crewMood']) => {
    switch (mood) {
      case 'happy': return '😊';
      case 'neutral': return '😐';
      case 'restless': return '😤';
      case 'mutinous': return '☠️';
    }
  };

  const getWeatherEmoji = (weather: GameState['weather']) => {
    switch (weather) {
      case 'clear': return '☀️';
      case 'cloudy': return '☁️';
      case 'rain': return '🌧️';
      case 'storm': return '⛈️';
      case 'fog': return '🌫️';
    }
  };

  const getTimeEmoji = (time: GameState['timeOfDay']) => {
    switch (time) {
      case 'dawn': return '🌅';
      case 'day': return '☀️';
      case 'dusk': return '🌇';
      case 'night': return '🌙';
    }
  };

  const subTabs = [
    { key: 'journal' as const, label: '📖 Journal' },
    { key: 'discoveries' as const, label: '🗺️ Découvertes' },
    { key: 'crew' as const, label: '👥 Équipage' },
  ];

  const krakenState = gameState.phase === 'won'
    ? 'Vaincu'
    : gameState.phase === 'kraken'
      ? `${gameState.krakenHp} / ${gameState.krakenMaxHp} PV`
      : gameState.phase === 'lost'
        ? 'Navire perdu'
        : 'En approche';

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Journal de bord">
        {subTabs.map(tab => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`journal-tab-${tab.key}`}
            aria-selected={activeTab === tab.key}
            aria-controls="journal-panel"
            onClick={() => setActiveTab(tab.key)}
            className={`min-h-11 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === tab.key
                ? 'bg-amber-800 text-amber-100 border border-amber-600'
                : 'bg-black/30 text-amber-400/60 hover:text-amber-300 border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        id="journal-panel"
        role="tabpanel"
        aria-labelledby={`journal-tab-${activeTab}`}
        className="bg-black/30 border border-amber-800/30 rounded-lg p-4 min-h-[260px]"
      >
        {activeTab === 'journal' && (
          <div className="space-y-4">
            <div className="text-center mb-2">
              <span className="text-amber-300/60 text-sm">
                {getTimeEmoji(gameState.timeOfDay)} Jour {gameState.daysAtSea} - {gameState.timeOfDay === 'dawn' ? 'Aube' : gameState.timeOfDay === 'day' ? 'Journée' : gameState.timeOfDay === 'dusk' ? 'Crépuscule' : 'Nuit'}
              </span>
              <div className="text-amber-500/40 text-xs mt-1">
                {getWeatherEmoji(gameState.weather)} {gameState.weather === 'clear' ? 'Clair' : gameState.weather === 'cloudy' ? 'Nuageux' : gameState.weather === 'rain' ? 'Pluvieux' : gameState.weather === 'storm' ? 'Tempête' : 'Brouillard'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-amber-900/20 px-2 py-2">
                <div className="text-amber-500/60">Distance</div>
                <div className="font-bold text-amber-200">{gameState.distance.toFixed(1)} lieues</div>
              </div>
              <div className="rounded-lg bg-amber-900/20 px-2 py-2">
                <div className="text-amber-500/60">Découvertes</div>
                <div className="font-bold text-amber-200">{gameState.discoveries.length}</div>
              </div>
              <div className="rounded-lg bg-amber-900/20 px-2 py-2">
                <div className="text-amber-500/60">Prises</div>
                <div className="font-bold text-amber-200">{gameState.fishCaught}</div>
              </div>
              <div className="rounded-lg bg-amber-900/20 px-2 py-2">
                <div className="text-amber-500/60">Kraken</div>
                <div className="font-bold text-amber-200">{krakenState}</div>
              </div>
            </div>

            <div className="space-y-3">
              {gameState.log.slice(0, 10).map((entry) => (
                <div key={entry.id} className="border-l-2 border-amber-700/50 pl-4 py-1">
                  <div className="flex flex-wrap items-center gap-2 text-amber-400/60 text-xs mb-1">
                    <span>Jour {entry.day}</span>
                    <span aria-hidden="true">•</span>
                    <span>{entry.time}</span>
                  </div>
                  <p className={`text-sm leading-relaxed ${TONE_CLASS[entry.tone]}`} style={{ fontFamily: 'Georgia, serif' }}>
                    {entry.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'discoveries' && (
          <div className="space-y-3">
            {gameState.discoveries.length === 0 ? (
              <p className="text-amber-400/40 text-center italic py-8">
                Aucune découverte pour l'instant... L'aventure vous attend !
              </p>
            ) : (
              gameState.discoveries.map((discovery, i) => (
                <div key={i} className="flex items-center gap-3 bg-amber-900/20 rounded-lg p-3">
                  <span className="text-2xl" aria-hidden="true">⭐</span>
                  <div>
                    <div className="text-amber-200 font-bold text-sm">{discovery}</div>
                    <div className="text-amber-400/50 text-xs">Consigné dans le journal</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'crew' && (
          <div className="space-y-4">
            <div className="bg-amber-900/20 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-amber-300 text-sm">Moral de l'équipage</span>
                <span className="text-2xl" aria-hidden="true">{getMoodEmoji(gameState.crewMood)}</span>
              </div>
              <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${gameState.crewMood === 'happy' ? 100 : gameState.crewMood === 'neutral' ? 66 : gameState.crewMood === 'restless' ? 33 : 10}%`,
                    background: gameState.crewMood === 'happy' ? '#10b981' : gameState.crewMood === 'neutral' ? '#f59e0b' : '#ef4444',
                  }}
                />
              </div>
              <p className="text-amber-400/60 text-xs mt-2">
                {gameState.crewMood === 'happy' && "L'équipage chante et danse sur le pont !"}
                {gameState.crewMood === 'neutral' && 'Le moral est stable, rien à signaler.'}
                {gameState.crewMood === 'restless' && "Des murmures s'élèvent dans les rangs..."}
                {gameState.crewMood === 'mutinous' && 'ATTENTION ! Risque de mutinerie !'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/40 rounded-lg p-3 text-center">
                <div className="text-2xl mb-1" aria-hidden="true">🍖</div>
                <div className="text-amber-200 text-sm font-bold">{gameState.supplies}%</div>
                <div className="text-amber-400/50 text-xs">Réserves</div>
              </div>
              <div className="bg-black/40 rounded-lg p-3 text-center">
                <div className="text-2xl mb-1" aria-hidden="true">🔧</div>
                <div className="text-amber-200 text-sm font-bold">{gameState.shipCondition}%</div>
                <div className="text-amber-400/50 text-xs">Coque</div>
              </div>
              <div className="bg-black/40 rounded-lg p-3 text-center">
                <div className="text-2xl mb-1" aria-hidden="true">💰</div>
                <div className="text-amber-200 text-sm font-bold">{gameState.gold}</div>
                <div className="text-amber-400/50 text-xs">Trésor</div>
              </div>
              <div className="bg-black/40 rounded-lg p-3 text-center">
                <div className="text-2xl mb-1" aria-hidden="true">🏴‍☠️</div>
                <div className="text-amber-200 text-sm font-bold">{gameState.reputation}</div>
                <div className="text-amber-400/50 text-xs">Renommée</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (window.confirm('Recommencer le voyage ? La progression actuelle sera perdue.')) onRestart();
              }}
              className="min-h-11 w-full rounded-lg border border-red-700/50 bg-red-950/50 px-4 py-2 text-sm font-bold text-red-200 transition hover:bg-red-900/60 active:scale-95"
            >
              Recommencer le voyage
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
