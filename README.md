# La Fureur du Kraken

Jeu pirate de navigation servi sur https://games.hylst.fr/fureur-du-kraken/.

## Contenu

Sept activités sur le pont : la barre, les canons, la carte au trésor, le guet,
la boussole, la pêche et le journal de bord. Le jeu suit l'or, les réserves, la
météo, le moral de l'équipage et les jours en mer.

## Build

```bash
npm ci
npm run build
```

Le build est dans `dist/`, avec un `index.html` mono-fichier, les sons locaux,
les icônes et l'image Open Graph. Aucune ressource externe n'est chargée au
runtime.

## Sons

Les quatre sons (`ocean`, `cannon`, `click`, `coin`) sont générés localement
avec ffmpeg. Ils ne viennent d'aucune bibliothèque tierce.

## Crédits

Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes générés
par IA.

## Licence

AGPL-3.0-or-later. Voir `LICENSE`.
