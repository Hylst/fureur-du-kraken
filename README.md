# La Fureur du Kraken

Jeu d'aventure maritime en trois actes, servi sur https://games.hylst.fr/fureur-du-kraken/.

## Contenu

Le navire est à quai à Tortuga. Avec cent doublons, il faut choisir quoi
emporter : vivres, radoub, poudre ou vigie. Une route se choisit ensuite, Les
Brisants ou Les Brumes, et la traversée se joue en quatre étapes : Le Grain, le
Récif ou la Brume, le Banc et la Voile noire. Chaque étape met une activité au
premier plan : une épreuve de barre, la vigie qui repère le chenal, la pêche qui
refait les vivres, la salve contre le pirate. Les vivres fondent à chaque étape,
la coque encaisse les erreurs, la poudre paie les tirs et l'équipage peut se
mutiner.

La Fosse se combat en trois phases : les tentacules, la carapace et l'œil. Il
faut viser le bon canon, suivre un réticule sur les points faibles, esquiver le
balayage puis tirer dans l'œil. Sans poudre, les charges de fortune secouent la
coque. Une défaite dans la Fosse propose de reprendre le combat. La partie est
sauvegardée dans le navigateur.

## Build

```bash
npm ci
npm run test
npm run build
```

Le build est dans `dist/`, avec un `index.html` mono-fichier, les sons locaux,
les illustrations, les icônes et l'image Open Graph. Aucune ressource externe
n'est chargée au runtime.

## Assets

- Onze illustrations WebP générées localement : port, mer calme, tempête,
  récif, brume, voile noire, pêche, naufrage, Kraken, parchemin et poisson.
- Musique et bruitages mp3 générés localement avec Stable Audio 3, puis
  convertis avec ffmpeg. Les anciens ogg restent en secours si un mp3 manque.
- Aucune requête vers un service d'image, de police ou d'audio distant.

## Tests

`src/game/engine.test.ts` couvre les ressources, les préparatifs, les
événements, les trois phases du Kraken et le chargement d'une sauvegarde
corrompue. Lancer `npm run test`.

## Crédits

Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes, musique et
bruitages générés par IA.

## Licence

AGPL-3.0-or-later. Voir `LICENSE`.
