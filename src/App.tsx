import { useState, useCallback, useEffect } from 'react';
import EnhancedOcean from './components/EnhancedOcean';
import SteeringWheel from './components/SteeringWheel';
import CannonStations from './components/CannonStations';
import TreasureMap from './components/TreasureMap';
import CrowsNest from './components/CrowsNest';
import Compass from './components/Compass';
import FishingMiniGame from './components/FishingMiniGame';
import ShipDetails from './components/ShipDetails';
import TravelJournal from './components/TravelJournal';
import ParticleEffects from './components/ParticleEffects';
import { startAmbient, setAudioMuted, useAudio } from './hooks/useAudio';
import { useGameState } from './hooks/useGameState';
import { headingLabel, normalizeAngle } from './utils/heading';

type Tab = 'deck' | 'cannons' | 'map' | 'crowsnest' | 'compass' | 'fishing' | 'journal';

export default function App() {
  const { play } = useAudio();
  const {
    state: gameState,
    addGold,
    addDiscovery,
    advanceTime,
    setTimeOfDay,
    repairShip,
    buySupplies,
  } = useGameState();
  const [activeTab, setActiveTab] = useState<Tab>('deck');
  const [wheelAngle, setWheelAngle] = useState(0);
  const [muted, setMuted] = useState(false);
  const [showIntro, setShowIntro] = useState(true);

  // L'ambiance demarre a la premiere interaction, jamais toute seule.
  useEffect(() => {
    if (muted) return;
    const startAudio = () => {
      startAmbient(0.25);
      window.removeEventListener('pointerdown', startAudio);
      window.removeEventListener('keydown', startAudio);
    };
    window.addEventListener('pointerdown', startAudio);
    window.addEventListener('keydown', startAudio);
    return () => {
      window.removeEventListener('pointerdown', startAudio);
      window.removeEventListener('keydown', startAudio);
    };
  }, [muted]);

  useEffect(() => {
    const timer = setTimeout(() => setShowIntro(false), 3500);
    return () => clearTimeout(timer);
  }, []);

  const handleWheelTurn = useCallback((angle: number) => {
    setWheelAngle(normalizeAngle(angle));
  }, []);

  const handleFishCatch = useCallback((value: number) => {
    addGold(value);
  }, [addGold]);

  const toggleMuted = () => {
    const next = !muted;
    setMuted(next);
    setAudioMuted(next);
    if (!next) play('click', 0.3);
  };

  const isDay = gameState.timeOfDay !== 'night';
  const toggleDay = () => setTimeOfDay(isDay ? 'night' : 'day');

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'deck', label: 'Barre', icon: '⚓' },
    { key: 'cannons', label: 'Canons', icon: '💀' },
    { key: 'map', label: 'Carte', icon: '🗺️' },
    { key: 'crowsnest', label: 'Guet', icon: '🦅' },
    { key: 'compass', label: 'Boussole', icon: '🧭' },
    { key: 'fishing', label: 'Pêche', icon: '🎣' },
    { key: 'journal', label: 'Journal', icon: '📖' },
  ];

  return (
    <div className="relative w-full min-h-screen overflow-hidden bg-black">
      <div className="film-grain z-50 pointer-events-none" aria-hidden="true" />

      <ParticleEffects />

      <div
        className="absolute inset-0 z-40 pointer-events-none"
        aria-hidden="true"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.4) 100%)',
        }}
      />

      <EnhancedOcean gameState={gameState} waveIntensity={gameState.weather === 'storm' ? 2 : 1} />

      {showIntro && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 transition-opacity duration-1000 cursor-pointer"
          onPointerDown={() => setShowIntro(false)}
          role="presentation"
        >
          <div className="text-center px-4">
            <h1
              className="text-5xl md:text-7xl font-bold text-amber-300 mb-4 tracking-widest"
              style={{ fontFamily: 'Georgia, serif', textShadow: '0 0 30px rgba(212,168,51,0.5)' }}
            >
              LA FUREUR
              <br />
              DU KRAKEN
            </h1>
            <p className="text-amber-400/60 text-lg tracking-widest animate-pulse">
              Une odyssée maritime
            </p>
            <p className="text-amber-500/40 text-xs mt-6">Touchez l'écran pour larguer les amarres</p>
          </div>
        </div>
      )}

      <main className="relative z-10 flex flex-col items-center justify-center min-h-screen py-6 px-3 sm:px-4">
        <div className="w-full max-w-6xl">

          <div
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 mb-4 rounded-lg sm:px-6"
            style={{
              background: 'linear-gradient(180deg, rgba(26,18,5,0.95), rgba(15,10,2,0.98))',
              border: '2px solid #5a3d0a',
              boxShadow: '0 4px 20px rgba(0,0,0,0.6)',
            }}
          >
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="text-amber-300">
                <span className="text-amber-500/60 text-xs">Jour</span>
                <div className="text-xl font-bold">{gameState.daysAtSea}</div>
              </div>
              <div className="text-amber-300">
                <span className="text-amber-500/60 text-xs">Or</span>
                <div className="text-xl font-bold">💰 {gameState.gold}</div>
              </div>
              <div className="text-amber-300 hidden sm:block">
                <span className="text-amber-500/60 text-xs">Météo</span>
                <div className="text-sm">
                  {gameState.weather === 'clear' ? '☀️ Clair' :
                   gameState.weather === 'cloudy' ? '☁️ Nuageux' :
                   gameState.weather === 'rain' ? '🌧️ Pluie' :
                   gameState.weather === 'storm' ? '⛈️ Tempête' : '🌫️ Brouillard'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMuted}
                aria-pressed={muted}
                aria-label={muted ? 'Activer le son' : 'Couper le son'}
                className="min-h-11 px-3 py-2 bg-amber-950/70 hover:bg-amber-900/80 text-amber-200 rounded border border-amber-700/50 transition-all active:scale-95 text-sm"
              >
                <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
                <span className="ml-1 hidden md:inline">{muted ? 'Muet' : 'Son'}</span>
              </button>
              <button
                type="button"
                onClick={advanceTime}
                className="min-h-11 px-3 py-2 bg-amber-900/60 hover:bg-amber-800/80 text-amber-200 rounded border border-amber-700/50 transition-all active:scale-95 text-sm"
              >
                <span aria-hidden="true">⏭️</span>
                <span className="ml-1 sm:hidden">Temps</span>
                <span className="ml-1 hidden sm:inline">Passer le temps</span>
              </button>
            </div>
          </div>

          <div className="text-center mb-4">
            <div
              className="inline-block px-4 sm:px-8 py-4 rounded-t-lg shadow-2xl relative"
              style={{
                background: 'linear-gradient(180deg, #3d2806 0%, #2a1d05 100%)',
                border: '3px solid #5a3d0a',
                borderTop: 'none',
              }}
            >
              <div className="absolute top-0 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-500/50" aria-hidden="true" />
              <div className="absolute top-0 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-500/50" aria-hidden="true" />

              <h1
                className="text-2xl sm:text-4xl md:text-5xl font-bold text-amber-300 tracking-wider"
                style={{ fontFamily: 'Georgia, serif', textShadow: '3px 3px 6px rgba(0,0,0,0.9)' }}
              >
                La Fureur du Kraken
              </h1>
              <p className="text-amber-500/60 text-xs sm:text-sm tracking-widest mt-2" style={{ fontFamily: 'Georgia, serif' }}>
                Créé par Geoffroy Streit (Hylst)
              </p>
              <p className="text-amber-500/40 text-[10px] sm:text-xs tracking-wider mt-1" style={{ fontFamily: 'Georgia, serif' }}>
                avec l'aide d'une IA
              </p>
              <p className="text-amber-500/30 text-[9px] sm:text-[10px] tracking-wider mt-1" style={{ fontFamily: 'Georgia, serif' }}>
                Graphismes générés par IA
              </p>
            </div>
          </div>

          <div
            className="flex justify-center gap-1 mb-4 flex-wrap px-1 sm:px-2"
            role="tablist"
            aria-label="Activités du navire"
            style={{
              background: 'linear-gradient(180deg, #2a1d05, #1a1205)',
              padding: '8px',
              borderRadius: '12px',
              border: '2px solid #5a3d0a',
              boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
            }}
          >
            {tabs.map(tab => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                id={`tab-${tab.key}`}
                aria-selected={activeTab === tab.key}
                aria-controls="panneau-principal"
                aria-label={tab.label}
                onClick={() => { play('click', 0.3); setActiveTab(tab.key); }}
                className={`min-h-11 min-w-11 px-2.5 py-2 sm:px-4 rounded-lg text-xs md:text-sm font-bold transition-all active:scale-95 ${
                  activeTab === tab.key
                    ? 'bg-amber-800 text-amber-100 shadow-lg border border-amber-600'
                    : 'text-amber-400/60 hover:text-amber-300 hover:bg-amber-900/40 border border-transparent'
                }`}
                style={{ fontFamily: 'Georgia, serif' }}
              >
                <span aria-hidden="true" className="mr-1">{tab.icon}</span>
                <span className="hidden min-[380px]:inline">{tab.label}</span>
              </button>
            ))}
          </div>

          <div
            id="panneau-principal"
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="rounded-xl shadow-2xl overflow-hidden min-h-[500px] p-3 sm:p-6"
            style={{
              background: 'linear-gradient(180deg, rgba(26,18,5,0.95), rgba(15,10,2,0.98))',
              border: '3px solid #5a3d0a',
              boxShadow: '0 8px 40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(161,120,44,0.1)',
            }}
          >
            {activeTab === 'deck' && (
              <div className="flex flex-col items-center gap-6">
                <div className="w-full flex items-center justify-center gap-4 mb-2" aria-hidden="true">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-700/50 to-amber-700/50" />
                  <div className="w-2 h-2 rounded-full bg-amber-700/50" />
                  <div className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-700/50 to-amber-700/50" />
                </div>

                <SteeringWheel onTurn={handleWheelTurn} />

                <div className="w-full max-w-md grid grid-cols-3 gap-2 sm:gap-4 mt-4">
                  <div className="text-center p-3 bg-black/30 rounded-lg border border-amber-800/30">
                    <div className="text-2xl mb-1" aria-hidden="true">🧭</div>
                    <div className="text-amber-200 text-xs font-bold">{headingLabel(wheelAngle)}</div>
                    <div className="text-amber-500/50 text-xs">Cap</div>
                  </div>
                  <div className="text-center p-3 bg-black/30 rounded-lg border border-amber-800/30">
                    <div className="text-2xl mb-1" aria-hidden="true">💨</div>
                    <div className="text-amber-200 text-xs font-bold">15 nœuds</div>
                    <div className="text-amber-500/50 text-xs">Vent</div>
                  </div>
                  <div className="text-center p-3 bg-black/30 rounded-lg border border-amber-800/30">
                    <div className="text-2xl mb-1" aria-hidden="true">⚡</div>
                    <div className="text-amber-200 text-xs font-bold">8 nœuds</div>
                    <div className="text-amber-500/50 text-xs">Vitesse</div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'cannons' && (
              <div className="flex flex-col items-center gap-6">
                <CannonStations side="port" />
                <div className="w-full flex items-center justify-center gap-3" aria-hidden="true">
                  <div className="flex-1 h-px bg-gradient-to-r from-transparent via-red-800/40 to-transparent" />
                  <span className="text-red-500/40 text-xs">⚔️</span>
                  <div className="flex-1 h-px bg-gradient-to-l from-transparent via-red-800/40 to-transparent" />
                </div>
                <CannonStations side="starboard" />
              </div>
            )}

            {activeTab === 'map' && <TreasureMap onDiscover={addDiscovery} />}

            {activeTab === 'crowsnest' && <CrowsNest wheelAngle={wheelAngle} onDiscover={addDiscovery} />}

            {activeTab === 'compass' && (
              <div className="flex flex-col items-center gap-6">
                <Compass heading={wheelAngle} />
                <div className="w-full max-w-sm bg-black/30 border border-amber-800/20 rounded-lg p-4">
                  <h4 className="text-amber-300/80 text-xs tracking-wider mb-3 text-center" style={{ fontFamily: 'Georgia, serif' }}>
                    COORDONNÉES DE NAVIGATION
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs" style={{ fontFamily: 'Georgia, serif' }}>
                    <div>
                      <div className="text-amber-500/50">Latitude</div>
                      <div className="text-amber-200 font-bold">23° 15' N</div>
                    </div>
                    <div>
                      <div className="text-amber-500/50">Longitude</div>
                      <div className="text-amber-200 font-bold">72° 48' O</div>
                    </div>
                    <div>
                      <div className="text-amber-500/50">Distance au port</div>
                      <div className="text-amber-200 font-bold">~340 lieues</div>
                    </div>
                    <div>
                      <div className="text-amber-500/50">Arrivée estimée</div>
                      <div className="text-amber-200 font-bold">14 jours</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'fishing' && (
              <div className="flex flex-col items-center gap-4">
                <h3 className="text-amber-200 font-bold text-lg tracking-wider" style={{ fontFamily: 'Georgia, serif' }}>
                  🎣 Pêche en Haute Mer
                </h3>
                <FishingMiniGame onCatch={handleFishCatch} />
              </div>
            )}

            {activeTab === 'journal' && (
              <div className="space-y-8">
                <TravelJournal gameState={gameState} />
                <ShipDetails
                  isDay={isDay}
                  onToggleDay={toggleDay}
                  gameState={gameState}
                  onRepair={repairShip}
                  onBuySupplies={buySupplies}
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-4 mt-6">
            <div className="h-px flex-1 max-w-[120px] bg-gradient-to-r from-transparent to-amber-700/40" aria-hidden="true" />
            <div className="flex items-center gap-2 text-amber-700/40">
              <span aria-hidden="true">⚓</span>
              <span className="text-xs tracking-widest text-center" style={{ fontFamily: 'Georgia, serif' }}>
                QUE LE VENT SOIT AVEC VOUS
              </span>
              <span aria-hidden="true">⚓</span>
            </div>
            <div className="h-px flex-1 max-w-[120px] bg-gradient-to-l from-transparent to-amber-700/40" aria-hidden="true" />
          </div>
        </div>
      </main>
    </div>
  );
}
