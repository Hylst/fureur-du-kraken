import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SAVE_KEY,
  buyPrep,
  chooseEvent,
  chooseRoute,
  continueAfterOutcome,
  dodge,
  fireCannon,
  fireEye,
  fireWeak,
  loadState,
  prepare,
  resolveChallenge,
  retryBoss,
  saveState,
  setSail,
  startGame,
  startKraken,
  tickKraken,
  useLookout,
} from './engine';
import type { GameState } from './types';

const store = new Map<string, string>();
vi.stubGlobal('window', {
  localStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value); },
    removeItem: (key: string) => { store.delete(key); },
  },
});

beforeEach(() => {
  store.clear();
});

function toReef(): GameState {
  let state = startGame({ reefSafeSide: 'port', fogBearing: 0, now: 1000 });
  state = prepare(state, 'supplies');
  state = chooseRoute(state, 'brisants');
  state = setSail(state);
  state = chooseEvent(state, 'reef');
  state = continueAfterOutcome(state);
  return state;
}

function toFishing(): GameState {
  let state = toReef();
  state = chooseEvent(state, 'port');
  state = continueAfterOutcome(state);
  return state;
}

function toPirate(): GameState {
  let state = toFishing();
  state = chooseEvent(state, 'skip');
  state = continueAfterOutcome(state);
  return state;
}

function toPrep(): GameState {
  let state = toPirate();
  state = chooseEvent(state, 'flee');
  state = continueAfterOutcome(state);
  return state;
}

function toPhase2(): GameState {
  let state = startKraken(toPrep());
  state = fireCannon(state, 'port', 2000);
  state = fireCannon(state, 'starboard', 2000);
  state = fireCannon(state, 'port', 2000);
  return state;
}

function toPhase3(): GameState {
  let state = toPhase2();
  state = fireWeak(state, true, 2000);
  state = fireWeak(state, true, 2000);
  state = fireWeak(state, true, 2000);
  return state;
}

describe('port et préparation', () => {
  it('démarre à Tortuga avec des réserves maigres', () => {
    const state = startGame({ now: 1000 });
    expect(state.phase).toBe('harbor');
    expect(state.resources).toEqual({ hull: 70, crew: 70, supplies: 40, powder: 40, gold: 100 });
    expect(state.route).toBeNull();
  });

  it('achète des vivres et refuse le doublon', () => {
    let state = startGame({ now: 1000 });
    state = prepare(state, 'supplies');
    expect(state.resources.gold).toBe(60);
    expect(state.resources.supplies).toBe(75);
    expect(state.preparations.supplies).toBe(true);
    const again = prepare(state, 'supplies');
    expect(again.resources.gold).toBe(60);
  });

  it('ne peut pas tout acheter avec 100 or', () => {
    let state = startGame({ now: 1000 });
    state = prepare(state, 'supplies');
    state = prepare(state, 'hull');
    const before = state.resources.gold;
    state = prepare(state, 'powder');
    expect(before).toBe(25);
    expect(state.resources.gold).toBe(25);
    expect(state.preparations.powder).toBe(false);
  });

  it('exige une route pour lever l ancre', () => {
    let state = startGame({ now: 1000 });
    state = setSail(state);
    expect(state.phase).toBe('harbor');
    state = chooseRoute(state, 'brisants');
    state = setSail(state);
    expect(state.phase).toBe('sailing');
    expect(state.event?.id).toBe('storm');
    expect(state.resources.supplies).toBe(32);
  });
});

describe('traversée', () => {
  it('affale les voiles et consomme les vivres', () => {
    let state = startGame({ now: 1000 });
    state = chooseRoute(state, 'brisants');
    state = setSail(state);
    state = chooseEvent(state, 'reef');
    expect(state.outcome?.title).toContain('voiles');
    expect(state.resources.supplies).toBe(22);
    expect(state.resources.crew).toBe(74);
  });

  it('révèle le récif avec la vigie et paie le bon chenal', () => {
    let state = startGame({ now: 1000 });
    state = prepare(state, 'lookout');
    state = chooseRoute(state, 'brisants');
    state = setSail(state);
    state = chooseEvent(state, 'reef');
    state = continueAfterOutcome(state);
    expect(state.event?.id).toBe('reef');
    state = useLookout(state);
    expect(state.revealed).toBe(true);
    expect(state.lookouts).toBe(0);
    state = chooseEvent(state, state.reefSafeSide);
    expect(state.resources.gold).toBe(95);
    expect(state.outcome?.tone).toBe('good');
  });

  it('prend le mauvais chenal et encaisse la roche', () => {
    const state = toReef();
    const wrong = state.reefSafeSide === 'port' ? 'starboard' : 'port';
    const next = chooseEvent(state, wrong);
    expect(next.resources.hull).toBe(50);
    expect(next.outcome?.tone).toBe('bad');
  });

  it('réussit la pêche et gagne vivres et or', () => {
    let state = toFishing();
    state = chooseEvent(state, 'fish');
    expect(state.activeChoice).toBe('fish');
    state = resolveChallenge(state, true);
    expect(state.resources.supplies).toBe(56);
    expect(state.resources.gold).toBe(85);
  });

  it('rate la pêche et perd des vivres', () => {
    let state = toFishing();
    state = chooseEvent(state, 'fish');
    state = resolveChallenge(state, false);
    expect(state.resources.supplies).toBe(36);
  });

  it('navigue dans la brume et choisit le bon cap', () => {
    let state = startGame({ now: 1000, fogBearing: 0 });
    state = chooseRoute(state, 'brumes');
    state = setSail(state);
    state = chooseEvent(state, 'reef');
    state = continueAfterOutcome(state);
    expect(state.event?.id).toBe('fog');
    state = chooseEvent(state, 'bearing-ne');
    expect(state.outcome?.tone).toBe('good');
  });

  it('rate le cap dans la brume et touche les hauts-fonds', () => {
    let state = startGame({ now: 1000, fogBearing: 0 });
    state = chooseRoute(state, 'brumes');
    state = setSail(state);
    state = chooseEvent(state, 'reef');
    state = continueAfterOutcome(state);
    state = chooseEvent(state, 'bearing-se');
    expect(state.resources.hull).toBe(60);
    expect(state.outcome?.tone).toBe('bad');
  });

  it('réussit la salve pirate', () => {
    let state = toPirate();
    state = chooseEvent(state, 'fire');
    state = resolveChallenge(state, true);
    expect(state.resources.gold).toBe(125);
    expect(state.resources.powder).toBe(25);
    expect(state.outcome?.tone).toBe('good');
  });

  it('parlemente seulement avec assez d or', () => {
    let state = toPirate();
    const poor = { ...state, resources: { ...state.resources, gold: 10 } };
    expect(chooseEvent(poor, 'parley')).toBe(poor);
    state = chooseEvent(state, 'parley');
    expect(state.resources.gold).toBe(45);
    expect(state.outcome?.tone).toBe('info');
  });

  it('arrive à la Fosse avec les préparatifs', () => {
    let state = toPrep();
    expect(state.phase).toBe('prep');
    state = buyPrep(state, 'hull');
    expect(state.resources.gold).toBe(50);
    state = startKraken(state, 1000);
    expect(state.phase).toBe('kraken');
    expect(state.kraken?.phase).toBe(1);
  });

  it('perd le navire quand la coque tombe à zéro', () => {
    let state = startGame({ now: 1000 });
    state = chooseRoute(state, 'brisants');
    state = setSail(state);
    state = { ...state, resources: { ...state.resources, hull: 5 } };
    state = chooseEvent(state, 'hold');
    state = resolveChallenge(state, false);
    expect(state.phase).toBe('lost');
  });
});

describe('Kraken', () => {
  it('touche le bon canon et passe à la carapace après trois coups', () => {
    let state = toPhase2();
    expect(state.kraken?.phase).toBe(2);
    expect(state.resources.powder).toBe(10);
  });

  it('encaisse un tentacule manqué', () => {
    let state = startKraken(toPrep(), 1000);
    state = fireCannon(state, 'starboard', 2000);
    expect(state.resources.hull).toBe(58);
    expect(state.kraken?.hits).toBe(0);
  });

  it('brise la carapace et ouvre l œil', () => {
    const state = toPhase3();
    expect(state.kraken?.phase).toBe(3);
    expect(state.kraken?.eyeOpen).toBe(false);
  });

  it('esquive, touche l œil deux fois et gagne', () => {
    let state = toPhase3();
    state = dodge(state, 3000);
    expect(state.kraken?.eyeOpen).toBe(true);
    state = fireEye(state, true, 3500);
    expect(state.phase).toBe('kraken');
    state = dodge(state, 4000);
    state = fireEye(state, true, 4500);
    expect(state.phase).toBe('won');
    expect(state.resources.gold).toBe(575);
  });

  it('rate l esquive et perd de la coque', () => {
    let state = toPhase3();
    state = tickKraken(state, 9000);
    expect(state.resources.hull).toBe(45);
  });

  it('reprend le combat après un naufrage', () => {
    let state = toPhase3();
    state = { ...state, phase: 'lost', resources: { ...state.resources, hull: 0 } };
    state = retryBoss(state, 5000);
    expect(state.phase).toBe('kraken');
    expect(state.resources.hull).toBe(40);
    expect(state.resources.powder).toBe(20);
  });
});

describe('sauvegarde', () => {
  it('enregistre et relit une partie', () => {
    let state = startGame({ now: 1000 });
    state = chooseRoute(state, 'brumes');
    saveState(state);
    const loaded = loadState();
    expect(loaded?.route).toBe('brumes');
    expect(loaded?.phase).toBe('harbor');
  });

  it('refuse un JSON corrompu sans jeter', () => {
    store.set(SAVE_KEY, '{pas du json');
    expect(loadState()).toBeNull();
  });

  it('refuse une ancienne version', () => {
    store.set(SAVE_KEY, JSON.stringify({ version: 1, phase: 'sailing', resources: { hull: 10 } }));
    expect(loadState()).toBeNull();
  });

  it('reconstruit un événement manquant', () => {
    let state = startGame({ now: 1000 });
    state = chooseRoute(state, 'brisants');
    state = setSail(state);
    const broken = { ...state, event: null };
    saveState(broken);
    const loaded = loadState();
    expect(loaded?.event?.id).toBe('storm');
  });
});
