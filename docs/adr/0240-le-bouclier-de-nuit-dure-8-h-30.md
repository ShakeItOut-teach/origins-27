# ADR 0240 — Le bouclier de nuit dure 8 h 30

Date : 2026-12-27 · État : acceptée pour la durée (décision du propriétaire, citée entre guillemets) ; proposée pour ce qui est marqué « choix de Claude, à confirmer ».
Branche `nuit-plus-longue`, posée sur `main` (28bbac63).

Change en partie l'ADR 0080 (décision 4, le bouclier de nuit seulement).

Fichier de la barrière touché (C-02) : `docs/regles/dette.json`, à la baisse seulement. Aucun format de sauvegarde changé, aucune migration, aucune
dépendance, aucun seuil de contrôle déplacé.

## Ce que le propriétaire a décidé

Le 27/12/2026 au soir, mot pour mot :

> « Mettons un shield de nuit a 8h30. Vaut mieux plus que pas assez »

Le 08/12/2026, il avait demandé de « baisser les deux très faiblement », la nuit et les pertes de la défense (ADR 0080, décision 4). La nuit était passée de 8 heures à
7 h 30. Elle passe maintenant à 8 h 30, plus que les 8 heures d'origine. Il n'a parlé que de la nuit : **les pertes de la défense restent à 15,5 %**.

## Décision

1. `rivals.night.hours` : 7,5 → **8,5** (`packages/data/src/rivals.ts`). Un seul chiffre ; le moteur, le serveur et le site le lisent tous là.
2. Le reste du bouclier ne change pas : l'heure se choisit une fois par 24 heures, attaquer fait perdre la nuit en cours, et la suivante revient.
3. L'écran Défense, le tuto « Régler sa nuit » et la FAQ écrivent « 8 h 30 » en français comme en anglais. Une note de nouveautés l'annonce sans chiffre (choix de Claude, à
   confirmer).

## Le jour de la mise en ligne

La fin d'une nuit se calcule, elle n'est pas gardée dans la partie. Donc :

- **Une nuit en cours** gagne une heure tout de suite.
- **Une nuit déjà perdue** parce que le joueur a attaqué le protège de nouveau, jusqu'à sa nouvelle fin, cette nuit-là seulement : la partie garde l'ancienne heure de fin, et la
  nouvelle la dépasse. S'il attaque encore, il la perd pour de bon. C'est un petit cadeau d'une nuit, laissé tel quel (choix de Claude, à confirmer). Un essai le garde
  (`packages/core/src/protection.test.ts`).
- **Une attaque déjà annoncée** qui tombe dans l'heure ajoutée fait demi-tour, avec la raison « nuit » dans le rapport. Une notification déjà prévue pour elle peut encore partir, une
  fois.
- **Un site resté ouvert** écrit encore « 7 h 30 », et se dit exposé pendant la dernière heure de la nuit, jusqu'à son rechargement. Il peut même y montrer une attaque qui n'aura pas
  lieu : le serveur, qui connaît la nouvelle durée, la corrige à la visite ou à l'ordre suivant. Le joueur ne perd rien, mais « Recharger » ne lui est pas proposé, puisque la
  partie garde le même format.

## Ce que les robots disent

Les mêmes mondes avec 7 h 30 et 8 h 30, sur 28bbac63 (journal d'équilibrage, 28/12/2026) :

- le pilleur garde son avance sur le récolteur : 145 % puis 146 % en médiane, pour plus de 125 % exigés ; le monde 33 descend de 130 à 124 %, le monde du test monte de 125 à 129 % ;
- rangs et puissances ne bougent presque pas : 3 % de puissance au plus, en plus ou en moins, dans les cinq rythmes.

**Deux contrôles de `pnpm test:mondes` sont rouges, tous deux à cause du grand pilleur du monde 33** (graine 3, place 12) :

- il a tout au rang 20 au **jour 25**, pour 24 au plus. Il sort des eaux au **jour 26**, pour 25 au plus : cette seconde borne n'est pas atteinte par l'essai, arrêté avant ;
- le récolteur de ce monde finit le même jour, le 25, alors qu'il doit finir après lui.

Sur 40 mondes, le grand pilleur finit après le jour 24 dans trois mondes, au lieu d'un, toujours au jour 25 ; en moyenne, 0,2 jour plus tard. Aucun seuil n'a été déplacé et aucun autre
chiffre n'a été réglé. La suite est à décider.
