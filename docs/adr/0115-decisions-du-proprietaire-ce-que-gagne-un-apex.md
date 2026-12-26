# ADR 0115 — Les décisions du propriétaire : ce que gagne un APEX

Date : 2026-12-15 · État : décisions du propriétaire du 15/12/2026. Elles retirent le coffre de l'APEX (`apex.rewards`), complètent l'ADR 0106 et précisent la réponse du cahier du 14/12 « Et les
récompenses des premiers arrivés à l'avoir. ». Le tournoi des APEX et son Hall of Fame sont
l'ADR 0111.

Mise à jour du 24/12/2026 : l'icône de profil et le contour (décisions 2 et 3) sont conçus par
l'ADR 0187. L'animal et le contour se portent pendant la saison suivante, puis se perdent.

## Contexte

Le 15/12, le propriétaire a écrit, mot pour mot :

> « La seule chose que l'on gagne quand on fait l'APEX c'est un contour + l'icone de notre APEX
> pour la saison prochaine, donner des ressources c'est pas utile »

Claude lui a posé ensuite des questions. Les questions et les options citées en retrait simple
ci-dessous sont de Claude ; seules les réponses entre guillemets sont de lui.

> 31. Les premiers arrivés gagnent-ils quelque chose de plus ? A. Non, tous les APEX gagnent la
>     même chose : le contour et l'icône.

> « Un coin dans le hall of fame comme top 10 des premiers du serveur ? »

Claude a reformulé : tous les APEX gagnent le contour et l'icône ; les 10 premiers sortis des
eaux de chaque monde ont en plus leur coin au Hall of Fame, pour toujours.

> « Oui, server x saison x sortie le xeme jour à xx;xxh ca pourrait être un classement server,
> et un classement mondial aussi. »

> 32. Où voit-on le contour et l'icône la saison suivante ? A. Partout où le nom de ton espèce
>     apparaît : les classements, la Gazette, la carte, la fiche que les autres voient.

> « Oui et surtout sur son icone de profil »

> 33. Quand le coffre disparaît-il ? A. Tout de suite, dans le jeu en ligne.

> « Quel coffre ? »

Claude a décrit le coffre APEX d'aujourd'hui (des boosts et des ressources, d'autant plus que
la lignée arrive tôt : de 20 boosts et 20 000 de sucre pour la 1ʳᵉ place à 1 boost et 1 000 de
sucre jusqu'à la 500ᵉ).

> « Supprimons cela, les ressources sur la terre ferme deviennent plutot ultra abondantes ! Donc
> on peut faire un x2 sur les évènements sur la terre ferme (avec un travail sur le nom de ceux
> ci vu qu'on est sur terre et plus sous la mer) »

> 34. L'icône de profil. A. Le bouton « Ma partie » devient ton icône de profil. On y voit ta
>     cellule, dans ta teinte. Si tu as été APEX la saison précédente, on y voit ton APEX avec son
>     contour. Les autres voient cette même icône à côté du nom de ton espèce.

> « oui »

> 35. Que devient la terre ferme pour un APEX ? A. Il reste sur la même carte. Les événements qui
>     le touchent rapportent deux fois plus et prennent un nom de terre.

> « oui »

Après les mesures des robots (journal d'équilibrage, 15/12 : les réserves des meilleurs sont
presque pleines à l'arrivée, le doublement déborde), Claude a demandé :

> 36. La réserve s'agrandit-elle sur la terre ferme ? A. Une fois APEX, la réserve (la Vacuole)
>     devient deux fois plus grande (recommandé). B. On laisse la réserve telle quelle.

Il a répondu, mot pour mot :

> « tous les bâtiments peuvent être améliorés oui de +1. Toujours sous les même régles
> d'augmentation, sauf pour le stockage qui double »

Pour la zone anoxique, que l'ADR ne nommait pas sur la terre ferme, Claude a proposé « Nuée de
cendres ». Il a répondu, mot pour mot, le 16/12/2026 :

> « Oui, ce nom »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Le coffre de l'APEX disparaît.** Prendre pied sur la terre ferme ne donne plus ni boosts ni
   ressources (`apex.rewards`, `apexRewardFor`).
2. **Tout APEX gagne un contour et l'icône de son APEX pour la saison suivante** : la gravure de
   sa lignée (ADR de la planche de l'APEX en unité, proposition C). Ils suivent le compte du
   joueur d'une saison à l'autre.
3. **Une icône de profil naît** : le bouton « Ma partie ». Elle montre la cellule du joueur dans
   sa teinte, ou, s'il a été APEX la saison précédente, son APEX avec son contour. Les autres la
   voient à côté du nom de son espèce, partout où il apparaît : classements, Gazette, carte, sa
   fiche.
4. **Les 10 premiers sortis des eaux de chaque serveur (un monde, ADR 0111) ont leur coin au
   Hall of Fame**, pour toujours : le serveur, la saison, et la sortie (le jour et l'heure). Ce
   coin est un classement du serveur ; un classement mondial, tous serveurs confondus, s'y
   ajoute.
5. **Sur la terre ferme, les ressources sont très abondantes.** Une fois APEX, le joueur reste
   sur la même carte ; les événements qui le touchent rapportent deux fois plus et portent un
   nom de terre : éruption volcanique, prairie en fleur, grand prédateur, et nuée de cendres
   pour la zone anoxique (choisi par le propriétaire, « Oui, ce nom »).

6. **Sur la terre ferme, chaque organite gagne un niveau de plus** (36). Une fois APEX, tout
   organite peut monter d'un niveau au-delà de son plafond, au même coût et au même effet que
   la suite de ses niveaux ; seul le stockage, à ce niveau de plus, double sa réserve. Lecture de
   Claude, à confirmer en jouant : « +1 » est un niveau au-dessus du plafond actuel de chaque
   organite, et « le stockage qui double » est la réserve doublée par ce niveau.

## Ce qui reste à préciser (propositions de Claude, pas du propriétaire)

La spécification du lot précise, sans revenir sur ces décisions : la forme du contour ; ce que
« deux fois plus » double pour chaque événement (richesse des gisements, récolte, gain du
grand prédateur) et ce qu'il laisse tel quel (ses frappes) ; les noms de terre en français et en
anglais ; la place de l'icône de profil sur les écrans.

## Conséquences

- La sauvegarde garde la place d'arrivée ; seul le coffre disparaît. Les coffres APEX déjà
  gagnés restent au joueur (aucune ressource retirée).
- Le serveur garde, par compte, le dernier APEX du joueur (lignée et saison) pour l'icône de la
  saison suivante, sans le montrer avec un identifiant de compte (règle B-18).
- Le coin des 10 premiers se calcule à la fermeture d'un monde, avec le tournoi (ADR 0111), à
  partir des instants de sortie des parties figées ; seuls les vrais joueurs y entrent.
- Chaque nouveauté est mesurée (règle C-17), et le doublement des événements passe par le
  journal d'équilibrage (règle B-24).
