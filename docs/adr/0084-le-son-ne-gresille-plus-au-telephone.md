# ADR 0084 — Le son ne grésille plus au téléphone

Date : 2026-12-08 · État : acceptée (signalement du propriétaire du 08/12/2026). Précise le
point 1 de l'ADR 0071 : les sons restent fabriqués par le navigateur, mais les plus chargés le
sont une fois, d'avance, au lieu de l'être à chaque fois.

## Contexte

Le propriétaire, en jouant sur son téléphone : « j'entends le son grésiller sur mon téléphone sur
ma partie », puis : « avec les notifs de fins de construction ou de troupes ».

Ce qui n'est pas entre guillemets n'est pas de lui.

Mesuré le 08/12/2026 (rendu hors du temps réel, avec le même chemin que le jeu) :

- **le son lui-même est propre** : aucune saturation (au plus 0,23 du maximum, effets à 100 %),
  pas de clic à la fin des notes de harpe ;
- **mais il coûte cher à calculer.** La fin d'un chantier fait partir d'un coup une quinzaine de
  voix (quatre notes de boîte à musique à trois voix, une cloche) ; les troupes prêtes, cinq
  cordes pincées. Avec les deux réverbérations, le calcul du son prend 13 % du temps d'un
  ordinateur au moment de ces sons. Un téléphone est cinq à dix fois plus lent : il n'a plus le
  temps de remplir la carte son, qui joue un trou. Ces trous en rafale s'entendent comme un
  grésillement, exactement au moment des notifications.

## Décision

1. **Les sons des réussites et des alertes sont calculés d'avance** (`sound/bank.ts`), une fois,
   hors du temps réel, dès que le son est activé et les effets au-dessus de 0 : fin de chantier,
   troupes prêtes, victoire, défaite, tuto, récompense, cor d'alerte, cloches de la saison,
   rapport, alliance. Les jouer ne coûte plus qu'une lecture : le calcul au moment du son est
   divisé par 2,5 (de 109 à 44 millièmes par seconde, sur l'ordinateur ; ce qui reste est la
   réverbération). Le son est identique à l'échantillon près. Le calcul des dix sons prend un
   quart de seconde sur l'ordinateur et occupe 6 Mo.
2. **Les gestes restent fabriqués en direct** (clic, chantier lancé, recrutement, récolte,
   attaque) : courts, légers, et variés d'une fois à l'autre.
3. **Tant qu'un son n'est pas prêt**, ou si le calcul échoue (la panne est notée,
   `son_casse`), il est fabriqué en direct, comme avant.
4. **Une marge pour la carte son** : le contexte du son demande une latence « équilibrée » au
   lieu de la plus courte possible. Un téléphone chargé a le temps de la remplir ; quelques
   centièmes de seconde de retard ne s'entendent pas dans un jeu de stratégie.
5. **Une mesure** (règle C-17) : une fois par visite, par sorte d'appareil
   (`sndHiccupPhone`, `sndHiccupTablet`, `sndHiccupDesktop`), si le navigateur signale que la
   carte son a manqué de son. Chrome compte toujours une coupure au démarrage : seules celles
   d'après la première lecture (30 s) comptent. Les navigateurs qui ne le disent pas ne comptent
   pas.

## Conséquences

- Le propriétaire réécoute sur son téléphone : c'est lui qui dira si le grésillement est parti.
- Si la mesure montre encore des coupures au téléphone, la piste suivante est la
  réverbération de la musique (3,4 s), qui tourne sans arrêt : la raccourcir ou la partager avec
  celle des effets.
- Les sons d'une récompense ne varient plus d'une fois à l'autre (une seule version calculée).
