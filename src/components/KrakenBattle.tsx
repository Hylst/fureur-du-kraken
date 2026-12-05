import { useEffect, useRef, useState } from 'react';
import { KRAKEN_TEXT } from '../game/content';
import type { GameState } from '../game/types';

interface KrakenBattleProps {
  state: GameState;
  onFire: (side: 'port' | 'starboard') => void;
  onWeak: (success: boolean) => void;
  onDodge: () => void;
  onEye: (success: boolean) => void;
}

const WEAK_POINTS = [28, 50, 72];

export default function KrakenBattle({ state, onFire, onWeak, onDodge, onEye }: KrakenBattleProps) {
  const kraken = state.kraken;
  const [, setNow] = useState(Date.now());
  const [reticle, setReticle] = useState(12);
  const direction = useRef(1);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (kraken?.phase !== 2) return;
    const interval = window.setInterval(() => {
      setReticle((current) => {
        let next = current + direction.current * 0.85;
        if (next >= 100) {
          next = 100;
          direction.current = -1;
        }
        if (next <= 0) {
          next = 0;
          direction.current = 1;
        }
        return next;
      });
    }, 40);
    return () => window.clearInterval(interval);
  }, [kraken?.phase]);

  if (!kraken) return null;

  const now = Date.now();
  const attackLeft = Math.max(0, kraken.windowEnd - now);
  const dodgeLeft = Math.max(0, kraken.dodgeUntil - now);
  const eyeLeft = Math.max(0, kraken.eyeUntil - now);
  const weak = WEAK_POINTS[kraken.weakPoint] ?? 50;
  const inZone = Math.abs(reticle - weak) <= 7;
  const phase = KRAKEN_TEXT[kraken.phase];

  return (
    <section className="panel kraken-panel" aria-label="Combat contre le Kraken">
      <div className="kraken-head">
        <div>
          <p className="kicker">Acte III · La Fosse</p>
          <h2>{phase.title}</h2>
        </div>
        <div className="phase-track" role="group" aria-label={`Phase ${kraken.phase} sur 3`}>
          {[1, 2, 3].map((step) => (
            <span key={step} className={step === kraken.phase ? 'is-current' : step < kraken.phase ? 'is-done' : ''}>
              {step}
            </span>
          ))}
        </div>
      </div>
      <p className="panel-text">{phase.text}</p>
      <p className="kraken-message" aria-live="polite">{kraken.message}</p>

      {kraken.phase === 1 && (
        <>
          <div className="phase-progress" role="progressbar" aria-label={`Tentacules ${kraken.hits} sur ${kraken.target}`} aria-valuemin={0} aria-valuemax={kraken.target} aria-valuenow={kraken.hits}>
            <span style={{ width: `${(kraken.hits / kraken.target) * 100}%` }} />
          </div>
          <div className="cannon-grid">
            <button
              type="button"
              className={`btn btn-cannon ${kraken.side === 'port' ? 'is-target' : ''}`}
              data-side="port"
              onClick={() => onFire('port')}
              aria-label="Tirer au canon bâbord"
            >
              Canon bâbord
            </button>
            <button
              type="button"
              className={`btn btn-cannon ${kraken.side === 'starboard' ? 'is-target' : ''}`}
              data-side="starboard"
              onClick={() => onFire('starboard')}
              aria-label="Tirer au canon tribord"
            >
              Canon tribord
            </button>
          </div>
          <div className="window-bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (attackLeft / 4000) * 100)}%` }} />
          </div>
          <p className="panel-footnote">Le tentacule frappe dans {Math.ceil(attackLeft / 1000)} s.</p>
        </>
      )}

      {kraken.phase === 2 && (
        <>
          <div className="target-scope" aria-hidden="true">
            <div className="scope-art" style={{ backgroundImage: "url('./images/kraken.webp')" }} />
            {WEAK_POINTS.map((point, index) => (
              <span
                key={point}
                className={`weak-point ${index === kraken.weakPoint ? 'is-active' : ''}`}
                style={{ left: `${point}%` }}
              />
            ))}
            <span className={`scope-reticle ${inZone ? 'is-good' : ''}`} style={{ left: `${reticle}%` }} />
          </div>
          <div className="phase-progress" role="progressbar" aria-label={`Points faibles ${kraken.hits} sur ${kraken.target}`} aria-valuemin={0} aria-valuemax={kraken.target} aria-valuenow={kraken.hits}>
            <span style={{ width: `${(kraken.hits / kraken.target) * 100}%` }} />
          </div>
          <button type="button" className="btn btn-primary btn-wide" onClick={() => onWeak(inZone)}>
            Tirer sur le point faible
          </button>
          <p className="panel-footnote">
            Le réticule balaie la carapace. Tirez quand il croise le point qui luit.
          </p>
        </>
      )}

      {kraken.phase === 3 && (
        <>
          <div className={`eye-scope ${kraken.eyeOpen ? 'is-open' : ''}`} aria-hidden="true">
            <div className="eye-art" style={{ backgroundImage: "url('./images/kraken.webp')" }} />
            <span className="eye-glow" />
            {kraken.eyeOpen && <span className="eye-reticle" />}
          </div>
          {kraken.eyeOpen ? (
            <button type="button" className="btn btn-primary btn-wide" onClick={() => onEye(true)}>
              Tirer dans l'œil
            </button>
          ) : (
            <button type="button" className="btn btn-risky btn-wide" onClick={onDodge}>
              Esquiver le balayage
            </button>
          )}
          <div className="window-bar" aria-hidden="true">
            <span style={{ width: `${kraken.eyeOpen ? Math.min(100, (eyeLeft / 3000) * 100) : Math.min(100, (dodgeLeft / 2500) * 100)}%` }} />
          </div>
          <p className="panel-footnote">
            {kraken.eyeOpen
              ? `L'œil est ouvert. Il se referme dans ${Math.ceil(eyeLeft / 1000)} s.`
              : `Le tentacule balaie le pont dans ${Math.ceil(dodgeLeft / 1000)} s.`}
          </p>
        </>
      )}

      <div className="kraken-stats">
        <span>Coque <strong>{state.resources.hull}</strong></span>
        <span>Poudre <strong>{state.resources.powder}</strong></span>
        <span>Phase <strong>{kraken.phase} / 3</strong></span>
      </div>
    </section>
  );
}
