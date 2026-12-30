# ADR 0241 — La première attaque contre un rival est offerte, et le tuto les montre tous

Date : 2026-12-28 · État : acceptée pour la demande citée (propriétaire, 27/12/2026) ; les points marqués « Choix de Claude » restent à
confirmer. Branche `premiere-attaque-offerte`. Complète l'ADR 0068 (les tutos). S'appuie sur l'ADR 0070 (la récompense d'un tuto)
et l'ADR 0235 (la petite cellule), qui ne changent pas. Change en partie l'ADR 0092 (point 2 : le cadre d'un rival fait 4 px, posé sur son
filet ; au clavier, le cadre prend la couleur du focus et ne respire plus). La partie gardée passe de la version 45 à la 46
(B-20, C-16) ; rien sur la base de données, aucune dépendance. Changée en partie par l'ADR 0272 (30/12/2026) : les attaques suivantes coûtent 1 énergie, plus 2.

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
2. **Le bouton le dit** : « Attaquer », le nombre de cellules, et dessous « Offerte », l'éclair et son chiffre, 0. L'énergie de l'en-tête affiche 0 aussi.
3. **Le guide montre tous les rivaux qu'on peut attaquer.** La petite cellule reste sur le premier, avec le cadre qui respire ; les autres
   portent le même cadre, fixe. Pour tous, le premier compris, il fait 4 px et se pose sur leur filet. Au clavier, celui du guide passe à l'accent
   et s'arrête de respirer tant qu'il a le focus, sur tout élément montré : avant, le focus ne s'y voyait pas (F-11). Un allié, un rival encore sur ses gardes, un joueur protégé ou trop jeune n'en porte pas. L'objectif devient « Attaquez le rival de votre choix. »
   Dans la liste, la petite cellule se tient dans la rangée encadrée : dès 375 px, couchée sous la garde, à droite de la durée ; plus étroit, debout sur le bord gauche de la vignette. Elle ne cache ni nom, ni garde, ni durée. La rangée encadrée s'élargit de 4 px de chaque côté, sans rien décaler : le cadre ne touche pas la garde.
4. **Attaquer n'importe quel rival, robot ou joueur, finit le tuto**, depuis la liste ou la carte, avant ou pendant le tuto, même si
   l'attaque est ensuite annulée.
5. **Offerte une seule fois** : l'annuler, la rejouer ou en lancer deux au même instant ne la redonne pas.

## Comment le jeu s'en souvient

Un champ nouveau dans la partie : `firstRaidDone`, « première attaque faite ». Le moteur le pose quand la première attaque part, contre
un robot ou un joueur, depuis la liste ou la carte. Rien ne le retire ensuite. Une partie neuve ne l'a pas, donc chaque saison en offre une.

Le petit cadeau du tuto (ADR 0070) n'en dépend pas et ne change pas : il vient à la fin du tuto, une fois.

| Joueur                                             | Sa prochaine attaque                              |
| -------------------------------------------------- | ------------------------------------------------- |
| Nouveau                                            | offerte                                           |
| En cours de partie, jamais attaqué                 | offerte                                           |
| En cours de partie, tuto récompensé ou attaque vue | 2 énergie (1 depuis l'ADR 0272)                   |
| « Non merci », ou tuto passé, jamais attaqué       | offerte, sans cadeau (ADR 0235)                   |
| « J'ai déjà joué » (une saison d'avant)            | offerte, comme à tout le monde ; le cadeau à part |
| Saison nouvelle                                    | offerte de nouveau : la partie repart de zéro     |

La règle tient en une phrase pour le joueur : **la première attaque de la saison est offerte.**

### La version 46

- **Une partie de la version 45 ou d'avant** est relue ainsi : « faite » si le cadeau d'« Attaquer » est déjà reçu, si une attaque est en route,
  si un rapport d'attaque est gardé, ou si un rival a déjà été pillé cette saison. Sinon « pas faite » : dans le doute, offerte.
- **Un joueur sans aucune de ces traces** (tuto refusé, attaques toutes perdues, rapports effacés) reçoit une attaque offerte, une fois.
- **« J'ai déjà joué » touché avant la mise à jour** : si le cadeau d'« Attaquer » est déjà reçu, « faite », même sans attaque. Ces joueurs-là, et eux
  seuls, paient leur première attaque de la saison en cours. Si ce cadeau attend encore (chapitre pas ouvert, par exemple), l'attaque reste offerte.
- **Écrit seulement quand il est vrai** : une partie qui n'a jamais attaqué ne change que de numéro. Une valeur abîmée est refusée.
- **Un site resté ouvert en version 45** : ses ordres sont encore acceptés, et son attaque part offerte. La partie qui lui revient est en 46 : il
  propose de recharger, comme aux montées précédentes. Avant de recharger, il peut montrer l'attaque éteinte : l'ancien écran ne connaît pas l'attaque offerte.
- **Pas de retour arrière simple** : une partie écrite en 46 est refusée par un moteur en 45. Si cette mise en ligne casse, elle se répare
  (ADR 0217, encore sur sa branche).

## Choix de Claude, à confirmer

- **Chasser un animal ne finit pas le tuto** et ne prend pas l'attaque offerte : la demande dit « l'attaque d'un rival », et la chasse a son tuto.
- **Offerte à tous, tuto suivi ou non.** Le serveur ne sait pas si un tuto est en cours : cela vit sur l'appareil (ADR 0070).
- **Contre un vrai joueur aussi.** Le bouclier, les deux attaques par jour et les autres refus ne changent pas.
- **« Espionner » encadre aussi tous les rivaux** : même liste, même geste.

## La mesure

Le serveur compte deux gestes, par jour et par palier, sans le joueur (`server/firstRaidMeasure.ts`, C-17) :

- `raidFirst` : une attaque offerte est partie ;
- `raidFirstTired` : elle est partie sans de quoi payer une attaque ordinaire, soit moins de 2 points avant l'ADR 0272 et moins de 1 depuis. Sans l'offre, elle aurait été bloquée.

La part de `raidFirstTired` dit si l'énergie bloquait vraiment. Son seuil a changé avec l'ADR 0272 : les chiffres d'avant et d'après ne se comparent pas. Celle des tutos finis (`tutoGoAttack`, `tutoOkAttack`, `tutoNoAttack`) ne le dit pas : elle
monte aussi parce qu'une attaque déjà rentrée finit maintenant le tuto. Les refus `noEnergy` ne disent rien non plus : le bouton éteint n'envoyait aucun ordre.

## Écarté

- **Se servir du cadeau du tuto comme mémoire** (`tutorialRewards`), sans champ ni version : essayé, puis retiré. « Non merci » recevait
  un cadeau que l'ADR 0235 lui refuse, et le rythme mesuré des robots passait la borne du jour 24.
- **Rendre l'énergie après coup** : à 0 point, l'attaque serait encore refusée.
- **Un seul cadre autour de la liste** : il entourerait aussi les rivaux qu'on ne peut pas attaquer.
- **Une petite cellule sur chaque rival** : un seul appel à la fois (G-51).

## Contrôles

- `core/first-raid.test.ts` : partie à 0 énergie contre chaque rival, la suivante au prix, l'annulation, la relecture, dix jours plus tard,
  le cadeau du tuto à part, la chasse, l'attaque subie, l'ordre refusé.
- `core/save-first-raid.test.ts` : l'exemple figé de la version 46, une partie 45 avec et sans chaque trace, la valeur abîmée.
- `server/sorties.test.ts` : contre un vrai joueur, l'ordre rejoué, l'annulation, deux départs au même instant, le cadeau déjà pris, un site
  resté ouvert en 45, les deux gestes comptés.
- `game/useTutorial.test.ts` : les cadres, un autre rival que celui du guide et son cadeau, l'attaque d'avant le tuto, « Non merci » sans cadeau.
- `game/tutorialGoals.test.ts`, `game/tutorialFrame.test.ts`, `ui/RivalSheetBlocked.test.ts`, `ui/TutorialLayer.test.ts` (le dessin des cadres),
  `ui/TutorialGuide.test.ts` (la place de la petite cellule dans la liste).
- `game/tutorialRun.test.ts` : un tuto déjà fait, lancé depuis l'aide, ne compte pas de premier geste.
- `scripts/essais/premiere-attaque.cjs` : la liste, la fiche et la carte dans un navigateur, quatre tailles et deux langues. Lancé et regardé
  le 28/12/2026 (320, 375, 412 et 1280 px).

## Reste ouvert

- Rien n'a encore été regardé sur un vrai téléphone.
- L'effet sur les robots est dans `docs/equilibrage/journal.md` : tous les contrôles sont verts, avec
  une marge mince (trois étaient rouges sur la base d'avant l'ADR 0242).
