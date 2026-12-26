# ADR 0211 — Le pillage à sens unique entre amis

Date : 2026-12-26 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est marqué « choix de Claude, à
confirmer ». Branche `amis-triche`, partie de `main` (641f1abf). Suite des ADR 0054, 0055, 0057, 0061, 0186 et 0209. Conception :
`docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, parties 5.2, 7.2, 8 (triches 4 à 6), 9 et 11.

Une migration, le serveur, les textes ; aucun écran, aucun format de partie changé, aucune règle du livre changée.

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
   `pas_concerne`, et un pillage suivant peut encore le faire juger. Une seule fonction vérifie et écrit (`avertir_ami_pille`), pour le jeu comme pour
   le gardien.
4. **L'ami pillé qui recommence ne reçoit jamais plus que cet avertissement**, et cet avertissement ne compte pas quand c'est lui qui pille. Il n'en a
   rien dit. **Choix de Claude, à confirmer.**
5. **Un signalement par paire et par sens, pour la saison**, à deux comptes. `signaler` peut réunir plusieurs comptes d'une même adresse ; ici, un joueur
   qui pille trois amis fait trois signalements. **Choix de Claude, à confirmer.**
6. **Du butin pris en retour, plus tôt dans la saison** : le jeu ne juge pas seul, le gardien regarde, avec les 20 % de l'ADR 0061. Il écrit « Nourrissière »
   pour l'ami pillé : l'avertissement part s'il était prévenu, sinon rien, et le verdict est gardé. Une fois jugé par le gardien, le jeu ne rejuge pas ;
   écarté, plus rien ne s'ouvre pour cette paire et ce sens de la saison.
7. **La même adresse passe avant** : un combat n'écrit qu'un signalement. Si les deux conditions sont vraies, c'est `meme_ip_pillages`, avec sa règle
   d'avant, sans fenêtre. Un pillage déjà jugé sous une sorte ne compte plus pour l'autre. Un signalement de même adresse dit au gardien que deux
   comptes sont ou ont été amis cette saison (`ami`).
8. **Prévenir** : la réponse de `/etat` porte `friendRaids` dès le palier 4, absent s'il n'y a rien.
   - `raiding` : les places des amis dont le prochain pillage ferait partir le signalement, amitiés finies depuis moins de sept jours comprises. Une fois le
     signalement écrit, on ne prévient plus : c'est « une fois » de la conception. **Choix de Claude, à confirmer.**
   - `raidedBy` : numéro d'amitié, nom et place de chaque ami qui vous pille, tant que la fenêtre n'est pas fermée.
   - Seulement dans le même océan ; aucun identifiant de compte (B-18).
9. **`/amis` `{ compris }`** note l'heure de la base dans `petit_vu_le` ou `grand_vu_le`. Rejouer ne change rien. L'heure d'une saison d'avant ne vaut
   plus : la fenêtre se referme une fois par saison. Redevenir amis fait une ligne neuve, donc une fenêtre neuve.
10. **`porter_la_partie`** échange les deux heures avec `petit` et `grand` ; pour un ami commun, la ligne du compte reste, avec son heure. Les deux sortes de
    sanction suivent, une de chaque.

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
  la même adresse, un pillage jamais compté deux fois, la partie portée, les bornes, les droits, les index.
- `supabase/tests/deux-sessions.cjs` : l'ami pillé supprime son compte pendant le troisième pillage ; la fenêtre fermée dans deux onglets.
- `packages/server/src/friendRaids.test.ts` : la réponse de `/etat`, les pannes, le palier, `{ compris }`, rien de plus que les champs prévus.
- `packages/data/src/cheat.test.ts`, `packages/client/src/game/sanction.test.ts` : les sortes nouvelles, et le texte de l'ami pillé.

**Le SQL n'a pas tourné sur le poste qui l'a écrit**, faute de base : la CI est la première à le jouer.

**Avant et après** (C-16) : la migration passe d'abord. Un serveur d'avant garde sa vue du gardien, sans rien d'entre amis ; il ne sait pas lire la sanction
`avertissement_pille` : il l'écrit au journal et répond sans elle. Un site ancien ignore `friendRaids`, et n'ouvre pas de fenêtre pour une sorte de sanction inconnue. Tant que
l'écran n'existe pas, personne ne ferme la fenêtre : aucun ami pillé ne peut être jugé par le jeu.

**Mesures** (C-17) : fenêtres d'ami pillé fermées (`friendRaidedWarned`, comptées par le serveur) ; amis pillés jugés (`amisPilles`) ; avertissements montrés à qui pille
(`friendRaiderWarned`, que l'écran enverra). Dans l'onglet « Triche », `avertissements` compte les deux sortes.

**Coût** (B-12) : à chaque visite dès le palier 4, une lecture. Trente amis en cours et trente finis depuis moins de sept jours au plus, puis deux recherches par index
pour chacun de ceux du même océan. Sans ami, elle s'arrête aux amitiés.

## Ce qui reste

- **Les écrans**, sur la même branche : la fenêtre de l'ami pillé, la phrase sur la fiche d'envoi, les noms de l'onglet « Triche ». La branche ne sort pas sans eux : qui pille
  serait averti sans avoir été prévenu.
- **Un visiteur qui passe à son compte remet son compteur à zéro** : `porter_la_partie` ne porte ni `attaques` ni `signalements_comptes`, pour aucune des deux sortes. Ses sanctions,
  elles, suivent. Déjà vrai avant cette branche.
- **Retirer `lire_triche_et_sanctions`** à la mise en ligne suivante, quand plus aucun serveur ne l'appelle, et `lire_triche`, que plus rien n'appelle.
- **R-142e et R-142f** laissent de côté l'ami pillé d'`amis_pillages`.
