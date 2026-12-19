# ADR 0137 — Les décisions du propriétaire : la pastille de l'aide, vue, et le guide du tuto

Date : 2026-12-19 · État : acceptée (demande du propriétaire du 19/12/2026) ; ce qui est marqué
« Lecture de Claude » est une proposition de notre part, pas de lui.
Change en partie le compte de la bouée (ADR 0068, ADR 0089). La demande sur la main du tuto
(ADR 0092) sera tranchée par un second changement, qui complétera cet ADR.

## Contexte

La bouée, en haut à droite, ouvre l'aide. Elle porte une pastille garance : le nombre de tutos
ouverts pas encore faits. Ouvrir l'aide ne l'effaçait pas : elle restait tant que ces tutos
n'étaient pas faits. Le tuto en cours montre l'élément à toucher par un double filet bleu de
Prusse et, collée sur lui, une petite main (ADR 0092).

Le 19/12/2026, le propriétaire a écrit, mot pour mot :

> « l'aide, quand on voit la notification elle disparait,
> La main du tuto est laide, il faut quelque chose dans le thème et qui bouge quand on clic là ou
> elle est. ca peut être n'importe quoi mais que ce soit dans le thème et qui s'active quand on
> clic dessus »

La première phrase pouvait se lire de deux façons. Nous lui avons posé la question, mot pour
mot : « Pour l'aide : la bouée en haut à droite porte une marque rouge (« 1 » = un tuto à
faire). Aujourd'hui, cette marque reste même après avoir ouvert l'aide. Que voulez-vous ? ».
Les deux réponses proposées étaient « Marque vue = effacée (Recommandé) » (« Dès qu'on a ouvert
l'aide et vu la marque, elle disparaît. Elle revient seulement quand un nouveau tuto s'ouvre. »)
et « C'est la bulle du tuto » (la bulle de l'objectif qui se ferme dès qu'on touche l'écran). Il
a répondu : « Marque vue = effacée (Recommandé) ».

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Ouvrir l'aide efface la pastille de la bouée.** Les tutos qu'elle comptait, et celui qui se
   joue, sont retenus comme vus (`helpShown`, `game/help.ts` ; `game/helpSeen.ts` ;
   `game/useHelpBadge.ts`) ; elle ne compte plus que ceux qu'elle n'a pas encore montrés
   (`helpWaiting`, `game/help.ts`).
2. **Elle revient quand un nouveau tuto s'ouvre**, et ne compte que lui : un chapitre qui
   s'ouvre ajoute ses tutos, pas ceux déjà vus. Le tuto en cours, passé après avoir ouvert
   l'aide, ne la rallume pas.

La demande sur la main du tuto n'est pas tranchée ici : elle sortira dans un second changement
(branche `tuto-guide`), qui complétera cet ADR (règle C-13).

## Lecture de Claude (proposition, pas de lui)

- **Une nouvelle saison repart de zéro** : les tutos y sont à refaire, la pastille les compte de
  nouveau. L'appareil retient ce qu'il a vu sous la clé `o27.aide.vue.v1` ; une valeur abîmée
  ou un appareil qui refuse d'écrire ne cassent rien (F-19) : au pire la pastille revient à la
  visite suivante.
- **La mesure** (C-17) : le geste `helpOnBadge` compte l'aide ouverte quand la bouée portait sa
  pastille, à côté de `helpOpen` (lu dans `/stats`, « Aide »). Si `helpOnBadge` reste bas devant
  `helpOpen`, la pastille n'attire pas.

## Ce que cela change dans les autres ADR

- **ADR 0068 et ADR 0089** : la pastille de la bouée compte les tutos ouverts pas encore faits
  **que l'aide n'a pas encore montrés**.

## Ce que cela coûte

- Un joueur qui ouvre l'aide sans faire les tutos ne voit plus qu'ils l'attendent, jusqu'au
  prochain tuto qui s'ouvre. La page de l'aide les montre toujours (« 1 à faire »).
