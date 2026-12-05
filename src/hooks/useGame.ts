import { useCallback, useEffect, useState } from 'react';
import {
  buyPrep,
  chooseEvent,
  chooseRoute,
  clearSave,
  continueAfterOutcome,
  dodge,
  fireCannon,
  fireEye,
  fireWeak,
  hasSave,
  loadState,
  prepare,
  resolveChallenge,
  retryBoss,
  saveState,
  setSail,
  startGame,
  startKraken,
  tickKraken,
} from '../game/engine';
import type { GameState, ResourceKey } from '../game/types';
import { playSound } from './useAudio';

type PrepId = 'supplies' | 'hull' | 'powder' | 'lookout';
type CombatPrepId = 'hull' | 'powder' | 'crew';

export function useGame() {
  const [state, setState] = useState<GameState>(() => loadState() ?? startGame());
  const [intro, setIntro] = useState(true);
  const [savedGame, setSavedGame] = useState(() => hasSave());

  useEffect(() => {
    if (intro) return;
    saveState(state);
    setSavedGame(true);
  }, [state, intro]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setState((current) => tickKraken(current));
    }, 250);
    return () => window.clearInterval(interval);
  }, []);

  const newGame = useCallback(() => {
    clearSave();
    setState(startGame());
    setSavedGame(false);
    setIntro(false);
    playSound('click', 0.4);
  }, []);

  const continueGame = useCallback(() => {
    const loaded = loadState();
    if (loaded) setState(loaded);
    setIntro(false);
    playSound('click', 0.4);
  }, []);

  const doPrepare = useCallback((id: PrepId) => {
    setState((current) => prepare(current, id));
    playSound('loot', 0.45);
  }, []);

  const doRoute = useCallback((route: 'brisants' | 'brumes') => {
    setState((current) => chooseRoute(current, route));
    playSound('click', 0.35);
  }, []);

  const doSail = useCallback(() => {
    setState((current) => setSail(current));
    playSound('creak', 0.5);
  }, []);

  const doLookout = useCallback(() => {
    setState((current) => chooseEvent(current, 'lookout'));
    playSound('click', 0.35);
  }, []);

  const doChoose = useCallback((choiceId: string) => {
    setState((current) => chooseEvent(current, choiceId));
    playSound('click', 0.35);
  }, []);

  const doResolve = useCallback((success: boolean) => {
    setState((current) => resolveChallenge(current, success));
    playSound(success ? 'loot' : 'splash', 0.55);
  }, []);

  const doContinue = useCallback(() => {
    setState((current) => continueAfterOutcome(current));
    playSound('click', 0.3);
  }, []);

  const doBuyPrep = useCallback((id: CombatPrepId) => {
    setState((current) => buyPrep(current, id));
    playSound('loot', 0.45);
  }, []);

  const doStartKraken = useCallback(() => {
    setState((current) => startKraken(current));
    playSound('kraken', 0.8);
  }, []);

  const doFire = useCallback((side: 'port' | 'starboard') => {
    setState((current) => fireCannon(current, side));
    playSound('fire', 0.8);
  }, []);

  const doWeak = useCallback((success: boolean) => {
    setState((current) => fireWeak(current, success));
    playSound('fire', 0.75);
  }, []);

  const doDodge = useCallback(() => {
    setState((current) => dodge(current));
    playSound('creak', 0.5);
  }, []);

  const doEye = useCallback((success: boolean) => {
    setState((current) => fireEye(current, success));
    playSound('fire', 0.9);
  }, []);

  const doRetry = useCallback(() => {
    setState((current) => retryBoss(current));
    playSound('kraken', 0.7);
  }, []);

  const resources: Record<ResourceKey, number> = {
    hull: state.resources.hull,
    crew: state.resources.crew,
    supplies: state.resources.supplies,
    powder: state.resources.powder,
  };

  return {
    state,
    intro,
    savedGame,
    resources,
    newGame,
    continueGame,
    prepare: doPrepare,
    chooseRoute: doRoute,
    setSail: doSail,
    lookout: doLookout,
    choose: doChoose,
    resolve: doResolve,
    next: doContinue,
    buyPrep: doBuyPrep,
    startKraken: doStartKraken,
    fire: doFire,
    weak: doWeak,
    dodge: doDodge,
    eye: doEye,
    retry: doRetry,
  };
}
