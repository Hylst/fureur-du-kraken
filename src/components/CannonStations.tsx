import { useState, useCallback, useEffect, useRef } from 'react';
import { useAudio } from '../hooks/useAudio';
import type { CannonSide } from '../hooks/useGameState';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface SmokePuff {
  id: number;
  cannonIndex: number;
}

interface Cannonball {
  id: number;
  cannonIndex: number;
}

const CANNON_NAMES = ['Folie du Capitaine', 'Morsure du Kraken', 'Davy Jones'];

export default function CannonStations({ side, combat = false, onFire }: { side: CannonSide; combat?: boolean; onFire?: (side: CannonSide) => boolean }) {
  const { play } = useAudio();
  const reducedMotion = usePrefersReducedMotion();
  const [firing, setFiring] = useState<boolean[]>([false, false, false]);
  const [smoke, setSmoke] = useState<SmokePuff[]>([]);
  const [cannonballs, setCannonballs] = useState<Cannonball[]>([]);
  const [score, setScore] = useState(0);
  const [ammo, setAmmo] = useState([10, 10, 10]);
  const smokeIdCounter = useRef(0);
  const ballIdCounter = useRef(0);
  const timers = useRef<number[]>([]);

  const later = useCallback((action: () => void, delay: number) => {
    const id = window.setTimeout(action, delay);
    timers.current.push(id);
  }, []);

  useEffect(() => () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    document.body.classList.remove('shake');
  }, []);

  const fireCannon = useCallback((index: number) => {
    if (ammo[index] <= 0 || firing[index]) return;
    if (onFire && !onFire(side)) return;

    play('fire', 0.8);
    if (!reducedMotion) {
      document.body.classList.add('shake');
      later(() => document.body.classList.remove('shake'), 500);
    }

    setAmmo(prev => {
      const next = [...prev];
      next[index] = Math.max(0, next[index] - 1);
      return next;
    });

    setFiring(prev => {
      const next = [...prev];
      next[index] = true;
      return next;
    });

    const smokeId = smokeIdCounter.current++;
    const puffs: SmokePuff[] = Array.from({ length: 5 }, (_, i) => ({
      id: smokeId * 100 + i,
      cannonIndex: index,
    }));
    setSmoke(prev => [...prev, ...puffs]);

    const ballId = ballIdCounter.current++;
    setCannonballs(prev => [...prev, { id: ballId, cannonIndex: index }]);

    later(() => {
      setFiring(prev => {
        const next = [...prev];
        next[index] = false;
        return next;
      });
    }, 500);

    later(() => {
      setSmoke(prev => prev.filter(s => s.id < smokeId * 100 || s.id >= (smokeId + 1) * 100));
    }, 1500);

    later(() => {
      setCannonballs(prev => prev.filter(b => b.id !== ballId));
      setScore(s => s + 1);
    }, 1200);

    later(() => {
      setAmmo(prev => {
        const next = [...prev];
        next[index] = Math.min(10, next[index] + 1);
        return next;
      });
    }, 3000);
  }, [ammo, firing, later, play, onFire, side, reducedMotion]);

  return (
    <div className="relative flex flex-col items-center gap-4 w-full">
      <h3 className="text-red-300 font-bold text-lg tracking-wider drop-shadow-lg text-center" style={{ fontFamily: 'Georgia, serif' }}>
        💀 PONT DES CANONS : {side === 'port' ? 'BÂBORD' : 'TRIBORD'} 💀
      </h3>

      <div className="flex items-center gap-2 text-amber-300/80 text-sm">
        <span aria-live="polite">{combat ? 'Canons prêts' : `Tirs d'entraînement : ${score}`}</span>
      </div>

      <div className="relative w-full max-w-[500px] h-[200px]">
        <div
          className="absolute bottom-0 left-0 right-0"
          aria-hidden="true"
          style={{
            height: '60px',
            background: 'linear-gradient(180deg, #a0782c, #8B6914, #7a5a1a)',
            borderTop: '3px solid #5a3d0a',
            borderRadius: '4px',
          }}
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="absolute bottom-0"
              style={{
                left: `${10 + i * 29}%`,
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                border: '3px solid #3d2806',
                background: 'radial-gradient(circle, #1a0a00 40%, #0a0500 100%)',
                bottom: '15px',
              }}
            />
          ))}
        </div>

        {cannonballs.map(ball => {
          const startX = 10 + ball.cannonIndex * 29;
          return (
            <div
              key={ball.id}
              className="absolute cannonball"
              aria-hidden="true"
              style={{
                left: `${startX}%`,
                bottom: `${100 + ball.cannonIndex * 20}px`,
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                background: 'radial-gradient(circle at 35% 35%, #999, #555, #333)',
              }}
            />
          );
        })}

        {smoke.map((s, i) => (
          <div
            key={s.id}
            className="absolute rounded-full smoke-particle"
            aria-hidden="true"
            style={{
              left: `${10 + s.cannonIndex * 29}%`,
              bottom: `${90 + s.cannonIndex * 15}px`,
              width: `${15 + i * 5}px`,
              height: `${15 + i * 5}px`,
              background: 'radial-gradient(circle, rgba(200,200,200,0.7), rgba(100,100,100,0.3))',
              animationDelay: `${i * 0.08}s`,
            }}
          />
        ))}

        {Array.from({ length: 3 }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => fireCannon(i)}
            disabled={ammo[i] <= 0}
            aria-label={`Tirer avec ${CANNON_NAMES[i]}, ${ammo[i]} boulets restants`}
            className="absolute group min-h-12 bg-transparent border-0 p-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              left: `${10 + i * 29}%`,
              bottom: '55px',
              transformOrigin: 'center bottom',
            }}
          >
            <div className={`relative ${firing[i] ? 'cannon-firing' : ''}`} style={{ width: '80px' }}>
              <div
                className="absolute"
                aria-hidden="true"
                style={{
                  right: '-6px',
                  top: '12px',
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, #8B6914, #5a3d0a)',
                  border: '2px solid #3d2806',
                }}
              />
              <svg width="80" height="40" viewBox="0 0 80 40" aria-hidden="true">
                <ellipse cx="60" cy="20" rx="22" ry="12" fill="#444" stroke="#333" strokeWidth="1" />
                <ellipse cx="55" cy="20" rx="20" ry="11" fill="#555" />
                <ellipse cx="75" cy="20" rx="5" ry="8" fill="#333" />
                <ellipse cx="77" cy="20" rx="3" ry="5" fill="#222" />
                <ellipse cx="30" cy="20" rx="14" ry="12" fill="#555" stroke="#444" strokeWidth="1" />
                <ellipse cx="28" cy="20" rx="12" ry="11" fill="#666" />
                <ellipse cx="45" cy="20" rx="3" ry="12" fill="#444" />
                <ellipse cx="48" cy="20" rx="2" ry="11" fill="#555" />
                <circle cx="30" cy="10" r="2" fill="#333" />
                <ellipse cx="50" cy="16" rx="8" ry="3" fill="rgba(255,255,255,0.1)" />
              </svg>
            </div>

            <div className="absolute -top-8 left-1/2 -translate-x-1/2 flex gap-0.5" aria-hidden="true">
              {Array.from({ length: 10 }).map((_, j) => (
                <div
                  key={j}
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    background: j < ammo[i]
                      ? 'radial-gradient(circle at 35% 35%, #999, #555)'
                      : 'rgba(50,50,50,0.3)',
                    border: '1px solid #333',
                  }}
                />
              ))}
            </div>

            {ammo[i] > 0 && (
              <div className="absolute -top-16 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                <span className="text-red-300 text-xs bg-black/50 px-2 py-1 rounded whitespace-nowrap">
                  🔥 Feu !
                </span>
              </div>
            )}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 w-full max-w-[500px] text-center" aria-hidden="true">
        {CANNON_NAMES.map((name) => (
          <span key={name} className="text-amber-400/70 text-[10px] font-bold leading-tight" style={{ fontFamily: 'Georgia, serif' }}>
            {name}
          </span>
        ))}
      </div>

      <p className="text-amber-400/40 text-xs text-center">Touchez les canons pour tirer</p>
    </div>
  );
}
