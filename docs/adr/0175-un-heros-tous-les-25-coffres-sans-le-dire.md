# ADR 0175 — Un héros Peu commun ou mieux tous les 25 coffres, sans le dire

Date : 2026-12-24 · État : décidé par le propriétaire le 24/12/2026 (branche `garanti-discret`, partie de
`prochaine-version`). Remplace le garanti du centième coffre de l'ADR 0135 et sa ligne à l'écran, décrite
par l'ADR 0139. Garde le Légendaire garanti tous les 50 coffres (ADR 0139), sans rien y changer.

## Contexte

Ce qui n'est pas entre guillemets n'est pas du propriétaire. Le 24/12/2026, devant l'écran des coffres,
qui montrait « Peu commun 90 » et « Légendaire 50 », il a écrit, mot pour mot :

> « Oui c'est un problème ce peu commun a 90 »

Un héros plus rare était promis plus tôt qu'un héros moins rare. Claude lui a proposé un héros garanti tous
les 25 coffres : « Le 25ᵉ donne un Peu commun ou mieux, le 50ᵉ un Légendaire ou mieux, et ainsi de suite ».
Il a répondu, mot pour mot :

> « Oui
> Que le légendaire affiché à 50. Mais à 25 on peut donner un peu commun sans le dire ni l'afficher »

## Décision

1. **Chaque coffre ordinaire dont le numéro est un multiple de 25 donne un héros entier Peu commun ou mieux**
   (`HEROES.guaranteedEvery: 25`). Au multiple de 50, le Légendaire ou mieux de l'ADR 0139 prend sa place. Les
   coffres d'arrivée ne comptent pas : la numérotation est la même que celle du Légendaire.
2. **Un tirage naturel déjà assez bon est gardé.** Au 25ᵉ, un Commun entier tiré par chance ne suffit pas : il
   est remplacé.
3. **Les parts ne changent pas** : Peu commun 70 %, Rare 25 %, Épique 5 % (`guaranteedPercent`, ADR 0135).
4. **Le garanti du centième coffre et son compteur disparaissent.** Le schéma de `data` refuse un pas qui ne
   divise pas celui du Légendaire, ou qui l'égale.
5. **La vue Coffres ne montre que le Légendaire et son nombre de coffres.** La barre à dix crans suit le
   Légendaire : elle repart à zéro après chaque multiple de 50.
6. **Rien ne dit le garanti du 25ᵉ** : ni ligne, ni légende, ni nom lu par un lecteur d'écran, ni aide, ni
   tuto, ni note de nouveautés, ni pastille « Le garanti » à l'ouverture. Cette pastille reste au 50ᵉ.

7. **La page des chances donne les vraies moyennes par coffre, garantis compris.** Claude a demandé, mot pour mot :

   > « Page des chances des coffres. Un héros Peu commun est maintenant garanti en secret tous les 25 coffres, donc
   > les chances affichées ne sont plus tout à fait exactes. A : afficher les vraies moyennes (mon conseil). B : ne
   > rien changer. C : retirer la page. »

   Il a répondu le 24/12/2026, mot pour mot (la suite de la phrase répond à d'autres questions) :

   > « Vraies moyennes, toute la page devient l'eau, oui au reste »

## Comment

- `drawChest` (`hero-chests.ts`) lit le numéro du coffre (`ordinaryOpened`), que le joueur ne peut pas décaler :
  ouvrir un à un ou par dix donne les mêmes héros. Le garanti se tire après le tirage ordinaire. Les
  autres coffres donnent donc exactement ce qu'ils donnaient, sauf l'ancien garanti du 100ᵉ.
- **L'événement `heroChestOpened` garde son champ `guaranteed`** (C-16). Il ne vaut plus vrai que pour le
  Légendaire garanti. Au 25ᵉ il vaut faux : ni l'écran, ni l'événement ne le disent.
  Le chiffre reste lisible dans le code du site, qui joue le même moteur.
- **La sauvegarde passe en version 37** : `sinceGuaranteed` disparaît. Une partie d'avant se relit sans lui, même
  absent ou abîmé (B-20). Il ne sert plus qu'à une chose, à cette relecture : tenir le garanti déjà promis.
  Un site resté ouvert pendant la mise en ligne reçoit une partie plus récente que lui : il propose de recharger
  (`tooOld.ts`), comme pour chaque version.
- **Le garanti déjà promis est tenu, une seule fois.** L'écran d'avant annonçait « Peu commun ou mieux garanti dans
  N coffres ». Quand une partie des versions 27 à 36, arrivée finie, est relue, le numéro de ce coffre est calculé :
  les coffres ordinaires ouverts, plus `max(1, 100 − sinceGuaranteed)`, plus 1 si le Légendaire prend ce coffre-là.
  S'il tombe avant le prochain garanti du 25ᵉ, il se garde (`promisedChest`), et ce coffre donne un Peu commun ou
  mieux, aux mêmes parts, sans rien dire de plus. Sinon il ne se garde pas : le 25ᵉ vient aussi tôt ou plus tôt.
  Exemple : à 89 coffres ordinaires, garanti annoncé au prochain, le 90ᵉ le donne, le 100ᵉ reste le
  Légendaire et le 125ᵉ suit la règle neuve. Personne n'attend donc plus que ce que l'écran annonçait.
  Ce champ ne servira plus après la saison en cours : il pourra partir avec une prochaine version.
- **Les vraies moyennes** se calculent d'un trait dans `chestChances` (`hero-page.ts`), sur un cycle de 50 coffres
  ordinaires : 48 tirages simples, un garanti du 25ᵉ, un Légendaire garanti. Un bon tirage naturel gardé y compte
  comme dans `drawChest`. Les chances du tirage (`heroPpm`) ne bougent pas. Les coffres d'arrivée et le garanti
  déjà promis à une partie d'avant n'y entrent pas. `hero-view.test.ts` compare ces chances à 200 000 vrais coffres.

  |            | Héros entier, avant | après   | Essences, avant | après  |
  | ---------- | ------------------- | ------- | --------------- | ------ |
  | Commun     | 1 %                 | 0,96 %  | 33,6 %          | 32,2 % |
  | Peu commun | 0,1 %               | 1,49 %  | 24,7 %          | 23,7 % |
  | Rare       | 0,1 %               | 0,596 % | 17,8 %          | 17,1 % |
  | Épique     | 0,1 %               | 0,198 % | 10,9 %          | 10,4 % |
  | Légendaire | 0,01 %              | 1,61 %  | 6,91 %          | 6,63 % |
  | Mythique   | 0,002 %             | 0,402 % | 4,93 %          | 4,74 % |

  La fiche d'un héros pas encore trouvé donne les mêmes chances. Aucun mot ne parle du garanti du 25ᵉ, mais un Peu
  commun entier s'y lit plus courant qu'un Commun entier : un joueur attentif peut se douter de quelque chose.

- La mesure des héros du serveur (`heroMeasure.ts`) compte déjà chaque rareté obtenue : elle montrera l'effet
  sans rien ajouter (C-17).

## Mesures

2 000 joueurs, avec les vrais tirages du moteur. « Fait tout » : toutes les tâches de chaque jour et les coffres
du Noyau, 372 coffres. « Ordinaire » : les coffres que gagne le robot aux dix connexions par jour, 315.

|                                                  | Fait tout, avant | après      | Ordinaire, avant | après      |
| ------------------------------------------------ | ---------------- | ---------- | ---------------- | ---------- |
| Peu communs entiers reçus                        | 2,23             | 5,25       | 1,96             | 4,50       |
| Rares entiers reçus                              | 0,99             | 2,09       | 0,87             | 1,78       |
| Épiques entiers reçus                            | 0,50             | 0,72       | 0,43             | 0,62       |
| Légendaires, Mythiques entiers reçus             | 5,64 et 1,40     | inchangé   | 4,85 et 1,18     | inchangé   |
| Héros différents en fin de saison, sur 14        | 13,18            | 13,20      | 12,45            | 12,53      |
| Étoiles que les essences peuvent payer           | 36,1             | 37,9       | 31,4             | 33,7       |
| Ambre des coffres                                | 1 249            | 1 249      | 976              | 976        |
| Coffre du premier Peu commun, essences comprises | 43,1             | 29,6       | 43,6             | 29,9       |
| Premier héros entier mieux que Commun (au pire)  | 46,3 (50ᵉ)       | 24,1 (25ᵉ) | 46,3 (50ᵉ)       | 24,1 (25ᵉ) |

**L'équilibre de la saison ne bouge pas.** Sur 40 saisons entières (huit mondes, cinq rythmes), le jour où tout est
au plus haut, le jour de l'APEX, la zone et la place d'APEX sont les mêmes partout. 34 saisons sont identiques,
hors étoiles à payer. Six diffèrent un peu, dont cinq dans le monde de graine 1. Les 30 contrôles de
`pnpm test:mondes` passent, sans toucher un seuil.

Le Peu commun arrive dès le premier jour chez un joueur assidu : il y ouvre déjà 56 coffres ordinaires, montées du
Noyau comprises. L'effet le plus visible est donc là, au milieu de la première session longue.

La commande et les scripts sont dans `docs/equilibrage/journal.md`, à la date du 24/12/2026. `chestHaul`
(`packages/bots/src/chest-haul.ts`) fait le premier tableau ; son test garde le « au plus tard au 25ᵉ ».

## Ce qui est tranché par Claude, à confirmer

- **La barre à dix crans reste**, et suit le Légendaire. Comme avant, elle est cachée pendant l'arrivée.
- **Un Commun entier tiré par chance au 25ᵉ est remplacé** : sinon « Peu commun ou mieux » serait faux.
- **Les parties en cours changent de règle tout de suite.** Le nombre « Peu commun » affiché disparaît, mais le
  garanti qu'il annonçait est tenu (voir « Comment »).
- **Les parts 70, 25 et 5 %**, proposées dans l'ADR 0135 et jamais validées par le propriétaire, servent maintenant
  tous les 25 coffres au lieu de tous les 100.

## Conséquences

- Les textes « Peu commun ou mieux garanti… » n'existent plus, ni en français ni en anglais. Un test tient
  la liste fermée des textes qui parlent d'un garanti, et refuse qu'un texte du jeu, hors le nom de la rareté, nomme
  le Peu commun.
- Changer le pas (`guaranteedEvery`) est un chiffre de `data` : le moteur, la page des
  chances et la mesure le suivent ; `heroes.test.ts` de `data`, `revealFacts.test.ts` et `hero-view.test.ts` portent
  le 25 ou ses effets et sont à reprendre avec lui.
