import { PREPARATIONS, ROUTES } from '../game/content';
import type { GameState } from '../game/types';

interface HarborPanelProps {
  state: GameState;
  onPrepare: (id: 'supplies' | 'hull' | 'powder' | 'lookout') => void;
  onRoute: (route: 'brisants' | 'brumes') => void;
  onSail: () => void;
}

export default function HarborPanel({ state, onPrepare, onRoute, onSail }: HarborPanelProps) {
  return (
    <section className="panel harbor-panel">
      <p className="kicker">Acte I · Tortuga</p>
      <h2>Préparer le navire</h2>
      <p className="panel-text">
        Le soleil se lève sur les quais. Cent doublons en poche, un navire à radouber et une route à choisir.
        Ce que vous laissez à terre pourrait vous manquer avant la Fosse.
      </p>

      <div className="harbor-grid">
        {PREPARATIONS.map((item) => {
          const done = state.preparations[item.id];
          const atCap = item.id === 'hull'
            ? state.resources.hull >= 100
            : item.id === 'supplies'
              ? state.resources.supplies >= 100
              : item.id === 'powder'
                ? state.resources.powder >= 100
                : state.lookouts >= 2;
          const affordable = state.resources.gold >= item.cost && !atCap;
          return (
            <article className={`prep-card ${done ? 'is-done' : ''}`} key={item.id}>
              <div className="prep-card-head">
                <h3>{item.label}</h3>
                <span className="prep-cost">{item.cost} or</span>
              </div>
              <p>{item.description}</p>
              <div className="prep-card-foot">
                <span className="prep-effect">{item.effect}</span>
                <button
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => onPrepare(item.id)}
                  disabled={done || !affordable}
                  aria-label={`${item.label} pour ${item.cost} or`}
                >
                  {done ? 'À bord' : atCap ? 'Plein' : !affordable ? 'Trop cher' : 'Charger'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="route-choice">
        <div className="route-choice-head">
          <p className="kicker">Choisir une route</p>
          <span className="route-choice-help">Le milieu du voyage change selon votre choix.</span>
        </div>
        <div className="route-cards">
          {(['brisants', 'brumes'] as const).map((route) => {
            const info = ROUTES[route];
            const selected = state.route === route;
            return (
              <button
                type="button"
                key={route}
                className={`route-card ${selected ? 'is-selected' : ''}`}
                onClick={() => onRoute(route)}
                aria-pressed={selected}
              >
                <span className="route-card-kicker">{info.short}</span>
                <strong>{info.name}</strong>
                <span>{info.description}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="harbor-footer">
        <p className="panel-footnote">
          {state.route
            ? `Route choisie : ${ROUTES[state.route].name}. Il reste ${state.resources.gold} or.`
            : 'Choisissez une route pour larguer les amarres.'}
        </p>
        <button type="button" className="btn btn-primary" onClick={onSail} disabled={!state.route}>
          Larguer les amarres
        </button>
      </div>
    </section>
  );
}
