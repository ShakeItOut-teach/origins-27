# ADR 0020 — Les décisions du propriétaire, suite

Date : 2026-11-30 · État : acceptée (réponses du propriétaire du 30/11/2026)

## Contexte

L'ADR 0018 laissait trois points ouverts, et une question de méthode s'est ajoutée : comment
vérifier une mise en ligne avec une vraie partie. Le propriétaire a répondu le 30/11/2026 à
quatre questions, posées chacune avec deux choix. Cet ADR garde la question et sa réponse, mot
pour mot.

## Décisions

- **Vérifier en ligne avec une partie de test.** Question : « Pour vérifier une mise en ligne
  avec une vraie partie, puis-je ouvrir le jeu en ligne dans mon navigateur ? Cela crée UNE
  partie de visiteur de test, que je garde ensuite pour toutes les vérifications. » Réponse :
  « Oui, une partie de test ». Une seule partie, réutilisée ; en créer une autre demande un
  nouvel accord.
- **D5 — Les avis après la suppression d'un compte.** Question : « quand un joueur supprime son
  compte, que garde-t-on de ses avis ? » Réponse : « La note seule, anonyme ». Le texte de
  l'avis et tout lien avec le joueur sont effacés ; il reste un chiffre anonyme.
- **Les autres données d'une saison terminée.** Question : « Espionnages, renforts, prises dans
  les gisements, votes, guerres et vitrines d'une saison terminée : les effacer 30 jours après
  la fin de cette saison, comme les combats ? » Réponse : « Oui, 30 jours après ».
- **Les comptes de visiteurs sans partie.** Question : « Les comptes de visiteurs qui n'ont
  jamais joué (aucune partie enregistrée) : les effacer après 30 jours ? » Réponse : « Oui,
  après 30 jours ». Seuls les comptes anonymes sans partie sont concernés ; un compte qui a une
  partie n'est jamais effacé.

## Pourquoi

- Sans vraie session, on ne peut vérifier après une mise en ligne que « le site répond » et
  « le serveur refuse un inconnu ». La fonction serveur allégée (R-97) vérifie désormais ce que
  la base lui renvoie : seule une vraie partie prouve que ces vérifications acceptent la vraie
  base.
- D5 : la note seule garde des moyennes justes sans rien garder du joueur (`C-09`).
- Une seule règle simple pour tout ce qui appartient à une saison : effacé un mois après sa fin.
- Les comptes sans partie sont surtout des robots et des visiteurs repartis aussitôt.

## Conséquences

- Les tâches R-12, R-22 et R-23 du plan n'attendent plus de décision (R-22 attend encore R-12).
  Les textes d'avis de comptes déjà supprimés seront effacés par R-23.
- Après chaque mise en ligne qui touche le client, le moteur ou le serveur, la partie de test
  est ouverte sur le site en ligne : l'état se lit, un ordre passe, le compte de récoltes tient
  après rechargement. Ce contrôle à la main ne remplace pas le joueur de test de la CI, qui
  reste « à construire » (`B-27`, tâche R-16).
- Les messages de discussion (`messages_alliance`) ont déjà leur durée de conservation dans le
  code ; elle n'est pas changée ici.
- Aucune règle de `docs/regles` ne change : cet ADR ne touche qu'au plan.
