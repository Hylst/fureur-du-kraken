import type { GameState, ResourceKey } from '../game/types';
import { objectiveFor } from '../game/content';

interface HudProps {
  state: GameState;
  muted: boolean;
  onToggleSound: () => void;
  onOpenCarnet: () => void;
}

const LABELS: Record<ResourceKey, string> = {
  hull: 'Coque',
  crew: 'Équipage',
  supplies: 'Vivres',
  powder: 'Poudre',
};

const ACT_NAMES: Record<number, string> = {
  1: 'Tortuga',
  2: 'La traversée',
  3: 'La Fosse',
};

export default function Hud({ state, muted, onToggleSound, onOpenCarnet }: HudProps) {
  const resources = (['hull', 'crew', 'supplies', 'powder'] as ResourceKey[]).map((key) => ({
    key,
    label: LABELS[key],
    value: state.resources[key],
  }));

  return (
    <header className="hud">
      <div className="hud-brand">
        <p className="hud-act">Acte {state.act} · {ACT_NAMES[state.act]}</p>
        <h1 className="hud-title">La Fureur du Kraken</h1>
        <p className="hud-objective">{objectiveFor(state)}</p>
      </div>

      <div className="hud-resources" aria-label="Ressources du navire">
        {resources.map((resource) => {
          const tone = resource.value <= 20 ? 'low' : resource.value <= 45 ? 'warn' : 'ok';
          return (
            <div className={`stat stat-${resource.key} stat-${tone}`} key={resource.key}>
              <div className="stat-head">
                <span>{resource.label}</span>
                <strong>{resource.value}</strong>
              </div>
              <div
                className="stat-track"
                role="progressbar"
                aria-label={resource.label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={resource.value}
              >
                <span className="stat-fill" style={{ width: `${resource.value}%` }} />
              </div>
            </div>
          );
        })}
        <div className="stat stat-gold">
          <div className="stat-head">
            <span>Or</span>
            <strong>{state.resources.gold}</strong>
          </div>
          <div className="gold-rule" aria-hidden="true" />
        </div>
      </div>

      <div className="hud-actions">
        <button type="button" className="btn btn-quiet" onClick={onOpenCarnet}>
          Carnet
        </button>
        <button
          type="button"
          className="btn btn-quiet"
          onClick={onToggleSound}
          aria-pressed={muted}
          aria-label={muted ? 'Activer le son' : 'Couper le son'}
        >
          {muted ? 'Son coupé' : 'Son'}
        </button>
      </div>
    </header>
  );
}
