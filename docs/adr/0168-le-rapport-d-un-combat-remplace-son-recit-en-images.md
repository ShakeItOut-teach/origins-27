# ADR 0168 — Le rapport d'un combat remplace son récit en images

Date : 2026-12-23 · État : proposée (branche `rapport-de-combat`, partie de `prochaine-version`).
Remplace en partie l'ADR 0144 : les quatre images d'un récit, leur lecture minutée, le détail
chiffré replié dessous, la fiche à part d'un combat lu dans le fil, et les tailles qu'elle ajoutait à
G-05. Garde de l'ADR 0144 la liste des Récits, « Refaire » et le reste de la suite, et sa règle :
rien n'est inventé. Garde de l'ADR 0146 les données du rapport et G-60, avec les mots en plus de la
décision 6, et change sa décision 1 pour un héros sans effet au combat (décision 3). Change la charte
(G-05, G-60, les durées, « où vit quoi »).

L'apprivoisement dont parlent ses conséquences est retiré par l'ADR 0170 (23/12/2026).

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
   filles, combien engagées et combien perdues ; le total de ses pertes. Votre camp porte « Vous »
   et l'icône de la cellule : jamais la couleur seule (G-57). Un héros en place qui n'ajoute rien au
   combat (un héros de mouvement) est nommé, sans bonus : l'ADR 0146 (décision 1) le taisait, et
   l'écran aurait écrit « Sans héros » à tort. Sa rareté est écrite, pas seulement colorée (G-57).
4. **Rien n'est inventé.** Un organisme simulé ou une proie n'a qu'une garde : sa force en chiffre,
   « Sans cellules filles », et aucune ligne de pertes. Une chasse ne montre pas de héros, alors que
   le sien compte : ses bonus d'attaque abaissent la force de la proie dès le départ. La
   sortie retient le héros qui la mène (`leader`, ADR 0161) : en changer en route ne change plus ce
   combat. Mais ni son niveau, ni ses étoiles, ni son bonus du départ ne sont gardés, et le rapport
   d'une chasse ne le nomme pas encore ; le « ? » dit que ses bonus comptent, plutôt que d'inventer.
   Garder ce niveau, ces étoiles et ce bonus changerait la forme de la sauvegarde. Le
   héros en chasse est décidé par le propriétaire le 23/12/2026 (« On peut rajouter le héros a la
   chasse oui ») : il viendra dans une autre branche, avec sa version de la sauvegarde. Un combat du
   fil, dont le butin n'est pas connu, n'a pas de bilan ; sa propre attaque, une fois rentrée, y retrouve
   le rapport gardé. Un renfort nomme l'allié, dit son sort en icônes, et à part les pertes
   du joueur. Une bête dont la sorte n'a pas été gardée, et le Léviathan, n'ont que l'anneau pour
   portrait (la forme du camp l'a quitté, ADR 0177) : aucun dessin emprunté (G-04).
5. **Ce qui explique le résultat est replié** sous « Comprendre le résultat » : l'écart, ce qui aurait
   suffi, le calcul de chaque cellule fille, le bon type, la Paroi et son niveau, les bonus, la
   bulle, les renforts, les pertes en pour cent. Ce sans quoi c'était perdu porte la clé.
6. **Des mots en plus de G-60, validés par le propriétaire** le 23/12/2026 (« Oui je confirme ces mots en
   plus nécessaires a la bonne compréhension des rapports ») : « Victoire », « Défaite », « Attaque »,
   « Défense », « Vous », « Sans héros », « Sans cellules filles », les phrases du bilan quand il n'y a
   rien, « La proie » et « Un rival » à la place d'un nom que le jeu n'a pas, le nom de la rareté d'un
   héros, et « Le détail de ce combat n'a pas été gardé. ». Il demande à savoir qui attaque, qui
   défend et ce qu'il gagne : une icône seule obligerait à ouvrir la légende. Tout le reste est en
   icônes et en chiffres, avec le « ? ».
7. **Le lieu n'est écrit qu'une fois**, à côté de « Voir sur la carte ».
8. **Le moteur garde le combat d'une chasse et d'une frappe du Léviathan** (`core/beast-battle.ts`),
   avec les règles du combat. Aucune règle, aucun chiffre d'équilibrage ne change, et la forme de
   la sauvegarde non plus : `Report.battle` acceptait déjà ces sortes de rapports. Une chasse n'a pas
   un seul pour-cent de pertes, donc elle n'en affiche pas.

   Pour le Léviathan, les empreintes figées de `births.test.ts` le prouvent : sans ce combat, elles
   sont celles d'avant. Pour une chasse, `hunt.test.ts` (« victoire : les survivantes rentrent avec les
   protéines, la proie se repose »), inchangé, fige le gain et les pertes.

   L'issue d'une chasse est figée au combat, mais ses forces sont recalculées au retour. Si une mise
   en ligne change entre les deux l'équilibrage au point de contredire l'issue, le combat n'est pas
   gardé et l'écran l'avoue. Des forces un peu fausses, sans changement d'issue, restent possibles.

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
- Dans un rapport d'avant ce changement, une place vide et un héros sans effet ne se distinguent pas :
  les deux disent « Sans héros ».
- Le conseil d'un combat perdu compte la bulle, le bonus de défense et le bonus d'attaque : le nombre
  de cellules annoncé suffit tout juste. Un bonus d'attaque ou de défense arrondi à 0 garde donc sa
  ligne, avec son pour-cent ; les empreintes de `births.test.ts`, comparées sans elle, ne bougent pas.
  Une exception demeure : une bulle touchée par un groupe de force 1 à 3 contre un organisme ou un
  humain (+25 % arrondi à 0) perd sa ligne, et le conseil demande alors trop de cellules.
- « Refaire » sur un prédateur le chasse toujours, même après un apprivoisement raté, que le rapport ne
  distingue pas d'une chasse perdue. L'apprivoisement disparaît dans une autre branche de la même
  version, décidé par le propriétaire le 23/12/2026 : « On supprime le fait d'apprivoiser la bête et
  tout ce qui tourne autour, ça n'a plus de sens avec nos héros. Ce ne seront que des bêtes à
  chasser. »
- Les chasses et les frappes du Léviathan d'avant ce changement n'ont pas leur combat ; elles
  disparaissent du journal avec le temps.
- Un rapport pèse un peu plus lourd dans la sauvegarde pour ces deux sortes, comme il le faisait déjà
  pour les attaques et les défenses.
- Deux commits de cette branche mêlent un déplacement sans effet et un changement de comportement,
  contre la règle C-13 : `f2129268` déplace les styles du médaillon vers `HeroMedal.css` avec le
  nouveau rapport ; `aaf3a92d` sort `leviathanReport` de `reportOf` en y gardant le combat. Question
  posée au propriétaire, mot pour mot : « Acceptez-vous de garder tel quel l'historique des étapes
  enregistrées du rapport de combat, du Centrosome, des petits défauts et des trois sorties ? » Sa
  réponse, le 23/12/2026, mot pour mot : « 2. Oui » (la deuxième question du message). L'historique
  reste tel quel. **C'est un écart à C-13, accepté pour ces deux commits seulement** dans cette
  branche ; la règle ne change pas pour les suivants.
