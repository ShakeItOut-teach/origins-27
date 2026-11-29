# ADR 0018 — Les décisions du propriétaire sur la mise aux règles

Date : 2026-11-29 · État : acceptée (réponses du propriétaire du 29/11/2026)

## Contexte

Le plan de mise aux règles (`docs/plans/2026-11-29-mise-aux-regles.md`) posait sept questions
que le code ne peut pas trancher. Le propriétaire y a répondu le jour même. Cet ADR garde ses
réponses, et change la règle `B-25` de `docs/regles`, qui attendait la première.

## Décisions

- **D1 — Le hasard dans les chasses : non.** Une chasse (proie, prédateur, Léviathan,
  apprivoisement) se décide comme un combat : par les forces en présence et les choix du
  joueur, jamais par un tirage. La règle `B-25` le dit désormais pour tout affrontement.
- **D2 — Le joueur n° 501 : un autre monde.** Un monde a 500 places ; quand il est plein, un
  deuxième monde s'ouvre pour les suivants, dans la même saison.
- **D3 — Ce qu'on garde, et combien de temps.** Les reçus d'ordres traités : 7 jours. Les
  combats, espionnages et renforts : 30 jours après la fin de leur saison. Les présences
  (« tel joueur est venu tel jour ») : 400 jours, puis seuls les totaux restent. Les parties,
  les comptes et le Muséum ne sont jamais effacés par ces purges.
- **D4 — Le lien de connexion par e-mail : seulement sur l'appareil qui l'a demandé.** C'est ce
  qui empêche un lien piégé de détourner une partie.
- **D6 — Les tailles de texte : ramenées à l'échelle de la charte**, sur captures avant et
  après.
- **D7 — Un relecteur indépendant lancé par la CI : plus tard.**

## Ce qui reste à trancher

- **D5 — Les avis après la suppression d'un compte.** Le propriétaire hésite entre garder la
  note seule, sans texte ni lien avec le joueur, et tout effacer. La tâche R-23 attend.
- **Les comptes anonymes sans partie.** Le plan proposait de les effacer après 30 jours. La
  réponse à D3 ne les nomme pas : rien n'est effacé tant que le propriétaire ne l'a pas dit.
  La tâche R-22 attend.

## Pourquoi

- D1 : une seule règle simple, la même partout — le talent et la puissance décident.
- D2 : c'est ce qui permet d'accueillir des millions de joueurs, en ajoutant des mondes.
- D3 : une table qui grossit sans fin finit par ralentir puis par tomber ; ces durées ne
  retirent rien dont le joueur ou les statistiques aient encore besoin.
- D4 : la sécurité des parties passe avant le confort d'ouvrir le lien sur un autre appareil.

## Conséquences

- `B-25` s'applique aux chasses : celles-ci tirent encore leur issue au sort dans le code. C'est
  un écart connu, porté par les tâches R-26 et R-27 du plan ; le contrôle de `B-25` reste « à
  construire ».
- Les tâches R-02, R-11, R-12, R-27 et R-69 du plan n'attendent plus de décision.
- Changer les chasses change le jeu : la tâche R-27 passe par le rôle `equilibrage`, et le
  journal d'équilibrage note la mesure avant et après.
- Une connexion par e-mail demandée sur un appareil et ouverte sur un autre ne marchera plus.
  Si des joueurs s'en plaignent, un code à recopier pourra être ajouté par une nouvelle décision.
