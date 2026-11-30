# ADR 0023 — Les décisions du propriétaire : fin de saison, durées, mondes

Date : 2026-11-30 · État : acceptée (réponses du propriétaire du 30/11/2026)

Mise à jour du 30/11/2026 : le propriétaire a répondu ensuite, le même jour (ADR 0024), à la
question 3 (l'ancien compte de visiteur), aux cinq précisions de la décision 1 et, pour le
podium, au point laissé ouvert par la décision 5.

## Contexte

Cinq questions restaient ouvertes dans le plan `docs/plans/2026-11-29-mise-aux-regles.md` après
les tâches R-07, R-11, R-12, R-22 et R-23. Elles ont été posées au propriétaire le 30/11/2026,
dans un même message, et il a répondu point par point. Cet ADR garde chaque question et sa
réponse, mot pour mot, puis ce que la réponse change. Ce qui n'est pas entre guillemets n'est
pas de lui.

## Décisions

1. **Après le jour 27.** Question : « Après le jour 27 : depuis R-07, il n'y a plus de
   récompense de ligue, de quêtes du jour ni d'attaques de rivaux simulés une fois la saison
   finie. Aucun effet avant le 20/12. Vous gardez ce choix ? » Réponse : « Fermeture du server
   le jour 28. Podium des meilleurs joueurs, alliances, apex et choix réalisés. »
   - Le point 2 de l'ADR 0019 n'attend plus de confirmation : le propriétaire veut davantage.
   - Ce que le jeu fait aujourd'hui n'est pas une fermeture : après la clôture du jour 27, la
     production, les chantiers, les naissances et les expéditions continuent, les ordres sont
     acceptés, et aucun podium n'existe. C'est la tâche R-139 du plan.
   - Ce que la réponse ne dit pas, et qu'il faut lui demander avant d'écrire le code : si
     « le jour 28 » commence au minuit qui clôt le jour 27 ; ce qu'un joueur peut encore faire
     une fois le serveur fermé ; si le podium est celui de son monde ou de toute la saison ;
     ce que montre « choix réalisés » ; quand commence la saison suivante.
2. **Les avis et les compteurs d'usage.** Question : « Durées de conservation des avis et des
   deux compteurs anonymes : je propose de garder les avis tant que le compte existe et
   d'effacer les compteurs après 400 jours. » Réponse : « ok ».
   - `avis` n'est pas purgée tant que le compte existe ; après la suppression du compte, D5
     (ADR 0020) et le point 4 ci-dessous s'appliquent.
   - `usage_ordres` et `usage_refus` (compteurs par jour, sans joueur) : 400 jours.
   - La tâche R-12 peut être livrée en entier.
3. **L'ancien compte de visiteur après une liaison à un e-mail.** Question : « Ancien compte de
   visiteur après liaison à un e-mail : je propose de déplacer ses planches du Muséum puis de
   l'effacer. » Réponse : « je ne comprends pas trop cela. »
   - Rien n'est décidé. La question lui est reposée plus simplement. D'ici là, la tâche R-22
     ne touche pas à cet ancien compte.
4. **Ce qui reste avec la note d'un avis.** Question : « Note d'un avis après suppression du
   compte : garder aussi le jour, le palier et la langue, ou le chiffre seul ? » Réponse : « on
   peut garder ».
   - Après la suppression d'un compte, il reste de ses avis la note, le jour, le palier et la
     langue. Le texte et tout lien avec le joueur sont effacés (D5).
   - Lecture retenue pour « le jour » : la table le garde dans deux colonnes, `jour` (la date)
     et `jour_saison` ; les deux restent. Une troisième colonne, `cree_le`, porte l'heure
     exacte : il n'a pas été question de la garder, elle est donc ramenée au jour. Aucune de
     ces colonnes ne permet de retrouver un joueur.
5. **Les mondes.** Question : « Les mondes : huit points vous reviennent, listés dans le plan
   (par exemple si deux mondes peuvent se voir ou partager leurs alliances). Rien ne se voit
   tant qu'un seul monde est ouvert ». Réponse : « Pour l'instant deux mondes ne peuvent et ne
   pourront jamais communiquer. »
   - Lecture retenue, la plus stricte : « communiquer », c'est échanger entre joueurs. Cela
     tranche deux des huit points de l'ADR 0022, dans le sens que la tâche R-11 applique déjà :
     pas d'alliances communes à deux mondes (point 3), pas de guerres entre mondes (point 4).
   - Il a écrit « communiquer », pas « voir » : ce que deux mondes voient l'un de l'autre
     (point 2) reste ouvert, par exemple un classement ou un podium de toute la saison.
     Restent ouverts aussi : la façon de répartir les joueurs (point 1), un classement de
     toute la saison en plus de celui du monde (point 5), dire ou non au Muséum de quel monde
     venait l'espèce (point 6), changer de monde pour rejoindre un ami (point 7), redonner la
     place d'un compte supprimé (point 8).

## Ce qu'on risque

- La tâche R-139 a une date : la saison en cours finit le 20/12/2026. Si elle n'est pas livrée
  avant, la fin de saison se passera comme aujourd'hui : le jeu continue, sans récompense de
  ligue ni quêtes du jour, sans fermeture et sans podium.
- Fermer le serveur change ce qu'un joueur peut faire de sa partie : rien ne s'écrit avant que
  le propriétaire ait précisé les points de la décision 1.

## Ce que cela change dans le dépôt

- Le plan : les décisions, les tâches R-12, R-22 et R-23, la nouvelle tâche R-139 et le compte
  des tâches.
- La ligne d'état de l'ADR 0019, et une mise à jour en tête des ADR 0020 et 0022, qui disaient
  encore ouverts des points tranchés ici.
- Aucune règle de `docs/regles` ne change, et aucun code.
