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
  et des bots les complètent ; les autres ne comptent que des bots. La lecture de l'ADR 0041
  (section 3) est confirmée, pour un essai.
- Décision : on regarde comment les alliances se remplissent (mesures, spécification, partie 12).
- Décision : si le jeu grandit, vers 5 000 joueurs, on revoit cette règle ; il faut le lui
  rappeler à ce moment-là.
- Fait : un monde a 500 places, et le joueur n° 501 d'une saison ouvre un autre monde
  (ADR 0022). 5 000 joueurs feraient donc 10 mondes, chacun avec ses alliances.

## 2. Créer une alliance

Question : « « on reste à 9 » : le nombre d'alliances est fixé au jour 9, et aucune alliance ne
s'ouvre ensuite. C'est bien ça ? » Réponse : « On peut laisser des membres en créer si. Mais
ça reste leur choix. »

- Décision : des joueurs peuvent créer une alliance eux-mêmes ; c'est leur choix.
- Lecture, à confirmer : le jeu lui-même n'ouvre plus d'alliance après le jour 9 ; seuls des
  joueurs peuvent en créer une de plus.
- Sa phrase s'arrête sur « si » : nous ne devinons pas la suite.
- Ouvert : qui peut créer une alliance, à partir de quand, et à quel prix ? Une alliance créée
  par des joueurs a-t-elle aussi des bots pour la compléter jusqu'à 50, ou seulement ses
  joueurs ? Elle ferait une onzième alliance dans un monde qui en a 10.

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
- Fait, pour répondre à sa question « de mémoire non ? » : un débutant est protégé jusqu'au
  palier 6, pas 4 ou 5. Les rivaux simulés le laissent tranquille jusque-là
  (`newcomerUntilTier`), et aucun humain ne peut l'attaquer avant (`versus.tier`), tous deux
  dans `packages/data/src/balance.ts`. Les alliances s'ouvrent plus tard, au palier 9 et au
  jour 9 au plus tôt (`packages/data/src/unlocks.ts`).
- Lecture, à confirmer : « pas prêt » veut dire « pas encore au palier 9 », où les alliances
  s'ouvrent, et non « encore protégé » (palier 6).
- Lecture, à confirmer : postuler, c'est demander à entrer dans une alliance ; le chef ou ses
  vice-chefs acceptent ou refusent. Ce pouvoir entre dans la proposition des rangs d'alliance
  (ADR 0037, section 2).
- Lecture, à confirmer : le placement automatique (ADR 0040, section 7) ne vaut plus qu'à
  l'ouverture des alliances, au jour 9, pour les joueurs actifs déjà au palier 9. Après, on
  entre en postulant.

## 4. Le joueur qui revient

Question : « « s'il reprogresse » : un joueur qui revient est-il placé dès qu'il rejoue, ou
seulement après avoir progressé d'un certain point ? » Réponse : « Il repostule de lui meme et
on gère plus cela. »

- Décision : un joueur qui revient sans alliance postule lui-même ; le jeu ne le place plus.
  Cela remplace la décision de l'ADR 0041 (section 2) : « un joueur sans alliance qui revient
  est placé, s'il reprogresse ».
- Fait : c'est dans la ligne de l'ADR 0043 (section 1) : après sa première alliance, un joueur
  peut rester sans alliance tant qu'il n'en choisit pas une.

## Ce qui reste à préciser pour R-140

Cette liste remplace celle de l'ADR 0041.

1. Le jeu place-t-il encore tout seul les joueurs au jour 9, à l'ouverture des alliances ? Et
   un joueur qui arrive au palier 9 plus tard, pour sa première alliance : il postule, ou le
   jeu le place ?
2. Qui accepte un joueur qui postule : le chef et ses vice-chefs ?
3. Créer une alliance : qui peut le faire, à partir de quand, et à quel prix ? Votre phrase
   « On peut laisser des membres en créer si » s'arrête sur « si » : si quoi ?
4. Une alliance créée par des joueurs reçoit-elle des bots pour la compléter jusqu'à 50 ?

## Conséquences

- On essaie 10 alliances de 50 organismes par monde, joueurs et bots mêlés, et on mesure comment
  elles se remplissent. Vers 5 000 joueurs, la règle sera revue avec le propriétaire.
- Un nouveau joueur n'a pas d'alliance tant qu'il n'est pas prêt ; ensuite il postule. Les
  places 51 à 70 se prennent en postulant.
- Un joueur qui revient sans alliance postule lui-même ; le jeu ne le place plus.
- Des joueurs peuvent créer une alliance ; les conditions restent à fixer.
- La spécification de l'arbre reste une proposition tant que les quatre points ci-dessus ne
  sont pas tranchés. Ils touchent à l'entrée dans les alliances et à leur nombre, pas à l'arbre
  lui-même.
