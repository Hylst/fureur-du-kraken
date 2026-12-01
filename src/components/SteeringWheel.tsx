import { useEffect, useRef, useState } from 'react';
import { useAudio } from '../hooks/useAudio';
import { normalizeAngle } from '../utils/heading';

interface SteeringWheelProps {
  onTurn: (angle: number) => void;
  resetKey?: number;
  initialAngle?: number;
}

export default function SteeringWheel({ onTurn, resetKey = 0, initialAngle = 0 }: SteeringWheelProps) {
  const { play } = useAudio();
  const [rotation, setRotation] = useState(initialAngle);
  const [dragging, setDragging] = useState(false);
  const rotationRef = useRef(initialAngle);
  const startAngleRef = useRef(0);
  const lastEmitRef = useRef(0);
  const firstReset = useRef(true);

  useEffect(() => {
    if (firstReset.current) {
      firstReset.current = false;
      return;
    }
    rotationRef.current = 0;
    setRotation(0);
    onTurn(0);
  }, [resetKey, onTurn]);

  const angleAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return Math.atan2(event.clientY - centerY, event.clientX - centerX) * (180 / Math.PI);
  };

  const applyRotation = (next: number) => {
    rotationRef.current = next;
    setRotation(next);
    onTurn(normalizeAngle(next));
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    play('creak', 0.35);
    setDragging(true);
    startAngleRef.current = angleAt(event) - rotationRef.current;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const next = angleAt(event) - startAngleRef.current;
    rotationRef.current = next;
    setRotation(next);
    const now = performance.now();
    if (now - lastEmitRef.current > 40) {
      lastEmitRef.current = now;
      onTurn(normalizeAngle(next));
    }
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onTurn(normalizeAngle(rotationRef.current));
  };

  const nudge = (delta: number) => {
    play('click', 0.5);
    applyRotation(rotationRef.current + delta);
  };

  const normalized = normalizeAngle(rotation);
  const direction = normalized < 5 || normalized > 355 ? 'DROIT DEVANT' : normalized < 180 ? 'TRIBORD' : 'BÂBORD';

  return (
    <div className="relative flex flex-col items-center gap-3">
      <h3 className="text-amber-200 font-bold text-lg tracking-wider drop-shadow-lg" style={{ fontFamily: 'Georgia, serif' }}>
        ⚓ BARRE DU NAVIRE ⚓
      </h3>
      <div className="relative" style={{ width: '220px', height: '220px' }}>
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2"
          aria-hidden="true"
          style={{
            width: '40px',
            height: '30px',
            background: 'linear-gradient(180deg, #5a3d0a, #3d2806)',
            borderRadius: '0 0 8px 8px',
          }}
        />

        <div
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
          aria-hidden="true"
          style={{
            transform: `rotate(${rotation}deg)`,
            touchAction: 'none',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-2xl">
            <circle cx="100" cy="100" r="85" fill="none" stroke="#5a3d0a" strokeWidth="22" />
            <circle cx="100" cy="100" r="85" fill="none" stroke="#8B6914" strokeWidth="18" />
            <circle cx="100" cy="100" r="85" fill="none" stroke="#a0782c" strokeWidth="12" />
            <circle cx="100" cy="100" r="60" fill="none" stroke="#5a3d0a" strokeWidth="3" />
            <circle cx="100" cy="100" r="55" fill="none" stroke="#7a5a1a" strokeWidth="1" strokeDasharray="4 4" />
            <circle cx="100" cy="100" r="18" fill="url(#hubGrad)" stroke="#3d2806" strokeWidth="2" />
            <circle cx="100" cy="100" r="8" fill="#8B6914" stroke="#5a3d0a" strokeWidth="1" />
            <circle cx="100" cy="100" r="3" fill="#d4a833" />

            {Array.from({ length: 6 }).map((_, i) => {
              const angle = (i * 60 - 90) * (Math.PI / 180);
              const x2 = 100 + Math.cos(angle) * 55;
              const y2 = 100 + Math.sin(angle) * 55;
              const x3 = 100 + Math.cos(angle) * 85;
              const y3 = 100 + Math.sin(angle) * 85;
              return (
                <g key={i}>
                  <line x1="100" y1="100" x2={x2} y2={y2} stroke="#8B6914" strokeWidth="8" />
                  <line x1="100" y1="100" x2={x2} y2={y2} stroke="#a0782c" strokeWidth="5" />
                  <circle cx={x3} cy={y3} r="8" fill="#6B4400" stroke="#3d2806" strokeWidth="1.5" />
                  <circle cx={x3} cy={y3} r="5" fill="#8B6914" />
                  <circle cx={x3 - 1} cy={y3 - 1} r="3" fill="#a0782c" />
                </g>
              );
            })}
            <defs>
              <radialGradient id="hubGrad" cx="40%" cy="35%">
                <stop offset="0%" stopColor="#a0782c" />
                <stop offset="100%" stopColor="#5a3d0a" />
              </radialGradient>
            </defs>
          </svg>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => nudge(-30)}
          aria-label="Tourner la barre à bâbord"
          className="min-w-12 min-h-12 rounded-full border-2 border-amber-700 bg-amber-900/80 text-amber-200 hover:bg-amber-800 active:scale-95 transition-all text-xl shadow-lg"
        >
          <span aria-hidden="true">◀</span>
        </button>
        <div className="text-amber-300/60 text-sm font-mono min-w-[110px] text-center" style={{ fontFamily: 'Georgia, serif' }}>
          {direction}
        </div>
        <button
          type="button"
          onClick={() => nudge(30)}
          aria-label="Tourner la barre à tribord"
          className="min-w-12 min-h-12 rounded-full border-2 border-amber-700 bg-amber-900/80 text-amber-200 hover:bg-amber-800 active:scale-95 transition-all text-xl shadow-lg"
        >
          <span aria-hidden="true">▶</span>
        </button>
      </div>

      <p className="text-amber-400/40 text-xs text-center">Faites pivoter la barre au doigt ou utilisez les boutons</p>
    </div>
  );
}
