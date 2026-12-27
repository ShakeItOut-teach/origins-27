# ADR 0085 — Les décisions du propriétaire : un écran qui ne fait pas chercher

Date : 2026-12-09 · État : acceptée (demandes du propriétaire du 09/12/2026) · changée en partie par
l'ADR 0128 (point 4 : les repères sont dans la barre du haut, à gauche de la bouée, et ce qu'ils
ouvrent se pose sous la barre ; la lecture « Sur ordinateur, la colonne d'icônes se pose à droite
de la colonne des onglets » ne vaut plus)

Changé en partie par l'ADR 0091 (10/12/2026) : au point 3, la barre des ressources vaut aussi dans
l'océan et laisse passer le doigt.

Changé en partie par l'ADR 0092 (11/12/2026) : au point 5, le cadre et son guide remplacent
l'anneau et la flèche, et la colonne des repères dit si le tuto cacherait l'élément.

Changé en partie par l'ADR 0102 (14/12/2026) : au point 4, l'attaque qui vient n'est plus dans
l'icône « Alertes », elle a sa bande sous les ressources.

Changé en partie par l'ADR 0219 (27/12/2026) : au point 1, sur un petit téléphone, la fiche de
l'évolution choisie n'est plus collée tant que les deux boutons d'accélérateur sont à l'écran.

## Contexte

Le 09/12/2026, en jouant sur son téléphone, le propriétaire a envoyé une capture de la
rubrique Gènes, puis une capture de la rubrique Évolutions. Sur la seconde, avant la première
évolution, on voyait d'abord : le bandeau d'un tuto, les quatre compteurs sur deux lignes, le
bandeau « Prochaine ouverture », le bandeau rouge du Léviathan, la rangée des rubriques et le
grand titre « Planche III, Évolutions de la cellule ». Le bouton d'une évolution et son coût
étaient sous l'arbre, plus bas que l'écran.

Avec la capture des Gènes, il a écrit, mot pour mot :

> « Je n'aime pas le fait de devoir défiler pour améliorer une branche ou une autre. Je dois
> pouvoir d'un coup d'œil voir mes évolutions et au second sans défiler voir le bouton
> améliorer ainsi que son coût. Généralisé cela à un maximum de point dans le jeu. Rapidité et
> fluidité dans les mouvements et les actions. Plus on perd du temps à chercher un bouton moins
> on reste sur le jeu »

Puis, avec la capture des Évolutions :

> « Les ressources doivent être en haut épinglées. Les informations rangées dans des logos sur
> le côté gauche par exemple. L'un des alertes. Un pour le tuto, un pour les events. Avec
> chacun un petit logo. Ça peut être des petits icônes »

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui. Les captures de ce qui est proposé lui ont été envoyées avant la mise en ligne
(`capture\ecran-compact\`, hors du dépôt).

## Décision

1. **Dans l'arbre des évolutions, des recherches militaires et des gènes, la fiche de la
   recherche choisie reste collée en bas de l'écran**, au-dessus des onglets
   (`ui/TreeDetail.css`). Son bouton et son coût se voient sans défiler, et l'arbre défile
   dessous. Elle prend au plus 40 % de la hauteur de l'écran.
2. **Le titre d’une page est plus petit sur un téléphone** : 22,5 px au lieu de 30 à 375 px de
   large. Il reste en capitales de Bodoni (charte).
3. **Les compteurs sont épinglés en haut de l'écran** (`ui/Counters.tsx`). C'est une barre de
   papier : l'icône de la ressource, le nombre, puis le gain par minute dessous. Les repères du
   haut (compte, jour, aide, langue) restent dans la première rangée de cette barre. La page
   défile dessous. Aux grands nombres, les compteurs passent à la ligne plutôt que d'être
   coupés : la barre grandit, et sa hauteur mesurée écarte la page d'autant
   (`game/useRoom.ts`).
4. **Les bandeaux deviennent trois icônes, dans une colonne à gauche, sous les compteurs**
   (`ui/ScreenNotes.tsx`, `ui/InfoRail.tsx`, `game/infoRail.ts`, `game/screenAlerts.ts`) :
   - **Alertes** : l'attaque qui vient, la crise, la zone anoxique, le Léviathan. L'icône est
     garance et porte le nombre d'alertes.
   - **Tuto en cours** : l'objectif du tuto, avec « Passer ». L'icône porte l'étape (« 1 / 3 »).
   - **Événements** : la prochaine ouverture du calendrier.

   Une icône n'existe que si elle a quelque chose à dire. Toucher une icône ouvre son contenu à
   sa droite, sans voile : le reste de l'écran reste jouable. Le contenu reprend celui des
   anciens bandeaux, avec les mêmes boutons. Un toucher ailleurs ou Échap le referme ; Échap
   rend le focus à l'icône.

5. **Le tuto s'ouvre de lui-même à chaque nouvel objectif**, pour que le joueur lise ce qu'il a
   à faire, sauf si le joueur lit déjà un autre repère : on ne le lui ferme jamais. Si son
   contenu cacherait l'élément que montre l'anneau, il ne s'ouvre pas de lui-même (il se
   referme) : l'anneau et la flèche montrent le geste, et l'icône porte l'étape. Ouvert d'un
   toucher, il reste ouvert même par-dessus l'élément : « Passer » est toujours à un toucher
   (ADR 0068 : « Toujours la possibilité de passer »). L'anneau et la flèche ne changent pas. Le tuto « La crise » montre d'abord l'icône
   « Alertes », puis le bouton de la crise qu'elle range.
6. **Rien n'est perdu pour le lecteur d'écran** (règle F-11) : chaque icône dit son nom et son
   nombre ou son étape (« Alertes : 2 », « Tuto en cours, geste 2 sur 3 ») ; une alerte qui
   arrive est annoncée, que l'icône soit ouverte ou non.
7. **On mesure** (sa demande du 25/11/2026 : « Le plus de stats le mieux c'est. ») : chaque
   icône ouverte d'un toucher est comptée comme un geste (règle C-17) : `railAlerts`,
   `railTuto` et `railEvents`.

## Ce que cela change dans les décisions d'avant

- **ADR 0062, point 6.** Il disait : « Les alertes (attaque, crise, Léviathan, zone anoxique)
  restent en bandeau sous les compteurs. » Elles sont maintenant dans l'icône « Alertes ».
- **ADR 0068.** Le bandeau d'objectif quitte le flux de la page pour l'icône « Tuto en cours ».
  Le reste ne change pas : l'anneau, la flèche, « À savoir », « Passer », l'aide derrière le
  « ? ». La cellule n'a plus besoin de rétrécir pendant un tuto, puisque rien ne la pousse
  vers le bas : le jeton `--tuto-band-room` est retiré.
- **La charte** (§ 6) : le compteur garde son nom en légende, sauf dans la barre épinglée où
  l'icône le dit ; un « Repère » s'ajoute aux composants. Les icônes et leurs marques sont des
  carrés aux coins de 2 px : seuls les médaillons sont ronds (§ 5).

## Lectures de notre part (proposition, pas de lui)

- « Généralisé cela à un maximum de point dans le jeu » : ce changement le fait pour les trois
  arbres et pour le haut de tous les écrans. Les autres écrans longs seront repris un par un,
  chacun montré avant d'être mis en ligne.
- Le nom de la ressource n'est plus écrit dans la barre épinglée, pour qu'elle tienne sur une
  ligne : il ne l'a pas demandé, c'est notre lecture de « en haut épinglées ».
- Sur ordinateur, la colonne d'icônes se pose à droite de la colonne des onglets.
