# ADR 0046 — Les décisions du propriétaire : postuler, créer une alliance, 10 alliances

Date : 2026-12-02 · État : acceptée (réponses du propriétaire du 02/12/2026)

## Contexte

L'ADR 0041 laissait quatre points ouverts (« Ce qui reste à préciser pour R-140 »). Notre
message du 02/12/2026 les lui a posés, avec des mots un peu différents de ceux de l'ADR ; les
questions citées ici sont celles de ce message. Il a répondu aux quatre, en citant chaque
question ; il a coupé la troisième en deux et répondu à chaque morceau.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. Dix alliances, à l'essai

Question : « Je comprends que chaque alliance compte 50 membres, joueurs et bots mélangés. Un
monde a donc toujours 10 alliances : celles des joueurs, complétées par des bots, puis des
alliances de bots seulement. Avec 30 joueurs, cela donnerait deux alliances de 15 joueurs et
35 bots, et huit alliances de 50 bots. C'est bien ça ? » Réponse : « Oui on peut tester comme
cela et voir comment ça se rempli. Si le jeu prend de l'ampleur, rappelle moi qu'on revoit
cette règle. Genre 5000 joueurs. »

- Décision : on essaie cette règle : chaque alliance compte 50 organismes, joueurs et bots
  mêlés ; un monde a 10 alliances ; celles des joueurs sont comptées au prorata, deux au moins,
  et des bots les complètent ; les autres ne comptent que des bots. La première lecture de
  l'ADR 0041 (section 3), sur les 10 alliances de 50, est confirmée, pour un essai ; la seconde
  (un joueur qui part garde sa place) ne lui a pas été posée et reste à confirmer.
- Décision : on regarde comment les alliances se remplissent (mesures, spécification, partie 12).
- Décision : si le jeu grandit, vers 5 000 joueurs, on revoit cette règle ; il faut le lui
  rappeler à ce moment-là.
- Fait : un monde a 500 places, et le joueur n° 501 d'une saison ouvre un autre monde
  (ADR 0022). 5 000 joueurs feraient donc 10 mondes, chacun avec ses alliances.

## 2. Créer une alliance

Question : « « on reste à 9 » : le nombre d'alliances est fixé au jour 9, et aucune alliance ne
s'ouvre ensuite. C'est bien ça ? » Réponse : « On peut laisser des membres en créer si. Mais
ça reste leur choix. »

- Décision : on peut laisser « des membres » créer une alliance ; c'est leur choix.
- Lecture, à confirmer : le jeu lui-même n'ouvre plus d'alliance après le jour 9 ; seuls des
  joueurs peuvent en créer une de plus.
- Sa phrase s'arrête sur « si » : nous ne devinons pas la suite.
- Ouvert : qui peut créer une alliance, à partir de quand, et à quel prix ? Une alliance créée
  par des joueurs a-t-elle aussi des bots pour la compléter jusqu'à 50, ou seulement ses
  joueurs ? Ferait-elle une onzième alliance dans un monde qui en a 10, ou prendrait-elle la place
  d'une alliance de bots ?

## 3. Le nouveau joueur, après le jour 9

Question : « Après le jour 9, toutes les alliances de joueurs peuvent avoir 50 joueurs. Où va
alors un nouveau joueur ? » Réponse : « Le nouveau joueur n'est pas prêt pour une alliance,
tant qu'il est protégé par un shield de novice, un noyau faible de lvl 4 ou 5 de mémoire non ?
Eh bien pas d'alliance donc il ira dans une qui aura une place au moment ou elle sera
disponible. en postulant par exemple »

Question (la suite) : « Ou sur une place 51 à 70 d'une alliance de joueurs ? » Réponse : « Oui
mais il doit postuler »

- Décision : un nouveau joueur n'a pas d'alliance tant qu'il n'est pas prêt.
- Décision : ensuite, il entre dans une alliance qui a une place libre, au moment où elle en a
  une. Sa réponse donne « en postulant » comme exemple.
- Décision : il peut entrer sur une place 51 à 70, mais il doit postuler.
- Fait, pour répondre à sa question « de mémoire non ? » : la protection du débutant dépend
  du palier (6), pas du niveau du Noyau. Les rivaux simulés le laissent tranquille jusqu'au
  palier 6 (`newcomerUntilTier`), tant qu'il n'attaque pas lui-même (`dropShield`,
  `packages/core/src/rivals.ts`) ; aucun humain ne peut l'attaquer avant le palier 6
  (`versus.tier`), même s'il attaque. Ces deux chiffres sont dans
  `packages/data/src/balance.ts`. Le Noyau est un organite : il monte jusqu'au niveau 5
  (`nucleus.maxLevel`), puis au-delà avec les rangs supérieurs, jusqu'au niveau 20
  (`higherRanks.maxLevel`), même fichier. Les alliances s'ouvrent plus tard, au palier 9 et au jour 9 au
  plus tôt (`packages/data/src/unlocks.ts`).
- Lecture, à confirmer : « lvl 4 ou 5 » parle du niveau du Noyau, ou du palier.
- Lecture, à confirmer : « pas prêt » veut dire « pas encore au palier 9 », où les alliances
  s'ouvrent, et non « encore protégé » (palier 6).
- Lecture, à confirmer : postuler, c'est demander à entrer dans une alliance ; le chef ou ses
  vice-chefs acceptent ou refusent. Ce pouvoir entre dans la proposition des rangs d'alliance
  (ADR 0037, section 2).
- Fait : l'ADR 0042 (section 1) a décidé que l'inscription d'office reste, mais seulement pour
  la première alliance du joueur (« Ce n'est valide que pour la première alliance du joueur.
  ensuite ils choisissent ») ; l'ADR 0043 le reprend.
- Lecture, à confirmer : le placement automatique (ADR 0040, section 7) ne vaudrait plus qu'à
  l'ouverture des alliances, au jour 9, pour les joueurs actifs déjà au palier 9 ; après, on
  entrerait en postulant. Cette lecture limiterait la décision de l'ADR 0042 : un joueur arrivé
  au palier 9 après le jour 9 ne serait plus inscrit d'office dans sa première alliance.

## 4. Le joueur qui revient

Question : « « s'il reprogresse » : un joueur qui revient est-il placé dès qu'il rejoue, ou
seulement après avoir progressé d'un certain point ? » Réponse : « Il repostule de lui meme et
on gère plus cela. »

- Décision : un joueur qui revient sans alliance postule lui-même ; le jeu ne le place plus.
  Cela remplace la décision de l'ADR 0041 (section 2) : « un joueur sans alliance qui revient
  est placé, s'il reprogresse ».
- Lien : l'ADR 0043 (section 1) va dans le même sens : après sa première alliance, un joueur
  peut rester sans alliance tant qu'il n'en choisit pas une.

## Ce qui reste à préciser pour R-140

Cette liste remplace celle de l'ADR 0041.

1. Vous aviez décidé que le jeu place tout seul un joueur dans sa première alliance (ADR 0042).
   Un joueur qui n'est prêt qu'après le jour 9 est-il encore placé tout seul dans une alliance
   qui a une place, ou doit-il postuler pour sa première alliance aussi ?
2. Qui accepte un joueur qui postule : le chef et ses vice-chefs ?
3. Créer une alliance : qui peut le faire, à partir de quand, et à quel prix ? Votre phrase
   « On peut laisser des membres en créer si » s'arrête sur « si » : si quoi ?
4. Une alliance créée par des joueurs reçoit-elle des bots pour la compléter jusqu'à 50 ?

## Conséquences

- On essaie 10 alliances de 50 organismes par monde, joueurs et bots mêlés, et on mesure comment
  elles se remplissent. Vers 5 000 joueurs, la règle sera revue avec le propriétaire.
- Un nouveau joueur n'a pas d'alliance tant qu'il n'est pas prêt ; ensuite il entre dans une
  alliance qui a une place (en postulant, par exemple). Les places 51 à 70 se prennent en
  postulant.
- Un joueur qui revient sans alliance postule lui-même ; le jeu ne le place plus.
- Des membres peuvent créer une alliance ; les conditions restent à fixer.
- La spécification de l'arbre reste une proposition tant que les quatre points ci-dessus ne
  sont pas tranchés. Ils touchent à l'entrée dans les alliances et à leur nombre, pas à l'arbre
  lui-même.
