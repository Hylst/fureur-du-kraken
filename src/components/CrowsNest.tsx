import { useState, useEffect, useRef, useCallback } from 'react';
import { useAudio } from '../hooks/useAudio';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface CrowsNestProps {
  wheelAngle: number;
  discoveryCount: number;
  lookoutCount: number;
  lookoutMax: number;
  onObserve: () => boolean;
  onSighting: (type: Sighting['type'], label: string) => void;
}

interface Sighting {
  id: number;
  x: number;
  y: number;
  type: 'ship' | 'land' | 'whale' | 'dolphin';
  label: string;
  discovered: boolean;
}

const SIGHTING_LABELS: Record<Sighting['type'], string> = {
  ship: 'Navire à l’horizon',
  land: 'Île inconnue',
  whale: 'Baleine',
  dolphin: 'Dauphins',
};

const LAND_NAMES = [
  'Île des Brumes',
  'Île du Corbeau',
  'Île aux Épices',
  'Île des Naufragés',
  'Île du Phare',
  'Île des Murmures',
];

const SIGHTING_MESSAGES: Record<Sighting['type'], string> = {
  ship: "Voilier à l'horizon ! Possible cible...",
  land: "Terre en vue ! Une île inconnue ?",
  whale: 'Baleine ! Magnifique créature des mers...',
  dolphin: 'Dauphins qui nagent avec nous !',
};

const OBSERVE_COOLDOWN = 1500;

export default function CrowsNest({
  wheelAngle,
  discoveryCount,
  lookoutCount,
  lookoutMax,
  onObserve,
  onSighting,
}: CrowsNestProps) {
  const { play } = useAudio();
  const reducedMotion = usePrefersReducedMotion();
  const [scanAngle, setScanAngle] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [sightings, setSightings] = useState<Sighting[]>([]);
  const [message, setMessage] = useState('');
  const idRef = useRef(0);
  const messageTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!isScanning || reducedMotion) return;
    const interval = window.setInterval(() => {
      setScanAngle(prev => (prev + 3) % 360);
    }, 50);
    return () => window.clearInterval(interval);
  }, [isScanning, reducedMotion]);

  useEffect(() => () => {
    if (messageTimer.current) window.clearTimeout(messageTimer.current);
  }, []);

  const showMessage = useCallback((text: string) => {
    setMessage(text);
    if (messageTimer.current) window.clearTimeout(messageTimer.current);
    messageTimer.current = window.setTimeout(() => setMessage(''), 3000);
  }, []);

  const generateSighting = useCallback(() => {
    if (lookoutCount >= lookoutMax) {
      showMessage("Le guet a déjà repéré trois choses aujourd'hui. Revenez demain.");
      return;
    }
    if (!onObserve()) {
      showMessage("L'horizon se repose. Laissez vos yeux respirer.");
      return;
    }
    const types: Sighting['type'][] = ['ship', 'land', 'whale', 'dolphin'];
    const type = types[Math.floor(Math.random() * types.length)];
    const landIndex = idRef.current % LAND_NAMES.length;
    const label = type === 'land' ? LAND_NAMES[landIndex] : SIGHTING_LABELS[type];
    const sighting: Sighting = {
      id: idRef.current++,
      x: 20 + Math.random() * 60,
      y: 20 + Math.random() * 40,
      type,
      label,
      discovered: false,
    };
    setSightings(prev => [...prev.slice(-4), sighting]);
    showMessage(type === 'land' ? `Terre en vue : ${label} !` : SIGHTING_MESSAGES[type]);
    play('loot', 0.4);
  }, [lookoutCount, lookoutMax, onObserve, play, showMessage]);

  useEffect(() => {
    if (!isScanning) return;
    const interval = window.setInterval(generateSighting, OBSERVE_COOLDOWN * 2);
    return () => window.clearInterval(interval);
  }, [isScanning, generateSighting]);

  const discoverSighting = (id: number) => {
    const sighting = sightings.find(item => item.id === id);
    if (!sighting || sighting.discovered) return;
    setSightings(prev => prev.map(item => (
      item.id === id ? { ...item, discovered: true } : item
    )));
    onSighting(sighting.type, sighting.label);
    play('loot', 0.6);
  };

  const localDiscovered = sightings.filter(s => s.discovered).length;

  return (
    <div className="relative flex flex-col items-center gap-4">
      <h3 className="text-sky-200 font-bold text-lg tracking-wider drop-shadow-lg text-center" style={{ fontFamily: 'Georgia, serif' }}>
        🦅 NID-DE-PIE - VUE D'OISEAU 🦅
      </h3>

      <div
        className="relative overflow-hidden rounded-full border-4 border-amber-900/50 shadow-2xl"
        style={{
          width: '350px',
          height: '350px',
          maxWidth: '78vw',
          maxHeight: '78vw',
          background: 'linear-gradient(180deg, #1a3a5c 0%, #0d2137 40%, #134e7a 70%, #1a6fa0 100%)',
        }}
      >
        <div
          className="absolute inset-0 rounded-full"
          aria-hidden="true"
          style={{
            background: 'radial-gradient(circle, transparent 50%, rgba(0,0,0,0.4) 70%, rgba(0,0,0,0.8) 100%)',
          }}
        />

        <svg className="absolute inset-0 w-full h-full opacity-20" aria-hidden="true">
          <line x1="50%" y1="0" x2="50%" y2="100%" stroke="white" strokeWidth="0.5" />
          <line x1="0" y1="50%" x2="100%" y2="50%" stroke="white" strokeWidth="0.5" />
          <circle cx="50%" cy="50%" r="30%" fill="none" stroke="white" strokeWidth="0.5" />
          <circle cx="50%" cy="50%" r="60%" fill="none" stroke="white" strokeWidth="0.5" />
        </svg>

        {isScanning && (
          <div
            className="absolute top-1/2 left-1/2 w-[60%] h-0.5 bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent origin-left"
            aria-hidden="true"
            style={{ transform: `rotate(${scanAngle}deg)` }}
          />
        )}

        {sightings.map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => discoverSighting(s.id)}
            disabled={s.discovered}
            aria-label={s.discovered ? `${s.label} découvert` : `Découvrir : ${s.label}`}
            className={`absolute flex h-11 w-11 items-center justify-center transition-all ${
              s.discovered ? 'opacity-50 scale-75' : 'opacity-100 scale-100 animate-pulse'
            }`}
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <span className="text-2xl" aria-hidden="true">
              {s.type === 'ship' && '🚢'}
              {s.type === 'land' && '🏝️'}
              {s.type === 'whale' && '🐋'}
              {s.type === 'dolphin' && '🐬'}
            </span>
            {s.discovered && <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-xs text-emerald-300" aria-hidden="true">✓</span>}
          </button>
        ))}

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
          <div className="w-4 h-4 border border-white/30 rounded-full" />
          <div className="absolute w-2 h-2 bg-white/50 rounded-full" />
        </div>

        <div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-2xl transition-all duration-500"
          aria-hidden="true"
          style={{ transform: `translateX(calc(-50% + ${Math.sin((wheelAngle * Math.PI) / 180) * 60}px))` }}
        >
          <img src="./images/ship.webp" alt="" className="h-9 w-14 rounded object-cover shadow-lg" />
        </div>
      </div>

      {message && (
        <div className="max-w-sm bg-black/70 text-emerald-300 px-3 py-2 rounded text-center text-sm backdrop-blur-sm" aria-live="polite">
          {message}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={generateSighting}
          className="min-h-11 px-4 py-2 bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-200 rounded-lg border border-emerald-700/50 transition-all active:scale-95"
        >
          🔭 Observer l'horizon
        </button>
        <button
          type="button"
          onClick={() => setIsScanning(!isScanning)}
          aria-pressed={isScanning}
          className={`min-h-11 px-4 py-2 rounded-lg border transition-all active:scale-95 ${
            isScanning
              ? 'bg-emerald-700/60 border-emerald-500 text-emerald-100'
              : 'bg-sky-900/60 border-sky-700/50 text-sky-200 hover:bg-sky-800/80'
          }`}
        >
          {isScanning ? '⏹ Arrêter' : '🔄 Balayer'}
        </button>
      </div>

      <div className="text-amber-400/60 text-sm" aria-live="polite">
        Guet du jour : {lookoutCount}/{lookoutMax} · Journal : {discoveryCount} · Repérés : {localDiscovered}
      </div>
      <p className="max-w-sm text-center text-[11px] text-amber-400/40">
        Un navire rapporte 20 or, une baleine 6 % de vivres, un banc de dauphins 2 %. Une île rejoint le journal.
      </p>
    </div>
  );
}
