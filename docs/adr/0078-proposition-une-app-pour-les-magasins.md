# ADR 0078 — Proposition : une app pour le Play Store et l'App Store, avec Capacitor

Date : 2026-12-07 · État : **proposée** (essai dans la branche `app-mobile-essai`, rien n'est
publié ; à faire accepter par le propriétaire avant d'arriver sur `main`). Le numéro est à revoir
si un autre ADR prend 0078 entre-temps.

## Contexte

Le propriétaire a demandé : « si je veux faire une sortie du jeu sous playstore ainsi qu'apple
store, que devons nous faire ? ». Le jeu est une page web (Vite, React, PixiJS). Pour entrer
dans un magasin, il lui faut une **enveloppe** : une petite app de téléphone qui affiche le jeu.

Deux enveloppes ont été comparées :

- **TWA** (Trusted Web Activity) : une app Android qui ouvre le site en ligne dans Chrome, sans
  barre d'adresse. Très légère, le jeu se met à jour avec le site. Mais **Android seulement**, et
  presque aucun accès au téléphone (notifications natives limitées à celles du web).
- **Capacitor** : une app qui embarque le jeu construit et l'affiche dans une vue web, avec des
  modules pour les fonctions du téléphone (notifications, vibrations, liens profonds, achats
  intégrés). **Android et iOS** avec le même code.

## Décision proposée

1. **Capacitor** (version 9), pour les deux magasins. Apple refuse les « simples sites
   emballés » (règle 4.2) : il faudra ajouter des fonctions propres au téléphone, ce qu'une TWA
   ne sait pas faire, et la TWA n'existe pas sur iPhone.
2. L'enveloppe vit dans `mobile/`, **hors de l'espace pnpm du jeu** : ses dépendances
   (versions figées) n'entrent pas dans le jeu web, ni dans son poids, ni dans
   `pnpm check`. Elle prend le jeu construit (`packages/client/dist`) tel quel.
   Les dépendances de `mobile/package.json` : `@capacitor/core`, `@capacitor/android`,
   `@capacitor/ios`, `@capacitor/app` (savoir quand l'app revient au premier plan, recevoir
   les liens profonds) et, pour construire, `@capacitor/cli`. Ses commandes : `web` (construit
   le jeu), `sync` (le copie dans les projets natifs), `android` (le lance sur un émulateur).
   `.prettierignore` et `eslint.config.js` ignorent `mobile/` et les copies du jeu que Capacitor range dans les projets natifs.
3. Les projets natifs `mobile/android` et `mobile/ios` sont gardés dans le dépôt (c'est l'usage
   de Capacitor) ; la copie du jeu qu'ils contiennent ne l'est pas.
4. L'identifiant de l'app est provisoire : `com.origins27.jeu`. Il ne pourra plus changer après
   la première publication : le propriétaire le confirme avant.

## Ce qui reste à décider ou à faire (voir le document remis au propriétaire)

- Les liens de connexion par e-mail doivent rouvrir l'app (liens profonds vers
  `origins-27.pages.dev`), sinon la connexion par e-mail ne marche pas dans l'app.
- Les notifications, et les autres fonctions du téléphone, à ajouter avant d'envoyer à Apple.
- Une page publique de politique de confidentialité et une page de demande de suppression du
  compte hors de l'app (Google).
- Si la boutique d'apparences (ADR 0033) vend dans l'app : achats intégrés Google et Apple.
- Comment l'app suit les mises en ligne du jeu web, puisqu'elle embarque une version du jeu.

## Conséquences

- Chaque version de l'app passe par la relecture des magasins (de quelques heures à quelques
  jours) : l'app suit le site avec un temps de retard.
- La construction pour iPhone demande un Mac : un service dans le cloud ou une machine macOS de
  GitHub (gratuite pour un dépôt public).
- Une nouvelle dépendance (Capacitor) : cet ADR la couvre, une fois accepté.
