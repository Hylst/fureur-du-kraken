import { useState, useCallback, useEffect, useRef } from 'react';
import { normalizeAngle } from '../utils/heading';

export type VoyagePhase = 'sailing' | 'kraken' | 'won' | 'lost';
export type LogTone = 'info' | 'good' | 'bad' | 'epic';
export type CannonSide = 'port' | 'starboard';

export interface LogEntry {
  id: number;
  day: number;
  time: string;
  text: string;
  tone: LogTone;
}

export interface GameState {
  gold: number;
  reputation: number;
  daysAtSea: number;
  crewMood: 'happy' | 'neutral' | 'restless' | 'mutinous';
  shipCondition: number;
  supplies: number;
  discoveries: string[];
  weather: 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog';
  timeOfDay: 'dawn' | 'day' | 'dusk' | 'night';
  heading: number;
  distance: number;
  targetBearing: number;
  phase: VoyagePhase;
  krakenHp: number;
  krakenMaxHp: number;
  krakenSide: CannonSide;
  nextAttackAt: number;
  fishCaught: number;
  cannonHits: number;
  tick: number;
  lookoutDay: number;
  lookoutCount: number;
  lastLookoutAt: number;
  log: LogEntry[];
  lastEvent: string;
  paused: boolean;
  lastInteractionAt: number;
  dodgeUntil: number;
  lastFireAt: number;
  lastDodgeAt: number;
  startedAt: number;
}

const SAVE_KEY = 'hylst-kraken-v1';
const LOG_LIMIT = 40;
const KRAKEN_MAX_HP = 8;
const KRAKEN_ATTACK_MS = 5000;
const KRAKEN_DAMAGE = 10;
const FIRE_COOLDOWN = 1200;
const DODGE_COOLDOWN = 4000;
const DODGE_WINDOW = 2000;
const LOOKOUT_MAX = 3;
const LOOKOUT_COOLDOWN = 1500;
const IDLE_PAUSE_MS = 90000;
const TARGET_BEARING = 45;
const START_DISTANCE = 60;

const TIME_LABELS: Record<GameState['timeOfDay'], string> = {
  dawn: 'Aube',
  day: 'Journée',
  dusk: 'Crépuscule',
  night: 'Nuit',
};

const WEATHER_LABELS: Record<GameState['weather'], string> = {
  clear: 'Ciel clair',
  cloudy: 'Nuageux',
  rain: 'Pluie',
  storm: 'Tempête',
  fog: 'Brouillard',
};

let logId = 1;

function makeLog(day: number, time: GameState['timeOfDay'], text: string, tone: LogTone = 'info'): LogEntry {
  return { id: logId++, day, time: TIME_LABELS[time], text, tone };
}

function moodFor(supplies: number): GameState['crewMood'] {
  if (supplies < 15) return 'mutinous';
  if (supplies < 30) return 'restless';
  if (supplies < 55) return 'neutral';
  return 'happy';
}

function angleGap(a: number, b: number): number {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return Math.min(diff, 360 - diff);
}

function speedFor(state: GameState): number {
  if (state.phase !== 'sailing' || state.paused) return 0;
  if (angleGap(state.heading, state.targetBearing) > 35) return 0;
  const weather = state.weather === 'storm' ? 0.5 : state.weather === 'rain' || state.weather === 'fog' ? 1 : 2;
  const mood = state.crewMood === 'mutinous' ? 0.5 : state.crewMood === 'restless' ? 0.75 : 1;
  const supplies = state.supplies <= 0 ? 0.5 : 1;
  return weather * mood * supplies;
}

export function createInitialState(): GameState {
  const day = 1;
  return {
    gold: 100,
    reputation: 50,
    daysAtSea: day,
    crewMood: moodFor(40),
    shipCondition: 100,
    supplies: 40,
    discoveries: [],
    weather: 'clear',
    timeOfDay: 'day',
    heading: 0,
    distance: START_DISTANCE,
    targetBearing: TARGET_BEARING,
    phase: 'sailing',
    krakenHp: KRAKEN_MAX_HP,
    krakenMaxHp: KRAKEN_MAX_HP,
    krakenSide: 'port',
    nextAttackAt: 0,
    fishCaught: 0,
    cannonHits: 0,
    tick: 0,
    lookoutDay: day,
    lookoutCount: 0,
    lastLookoutAt: 0,
    log: [
      makeLog(day, 'day', "Nous avons levé l'ancre du port de Tortuga. Cap au nord-est, vers la fosse du Kraken.", 'info'),
      makeLog(day, 'day', "Les réserves sont correctes. L'équipage est prêt, mais il faudra pêcher en route.", 'good'),
    ],
    lastEvent: 'Cap au nord-est, moussaillon. La fosse du Kraken nous attend.',
    paused: false,
    lastInteractionAt: Date.now(),
    dodgeUntil: 0,
    lastFireAt: 0,
    lastDodgeAt: 0,
    startedAt: Date.now(),
  };
}

function loadState(): GameState {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.distance !== 'number') {
      return createInitialState();
    }
    const base = createInitialState();
    const log = Array.isArray(parsed.log) && parsed.log.length > 0
      ? parsed.log.slice(-LOG_LIMIT)
      : base.log;
    logId = Math.max(0, ...log.map(entry => Number(entry.id) || 0)) + 1;
    return {
      ...base,
      ...parsed,
      log,
      krakenMaxHp: KRAKEN_MAX_HP,
      targetBearing: TARGET_BEARING,
      paused: false,
      lastInteractionAt: Date.now(),
      nextAttackAt: parsed.phase === 'kraken' ? Date.now() + 4000 : Number(parsed.nextAttackAt) || 0,
    };
  } catch {
    return createInitialState();
  }
}

export const useGameState = () => {
  const [state, setState] = useState<GameState>(loadState);
  const lastFireRef = useRef(0);
  const lastDodgeRef = useRef(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Le jeu reste jouable sans sauvegarde locale.
    }
  }, [state]);

  const touch = (): Pick<GameState, 'lastInteractionAt' | 'paused'> => ({
    lastInteractionAt: Date.now(),
    paused: false,
  });

  const addGold = useCallback((amount: number) => {
    setState(prev => ({ ...prev, gold: Math.max(0, prev.gold + amount), ...touch() }));
  }, []);

  const addSupplies = useCallback((amount: number) => {
    setState(prev => {
      const supplies = Math.max(0, Math.min(100, prev.supplies + amount));
      return { ...prev, supplies, crewMood: moodFor(supplies), ...touch() };
    });
  }, []);

  const setHeading = useCallback((heading: number) => {
    setState(prev => ({ ...prev, heading: normalizeAngle(heading), ...touch() }));
  }, []);

  const addDiscovery = useCallback((discovery: string) => {
    setState(prev => {
      if (prev.discoveries.includes(discovery)) return { ...prev, ...touch() };
      const distance = Math.max(0, prev.distance - 2);
      return {
        ...prev,
        discoveries: [...prev.discoveries, discovery],
        reputation: prev.reputation + 5,
        gold: prev.gold + 10,
        distance,
        lastEvent: `Découverte consignée : ${discovery}. +5 renommée, +10 or, 2 lieues gagnées.`,
        log: [
          makeLog(prev.daysAtSea, prev.timeOfDay, `Découverte : ${discovery}. Le cap se précise.`, 'good'),
          ...prev.log,
        ].slice(0, LOG_LIMIT),
        ...touch(),
      };
    });
  }, []);

  const catchFish = useCallback((value: number) => {
    setState(prev => {
      const fishCaught = prev.fishCaught + 1;
      const supplies = Math.min(100, prev.supplies + 4);
      const log = fishCaught % 3 === 0
        ? [makeLog(prev.daysAtSea, prev.timeOfDay, `${fishCaught} prises à bord. L'équipage mange à sa faim.`, 'good'), ...prev.log].slice(0, LOG_LIMIT)
        : prev.log;
      return {
        ...prev,
        gold: prev.gold + value,
        supplies,
        crewMood: moodFor(supplies),
        fishCaught,
        lastEvent: `Prise de ${value} doublons. Les réserves montent de 4 %.`,
        log,
        ...touch(),
      };
    });
  }, []);

  const tryLookout = useCallback(() => {
    const now = Date.now();
    if (state.phase !== 'sailing') return false;
    const count = state.lookoutDay === state.daysAtSea ? state.lookoutCount : 0;
    if (count >= LOOKOUT_MAX) return false;
    if (now - state.lastLookoutAt < LOOKOUT_COOLDOWN) return false;
    setState(prev => ({
      ...prev,
      lookoutDay: prev.daysAtSea,
      lookoutCount: (prev.lookoutDay === prev.daysAtSea ? prev.lookoutCount : 0) + 1,
      lastLookoutAt: now,
      ...touch(),
    }));
    return true;
  }, [state.phase, state.lookoutDay, state.lookoutCount, state.daysAtSea, state.lastLookoutAt]);

  const advanceTime = useCallback((manual = false) => {
    setState(prev => {
      if (prev.phase !== 'sailing') return prev;
      if (!manual && (prev.paused || document.hidden)) return prev;
      const times: Array<GameState['timeOfDay']> = ['dawn', 'day', 'dusk', 'night'];
      const currentIndex = times.indexOf(prev.timeOfDay);
      const nextTime = times[(currentIndex + 1) % times.length];
      const daysAtSea = nextTime === 'dawn' ? prev.daysAtSea + 1 : prev.daysAtSea;
      const weathers: Array<GameState['weather']> = ['clear', 'cloudy', 'rain', 'storm', 'fog'];
      const weather = Math.random() > 0.7
        ? weathers[Math.floor(Math.random() * weathers.length)]
        : prev.weather;
      const log = [];
      if (nextTime === 'dawn') {
        log.push(makeLog(daysAtSea, nextTime, `Jour ${daysAtSea}. Le soleil se lève sur la mer.`, 'info'));
      }
      if (weather !== prev.weather) {
        log.push(makeLog(daysAtSea, nextTime, `Météo : ${WEATHER_LABELS[weather].toLowerCase()}.`, weather === 'storm' ? 'bad' : 'info'));
      }
      return {
        ...prev,
        timeOfDay: nextTime,
        daysAtSea,
        weather,
        crewMood: moodFor(prev.supplies),
        lastEvent: weather !== prev.weather ? `La météo change : ${WEATHER_LABELS[weather].toLowerCase()}.` : prev.lastEvent,
        log: [...log, ...prev.log].slice(0, LOG_LIMIT),
        ...(manual ? touch() : {}),
      };
    });
  }, []);

  const repairShip = useCallback((amount: number) => {
    setState(prev => {
      const gain = Math.min(amount, 100 - prev.shipCondition);
      if (gain <= 0) return { ...prev, ...touch() };
      const cost = Math.ceil(gain / 2);
      if (prev.gold < cost) return { ...prev, ...touch() };
      return {
        ...prev,
        shipCondition: Math.min(100, prev.shipCondition + gain),
        gold: prev.gold - cost,
        lastEvent: `La coque est réparée de ${gain} %.`,
        log: [makeLog(prev.daysAtSea, prev.timeOfDay, `Réparation de la coque : +${gain} % pour ${cost} or.`, 'good'), ...prev.log].slice(0, LOG_LIMIT),
        ...touch(),
      };
    });
  }, []);

  const buySupplies = useCallback((amount: number) => {
    setState(prev => {
      const gain = Math.min(amount, 100 - prev.supplies);
      if (gain <= 0) return { ...prev, ...touch() };
      const cost = Math.ceil(gain / 3);
      if (prev.gold < cost) return { ...prev, ...touch() };
      const supplies = Math.min(100, prev.supplies + gain);
      return {
        ...prev,
        supplies,
        crewMood: moodFor(supplies),
        gold: prev.gold - cost,
        lastEvent: `Vivres achetés : +${gain} % pour ${cost} or.`,
        log: [makeLog(prev.daysAtSea, prev.timeOfDay, `Achat de vivres : +${gain} % pour ${cost} or.`, 'good'), ...prev.log].slice(0, LOG_LIMIT),
        ...touch(),
      };
    });
  }, []);

  const fireAtKraken = useCallback((side: CannonSide = 'port') => {
    const now = Date.now();
    if (state.phase !== 'kraken') return false;
    if (now - lastFireRef.current < FIRE_COOLDOWN) return false;
    lastFireRef.current = now;
    setState(prev => {
      if (prev.phase !== 'kraken') return prev;
      const aligned = angleGap(prev.heading, prev.targetBearing) <= 35;
      const goodSide = side === prev.krakenSide;
      const chance = goodSide ? (aligned ? 0.85 : 0.55) : 0.2;
      const hit = Math.random() < chance;
      if (!hit) {
        const shipCondition = Math.max(0, prev.shipCondition - 6);
        if (shipCondition <= 0) {
          return {
            ...prev,
            shipCondition,
            lastFireAt: now,
            phase: 'lost',
            lastEvent: 'Le boulet manque sa cible. Le Kraken engloutit le navire.',
            log: [makeLog(prev.daysAtSea, prev.timeOfDay, 'Le navire sombre sous les tentacules du Kraken.', 'bad'), ...prev.log].slice(0, LOG_LIMIT),
            ...touch(),
          };
        }
        return {
          ...prev,
          shipCondition,
          lastFireAt: now,
          lastEvent: `Le boulet manque le tentacule ${prev.krakenSide === 'port' ? 'bâbord' : 'tribord'}. La coque encaisse 6 %.`,
          ...touch(),
        };
      }
      const krakenHp = Math.max(0, prev.krakenHp - 1);
      if (krakenHp <= 0) {
        return {
          ...prev,
          krakenHp: 0,
          phase: 'won',
          gold: prev.gold + 500,
          reputation: prev.reputation + 50,
          cannonHits: prev.cannonHits + 1,
          lastFireAt: now,
          lastEvent: 'Le Kraken est vaincu. Le trésor de la fosse est à nous.',
          log: [makeLog(prev.daysAtSea, prev.timeOfDay, 'Le Kraken est vaincu. +500 or, +50 renommée. Le voyage s\'achève en légende.', 'epic'), ...prev.log].slice(0, LOG_LIMIT),
          ...touch(),
        };
      }
      return {
        ...prev,
        krakenHp,
        cannonHits: prev.cannonHits + 1,
        gold: prev.gold + 25,
        lastFireAt: now,
        lastEvent: `Touché au tentacule ${side === 'port' ? 'bâbord' : 'tribord'} ! ${krakenHp} point(s) de vie restant(s).`,
        ...touch(),
      };
    });
    return true;
  }, [state.phase]);

  const dodge = useCallback(() => {
    const now = Date.now();
    if (state.phase !== 'kraken') return false;
    if (now - lastDodgeRef.current < DODGE_COOLDOWN) return false;
    lastDodgeRef.current = now;
    setState(prev => {
      if (prev.phase !== 'kraken') return prev;
      return {
        ...prev,
        dodgeUntil: now + DODGE_WINDOW,
        lastDodgeAt: now,
        lastEvent: 'Vous barrez à tribord : le tentacule fouette le vide.',
        ...touch(),
      };
    });
    return true;
  }, [state.phase]);

  const restart = useCallback(() => {
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch {
      // Pas de sauvegarde à effacer.
    }
    logId = 1;
    lastFireRef.current = 0;
    lastDodgeRef.current = 0;
    setState(createInitialState());
  }, []);

  const setPaused = useCallback((paused: boolean) => {
    setState(prev => ({ ...prev, paused, lastInteractionAt: Date.now() }));
  }, []);

  // Le temps avance tout seul : météo, jours et moral suivent.
  useEffect(() => {
    const interval = window.setInterval(() => advanceTime(false), 30000);
    return () => window.clearInterval(interval);
  }, [advanceTime]);

  // Le navire avance quand le cap est bon, consomme des vivres et encaisse les tempêtes.
  useEffect(() => {
    const interval = window.setInterval(() => {
      setState(prev => {
        if (prev.phase !== 'sailing' || prev.paused || document.hidden) return prev;
        if (Date.now() - prev.lastInteractionAt > IDLE_PAUSE_MS) {
          return { ...prev, paused: true, lastEvent: 'Le navire attend vos ordres. Touchez la barre ou passez le temps pour reprendre.' };
        }
        const tick = prev.tick + 1;
        const speed = speedFor(prev);
        let distance = Math.max(0, prev.distance - speed);
        let supplies = prev.supplies;
        let shipCondition = prev.shipCondition;
        let gold = prev.gold;
        let lastEvent = prev.lastEvent;
        const log = [];

        if (tick % 5 === 0) {
          supplies = Math.max(0, supplies - 2);
          if (supplies === 0) lastEvent = "Les réserves sont vides. L'équipage gronde.";
        }
        if (prev.weather === 'storm' && tick % 6 === 0) {
          shipCondition = Math.max(10, shipCondition - 2);
          lastEvent = 'La tempête malmène la coque.';
        }
        if (supplies <= 0 && tick % 10 === 0) {
          gold = Math.max(0, gold - 10);
          shipCondition = Math.max(10, shipCondition - 3);
          lastEvent = "Mutinerie : l'équipage réclame des vivres. 10 or et 3 % de coque perdus.";
          log.push(makeLog(prev.daysAtSea, prev.timeOfDay, 'Mutinerie à bord : 10 or et 3 % de coque perdus.', 'bad'));
        }
        if (distance <= 0) {
          return {
            ...prev,
            tick,
            distance: 0,
            supplies,
            crewMood: moodFor(supplies),
            shipCondition,
            gold,
            phase: 'kraken',
            krakenHp: prev.krakenMaxHp,
            krakenSide: 'port',
            nextAttackAt: Date.now() + 4000,
            lastEvent: 'Le Kraken surgit des flots. Tous aux canons !',
            log: [makeLog(prev.daysAtSea, prev.timeOfDay, 'La fosse du Kraken. Les tentacules jaillissent autour du navire.', 'epic'), ...prev.log].slice(0, LOG_LIMIT),
          };
        }
        if (shipCondition <= 0) {
          return {
            ...prev,
            tick,
            distance,
            supplies,
            crewMood: moodFor(supplies),
            shipCondition: 0,
            gold,
            phase: 'lost',
            lastEvent: 'La coque cède. Le navire sombre avant d\'atteindre la fosse.',
            log: [makeLog(prev.daysAtSea, prev.timeOfDay, 'Le navire sombre. Le voyage s\'arrête ici.', 'bad'), ...prev.log].slice(0, LOG_LIMIT),
          };
        }
        return {
          ...prev,
          tick,
          distance,
          supplies,
          crewMood: moodFor(supplies),
          shipCondition,
          gold,
          lastEvent,
          log: [...log, ...prev.log].slice(0, LOG_LIMIT),
        };
      });
    }, 2000);
    return () => window.clearInterval(interval);
  }, []);

  // Le Kraken attaque toutes les cinq secondes, d'un côté annoncé.
  useEffect(() => {
    const interval = window.setInterval(() => {
      setState(prev => {
        if (prev.phase !== 'kraken') return prev;
        const now = Date.now();
        if (now < prev.nextAttackAt) return prev;
        const dodging = now < prev.dodgeUntil;
        const damage = dodging ? 0 : KRAKEN_DAMAGE;
        const shipCondition = Math.max(0, prev.shipCondition - damage);
        const nextSide: CannonSide = prev.krakenSide === 'port' ? 'starboard' : 'port';
        if (shipCondition <= 0) {
          return {
            ...prev,
            shipCondition,
            phase: 'lost',
            lastEvent: 'Un tentacule brise la coque. Le navire sombre.',
            log: [makeLog(prev.daysAtSea, prev.timeOfDay, 'Le Kraken brise la coque. Le navire sombre.', 'bad'), ...prev.log].slice(0, LOG_LIMIT),
          };
        }
        return {
          ...prev,
          shipCondition,
          krakenSide: nextSide,
          nextAttackAt: now + KRAKEN_ATTACK_MS,
          lastEvent: dodging
            ? 'Vous esquivez le tentacule. La coque tient.'
            : `Le tentacule frappe à ${nextSide === 'port' ? 'bâbord' : 'tribord'}. Ripostez au canon ${nextSide === 'port' ? 'bâbord' : 'tribord'} !`,
        };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return {
    state,
    addGold,
    addSupplies,
    addDiscovery,
    advanceTime,
    setHeading,
    catchFish,
    repairShip,
    buySupplies,
    fireAtKraken,
    dodge,
    tryLookout,
    restart,
    setPaused,
    speed: speedFor(state),
    weatherLabel: WEATHER_LABELS[state.weather],
    timeLabel: TIME_LABELS[state.timeOfDay],
  };
};
