# ADR 0186 — Les amis : un lien, des coffres, et trente amis

Date : 2026-12-24 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; proposée pour ce
qui est marqué « lecture » ou « choix de Claude ». Branche `amis-et-photo`. Conception complète :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`.

Changée en partie par l'ADR 0211 (26/12/2026) : l'ami pillé reçoit un avertissement à lui, la première fois (point 6, « puni aussi »).

Construit et change des décisions de décembre jamais construites (tâche R-141) :

- **ADR 0027** (réponse 15) et **0028** : on invite par un lien et un QR code, pas en donnant un nom et un code.
- **ADR 0029, 0031, 0032** : même océan, un peu éloignés, même alliance possible. Gardé, avec un repli.
- **Spécification R-141**, partie 10.2 : 30 amis au lieu de 4 ; « 501 jusqu'a 510 » est repris.
- **ADR 0034 à 0037, 0042** : s'installer près de l'ami en montant, chacun payant ; prévenir l'autre. Gardé.
- **ADR 0054, 0055, 0061** : pillages à sens unique entre amis. Gardés ; ce signal attendait que les amis existent.
- **ADR 0022** : un monde de 500 places. Complété : dix places de plus, pour des amis invités seulement (point 5).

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

Le 24/12/2026 au soir, il a répondu aux cinq questions de la conception, numérotées 10 à 14 :

> « 10 oui
> 11 : 510
> 12 non l'animal ne reste pas pour toujours. Chaque saison remet ça a 0.
> 13 s'ils sont déjà dans le même océan ce n' est pas un lien de parrainage
> 14 oui »

La question 10 : garder « on peut attaquer un ami » et la règle contre la triche, avec un avertissement avant le troisième
pillage de la semaine. La 11 : océan plein, un autre océan ou les places 501 à 510. La 13 : deux joueurs du même océan
peuvent-ils devenir amis par le même lien, sans coffre. La 14 : les coffres d'invitation sont-ils des coffres de héros. La
12 est dans l'ADR 0187.

Le 25/12/2026, à la question 16, « Deux joueurs du même océan peuvent-ils devenir amis, sans coffre, si l'autre
accepte ? », il a répondu :

> « 16 oui et cela fera qu'ils peuvent se suivre ensemble dans la suite de l'aventure. »

Et à « ces dix places sont pour tout l'océan, pas dix par joueur. Si elles sont toutes prises, l'ami suivant naît dans un
autre océan » :

> « C'est bien ça »

Le 25/12/2026 aussi, il a répondu aux questions 21 à 24 :

> « 21 oui ils restent amis
> 22 celui qui est pillé est puni aussi,
> 23 non
> 24 oui »

La 21 : « À la saison suivante, deux amis restent-ils amis, et le jeu les remet-il dans le même océan ? » (conseil : oui aux
deux, tant qu'il reste de la place). La 22 : « Quand un joueur pille son ami toujours dans le même sens, l'ami pillé est-il puni
aussi ? » (conseil : non). La 23 : « S'envoyer des renforts toujours dans le même sens, sans se piller, est-ce de la triche ? »
(conseil : non). La 24 : « Quand un joueur supprime son compte, sa place peut-elle servir à un ami invité ? » (conseil : oui).

## Décision

1. **Amis est un onglet de « Ma partie »** : Profil · Amis · Réglages. La page est « Les dix places ».
2. **Chaque joueur a un lien et un QR code, réutilisables.** Le code est tiré au hasard et ne dit rien du joueur (C-09).
3. **Un compte neuf arrivé par ce lien compte au palier 4** : un coffre. Au dixième, dix de plus, une seule fois. Trente
   payés au plus par saison. **Lecture** : il n'a pas à revenir un autre jour.
4. **L'invité reçoit aussi un coffre.** Tous ces coffres sont des coffres de héros (« 14 oui »). **Choix de Claude** : le
   sien vient à son arrivée.
5. **Trente amis au plus, tous avec les avantages** (**lecture** de « On laisse 30 amis maintenant ») : naître dans le même
   océan de 25 à 60 cases, bornes comprises, s'envoyer des renforts, s'installer à côté en montant, pouvoir rejoindre la même
   alliance.
   **Océan plein : l'ami prend une des places 501 à 510** (« 11 : 510 »), dans le même océan, avec les avantages.
   Elles sont dix pour tout l'océan, pas dix par joueur ; les dix prises, l'ami suivant naît dans un autre océan
   (« C'est bien ça »). **Lecture** : elles ne servent qu'à des amis invités. **Choix de Claude** : né ailleurs, son
   coffre compte quand même, et les avantages dorment.
6. **On peut attaquer un ami.** Un pillage toujours dans le même sens reste de la triche, avec les règles de l'ADR 0061 ;
   **le jeu prévient avant le troisième pillage de la semaine** sans retour (« 10 oui »). **L'ami pillé
   est puni aussi** (« 22 celui qui est pillé est puni aussi, »), contre notre conseil : les deux comptes sont jugés.
   **Choix de Claude** : il est prévenu lui aussi, par une fenêtre, dès le deuxième pillage. L'ami pillé n'est jugé que si, à
   l'heure du combat, leur amitié est en cours, et s'il a fermé la fenêtre de cette amitié, cette saison, avant le départ de
   l'attaque. Un ami prévenu a toujours une sortie sûre, finir l'amitié ; une revanche ne compte que gagnée, et déjà réglée
   quand le pillage suivant l'est. Qui pille, lui, reste jugé jusqu'à sept jours après la fin. L'ami pillé reçoit un
   avertissement d'une sorte à lui, avec son texte, jamais l'effacement de sa cellule ; le même quand c'est le gardien qui le
   juge « Nourrissière », avec les mêmes conditions, vérifiées par la même fonction de la base. **Règle d'attente, pas sa
   réponse** : en attendant sa réponse, l'ami pillé ne reçoit jamais plus que cet avertissement, même s'il recommence ; et cet avertissement ne compte pas quand c'est lui qui pille. Deux comptes de la même adresse gardent la règle de l'ADR 0054.
   Seuls les pillages comptent, pas les renforts (« 23 non ») ; **choix de Claude** : des renforts rendus ne valent
   pas un retour.
7. **« Ne plus être amis »** : un seul suffit, en deux temps, et l'autre est prévenu. Aucun message libre.
8. **Un espion aux Récepteurs de niveau 3 voit les amis** de sa cible. **Lecture** : le niveau du bâtiment ; tous les
   amis du même océan.
9. **Les données sont par compte, hors de la partie** : fermées aux joueurs, écrites par des fonctions de la base. Un
   coffre et sa marque « pris » s'écrivent ensemble (B-06). Compter un ami se fait à la visite de qui l'a invité, et
   avant toute remise à zéro ; le compte est sur sa ligne à lui, et ne baisse pas si un invité supprime son compte.
10. **Une mesure passe avant les renforts** : 30 amis défendent un seul joueur. Si c'est trop fort, on limite les
    renforts simultanés, pas les amis. Aucun chiffre ne change sans son accord.
11. **Entre joueurs déjà dans le même océan, le lien n'est pas un parrainage** : ni coffre, ni place parmi les dix, ni bonus
    (« 13 »).
12. **Ils peuvent devenir amis par accord des deux**, sans coffre, et **se suivre** (« 16 oui ») : en montant, chacun peut
    s'installer à côté de l'autre, et chacun paie. Toutes les autres règles d'un ami valent pour eux : trente au plus,
    un seul suffit pour finir, renforts, espion, pillage toujours dans le même sens. **Choix de Claude** : on demande, on
    répond et on arrête **sur la fiche d'un joueur** ; l'onglet Amis montre les demandes reçues. Une demande vit sept
    jours, dix au plus en sept jours, refusées comprises ; une demande acceptée s'efface et ne compte plus ; un refus n'est
    pas dit à qui a demandé (conception, partie 5.6).
13. **À la saison suivante, les amis le restent** (« 21 oui ils restent amis »), sans nouveau coffre. **Lecture**, de ce « oui »
    et de « se suivre ensemble dans la suite de l'aventure » : le jeu les remet dans le même océan, tant qu'il y reste de
    la place (conception, partie 5.3). **Choix de Claude** : une place ordinaire ; les places 501 à 510 restent aux nouveaux venus.
14. **La place d'un compte supprimé peut resservir à un ami invité** (« 24 oui ») ; **choix de Claude** : rendue propre. C'est une
    réponse au point 8 de l'ADR 0022, pour un ami invité seulement.

**Comment se posent les places 501 à 510** (**choix de Claude**, conception, partie 5.4) : la taille d'un océan reste 500, et
dix numéros s'ajoutent à côté. Les invités vont sur des cases vides de la grille, à 25 à 60 cases de leur ami ; personne
n'est déplacé, aucun organisme simulé n'est ajouté ni retiré, aucun chiffre d'équilibre ne bouge. `prendre_place` ne change
pas ; seule la naissance par un lien donne ces numéros. La règle B-14 le dira, avec un ADR nouveau, dans la branche
`places-invitees`, qui nomme `docs/regles/backend.md` (C-02).

**Choix de Claude**, en plus : l'onglet s'ouvre au palier 4 ; sans place de 25 à 60 cases, la plus proche au-delà,
puis toute autre place ordinaire, à moins de 25 seulement quand il n'en reste pas d'autre ;
liste de 30 pleine, l'invité donne son coffre sans devenir ami ; un pillage compte si
l'attaque est partie pendant l'amitié ou moins de sept jours après sa fin, et le retour se regarde sur toute la saison ; un
signalement de même adresse reste, même entre amis.

## Contradictions

- **Tranchée pour la première fois** (« Avertissement », ADR 0211) : « puni aussi » (22) ne disait pas de quelle punition. « avertissement, puis bannissement, puis effacement » (ADR 0055)
  face à la cellule effacée dès la première fois pour les comptes « nourrissière » (ADR 0042, section 8).
- **Tranchée** (« 10 oui ») : « 5 oui » (attaquer un ami) face à « Les liens amis aussi, s'ils sont à sens unique c'est de la
  triche. » (ADR 0054), puni « toute seule » (ADR 0055). Les deux restent, avec un avertissement.
- **Tranchée** (« 11 : 510 ») : l'ami qui naît ailleurs, règle venue avec la commande de la conception sans phrase de lui,
  face à « on peut déroger et passer à 501 jusqu'a 510 » (03/12/2026).
- **Tranchée** (« 23 non ») : « tout ce qui passe entre eux (pillages, aide) va toujours dans le même sens » (ADR 0054, un choix
  qu'il a pris) face à « S'il ne se volent pas des ressources […] ce ne sont pas des tricheurs » (ADR 0061). Des renforts
  toujours dans le même sens, sans pillage, ne sont pas de la triche.
- **Ouverte** : « On laisse 30 amis maintenant » face à « ça peut être trop fort » (ADR 0029). La mesure éclaire.

## Ce qui reste à décider

**Répondu le 26/12/2026 : « Avertissement » (ADR 0211).** Ce qui suit est la question telle qu'elle se posait.

De quelle punition l'ami pillé est-il puni ? Conseil : un avertissement, comme celui qui pille ; l'effacement reste aux comptes de
la même adresse (conception, partie 11). Ne bloque aucune branche : la règle d'attente du point 6 sert d'ici là. R-142e (le
bannissement) et R-142f (les effacements) laissent de côté l'ami pillé d'`amis_pillages` jusqu'à sa réponse.

## Écarté

- **Accepter une demande dans l'onglet et demander sur la fiche** : deux endroits pour une même chose. Tout est sur la fiche.
- **Dire à qui demande qu'il a été refusé** : une occasion de se fâcher, sans rien à y faire.

- **Compter dès le lien ouvert** : un navigateur vidé en boucle suffirait.
- **Refuser deux comptes d'un même Wi-Fi** : une famille joue ensemble. On mesure, on ne refuse pas.
- **Ne plus signaler deux comptes d'une même adresse quand ils sont amis** (note des planches) : devenir amis serait la
  cachette idéale.
- **Marquer le coffre pris dans un second appel** : deux téléphones le prendraient deux fois.
- **Une bibliothèque pour le QR code** : la maquette tient en 1,8 Ko sans dépendance (C-07).
- **Porter la taille de l'océan de 500 à 510** : l'ordre des places est un mélange de la liste entière ; chaque cellule
  changerait de case en pleine saison, et l'équilibre avec.
- **Remettre un organisme simulé sur une place d'invité libre** : l'océan aurait 510 habitants sans que personne ne le
  demande.

## Conséquences

- Cinq tables, un chemin `/amis`, un ordre `takeFriendChests`, un champ facultatif à `migrate` et à `/etat`. Rien de cela
  n'est écrit par cette branche : l'ordre des branches est dans la conception, partie 12.
- La version de la partie montera une fois pour le rapport d'espionnage : le numéro libre suivant, 40 au moment où ceci est
  écrit.
- Les deux défauts à corriger d'abord le sont (ADR 0189, dans `prochaine-version`) : un vrai joueur est vu là où il vit, et
  chacun a sa case. La naissance évite aussi une case prise ; elle devra garder la case choisie près de l'ami.
- La limite de création de comptes par adresse (R-22) est à faire avant de montrer le lien.
- La page des règles et de la confidentialité change avec l'onglet.
