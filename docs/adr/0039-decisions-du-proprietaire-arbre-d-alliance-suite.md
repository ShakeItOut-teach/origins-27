# ADR 0039 — Les décisions du propriétaire : l'arbre de l'alliance (suite)

Date : 2026-12-02 · État : acceptée (réponses du propriétaire du 02/12/2026)

## Contexte

L'ADR 0038 laissait 6 points ouverts (« Ce qui reste à préciser pour R-140 »). Nos messages du
02/12/2026 les lui ont posés, avec les mêmes mots ou presque. Il a répondu en citant les
questions auxquelles il répondait, et une fois la fin de notre lecture (section 1) ; les
questions citées ici sont celles de ces messages. Cet ADR reprend ses réponses dans l'ordre où
il les a données.

Il n'a pas répondu à deux points : « 10 alliances par monde au lieu de 6 : c'est bien votre
choix ? » (sa réponse de la section 2 y répond en partie) et « « tous les chefs », ce sont le
chef et ses vice-chefs ? ». Il n'a pas répondu non plus à la seconde moitié d'une question :
« Une alliance pleine refuse-t-elle les nouveaux ? ».

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. Le placement automatique et le nombre de places

Question : « 50 places au plus par alliance : c'est bien votre choix ? Et le jeu continue-t-il
de placer tout seul 20 joueurs au plus par alliance ? » Réponse : « Non il rempli de joueurs
actifs »

Nous lui avons alors redit notre lecture, en deux paragraphes : « Je comprends votre réponse
ainsi : le jeu ne s'arrête plus à 20 joueurs par alliance. Il remplit chaque alliance jusqu'à
son maximum (50) en y plaçant des joueurs actifs. » puis « Si c'est bien ça, je n'ai rien à
corriger. Sinon, dites-le-moi en une phrase. » Le message reposait ensuite les autres
questions. Il cite le second paragraphe et répond : « Oui et elle peut monter
à 70 avec les recherches »

- Décision : le placement automatique n'est plus arrêté à 20 joueurs par alliance. Il remplit
  chaque alliance jusqu'à 50, en y plaçant des joueurs actifs.
- Ouvert : le placement automatique va-t-il au-delà de 50, jusqu'aux 70 places de Banc élargi,
  ou les places 51 à 70 sont-elles pour ceux qui choisissent d'entrer ? Voir le point 8.
- Décision : une alliance compte 50 joueurs au plus, et ce maximum « peut monter à 70 avec les
  recherches ». La lecture « 50 places » de l'ADR 0038 (section 2) est confirmée.
- Lecture, à confirmer : une alliance a 50 places dès le départ, et Banc élargi les porte
  jusqu'à 70. Les 20 places de départ de la spécification disparaissent.
- Ouvert : qu'est-ce qu'un joueur « actif », pour le placement ? L'ADR 0036 (section 4) dit
  qu'être inactif, c'est « Ne pas s'être connecté sur son jeu », sans dire depuis combien de
  temps.
- Ouvert : un joueur qui n'est pas actif est-il placé quand même, plus tard, ou reste-t-il
  sans alliance ?
- Fait : aujourd'hui, le recrutement d'office ne place un joueur dans le banc d'une bannière
  que si elle a moins de 20 humains (`benchHumans`, `benchBanner` dans
  `packages/core/src/alliance.ts`) ; il ne regarde pas si le joueur est actif.

## 2. Le nombre d'alliances

Question : « Si oui : les 10 alliances existent-elles dès le début, ou les 4 dernières
s'ouvrent-elles quand les autres sont pleines ? Une alliance pleine refuse-t-elle les
nouveaux ? » Réponse : « on peut créer cela dès le début en fonction du nombre de joueur, s'il
y en a 500 actifs go les 10. Si c'est 300, c'est 6 et ainsi de suite, au prorata »

- Décision : le nombre d'alliances d'un monde suit le nombre de joueurs actifs, « au
  prorata » : 10 alliances pour 500 joueurs actifs, 6 pour 300.
- Décision : les alliances sont créées « dès le début ».
- Lecture, à confirmer : il y a une alliance pour 50 joueurs actifs (500 ÷ 10 = 300 ÷ 6 = 50),
  ce qui va avec les 50 places de la section 1. Un monde a donc 10 alliances au plus, puisqu'il
  a 500 places (ADR 0018, D2 ; ADR 0022). Cela répond en partie à la question « 10 alliances
  par monde au lieu de 6 ».
- Lecture, à confirmer : « dès le début », c'est à l'ouverture des alliances, au jour 9 ; on
  compte alors les joueurs actifs du monde.
- Ouvert : si des joueurs arrivent ou redeviennent actifs après, une alliance de plus
  s'ouvre-t-elle ?
- Ouvert : un petit monde (par exemple 30 joueurs actifs) n'aurait qu'une alliance : est-ce
  voulu, ou faut-il au moins deux alliances ? Une guerre demande deux alliances.
- Ouvert : une alliance pleine refuse-t-elle les nouveaux ? Il n'y a pas répondu.
- Fait : aujourd'hui, un monde a toujours six bannières (`BANNER_IDS` dans
  `packages/data/src/ids.ts`), chacune avec un sixième de l'océan (`sextant` dans
  `packages/core/src/banners.ts`) et son nom (`banner.*.name` dans
  `packages/data/src/i18n/fr/alliance.ts`). Un nombre d'alliances qui change d'un monde à
  l'autre demande un partage de l'océan qui suit ce nombre, jusqu'à 10 noms, et une
  répartition des 500 organismes simulés entre ces alliances.

## 3. Le don

Question : « Le don : un prix en sucre et en briques qui monte quand la cellule grandit, ou bien
chacun choisit lui-même quoi donner et combien ? » Réponse : « Plus ça va plus c'est cher »

- Décision : le prix du don monte à mesure que le joueur progresse. Le joueur ne choisit pas
  quoi donner ni combien.
- Lecture, à confirmer : c'est le prix proposé par la spécification (partie 6) : du sucre et
  des briques, ×1,6 par palier au-dessus du palier 9, pour autant de points.

## 4. Le jour d'ouverture des alliances

Question : « Les alliances s'ouvrent aujourd'hui au jour 9 : voulez-vous qu'elles s'ouvrent plus
tôt, et quel jour ? » Réponse : « nickel »

- Lecture, à confirmer : le jour 9 lui va ; les alliances continuent de s'ouvrir au jour 9.
  La lecture de l'ADR 0038 (section 7 : ouvrir les alliances plus tôt) n'est donc pas
  confirmée. Sa réponse ne donne pas de jour.
- Fait : les alliances s'ouvrent au palier 9, au jour 9 au plus tôt (`minDay` dans
  `packages/data/src/unlocks.ts`).

## Ce qui reste à préciser pour R-140

Cette liste remplace celle de l'ADR 0038.

1. 50 places au départ, et Banc élargi les porte jusqu'à 70 : c'est bien ça ?
2. « joueurs actifs » : au bout de combien de temps sans connexion un joueur n'est-il plus
   placé ? Et un joueur qui n'est pas actif, où va-t-il ?
3. Le nombre d'alliances est-il compté au jour 9, à leur ouverture ? Si des joueurs arrivent
   après, une alliance de plus s'ouvre-t-elle ?
4. Un petit monde (par exemple 30 joueurs actifs) n'aurait qu'une alliance : d'accord, ou au
   moins deux ?
5. Une alliance pleine refuse-t-elle les nouveaux ?
6. « nickel » : les alliances restent au jour 9 ?
7. « tous les chefs », ce sont le chef et ses vice-chefs ?
8. Proposition de `equilibrage` : le placement automatique remplit chaque alliance jusqu'à 50,
   en commençant par la moins remplie ; les places 51 à 70 sont pour ceux qui choisissent
   d'entrer. Sinon, les alliances les plus avancées prennent tous les nouveaux. D'accord ?
9. Le rythme de l'arbre (question 7 de la spécification), rechiffré dans la spécification
   (partie 6, « Le rechiffrage du 02/12/2026 ») : une alliance de 50 joueurs actifs le finit
   vers le jour 24, une alliance montée à 70 places vers le jour 22, une alliance moins
   active n'en voit pas le bout. Ça vous va, ou le voulez-vous plus tôt, ou seulement le
   dernier jour ?

## Conséquences

- Le placement automatique remplit chaque alliance de joueurs actifs, jusqu'à 50 ; au-delà,
  voir le point 8. Il faut savoir dire qui est actif (point 2).
- Le nombre d'alliances d'un monde n'est plus fixé à six : il suit le nombre de joueurs actifs,
  10 au plus. Le partage de l'océan, les noms des alliances et la répartition des organismes
  simulés sont à revoir.
- Avec 50 joueurs par alliance au lieu de 20, l'arbre irait beaucoup plus vite : ses réglages
  sont rechiffrés par `equilibrage` (spécification, partie 6).
- Le prix du don monte avec la progression, comme le propose la spécification.
- Rien n'est construit avant ses réponses aux points ouverts.
