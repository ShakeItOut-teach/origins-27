# ADR 0058 — Les décisions du propriétaire : le préjudice repris, les réserves à l'annulation, le banni sans troupes

Date : 2026-12-03 · État : acceptée (réponses du propriétaire du 03/12/2026)

Mise à jour du 04/12/2026 : la question de la section 5 sur le préjudice d'une même IP seule,
jugée « Tricheur », a sa réponse (ADR 0061). Elle n'est plus ouverte, et la tâche R-142d peut
construire le bouton « Triche ».

Cet ADR remplace deux choses écrites avant lui :

- la décision de l'ADR 0054, section 3 (« dès sa dernière troupe détruite, les léviathans s'en
  vont ») : ils partent quand la dernière troupe est détruite **et** que tout le préjudice est
  repris (section 3 ci-dessous) ;
- le « Fait » de l'ADR 0057, section 3 (« les léviathans partent toujours avec la dernière
  troupe ») : pour la même raison.

## Contexte

L'ADR 0057 (section 3) décide qu'au bannissement les léviathans prennent aussi une part des
réserves à chaque frappe. Cette décision ouvrait des questions, que la spécification de la
lutte contre la triche (`docs/specs/2026-12-03-lutte-contre-la-triche-design.md`, partie 11)
gardait pour le propriétaire. Nous les lui avons posées le 03/12/2026, en cinq séries, avec
des choix à cliquer. Les questions citées ici sont celles qu'il a lues.

Cet ADR garde ses réponses mot pour mot, fautes comprises. Ce qui n'est pas entre guillemets
n'est pas de lui. Quand il a choisi un choix proposé, sa réponse est le texte de ce choix, entre
guillemets, suivi de ce que disait ce choix. Quand il a écrit sa propre réponse, elle est citée
telle quelle.

## 1. Les réserves à l'annulation

Question : « Triche : vous avez décidé que les léviathans du bannissement prennent aussi les
réserves. Quand vous annulez un bannissement, les réserves prises sont-elles rendues ? »
Réponse : « Même choix (Recommandé) », le choix qui disait : « Proposition, pas de vous : les
réserves suivent votre choix pour les troupes. « Rendre ses troupes » rend aussi les réserves ;
« Ne pas les rendre » ne rend ni l'un ni l'autre. »

- Décision : à l'annulation d'un bannissement, ce que les léviathans ont pris dans les réserves
  suit le choix fait pour les troupes (ADR 0042, section 4) : rendu avec elles, ou pas du tout.

## 2. Le banni qui n'a plus de troupes

Question : « Triche : un tricheur averti peut se vider de ses troupes pour que les léviathans
repartent tout de suite sans rien prendre. Que font les léviathans s'il n'a plus aucune troupe
au bannissement ? » Les deux choix proposés étaient « Au moins une frappe (Recommandé) » et
« Ils partent aussitôt ». Il n'a pris ni l'un ni l'autre. Il a écrit : « attaques en boucle
jusqu'a ce qu'il soit attaqué même s'il se déplace. C'est cheaté il doit perdre ».

- Décision : se vider de ses troupes ne fait pas partir les léviathans. Ils attaquent en
  boucle, même s'il se déplace.

## 3. Le préjudice, repris même s'il est protégé

Question : « Triche : vous avez écrit que les léviathans attaquent un banni sans troupes « en
boucle jusqu'a ce qu'il soit attaqué ». S'il n'a aussi plus aucune réserve, une frappe ne trouve
rien à prendre. Cette frappe compte-t-elle comme « attaqué » ? » Les deux choix proposés étaient
« Une frappe suffit (Recommandé) » et « Ils restent ». Il n'a pris ni l'un ni l'autre. Il a
écrit : « il vole autant de rss que le préjudice cause pour ré équilibrer la balance de la
triche. Donc meme ce qui est protégé ça le vole. Et s'il faut ré attaquer plus tard il ré
apparait là ou il est et le ré attaque. »

Puis deux questions sur ces mots.

Question : « Triche : vous avez écrit que les léviathans volent « autant de rss que le préjudice
cause ». Le préjudice, c'est quoi ? » Réponse : « Butin arrangé (Recommandé) », le choix qui
disait : « Proposition, pas de vous : tout ce que le tricheur a pris par les pillages arrangés
qui ont fait le signalement. »

Question : « Triche : les léviathans reprennent le préjudice, même ce qui est protégé, et
reviennent plus tard s'il manque quelque chose. Prennent-ils en plus une part des réserves à
chaque frappe ? » Réponse : « Préjudice + une part », le choix qui disait : « Ils reprennent le
préjudice et prennent en plus une part des réserves à chaque frappe, comme une amende. »

- Décision : le préjudice est le butin des pillages arrangés qui ont fait le signalement. Les
  léviathans le reprennent en entier. Proposition, pas de lui : ressource par ressource.
- Décision : ils le prennent « meme ce qui est protégé » : ni le plafond de pillage de la
  semaine, ni la part des protéines qu'un pillage laisse, ni un bouclier, ni le mode absent, ni
  la nuit ne retiennent leur frappe (section 4, confirmé).
- Décision : en plus, ils prennent une part des réserves à chaque frappe, « comme une amende »
  (ADR 0057, section 3). Cette part est une donnée d'équilibrage, à proposer par `equilibrage`.
- Décision : s'il manque encore du préjudice, ils reviennent plus tard, là où est sa cellule, et
  frappent de nouveau.
- Décision : ils partent pour de bon quand les deux sont faits (section 4, confirmé) : la
  dernière troupe est détruite, et tout le préjudice est repris. Cela remplace la décision de
  l'ADR 0054, section 3. Un banni
  sans troupes ne les fait donc partir qu'une fois le préjudice repris (section 2).
- Un banni a toujours un préjudice à rendre (section 5) : la boucle finit quand il est repris.

## 4. Trois confirmations

Question : « Triche : quand vous annulez un bannissement en rendant tout, le joueur peut avoir
sa réserve déjà pleine. Reçoit-il quand même tout ce qui lui est rendu, au-delà de la
capacité ? » Réponse : « Oui, tout (Recommandé) », le choix qui disait : « Proposition, pas de
vous : rien ne se perd pour un joueur graciaé ; ce qui dépasse la capacité lui est rendu quand
même. » (« graciaé » est une faute de notre texte, pour « gracié ».)

- Décision : à l'annulation, ce qui est rendu l'est en entier, même au-delà de la capacité de
  la réserve.

Question : « Triche : vous avez écrit « meme ce qui est protégé ça le vole ». Nous le lisons
ainsi : ni le plafond de pillage de la semaine, ni la part des protéines qu'un pillage laisse,
ni bouclier, mode absent ou nuit ne retiennent les léviathans. Est-ce bien ça ? » Réponse :
« Oui (Recommandé) », le choix qui disait : « Rien de ce qui protège d'un pillage ne protège des
léviathans. »

Question : « Triche : les léviathans partent pour de bon quand la dernière troupe est détruite
ET tout le butin arrangé repris, et pas avant. Est-ce bien ça ? » Réponse : « Oui
(Recommandé) », le choix qui disait : « Les deux sont faits, ils partent ; il manque l'un, ils
reviennent là où est sa cellule. »

- Décision : ces deux lectures de la section 3 sont confirmées par lui.

## 5. Rien à rendre, rien de triché

Question : « Triche : un tricheur peut ne rien devoir. Par exemple, ses pillages arrangés n'ont
rien rapporté, ou vous l'avez jugé « Tricheur » sur une même IP sans pillage. S'il est banni
sans troupes et sans rien à rendre, que font les léviathans ? » Les deux choix proposés étaient
« Au moins une frappe (Recommandé) » et « Ils partent aussitôt ». Il n'a pris ni l'un ni
l'autre. Il a écrit : « S'il ne doit rien, c'est qu'il n'a pas triché. »

- Décision : un compte qui ne doit rien n'a pas triché. Il n'a donc ni avertissement, ni
  bannissement, ni léviathans.
- Lecture, pas de lui : un pillage arrangé ne compte que s'il a rapporté quelque chose ; un
  pillage gagné mais vide ne compte pas (spécification, partie 5.2). Le bouton « Tricheur »
  n'est proposé que pour un compte qui a un préjudice. Un banni a donc toujours un préjudice à
  rendre, et la boucle des léviathans finit quand il est repris.

La même série posait une seconde question : « Triche : vous jugez « Tricheur » un compte signalé
pour la même IP, sans pillage arrangé vu par le jeu. Quel est son préjudice, que les léviathans
reprennent ? » Il n'y a pas répondu. Elle reste ouverte (spécification, partie 11), et se
pose de nouveau avant de construire le bouton « Triche », qui appartient à la tâche R-142d
(spécification, partie 13). D'ici là, la tâche R-142c ne construit que « Pas de triche » :
aucun signalement ne peut être jugé.

## Conséquences

- La partie 11 de la spécification ne garde qu'une question : le préjudice d'une même IP
  seule, jugée « Tricheur » (section 5).
- L'ADR 0054 (section 3) et l'ADR 0057 (section 3) reçoivent une note qui renvoie ici.
- Le moteur garde aujourd'hui des réserves au plus à leur capacité (propriété vérifiée par
  `packages/core/src/engine.test.ts`). Rendre au-delà, à un joueur gracié (section 4), demande
  que R-142e écrive cette exception dans la propriété, en citant cet ADR : ce n'est pas un
  contrôle affaibli (règle `C-02`).
- Le bannissement (tâche R-142e) écrit dans la sanction :
  - le préjudice qui reste à reprendre ;
  - le cumul de ce que les léviathans ont pris (préjudice et amende) ;
  - les troupes d'avant le bannissement.
    À l'annulation, ce cumul et ces troupes sont rendus, ou pas, selon le même choix ; rendus,
    ils le sont en entier, même au-delà de la capacité (section 4).
- Le rattrapage d'une longue absence se calcule sans parcourir chaque frappe (règle `B-22`) :
  - tant qu'il reste des troupes, les frappes sont au plus une vingtaine ;
  - ensuite, chaque retour reprend ce que la cellule a produit, jusqu'au bout du préjudice.
    Un test du moteur le montre.
