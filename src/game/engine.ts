import { buildEvent, ROUTES } from './content';
import type {
  GameState,
  KrakenState,
  LogEntry,
  ResourceKey,
  Resources,
  Tone,
} from './types';

export const SAVE_KEY = 'hylst-kraken-v1';
const LOG_LIMIT = 60;
const LEG_COUNT = 4;
const UPKEEP_SUPPLIES = 8;
const KRAKEN_ATTACK_MS = 4000;
const KRAKEN_PHASE_MS = 12000;
const KRAKEN_WINDOW_MS = 2500;
const KRAKEN_EYE_MS = 3000;

let logId = 1;

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

function makeLog(act: number, text: string, tone: Tone = 'info'): LogEntry {
  return { id: logId++, act, text, tone };
}

function pushLog(state: GameState, text: string, tone: Tone = 'info'): LogEntry[] {
  return [makeLog(state.act, text, tone), ...state.log].slice(0, LOG_LIMIT);
}

function withResources(state: GameState, patch: Partial<Resources>): GameState {
  const resources: Resources = {
    hull: clamp(patch.hull ?? state.resources.hull),
    crew: clamp(patch.crew ?? state.resources.crew),
    supplies: clamp(patch.supplies ?? state.resources.supplies),
    powder: clamp(patch.powder ?? state.resources.powder),
    gold: Math.max(0, Math.round(patch.gold ?? state.resources.gold)),
  };
  return { ...state, resources };
}

function checkLoss(state: GameState): GameState {
  if (state.phase === 'lost' || state.phase === 'won') return state;
  if (state.resources.hull <= 0) {
    return {
      ...state,
      phase: 'lost',
      event: null,
      outcome: null,
      log: pushLog(state, 'La coque cède. Le navire sombre avant d\'atteindre la Fosse.', 'bad'),
    };
  }
  if (state.resources.crew <= 0) {
    return {
      ...state,
      phase: 'lost',
      event: null,
      outcome: null,
      log: pushLog(state, 'L\'équipage se mutine. Plus personne ne tient la barre.', 'bad'),
    };
  }
  return state;
}

function finish(
  state: GameState,
  title: string,
  text: string,
  tone: Tone,
  deltas: Partial<Resources>,
  logText: string,
): GameState {
  const resources = {
    ...state.resources,
    ...Object.fromEntries(
      Object.entries(deltas).map(([key, value]) => [key, (state.resources[key as ResourceKey] ?? 0) + (value ?? 0)]),
    ),
  } as Resources;
  const next = checkLoss({
    ...withResources(state, resources),
    activeChoice: null,
    outcome: { title, text, tone, deltas },
    log: pushLog(state, logText, tone),
  });
  return next;
}

function applyUpkeep(state: GameState): GameState {
  let supplies = state.resources.supplies - UPKEEP_SUPPLIES;
  let crew = state.resources.crew;
  let hull = state.resources.hull;
  const log: LogEntry[] = [];
  supplies = Math.max(0, Math.round(supplies));
  if (supplies === 0) {
    crew = clamp(crew - 10);
    hull = clamp(hull - 5);
    log.push(makeLog(state.act, 'Les vivres manquent. L\'équipage perd patience et la coque souffre.', 'bad'));
  } else {
    log.push(makeLog(state.act, `La traversée consomme ${UPKEEP_SUPPLIES} vivres.`, 'info'));
  }
  const next = checkLoss({
    ...state,
    resources: {
      ...state.resources,
      supplies,
      crew,
      hull,
    },
    log: [...log, ...state.log].slice(0, LOG_LIMIT),
  });
  return next;
}

function beginLeg(state: GameState, leg: number): GameState {
  if (state.phase === 'lost' || state.phase === 'won') return state;
  const withUpkeep = applyUpkeep({
    ...state,
    phase: 'sailing',
    act: 2,
    leg,
    event: null,
    activeChoice: null,
    outcome: null,
    revealed: false,
  });
  if (withUpkeep.phase === 'lost') return withUpkeep;
  return {
    ...withUpkeep,
    event: buildEvent(withUpkeep),
  };
}

export function startGame(options: { reefSafeSide?: 'port' | 'starboard'; fogBearing?: number; now?: number } = {}): GameState {
  logId = 1;
  const now = options.now ?? Date.now();
  return {
    version: 2,
    phase: 'harbor',
    act: 1,
    route: null,
    leg: 0,
    resources: { hull: 70, crew: 70, supplies: 40, powder: 40, gold: 100 },
    preparations: { supplies: false, hull: false, powder: false, lookout: false },
    lookouts: 0,
    event: null,
    activeChoice: null,
    revealed: false,
    outcome: null,
    kraken: null,
    log: [
      makeLog(1, 'Nous avons levé l\'ancre du port de Tortuga. Cap sur la Fosse du Kraken.', 'info'),
      makeLog(1, 'Les réserves sont maigres. Il faudra choisir ce que le navire peut emporter.', 'info'),
    ],
    startedAt: now,
    reefSafeSide: options.reefSafeSide ?? (now % 2 === 0 ? 'port' : 'starboard'),
    fogBearing: options.fogBearing ?? 0,
    turns: 0,
  };
}

export function prepare(state: GameState, id: 'supplies' | 'hull' | 'powder' | 'lookout'): GameState {
  if (state.phase !== 'harbor' || state.preparations[id]) return state;
  const prices = { supplies: 40, hull: 35, powder: 35, lookout: 20 };
  const cost = prices[id];
  if (state.resources.gold < cost) return state;
  if (id === 'hull' && state.resources.hull >= 100) return state;
  if (id === 'supplies' && state.resources.supplies >= 100) return state;
  if (id === 'powder' && state.resources.powder >= 100) return state;
  if (id === 'lookout' && state.lookouts >= 2) return state;

  let next = withResources(state, { gold: state.resources.gold - cost });
  next = {
    ...next,
    preparations: { ...next.preparations, [id]: true },
  };
  if (id === 'supplies') next = withResources(next, { supplies: next.resources.supplies + 35 });
  if (id === 'hull') next = withResources(next, { hull: next.resources.hull + 25 });
  if (id === 'powder') next = withResources(next, { powder: next.resources.powder + 30 });
  if (id === 'lookout') {
    next = withResources(next, { crew: next.resources.crew + 15 });
    next = { ...next, lookouts: Math.min(2, next.lookouts + 1) };
  }
  const labels = {
    supplies: 'Vivres chargés',
    hull: 'Coque radoubée',
    powder: 'Poudre descendue',
    lookout: 'Vigie recrutée',
  };
  return {
    ...next,
    log: pushLog(next, `${labels[id]} pour ${cost} or.`, 'good'),
  };
}

export function chooseRoute(state: GameState, route: 'brisants' | 'brumes'): GameState {
  if (state.phase !== 'harbor' || state.route === route) return state;
  return {
    ...state,
    route,
    log: pushLog(state, `Route choisie : ${ROUTES[route].name}.`, 'info'),
  };
}

export function setSail(state: GameState): GameState {
  if (state.phase !== 'harbor' || !state.route) return state;
  return beginLeg(
    {
      ...state,
      route: state.route,
      turns: state.turns + 1,
      log: pushLog(state, `Larguez les amarres. Cap sur ${ROUTES[state.route].name}.`, 'epic'),
    },
    0,
  );
}

export function useLookout(state: GameState): GameState {
  if (state.phase !== 'sailing' || !state.event || state.outcome || state.revealed) return state;
  if (state.lookouts <= 0) return state;
  const next: GameState = {
    ...state,
    lookouts: state.lookouts - 1,
    revealed: true,
    event: null,
  };
  const withEvent = { ...next, event: buildEvent(next) };
  return {
    ...withEvent,
    log: pushLog(withEvent, 'La vigie monte dans la hune et repère le passage.', 'good'),
  };
}

export function chooseEvent(state: GameState, choiceId: string): GameState {
  if (state.phase !== 'sailing' || !state.event || state.outcome) return state;
  const choice = state.event.choices.find((item) => item.id === choiceId);
  if (!choice || choice.disabled) return state;
  if (choiceId === 'parley' && state.resources.gold < 30) return state;
  if (choiceId === 'fire' && state.resources.powder < 10) return state;
  if (choiceId === 'lookout') return useLookout(state);
  if (choice.challenge) {
    return { ...state, activeChoice: choiceId };
  }

  switch (state.event.id) {
    case 'storm':
      if (choiceId === 'reef') {
        return finish(
          state,
          'Les voiles sont ferlées',
          'Le navire encaisse la houle sans démâter. L\'équipage respire, mais les vivres ont souffert.',
          'good',
          { supplies: -10, crew: 4 },
          'Les voiles sont ferlées. La coque tient.',
        );
      }
      break;
    case 'reef': {
      const safe = state.reefSafeSide === choiceId;
      if (safe) {
        return finish(
          state,
          'Le chenal est bon',
          'Le navire glisse entre les dents noires. Deux barils perdus par un navire marchand flottent près de la sortie.',
          'good',
          { gold: 15 },
          'Le chenal est passé. +15 or récupérés sur l\'épave.',
        );
      }
      return finish(
        state,
        'La roche accroche',
        'Le flanc racle le basalte. Un bordé cède, l\'eau entre dans la cale.',
        'bad',
        { hull: -20 },
        'Le récif a mordu la coque. -20 coque.',
      );
    }
    case 'fog':
      if (choiceId === 'wait') {
        return finish(
          state,
          'La brume se lève',
          'Vous attendez que le vent tourne. Le phare finit par dessiner la passe, mais l\'équipage a mangé double ration.',
          'info',
          { supplies: -10, crew: -5 },
          'Attente dans la brume. -10 vivres, -5 équipage.',
        );
      }
      if (choiceId.startsWith('bearing-')) {
        const index = choiceId === 'bearing-ne' ? 0 : choiceId === 'bearing-e' ? 1 : 2;
        if (index === state.fogBearing) {
          return finish(
            state,
            'Le phare à bâbord',
            'Vous gardez la lueur à bâbord et passez au large des hauts-fonds. Le navire retrouve son cap.',
            'good',
            {},
            'Le cap est bon. La brume n\'a rien pris.',
          );
        }
        return finish(
          state,
          'Les hauts-fonds',
          'La coque racle une barre de sable. Les avirons se coincent, l\'équipage s\'épuise à renflouer.',
          'bad',
          { hull: -10, supplies: -10 },
          'Mauvais cap dans la brume. -10 coque, -10 vivres.',
        );
      }
      break;
    case 'fishing':
      if (choiceId === 'skip') {
        return finish(
          state,
          'Cap maintenu',
          'Vous laissez le banc filer. Les lignes restent sèches, mais le navire garde son avance.',
          'info',
          {},
          'Le banc est laissé derrière.',
        );
      }
      break;
    case 'pirate':
      if (choiceId === 'flee') {
        return finish(
          state,
          'Sous le vent',
          'Vous abattez en grand et laissez le noir derrière. Les vivres ont souffert, mais pas la coque.',
          'good',
          { supplies: -15, crew: -5 },
          'Fuite devant la Voile noire. -15 vivres, -5 équipage.',
        );
      }
      if (choiceId === 'parley') {
        return finish(
          state,
          'Le prix du passage',
          'Le capitaine noir empoche les doublons et vous salue d\'un signe de tête. Ses canons restent froids.',
          'info',
          { gold: -30, crew: 5 },
          'Passage acheté pour 30 or.',
        );
      }
      break;
  }
  return state;
}

export function resolveChallenge(state: GameState, success: boolean): GameState {
  if (state.phase !== 'sailing' || !state.event || !state.activeChoice) return state;
  const choiceId = state.activeChoice;
  if (state.event.id === 'storm' && choiceId === 'hold') {
    return success
      ? finish(
        state,
        'Le cap tient',
        'Vous gardez le navire dans l\'axe de la lame. La coque encaisse, mais la barre répond encore.',
        'good',
        { hull: -5, powder: 5, crew: 4 },
        'La barre a tenu. -5 coque, +5 poudre.',
      )
      : finish(
        state,
        'La barre échappe',
        'Une lame prend le navire par le travers. Le gouvernail fouette, un mât de hune casse.',
        'bad',
        { hull: -20, crew: -8 },
        'Le navire a embarqué. -20 coque, -8 équipage.',
      );
  }
  if (state.event.id === 'fishing' && choiceId === 'fish') {
    return success
      ? finish(
        state,
        'Le banc est plein',
        'Les lignes remontent chargées. L\'équipage sale le poisson et remplit les barils.',
        'good',
        { supplies: 15, gold: 10 },
        'Pêche réussie. +15 vivres, +10 or.',
      )
      : finish(
        state,
        'Le banc file',
        'Les lignes se tendent puis se vident. Un baril de sel passe par-dessus bord dans la manœuvre.',
        'bad',
        { supplies: -5 },
        'Pêche manquée. -5 vivres.',
      );
  }
  if (state.event.id === 'pirate' && choiceId === 'fire') {
    return success
      ? finish(
        state,
        'La salve porte',
        'Le boulet coupe la vergue du noir. Le pirate décroche, laissant derrière lui une caisse de doublons.',
        'good',
        { gold: 50, powder: -15, crew: 5 },
        'Salve réussie. +50 or, -15 poudre.',
      )
      : finish(
        state,
        'La salve manque',
        'Le boulet passe au-dessus du pont noir. La réponse claque contre la coque.',
        'bad',
        { hull: -15, powder: -10 },
        'Salve manquée. -15 coque, -10 poudre.',
      );
  }
  return state;
}

export function continueAfterOutcome(state: GameState): GameState {
  if (state.phase !== 'sailing' || !state.outcome) return state;
  const nextLeg = state.leg + 1;
  if (nextLeg >= LEG_COUNT) {
    const next = {
      ...state,
      phase: 'prep' as const,
      leg: LEG_COUNT,
      event: null,
      outcome: null,
      activeChoice: null,
      revealed: false,
    };
    return {
      ...next,
      log: pushLog(next, 'La Fosse du Kraken est en vue. Derniers préparatifs.', 'epic'),
    };
  }
  return beginLeg({ ...state, outcome: null, activeChoice: null }, nextLeg);
}

export function buyPrep(state: GameState, id: 'hull' | 'powder' | 'crew'): GameState {
  if (state.phase !== 'prep') return state;
  const costs = { hull: 25, powder: 20, crew: 15 };
  const gains = { hull: 20, powder: 20, crew: 15 };
  const cost = costs[id];
  if (state.resources.gold < cost) return state;
  if (id === 'hull' && state.resources.hull >= 100) return state;
  if (id === 'powder' && state.resources.powder >= 100) return state;
  if (id === 'crew' && state.resources.crew >= 100) return state;
  let next = withResources(state, { gold: state.resources.gold - cost } as Partial<Resources>);
  next = withResources(next, { [id]: next.resources[id] + gains[id] } as Partial<Resources>);
  const labels = { hull: 'Coque calfater', powder: 'Poudre descendue', crew: 'Double ration' };
  return {
    ...next,
    log: pushLog(next, `${labels[id]} pour ${cost} or.`, 'good'),
  };
}

function createKraken(now: number): KrakenState {
  return {
    phase: 1,
    hits: 0,
    target: 3,
    side: 'port',
    windowEnd: now + KRAKEN_ATTACK_MS,
    message: 'Le tentacule frappe à bâbord. Visez le canon bâbord.',
    dodgeUntil: 0,
    eyeUntil: 0,
    eyeOpen: false,
    weakPoint: 0,
  };
}

export function startKraken(state: GameState, now = Date.now()): GameState {
  if (state.phase !== 'prep') return state;
  return {
    ...state,
    phase: 'kraken',
    act: 3,
    event: null,
    outcome: null,
    activeChoice: null,
    kraken: createKraken(now),
    log: pushLog(state, 'Le Kraken surgit des flots. Tous aux canons.', 'epic'),
  };
}

export function fireCannon(state: GameState, side: 'port' | 'starboard', now = Date.now()): GameState {
  if (state.phase !== 'kraken' || !state.kraken) return state;
  const kraken = state.kraken;
  if (kraken.phase !== 1) return state;
  const good = side === kraken.side && now <= kraken.windowEnd;
  if (good) {
    const weakCharge = state.resources.powder < 10;
    const resources = {
      ...state.resources,
      powder: clamp(state.resources.powder - 10),
      hull: weakCharge ? clamp(state.resources.hull - 5) : state.resources.hull,
    };
    const hits = kraken.hits + 1;
    if (hits >= kraken.target) {
      const next = {
        ...state,
        resources,
        kraken: {
          ...kraken,
          phase: 2 as const,
          hits: 0,
          target: 3,
          windowEnd: now + KRAKEN_PHASE_MS,
          message: 'La carapace se fend. Trois points faibles apparaissent. Suivez le réticule.',
        },
        log: pushLog(state, 'Les tentacules sont repoussés. La carapace s\'ouvre.', 'good'),
      };
      return checkLoss(next);
    }
    const nextSide = kraken.side === 'port' ? 'starboard' : 'port';
    return checkLoss({
      ...state,
      resources,
      kraken: {
        ...kraken,
        hits,
        side: nextSide,
        windowEnd: now + KRAKEN_ATTACK_MS,
        message: `Touché.${weakCharge ? ' La charge de fortune secoue la coque.' : ''} Le tentacule suivant frappe à ${nextSide === 'port' ? 'bâbord' : 'tribord'}.`,
      },
      log: pushLog(state, `Canon ${side === 'port' ? 'bâbord' : 'tribord'} : touché.${weakCharge ? ' -5 coque.' : ''}`, 'good'),
    });
  }
  const nextSide = kraken.side === 'port' ? 'starboard' : 'port';
  return checkLoss({
    ...state,
    resources: { ...state.resources, hull: clamp(state.resources.hull - 12) },
    kraken: {
      ...kraken,
      side: nextSide,
      windowEnd: now + KRAKEN_ATTACK_MS,
      message: `Le boulet manque. La coque encaisse. Le tentacule revient à ${nextSide === 'port' ? 'bâbord' : 'tribord'}.`,
    },
    log: pushLog(state, 'Le tir manque le tentacule. -12 coque.', 'bad'),
  });
}

export function fireWeak(state: GameState, success: boolean, now = Date.now()): GameState {
  if (state.phase !== 'kraken' || !state.kraken || state.kraken.phase !== 2) return state;
  const kraken = state.kraken;
  if (success) {
    const weakCharge = state.resources.powder < 8;
    const resources = {
      ...state.resources,
      powder: clamp(state.resources.powder - 8),
      hull: weakCharge ? clamp(state.resources.hull - 5) : state.resources.hull,
    };
    const hits = kraken.hits + 1;
    if (hits >= kraken.target) {
      return checkLoss({
        ...state,
        resources,
        kraken: {
          ...kraken,
          phase: 3 as const,
          hits: 0,
          target: 2,
          eyeOpen: false,
          dodgeUntil: now + KRAKEN_WINDOW_MS,
          windowEnd: 0,
          message: 'La carapace cède. Le Kraken se cabre : esquivez le balayage, puis visez l\'œil.',
        },
        log: pushLog(state, 'La carapace est brisée. L\'œil est exposé.', 'epic'),
      });
    }
    return checkLoss({
      ...state,
      resources,
      kraken: {
        ...kraken,
        hits,
        weakPoint: (kraken.weakPoint + 1) % 3,
        message: `Point faible touché.${weakCharge ? ' La charge de fortune secoue la coque.' : ''} Encore ${kraken.target - hits}.`,
      },
      log: pushLog(state, 'Un point faible est touché.', 'good'),
    });
  }
  return checkLoss({
    ...state,
    resources: { ...state.resources, hull: clamp(state.resources.hull - 8) },
    kraken: {
      ...kraken,
      windowEnd: now + KRAKEN_PHASE_MS,
      message: 'Le boulet ricoche sur la carapace. -8 coque.',
    },
    log: pushLog(state, 'Le tir ricoche sur la carapace. -8 coque.', 'bad'),
  });
}

export function dodge(state: GameState, now = Date.now()): GameState {
  if (state.phase !== 'kraken' || !state.kraken || state.kraken.phase !== 3) return state;
  const kraken = state.kraken;
  if (kraken.eyeOpen || now > kraken.dodgeUntil) return state;
  return {
    ...state,
    kraken: {
      ...kraken,
      eyeOpen: true,
      eyeUntil: now + KRAKEN_EYE_MS,
      dodgeUntil: 0,
      message: 'L\'œil est ouvert. Tirez maintenant.',
    },
    log: pushLog(state, 'Le balayage est esquivé. L\'œil est ouvert.', 'good'),
  };
}

export function fireEye(state: GameState, success: boolean, now = Date.now()): GameState {
  if (state.phase !== 'kraken' || !state.kraken || state.kraken.phase !== 3 || !state.kraken.eyeOpen) return state;
  const kraken = state.kraken;
  if (!success || now > kraken.eyeUntil) {
    return checkLoss({
      ...state,
      resources: { ...state.resources, hull: clamp(state.resources.hull - 15) },
      kraken: {
        ...kraken,
        eyeOpen: false,
        dodgeUntil: now + KRAKEN_WINDOW_MS,
        message: 'Le tir part trop tard. Le tentacule balaie le pont. -15 coque.',
      },
      log: pushLog(state, 'Le tir dans l\'œil manque. -15 coque.', 'bad'),
    });
  }
  const weakCharge = state.resources.powder < 10;
  const hits = kraken.hits + 1;
  const resources = {
    ...state.resources,
    powder: clamp(state.resources.powder - 10),
    hull: weakCharge ? clamp(state.resources.hull - 5) : state.resources.hull,
  };
  if (hits >= kraken.target) {
    return {
      ...state,
      phase: 'won',
      resources: {
        ...resources,
        gold: state.resources.gold + 500,
      },
      kraken: { ...kraken, hits, eyeOpen: false, message: 'Le Kraken coule.' },
      log: pushLog(state, 'Le Kraken est vaincu. +500 or. La Fosse est libre.', 'epic'),
    };
  }
  return checkLoss({
    ...state,
    resources,
    kraken: {
      ...kraken,
      hits,
      eyeOpen: false,
      dodgeUntil: now + KRAKEN_WINDOW_MS,
      message: 'L\'œil saigne. Le Kraken se cabre encore. Esquivez, puis frappez.',
    },
    log: pushLog(state, 'L\'œil est touché. Encore un coup.', 'good'),
  });
}

export function tickKraken(state: GameState, now = Date.now()): GameState {
  if (state.phase !== 'kraken' || !state.kraken) return state;
  const kraken = state.kraken;
  if (kraken.phase === 1 && now > kraken.windowEnd) {
    const nextSide = kraken.side === 'port' ? 'starboard' : 'port';
    return checkLoss({
      ...state,
      resources: { ...state.resources, hull: clamp(state.resources.hull - 10) },
      kraken: {
        ...kraken,
        side: nextSide,
        windowEnd: now + KRAKEN_ATTACK_MS,
        message: `Le tentacule frappe à ${nextSide === 'port' ? 'bâbord' : 'tribord'}. Visez le bon canon.`,
      },
      log: pushLog(state, 'Le tentacule frappe la coque. -10 coque.', 'bad'),
    });
  }
  if (kraken.phase === 2 && kraken.windowEnd > 0 && now > kraken.windowEnd) {
    return checkLoss({
      ...state,
      resources: { ...state.resources, hull: clamp(state.resources.hull - 8) },
      kraken: {
        ...kraken,
        windowEnd: now + KRAKEN_PHASE_MS,
        message: 'Le réticule dérive. La carapace reste fermée. -8 coque.',
      },
      log: pushLog(state, 'La carapace reste fermée. -8 coque.', 'bad'),
    });
  }
  if (kraken.phase === 3) {
    if (kraken.eyeOpen && now > kraken.eyeUntil) {
      return {
        ...state,
        kraken: {
          ...kraken,
          eyeOpen: false,
          dodgeUntil: now + KRAKEN_WINDOW_MS,
          message: 'L\'œil se referme. Le tentacule balaie le pont : esquivez.',
        },
      };
    }
    if (!kraken.eyeOpen && kraken.dodgeUntil > 0 && now > kraken.dodgeUntil) {
      return checkLoss({
        ...state,
        resources: { ...state.resources, hull: clamp(state.resources.hull - 15) },
        kraken: {
          ...kraken,
          dodgeUntil: now + KRAKEN_WINDOW_MS,
          message: 'Le tentacule vous frappe. Esquivez le prochain balayage. -15 coque.',
        },
        log: pushLog(state, 'Le tentacule balaie le pont. -15 coque.', 'bad'),
      });
    }
  }
  return state;
}

export function retryBoss(state: GameState, now = Date.now()): GameState {
  if (state.phase !== 'lost' || !state.kraken) return state;
  return {
    ...state,
    phase: 'kraken',
    act: 3,
    resources: {
      ...state.resources,
      hull: 40,
      crew: 50,
      supplies: 20,
      powder: 20,
    },
    kraken: createKraken(now),
    outcome: null,
    event: null,
    activeChoice: null,
    log: pushLog(state, 'Le navire se recolle tant bien que mal. Le Kraken revient.', 'epic'),
  };
}

export function loadState(): GameState | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || parsed.version !== 2) return null;
    if (!parsed.resources || typeof parsed.resources.hull !== 'number') return null;
    if (!Array.isArray(parsed.log)) return null;
    const allowed: GameState['phase'][] = ['harbor', 'sailing', 'prep', 'kraken', 'won', 'lost'];
    if (!parsed.phase || !allowed.includes(parsed.phase)) return null;
    const savedLog = parsed.log.filter((entry): entry is LogEntry => !!entry && typeof entry.text === 'string');
    logId = Math.max(0, ...savedLog.map((entry) => Number(entry.id) || 0)) + 1;
    const route = parsed.route === 'brisants' || parsed.route === 'brumes' ? parsed.route : null;
    const base = startGame({ now: parsed.startedAt });
    const log = savedLog.length
      ? savedLog.slice(0, LOG_LIMIT)
      : [makeLog(parsed.act ?? 1, 'Le voyage reprend.', 'info')];
    const state: GameState = {
      ...base,
      ...parsed,
      version: 2,
      route,
      phase: parsed.phase,
      log,
      preparations: { ...base.preparations, ...(parsed.preparations ?? {}) },
      lookouts: Math.max(0, Math.min(2, Number(parsed.lookouts) || 0)),
      leg: Math.max(0, Math.min(4, Number(parsed.leg) || 0)),
      reefSafeSide: parsed.reefSafeSide === 'starboard' ? 'starboard' : 'port',
      fogBearing: [0, 1, 2].includes(Number(parsed.fogBearing)) ? Number(parsed.fogBearing) : 0,
      resources: {
        hull: clamp(parsed.resources.hull),
        crew: clamp(Number(parsed.resources.crew) || 0),
        supplies: clamp(Number(parsed.resources.supplies) || 0),
        powder: clamp(Number(parsed.resources.powder) || 0),
        gold: Math.max(0, Math.round(Number(parsed.resources.gold) || 0)),
      },
      event: parsed.event ?? null,
      outcome: parsed.outcome ?? null,
      activeChoice: parsed.activeChoice ?? null,
      kraken: parsed.kraken ?? null,
    };
    if (state.phase === 'sailing' && !state.event) {
      return { ...state, event: buildEvent(state) };
    }
    if (state.phase === 'kraken' && !state.kraken) {
      return { ...state, phase: 'prep', kraken: null };
    }
    return state;
  } catch {
    return null;
  }
}

export function saveState(state: GameState): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Le jeu reste jouable sans sauvegarde locale.
  }
}

export function hasSave(): boolean {
  try {
    return !!window.localStorage.getItem(SAVE_KEY) && loadState() !== null;
  } catch {
    return false;
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Rien a effacer.
  }
}
