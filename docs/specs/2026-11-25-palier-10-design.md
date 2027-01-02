# Palier 10 (jour 13) : les rangs supérieurs — conception

Date : 2026-11-25 · État : **demandé par le propriétaire** (« GO pour palier 10 »). Son contenu
vient de la mesure d'une saison au rythme humain
(`docs/equilibrage/2026-11-24-saison-au-rythme-humain.md`) : la cellule était finie au jour 13,
l'armée faite le premier jour, et le joueur premier du serveur sans effort.

> **Changé en partie par les ADR 0279 et 0284 (01/01/2027).** Le toucher ne vaut plus rien, et la
> quête « toucher la cellule » compte l'ATP rapporté de la carte.

## Ce qui s'ouvre au jour 13

- **Les organites montent jusqu'au niveau 10.** Du niveau 6 au niveau 10, le coût grandit de
  30 % par niveau (60 % avant ; 37 % depuis l'ADR 0073, puis **65 %** depuis l'ADR 0080, tâche
  RA-03 du 08/12/2026, et 66 % depuis l'ADR 0250), et chaque niveau est un vrai chantier : au moins une
  demi-heure par rang au-dessus du 5 (deux heures et demie pour le niveau 10). C'est là que
  les accélérateurs servent.
- **La Vacuole de haut niveau agrandit toute la réserve** : 60 % de plus par niveau au-dessus
  du 5, pour pouvoir payer ces chantiers (aujourd'hui au même rythme que les prix : 66 %).
- **La Mitochondrie de niveau 10 produit deux fois plus** : l'armée que l'on peut nourrir
  double.
- **Cellules filles de rang 3**, une par famille, avec trois gènes de la famille (la lignée).
  **Depuis le lot 3** (ADR 0104, décision 6B ; ADR 0106, 0108), elles ne s'ouvrent plus au
  jour 13 : elles sont du palier 4 (ADR 0200), et s'ouvrent avec le niveau 3 des cellules filles, recherché
  au Réticulum une fois la Pouponnière (`nursery`), le Réticulum, la Paroi et la Réserve au niveau 8
  (`TROOP_RANKS`). Les textes du jeu disent « niveau 3 », jamais « rang » (ADR 0107).

  | Famille     | Cellule (vrai nom)   | Ce qu'elle vaut                            |
  | ----------- | -------------------- | ------------------------------------------ |
  | Prédation   | Dévoreuse (Rotifère) | frappe 9 fois plus fort qu'un rang 1       |
  | Résilience  | Blindée (Tardigrade) | défend 12 fois mieux                       |
  | Mobilité    | Flèche (Copépode)    | frappe 7 fois plus fort, porte 5 fois plus |
  | Métabolisme | Citerne (Salpe)      | porte 14 fois plus                         |

  Chacune mange trois fois ce que mange une cellule de rang 1.

## Réglages faits en même temps

- **Organismes simulés plus forts** dans les classements : 700 de puissance au départ et 160
  par jour (200 et 60 avant). Un joueur appliqué n'est plus premier d'office.
- **Le toucher vaut un dixième d'ATP**, et plus rien ne l'augmente (décision du propriétaire :
  « ce n'est pas un cookie clicker, c'est pour avoir quelque chose à faire en attendant »).
  En conséquence : la Mitochondrie coûte 1 ATP, les Cils coûtent 70 ATP (35 depuis le 08/12/2026) et raccourcissent les
  trajets dans l'océan (4 % par niveau), la mutation « Cils vifs » augmente la récolte dans
  l'océan, et la quête « toucher la cellule » demande 5 à 12 ATP.

## La suite, d'après la mesure

Le palier 10 occupe les jours 13 à 18. Restent à construire : palier 11 au jour 17 (crise de
saison, fiche d'espèce, rang 4) et palier 12 au jour 21 (course à l'APEX, rang 5). Depuis le
lot 3, les rangs 4 et 5 ne viennent plus avec ces paliers : ils se recherchent au Réticulum.

## Limites connues

- Les gardes et les attaques des rivaux n'ont pas été renforcées : seule leur puissance au
  classement l'a été.
- Les cellules de rang 3 n'ont pas de dessin sur la carte, seulement une icône.
- Le début de partie est plus lent qu'avant (environ quatre minutes pour le palier 2), puisque
  toucher rapporte dix fois moins.
