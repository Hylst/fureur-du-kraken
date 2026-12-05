export type Act = 1 | 2 | 3;
export type Phase = 'harbor' | 'sailing' | 'prep' | 'kraken' | 'won' | 'lost';
export type RouteId = 'brisants' | 'brumes';
export type ResourceKey = 'hull' | 'crew' | 'supplies' | 'powder';
export type Tone = 'info' | 'good' | 'bad' | 'epic';
export type ChallengeKind = 'steer' | 'aim' | 'fish' | 'dodge';

export interface Resources {
  hull: number;
  crew: number;
  supplies: number;
  powder: number;
  gold: number;
}

export interface LogEntry {
  id: number;
  act: number;
  text: string;
  tone: Tone;
}

export interface Challenge {
  kind: ChallengeKind;
  title: string;
  help: string;
  duration: number;
  zone: number;
}

export interface EventChoice {
  id: string;
  label: string;
  hint: string;
  tone: 'safe' | 'risky' | 'bold';
  challenge?: Challenge;
  disabled?: boolean;
  reason?: string;
}

export interface EventView {
  id: string;
  scene: string;
  kicker: string;
  title: string;
  text: string;
  choices: EventChoice[];
}

export interface Outcome {
  title: string;
  text: string;
  tone: Tone;
  deltas: Partial<Resources>;
}

export interface KrakenState {
  phase: 1 | 2 | 3;
  hits: number;
  target: number;
  side: 'port' | 'starboard';
  windowEnd: number;
  message: string;
  dodgeUntil: number;
  eyeUntil: number;
  eyeOpen: boolean;
  weakPoint: number;
}

export interface GameState {
  version: 2;
  phase: Phase;
  act: Act;
  route: RouteId | null;
  leg: number;
  resources: Resources;
  preparations: {
    supplies: boolean;
    hull: boolean;
    powder: boolean;
    lookout: boolean;
  };
  lookouts: number;
  event: EventView | null;
  activeChoice: string | null;
  revealed: boolean;
  outcome: Outcome | null;
  kraken: KrakenState | null;
  log: LogEntry[];
  startedAt: number;
  reefSafeSide: 'port' | 'starboard';
  fogBearing: number;
  turns: number;
}

export interface PrepItem {
  id: 'supplies' | 'hull' | 'powder' | 'lookout';
  label: string;
  description: string;
  cost: number;
  effect: string;
}
