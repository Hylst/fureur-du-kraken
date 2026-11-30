import { useState, useCallback, useEffect } from 'react';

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
}

export const useGameState = () => {
  const [state, setState] = useState<GameState>({
    gold: 100,
    reputation: 50,
    daysAtSea: 1,
    crewMood: 'happy',
    shipCondition: 100,
    supplies: 80,
    discoveries: [],
    weather: 'clear',
    timeOfDay: 'day',
  });

  const addGold = useCallback((amount: number) => {
    setState(prev => ({ ...prev, gold: Math.max(0, prev.gold + amount) }));
  }, []);

  const addDiscovery = useCallback((discovery: string) => {
    setState(prev => {
      if (prev.discoveries.includes(discovery)) return prev;
      return {
        ...prev,
        discoveries: [...prev.discoveries, discovery],
        reputation: prev.reputation + 5,
      };
    });
  }, []);

  const advanceTime = useCallback(() => {
    setState(prev => {
      const times: Array<GameState['timeOfDay']> = ['dawn', 'day', 'dusk', 'night'];
      const currentIndex = times.indexOf(prev.timeOfDay);
      const nextTime = times[(currentIndex + 1) % times.length];
      const newDays = nextTime === 'dawn' ? prev.daysAtSea + 1 : prev.daysAtSea;

      const weathers: Array<GameState['weather']> = ['clear', 'cloudy', 'rain', 'storm', 'fog'];
      const weatherRoll = Math.random();
      let newWeather = prev.weather;
      if (weatherRoll > 0.7) {
        newWeather = weathers[Math.floor(Math.random() * weathers.length)];
      }

      const newSupplies = Math.max(0, prev.supplies - 2);

      let newMood = prev.crewMood;
      if (newSupplies < 20) newMood = 'mutinous';
      else if (newSupplies < 40) newMood = 'restless';
      else if (newSupplies < 60) newMood = 'neutral';
      else newMood = 'happy';

      return {
        ...prev,
        timeOfDay: nextTime,
        daysAtSea: newDays,
        weather: newWeather,
        supplies: newSupplies,
        crewMood: newMood,
      };
    });
  }, []);

  const setTimeOfDay = useCallback((timeOfDay: GameState['timeOfDay']) => {
    setState(prev => ({ ...prev, timeOfDay }));
  }, []);

  const repairShip = useCallback((amount: number) => {
    setState(prev => {
      const cost = Math.ceil(amount / 2);
      if (prev.gold < cost || prev.shipCondition >= 100) return prev;
      return {
        ...prev,
        shipCondition: Math.min(100, prev.shipCondition + amount),
        gold: prev.gold - cost,
      };
    });
  }, []);

  const buySupplies = useCallback((amount: number) => {
    setState(prev => {
      const cost = Math.ceil(amount / 3);
      if (prev.gold < cost || prev.supplies >= 100) return prev;
      return {
        ...prev,
        supplies: Math.min(100, prev.supplies + amount),
        gold: prev.gold - cost,
      };
    });
  }, []);

  // Le temps avance tout seul : meteo, reserves et moral suivent.
  useEffect(() => {
    const interval = setInterval(advanceTime, 30000);
    return () => clearInterval(interval);
  }, [advanceTime]);

  return {
    state,
    addGold,
    addDiscovery,
    advanceTime,
    setTimeOfDay,
    repairShip,
    buySupplies,
  };
};
