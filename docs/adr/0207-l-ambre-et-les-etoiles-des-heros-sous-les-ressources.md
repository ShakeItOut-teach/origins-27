# ADR 0207 — L'ambre et les étoiles des héros, sous les ressources

Date : 2026-12-26 · État : acceptée pour ce que le propriétaire a demandé et tranché (cité plus bas) ;
ce qui est marqué « Choix de Claude, à confirmer » attend sa réponse. Branche `heros-ressources`, partie
de `prochaine-version`. Complète l'ADR 0098 (les pastilles de ressource), l'ADR 0173 (les étoiles) et
l'ADR 0177 (le point or se pose sur ce qu'il faut toucher). Change l'ADR 0146 (l'apport d'un héros dans
un rapport gagne ses centièmes), l'ADR 0145 (`heroSlotBonusIn` rend `{ stat, hundredths }`, sans
`counted`) et l'affichage des forces d'un héros (ADR 0139, ADR 0173).

## Contexte

Le 25/12/2026, le propriétaire a écrit, mot pour mot :

> « Je pense que le choix du héros offensif devrait être plus facile à faire. On devrait aussi voir les
> ressources des héros qui apparaissent en plus des autres ressources sans rien décaler ni rien casser
> pour savoir quand on peut évoluer nos héros et nos étoiles de héros »

Des planches lui ont été montrées (`capture/maquettes-heros-choix/planche-ressources.jpg`, hors git),
avec sept conseils numérotés. Sa réponse : « Oui aux conseils 62 a 68 ». Cet ADR tient les conseils 63 et
66 ; le choix du héros (62, 64, 65) est l'ADR 0208.

- **63 A, la languette** : sous la barre des ressources, sur toutes les pages, l'ambre et le nombre
  d'étoiles vraiment payables ensemble ; sinon le héros le plus proche et ses essences (« 7/10 »). À
  l'ordinateur, une pastille au bout de la rangée. Au toucher, la liste des héros, leurs essences et
  l'ambre. Un point or mène ensuite du Symbiosome au héros, puis au bouton « Ajouter une étoile ». Sur
  téléphone, « Abysses » à droite du nom de l'espèce s'efface. Rien d'autre ne se décale.
- **66** : les forces des héros s'affichent avec une décimale partout (+10,8 %).

## Décision

### Les règles, dans le moteur

1. **Le nombre d'étoiles payables ensemble** (`payableStars`). Chaque étoile possible de chaque héros a
   son prix en ambre ; on compte les moins chères d'abord, tant que l'ambre suffit. Un héros qui a de
   quoi en prendre deux compte pour deux. C'est le plus grand nombre possible : un test le compare à
   toutes les suites d'achats. Deux héros prêts, mais l'ambre d'un seul : « 1 ».
2. **Le plus proche** (`starsInOrder`). Pour chaque héros possédé, la part réunie des essences plus la
   part réunie de l'ambre ; la plus grande somme gagne, l'étoile la moins chère départage. Un héros prêt
   a donc toujours le plus haut score. Un héros à toutes ses étoiles n'y est jamais.
   Choix de Claude, à confirmer : compter les deux ressources à égalité.
3. **La force d'une place se donne en centièmes de pour cent** (`heroSlotBonusIn`), plafonds compris,
   comme le combat la compte déjà. L'ancien couple « entier et entier compté » disparaît : une seule
   vérité.

### Ce que l'écran montre

4. **La languette** (`ui/HeroPurse.tsx`) pend sous le filet de l'en-tête, à droite, au téléphone et à la
   tablette. À partir de 1100 px, la même devient une pastille au bout de la rangée : elle occupe une
   largeur nulle dans la rangée, les autres pastilles ne bougent pas d'un pixel.
5. **Elle n'existe qu'au palier des étoiles** (`heroGrowth`), et seulement s'il y a de l'ambre ou une
   étoile à gagner. Tant que son code n'est pas arrivé, sa place reste vide, sans message. S'il ne vient
   pas, un petit bouton « Réessayer » prend sa place, puis « Recharger » après deux échecs ; si son affichage
   s'arrête, « Recharger » tout de suite, jamais le grand écran de panne dans l'en-tête (F-05).
6. **Essences réunies, ambre trop courte** : c'est l'ambre qui s'écrit « 64/120 », et le médaillon reste
   seul. On voit ce qui manque, jamais « 10/10 » sans rien pouvoir faire.
   Choix de Claude, à confirmer.
7. **La liste** (`ui/HeroPurseSheets.tsx`) : l'ambre en haut, puis les héros possédés, du plus proche au
   plus lointain, avec leurs étoiles et les deux jauges ; ceux qui ont toutes leurs étoiles ferment la
   liste. Un héros touché remplace la liste par sa fiche : jamais deux fenêtres (G-18). Fermer la fiche
   rend le jeu, pas la liste. Choix de Claude, à confirmer. Un « ? », au bout de la ligne de l'ambre, nomme
   les icônes de la liste (G-60).
8. **Le point or** : sur le Symbiosome et l'onglet Cellule, avec les coffres ; à la place du héros prêt ;
   sur la porte de la collection seulement si un héros prêt n'a pas de place ; sur sa carte ; sur
   « Ajouter une étoile » quand il est allumé. Il reste tant qu'une étoile est payable : le toucher qui
   l'éteint est celui qui ajoute l'étoile.
9. **« Abysses » s'efface sur la lame**, à droite du nom de l'espèce, jusqu'à 1099 px, quand la languette
   est là. La zone reste écrite en haut à gauche de l'en-tête. Un nom d'espèce trop long finit par des
   points de suspension avant la languette, dont la largeur est mesurée.
10. **L'astuce « Gardez le doigt… »** et la phrase de la pose se posent sous la languette, sur une seule
    ligne, entre elle et la lame : elles ne couvrent aucun organite, même à 320 px. L'astuce est donc plus
    courte, dans les deux langues : elle nomme les deux gestes (un organite, le noyau), sans dire ce que
    chacun fait. Le nom de l'espèce se cache pendant qu'elles sont là, comme avant (elles le couvraient).
    Choix de Claude, à confirmer.
11. **Sur la carte**, et sur une page à icônes de bord sans rangée d'onglets (l'Alliance), la languette se
    décale de 68 px à gauche, à côté du bouton rond. Sur la carte seulement, l'en-tête passe devant l'eau.
12. **Le toucher** : 48 px de haut. Il déborde vers le haut, derrière les pastilles de ressource, qui
    gardent leur toucher ; sur la carte, sur l'Alliance et pendant l'alerte d'attaque, vers le bas. La
    bande de l'attaque garde son toucher entier.
13. **La bulle d'un repère, les fiches et les cartes du tuto** passent devant la languette.

### Une décimale partout

14. La place, la fiche, le gain d'une étoile, la maison des héros, la carte d'envoi et les rapports
    écrivent la force au dixième, coupé et non arrondi : jamais plus que ce que le moteur donne.
    Choix de Claude, à confirmer : « +4,0 % » garde son zéro, pour que les nombres s'alignent.
15. **Les bonus propres** (« Butin +10 % ») sont des nombres entiers dans les données : ils restent
    entiers. Ce ne sont pas des forces.
16. **Un rapport d'avant garde son entier** : ses centièmes ne sont pas connus, on ne les invente pas.

## La sauvegarde (B-20, C-16)

`hundredths`, facultatif, dans le héros d'un camp et d'une sortie en route, à côté de `percent`, comme la
ligne du bonus d'attaque le fait depuis l'ADR 0173. Un ancien rapport se relit tel quel ; une valeur non
entière est refusée. La forme change, donc la version de sauvegarde passe à 43, après la 42 du
Spliceosome (ADR 0197) ; un exemple figé, `SAVE_V43`, la garde. Une partie d'avant (36, 40, 41 ou 42) se
relit telle quelle, sans centième inventé. Un site resté ouvert pendant la mise en ligne s'arrête et propose
de recharger (R-06). Aucune table, aucune migration.

## La mesure (C-17)

`heroPurse` : la liste ouverte depuis la languette. Comparée à `heroStarred`, elle dit si voir l'ambre
fait ajouter plus d'étoiles. `legendPurse` : le « ? » de cette liste ouvert.

## Conséquences

- Au premier chargement, seules les deux règles et l'adresse de la languette s'ajoutent ; la languette, la
  liste et leurs styles viennent à la demande.
- Charte complétée : partie 7 (l'en-tête, la languette, la lame) et G-06 (la décimale d'une force).
- Essai rejouable : `node scripts/essais/heros-ressources.cjs <adresse> <dossier> fr|en`.
