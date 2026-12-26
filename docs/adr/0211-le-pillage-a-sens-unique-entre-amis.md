# ADR 0211 — Le pillage à sens unique entre amis

Date : 2026-12-26 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude, à
confirmer ». Branche `amis-triche`, partie de `main` (641f1abf). Suite des ADR 0054, 0055, 0057, 0061, 0186 et 0209. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 5.2, 7.2, 8 (triches 4 à 6), 9 et 11.

Change la charte (G-60) : une phrase de plus au-dessus de « Refaire », dans un rapport. Change en partie l'ADR 0193 (« Le poids et la fluidité » : la fiche
d'un joueur a son propre morceau), l'ADR 0186 (point 6 et contradiction « puni aussi » : la punition de l'ami pillé), l'ADR 0199 (point 1 : un cinquième corps, `{ compris }`)
et l'ADR 0209 (les deux heures échangées, les deux sortes de sanction portées).

Une migration, le serveur, les textes et les écrans ; aucun format de partie changé, aucune règle du livre changée.

## Contexte

Un joueur peut piller son ami. Quand un seul des deux profite, il a décidé que c'est de la triche. Ses mots :

- « 10 oui » : on peut attaquer un ami, et le jeu prévient avant le troisième pillage de la semaine toujours dans le même sens ;
- « 22 celui qui est pillé est puni aussi, » ;
- « 23 non » : s'envoyer des renforts toujours dans le même sens n'est pas de la triche ;
- « Avertissement », le 26/12/2026, à la question « Pillage entre amis pour tricher : la première fois, on avertit les deux joueurs, ou on
  efface tout de suite leur partie ? ».

**Lecture** du dernier mot : la première fois, les deux reçoivent un avertissement, et aucune partie n'est effacée. La question laissée ouverte par
l'ADR 0186 est close pour la première fois.

Un défaut en ligne se corrige au passage, parce que les deux sortes de signalement partagent le même compte : `regler_attaque` comptait aussi les
pillages de la saison d'avant.

## Décision

1. **Trois pillages gagnés, avec du butin, en sept jours, cette saison, sans un seul retour gagné** : un signalement `amis_pillages`. Les
   chiffres sont ceux de `CHEAT`, les mêmes que pour la même adresse. Un pillage compte si son attaque est partie pendant l'amitié, ou moins de sept
   jours après sa fin. Une seule fonction de la base compte (`pillages_sans_retour`) : pour la même adresse, pour deux amis, et pour prévenir. Ce
   qui prévient et ce qui juge ne peuvent donc pas diverger.
2. **Qui pille reçoit l'avertissement d'un tricheur** (`avertissement`), une fois par saison, comme pour la même adresse.
3. **L'ami pillé reçoit un avertissement à lui** (`avertissement_pille`, une fois par saison), à une condition : à l'heure du combat, leur
   amitié est en cours, et il a fermé la fenêtre de cette amitié, cette saison, avant le départ de l'attaque. Sinon son verdict est
   `pas_concerne`, et un pillage suivant peut encore le faire juger. Une seule fonction vérifie (`ami_pille_prevenu`), une seule
   écrit (`avertir_ami_pille`), pour le jeu comme pour le gardien. Le signalement garde le premier pillage compté où l'ami pillé est jugeable, sinon le
   dernier : finir l'amitié protège des combats suivants, pas de ceux déjà livrés.
4. **L'ami pillé qui recommence ne reçoit jamais plus que cet avertissement**, et cet avertissement ne compte pas quand c'est lui qui pille. Il n'en a
   rien dit. **Choix de Claude, à confirmer.**
5. **Un signalement par paire et par sens, pour la saison**, à deux comptes. `signaler` peut réunir plusieurs comptes d'une même adresse ; ici, un joueur
   qui pille trois amis fait trois signalements. **Choix de Claude, à confirmer.**
6. **Du butin pris en retour, plus tôt dans la saison** : le jeu ne juge pas seul, le gardien regarde, avec les 20 % de l'ADR 0061. Il écrit « Nourrissière »
   pour l'ami pillé : l'avertissement part, un seul par saison, s'il avait été prévenu à temps et était encore ami au combat ; sinon rien, et le verdict est gardé. Une fois jugé par le gardien, le jeu ne rejuge pas ;
   écarté, plus rien ne s'ouvre entre amis pour cette paire et ce sens de la saison. Trois pillages neufs à la même adresse sont un fait nouveau : ils peuvent
   encore être signalés.
   **Le jeu avait jugé la paire avant ce retour**, l'ami pillé pas encore prévenu : dès qu'un pillage signalé le trouve jugeable, le même signalement repasse « à regarder »,
   sans verdict ni sanction. S'il n'est pas jugeable, rien ne se rouvre : qui pille est déjà averti. `signalements_triche.juge_par` dit qui a jugé deux amis, le
   jeu ou le gardien ; seul un jugement du jeu se rouvre. **Choix de Claude, à confirmer.**
7. **La même adresse passe avant** : un combat n'écrit qu'un signalement. Si les deux conditions sont vraies, c'est `meme_ip_pillages`, avec sa règle
   d'avant, sans fenêtre. Un pillage déjà dans un signalement de l'autre sorte pour cette paire et ce sens, à regarder, jugé ou écarté, ne compte plus :
   le gardien ne décide pas deux fois des mêmes faits. Un pillage signalé à la même adresse en porte lui-même la marque (`attaques.meme_adresse`, jamais
   envoyée) : un signalement réunit parfois plus de deux comptes, et deux voisins sans adresse commune ne la partagent pas. La marque se pose, sauf si le dernier signalement de la
   paire est écarté ; un signalement encore ouvert qui tient les deux comptes passe devant, même plus ancien. Les pillages livrés après un écart ne portent donc
   pas la marque : si l'adresse commune disparaît, ils comptent entre amis. Un signalement de même adresse dit au gardien que deux
   comptes sont ou ont été amis cette saison (`ami`).
8. **Prévenir** : la réponse de `/etat` porte `friendRaids` dès le palier 4, absent s'il n'y a rien. `null` : la base n'a pas répondu, l'appareil garde ce
   qu'il savait.
   - `raiding` : les places des amis dont le prochain pillage ferait partir le signalement, amitiés finies depuis moins de sept jours comprises. Une fois le
     signalement écrit, on ne prévient plus : c'est « une fois » de la conception. **Choix de Claude, à confirmer.**
   - `raidedBy` : numéro d'amitié, nom et place de chaque ami qui vous pille, tant que la fenêtre n'est pas fermée.
   - **Deux amis de la même adresse, déjà signalés ensemble pour leurs pillages** (`meme_ip_pillages`, à regarder, jugé ou écarté) : ni `raiding` ni `raidedBy`, car le
     pillage suivant ne fera rien partir de neuf. Deux joueurs réunis dans un tel signalement sans adresse commune entre eux restent prévenus : pour eux, la règle des amis
     s'applique.
   - Seulement dans le même océan ; aucun identifiant de compte (B-18).
9. **`/amis` `{ compris }`** note l'heure de la base dans `petit_vu_le` ou `grand_vu_le`. Rejouer ne change rien. L'heure d'une saison d'avant ne vaut
   plus : la fenêtre se referme une fois par saison. Redevenir amis fait une ligne neuve, donc une fenêtre neuve.
10. **`porter_la_partie`** échange les deux heures avec `petit` et `grand` ; pour un ami commun, la ligne du compte reste, avec son heure. Les deux sortes de
    sanction suivent, une de chaque.

### Les écrans

- **Qui pille** : la phrase d'avertissement se lit sans défiler sur la fiche d'envoi, ouverte depuis la liste ou la carte, quand l'attaque est possible, et au-dessus de
  « Refaire » dans un rapport, le seul autre endroit d'où part une attaque. Elle n'empêche rien. Le geste `friendRaiderWarned` part une fois par affichage.
  La phrase au-dessus de « Refaire » : **choix de Claude, à confirmer**. Quand la réponse d'un ordre règle un combat attendu, une visite suit dans les 15 secondes :
  l'avertissement arrive sans quitter la page.
- **L'ami pillé** : la fenêtre « Pillages entre amis » (titre : **choix de Claude, à confirmer**), un seul bouton, _Voir sa fiche_. Croix, Échap, voile et bouton la ferment
  et envoient `{ compris }`. Elle passe après la sanction, les cartes de combat et le résumé d'absence, une à la fois. L'envoi en échec est compté (`friendRaidedUnsent`), mais ne
  se dit pas au joueur (**choix de Claude, à confirmer**) : la fenêtre revient à la visite suivante. L'ami à l'écran y reste quand une visite en apporte un autre. Si la visite le retire, le suivant repasse par la file ; et aucune sortie ne marche avant `--dur-appear`, pour qu'un toucher destiné à l'un ne ferme pas la fenêtre de l'autre. Si son morceau n'a pas pu se charger, elle n'a pas été lue, donc rien ne part. Sans nom, elle dit « Un ami ».
- **_Voir sa fiche_ n'a pas de compteur à elle** : la fenêtre fermée est déjà comptée par le serveur. La fiche s'ouvre ici sans le classement, donc elle a son
  propre morceau ; le classement le charge avec lui. Son attente se voit et se ferme. Si la vitrine de l'ami manque, elle garde le nom de la fenêtre, sans rien
  montrer d'un organisme simulé.
- **« Ne plus être amis »** vient avec la page Amis (branche 8), et la phrase de la fenêtre le conseille déjà : les deux branches sortent dans cet ordre, et personne n'a d'ami
  avant la 8.
- **Le gardien** : les noms d'`amis_pillages` et de `avertissement_pille`, la mesure des amis pillés jugés, et « ami » à côté d'un compte seulement sur un signalement de même
  adresse, où il apprend quelque chose. Avant de confirmer, il lit que l'ami pillé reçoit un avertissement, un seul par saison, s'il
  avait été prévenu à temps et était encore ami au combat ; « Nourrissière » pour qui pille ne donne rien.
- `friendRaids` absent, inconnu ou abîmé : le jeu continue, sans rien montrer (C-16). `null`, une panne de la base : il garde l'avertissement déjà connu.
- **Un bilan de retour illisible** : la partie est adoptée sans bilan, et les cartes des combats de l'absence s'ouvrent quand même. Le repère connu ne bouge pas ; sans repère, il part
  de la dernière présence de la partie gardée sur l'appareil, jamais après l'heure reçue ; sans partie gardée, ou si l'horloge de l'appareil avançait, il part de l'heure reçue. Une sorte de cellule absente du bilan vaut zéro (C-16).

### Les verrous (B-29)

`regler_attaque` et `juger_signalement` prennent d'abord les comptes (`for key share`, par identifiant croissant), puis leurs lignes. Écrire un signalement ou
une sanction demande le compte par la clé étrangère ; pris à la fin, ce verrou croiserait une suppression de compte. Deux règlements de la même paire en même
temps se suivent déjà : chacun écrit d'abord la partie des deux joueurs, avant de compter.

**Une course acceptée** : finir l'amitié ou fermer la fenêtre pendant les quelques millisecondes d'un règlement. Le règlement lit l'un ou l'autre état, jamais
la moitié ; les heures comparées (combat, départ) sont passées depuis plus longtemps que cela, sauf à la milliseconde près.

### Écarté

- **Effacer la partie de l'ami pillé** : « Avertissement ».
- **Ajouter les sortes nouvelles à `lire_triche_et_sanctions`** : le serveur d'avant la lit avec un schéma strict et fermerait l'onglet « Triche » pendant la mise en ligne.
- **Faire dire à l'appareil quand prévenir** : il ne connaît ni les combats de la semaine ni le seuil (B-02).
- **Compter des renforts rendus comme un retour** : « 23 non », seuls les pillages comptent.

## Contrôles

- `supabase/tests/acces.sql` : la liste de la ligne 7 de la conception, moins ce qui est de l'écran : deux puis trois pillages, un retour, une revanche perdue ou en
  route, la saison d'avant pour les deux sortes, avant l'amitié, pendant le trajet, sept et quinze jours après la fin, fenêtre fermée ou non, amitié reprise, le gardien,
  la même adresse, un pillage jamais compté deux fois, un signalement rouvert, aucune cellule effacée, la partie portée, les bornes, les droits, les index.
- `supabase/tests/deux-sessions.cjs` : l'ami pillé supprime son compte pendant le troisième pillage ; la fenêtre fermée dans deux onglets.
- `packages/server/src/friendRaids.test.ts` : la réponse de `/etat`, les pannes, le palier, `{ compris }`, rien de plus que les champs prévus.
- `packages/data/src/friends.test.ts`, `packages/client/src/game/friendRaids.test.ts`, `packages/client/src/ui/FriendRaids.test.ts` : la réponse abîmée ou absente, chaque chemin
  d'attaque, chaque façon de fermer, l'envoi en échec, l'ordre des fenêtres, le nom absent. `CheatPanel.test.ts` et `cheat-judge.test.ts` : l'onglet « Triche ».
- `packages/data/src/cheat.test.ts`, `packages/client/src/game/sanction.test.ts` : les sortes nouvelles, et le texte de l'ami pillé.

**Le SQL n'a pas tourné sur le poste qui l'a écrit**, faute de base : la CI est la première à le jouer.

**Avant et après** (C-16) : la migration passe d'abord. Un serveur d'avant garde sa vue du gardien, sans rien d'entre amis ; il ne sait pas lire la sanction
`avertissement_pille` : il l'écrit au journal et répond sans elle. Un site ancien ignore `friendRaids`, et n'ouvre pas de fenêtre pour une sorte de sanction inconnue. Qui
garde un site ancien ne ferme pas la fenêtre : il ne peut pas être jugé comme ami pillé.

**Mesures** (C-17) : fenêtres d'ami pillé fermées (`friendRaidedWarned`, comptées par le serveur) ; amis pillés jugés (`amisPilles`) ; avertissements montrés à qui pille
(`friendRaiderWarned`, envoyé par l'écran) ; fermetures dont l'envoi a échoué (`friendRaidedUnsent`, comptées par l'appareil). Dans l'onglet « Triche », `avertissements` compte les deux sortes.

**Coût** (B-12) : à chaque visite dès le palier 4, une lecture. Trente amis en cours et trente finis depuis moins de sept jours au plus, puis deux recherches par index
pour chacun de ceux du même océan. Sans ami, elle s'arrête aux amitiés.

**Écart réparé (C-13).** Le commit `0e6e756a` mêlait aux écrans un rangement sans effet à l'écran : les lectures des visites sorties de `createStore`, dans
`packages/client/src/game/store.ts`. Ce rangement est entré d'abord, seul, par sa propre branche `visites-rangees` (commit `d912e90d`), fusionnée ensuite
dans celle-ci. L'historique n'est pas réécrit : le commit `0e6e756a` y reste, mais ce rangement n'arrive plus avec les écrans.

## Ce qui reste

- **Un visiteur qui passe à son compte remet son compteur à zéro** : `porter_la_partie` ne porte ni `attaques` ni `signalements_comptes`, pour aucune des deux sortes. Ses sanctions,
  elles, suivent. Déjà vrai avant cette branche.
- **Retirer `lire_triche_et_sanctions`** à la mise en ligne suivante, quand plus aucun serveur ne l'appelle, et `lire_triche`, que plus rien n'appelle.
- **R-142e et R-142f** laissent de côté l'ami pillé d'`amis_pillages`.
