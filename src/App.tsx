import { useEffect, useRef, useState } from 'react';
import Carnet from './components/Carnet';
import EndScreen from './components/EndScreen';
import HarborPanel from './components/HarborPanel';
import Hud from './components/Hud';
import Intro from './components/Intro';
import KrakenBattle from './components/KrakenBattle';
import PrepPanel from './components/PrepPanel';
import RouteStrip from './components/RouteStrip';
import ScenePanel from './components/ScenePanel';
import Stage from './components/Stage';
import { SCENES } from './game/content';
import type { GameState } from './game/types';
import { useGame } from './hooks/useGame';
import { setAudioMuted, startAmbient, useAudio } from './hooks/useAudio';

const EVENT_SCENES: Record<string, keyof typeof SCENES> = {
  storm: 'storm',
  reef: 'reef',
  fog: 'fog',
  fishing: 'fishing',
  pirate: 'pirate',
};

function sceneFor(state: GameState): { image: string; alt: string; weather: 'storm' | 'fog' | 'none' } {
  if (state.phase === 'harbor') return { ...SCENES.harbor, weather: 'none' };
  if (state.phase === 'prep') return { ...SCENES.kraken, weather: 'fog' };
  if (state.phase === 'kraken' || state.phase === 'won') return { ...SCENES.kraken, weather: 'storm' };
  if (state.phase === 'lost') return { ...SCENES.wreck, weather: 'none' };
  if (state.event) {
    const key = EVENT_SCENES[state.event.id] ?? 'calm';
    return { ...SCENES[key], weather: key === 'storm' ? 'storm' : key === 'fog' ? 'fog' : 'none' };
  }
  return { ...SCENES.calm, weather: 'none' };
}

export default function App() {
  const game = useGame();
  const { play } = useAudio();
  const [muted, setMuted] = useState(false);
  const [carnetOpen, setCarnetOpen] = useState(false);
  const lastPhase = useRef(game.state.phase);
  const state = game.state;
  const scene = sceneFor(state);
  const inGame = !game.intro && state.phase !== 'won' && state.phase !== 'lost';
  const overlayOpen = game.intro || carnetOpen || state.phase === 'won' || state.phase === 'lost';

  useEffect(() => {
    if (muted) return;
    const start = () => {
      startAmbient(0.22);
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
    window.addEventListener('pointerdown', start);
    window.addEventListener('keydown', start);
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, [muted]);

  useEffect(() => {
    setAudioMuted(muted);
  }, [muted]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = overlayOpen ? 'hidden' : previous;
    return () => {
      document.body.style.overflow = previous;
    };
  }, [overlayOpen]);

  useEffect(() => {
    if (lastPhase.current !== state.phase) {
      if (state.phase === 'won') play('loot', 0.8);
      if (state.phase === 'lost') play('splash', 0.7);
    }
    lastPhase.current = state.phase;
  }, [state.phase, play]);

  useEffect(() => {
    if (overlayOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (carnetOpen) setCarnetOpen(false);
        return;
      }
      if (state.phase !== 'sailing' || !state.event || state.outcome || state.activeChoice) return;
      if (!/^[1-9]$/.test(event.key)) return;
      const choice = state.event.choices[Number(event.key) - 1];
      if (!choice || choice.disabled) return;
      event.preventDefault();
      if (choice.id === 'lookout') game.lookout();
      else game.choose(choice.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlayOpen, carnetOpen, state.phase, state.event, state.outcome, state.activeChoice, game]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    if (!next) play('click', 0.35);
  };

  return (
    <div className="app-shell">
      <div className="page-aura" aria-hidden="true" />

      {inGame && (
        <Hud
          state={state}
          muted={muted}
          onToggleSound={toggleSound}
          onOpenCarnet={() => setCarnetOpen(true)}
        />
      )}

      <main className={`game-main ${state.phase === 'kraken' ? 'is-boss' : ''}`} inert={overlayOpen ? true : undefined}>
        <div className="stage-wrap">
          <Stage scene={scene.image} alt={scene.alt} weather={scene.weather} priority>
            {state.phase !== 'lost' && <RouteStrip state={state} />}
            {state.phase === 'kraken' && (
              <div className="boss-banner">
                <span>La Fosse</span>
                <strong>Le Kraken</strong>
              </div>
            )}
          </Stage>
        </div>

        <div className="panel-wrap">
          {state.phase === 'harbor' && (
            <HarborPanel
              state={state}
              onPrepare={game.prepare}
              onRoute={game.chooseRoute}
              onSail={game.setSail}
            />
          )}
          {state.phase === 'sailing' && (
            <ScenePanel
              state={state}
              onChoose={game.choose}
              onLookout={game.lookout}
              onResolve={game.resolve}
              onNext={game.next}
            />
          )}
          {state.phase === 'prep' && (
            <PrepPanel state={state} onBuy={game.buyPrep} onStart={game.startKraken} />
          )}
          {state.phase === 'kraken' && (
            <KrakenBattle
              state={state}
              onFire={game.fire}
              onWeak={game.weak}
              onDodge={game.dodge}
              onEye={game.eye}
            />
          )}
        </div>

        <footer className="site-foot">
          Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes, musique et bruitages générés par IA.
        </footer>
      </main>

      {game.intro && (
        <Intro hasSave={game.savedGame} onNew={game.newGame} onContinue={game.continueGame} />
      )}

      {!game.intro && (state.phase === 'won' || state.phase === 'lost') && (
        <EndScreen state={state} onRestart={game.newGame} onRetry={game.retry} />
      )}

      {carnetOpen && <Carnet state={state} onClose={() => setCarnetOpen(false)} />}
    </div>
  );
}
