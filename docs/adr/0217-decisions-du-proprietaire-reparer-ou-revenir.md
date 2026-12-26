# ADR 0217 — Décision du propriétaire : réparer ou revenir en arrière

Date : 2026-12-26 · État : décidé par le propriétaire (26/12/2026, réponse rapportée par la session qui
pilote) ; ce qui n'est pas entre guillemets est de Claude. Change l'ADR 0206 (décision 2 : une mise en
ligne qui casse se défaisait toujours d'abord).

Fichier de la barrière touché : `docs/regles/backend.md` (B-27), l'exception ajoutée.

## Contexte

La page Amis (ADR 0216) fait passer la sauvegarde de la version 43 à la version 44. Claude a posé la
question, mot pour mot :

> « Si la version casse le jeu, es-tu d'accord pour que je répare tout de suite au lieu de revenir en
> arrière ? »

avec cette précision : « réparer tout de suite, et revenir en arrière seulement si la panne est pire que
ce blocage ». Sa réponse, mot pour mot :

> « Les quatre sont à 0, et oui pour réparer »

« Les quatre » répond à une autre question.

Ce que fait le code :

- le serveur réécrit chaque partie qu'il enregistre dans sa propre version (`SAVE_VERSION`) ;
- `deserializeState` (`packages/core/src/player.ts`) ne lit que les versions connues, de 1 à la sienne
  (`KNOWN_VERSIONS`). Devant une version plus récente, il lève « sauvegarde invalide : version » ;
- le serveur lit toute partie par là. Après un retour arrière, il répond donc par une erreur pour une
  partie déjà convertie : elle ne s'ouvre plus ;
- la base garde la partie telle quelle. Rien n'est perdu : elle s'ouvre de nouveau dès qu'un serveur qui
  lit sa version est en ligne. Une partie pas encore convertie s'ouvre toujours.

Ce refus est voulu (B-20) : relire à moitié une partie plus récente en effacerait un morceau sans le dire.

## Décision

1. **Une mise en ligne qui relève la version de sauvegarde, et qui casse, se répare aussitôt** par une
   correction. On revient en arrière seulement si la panne est pire que le blocage des parties déjà
   converties.
2. **Pour toute autre mise en ligne, rien ne change** : on revient d'abord à la version précédente
   (B-27, ADR 0206).
3. Dans les deux cas, le propriétaire est prévenu aussitôt.

La correction suit le chemin habituel : contrôles verts et revue close.

## Ce qu'on risque

- La panne dure le temps d'écrire, de relire et d'envoyer la correction : c'est plus long qu'un retour
  arrière.
- « Pire que le blocage » se juge sur le moment ; aucun contrôle automatique ne le fait.

## Reste à aligner

Trois consignes disent encore de toujours revenir d'abord. Elles ne sont pas changées ici, et attendent
l'accord du propriétaire : `CLAUDE.md` (« Mettre en ligne »), `.claude/agents/backend-senior.md` et
`.claude/agents/tests-qualite.md` (« Déploiement »).
