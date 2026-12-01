import { headingName, normalizeAngle } from '../utils/heading';

interface CompassProps {
  heading: number;
  targetBearing: number;
  distance: number;
}

const CARDINALS = [
  { angle: 0, label: 'N' },
  { angle: 45, label: 'NE' },
  { angle: 90, label: 'E' },
  { angle: 135, label: 'SE' },
  { angle: 180, label: 'S' },
  { angle: 225, label: 'SO' },
  { angle: 270, label: 'O' },
  { angle: 315, label: 'NO' },
];

export default function Compass({ heading, targetBearing, distance }: CompassProps) {
  const value = normalizeAngle(heading);
  const name = headingName(value);
  const targetRad = ((targetBearing - 90) * Math.PI) / 180;
  const targetX = 100 + Math.cos(targetRad) * 72;
  const targetY = 100 + Math.sin(targetRad) * 72;
  const distanceLabel = distance.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <div className="flex flex-col items-center gap-3">
      <h3 className="text-amber-200 font-bold text-lg tracking-wider drop-shadow-lg" style={{ fontFamily: 'Georgia, serif' }}>
        🧭 BOUSSOLE DE NAVIGATION 🧭
      </h3>

      <div
        className="relative w-48 h-48 rounded-full shadow-2xl select-none"
        role="img"
        aria-label={`Boussole : cap ${name}, ${Math.round(value)} degrés, cap visé ${Math.round(targetBearing)} degrés, ${distanceLabel} lieues restantes`}
        style={{
          background: 'radial-gradient(circle at 40% 35%, #2a2a2a 0%, #1a1a1a 50%, #0a0a0a 100%)',
          border: '6px solid #5a3d0a',
          boxShadow: '0 0 0 3px #3d2806, 0 0 20px rgba(0,0,0,0.5), inset 0 0 30px rgba(0,0,0,0.5)',
        }}
      >
        <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full" aria-hidden="true">
          {Array.from({ length: 72 }).map((_, i) => {
            const angle = (i * 5 - 90) * (Math.PI / 180);
            const isCardinal = i % 18 === 0;
            const isOrdinal = i % 9 === 0;
            const r1 = isCardinal ? 75 : isOrdinal ? 78 : 80;
            const r2 = 84;
            return (
              <line
                key={i}
                x1={100 + r1 * Math.cos(angle)}
                y1={100 + r1 * Math.sin(angle)}
                x2={100 + r2 * Math.cos(angle)}
                y2={100 + r2 * Math.sin(angle)}
                stroke={isCardinal ? '#d4a833' : isOrdinal ? '#a0782c' : '#666'}
                strokeWidth={isCardinal ? 2 : 1}
              />
            );
          })}

          {CARDINALS.map((dir, i) => {
            const angle = (dir.angle - 90) * (Math.PI / 180);
            const r = 65;
            return (
              <text
                key={dir.label}
                x={100 + r * Math.cos(angle)}
                y={100 + r * Math.sin(angle) + 4}
                textAnchor="middle"
                fill={i === 0 ? '#d4a833' : '#a0782c'}
                fontSize={i % 2 === 0 ? '14' : '9'}
                fontWeight="bold"
                style={{ fontFamily: 'Georgia, serif' }}
              >
                {dir.label}
              </text>
            );
          })}

          <circle cx="100" cy="100" r="88" fill="none" stroke="#5a3d0a" strokeWidth="1" strokeDasharray="2 4" />
          <polygon
            points={`${targetX},${targetY - 6} ${targetX + 5},${targetY + 4} ${targetX - 5},${targetY + 4}`}
            fill="#fbbf24"
            stroke="#5a3d0a"
            strokeWidth="1"
          />
        </svg>

        <div
          className="absolute inset-0 flex items-center justify-center transition-transform duration-500"
          aria-hidden="true"
          style={{ transform: `rotate(${value}deg)` }}
        >
          <svg width="160" height="160" viewBox="0 0 160 160">
            <polygon points="80,25 85,78 80,75 75,78" fill="#cc3333" />
            <polygon points="80,25 82.5,76 80,75" fill="#e64444" />
            <polygon points="80,135 85,82 80,85 75,82" fill="#999" />
            <polygon points="80,135 82.5,84 80,85" fill="#bbb" />
            <circle cx="80" cy="80" r="6" fill="#d4a833" stroke="#5a3d0a" strokeWidth="2" />
            <circle cx="80" cy="80" r="3" fill="#5a3d0a" />
          </svg>
        </div>

        <div
          className="absolute inset-0 rounded-full"
          aria-hidden="true"
          style={{
            background: 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, transparent 50%, rgba(0,0,0,0.1) 100%)',
          }}
        />
      </div>

      <div className="bg-black/40 border border-amber-800/40 rounded-lg px-4 py-2 text-center">
        <div className="text-amber-300 text-xs tracking-widest mb-1">CAP ACTUEL</div>
        <div className="text-2xl font-bold text-amber-100" style={{ fontFamily: 'Georgia, serif' }}>
          {name}
        </div>
        <div className="text-amber-400/60 text-xs font-mono">
          {Math.round(value)}°
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3 border-t border-amber-800/30 pt-2 text-xs">
          <div>
            <div className="text-amber-500/50">Cap visé</div>
            <div className="font-bold text-amber-200">{Math.round(targetBearing)}°</div>
          </div>
          <div>
            <div className="text-amber-500/50">Distance</div>
            <div className="font-bold text-amber-200">{distanceLabel} lieues</div>
          </div>
        </div>
      </div>

      <p className="text-amber-400/40 text-xs text-center">La boussole suit la barre du navire.</p>
    </div>
  );
}
