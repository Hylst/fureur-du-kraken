import { useEffect, useState } from 'react';
import type { CannonSide, GameState } from '../hooks/useGameState';

interface KrakenEncounterProps {
  state: GameState;
  onFire: (side: CannonSide) => boolean;
  onDodge: () => boolean;
}

const fmt = (value: number) => value.toLocaleString('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export default function KrakenEncounter({ state, onFire, onDodge }: KrakenEncounterProps) {
  const [, force] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => force(n => n + 1), 250);
    return () => window.clearInterval(interval);
  }, []);

  if (state.phase !== 'kraken') return null;

  const now = Date.now();
  const fireLeft = Math.max(0, 1200 - (now - state.lastFireAt));
  const dodgeLeft = Math.max(0, 4000 - (now - state.lastDodgeAt));
  const attackLeft = Math.max(0, state.nextAttackAt - now);
  const dodging = now < state.dodgeUntil;
  const hpPct = Math.max(0, Math.min(100, (state.krakenHp / state.krakenMaxHp) * 100));
  const activeSideLabel = state.krakenSide === 'port' ? 'bâbord' : 'tribord';

  return (
    <section
      className="mb-5 w-full rounded-xl border-2 border-red-800/60 bg-gradient-to-b from-red-950/60 to-black/70 p-4 text-center"
      aria-label="Combat contre le Kraken"
    >
      <img
        src="./images/kraken.webp"
        alt=""
        className="mb-3 h-32 w-full rounded-lg object-cover sm:h-44"
        loading="eager"
      />
      <div className="flex items-center justify-center gap-3">
        <span className="text-4xl" aria-hidden="true">🐙</span>
        <div>
          <h3 className="text-lg font-black tracking-widest text-red-200" style={{ fontFamily: 'Georgia, serif' }}>
            LE KRAKEN
          </h3>
          <p className="text-xs text-red-300/70">
            Le tentacule frappe à <strong className="text-amber-200">{activeSideLabel}</strong>. Visez le bon canon, esquivez le reste.
          </p>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-red-200/80">
          <span>Vie du Kraken</span>
          <span aria-live="polite">{state.krakenHp} / {state.krakenMaxHp}</span>
        </div>
        <div className="mt-1 h-4 overflow-hidden rounded-full border border-red-900/60 bg-black/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 transition-all duration-300"
            style={{ width: `${hpPct}%` }}
          />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-lg bg-black/40 px-2 py-1.5">
          <div className="text-red-300/60">Coque</div>
          <div className={`font-bold ${state.shipCondition < 35 ? 'text-red-300' : 'text-amber-200'}`}>{state.shipCondition} %</div>
        </div>
        <div className="rounded-lg bg-black/40 px-2 py-1.5">
          <div className="text-red-300/60">Touches</div>
          <div className="font-bold text-amber-200">{state.cannonHits}</div>
        </div>
        <div className="rounded-lg bg-black/40 px-2 py-1.5">
          <div className="text-red-300/60">Attaque</div>
          <div className="font-bold text-amber-200">{attackLeft > 0 ? `${fmt(attackLeft / 1000)} s` : 'Maintenant'}</div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onFire('port')}
          disabled={fireLeft > 0}
          className={`min-h-12 rounded-xl border-2 px-3 py-3 text-sm font-black tracking-wider text-white transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
            state.krakenSide === 'port'
              ? 'border-amber-300 bg-red-700/90 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
              : 'border-red-900 bg-red-950/70'
          }`}
        >
          {fireLeft > 0 ? `Rechargement ${fmt(fireLeft / 1000)} s` : '💥 CANON BÂBORD'}
        </button>
        <button
          type="button"
          onClick={() => onFire('starboard')}
          disabled={fireLeft > 0}
          className={`min-h-12 rounded-xl border-2 px-3 py-3 text-sm font-black tracking-wider text-white transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
            state.krakenSide === 'starboard'
              ? 'border-amber-300 bg-red-700/90 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
              : 'border-red-900 bg-red-950/70'
          }`}
        >
          {fireLeft > 0 ? `Rechargement ${fmt(fireLeft / 1000)} s` : '💥 CANON TRIBORD'}
        </button>
      </div>

      <button
        type="button"
        onClick={onDodge}
        disabled={dodgeLeft > 0}
        className={`mt-2 min-h-12 w-full rounded-xl border-2 px-5 py-3 font-black tracking-wider transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
          dodging
            ? 'border-emerald-300 bg-emerald-700/80 text-white'
            : 'border-amber-400 bg-amber-800/70 text-amber-100 hover:bg-amber-700'
        }`}
      >
        {dodging ? '🛡 ESQUIVE ACTIVE' : dodgeLeft > 0 ? `Esquive ${fmt(dodgeLeft / 1000)} s` : '🧭 ESQUIVER'}
      </button>
      <p className="mt-2 text-[11px] text-red-300/60">{state.lastEvent}</p>
    </section>
  );
}
