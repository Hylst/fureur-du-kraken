import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 'dust' | 'sparkle' | 'ember' | 'bubble';
  life: number;
  maxLife: number;
}

export default function ParticleEffects() {
  const [particles, setParticles] = useState<Particle[]>([]);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) {
      setParticles([]);
      return;
    }

    const interval = window.setInterval(() => {
      setParticles(prev => {
        const updated = prev
          .map(p => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            life: p.life - 1,
            vy: p.type === 'bubble' ? p.vy - 0.02 : p.vy + 0.05,
          }))
          .filter(p => p.life > 0);

        if (Math.random() > 0.8) {
          const types: Particle['type'][] = ['dust', 'sparkle', 'ember'];
          const type = types[Math.floor(Math.random() * types.length)];

          updated.push({
            id: Date.now() + Math.random(),
            x: Math.random() * 100,
            y: type === 'ember' ? 80 + Math.random() * 20 : Math.random() * 100,
            vx: (Math.random() - 0.5) * 0.2,
            vy: type === 'ember' ? -0.3 - Math.random() * 0.3 : (Math.random() - 0.5) * 0.1,
            type,
            life: 100 + Math.random() * 100,
            maxLife: 200,
          });
        }

        return updated.slice(-60);
      });
    }, 80);

    return () => window.clearInterval(interval);
  }, [reduced]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-30" aria-hidden="true">
      {particles.map(p => {
        const opacity = p.life / p.maxLife;

        if (p.type === 'dust') {
          return (
            <div
              key={p.id}
              className="absolute rounded-full bg-amber-200"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: '2px',
                height: '2px',
                opacity: opacity * 0.3,
              }}
            />
          );
        }

        if (p.type === 'sparkle') {
          return (
            <div
              key={p.id}
              className="absolute"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                opacity,
              }}
            >
              <svg width="8" height="8" viewBox="0 0 8 8">
                <path d="M4,0 L5,3 L8,4 L5,5 L4,8 L3,5 L0,4 L3,3 Z" fill="#d4a833" />
              </svg>
            </div>
          );
        }

        if (p.type === 'ember') {
          return (
            <div
              key={p.id}
              className="absolute rounded-full"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: '3px',
                height: '3px',
                background: `rgba(255, ${100 + opacity * 100}, 0, ${opacity})`,
                boxShadow: `0 0 ${4 * opacity}px rgba(255, 100, 0, ${opacity})`,
              }}
            />
          );
        }

        return null;
      })}
    </div>
  );
}
