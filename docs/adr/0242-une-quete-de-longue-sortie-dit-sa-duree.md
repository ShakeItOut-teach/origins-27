# ADR 0242 — Une quête de longue sortie dit sa durée

Date : 2026-12-28 · État : acceptée (demande et réponse du propriétaire des 27 et 28/12/2026) ; les
8 minutes de la chasse sont un choix de Claude, à confirmer.
Branche `quete-recolte-lointaine`, partie de `prochaine-version`.

Change en partie l'ADR 0219 : dans le monde 27, le grand pilleur n'a plus à sortir parmi les dix premiers.

## Contexte

Le propriétaire, le 27/12/2026, mot pour mot :

> « Dans les quêtes, ramener une récolte lointaine est imprécise et je n'arrive pas a la compléter »

La quête ne comptait que deux des six lieux proches de la cellule, les plus éloignés. Aucun gisement de
l'océan ne comptait, même à une heure de trajet, et rien ne le disait. Le défi « la proie lointaine »
suivait la même règle cachée. Claude a proposé d'accepter toute récolte de 10 minutes ou plus et de
corriger le défi de la même façon. Sa réponse, le 28/12/2026, après un rappel de cette proposition :

> « Faut l'indiquer alors »

## Décision

1. **La quête écrit la durée demandée** : « Ramenez une récolte d'au moins 10 minutes ». Le défi :
   « Gagnez une chasse d'au moins 8 minutes ».
2. **Seule la durée compte, du départ au retour** : tout gisement, tout lieu, toute proie. Une sortie
   rappelée ne compte pas, une chasse perdue non plus. C'est la durée que montre la fiche avant
   l'envoi, arrondie comme elle à la seconde du dessus.
3. **8 minutes pour la chasse** : la plus longue chasse proche dure 10 min 08 s, et 8 min 08 s pour qui a
   pris la branche aux trajets 20 % plus courts. À 10 minutes, ce joueur ne pourrait plus finir le défi
   avec ses proies proches. Les récoltes dans les lieux proches ne raccourcissent jamais : 10 minutes.
4. Les deux durées vivent dans `BALANCE.quests.longTripMinutes`. Le texte et la règle lisent le même chiffre.

La sauvegarde ne change pas. Le retour d'une sortie porte maintenant sa durée (`tripMs`).

## Mesure

Le grand pilleur, 23 mondes, avant puis après (`docs/equilibrage/journal.md`, 28/12/2026) : la quête est
finie 14 jours sur 260, puis 226 sur 261. Sa sortie des eaux reste au jour 24 en médiane. Les robots n'ont
gagné ce défi dans aucun des 86 jours où il était proposé, ni avant ni après : il n'est donc pas mesuré.

**Un contrôle était dépassé** : dans le monde 27, `human.test.ts` voulait le grand pilleur parmi les dix premiers sortis
des eaux ; il passe de la 5e à la 11e place. La question posée au propriétaire, le 28/12/2026 :

> « Est-ce que je retire le contrôle « parmi les 10 premiers » du grand pilleur dans ce seul monde, en le gardant dans
> les huit autres ? »

Sa réponse, mot pour mot :

> « Oui tu peux retirer »

La limite de dix quitte donc `human.test.ts`, et rien d'autre. Elle reste dans chacun des huit mondes de
`packages/bots/mondes/saison.ts`. **Ce que l'on perd** : si le grand pilleur recule encore dans le monde 27, aucun
contrôle ne le dira.

## Ce qu'on vérifie

- `packages/core/src/quests.test.ts` : la durée affichée compte, une seconde de moins non ; les deux
  quêtes restent faisables pour soixante places de naissance, avec les trajets de cette branche.
- `packages/client/src/ui/HeroTasks.test.ts` : la durée s'écrit, en français et en anglais.
- Au navigateur, à 320, 375 et 1280 px : une récolte de 10 minutes rentre, la quête passe à 1 / 1.
