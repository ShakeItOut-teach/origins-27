# ADR 0020 — Les décisions du propriétaire, suite

Date : 2026-11-30 · État : acceptée (réponses du propriétaire du 30/11/2026)

Mise à jour du 30/11/2026 : deux des trois points de « Ce qui reste à trancher » ont reçu une
réponse le même jour (ADR 0023) — les durées de `avis`, `usage_ordres` et `usage_refus`, et ce
qui reste avec la note d'un avis. L'ancien compte de visiteur a été tranché ensuite, le même
jour (ADR 0024).

## Contexte

L'ADR 0018 laissait quatre points ouverts, et une question de méthode s'est ajoutée : comment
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

- R-23 n'attend plus de décision : elle ne garde que la note, et efface aussi les textes
  d'avis de comptes déjà supprimés. R-12 peut commencer pour toutes les tables décidées. R-22
  peut purger les comptes de visiteurs qui n'ont jamais eu ni partie ni planche du Muséum ;
  l'ancien compte laissé par `/reprendre` n'est pas touché tant que ce n'est pas tranché.
- Après chaque mise en ligne qui touche le client, le moteur ou le serveur, la partie de test
  est ouverte sur le site en ligne : l'état se lit, un ordre passe, le compte de récoltes tient
  après rechargement. Ce contrôle à la main ne remplace pas le joueur de test de la CI, qui
  reste « à construire » (`B-27`, tâche R-16).
- Les messages de discussion (`messages_alliance`) ont déjà leur durée de conservation dans le
  code ; elle n'est pas changée ici.
- Les signalements de messages s'effacent avec leur message (cascade, migration
  `20261128000001`). Les messages de plus de 7 jours (`keepDays`, dans `data`) sont effacés
  quand quelqu'un écrit dans la discussion : rien à décider pour eux.
- Aucune règle de `docs/regles` ne change : cet ADR ne touche qu'au plan.

## Ce qui reste à trancher

Effacer des données de joueurs demande l'accord écrit du propriétaire : rien de ce qui suit
n'est effacé tant qu'il ne l'a pas dit.

- **L'ancien compte de visiteur après une récupération par e-mail.** La partie passe sur le
  compte du joueur, mais `transferer` ne déplace pas ses planches du Muséum. Une purge des
  « comptes sans partie » effacerait donc ces planches, alors que le Muséum n'est jamais
  touché. Tant que ce n'est pas tranché, l'ancien compte n'est pas effacé.
- **Les avis et les compteurs d'usage** (`avis`, `usage_ordres`, `usage_refus`) : aucune durée
  n'est décidée.
- **Ce qui reste avec la note d'un avis** : le jour, le palier et la langue, ou le chiffre seul.
