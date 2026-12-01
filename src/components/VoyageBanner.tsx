import type { GameState } from '../hooks/useGameState';
import { normalizeAngle } from '../utils/heading';

interface VoyageBannerProps {
  state: GameState;
  speed: number;
  weatherLabel: string;
  timeLabel: string;
  onResume: () => void;
}

function gap(a: number, b: number) {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return Math.min(diff, 360 - diff);
}

const fmt = (value: number, digits = 1) => value.toLocaleString('fr-FR', {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});

export default function VoyageBanner({ state, speed, weatherLabel, timeLabel, onResume }: VoyageBannerProps) {
  const total = 60;
  const progress = Math.max(0, Math.min(100, ((total - state.distance) / total) * 100));
  const gapValue = gap(state.heading, state.targetBearing);
  const onCourse = gapValue <= 35;
  const signed = ((state.targetBearing - state.heading + 540) % 360) - 180;
  const turnHint = onCourse
    ? 'Cap aligné'
    : signed > 0
      ? 'Tournez à tribord'
      : 'Tournez à bâbord';

  const phaseLabel = state.paused
    ? 'Le navire attend vos ordres'
    : state.phase === 'kraken'
      ? 'Combat contre le Kraken'
      : state.phase === 'won'
        ? 'Voyage accompli'
        : state.phase === 'lost'
          ? 'Navire perdu'
          : 'En route vers la fosse du Kraken';

  const hullTone = state.shipCondition < 35 ? 'text-red-300' : state.shipCondition < 65 ? 'text-amber-300' : 'text-emerald-300';

  return (
    <section
      className="mb-4 rounded-xl border-2 border-amber-800/50 bg-black/45 px-3 py-3 sm:px-5"
      aria-label="Etat du voyage"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-amber-500/60">Voyage</div>
          <div className="text-amber-200 font-bold text-sm sm:text-base" style={{ fontFamily: 'Georgia, serif' }}>
            {phaseLabel}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-amber-300/80">
          <span>{timeLabel}</span>
          <span aria-hidden="true">•</span>
          <span>{weatherLabel}</span>
          <span aria-hidden="true">•</span>
          <span>{state.daysAtSea} jour{state.daysAtSea > 1 ? 's' : ''} en mer</span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="h-8 w-12 overflow-hidden rounded" aria-hidden="true">
          <img src="./images/ship.webp" alt="" className="h-full w-full object-cover" />
        </div>
        <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-amber-950/80 border border-amber-800/40">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${progress}%`,
              background: state.phase === 'kraken'
                ? 'linear-gradient(90deg,#ef4444,#f59e0b)'
                : 'linear-gradient(90deg,#10b981,#fbbf24)',
            }}
          />
        </div>
        <div className="text-xl" aria-hidden="true">{state.phase === 'kraken' ? '🐙' : '🏝️'}</div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
        <div className="rounded-lg bg-amber-950/40 px-2 py-1.5">
          <div className="text-amber-500/60">Distance</div>
          <div className="font-bold text-amber-200">{fmt(state.distance)} lieues</div>
        </div>
        <div className="rounded-lg bg-amber-950/40 px-2 py-1.5">
          <div className="text-amber-500/60">Cap visé</div>
          <div className="font-bold text-amber-200">{Math.round(state.targetBearing)}°</div>
        </div>
        <div className="rounded-lg bg-amber-950/40 px-2 py-1.5">
          <div className="text-amber-500/60">Vitesse</div>
          <div className={`font-bold ${speed > 0 ? 'text-emerald-300' : 'text-amber-400'}`}>
            {speed > 0 ? `${fmt(speed)} lieues / 2 s` : 'À l\'arrêt'}
          </div>
        </div>
        <div className="rounded-lg bg-amber-950/40 px-2 py-1.5">
          <div className="text-amber-500/60">Barre</div>
          <div className={`font-bold ${onCourse ? 'text-emerald-300' : 'text-amber-300'}`}>{turnHint}</div>
        </div>
        <div className="rounded-lg bg-amber-950/40 px-2 py-1.5">
          <div className="text-amber-500/60">Coque</div>
          <div className={`font-bold ${hullTone}`}>{state.shipCondition} %</div>
        </div>
      </div>

      <p className="mt-2 text-center text-xs text-amber-300/80" aria-live="polite">
        {state.lastEvent}
      </p>
      {state.paused && (
        <div className="mt-2 text-center">
          <button
            type="button"
            onClick={onResume}
            className="min-h-11 rounded-lg border border-amber-500/60 bg-amber-800/70 px-4 py-2 text-xs font-bold text-amber-100 transition hover:bg-amber-700 active:scale-95"
          >
            Reprendre la navigation
          </button>
        </div>
      )}
    </section>
  );
}
