import type { EventView, GameState, PrepItem, RouteId } from './types';

export const SCENES = {
  harbor: { image: './images/harbor.webp', alt: 'Le navire à quai dans le port de Tortuga, au petit matin' },
  calm: { image: './images/sea-calm.webp', alt: 'Le navire toutes voiles dehors sur une mer calme' },
  storm: { image: './images/sea-storm.webp', alt: 'Le navire dans la tempête, frappé par la foudre' },
  reef: { image: './images/sea-reef.webp', alt: 'Le navire dans un chenal bordé de roches noires' },
  fog: { image: './images/sea-fog.webp', alt: 'Le navire dans la brume, guidé par un phare' },
  pirate: { image: './images/sea-pirate.webp', alt: 'Le navire face à un vaisseau pirate aux voiles rouges' },
  fishing: { image: './images/sea-fishing.webp', alt: 'Le navire au mouillage, des dauphins autour de la coque' },
  wreck: { image: './images/wreck.webp', alt: 'Le navire qui sombre dans la nuit, des tentacules au loin' },
  kraken: { image: './images/kraken.webp', alt: 'Le Kraken dressé au-dessus du navire dans la tempête' },
} as const;

export const ROUTES: Record<RouteId, {
  name: string;
  short: string;
  description: string;
  nodes: string[];
  middle: 'reef' | 'fog';
}> = {
  brisants: {
    name: 'Les Brisants',
    short: 'La route courte',
    description: 'Un chenal de roche noire, direct mais traitre. Le Récif du Serpent garde le passage.',
    nodes: ['Tortuga', 'Le Grain', 'Le Récif', 'Le Banc', 'La Voile noire', 'La Fosse'],
    middle: 'reef',
  },
  brumes: {
    name: 'Les Brumes',
    short: 'La route longue',
    description: 'Un détour silencieux où la boussole compte plus que la vitesse. Le phare des Noyés vous attend.',
    nodes: ['Tortuga', 'Le Grain', 'La Brume', 'Le Banc', 'La Voile noire', 'La Fosse'],
    middle: 'fog',
  },
};

export const PREPARATIONS: PrepItem[] = [
  {
    id: 'supplies',
    label: 'Charger les vivres',
    description: 'Des tonneaux d\'eau, de salaison et de biscuit pour tenir la traversée.',
    cost: 40,
    effect: '+35 vivres',
  },
  {
    id: 'hull',
    label: 'Radouber la coque',
    description: 'Le calfat remplace trois bordés et goudronne les coutures.',
    cost: 35,
    effect: '+25 coque',
  },
  {
    id: 'powder',
    label: 'Descendre la poudre',
    description: 'Des barils secs, à l\'abri de l\'humidité, pour les canons.',
    cost: 35,
    effect: '+30 poudre',
  },
  {
    id: 'lookout',
    label: 'Recruter une vigie',
    description: 'Un œil neuf dans la hune, payé d\'avance et nourri comme il faut.',
    cost: 20,
    effect: '+15 équipage, +1 vigie',
  },
];

export const EVENT_LABELS = ['Le Grain', 'Le Récif', 'Le Banc', 'La Voile noire'];

export function currentNode(state: GameState): number {
  if (state.phase === 'kraken' || state.phase === 'won') return 5;
  if (state.phase === 'prep') return 4;
  if (state.phase === 'harbor') return 0;
  return Math.min(4, state.leg + 1);
}

export function objectiveFor(state: GameState): string {
  if (state.phase === 'harbor') return 'Préparer le navire et choisir une route.';
  if (state.phase === 'prep') return 'Derniers préparatifs avant la Fosse.';
  if (state.phase === 'kraken') return 'Vaincre le Kraken.';
  if (state.phase === 'won') return 'La mer est libre.';
  if (state.phase === 'lost') return 'Le voyage s\'arrête ici.';
  const route = state.route ? ROUTES[state.route] : null;
  return route ? `Traverser ${route.name}, étape ${Math.min(4, state.leg + 1)} sur 4.` : 'Traverser la mer.';
}

export function buildEvent(state: GameState): EventView {
  const route = state.route ?? 'brisants';
  const step = state.leg + 1;

  if (state.leg === 0) {
    return {
      id: 'storm',
      scene: SCENES.storm.image,
      kicker: `Étape ${step} sur 4`,
      title: 'Le Grain',
      text: 'La mer se lève en murailles noires. Le vent arrache l\'écume des crêtes et le navire gémit dans chaque membrures. L\'équipage attend un ordre.',
      choices: [
        {
          id: 'reef',
          label: 'Affaler les voiles',
          hint: 'Vivres -10, équipage +4. La coque passe sans dommage.',
          tone: 'safe',
        },
        {
          id: 'hold',
          label: 'Tenir le cap',
          hint: 'Épreuve de barre. Réussite : coque -5 et poudre +5. Échec : coque -20.',
          tone: 'bold',
          challenge: {
            kind: 'steer',
            title: 'Tenir la barre',
            help: 'Le navire roule. Ramenez l\'aiguille dans la zone claire et gardez-la jusqu\'au bout.',
            duration: 6,
            zone: 18,
          },
        },
      ],
    };
  }

  if (state.leg === 1) {
    if (ROUTES[route].middle === 'reef') {
      return {
        id: 'reef',
        scene: SCENES.reef.image,
        kicker: `Étape ${step} sur 4`,
        title: 'Le Récif du Serpent',
        text: state.revealed
          ? `Les roches affleurent de part et d\'autre. La vigie a vu le chenal : il file à ${state.reefSafeSide === 'port' ? 'bâbord' : 'tribord'}, entre deux dents noires.`
          : 'Des dents de basalte affleurent de part et d\'autre. Un chenal étroit serpente entre les roches, et la houle y brise en rideaux blancs. Sans repère, il faut choisir.',
        choices: [
          {
            id: 'lookout',
            label: 'Envoyer la vigie',
            hint: state.lookouts > 0 ? 'Consomme 1 vigie et révèle le bon chenal.' : 'Plus aucune vigie disponible.',
            tone: 'safe',
            disabled: state.lookouts <= 0 || state.revealed,
            reason: state.revealed ? 'Le chenal est déjà repéré.' : 'Plus aucune vigie disponible.',
          },
          {
            id: 'port',
            label: 'Prendre à bâbord',
            hint: state.revealed && state.reefSafeSide === 'port' ? 'Le chenal de la vigie. +15 or.' : 'Si le chenal est bon : +15 or. Sinon : coque -20.',
            tone: 'risky',
          },
          {
            id: 'starboard',
            label: 'Prendre à tribord',
            hint: state.revealed && state.reefSafeSide === 'starboard' ? 'Le chenal de la vigie. +15 or.' : 'Si le chenal est bon : +15 or. Sinon : coque -20.',
            tone: 'risky',
          },
        ],
      };
    }

    return {
      id: 'fog',
      scene: SCENES.fog.image,
      kicker: `Étape ${step} sur 4`,
      title: 'La Brume des Noyés',
      text: state.revealed
        ? 'La brume avale tout. La vigie a repéré la lueur du phare : il faut la garder à bâbord et mettre le cap au nord-est.'
        : 'La brume avale le ciel et la mer. Le loch ne donne plus rien. Une lueur pâle glisse quelque part à bâbord, puis disparaît.',
      choices: [
        {
          id: 'lookout',
          label: 'Envoyer la vigie',
          hint: state.lookouts > 0 ? 'Consomme 1 vigie et confirme le cap.' : 'Plus aucune vigie disponible.',
          tone: 'safe',
          disabled: state.lookouts <= 0 || state.revealed,
          reason: state.revealed ? 'Le cap est déjà confirmé.' : 'Plus aucune vigie disponible.',
        },
        {
          id: 'bearing-ne',
          label: 'Mettre le cap au nord-est',
          hint: 'Garder le phare à bâbord. Le passage le plus sûr.',
          tone: 'risky',
        },
        {
          id: 'bearing-e',
          label: 'Mettre le cap à l\'est',
          hint: 'Droit dans la brume, sans repère.',
          tone: 'risky',
        },
        {
          id: 'bearing-se',
          label: 'Mettre le cap au sud-est',
          hint: 'La houle pousse vers les hauts-fonds.',
          tone: 'risky',
        },
        {
          id: 'wait',
          label: 'Attendre que la brume se lève',
          hint: 'Vivres -10, équipage -5. Aucun dommage.',
          tone: 'safe',
        },
      ],
    };
  }

  if (state.leg === 2) {
    return {
      id: 'fishing',
      scene: SCENES.fishing.image,
      kicker: `Étape ${step} sur 4`,
      title: 'Le Banc de poissons',
      text: 'L\'eau se teinte d\'argent. Des thons filent sous la quille et l\'équipage sort les lignes. Le navire peut s\'offrir une halte.',
      choices: [
        {
          id: 'fish',
          label: 'Ferrer le banc',
          hint: 'Réussite : vivres +15, or +10. Échec : vivres -5.',
          tone: 'bold',
          challenge: {
            kind: 'fish',
            title: 'Ferrer le banc',
            help: 'Le poisson passe sous la ligne. Touchez « Ferrer » quand il est dans la zone claire.',
            duration: 4,
            zone: 22,
          },
        },
        {
          id: 'skip',
          label: 'Continuer sans pêcher',
          hint: 'Aucun gain, aucun risque.',
          tone: 'safe',
        },
      ],
    };
  }

  return {
    id: 'pirate',
    scene: SCENES.pirate.image,
    kicker: `Étape ${step} sur 4`,
    title: 'La Voile noire',
    text: 'Un trois-mâts noir sort de la brume, ses voiles rouges gonflées comme une plaie. Un pavillon à tête de mort claque au vent. Il vient droit sur vous.',
    choices: [
      {
        id: 'fire',
        label: 'Tirer une salve',
        hint: 'Réussite : +50 or, poudre -15. Échec : coque -15, poudre -10.',
        tone: 'bold',
        challenge: {
          kind: 'aim',
          title: 'Tirer une salve',
          help: 'Le réticule balaie le pont ennemi. Touchez « Tirer » quand il croise la zone claire.',
          duration: 3,
          zone: 18,
        },
        disabled: state.resources.powder < 10,
        reason: 'Pas assez de poudre pour une salve.',
      },
      {
        id: 'flee',
        label: 'Fuir sous le vent',
        hint: 'Vivres -15, équipage -5. Aucun dommage.',
        tone: 'safe',
      },
      {
        id: 'parley',
        label: 'Parlementer',
        hint: 'Or -30, équipage +5. Le pirate vous laisse passer.',
        tone: 'risky',
        disabled: state.resources.gold < 30,
        reason: 'Il vous faut 30 or pour acheter le passage.',
      },
    ],
  };
}

export const PREP = {
  kicker: 'Dernière escale',
  title: 'La Fosse du Kraken',
  text: 'L\'eau devient noire et lisse comme de l\'huile. Les sondes ne touchent plus le fond. Au loin, une masse se déplace sous la surface. Il reste une nuit avant la Fosse.',
};

export const KRAKEN_TEXT = {
  1: {
    title: 'Les Tentacules',
    text: 'Le Kraken jaillit dans un grondement de tempête. Deux tentacules fouettent les flancs du navire. Visez le bon canon avant que le coup ne retombe.',
  },
  2: {
    title: 'La Carapace',
    text: 'La bête se replie. Trois points faibles luisent sous les écailles, mais le réticule dérive avec la houle.',
  },
  3: {
    title: 'L\'Œil',
    text: 'Le Kraken se cabre. Son œil s\'ouvre, immense et jaune. Esquivez le balayage, puis frappez au centre.',
  },
};

export const END_TEXT = {
  won: {
    title: 'Le Kraken est vaincu',
    text: 'La mer se referme sur la dépouille. Les survivants rentrent à Tortuga avec une histoire que personne ne croira. Votre nom reste dans les registres du port, en marge, à côté de celui du vieux pirate.',
  },
  lost: {
    title: 'Le navire sombre',
    text: 'La coque cède dans un craquement de bois vert. L\'eau monte, noire et froide. Le Kraken reprend sa place dans la Fosse, et la mer efface les traces.',
  },
};
