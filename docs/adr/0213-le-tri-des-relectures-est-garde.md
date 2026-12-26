# ADR 0213 — Décision du propriétaire : le tri des relectures est gardé

Date : 2026-12-26 · État : décidé par le propriétaire (26/12/2026). Change l'ADR 0206 (décision 3 :
l'essai est fini, le tri devient la règle).

Fichiers de la barrière touchés :

- `.claude/skills/revue/SKILL.md` : l'essai et son bilan retirés ; la portée d'un point, le champ `tri`,
  la liste du rangement et le seuil de 100 restent ;
- `docs/regles/README.md` et `docs/regles/communes.md` (C-14) : la même règle, sans « à l'essai ».

## Contexte

L'ADR 0206 avait mis à l'essai, sur cinq revues, un tri des points : ce que le joueur voit ou subit se
corrige avant la sortie, le rangement interne est noté dans une liste et corrigé plus tard, par lots.

Le bilan, le 26/12/2026, sur les six revues closes avec ce tri :

| Revue               | Corrigés avant la sortie | Reportés |
| ------------------- | ------------------------ | -------- |
| amis-comptes        | 19                       | 1        |
| amis-triche         | 34                       | 8        |
| heros-choix         | 33                       | 24       |
| index-des-decisions | 32                       | 6        |
| spliceosome         | 45                       | 31       |
| visites-rangees     | 0                        | 0        |
| **Total**           | **163**                  | **70**   |

Environ trois points sur dix ont été reportés. Claude a posé la question, mot pour mot :

> « Veux-tu garder ce tri pour toutes les prochaines relectures ? »

Sa réponse, le même jour, mot pour mot :

> « Oui garde ce tri pour toutes les prochaines relectures »

## Décision

L'essai est fini : le tri vaut pour toutes les relectures. Rien d'autre ne change : la définition de la
portée, « en cas de doute, `avant` », ce que la machine contrôle jamais reporté, la liste du rangement et
son seuil de 100.

## Ce qu'on risque

Les risques de l'ADR 0206 demeurent. Le bilan ne mesure pas si un point reporté a fini par gêner un
joueur : le jeu a encore peu de joueurs.
