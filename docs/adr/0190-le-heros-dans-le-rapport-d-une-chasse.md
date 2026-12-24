# ADR 0190 — Le rapport d'une chasse montre le héros qui l'a menée

Date : 2026-12-25 · État : proposée (branche `heros-en-chasse`, partie de `prochaine-version`).
Change l'ADR 0168 (décision 4 : une chasse ne montrait pas de héros, et le « ? »). Suit l'ADR 0146
(ce qu'un rapport garde d'un héros) et l'ADR 0161 (un héros n'est que dans une sortie à la fois).

## Contexte

Le 23/12/2026, à la question « voulez-vous que j'ajoute le héros aux rapports de chasse ? », le
propriétaire a répondu, mot pour mot :

> « On peut rajouter le héros a la chasse oui »

Ce qui suit est de Claude. Une sortie de chasse gardait le nom de son meneur (`leader`), pas son niveau,
ni ses étoiles, ni son apport du départ : le rapport ne pouvait pas les dire sans les inventer.

## Décision

1. **La chasse garde son héros au départ**, comme une attaque contre un organisme simulé : nom, niveau,
   étoiles, bonus d'attaque. Le changer ou le faire monter pendant le trajet ne change pas le rapport.
2. **Partie sans héros, son rapport le dit** (`noHero`, dans le camp du combat). C'est ce qui sépare « Sans
   héros » d'un rapport d'avant, qui ne sait rien. La sortie en route n'a rien de plus à garder : sans
   meneur (`leader`, ADR 0161), elle est partie sans héros.
3. **Le rapport reprend le bloc du héros d'une attaque**, tel quel. En face, la proie dit « Sans héros »,
   comme un organisme simulé.
4. **Un rapport d'avant reste comme il était** : aucune ligne de héros, jamais « Sans héros ». La ligne
   d'expérience (ADR 0173) y reste si elle y était. Une chasse déjà en route à la mise en ligne, menée par un
   héros, donne un rapport pareil : son niveau du départ n'est pas connu. Partie sans meneur, elle dit
   « Sans héros » : cela, la sortie le sait.
5. **Prédateur et Léviathan chassés** : c'est la même sorte de rapport, ils gagnent la même ligne. Le
   Léviathan qui frappe la cellule montrait déjà le héros de la défense : rien ne change.
6. **Le « ? » ne compte le héros que s'il menait.** Une deuxième chasse part sans le héros déjà dehors. La
   phrase « … compte déjà vos bonus d'attaque, ceux de votre héros compris. » devient « … compte déjà vos
   bonus d'attaque, ceux de votre héros compris s'il menait la chasse. », en anglais aussi.
   Le propriétaire avait confirmé la première ; la nouvelle attend sa relecture.

## La sauvegarde (B-20, C-16)

`hero`, facultatif, dans une chasse en route ; `hero` ou `noHero`, facultatifs, dans le camp d'un combat.
Les deux ensemble dans un camp : la sauvegarde est refusée.

**La sauvegarde passe en version 38.** Une partie de la version 37 se relit telle quelle, sans rien
de plus dans ses rapports. `SAVE_V37` n'est pas refait ; `SAVE_V38` fige une chasse en route menée, un
rapport de chasse mené et un rapport de chasse sans héros.

Vérifié à la main avec l'ancien code, le 25/12/2026 : le site en ligne (version 36), comme celui de la version
37, reconnaît une partie « plus récente », le cas où il propose de recharger.

## Conséquences

- Le combat ne change pas : le bonus du héros était déjà dans la force de la proie, fixée au départ.
- Le bloc ne dit que le bonus d'attaque, comme pour une attaque. Un héros qui augmente les protéines
  rapportées ou épargne des cellules n'a pas de ligne pour cela.
- Un rapport de chasse mené pèse environ 70 octets de plus dans la sauvegarde ; 40 rapports au plus.
- Rien de neuf à mesurer (C-17) : l'ouverture d'un rapport est déjà comptée (`storyRead`, ADR 0168).
