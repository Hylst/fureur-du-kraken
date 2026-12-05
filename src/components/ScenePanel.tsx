import type { GameState } from '../game/types';
import ChallengePanel from './ChallengePanel';

interface ScenePanelProps {
  state: GameState;
  onChoose: (choiceId: string) => void;
  onLookout: () => void;
  onResolve: (success: boolean) => void;
  onNext: () => void;
}

const DELTA_LABELS: Record<string, string> = {
  hull: 'coque',
  crew: 'équipage',
  supplies: 'vivres',
  powder: 'poudre',
  gold: 'or',
};

const TONE_CLASS = {
  safe: 'btn-safe',
  risky: 'btn-risky',
  bold: 'btn-bold',
} as const;

export default function ScenePanel({ state, onChoose, onLookout, onResolve, onNext }: ScenePanelProps) {
  const event = state.event;
  if (!event) return null;

  if (state.outcome) {
    const outcome = state.outcome;
    const deltas = Object.entries(outcome.deltas).filter(([, value]) => value !== 0);
    return (
      <section className={`panel outcome outcome-${outcome.tone}`} aria-live="polite">
        <p className="kicker">Résultat</p>
        <h2>{outcome.title}</h2>
        <p className="panel-text">{outcome.text}</p>
        {deltas.length > 0 && (
          <ul className="delta-list" aria-label="Effets sur les ressources">
            {deltas.map(([key, value]) => (
              <li key={key} className={Number(value) > 0 ? 'is-up' : 'is-down'}>
                {DELTA_LABELS[key] ?? key} {Number(value) > 0 ? '+' : ''}{value}
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="btn btn-primary btn-wide" onClick={onNext} autoFocus>
          Continuer
        </button>
      </section>
    );
  }

  if (state.activeChoice) {
    const choice = event.choices.find((item) => item.id === state.activeChoice);
    if (choice?.challenge) {
      return (
        <section className="panel">
          <ChallengePanel key={`${event.id}-${choice.id}`} challenge={choice.challenge} onResolve={onResolve} />
        </section>
      );
    }
  }

  return (
    <section className="panel">
      <p className="kicker">{event.kicker}</p>
      <h2>{event.title}</h2>
      <p className="panel-text">{event.text}</p>
      <div className="choices" role="group" aria-label="Choix">
        {event.choices.map((choice, index) => (
          <button
            key={choice.id}
            type="button"
            className={`btn choice ${TONE_CLASS[choice.tone]}`}
            onClick={() => {
              if (choice.id === 'lookout') onLookout();
              else onChoose(choice.id);
            }}
            disabled={choice.disabled}
            data-choice={choice.id}
            autoFocus={index === 0 && !choice.disabled}
          >
            <span className="choice-label">
              <span className="choice-key" aria-hidden="true">{index + 1}</span>
              {choice.label}
            </span>
            <span className="choice-hint">{choice.disabled && choice.reason ? choice.reason : choice.hint}</span>
          </button>
        ))}
      </div>
      <p className="panel-footnote">Chaque décision laisse une trace dans le journal de bord.</p>
    </section>
  );
}
