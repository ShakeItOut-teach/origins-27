# Monde partagé, étape 3 : la prédation entre humains — conception (proposition)

Date : 2026-11-26 · État : **règles données par le propriétaire, chiffres proposés, à valider
avant de construire.** Suit les étapes 1 et 2 et le bilan des jeux comparables (partie 4.1,
garde-fous).

## Ce que le propriétaire a fixé (26/11/2026)

> « Attaquer fait perdre des troupes. Plus il y a de différence entre l'attaque et la défense,
> moins il y a de pertes. La défense perd moins, mais elle perd aussi, moitié moins que
> l'attaque dans l'idée […] et cela va en s'accentuant en fonction des différences de
> puissance. On pourrait aussi avoir une troupe défensive. »

> « L'espionnage envoie un rapport et une notif au défenseur. Il faut monter un bâtiment pour
> l'espionnage pour avoir plus de précisions […] jusqu'à avoir toutes les infos. Si l'ennemi a
> un bâtiment d'espionnage plus élevé, l'espionnage est infructueux. L'espionnage coûte des
> troupes d'espionnage, qui sont dans le bâtiment ET dans le bâtiment des troupes. Elles montent
> de niveau avec le bâtiment. »

## 1. Le combat : les pertes des deux côtés

Aujourd'hui, une attaque se joue à la chance, et seul l'attaquant perd des cellules (de 0 à
50 % s'il gagne, 50 à 90 % s'il perd). Le défenseur simulé ne perd rien.

**Proposition.** Soit `A` la force de l'attaque et `D` celle de la défense.

- **Pertes de l'attaquant** : `30 % × D / A`.
- **Pertes du défenseur** : `15 % × A / D` (la moitié de celles de l'attaquant à force égale).
  Depuis la décision 4 de l'ADR 0080 (08/12/2026) : `15,5 % × A / D`, arrondi au point.
- Bornes : jamais moins de 2 %, jamais plus de 90 % ; il reste toujours au moins une cellule.

| Rapport des forces | Attaquant perd | Défenseur perd |
| ------------------ | -------------- | -------------- |
| A = D              | 30 %           | 15 %           |
| A = 2 × D          | 15 %           | 30 %           |
| A = 4 × D          | 7,5 %          | 60 %           |
| A = D / 2          | 60 %           | 7,5 %          |

L'écart « s'accentue » : plus l'un est fort, moins il perd, et plus l'autre perd.

- **Qui gagne** : comme aujourd'hui, à la chance, `A / (A + D)` ; le butin ne part qu'en cas
  de victoire. (Option : victoire certaine dès que `A > D`. Plus lisible, mais moins de
  suspense.)
- **Une troupe défensive** : la **Sentinelle**, une cellule fille qui ne quitte jamais la
  cellule. Défense forte, attaque nulle, bon marché. Elle compte dans la défense contre tout
  attaquant, humain ou simulé.
- **Les mêmes règles contre les organismes simulés** : un seul système de combat, plus simple
  à comprendre et à équilibrer. Les organismes simulés reçoivent une garnison calculée.

## 2. L'espionnage : un organite, des éclaireuses

- **Nouvel organite : les Chimiorécepteurs** (les capteurs par lesquels une cellule « sent »
  ses voisines). Dixième emplacement de la cellule. Débloqué avec la recherche militaire
  (palier 8).
- **Les Éclaireuses**, nouvelle cellule fille, sont formées à la Pouponnière et logées dans
  les Chimiorécepteurs (leur nombre est limité par le niveau de l'organite). Leur niveau est
  celui des Chimiorécepteurs.
- **Espionner coûte des éclaireuses** (une par mission, perdue si l'espionnage échoue) en plus
  de l'énergie.
- **Ce qu'on apprend dépend du niveau** :

  | Niveau | Le rapport donne                                             |
  | ------ | ------------------------------------------------------------ |
  | 1      | les ressources totales                                       |
  | 3      | les ressources disponibles (ce qu'une attaque peut emporter) |
  | 5      | + la puissance                                               |
  | 7      | + les troupes, à ± 50 % près                                 |
  | 9      | + les troupes, à ± 15 % près                                 |
  | 11     | tout : troupes exactes, défense, organites, bouclier         |

- **Contre-espionnage** : si les Chimiorécepteurs de la cible sont **plus élevés** que les
  siens, l'espionnage échoue, l'éclaireuse est perdue, et la cible apprend qui a essayé.
- **La cible est toujours prévenue** : un rapport « On vous a espionné », réussi ou non.
- Mêmes règles contre les organismes simulés (ils ont un niveau de Chimiorécepteurs calculé).

## 3. Les garde-fous entre humains

Repris du bilan (partie 4.1) :

- **Protection des débutants** : pas d'attaque contre un humain avant le palier 6 ;
- **Écart de puissance** : on n'attaque pas un humain qui a moins de la moitié de sa puissance ;
- **Acharnement** : 3 attaques au plus par jour contre la même cible ;
- **Plafond de pillage** par semaine de saison ;
- **Nuit et absence** : le **bouclier de nuit** et le **mode absence** existent déjà et
  protègent aussi des humains ;
- **Trajet et protection** : le propriétaire juge suffisante l'heure de protection qui suit une
  attaque subie (`BALANCE.rivals.incoming.shieldHours`), avec le bouclier de nuit et le mode
  absence. Pas de trajet minimal de plusieurs heures (27/11/2026) ;
- **Classement à part** des points gagnés contre des humains.

## 3 bis. Ce que le propriétaire a ajouté (27/11/2026)

> « Il peut y avoir ensuite une redirection dans un chat d'alliance spécifique, qui a attaqué qui
> et qui a espionné dans un autre. Ce qui rend le groupe plus soudé de voir que quelqu'un se fait
> attaquer et peut le défendre. »

- **Deux fils d'alliance, tenus par le jeu** (pas de texte libre) : le fil des **attaques** (qui a
  attaqué qui, l'issue, un lien vers le rapport) et le fil des **espionnages** (qui a espionné
  qui, réussi ou non). Chaque humain du banc les lit ; une attaque en cours contre un allié y
  apparaît avant d'arriver.
- **Défendre un allié** : depuis le fil, un humain du banc peut envoyer des cellules filles
  renforcer la défense d'un allié attaqué. Elles comptent dans la ligne « Renforts » du rapport,
  au nom de chacun.

> « Les rapports de défense ou d'attaque n'expliquent rien. Je veux voir les puissances, les %
> d'attaque de chacun, les détails des troupes, leurs attaques respectives et ce qui fait que l'un
> ou l'autre a gagné. Une vraie page dédiée. »

- **Livré le 27/11/2026** : la page « Rapport de combat ». Elle s'ouvre depuis le journal et
  depuis la note d'une attaque. Pour chaque camp : sa force, sa part du total, chaque sorte de
  cellule (nombre, valeur d'une cellule, total, part, pertes), ce qui s'ajoute (garde, anoxie,
  bonus d'attaque ou de défense, bulle touchée, membrane et Paroi, renforts). Puis la clé du
  combat : l'écart, ce qui manquait, et combien de cellules du meilleur type l'auraient comblé.
  Le moteur garde ce détail dans le rapport (`Report.battle`, `battleAdvice`) ; un combat entre
  deux humains utilisera la même forme, avec les cellules des deux camps.
- **Refait le 23/12/2026** (ADR 0168) : en haut, l'issue et le bilan du pillage ; puis l'attaque face
  à la défense, chacune avec sa force, son héros, ses cellules filles engagées et perdues, et le
  total de ses pertes. Ce qui s'ajoute, l'écart et ce qui aurait suffi se lisent dans « Comprendre le
  résultat », replié. La part de chaque camp en pour cent a disparu. Une chasse et une frappe du
  Léviathan gardent maintenant leur combat, et ont le même rapport.

## 4. Les notifications

L'attaque et l'espionnage préviennent le défenseur **dans le jeu** (rapports, alerte). Une vraie
notification sur le téléphone (push) demande le jeu installé et une paire de clés que le
propriétaire collera lui-même dans les secrets GitHub et Supabase. C'est un chantier à part,
utile ici.

## 5. Mesures

Attaques et espionnages entre humains par jour, taux de réussite, pertes moyennes des deux
côtés, part des attaques arrêtées par un garde-fou (`tooWeak`, `tooOften`…).
`human` : le serveur n'a pas pu relire la partie de la cible ; rien n'est dépensé.

## Découpage proposé

1. Les pertes des deux côtés et la Sentinelle (contre les organismes simulés d'abord).
2. Les Chimiorécepteurs, les Éclaireuses, les rapports d'espionnage par niveau.
3. L'attaque entre humains : file des attaques sur le serveur, résolution à l'arrivée, garde-fous,
   rapport détaillé pour les deux joueurs, fils d'alliance (attaques, espionnages) et renforts
   envoyés par les alliés humains.
   **Livré le 27/11/2026.** L'appareil prévoit avec la vitrine de la cible ; le serveur lit sa
   vraie partie et fait foi. L'attaque entre dans une file (`attaques`) ; à l'heure du combat, la
   première visite d'un joueur la joue avec le moteur (`resolveDuel`) et écrit d'un seul coup les
   parties de l'attaquant, du défenseur et des alliés venus en renfort. La bulle attrapée pendant
   la fenêtre du combat compte toujours. Les deux fils (`/jeu/fils`) se lisent dans la fiche de
   l'alliance, avec le bouton « Défendre » ; une attaque en route contre le joueur s'affiche aussi
   sur l'écran des rivaux. Classement à part : « Duels » (cellules humaines détruites). Chiffres :
   `BALANCE.rivals.versus`, journal d'équilibrage du 27/11/2026.
4. Les notifications push.
