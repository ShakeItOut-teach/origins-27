# ADR 0168 — Le rapport d'un combat remplace son récit en images

Date : 2026-12-23 · État : proposée (branche `rapport-de-combat`, partie de `prochaine-version`).
Remplace en partie l'ADR 0144 : les quatre images d'un récit, leur lecture minutée, le détail
chiffré replié dessous, la fiche à part d'un combat lu dans le fil, et les tailles qu'elle ajoutait à
G-05. Garde de l'ADR 0144 la liste des Récits, « Refaire » et le reste de la suite, et sa règle :
rien n'est inventé. Garde de l'ADR 0146 les données du rapport et G-60, avec les mots en plus de la
décision 6. Change la charte (G-05, G-60, les durées, « où vit quoi »).

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 23/12/2026, le propriétaire a envoyé la capture d'une attaque gagnée contre Nixix, un organisme
simulé : quatre barres minutées, une grande image « Pl. I », les cellules filles sous l'image, le
lieu écrit deux fois. Son message, mot pour mot :

> « L'animation n'apporte rien dans l'explication. On veut le rapport et quelles troupes étaient en
> attaque et quelles troupes étaient en défense le héros en attaque vs le héros en defense. Les
> pertes de l'un et de l'autre.
> Bilan en haut des gains du pillage »

## Décision

1. **Une seule fenêtre pour tout combat** (`ui/BattleSheet.tsx`, chargée à la demande) : attaque,
   chasse, défense, Léviathan, renfort d'un allié, et combat lu dans le fil de l'alliance. Plus
   d'image, plus de lecture minutée, plus de barres.
2. **En haut, l'issue et le bilan du pillage** : victoire ou défaite, l'adversaire, quand ; juste
   dessous, ce qui a été gagné ou pris, ressource par ressource, et ce que la réserve pleine n'a pas
   pu garder. Quand il n'y a rien, c'est écrit : « Aucun butin », « Rien n'a été pris », « Réserves
   pleines : rien n'est entré ». Un Léviathan vaincu dit que sa récompense attend dans un coffre.
3. **Puis l'attaque face à la défense**, en deux colonnes, l'attaque toujours à gauche. Chaque camp :
   sa force ; son héros (médaillon, nom, niveau, étoiles, bonus) ou « Sans héros » ; ses cellules
   filles, combien engagées et combien perdues ; le total de ses pertes. Votre camp porte « Vous »,
   l'icône de la cellule et un fond levé : jamais la couleur seule (G-57).
4. **Rien n'est inventé.** Un organisme simulé ou une proie n'a qu'une garde : sa force en chiffre,
   « Sans cellules filles », et aucune ligne de pertes. Une chasse ne parle pas de héros. Un combat
   du fil, dont le butin n'est pas connu, n'a pas de bilan. Un renfort nomme l'allié, et dit à part
   les pertes du joueur.
5. **Ce qui explique le résultat est replié** sous « Comprendre le résultat » : l'écart, ce qui aurait
   suffi, le calcul de chaque cellule fille, le bon type, la Paroi et son niveau, les bonus, la
   bulle, les renforts, les pertes en pour cent. Ce sans quoi c'était perdu porte la clé.
6. **Des mots en plus de G-60, à valider par le propriétaire** : « Victoire », « Défaite », « Attaque »,
   « Défense », « Vous », « Sans héros », « Sans cellules filles », les phrases du bilan quand il n'y a
   rien, et « Le détail de ce combat n'a pas été gardé. ». Il demande à savoir qui attaque, qui
   défend et ce qu'il gagne : une icône seule obligerait à ouvrir la légende. Tout le reste est en
   icônes et en chiffres, avec le « ? ».
7. **Le lieu n'est écrit qu'une fois**, à côté de « Voir sur la carte ».
8. **Le moteur garde le combat d'une chasse et d'une frappe du Léviathan** (`core/beast-battle.ts`),
   avec les nombres déjà calculés. Aucune règle, aucun chiffre d'équilibrage ne change, et la forme de
   la sauvegarde non plus : `Report.battle` acceptait déjà ces sortes de rapports. Une chasse n'a pas
   un seul pour-cent de pertes, donc elle n'en affiche pas.
   Les empreintes figées de `births.test.ts` le prouvent : sans ce combat, elles sont celles d'avant.
9. **Un rapport d'avant s'ouvre aussi**, même sans détail : l'issue, le bilan, vos pertes, et l'aveu que
   le détail n'a pas été gardé.
10. **Les gestes** : `storyRead` compte un rapport ouvert, `storyDetail` l'explication dépliée.
    `storyEnd` n'est plus envoyé ; il reste dans la liste pour les pages encore ouvertes dans leur
    version d'avant. `legendStory` non plus : la légende compte sous `legendBattle`.
11. **Retiré** : `StoryReader`, `StoryPlate`, `StoryScene`, `BattleDetail`, `game/story.ts`,
    `game/storyText.ts`, leurs feuilles de style et leurs tests, les durées `--dur-clash` et
    `--dur-loss`, qui ne servaient plus à rien d'autre, et les tailles d'image de G-05.
12. **Au clavier, le titre d'un pli compte parmi les éléments d'une fenêtre** (`game/dialogFocus.ts`) :
    il n'y était pas, et Tab, depuis « Comprendre le résultat », repartait du haut en sautant
    « Voir sur la carte » (F-12).

## Conséquences

- L'essentiel d'un combat tient sur un téléphone de 375 × 667 sans défiler ; avec plusieurs sortes de
  cellules filles, les boutons de la suite demandent un court défilement.
- La part de chaque camp en pour cent n'est plus affichée : les deux forces, côte à côte, la disent.
- Les chasses et les frappes du Léviathan d'avant ce changement n'ont pas leur combat ; elles
  disparaissent du journal avec le temps.
- Un rapport pèse un peu plus lourd dans la sauvegarde pour ces deux sortes, comme il le faisait déjà
  pour les attaques et les défenses.
