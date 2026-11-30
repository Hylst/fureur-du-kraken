import { useState } from 'react';
import { useAudio } from '../hooks/useAudio';

interface MapLocation {
  x: number;
  y: number;
  label: string;
  type: 'treasure' | 'danger' | 'landmark' | 'route';
  description: string;
  found: boolean;
}

interface TreasureMapProps {
  onDiscover?: (label: string) => void;
}

const START_LOCATIONS: MapLocation[] = [
  { x: 75, y: 20, label: 'Île du Crâne', type: 'danger', description: 'Gardée par des esprits maudits !', found: false },
  { x: 30, y: 45, label: 'Baie des Sirènes', type: 'landmark', description: 'Un magnifique lagon.', found: false },
  { x: 60, y: 65, label: 'Le Casier de Davy Jones', type: 'danger', description: 'Le cimetière sous-marin.', found: false },
  { x: 82, y: 78, label: "X marque l'endroit !", type: 'treasure', description: 'Le légendaire trésor du Kraken !', found: false },
  { x: 20, y: 25, label: 'Port du Mort', type: 'landmark', description: 'Un port pour pirates et vauriens.', found: false },
  { x: 45, y: 35, label: 'Récif du Serpent', type: 'danger', description: 'Des récifs cachés.', found: false },
  { x: 55, y: 85, label: 'Hauts-fonds des Sirènes', type: 'landmark', description: 'Des eaux traîtresses.', found: false },
];

export default function TreasureMap({ onDiscover }: TreasureMapProps) {
  const { play } = useAudio();
  const [isRolledUp, setIsRolledUp] = useState(true);
  const [hoveredLoc, setHoveredLoc] = useState<number | null>(null);
  const [selectedLoc, setSelectedLoc] = useState<number | null>(null);
  const [locations, setLocations] = useState<MapLocation[]>(START_LOCATIONS);

  const handleLocation = (index: number) => {
    const location = locations[index];
    play('loot', 0.5);
    setSelectedLoc(index);
    if (!location.found) onDiscover?.(location.label);
    setLocations(prev => prev.map((item, itemIndex) => (
      itemIndex === index ? { ...item, found: !item.found } : item
    )));
  };

  const foundCount = locations.filter(l => l.found).length;
  const selected = selectedLoc === null ? null : locations[selectedLoc];

  const getIcon = (type: MapLocation['type'], found: boolean) => {
    if (type === 'treasure') return found ? '💰' : '❌';
    if (type === 'danger') return found ? '☠️' : '⚠️';
    return found ? '⭐' : '📍';
  };

  if (isRolledUp) {
    return (
      <div className="flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={() => { play('click', 0.5); setIsRolledUp(false); }}
          aria-label="Dérouler la carte au trésor"
          className="relative group"
        >
          <div
            className="w-24 h-24 rounded-full border-4 border-amber-800 cursor-pointer shadow-2xl transition-transform group-hover:scale-105"
            style={{
              background: 'radial-gradient(circle at 40% 40%, #d4a833, #a0782c, #8B6914, #6B4400)',
            }}
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl" aria-hidden="true">🗺️</span>
            </div>
          </div>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1">
            <div className="w-28 h-3 rounded-full bg-amber-900 shadow-md" />
          </div>
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1">
            <div className="w-28 h-3 rounded-full bg-amber-900 shadow-md" />
          </div>
        </button>
        <span className="text-amber-300/80 text-sm font-semibold tracking-wider" style={{ fontFamily: 'Georgia, serif' }}>
          CARTE AU TRÉSOR
        </span>
        <span className="text-amber-400/40 text-xs">Touchez pour dérouler</span>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center gap-3">
      <h3 className="text-amber-200 font-bold text-lg tracking-wider drop-shadow-lg" style={{ fontFamily: 'Georgia, serif' }}>
        🏴‍☠️ CARTE AU TRÉSOR 🏴‍☠️
      </h3>

      <div className="relative">
        <div className="absolute -top-2 left-0 right-0 h-6 rounded-full bg-gradient-to-b from-amber-900 to-amber-800 shadow-md z-10" aria-hidden="true" />
        <div className="absolute -bottom-2 left-0 right-0 h-6 rounded-full bg-gradient-to-t from-amber-900 to-amber-800 shadow-md z-10" aria-hidden="true" />

        <div
          className="relative overflow-hidden rounded-sm shadow-2xl"
          style={{
            width: '400px',
            maxWidth: '82vw',
            height: '320px',
            background:
              'radial-gradient(ellipse at 30% 30%, #d4b96a 0%, #c9a84c 20%, #b8932a 40%, #a0782c 60%, #8B6914 80%, #6B4400 100%)',
          }}
        >
          <div className="absolute inset-0 opacity-30" aria-hidden="true" />

          {locations.map((location, i) => (
            <button
              key={location.label}
              type="button"
              onClick={() => handleLocation(i)}
              onMouseEnter={() => setHoveredLoc(i)}
              onMouseLeave={() => setHoveredLoc(null)}
              onFocus={() => setSelectedLoc(i)}
              aria-label={`${location.label} : ${location.found ? 'trouvé' : 'à explorer'}`}
              aria-pressed={location.found}
              className="absolute z-20 flex h-11 w-11 items-center justify-center transition-[filter] hover:brightness-125"
              style={{
                left: `${location.x}%`,
                top: `${location.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <span className="text-2xl drop-shadow-lg" aria-hidden="true">
                {getIcon(location.type, location.found)}
              </span>
              {hoveredLoc === i && (
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black/80 text-amber-200 text-xs px-2 py-1 rounded whitespace-nowrap z-30">
                  {location.label}
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => setIsRolledUp(true)}
          className="min-h-11 px-2 text-amber-300/80 text-sm hover:text-amber-200 transition-colors underline"
        >
          Enrouler
        </button>
        <div className="text-amber-300/60 text-xs">
          Trouvés : {foundCount}/{locations.length}
        </div>
      </div>

      {selected && (
        <div className="max-w-sm text-center bg-black/30 border border-amber-800/30 rounded-lg px-4 py-3" aria-live="polite">
          <div className="text-amber-200 text-sm font-bold">{selected.label}</div>
          <p className="text-amber-100/70 text-xs mt-1">{selected.description}</p>
          <p className="text-amber-500/50 text-xs mt-1">{selected.found ? 'Repéré sur la carte.' : 'Pas encore exploré.'}</p>
        </div>
      )}
    </div>
  );
}
