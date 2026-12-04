import { useState, useCallback, useEffect, useRef } from 'react';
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
import VoyageBanner from './components/VoyageBanner';
import KrakenEncounter from './components/KrakenEncounter';
import { startAmbient, setAudioMuted, useAudio } from './hooks/useAudio';
import { useGameState } from './hooks/useGameState';
import { headingLabel } from './utils/heading';

type Tab = 'deck' | 'cannons' | 'map' | 'crowsnest' | 'compass' | 'fishing' | 'journal';

export default function App() {
  const { play } = useAudio();
  const {
    state: gameState,
    addGold,
    addSupplies,
    addDiscovery,
    advanceTime,
    setHeading,
    catchFish,
    repairShip,
    buySupplies,
    fireAtKraken,
    dodge,
    tryLookout,
    restart,
    setPaused,
    speed,
    weatherLabel,
    timeLabel,
  } = useGameState();
  const [activeTab, setActiveTab] = useState<Tab>('deck');
  const [muted, setMuted] = useState(false);
  const [showIntro, setShowIntro] = useState(() => {
    try { return !window.localStorage.getItem('hylst-kraken-v1'); } catch { return true; }
  });
  const lastPhase = useRef(gameState.phase);
  const fmt = (value: number) => value.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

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
    setPaused(showIntro);
  }, [showIntro, setPaused]);

  useEffect(() => {
    if (lastPhase.current !== 'kraken' && gameState.phase === 'kraken') {
      play('kraken', 0.8);
    }
    lastPhase.current = gameState.phase;
  }, [gameState.phase, play]);

  const handleWheelTurn = useCallback((angle: number) => {
    setHeading(angle);
  }, [setHeading]);

  const handleFishCatch = useCallback((value: number) => {
    catchFish(value);
  }, [catchFish]);

  const handleSighting = useCallback((type: 'ship' | 'land' | 'whale' | 'dolphin', label: string) => {
    if (type === 'ship') {
      addGold(20);
    } else if (type === 'whale') {
      addSupplies(6);
    } else if (type === 'dolphin') {
      addSupplies(2);
    } else {
      addDiscovery(label);
    }
  }, [addGold, addSupplies, addDiscovery]);

  const toggleMuted = () => {
    const next = !muted;
    setMuted(next);
    setAudioMuted(next);
    if (!next) play('click', 0.3);
  };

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
          className="fixed inset-0 z-[70] overflow-y-auto bg-[#050b14]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="intro-title"
          onPointerDown={() => setShowIntro(false)}
        >
          <img src="./images/kraken.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="relative z-10 flex min-h-full items-center justify-center px-4 py-10">
            <div className="text-center">
              <p
                id="intro-title"
                className="text-5xl md:text-7xl font-bold text-amber-300 mb-4 tracking-widest"
                style={{ fontFamily: 'Georgia, serif', textShadow: '0 0 30px rgba(212,168,51,0.5)' }}
              >
                LA FUREUR
                <br />
                DU KRAKEN
              </p>
              <p className="text-amber-400/60 text-lg tracking-widest animate-pulse">
                Une odyssée maritime
              </p>
              <p className="text-amber-500/40 text-xs mt-6">Touchez l'écran pour larguer les amarres</p>
              <button
                type="button"
                autoFocus
                onClick={() => setShowIntro(false)}
                className="mt-5 min-h-11 rounded-lg border border-amber-600/60 bg-amber-900/60 px-5 py-2 text-sm font-bold text-amber-100 transition hover:bg-amber-800/80 active:scale-95"
              >
                Larguer les amarres
              </button>
            </div>
          </div>
        </div>
      )}

      <main
        className="relative z-10 flex flex-col items-center justify-center min-h-screen py-6 px-3 sm:px-4"
        inert={showIntro || gameState.phase === 'won' || gameState.phase === 'lost' ? true : undefined}
      >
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
                <div className="text-sm">{weatherLabel}</div>
              </div>
              <div className="text-amber-300 hidden md:block">
                <span className="text-amber-500/60 text-xs">Coque</span>
                <div className={`text-sm font-bold ${gameState.shipCondition < 35 ? 'text-red-400' : ''}`}>{gameState.shipCondition} %</div>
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
                onClick={() => advanceTime(true)}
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
                Graphismes, musique et bruitages générés par IA
              </p>
            </div>
          </div>

          <VoyageBanner state={gameState} speed={speed} weatherLabel={weatherLabel} timeLabel={timeLabel} onResume={() => advanceTime(true)} />

          <div
            className="grid grid-cols-4 gap-1 mb-4 px-1 sm:flex sm:flex-wrap sm:justify-center sm:px-2"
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
            {tabs.map(tab => {
              const krakenAlert = tab.key === 'cannons' && gameState.phase === 'kraken';
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  id={`tab-${tab.key}`}
                  aria-selected={activeTab === tab.key}
                  aria-controls="panneau-principal"
                  aria-label={krakenAlert ? `${tab.label}, Kraken en vue` : tab.label}
                  onClick={() => { play('click', 0.3); setActiveTab(tab.key); }}
                  className={`relative min-h-11 w-full min-w-11 px-1.5 py-2 sm:w-auto sm:px-4 rounded-lg text-[10px] sm:text-xs md:text-sm font-bold transition-all active:scale-95 ${
                    activeTab === tab.key
                      ? 'bg-amber-800 text-amber-100 shadow-lg border border-amber-600'
                      : 'text-amber-400/60 hover:text-amber-300 hover:bg-amber-900/40 border border-transparent'
                  }`}
                  style={{ fontFamily: 'Georgia, serif' }}
                >
                  <span aria-hidden="true" className="mr-1">{tab.icon}</span>
                  <span className="inline">{tab.label}</span>
                  {krakenAlert && (
                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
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

                <SteeringWheel onTurn={handleWheelTurn} resetKey={gameState.startedAt} initialAngle={gameState.heading} />

                <div className="w-full max-w-md grid grid-cols-3 gap-2 sm:gap-4 mt-4">
                  <div className="text-center p-3 bg-black/30 rounded-lg border border-amber-800/30">
                    <div className="text-2xl mb-1" aria-hidden="true">🧭</div>
                    <div className="text-amber-200 text-xs font-bold">{headingLabel(gameState.heading)}</div>
                    <div className="text-amber-500/50 text-xs">Cap</div>
                  </div>
                  <div className="text-center p-3 bg-black/30 rounded-lg border border-amber-800/30">
                    <div className="text-2xl mb-1" aria-hidden="true">💨</div>
                    <div className="text-amber-200 text-xs font-bold">{speed > 0 ? `${fmt(speed)} lieues` : 'À l\'arrêt'}</div>
                    <div className="text-amber-500/50 text-xs">Vitesse</div>
                  </div>
                  <div className="text-center p-3 bg-black/30 rounded-lg border border-amber-800/30">
                    <div className="text-2xl mb-1" aria-hidden="true">🏝️</div>
                    <div className="text-amber-200 text-xs font-bold">{fmt(gameState.distance)}</div>
                    <div className="text-amber-500/50 text-xs">Lieues</div>
                  </div>
                </div>

                <p className="max-w-md text-center text-xs text-amber-400/60">
                  Alignez la barre sur le cap visé pour avancer. La météo, le moral et les réserves changent la vitesse.
                </p>
              </div>
            )}

            {activeTab === 'cannons' && (
              <div className="flex flex-col items-center gap-6">
                <KrakenEncounter state={gameState} onFire={(side) => fireAtKraken(side)} onDodge={dodge} />
                <CannonStations side="port" combat={gameState.phase === 'kraken'} onFire={gameState.phase === 'kraken' ? (side) => fireAtKraken(side) : undefined} />
                <div className="w-full flex items-center justify-center gap-3" aria-hidden="true">
                  <div className="flex-1 h-px bg-gradient-to-r from-transparent via-red-800/40 to-transparent" />
                  <span className="text-red-500/40 text-xs">⚔️</span>
                  <div className="flex-1 h-px bg-gradient-to-l from-transparent via-red-800/40 to-transparent" />
                </div>
                <CannonStations side="starboard" combat={gameState.phase === 'kraken'} onFire={gameState.phase === 'kraken' ? (side) => fireAtKraken(side) : undefined} />
              </div>
            )}

            {activeTab === 'map' && <TreasureMap discoveries={gameState.discoveries} onDiscover={addDiscovery} />}

            {activeTab === 'crowsnest' && (
              <CrowsNest
                wheelAngle={gameState.heading}
                discoveryCount={gameState.discoveries.length}
                lookoutCount={gameState.lookoutDay === gameState.daysAtSea ? gameState.lookoutCount : 0}
                lookoutMax={3}
                onObserve={tryLookout}
                onSighting={handleSighting}
              />
            )}

            {activeTab === 'compass' && (
              <div className="flex flex-col items-center gap-6">
                <Compass heading={gameState.heading} targetBearing={gameState.targetBearing} distance={gameState.distance} />
              </div>
            )}

            {activeTab === 'fishing' && (
              <div className="flex flex-col items-center gap-4">
                <h3 className="text-amber-200 font-bold text-lg tracking-wider" style={{ fontFamily: 'Georgia, serif' }}>
                  🎣 Pêche en Haute Mer
                </h3>
                <FishingMiniGame onCatch={handleFishCatch} />
                <p className="max-w-md text-center text-xs text-amber-400/60">
                  Chaque prise rapporte des doublons et 4 % de vivres. Les réserves nourrissent l'équipage.
                </p>
              </div>
            )}

            {activeTab === 'journal' && (
              <div className="space-y-8">
                <TravelJournal gameState={gameState} onRestart={restart} />
                <ShipDetails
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

      {(gameState.phase === 'won' || gameState.phase === 'lost') && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="fin-voyage">
          <div className="w-full max-w-lg rounded-2xl border-2 border-amber-700/60 bg-gradient-to-b from-amber-950/95 to-black/95 p-6 text-center shadow-2xl">
            <div className="text-5xl" aria-hidden="true">{gameState.phase === 'won' ? '🏆' : '🌊'}</div>
            <h2 id="fin-voyage" className="mt-3 text-2xl font-black tracking-widest text-amber-200" style={{ fontFamily: 'Georgia, serif' }}>
              {gameState.phase === 'won' ? 'LE KRAKEN EST VAINCU' : 'LE NAVIRE A SOMBRÉ'}
            </h2>
            <p className="mt-2 text-sm text-amber-300/80">
              {gameState.phase === 'won'
                ? 'La fosse est libre. Votre nom entre dans les légendes du port de Tortuga.'
                : 'La mer a eu le dernier mot. L\'équipage attend un nouveau capitaine.'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-black/40 px-2 py-2">
                <div className="text-amber-500/60">Jours</div>
                <div className="font-bold text-amber-200">{gameState.daysAtSea}</div>
              </div>
              <div className="rounded-lg bg-black/40 px-2 py-2">
                <div className="text-amber-500/60">Or</div>
                <div className="font-bold text-amber-200">{gameState.gold}</div>
              </div>
              <div className="rounded-lg bg-black/40 px-2 py-2">
                <div className="text-amber-500/60">Prises</div>
                <div className="font-bold text-amber-200">{gameState.fishCaught}</div>
              </div>
              <div className="rounded-lg bg-black/40 px-2 py-2">
                <div className="text-amber-500/60">Touches</div>
                <div className="font-bold text-amber-200">{gameState.cannonHits}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={restart}
              autoFocus
              className="mt-5 min-h-12 rounded-xl border-2 border-amber-400 bg-amber-700/80 px-6 py-3 font-black tracking-wider text-white transition hover:bg-amber-600 active:scale-95"
            >
              Recommencer le voyage
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
