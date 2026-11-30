import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameState } from '../hooks/useGameState';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface EnhancedOceanProps {
  gameState: GameState;
  waveIntensity?: number;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  type: 'spray' | 'sparkle' | 'seagull' | 'rain';
  vx: number;
  vy: number;
  life: number;
}

interface Star {
  id: number;
  size: number;
  top: number;
  left: number;
  opacity: number;
  duration: number;
  delay: number;
}

export default function EnhancedOcean({ gameState, waveIntensity = 1 }: EnhancedOceanProps) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [waveOffset, setWaveOffset] = useState(0);
  const [lightning, setLightning] = useState(false);
  const flashTimer = useRef<number | null>(null);
  const reduced = usePrefersReducedMotion();

  const stars = useMemo<Star[]>(() => Array.from({ length: 80 }, (_, i) => ({
    id: i,
    size: Math.random() * 2 + 1,
    top: Math.random() * 50,
    left: Math.random() * 100,
    opacity: Math.random() * 0.8 + 0.2,
    duration: 2 + Math.random() * 3,
    delay: Math.random() * 5,
  })), []);

  const skyGradient = useMemo(() => {
    const { timeOfDay, weather } = gameState;

    if (weather === 'storm') {
      return 'linear-gradient(180deg, #1a1a2e 0%, #16213e 30%, #0f3460 60%, #1a1a2e 100%)';
    }
    if (weather === 'fog') {
      return 'linear-gradient(180deg, #c0c0c0 0%, #a0a0a0 30%, #808080 60%, #606060 100%)';
    }

    switch (timeOfDay) {
      case 'dawn':
        return 'linear-gradient(180deg, #2d1b4e 0%, #8b4a6e 20%, #d4a373 40%, #f7d794 60%, #87ceeb 100%)';
      case 'day':
        return 'linear-gradient(180deg, #0d2137 0%, #1a5276 20%, #2e86ab 40%, #5dade2 70%, #85c1e9 100%)';
      case 'dusk':
        return 'linear-gradient(180deg, #2d132c 0%, #801336 20%, #c72c41 40%, #ee4540 60%, #f39c12 80%, #1a5276 100%)';
      case 'night':
        return 'linear-gradient(180deg, #000000 0%, #0a0e27 30%, #1a1a3e 60%, #16213e 100%)';
      default:
        return 'linear-gradient(180deg, #0d2137 0%, #1a5276 100%)';
    }
  }, [gameState.timeOfDay, gameState.weather]);

  const oceanColor = useMemo(() => {
    if (gameState.weather === 'storm') return '#0f1419';
    if (gameState.weather === 'fog') return '#4a5568';
    if (gameState.timeOfDay === 'night') return '#0a1628';
    if (gameState.timeOfDay === 'dusk') return '#1e3a5f';
    return '#1a5276';
  }, [gameState.weather, gameState.timeOfDay]);

  // 10 images par seconde suffisent pour des vagues lentes, et menagent le telephone.
  useEffect(() => {
    if (reduced) {
      setWaveOffset(0);
      return;
    }
    const interval = window.setInterval(() => {
      setWaveOffset(prev => (prev + 0.1 * waveIntensity) % (Math.PI * 2));
    }, 100);
    return () => window.clearInterval(interval);
  }, [reduced, waveIntensity]);

  useEffect(() => {
    if (reduced) {
      setParticles([]);
      return;
    }

    const interval = window.setInterval(() => {
      setParticles(prev => {
        const newParticles = prev
          .map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, life: p.life - 0.02 }))
          .filter(p => p.life > 0);

        if (gameState.weather === 'storm' && Math.random() > 0.7) {
          newParticles.push({
            id: Date.now() + Math.random(),
            x: Math.random() * 100,
            y: 60 + Math.random() * 30,
            type: 'spray',
            vx: (Math.random() - 0.5) * 2,
            vy: -Math.random() * 3 - 1,
            life: 1,
          });
        }

        if (gameState.weather === 'clear' && Math.random() > 0.98 && gameState.timeOfDay !== 'night') {
          newParticles.push({
            id: Date.now() + Math.random(),
            x: -10,
            y: 10 + Math.random() * 30,
            type: 'seagull',
            vx: 0.5 + Math.random() * 0.5,
            vy: (Math.random() - 0.5) * 0.2,
            life: 3,
          });
        }

        if ((gameState.weather === 'rain' || gameState.weather === 'storm') && Math.random() > 0.5) {
          newParticles.push({
            id: Date.now() + Math.random(),
            x: Math.random() * 100,
            y: -5,
            type: 'rain',
            vx: gameState.weather === 'storm' ? -1 : -0.3,
            vy: 2 + Math.random() * 2,
            life: 2,
          });
        }

        return newParticles.slice(-80);
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [gameState.weather, gameState.timeOfDay, reduced]);

  useEffect(() => {
    if (reduced || gameState.weather !== 'storm') {
      setLightning(false);
      return;
    }

    const interval = window.setInterval(() => {
      if (Math.random() > 0.85) {
        setLightning(true);
        if (flashTimer.current) window.clearTimeout(flashTimer.current);
        flashTimer.current = window.setTimeout(() => setLightning(false), 140);
      }
    }, 2600);

    return () => {
      window.clearInterval(interval);
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
    };
  }, [gameState.weather, reduced]);

  const waveHeight = (x: number, offset: number) => {
    return Math.sin(x * 0.5 + offset) * 3 +
           Math.sin(x * 0.3 + offset * 1.5) * 2 +
           (gameState.weather === 'storm' ? Math.sin(x * 0.8 + offset * 3) * 4 : 0);
  };

  return (
    <div id="ocean-fond" className="absolute inset-0 overflow-hidden" style={{ background: skyGradient }} aria-hidden="true">
      {(gameState.timeOfDay === 'night' || gameState.timeOfDay === 'dusk') && (
        <div className="absolute inset-0">
          {stars.map(star => (
            <div
              key={star.id}
              className="absolute rounded-full bg-white"
              style={{
                width: `${star.size}px`,
                height: `${star.size}px`,
                top: `${star.top}%`,
                left: `${star.left}%`,
                opacity: star.opacity,
                animation: `twinkle ${star.duration}s ease-in-out infinite`,
                animationDelay: `${star.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      <div
        className="absolute rounded-full transition-all duration-1000"
        style={{
          top: gameState.timeOfDay === 'day' ? '8%' : '12%',
          right: gameState.timeOfDay === 'day' ? '10%' : '15%',
          width: gameState.timeOfDay === 'day' ? '100px' : '60px',
          height: gameState.timeOfDay === 'day' ? '100px' : '60px',
          background: gameState.timeOfDay === 'day'
            ? 'radial-gradient(circle at 30% 30%, #FFF7A0 0%, #F7D070 40%, #F39C12 100%)'
            : 'radial-gradient(circle at 30% 30%, #F0F0F0 0%, #D4D4D4 100%)',
          boxShadow: gameState.timeOfDay === 'day'
            ? '0 0 100px rgba(247,208,112,0.8), 0 0 200px rgba(247,208,112,0.4)'
            : '0 0 60px rgba(240,240,240,0.4), 0 0 120px rgba(200,200,200,0.2)',
          opacity: gameState.timeOfDay === 'night' || gameState.timeOfDay === 'day' ? 1 : 0.5,
        }}
      />

      {gameState.timeOfDay === 'day' && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="absolute"
              style={{
                top: '0%',
                left: `${20 + i * 15}%`,
                width: '100px',
                height: '60%',
                background: 'linear-gradient(180deg, rgba(255,255,255,0.1) 0%, transparent 100%)',
                transform: `rotate(${-20 + i * 10}deg)`,
                transformOrigin: 'top center',
              }}
            />
          ))}
        </div>
      )}

      <div className="absolute bottom-[25%] left-0 right-0 opacity-30">
        <svg viewBox="0 0 1200 200" className="w-full h-32" preserveAspectRatio="none">
          <path
            d="M0,200 L0,150 Q100,80 200,120 Q300,60 400,100 Q500,40 600,90 Q700,50 800,110 Q900,70 1000,100 Q1100,60 1200,140 L1200,200 Z"
            fill="#0a1628"
          />
        </svg>
      </div>

      {[0, 1, 2, 3].map(layer => (
        <svg
          key={layer}
          className="absolute w-[200%] h-32"
          style={{
            bottom: `${15 + layer * 3}%`,
            left: `${-50 + Math.sin(waveOffset + layer) * 10}%`,
            opacity: 0.6 + layer * 0.1,
          }}
          preserveAspectRatio="none"
          viewBox="0 0 1200 100"
        >
          <path
            d={`M0,50 ${Array.from({ length: 24 }, (_, i) => {
              const x = i * 50;
              const y = 50 + waveHeight(i, waveOffset + layer * 0.5) * (layer + 1) * 0.5;
              return `L${x},${y}`;
            }).join(' ')} L1200,100 L0,100 Z`}
            fill={oceanColor}
            opacity={0.7 - layer * 0.1}
          />
          {layer === 0 && gameState.weather !== 'clear' && Array.from({ length: 12 }).map((_, i) => {
            const x = i * 100 + Math.sin(waveOffset + i) * 30;
            const y = 50 + waveHeight(i * 2, waveOffset) * 2;
            return (
              <ellipse
                key={i}
                cx={x}
                cy={y}
                rx="20"
                ry="5"
                fill="rgba(255,255,255,0.3)"
              />
            );
          })}
        </svg>
      ))}

      {particles.map(p => {
        if (p.type === 'seagull') {
          return (
            <div
              key={p.id}
              className="absolute text-white"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                transform: 'scale(0.8)',
                opacity: p.life / 3,
              }}
            >
              <svg width="20" height="10" viewBox="0 0 20 10">
                <path d="M0,5 Q5,0 10,5 Q15,0 20,5" fill="none" stroke="white" strokeWidth="1.5" />
              </svg>
            </div>
          );
        }
        if (p.type === 'rain') {
          return (
            <div
              key={p.id}
              className="absolute bg-blue-200"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: '1px',
                height: '15px',
                opacity: p.life * 0.5,
                transform: `rotate(${gameState.weather === 'storm' ? -20 : -5}deg)`,
              }}
            />
          );
        }
        if (p.type === 'spray') {
          return (
            <div
              key={p.id}
              className="absolute rounded-full bg-white"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: '4px',
                height: '4px',
                opacity: p.life,
              }}
            />
          );
        }
        return null;
      })}

      {gameState.weather === 'fog' && (
        <div className="absolute inset-0 bg-gradient-to-t from-gray-400/50 via-gray-300/30 to-transparent" />
      )}

      {lightning && (
        <div className="absolute inset-0 bg-white/30 pointer-events-none" />
      )}
    </div>
  );
}
