# ADR 0047 — Les décisions du propriétaire : la première alliance, postuler, les alliances de joueurs

Date : 2026-12-03 · État : acceptée (réponses du propriétaire du 03/12/2026)

## Contexte

L'ADR 0046 laissait quatre points ouverts (« Ce qui reste à préciser pour R-140 ») et trois
lectures sur sa réponse au sujet du nouveau joueur. Notre message lui a posé cinq questions :
les quatre points, avec des mots un peu différents de ceux de la liste de l'ADR 0046, et une
question sur ses mots « pas prêt » et « lvl 4 ou 5 » ; les questions citées ici sont celles de
ce message. Il a répondu aux cinq, en citant chaque question.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. La première alliance, après le jour 9

Question : « Vous aviez décidé que le jeu place tout seul un joueur dans sa première alliance.
Un joueur qui n'est prêt qu'après le jour 9 est-il encore placé tout seul, ou doit-il postuler
lui aussi ? » Réponse : « placé autotmatiquement uqand meme »

- Décision : un joueur qui n'est prêt qu'après le jour 9 est placé automatiquement dans sa
  première alliance, comme ceux qui sont prêts au jour 9. L'inscription d'office de l'ADR 0042
  (section 1) reste entière : elle vaut pour la première alliance du joueur, quel que soit le
  jour.
- La lecture de l'ADR 0046 (section 3) qui limitait le placement automatique à l'ouverture des
  alliances, au jour 9, est écartée.
- Avec les décisions déjà prises : pour sa première alliance, le joueur ne postule pas ; le
  jeu le place dès qu'il est prêt (section 5 ci-dessous), dans l'alliance la moins remplie,
  jusqu'à 50 (ADR 0040, section 7). On postule pour les places 51 à 70 (ADR 0046, section 3)
  et pour les alliances suivantes (ADR 0042 et 0043, section 1 ; ADR 0046, section 4).

## 2. Qui accepte un joueur qui postule

Question : « Qui accepte un joueur qui postule : le chef et ses vice-chefs ? » Réponse : « oui »

- Décision : le chef et ses vice-chefs acceptent ou refusent un joueur qui postule. Cela
  confirme la lecture de l'ADR 0046 (section 3).
- Ce pouvoir entre dans la proposition des rangs d'alliance et de leurs pouvoirs (ADR 0037,
  section 2 ; ADR 0045, section 1).

## 3. Créer une alliance

Question : « Créer une alliance : qui peut le faire, à partir de quand, et à quel prix ? Votre
phrase « On peut laisser des membres en créer si » s'arrête sur « si » : si quoi ? » Réponse :
« je veux dire des joueurs isolés peuvent se créer une alliance »

- Décision : des joueurs isolés peuvent se créer une alliance. Sa réponse dit ce que voulait
  dire sa phrase de l'ADR 0046 (section 2).
- Lecture, à confirmer : « isolés » veut dire « sans alliance » : un joueur qui a quitté son
  alliance ou qui revient sans alliance (ADR 0043, section 1 ; ADR 0046, section 4). Comme la
  première alliance est donnée d'office (section 1), un joueur qui arrive dans le jeu n'en crée
  pas avant d'avoir eu la sienne.
- Ouvert : à partir de quand, à quel prix, et avec combien de joueurs au moins. Sa réponse ne
  le dit pas.

## 4. Pas de bots dans une alliance créée par des joueurs

Question : « Une alliance créée par des joueurs reçoit-elle des bots pour arriver à 50 ? »
Réponse : « celle crée par un joueur ne recoit pas de bots »

- Décision : une alliance créée par un joueur ne reçoit pas de bots. Elle ne compte que ses
  joueurs.
- Ouvert : elle ne ressemble pas aux 10 alliances de 50 organismes, joueurs et bots mêlés, de
  l'ADR 0046 (section 1). S'ajoute-t-elle à elles (une onzième alliance, ou plus), ou prend-elle
  la place d'une alliance de bots, comme l'ADR 0046 (section 2) le demandait déjà ? Dans les
  deux cas, le monde garde ses 500 organismes : les joueurs qui la créent en font déjà partie.

## 5. « Pas prêt » et le Noyau

Question : « Par « pas prêt », vouliez-vous dire « pas encore au palier 9 », là où les alliances
s'ouvrent ? Et vos « lvl 4 ou 5 » parlaient-ils du Noyau ou du palier ? » Réponse : « je
parlais du noyau c'est c'est bien le palier 9 »

- Décision : un nouveau joueur est « prêt » pour une alliance au palier 9, là où les alliances
  s'ouvrent (au jour 9 au plus tôt, `packages/data/src/unlocks.ts`). Les deux lectures de
  l'ADR 0046 (section 3) sur « pas prêt » et « lvl 4 ou 5 » sont confirmées.
- Sa réponse : ses « lvl 4 ou 5 » parlaient du niveau du Noyau.
- Fait : la protection du débutant, elle, dépend du palier 6 (ADR 0046, section 3).

## Ce qui reste à préciser pour R-140

Cette liste remplace celle de l'ADR 0046.

1. « Des joueurs isolés » : ce sont bien des joueurs sans alliance (qui ont quitté la leur, ou
   qui reviennent sans alliance) ?
2. Créer une alliance : à partir de quand, à quel prix, et combien de joueurs faut-il au
   moins ?
3. Une alliance créée par des joueurs, sans bots, s'ajoute-t-elle aux 10 alliances du monde
   (une onzième, ou plus), ou prend-elle la place d'une alliance de bots ?
4. Quand toutes les alliances de joueurs ont 50 joueurs, le joueur suivant, prêt pour sa
   première alliance, est-il placé dans une alliance de bots, qui devient alors une alliance de
   joueurs ?
5. Un joueur qui ne vient plus garde sa place dans le monde, et aucun bot ne revient à sa place
   (seconde lecture de l'ADR 0041, section 3, jamais posée). C'est bien ça ?

## Conséquences

- Le jeu place tout seul chaque joueur dans sa première alliance, dès qu'il atteint le
  palier 9, même après le jour 9. Les places 51 à 70 et les alliances suivantes se prennent
  en postulant ; le chef et ses vice-chefs acceptent ou refusent.
- Des joueurs isolés peuvent créer leur alliance ; elle ne reçoit pas de bots. Ses conditions
  (jour, prix, nombre de joueurs) restent à fixer.
- La spécification de l'arbre reste une proposition tant que les cinq points ci-dessus ne
  sont pas tranchés. Ils touchent à l'entrée dans les alliances et à leur nombre, pas à l'arbre
  lui-même.
