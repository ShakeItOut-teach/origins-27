# ADR 0038 — Les décisions du propriétaire : l'arbre de l'alliance

Date : 2026-12-02 · État : acceptée (réponses du propriétaire du 02/12/2026)

## Contexte

La spécification de l'arbre de l'alliance (`docs/specs/2026-12-01-arbre-d-alliance-design.md`,
tâche R-140) prévoit 8 questions au propriétaire, dans sa partie 11. Notre message du
02/12/2026 les lui a posées, plus courtes que dans la spécification. Il a répondu à 7 d'entre
elles, en citant chaque question de ce message. Les questions citées ici sont celles de ce
message. Cet ADR reprend ses réponses dans l'ordre où il les a données.

Il n'a pas répondu à la question 6 de la spécification (le don), posée ainsi dans notre
message : « Un don coûte du sucre et des briques, plus cher quand la cellule grandit, et
rapporte toujours autant. Ou bien le joueur choisit-il lui-même quoi donner et combien ? ».
Elle reste ouverte.

Complété par l'ADR 0201 (25/12/2026) : « Dons généreux » et « Entraide vive » s'ouvrent dès le début (« 42 oui »), sans
attendre le niveau 25 de l'alliance.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. Les noms

Question : « Les noms « L'arbre de l'alliance », « Symbiose » et « recherche conseillée » (à la
place de « recommandée ») vous vont-ils ? » Réponse : « oui »

- Décision : l'espace s'appelle « L'arbre de l'alliance », la quatrième branche « Symbiose »,
  et la recherche choisie par l'alliance « la recherche conseillée ». Le mot « recommandée »
  disparaît de l'écran.

## 2. Le nombre de places

Question : « Banc élargi monte jusqu'à 30 joueurs. Le jeu continue d'en placer seul 20 au plus
par alliance ; les 10 places de plus sont pour ceux qui choisissent d'y entrer. Ça vous va ? »
Réponse : « on pourrait fixer à 50 max non ? »

- Lecture, à confirmer : une alliance compte au plus 50 espèces humaines, et non 30. Banc
  élargi monte jusqu'à 50. Sa réponse a la forme d'une question : elle reste à confirmer.
- Ouvert : sa réponse ne dit rien du placement automatique. Le jeu continue-t-il de placer
  seul 20 joueurs au plus par alliance, les autres places étant pour ceux qui choisissent
  d'entrer ?
- Fait : avec 10 alliances (section 3), 10 × 50 = 500, autant que les places d'un monde
  (ADR 0018, D2 ; ADR 0022). Chaque joueur d'un monde plein aurait une place dans une
  alliance.

## 3. Le nombre d'alliances

Question : « Une alliance pleine doit-elle refuser les nouveaux ? Et si les six alliances d'un
monde sont pleines (180 places pour 500 joueurs), que fait le joueur suivant ? » Réponse :
« Il peut y avoir 10 alliances du coup »

- Lecture, à confirmer : un monde a 10 alliances, et non 6. « Il peut y avoir » est une
  première réponse, à confirmer.
- Lecture, à confirmer : une alliance pleine refuse les nouveaux ; le joueur suivant entre dans
  une autre alliance, qui a de la place. Sa réponse ne le dit pas en toutes lettres.
- Ouvert : les 10 alliances existent-elles dès l'ouverture du monde, ou les 4 dernières
  s'ouvrent-elles quand les premières sont pleines ?
- Fait : aujourd'hui, un monde a six bannières (`BANNER_IDS` dans `packages/data/src/ids.ts`).
  Chacune tient un sixième de l'océan (`sextant` dans `packages/core/src/banners.ts`) et a son
  nom (`banner.*.name` dans `packages/data/src/i18n/fr/alliance.ts`). Passer à 10 change le
  partage de l'océan et demande 4 noms nouveaux. Les 500 organismes simulés se répartissent
  alors en 10 bannières, environ 50 chacune, au lieu d'environ 83.

## 4. Qui choisit la recherche conseillée

Question : « Qui choisit la recherche conseillée : le chef seul, ou le chef et ses vice-chefs ? »
Réponse : « tous les chefs oui »

- Décision : « tous les chefs » choisissent la recherche conseillée.
- Lecture, à confirmer : « tous les chefs », ce sont le chef et ses vice-chefs (ADR 0037,
  section 6).
- Fait : aujourd'hui, un Officier (600 points de contribution, `officerPoints` dans
  `packages/data/src/balance.ts`) choisit la technologie recommandée. Les rangs d'alliance et
  leurs pouvoirs restent à proposer (ADR 0037, section 2).

## 5. Les durées

Question : « Les durées de maturation vous vont-elles, ou un niveau doit-il compter tout de
suite ? » Réponse : « Je pense çabien »

- Décision : les maturations de la spécification sont gardées : aucune au niveau 1, puis 1 h,
  4 h, 12 h et 24 h au niveau 5.

## 6. Les recherches de la Symbiose

Question : « Les 4 recherches de la Symbiose (plus de membres, plus de dons par jour, une aide
plus forte sur les chantiers, plus de crédits) : en ajouter ou en changer une ? » Réponse :
« c'est bon »

- Décision : la Symbiose garde ses quatre recherches : Banc élargi, Dons généreux, Entraide vive
  et Bourse du banc.

## 7. Le rythme

Question : « Le rythme (seul : fini le dernier jour ; à 20 : vers le jour 15) vous
convient-il ? » Réponse : « Sans alliance pendant 10 jours c'est déjà beaucoup »

- Lecture, à confirmer : il trouve que les alliances arrivent trop tard dans la saison, et
  voudrait qu'elles s'ouvrent plus tôt.
- Ouvert : à quel jour les alliances doivent-elles s'ouvrir ?
- Ouvert : sa réponse ne dit pas si le rythme de l'arbre lui convient. Il sera rechiffré, puis
  reposé, une fois le jour d'ouverture des alliances choisi, et le nombre de places et le nombre
  d'alliances confirmés.
- Fait : les alliances s'ouvrent au palier 9, au jour 9 au plus tôt (`minDay` dans
  `packages/data/src/unlocks.ts`) : le joueur passe donc 8 jours pleins sans alliance. Le
  jour 9 vient de la conception du palier 9 (`docs/specs/2026-11-24-palier-9-design.md`,
  « Palier 9 (jour 9) »), demandée par le propriétaire (« passe au palier 9 ») ; ses chiffres
  sont proposés par l'agent. Le calendrier du 24/11/2026
  (`docs/specs/2026-11-24-calendrier-organites-evolutions-design.md`) pose le principe : à
  partir du palier 6, les mécaniques s'ouvrent à date fixe. Ouvrir les alliances plus tôt change
  la table de déblocage (règle n° 1), et le rythme de l'arbre, calculé du jour 9 au jour 27.

## Ce qui reste à préciser pour R-140

1. 50 places au plus par alliance : c'est bien votre choix ? Le jeu continue-t-il de placer
   seul 20 joueurs au plus par alliance ?
2. 10 alliances par monde, au lieu de 6 : c'est bien votre choix ?
3. Si oui : sont-elles là dès l'ouverture du monde, ou les 4 dernières s'ouvrent-elles quand
   les premières sont pleines ? Une alliance pleine refuse-t-elle les nouveaux ?
4. « Sans alliance pendant 10 jours c'est déjà beaucoup » : aujourd'hui, les alliances
   s'ouvrent au jour 9. Voulez-vous qu'elles s'ouvrent plus tôt ? Quel jour ?
5. « tous les chefs », ce sont le chef et ses vice-chefs ?
6. Le don : un prix en sucre et en briques qui suit le palier, ou bien le joueur choisit
   lui-même quoi donner, et combien ?

Le rythme de l'arbre (question 7 de la spécification) sera reposé, rechiffré, après les réponses
aux points 1, 2 et 4.

## Conséquences

- Les noms de la spécification sont gardés ; « recommandée » devient « conseillée » à l'écran.
- Les maturations et les quatre recherches de la Symbiose sont gardées.
- Le chef et les vice-chefs (lecture) choisiront la recherche conseillée : ce pouvoir entrera
  dans la proposition des rangs d'alliance (ADR 0037, section 2).
- Si les lectures des sections 2 et 3 sont confirmées : 10 alliances de 50 places au plus par
  monde. Il faudra revoir le partage de l'océan entre bannières, écrire 4 noms nouveaux, et
  rechiffrer avec `equilibrage` le rythme de l'arbre (plus d'humains par alliance, moins de
  membres simulés), Banc élargi (+6 places par niveau pour aller de 20 à 50), et le
  recrutement d'office.
- Si les alliances s'ouvrent plus tôt (section 7), la table de déblocage et le rythme de
  l'arbre changent : à trancher avant de construire.
- Rien n'est construit avant ses réponses aux points ouverts.
