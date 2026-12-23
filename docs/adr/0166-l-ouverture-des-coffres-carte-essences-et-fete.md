# ADR 0166 — L'ouverture des coffres : la carte, les essences et la fête

Date : 2026-12-23 · État : acceptée pour la demande du propriétaire ; les exceptions du § « À
valider par le propriétaire » attendent sa réponse. Complète l'ADR 0139 (l'écran des héros et des
coffres), qui garde le contenu, les chances et l'ordre « un coffre après l'autre ».

## Ce que le propriétaire a dit

Le 23/12/2026, mot pour mot :

> « Les coffres : besoin d'une animation
> Ça vibre ça fait sortir les objets on voit une carte sortir si on a un héros, on voit simplement
> des essences avec la forme floutees comme image en dessous. Je ne vois pas bien quand c'est une
> carte débloquée complètement ou si on a eu des essences. Je veux une animation de fête lors qu'on
> débloque un héros et plus c'est un rare plus c'est beau et festif »

Avant, un héros entier et des essences sortaient tous deux dans la même carte, au même cadre : seule
une ligne de chiffres les séparait.

## Décision

1. **Le coffre vibre, puis s'ouvre, et ce qu'il contient en sort.** Les deux coffres, la capsule
   d'œufs et le champignon, tremblent 0,45 s sous le doigt. Le coffre seul : l'écran ne bouge pas
   (G-52). Toucher pendant la vibration ouvre aussitôt. L'ordre du champignon part à l'ouverture :
   une scène fermée pendant la vibration laisse le coffre à ouvrir.
2. **Un héros entier est une carte.** Elle monte par la fente de la capsule, de profil, puis se
   tourne : gravure nette, rareté, nom, et une bande pleine à la teinte de la rareté, « Héros
   débloqué ». Des essences qui réunissent un héros nouveau donnent la même carte.
3. **Une étoile de plus, ou de l'ambre** : une carte aussi, sans la bande, avec ce qu'elle apporte
   (« Une étoile de plus » et ses étoiles, « Changé en ambre » et son compte), et une petite fête de
   bulles, la même à toutes les raretés.
4. **Des essences ne sont jamais une carte.** C'est une goutte d'eau ronde vue au microscope ; la
   forme du héros y est floue, au fond ; devant, autant d'essences gravées que le coffre en a donné,
   puis le mot « Essences », le gain, la jauge et « réunies / nécessaires ». Rectangle ou rond, net
   ou flou, bande pleine ou jauge : la différence tient sans lire et sans la couleur (G-57).
5. **La forme floue dit si le héros est déjà à vous.** Inconnu : noir et flou, comme dans la
   collection. Déjà à vous : le même flou, dans ses couleurs. Le noir veut dire « jamais vu » partout
   ailleurs ; le montrer pour un héros que l'on possède aurait menti.
6. **La fête est une éclosion.** Au XIXᵉ siècle, on rangeait des diatomées en rosaces sous le
   microscope. Des œufs, des larves et des bulles jaillissent de la capsule, puis le plancton se
   range en couronne autour de la carte. La couronne reste.

   | Rareté     | Durée | Ce qui se passe                                                                                                                                                                         |
   | ---------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | (étoile)   | 0,9 s | des bulles, rien ne reste                                                                                                                                                               |
   | Commun     | 1,2 s | des bulles, un demi-rang de disques au pied de la carte                                                                                                                                 |
   | Peu commun | 1,8 s | des œufs, deux palmes de diatomées comme des lauriers, des disques                                                                                                                      |
   | Rare       | 2,4 s | des larves, la couronne se ferme, un second rang d'étoiles                                                                                                                              |
   | Épique     | 3,2 s | la carte tourne d'abord sur son dos ; trois rangs, des radiolaires, qui glissent en sens contraires                                                                                     |
   | Légendaire | 4,2 s | quatre rangs en deux encres, des éventails, deux méduses montent du fond                                                                                                                |
   | Mythique   | 6 s   | la capsule tremble encore, le plancton de tout l'écran se rassemble vers elle ; la carte sort, la bête traverse derrière elle ; sept rangs, quatre méduses, les teintes de la signature |

7. **Elle ne retient jamais le joueur.** « Ouvrir le suivant » est là dès l'ouverture. Toucher
   n'importe où pose tout de suite l'image finale ; toucher encore passe à la suite. À la suite, un
   coffre d'essences tient 2,4 s, vibration comprise, contre 3 s avant ; une fête se joue en entier.
   « Ouvrir le suivant » fait vibrer la capsule d'après sans second toucher.
8. **« Réduire les animations »** donne la même image finale, couronne comprise, sans mouvement.
9. **À voix haute** : une zone `role="status"` est dans la page avant l'ouverture. Elle dit « Héros
   débloqué : Mégalodon, Mythique. » ou « 5 essences pour Mégalodon : 12 réunies sur 60. »
10. **Le mot « essences »** remplace « cellules » pour un héros, partout : c'est celui du
    propriétaire, et « cellules » se confondait avec les cellules filles (G-34).
11. **Le son** reprend trois sons présents : `win` pour un héros débloqué, `reward` pour une étoile
    ou de l'ambre, `harvest` pour des essences (G-22). Aucun son nouveau.

## Comment c'est fait

- La fête est une planche dessinée sur un canevas 2D (`cell/partyStage.ts`), derrière la carte ; ses
  figures (`cell/plankton.ts`) sont gravées par le code une fois, puis posées. Aucune image nouvelle,
  aucune dépendance. PixiJS n'est pas chargé pour elle.
- `game/hatchParty.ts` dit ce que contient chaque fête, `game/hatchMotion.ts` où va chaque figure à
  chaque instant. Rien n'est tiré au sort : les places viennent de suites fixes (F-18). Le contenu
  vient du moteur.
- La boucle s'arrête à la fin, au toucher et à la fermeture (F-16). Rien n'est créé à chaque image.
- La scène vient avec la page Héros, à la demande. Le champignon a quitté le premier chargement : son
  code et sa feuille se chargent quand un coffre attend.

| Premier chargement | Avant    | Après    | Plafond |
| ------------------ | -------- | -------- | ------- |
| Code               | 374,5 Ko | 373,3 Ko | 375 Ko  |
| Styles             | 19,4 Ko  | 18,9 Ko  | 20 Ko   |

## Mesures (C-17)

`heroCapsule` et `heroChain` restent. `heroPartySkip` compte les fêtes passées d'un toucher : si
presque toutes le sont, elles sont trop longues.

## À valider par le propriétaire

Chaque exception ne vaut que pour cette scène.

- **La durée (G-55)** : de 1,8 à 6 s à partir du Peu commun, au lieu de 1,2 s au plus.
- **Le nombre de choses qui bougent (G-54)** : jusqu'à dix essences, deux ou trois gains et la
  capsule bougent ensemble, au lieu de douze choses au plus. Montrer moins d'essences que le chiffre
  dit aurait menti. La fête, elle, est dans une planche.
- **La fermeture (G-17)** : la scène prend tout l'écran, donc toucher à côté n'y ferme plus, mais
  fait avancer. La croix et Échap ferment toujours.
- **Le flou (G-30)** : il sert une seconde fois, derrière des essences.
- **Les sons (G-22)** : trois sons présents, sur une scène qui était muette.

Proposé, pas fait : faire vibrer le téléphone lui-même (`navigator.vibrate`), que l'iPhone
n'accepte pas.

## Conséquences

- Un héros dont la fête paraît trop longue se règle par un jeton, `--dur-party-…`.
- Une rareté nouvelle ne compile pas sans sa fête.
- Le contraste des textes ne change pas. La couronne passe derrière les boutons, et tout
  texte posé sur elle a un fond plein.

Images : `capture/coffres-fete/` de l'atelier, hors du dépôt.
