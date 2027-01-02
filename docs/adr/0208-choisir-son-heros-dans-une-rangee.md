# ADR 0208 — Choisir son héros dans une rangée, là où on en a besoin

Date : 2026-12-26 · État : acceptée pour ce que le propriétaire a demandé et tranché (cité plus bas) ;
ce qui est marqué « Choix de Claude, à confirmer » attend sa réponse. Branche `heros-choix`, empilée sur
`heros-ressources` (ADR 0207). Change l'ADR 0174 (la ligne « … mène le groupe » de la fiche d'envoi) et
l'ADR 0161 (« déjà en route » s'y lisait). Garde les règles des places (ADR 0135) et du héros en chemin
(ADR 0161).
Remplacé en partie par l'ADR 0280 (01/01/2027) : au Symbiosome, des marches remplacent les deux places ; la
rangée du défenseur passe à la page de la Paroi.

## Contexte

Le 25/12/2026, le propriétaire a écrit, mot pour mot :

> « Je pense que le choix du héros offensif devrait être plus facile à faire. On devrait aussi voir les
> ressources des héros qui apparaissent en plus des autres ressources sans rien décaler ni rien casser
> pour savoir quand on peut évoluer nos héros et nos étoiles de héros »

Mesuré sur la version d'avant : 9 touchers pour changer de héros depuis l'envoi, 4 depuis la cellule. La
ligne du héros, dans l'envoi, ne se touchait pas. Des planches lui ont été montrées
(`capture/maquettes-heros-choix/planche-choix.jpg`, hors git). Sa réponse : « Oui aux conseils 62 a 68 ».

- **62 A, la rangée** : dans l'envoi, tous les héros en médaillons, le plus fort d'abord, avec ce que
  chacun ajoute ; un toucher, il mène. La même rangée sous chaque place du Symbiosome. Un héros parti est
  éteint avec le temps avant son retour ; un héros en défense porte une petite tour. Le choix des troupes
  reste intact, rien ne bouge.
- **64** : si le héros offensif est déjà parti, le jeu n'en met pas un autre tout seul.
- **65** : prendre à l'attaque le héros qui défend laisse la défense vide, comme avant.

## Décision

1. **Les prétendants d'une place sont une règle du moteur** (`contenders`) : les héros possédés que la
   place accepte, avec ce que la place donnerait avec chacun, plafonds, recherches et Symbiosome compris. Un
   essai passe l'ordre pour chacun et compare : la rangée annonce ce que la place donne ensuite.
2. **L'ordre** : le plus fort d'abord, au centième ; à égalité, la force propre du héros. Un héros de
   mouvement raccourcit les trajets, il ne frappe pas plus fort : il passe après les autres, avec l'icône du
   trajet. Un héros parti garde son rang. Choix de Claude, à confirmer.
3. **Un toucher envoie `assignHero`**, l'ordre qui existait déjà. Rien n'est ajouté au serveur, ni à la
   sauvegarde. Le choix vaut donc aussi pour les départs suivants, et se voit au Symbiosome. Toucher celui
   qui mène déjà ne fait rien ; pour partir sans héros, on le retire dans le réglage de la marche 1 ; à la Paroi, un
   toucher sur le défenseur en place le retire (ADR 0280).
   Choix de Claude, à confirmer.
4. **Les troupes choisies ne changent pas** quand le héros change. La prévision, elle, se refait avec lui ;
   si « Juste assez » était choisi, le bouton s'éteint quand ce n'est plus le compte juste, et un toucher
   le refait. La règle « contre un joueur, seulement s'il est espionné » ne change pas.
5. **Le héros parti** est éteint, ne se touche pas, et son temps avant le retour prend la place de sa force.
   Aucun n'est mis à sa place : l'armée part sans héros tant qu'on n'en choisit pas un.
6. **Les petites marques** disent où est un héros : une tour s'il garde la cellule, des épées s'il mène
   l'attaque (sous la place défensive), une flèche de retour s'il est parti. Le « ? » les nomme, et dit que
   le prendre ici laisse son autre place vide.
7. **Au Symbiosome**, la rangée est sous chaque place. La force ne s'y lit qu'une fois, sous la place.
   Quand le seul prétendant tient déjà la place, il n'y a rien à choisir : pas de rangée, et la force reste
   dans la place. Une place libre dit « Place libre », et la rangée remplace son bouton « Choisir », qui
   menait à la collection. Choix de Claude, à confirmer.
8. **Un héros pas encore trouvé n'est pas dans la rangée** : il n'ajoute rien et ne se choisit pas. Il reste
   flouté sous son cadenas dans la collection. Choix de Claude, à confirmer.
9. **Au doigt**, la rangée glisse de côté : celui qui mène s'y montre en entier, et un médaillon coupé au bord
   dit qu'il y en a d'autres. À la souris, elle passe à la ligne : tous se voient, sans barre à tirer, et les lignes des deux places restent en face.
10. **Sur la carte, choisir le héros laisse la fiche ouverte.** Tout ordre accepté la fermait ; l'essai du
    navigateur l'a montré. Seul le départ la ferme.

## La mesure (C-17)

`heroPicked` : un héros choisi dans l'envoi ; `heroPlaced` : un héros choisi sous une place. Comparées au
nombre de départs, elles disent si le choix sert.

## Conséquences

- Les phrases « mène le groupe » et « déjà en route » disparaissent. « … mène déjà un autre groupe : celui-ci
  part sans son bonus. » reste dite aux lecteurs d'écran.
- Charte complétée : la rangée des héros (partie 7), G-07 (celui qui tient la place), G-05 (le médaillon de 40 px à l'envoi et au
  Symbiosome, la marque de 14 px dans son rond de 20).
- Rien de plus au premier chargement : la rangée vient avec les fiches d'envoi et le Symbiosome.
- Essai rejouable : `node scripts/essais/heros-choix.cjs <adresse> <dossier> fr|en`.
