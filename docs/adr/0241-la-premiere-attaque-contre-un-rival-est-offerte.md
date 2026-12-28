# ADR 0241 — La première attaque contre un rival est offerte, et le tuto les montre tous

Date : 2026-12-28 · État : acceptée pour la demande citée (propriétaire, 27/12/2026) ; les points marqués « Choix de Claude » restent à
confirmer. Branche `premiere-attaque-offerte`. Complète l'ADR 0068 (les tutos) et change en partie l'ADR 0070 (la récompense d'un tuto),
pour « Attaquer » seulement. S'appuie sur l'ADR 0092 (le cadre du tuto) et l'ADR 0235 (la petite cellule). La forme de la partie
gardée ne change pas (version 45) ; rien sur la base de données, aucune dépendance.

## Contexte

Le propriétaire a écrit :

> « Quand le tuto propose une cible a attaquer, il faut être plus large et si on attaque une autre cible, valider le tuto en question sur l'attaque d'un rival. Et la première attaque pour le tuto sur un rival ne coûtera pas d'énergie si non ça frustre le joueur de ne pas pouvoir la faire »

Ce que le code faisait, reproduit par des essais avant d'y toucher :

1. **L'énergie bloquait la première attaque.** À 0 ou 1 point, l'ordre était refusé (`noEnergy`), la fiche cachait le choix des cellules et
   « Attaquer » était éteint. Le tuto restait là, sans issue, le temps que l'énergie revienne.
2. **Le guide ne montrait qu'un rival**, le premier de la liste. En attaquer un autre pendant le tuto le finissait déjà, mais rien ne le disait.
3. **Une attaque partie avant le tuto ne comptait pas.** Un tuto attend une minute après le précédent. Une attaque lancée pendant cette
   attente, puis rentrée, n'était reconnue nulle part : le tuto demandait d'attaquer encore.

## Décision

1. **La première attaque contre un rival coûte 0 énergie** au lieu de 2 (`rivals.raid.firstEnergy`). La règle vit dans le moteur
   (`core/first-raid.ts`), et l'ordre passe par le serveur comme les autres.
2. **Le bouton le dit** : « Attaquer », le nombre de cellules, et dessous « Offerte : 0 énergie ». L'énergie de l'en-tête affiche 0 aussi.
3. **Le guide montre tous les rivaux qu'on peut attaquer.** La petite cellule reste sur le premier, avec le cadre qui respire ; les autres
   portent le même cadre, fixe. Un allié, un rival encore sur ses gardes, un joueur protégé ou trop jeune n'en porte pas. L'objectif devient « Attaquez le rival de votre choix. »
4. **Attaquer n'importe quel rival, robot ou joueur, finit le tuto**, depuis la liste ou la carte, avant ou pendant le tuto, même si
   l'attaque est ensuite annulée.
5. **Offerte une seule fois** : l'annuler, la rejouer ou en lancer deux au même instant ne la redonne pas.

## Comment le jeu s'en souvient

Aucun champ nouveau. La partie garde déjà les tutos récompensés (`tutorialRewards`). L'attaque offerte y inscrit « Attaquer » et donne aussitôt
le petit cadeau de ce tuto (40 sucre, 20 briques, 3 protéines), celui que le joueur recevait déjà à la fin du tuto. Elle n'est offerte que si « Attaquer » n'y est pas
et si la partie ne montre aucune attaque passée : ni rival vaincu, ni attaque en route, ni rapport d'attaque. L'écran montre le cadeau à la fin du tuto sans le redemander.

| Joueur                                              | Sa prochaine attaque                                                    |
| --------------------------------------------------- | ----------------------------------------------------------------------- |
| Nouveau                                             | offerte                                                                 |
| En cours de partie, jamais attaqué                  | offerte                                                                 |
| En cours de partie, tuto fini ou attaque déjà faite | 2 énergie                                                               |
| « Non merci », ou tuto passé, jamais attaqué        | offerte, et le petit cadeau vient avec elle                             |
| « J'ai déjà joué » (une saison d'avant)             | 2 énergie, une fois le cadeau du tuto reçu ; offerte s'il attaque avant |
| Saison nouvelle                                     | offerte de nouveau : la partie repart de zéro                           |

Un cas passe entre les mailles : un joueur qui a refusé le tuto, attaqué, toujours perdu, et dont les rapports sont effacés depuis. Sa
prochaine attaque est offerte, une fois.

## Choix de Claude, à confirmer

- **Chasser un animal ne finit pas le tuto** et ne prend pas l'attaque offerte : la demande dit « l'attaque d'un rival », et la chasse a son tuto.
- **Offerte à tous, tuto suivi ou non.** Le serveur ne sait pas si un tuto est en cours : cela vit sur l'appareil (ADR 0070).
- **« Non merci » reçoit le petit cadeau avec son attaque**, alors que l'ADR 0235 dit qu'un tuto refusé ne rapporte pas. L'éviter demande un champ
  de plus dans la partie, donc une version de plus.
- **Contre un vrai joueur aussi.** Le bouclier, les deux attaques par jour et les autres refus ne changent pas.
- **« Espionner » encadre aussi tous les rivaux** : même liste, même geste.

## La mesure

Rien de nouveau à compter. `tutoGoAttack`, `tutoOkAttack` et `tutoNoAttack` disent combien commencent, finissent et passent le tuto : la part
des finis doit monter. Les refus `noEnergy` comptés par le serveur ne disent rien ici : le bouton éteint n'envoyait aucun ordre.

## Écarté

- **Un champ « première attaque faite »** dans la partie : une version de plus pour un fait qu'elle garde déjà. Il reste la voie à prendre si le
  cadeau de « Non merci » gêne.
- **Rendre l'énergie après coup** : à 0 point, l'attaque serait encore refusée.
- **Un seul cadre autour de la liste** : il entourerait aussi les rivaux qu'on ne peut pas attaquer.
- **Une petite cellule sur chaque rival** : un seul appel à la fois (G-51).

## Contrôles

- `core/first-raid.test.ts` : partie à 0 énergie contre chaque rival, la suivante au prix, l'annulation, la relecture, dix jours plus tard,
  le cadeau une seule fois, la chasse, l'attaque subie, l'ordre refusé, les parties en cours.
- `server/sorties.test.ts` : contre un vrai joueur, l'ordre rejoué, l'annulation, deux départs au même instant, le cadeau déjà pris.
- `game/useTutorial.test.ts` : les cadres, un autre rival que celui du guide, l'attaque d'avant le tuto.
- `game/tutorialGoals.test.ts`, `game/tutorialReward.test.ts`, `game/tutorialFrame.test.ts`, `ui/RivalSheetBlocked.test.ts`.

## Reste ouvert

- Rien n'a encore été regardé dans un navigateur ni sur un téléphone.
- L'effet sur les robots est dans `docs/equilibrage/journal.md` : un contrôle de rythme y est rouge.
