# ADR 0294 — Un essai qui attend l'écran, et pas d'appui long pendant le guide

Date : 2027-01-02 · État : décidé par Claude, à la demande du propriétaire de réparer l'essai
instable du guide. Complète les ADR 0277 et 0283. Aucune exigence des parties ne baisse.

Fichiers de la barrière touchés : `scripts/parties/guide.cjs`, `joueur.cjs`, `parties.cjs` et
`petite-cellule.cjs`.

## Contexte

L'essai « suivre le guide à quatre tailles d'écran » échouait une fois sur huit sur une machine au
calme, et cinq fois sur cinq avec un processeur ralenti quatre fois. Le journal de la page, croisé
avec celui du robot, a montré quatre causes dans l'essai et une dans le jeu.

1. **Le robot touchait un écran qu'il n'avait pas lu.** Il lisait une étape, cherchait où toucher,
   puis touchait ; entre les deux, l'étape avait changé. D'où « étapes jamais vues : names ».
2. **Il lisait un écran à moitié changé.** Le guide pose son cadre tout de suite, et React écrit la
   phrase juste après. Lue entre les deux, l'ancienne phrase comptait comme un bilan de plus.
3. **Le temps du jeu courait sans lui.** Une attente de quelques secondes pouvait finir avant qu'il
   la lise : « 2 attentes au lieu de 3 ».
4. **Il croyait caché par la petite cellule ce que la carte cachait déjà** : sur ordinateur, la
   cellule en petit reste sous la carte. Cela dépendait de la place du lieu, tirée au hasard.
5. **Dans le jeu, un appui long bloquait le guide.** L'organite entouré se soulevait, « Touchez
   l'endroit où le poser » couvrait la lame, et le guide refusait ce toucher. Le noyau ouvrait son
   menu de la même façon.

## Décision

- Le robot lit l'écran dans une tâche de priorité `background` : elle passe une fois finis les
  rendus en attente. `requestIdleCallback` ne se déclenche jamais dans ces onglets pilotés.
- Juste avant de toucher, il relit l'écran : si l'étape, la phrase, le cadre ou le héros a changé,
  il ne touche pas et recommence sa lecture.
- L'horloge de l'essai s'arrête aux étapes d'une sortie (`send`, `marches`, `harvest`, `hunt`,
  `raid`) et ne repart que lorsque l'astuce de l'attente est lue et contrôlée.
- Ce qui est dans la cellule en petit ne compte pas comme caché quand la carte est posée dessus,
  vérifié par ce qu'on toucherait en son milieu. Visible, il compte toujours.
- **Pendant le guide, aucun organite ne se soulève et le noyau n'ouvre pas son menu**, ni par appui
  long, ni par clic droit, ni au clavier. Les deux reviennent dès que le guide est fini ou quitté.

## Ce qu'on risque

- L'essai ne voit plus ce qui arriverait si une sortie finissait avant que le joueur ait vu
  l'attente. Le jeu garde alors son étape suivante : rien ne bloque.
- Un joueur ne peut pas ranger sa lame avant la fin du guide.
