import { useEffect, useRef } from 'react';
import { currentNode, ROUTES } from '../game/content';
import type { GameState } from '../game/types';

interface CarnetProps {
  state: GameState;
  onClose: () => void;
}

const MAP_POINTS = [
  { x: 8, y: 70 },
  { x: 24, y: 54 },
  { x: 40, y: 63 },
  { x: 56, y: 40 },
  { x: 72, y: 49 },
  { x: 88, y: 27 },
];

const TONE_LABELS = {
  info: 'Note',
  good: 'Bonne nouvelle',
  bad: 'Alerte',
  epic: 'Légende',
};

export default function Carnet({ state, onClose }: CarnetProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const route = state.route ? ROUTES[state.route] : null;
  const nodes = route?.nodes ?? ['Tortuga', '?', '?', '?', '?', 'La Fosse'];
  const current = currentNode(state);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="carnet-backdrop" role="dialog" aria-modal="true" aria-labelledby="carnet-title">
      <div className="carnet" style={{ backgroundImage: "url('./images/parchment.webp')" }}>
        <button ref={closeRef} type="button" className="carnet-close" onClick={onClose} aria-label="Fermer le carnet">
          Fermer
        </button>
        <p className="kicker">Carnet de bord</p>
        <h2 id="carnet-title">La route et le journal</h2>

        <section className="carnet-map-section" aria-labelledby="carnet-map-title">
          <h3 id="carnet-map-title">La route</h3>
          <div className="carnet-map">
            <svg className="carnet-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline
                points={MAP_POINTS.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="none"
                stroke="rgba(62, 43, 16, 0.55)"
                strokeWidth="0.8"
                strokeDasharray="2 2"
              />
            </svg>
            {MAP_POINTS.map((point, index) => (
              <div
                key={index}
                className={`map-node ${index === current ? 'is-current' : ''} ${index < current ? 'is-passed' : ''}`}
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
              >
                <span className="map-dot" aria-hidden="true" />
                <span className="map-label">{nodes[index] ?? '?'}</span>
              </div>
            ))}
          </div>
          <p className="carnet-note">
            {route
              ? `${route.name} : ${route.description}`
              : 'Aucune route choisie. Tortuga attend vos ordres.'}
          </p>
        </section>

        <div className="carnet-columns">
          <section aria-labelledby="carnet-log-title">
            <h3 id="carnet-log-title">Le journal</h3>
            <ol className="journal-list">
              {state.log.slice(0, 14).map((entry) => (
                <li key={entry.id} className={`journal-entry tone-${entry.tone}`}>
                  <span className="journal-tone">{TONE_LABELS[entry.tone]}</span>
                  <span>{entry.text}</span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="carnet-rules-title">
            <h3 id="carnet-rules-title">Les règles du bord</h3>
            <ul className="rules-list">
              <li><strong>Coque</strong> : à zéro, le navire sombre.</li>
              <li><strong>Équipage</strong> : à zéro, la mutinerie éclate.</li>
              <li><strong>Vivres</strong> : chaque étape en consomme. La pêche peut refaire le plein.</li>
              <li><strong>Poudre</strong> : chaque tir au canon en coûte. Sans poudre, les tirs sont faibles.</li>
              <li><strong>Vigie</strong> : envoyez-la pour révéler un chenal ou un cap.</li>
              <li><strong>Kraken</strong> : trois phases. Lisez le message, visez le bon canon, esquivez, frappez l'œil.</li>
            </ul>
            <p className="carnet-note">
              Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes générés par IA.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
