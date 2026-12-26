# ADR 0075 — Les décisions du propriétaire : la teinte de la cellule se choisit

Date : 2026-12-07 · État : acceptée (choix du propriétaire du 07/12/2026).

Remplacé en partie par l'ADR 0147 (20/12/2026) : la page de titre. Le nuancier reste.

## Contexte

Jusqu'ici, chaque joueur recevait une teinte tirée une fois pour toutes de sa graine
(`describeCreature`), et l'ADR 0074 (décision 4) laissait la personnalisation pour une décision
à part. Le propriétaire l'a prise le même jour :

> « la teinte peut être choisie, et cela serait payant pour des skins plus tard, dans des
> versions plus travaillées ou de noel par exemple »

puis, à la question de savoir quand on la choisit :

> « dès le début »

Une maquette de la page de naissance lui a été montrée (douze pigments nommés, la planche qui
prend la teinte touchée, `capture/teinte/` dans l'atelier). À la question « Cet écran vous
convient-il ? », il a choisi « Moins de choix » (six pigments seulement, sur une seule ligne).
À la question « Après la naissance, le joueur peut-il changer sa teinte ? », il a choisi
« Gratuit, quand il veut », y compris pour les joueurs déjà nés. Puis, sur les captures du vrai
jeu : « Oui, en ligne ».

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Six pigments d'aquarelle**, du rouge au violet (`PIGMENT_IDS`, `PIGMENT_HUES`, dans
   `packages/data/src/pigments.ts`) : garance (340), ocre (35), vert de vessie (85),
   vert-de-gris (165), cobalt (220), violet de Mars (280).
2. **On le choisit dès la naissance.** La page de titre montre le nuancier entre la phrase et
   « Naître ». Le pigment proposé d'office est celui qui ressemble le plus à la teinte que la
   cellule aurait eue (`nearestPigment`) : qui ne touche à rien entre en un geste, comme avant.
   La planche de la page prend la teinte du pigment touché (la planche sans lavis
   `cellule-nue.svg`, et par-dessus la forme du lavis `cellule-lavis.svg`, coloriée).
3. **On le change quand on veut, gratuitement**, depuis la fiche du Noyau (le Noyau commande
   la cellule). Les joueurs déjà nés gardent leur teinte tirée tant qu'ils n'en choisissent
   pas une.
4. **Un seul ordre**, `choosePigment`, du palier 0 : il ne coûte rien et ne touche à aucune
   ressource. Il passe par le serveur comme les autres, validé par schéma. Le nuancier n'est pas
   un élément de la table de déblocage : il est là dès la naissance, et la page de naissance
   l'apprend elle-même, sans tuto.
5. **Les autres le voient** : la carte publique du joueur (`humanCard`) donne la teinte du
   pigment choisi ; sans pigment, la teinte de son organisme, comme avant.
6. **Les teintes payantes viendront plus tard**, à côté (versions travaillées, Noël…). Rien de
   payant n'est fait ici ; une ressource payante demande l'accord du propriétaire.

## Conséquences

- La sauvegarde passe en **version 15** : le champ `pigment`, écrit seulement une fois choisi.
  Les versions 1 à 14 se relisent sans pigment ; un exemple figé `SAVE_V15` est gardé
  (règle B-20). Un pigment inconnu est refusé.
- La teinte tirée de la graine est toujours tirée, même avec un pigment : le nombre de taches
  de la cellule ne change pas.
- Les couleurs de la pastille, de son bord et du lavis sont des jetons de `tokens.css`
  (`--pigment-<id>`, `-edge`, `-wash`), cités dans la charte ; un test vérifie que leur teinte
  est celle de `PIGMENT_HUES`, que `data` valide par un schéma (entiers de 0 à 359, tous
  différents).
- Retoucher dans la fiche du Noyau le pigment que la cellule porte déjà n'envoie rien et ne
  compte rien.
- Mesures (règle C-17) : `pigKept` (pigment proposé gardé à la naissance), `pigBorn` (un autre
  choisi à la naissance), `pigChanged` (changé après), et un compte par pigment pris.
- Une pastille fait 44 px, la plus petite zone tactile permise, pour que les six tiennent sur
  un téléphone de 375 px.
