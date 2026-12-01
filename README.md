# La Fureur du Kraken

Jeu pirate de navigation servi sur https://games.hylst.fr/fureur-du-kraken/.

## Contenu

Sept activités sur le pont : la barre, les canons, la carte au trésor, le guet,
la boussole, la pêche et le journal de bord. Le navire suit un cap vers la fosse
du Kraken : distance, météo, vivres, moral, coque et jours en mer changent la
vitesse et les événements. Les découvertes de la carte et du guet rapportent or,
renommée et lieues ; la pêche nourrit l'équipage. À l'arrivée, un combat contre
le Kraken demande de viser le bon canon, d'esquiver les tentacules et de tenir
la coque. La progression est sauvegardée dans le navigateur.

## Build

```bash
npm ci
npm run build
```

Le build est dans `dist/`, avec un `index.html` mono-fichier, les sons locaux,
les illustrations, les icônes et l'image Open Graph. Aucune ressource externe
n'est chargée au runtime.

## Assets

- Quatre illustrations webp générées localement : le Kraken, le navire, le
  parchemin de la carte et le poisson de la pêche.
- Musique et bruitages mp3 générés localement avec Stable Audio 3, puis
  convertis avec ffmpeg. Les anciens ogg restent en secours si un mp3 manque.
- Aucune requête vers un service d'image, de police ou d'audio distant.

## Crédits

Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes, musique et
bruitages générés par IA.

## Licence

AGPL-3.0-or-later. Voir `LICENSE`.
