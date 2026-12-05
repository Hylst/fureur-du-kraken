import { END_TEXT } from '../game/content';
import type { GameState } from '../game/types';

interface EndScreenProps {
  state: GameState;
  onRestart: () => void;
  onRetry: () => void;
}

export default function EndScreen({ state, onRestart, onRetry }: EndScreenProps) {
  const won = state.phase === 'won';
  const text = won ? END_TEXT.won : END_TEXT.lost;
  const canRetry = !won && !!state.kraken;
  const steps = Math.min(4, state.leg);

  return (
    <div className={`end-screen ${won ? 'is-won' : 'is-lost'}`} role="dialog" aria-modal="true" aria-labelledby="end-title">
      <img className="end-art" src={won ? './images/kraken.webp' : './images/wreck.webp'} alt="" />
      <div className="end-shade" aria-hidden="true" />
      <div className="end-content">
        <p className="kicker">{won ? 'La Fosse est libre' : 'Le voyage s\'arrête'}</p>
        <h2 id="end-title">{text.title}</h2>
        <p>{text.text}</p>
        <dl className="end-stats">
          <div><dt>Or</dt><dd>{state.resources.gold}</dd></div>
          <div><dt>Coque</dt><dd>{state.resources.hull}</dd></div>
          <div><dt>Équipage</dt><dd>{state.resources.crew}</dd></div>
          <div><dt>Escales</dt><dd>{steps} / 4</dd></div>
        </dl>
        <div className="end-actions">
          {canRetry && (
            <button type="button" className="btn btn-primary" onClick={onRetry} autoFocus>
              Reprendre le combat
            </button>
          )}
          <button type="button" className={`btn ${canRetry ? 'btn-quiet' : 'btn-primary'}`} onClick={onRestart} autoFocus={!canRetry}>
            Recommencer le voyage
          </button>
        </div>
        <p className="intro-credits">
          Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes générés par IA.
        </p>
      </div>
    </div>
  );
}
