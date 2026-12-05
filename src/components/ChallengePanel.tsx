import { useEffect, useRef, useState } from 'react';
import type { Challenge } from '../game/types';

interface ChallengePanelProps {
  challenge: Challenge;
  onResolve: (success: boolean) => void;
}

const clamp = (value: number) => Math.max(0, Math.min(100, value));

export default function ChallengePanel({ challenge, onResolve }: ChallengePanelProps) {
  const [elapsed, setElapsed] = useState(0);
  const [correction, setCorrection] = useState(0);
  const correctionRef = useRef(0);
  const finished = useRef(false);
  const startedAt = useRef(performance.now());
  const onResolveRef = useRef(onResolve);

  useEffect(() => {
    onResolveRef.current = onResolve;
  }, [onResolve]);

  const durationMs = challenge.duration * 1000;
  const progress = Math.min(1, elapsed / durationMs);
  const base = 50 + Math.sin((elapsed / 1000) * 2) * 42;
  const sweep = 50 + 45 * Math.sin((elapsed / durationMs) * Math.PI * 2 - Math.PI / 2);
  const position = clamp(challenge.kind === 'steer' ? base + correction : sweep);
  const target = 50;
  const inZone = Math.abs(position - target) <= challenge.zone / 2;

  const finish = (success: boolean) => {
    if (finished.current) return;
    finished.current = true;
    onResolveRef.current(success);
  };

  const nudge = (delta: number) => {
    setCorrection((value) => {
      const next = clamp(value + delta);
      correctionRef.current = next;
      return next;
    });
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      const next = performance.now() - startedAt.current;
      setElapsed(next);
      if (next >= durationMs) {
        window.clearInterval(interval);
        if (challenge.kind === 'steer') {
          const currentBase = 50 + Math.sin((durationMs / 1000) * 2) * 42;
          finish(Math.abs(clamp(currentBase + correctionRef.current) - target) <= challenge.zone / 2);
        } else {
          finish(false);
        }
      }
    }, 40);
    return () => window.clearInterval(interval);
    // Le challenge ne doit pas redemarrer a chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = () => {
    if (finished.current) return;
    if (challenge.kind === 'steer') return;
    finish(inZone);
  };

  const isSteer = challenge.kind === 'steer';
  const isFish = challenge.kind === 'fish';

  return (
    <div className="challenge" aria-label={challenge.title}>
      <div className="challenge-head">
        <p className="kicker">{isSteer ? 'Épreuve de barre' : isFish ? 'Pêche' : 'Combat'}</p>
        <h2>{challenge.title}</h2>
        <p>{challenge.help}</p>
      </div>

      <div className="challenge-track" aria-hidden="true">
        <div className="challenge-zone" style={{ left: `${target - challenge.zone / 2}%`, width: `${challenge.zone}%` }} />
        {isSteer ? (
          <div className={`challenge-needle ${inZone ? 'is-good' : 'is-bad'}`} style={{ left: `${position}%` }} />
        ) : (
          <div className={`challenge-cursor ${inZone ? 'is-good' : ''}`} style={{ left: `${position}%` }}>
            {isFish ? <img src="./images/fish.webp" alt="" /> : <span className="crosshair" />}
          </div>
        )}
        <div className="challenge-limit" style={{ left: '50%' }} />
      </div>

      <div className="challenge-time" aria-hidden="true">
        <span style={{ width: `${progress * 100}%` }} />
      </div>

      {isSteer ? (
        <div className="challenge-actions">
          <button type="button" className="btn btn-risky" onClick={() => nudge(-10)}>
            Corriger à bâbord
          </button>
          <button type="button" className="btn btn-risky" onClick={() => nudge(10)}>
            Corriger à tribord
          </button>
        </div>
      ) : (
        <div className="challenge-actions">
          <button type="button" className="btn btn-primary btn-wide" onClick={tap}>
            {isFish ? 'Ferrer' : 'Tirer'}
          </button>
        </div>
      )}
      <p className="challenge-hint" aria-live="polite">
        {isSteer ? 'Gardez l\'aiguille dans la zone claire jusqu\'au bout.' : 'Une seule tentative. Touchez au bon moment.'}
      </p>
    </div>
  );
}
