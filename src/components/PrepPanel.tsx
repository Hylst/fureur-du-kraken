import { PREP } from '../game/content';
import type { GameState } from '../game/types';

interface PrepPanelProps {
  state: GameState;
  onBuy: (id: 'hull' | 'powder' | 'crew') => void;
  onStart: () => void;
}

const ITEMS = [
  { id: 'hull' as const, label: 'Calfater la coque', effect: '+20 coque', cost: 25 },
  { id: 'powder' as const, label: 'Descendre de la poudre', effect: '+20 poudre', cost: 20 },
  { id: 'crew' as const, label: 'Double ration', effect: '+15 équipage', cost: 15 },
];

export default function PrepPanel({ state, onBuy, onStart }: PrepPanelProps) {
  return (
    <section className="panel prep-panel">
      <p className="kicker">{PREP.kicker}</p>
      <h2>{PREP.title}</h2>
      <p className="panel-text">{PREP.text}</p>

      <div className="prep-strip">
        {ITEMS.map((item) => {
          const atCap = state.resources[item.id] >= 100;
          const affordable = state.resources.gold >= item.cost && !atCap;
          return (
            <button
              type="button"
              key={item.id}
              className="prep-buy"
              onClick={() => onBuy(item.id)}
              disabled={!affordable}
              aria-label={`${item.label}, ${item.effect}, ${item.cost} or`}
            >
              <span>{item.label}</span>
              <strong>{item.effect}</strong>
              <em>{atCap ? 'Plein' : `${item.cost} or`}</em>
            </button>
          );
        })}
      </div>

      <p className="panel-footnote">
        La poudre paie les tirs. La coque encaisse les tentacules. L'équipage tient les canons.
        Il reste {state.resources.gold} or.
      </p>

      <button type="button" className="btn btn-primary btn-wide" onClick={onStart}>
        Approcher de la Fosse
      </button>
    </section>
  );
}
