# ADR 0277 — Des parties jouées avant la mise en ligne, et un site cassé qui revient seul en arrière

Date : 2027-01-01 · État : décidé par Claude, suite de la méthode choisie par le propriétaire
(ADR 0276). Complète B-27 et F-22. Vaut dans les deux modes.

Changé en partie par l'ADR 0283 (01/01/2027) : six parties au point 1 ; la première suit tout le guide, la
nouvelle le suit à quatre tailles d'écran, dont un ordinateur.

Fichiers de la barrière touchés :

- `.github/workflows/ci.yml` : travail `parties`, exigé avant le serveur et le site ; dans `deploy`,
  la version en ligne est notée, le site est vérifié, puis rétabli s'il est cassé ;
- `package.json` : commande `parties`, et `site-en-ligne.test.cjs` dans `regles:essais` ;
- `scripts/regles` : `site-en-ligne.test.cjs` (nouveau), `sensibles.cjs` (deux dossiers de plus),
  `regles.test.cjs` (le test « le site part après le serveur » passe, entier, dans le nouveau
  fichier, et exige `parties` en plus) ;
- `docs/regles` : `backend.md` (B-27), `interface.md` (F-22), `dette.json` (F-22 est construit).

Hors barrière, mais désormais sensibles : `scripts/parties` et `scripts/mise-en-ligne` (nouveaux).

## Contexte

En mode `atelier`, presque plus personne ne relit. Il faut donc qu'une machine joue avant, et qu'un
site cassé ne le reste pas après. Jusqu'ici, aucune partie n'était jouée dans la CI, et elle se
contentait de lire le code 200 de la page.

## Décision

1. **Cinq parties jouées par la CI** (`pnpm parties`) : naître, suivre le guide jusqu'au premier
   chantier et recharger ; améliorer un organite ; ouvrir chaque onglet et chaque rubrique ; rouvrir
   une partie de la version de sauvegarde précédente ; voir le jeu dire que son serveur ne répond pas.
   Elles jouent le site exact qui partira, en taille téléphone, dans le Chrome de la machine de
   GitHub, sans dépendance nouvelle. Une erreur de la console, ou une demande hors de la machine, fait
   échouer.
2. **Elles attendent un état, jamais une durée.** Au bout de deux minutes sans cet état, c'est une
   panne.
3. **Un site qui ne répond plus revient seul à la version d'avant.** Après l'envoi, la CI lit la page,
   ses scripts et ses styles aux deux adresses. S'ils manquent encore après trois minutes, elle
   demande à Cloudflare de resservir la version d'avant, puis échoue en le disant. La version
   d'avant est l'envoi qui porte le dernier commit mis en ligne avec succès, celui auquel on compare :
   chaque envoi donne son commit à Cloudflare (`--commit-hash`). Ni un envoi dont la CI a été annulée,
   ni une version remise à la main ne peut donc prendre sa place.
4. **Pas de retour si `SAVE_VERSION` ou `supabase/migrations` a changé** depuis le dernier commit en
   ligne : l'ancien jeu refuserait les parties récentes. La CI échoue alors avec « SITE CASSÉ, pas de
   retour automatique », et on répare vers l'avant. Si aucun envoi ne porte ce commit, elle dit
   « retour impossible » : ce sera le cas à la toute première mise en ligne, car les envois d'avant
   n'ont pas de commit.
5. **Un site qui montre encore l'ancienne version n'est pas cassé** : la CI échoue, sans rien changer.

## Ce qu'on risque

- Les parties se jouent sans serveur, en mode d'essai : la vraie connexion et un ordre envoyé au vrai
  serveur n'y passent pas.
- Le retour ne voit qu'un site qui ne répond plus. Un jeu qui s'affiche avec un défaut reste en ligne
  jusqu'à ce que quelqu'un le voie. La fonction du serveur, elle, ne revient pas en arrière.
- Le joueur de test après la mise en ligne (B-27) reste à construire.
