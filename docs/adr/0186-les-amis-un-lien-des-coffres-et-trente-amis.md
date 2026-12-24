# ADR 0186 — Les amis : un lien, des coffres, et trente amis

Date : 2026-12-24 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; proposée pour ce
qui est marqué « lecture » ou « choix de Claude ». Branche `amis-et-photo`. Conception complète :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`.

Construit et change des décisions de décembre jamais construites (tâche R-141) :

- **ADR 0027** (réponse 15) et **0028** : on invite par un lien et un QR code, pas en donnant un nom et un code.
- **ADR 0029, 0031, 0032** : même océan, un peu éloignés, même alliance possible. Gardé, avec un repli.
- **Spécification R-141**, partie 10.2 : 30 amis au lieu de 4 ; « 501 jusqu'a 510 » n'est pas repris (à confirmer).
- **ADR 0034 à 0037, 0042** : s'installer près de l'ami en montant, chacun payant ; prévenir l'autre. Gardé.
- **ADR 0054, 0055, 0061** : pillages à sens unique entre amis. Gardés ; ce signal attendait que les amis existent.
- **ADR 0022** : un monde de 500 places. Gardé.

## Contexte

Le propriétaire a écrit, le 24/12/2026 :

> « Tiens, peux tu créer un onglet Amis ? »
>
> « Et on doit pouvoir partager le lien + créer un QR code aux gens. Multi utilisation bien sûr »
>
> « Chaque nouvel utilisateur donne un coffre et au dizieme ya un bonus de +10 coffres offert »

Puis : « Ça serait à mettre dans l'onglet du profil ». Des planches lui ont été envoyées, avec cinq questions : la page
A ou B ; un ami compte-t-il au palier 4, revenu un autre jour ; le bonus une seule fois, avec 30 amis payés au plus par
saison ; un coffre pour l'ami invité ; peut-on attaquer un ami. Ses réponses, mot pour mot :

> « 1 B / 2 A / 3 oui 10 et 30. / 4 oui llinvité reçoit aussi un coffre / 5 oui / J'avais déjà définis les amis dans
> ce jeu, localisation et avantages »

« 2 A » n'avait pas de sens sûr. Il a précisé : « 2 oui un ami au palier 4 compte si non non. » À la question « jusqu'à
30 donnent un coffre, mais 4 au plus, choisis par vous, ont les avantages ? », il a répondu : « 1 oui c'était bien ça. On
laisse 30 amis maintenant ».

La règle de l'océan plein (point 5) est venue avec la commande de cette conception, sans phrase de lui.

## Décision

1. **Amis est un onglet de « Ma partie »** : Profil · Amis · Réglages. La page est « Les dix places ».
2. **Chaque joueur a un lien et un QR code, réutilisables.** Le code est tiré au hasard et ne dit rien du joueur (C-09).
3. **Un compte neuf arrivé par ce lien compte au palier 4** : un coffre. Au dixième, dix de plus, une seule fois. Trente
   payés au plus par saison. **Lecture** : il n'a pas à revenir un autre jour.
4. **L'invité reçoit aussi un coffre.** **Choix de Claude** : à son arrivée ; et tous ces coffres sont des coffres de
   héros.
5. **Trente amis au plus, tous avec les avantages** (**lecture** de « On laisse 30 amis maintenant ») : naître dans le même
   océan entre 25 et 60 cases, s'envoyer des renforts, s'installer à côté en montant, pouvoir rejoindre la même
   alliance. Océan plein : l'ami naît ailleurs, le coffre compte, pas d'avantages.
6. **On peut attaquer un ami.** Un pillage toujours dans le même sens reste de la triche, avec les règles de l'ADR 0061.
7. **« Ne plus être amis »** : un seul suffit, en deux temps, et l'autre est prévenu. Aucun message libre.
8. **Un espion aux Récepteurs de niveau 3 voit les amis** de sa cible. **Lecture** : le niveau du bâtiment ; tous les
   amis du même océan.
9. **Les données sont par compte, hors de la partie** : fermées aux joueurs, écrites par des fonctions de la base. Un
   coffre et sa marque « pris » s'écrivent ensemble (B-06). Compter un ami se fait à la visite de qui l'a invité.
10. **Une mesure passe avant les renforts** : 30 amis défendent un seul joueur. Si c'est trop fort, on limite les
    renforts simultanés, pas les amis. Aucun chiffre ne change sans son accord.

**Choix de Claude**, en plus : l'onglet s'ouvre au palier 4 ; sans place entre 25 et 60 cases, la plus proche au-delà ;
liste de 30 pleine, l'invité donne son coffre sans devenir ami ; une amitié finie reste visible de la détection jusqu'à
la fin de la saison ; un signalement de même adresse reste, même entre amis.

## Contradictions laissées au propriétaire

- « 5 oui » (attaquer un ami) face à « Les liens amis aussi, s'ils sont à sens unique c'est de la triche. » (ADR 0054), que
  le jeu punit « toute seule » (ADR 0055).
- L'ami qui naît ailleurs face à « on peut déroger et passer à 501 jusqu'a 510 » (03/12/2026).
- « On laisse 30 amis maintenant » face à « ça peut être trop fort » (ADR 0029).

Les questions et les conseils sont dans la conception, partie 11.

## Écarté

- **Compter dès le lien ouvert** : un navigateur vidé en boucle suffirait.
- **Refuser deux comptes d'un même Wi-Fi** : une famille joue ensemble. On mesure, on ne refuse pas.
- **Ne plus signaler deux comptes d'une même adresse quand ils sont amis** (note des planches) : devenir amis serait la
  cachette idéale.
- **Marquer le coffre pris dans un second appel** : deux téléphones le prendraient deux fois.
- **Une bibliothèque pour le QR code** : la maquette tient en 1,8 Ko sans dépendance (C-07).
- **Des places 501 à 510** : le moteur, le classement et les vitrines n'en connaissent que 500 ; ces dix joueurs seraient
  invisibles sans un chantier de plus.

## Conséquences

- Quatre tables, un chemin `/amis`, un ordre `takeFriendChests`, un champ facultatif à `migrate` et à `/etat`. Rien de cela
  n'est écrit par cette branche : l'ordre des branches est dans la conception, partie 12.
- La version de la partie montera de 37 à 38, une fois, pour le rapport d'espionnage.
- La limite de création de comptes par adresse (R-22) est à faire avant de montrer le lien.
- La page des règles et de la confidentialité change avec l'onglet.
