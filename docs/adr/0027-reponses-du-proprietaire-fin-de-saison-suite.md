# ADR 0027 — Les réponses du propriétaire sur la fin de saison (suite)

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 01/12/2026 : le propriétaire a choisi un nom et un code pour chaque joueur
(ADR 0028). L'ADR 0028 corrige aussi un fait de la réponse 12 (le nom d'espèce), et sa liste
« Ce qui reste à préciser pour R-139 » remplace celle-ci.

Mise à jour du 03/12/2026 : pour le podium APEX (réponse 12), le propriétaire a choisi « Un par
lignée » (ADR 0056, section 4).

Mise à jour du 24/12/2026 : pour jouer entre amis (réponse 15), un lien et un QR code remplacent
l'identifiant à donner ; on peut rejoindre la même alliance, sans y être placé d'office
(ADR 0186).

## Contexte

L'ADR 0026 a gardé les réponses du propriétaire aux 16 questions de la spécification de la fin
de saison (`docs/specs/2026-11-30-fin-de-saison-design.md`, tâche R-139), avec la liste de ce
qui restait à trancher. Le même jour, on lui a reposé ces points en français simple. Il a
répondu à chacun en citant la question.

Cet ADR garde ces réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer. Les numéros de question sont ceux de la
partie 12 de la spécification.

## Les réponses

**L'APEX trouvé par une combinaison cachée** (souhait de l'ADR 0026, réponse 2). Question
citée : on a compris « très aléatoire » comme « difficile à deviner », la même combinaison
donnant toujours le même APEX, sans tirage au sort. Réponse : « Oui c'est bien cela. Mais on
peut randomiser d'une saison à l'autre les chemins d'évolutions, pousser des traits plus hauts
ou plus bas; etc. »

- Décision : la lecture est confirmée. Pendant une saison, la même combinaison donne toujours
  le même APEX, et elle n'est pas dite au joueur.
- Décision : d'une saison à l'autre, les chemins qui mènent à chaque APEX peuvent changer, et
  certains traits peuvent monter ou descendre.
- Lecture, à confirmer : ces changements sont tirés à l'ouverture de la saison et restent les
  mêmes pour tous les joueurs jusqu'à la fermeture. Ils ne touchent pas l'issue d'un combat ni
  d'une chasse, qui reste sans hasard (ADR 0018).
- C'est un chantier de conception à part, hors R-139, pour `equilibrage`.

**16. Effacer la partie figée.** Question citée : « La 16 (effacer la partie figée 30 jours
après la saison). Vous avez écrit « pio », et je ne peux pas le prendre pour un oui : c'est un
effacement de données de joueurs. Rien ne sera effacé sans un « oui » ou un « non » clair. »
Réponse : « oui ».

- Décision, avec l'accord écrit du propriétaire pour cet effacement de données de joueurs :
  - à la fermeture, on garde une copie figée de chaque partie ;
  - quand le joueur entre dans la saison suivante, sa partie est remplacée par une neuve ;
  - 30 jours après la fin de la saison, la copie figée et la place dans le monde sont
    effacées ;
  - sont gardés pour toujours : le compte, la planche du Muséum, la médaille, le podium et le
    récapitulatif.
- Cet accord couvre cet effacement, tel qu'il est décrit dans la question 16 de la
  spécification. Un autre effacement demandera un autre accord.

**5. Le 2e et le 3e.** Question citée : une médaille pour les 50 premiers, avec le rang écrit
dessus ; le 2e et le 3e ont-ils aussi une cellule argent et bronze, ou la médaille seule ?
Réponse : « Ils ont aussi les médailles. »

- Décision : les 50 premiers du classement de la saison reçoivent une médaille, avec leur rang
  écrit dessus. Le 2e et le 3e en reçoivent une.
- Lecture, à confirmer : le 2e et le 3e ont aussi une apparence de cellule, argent et bronze.
  Son premier message (ADR 0025) disait « argent pour le second, bronze pour le troisième »,
  et sa réponse 11 ci-dessous parle de « se reclasser top 1 etc. ». La réponse ci-dessus ne le
  dit pas clairement.

**7. Le lien vers la saison suivante.** Question citée : faut-il aussi l'envoyer par e-mail à
ceux qui ont lié leur adresse ? Réponse : « Oui et par notification in game dans la
messagerie + notification tout court »

- Décision : le lien part par e-mail à ceux qui ont lié leur adresse, et aussi par un message
  dans le jeu et par une notification.
- Lecture, à confirmer : « notification tout court » est une notification du téléphone ou du
  navigateur, même quand le jeu est fermé.
- Fait : le jeu n'a aujourd'hui ni messagerie de joueur ni notification. Il a un journal des
  événements de la partie (`reports` dans `packages/core/src/types/state.ts`) et la discussion
  du banc (`chat.title` : « Discussion du banc »). Le site enregistre un service worker
  (`packages/client/src/main.tsx`), mais n'envoie aucune notification. Les deux sont à
  construire.

**La semaine après la fermeture.** Question citée : elle déborde de 4 à 7 jours sur la saison
suivante ; on la garde entière, ou on la raccourcit ? Réponse : « Est-ce important qu'elle se
ferme ? Je n'y vois pas d'inconvénient à la fermer meme après le début d'une nouvelle. »

- Décision : la semaine reste entière. Elle se ferme 7 jours après la fermeture, même si la
  saison suivante a déjà commencé.
- À sa question : la fermer n'est pas une nécessité technique. C'est lui qui l'a voulue
  (ADR 0024 : on peut ouvrir la saison finie « pendant une semaine »). Après elle, il ne reste
  que le récapitulatif en boucle (ADR 0026, réponse 6).

**L'heure d'ouverture.** Question citée : par exemple minuit, ou 18 h ? Réponse : « 8h ».

- Décision : une saison ouvre le 1er du mois à 8 h, et ferme le 28 à 8 h.
- Lecture, à confirmer : c'est l'heure de Paris. Elle passe donc à l'heure d'été et d'hiver
  avec la France.

**10. Alliances et APEX.** Question citée : votre « Pas mal » est-il un oui ? Réponse : « oui ».

- Décision : pas de médaille pour les alliances et les APEX, mais une mention sur la planche de
  chaque membre (par exemple « 1re alliance de la saison »).

**11. L'apparence.** Question citée : où et combien de temps se voit l'apparence dorée.
Réponse : « toute la saison suivante et pour le rester il faudra se reclasser top 1 etc. »

- Décision : l'apparence dure toute la saison suivante. Pour la garder une saison de plus, il
  faut se classer de nouveau premier (ou 2e, 3e pour l'argent et le bronze, si la lecture de la
  réponse 5 est confirmée).
- Où elle se voit : sur la carte et sur sa cellule (ADR 0025). Chaque joueur n'est que dans un
  monde ; ce sont donc les joueurs de ce monde qui la voient.

**12. Le podium APEX.** Réponse : « Faire un récap des APEX les plus puissants découverts et
quel joueur l'avait. Ex : vélociraptor par X à tel jour, tué Z milles troupes, top 1 des APEX.
Deuxième, le ... possédé par ... à tué Y mille troupes, deuxième des APEX. »

- Décision : le podium APEX est un récapitulatif des APEX les plus puissants de la saison. Pour
  chacun : son espèce, le joueur qui l'avait, le jour où il l'a obtenu, le nombre de troupes
  qu'il a tuées, et son rang parmi les APEX.
- Lecture, à confirmer : le rang se fait par la puissance de l'APEX à la fermeture ; les
  troupes tuées sont montrées, sans compter pour le rang.
- Fait : le jeu ne compte pas aujourd'hui les troupes tuées sur toute une saison. Chaque combat
  donne ses pertes (`losses`, `lost` dans `packages/core/src/types/events.ts`) : il faudra en
  faire le total.
- Fait : un joueur n'a pas de nom dans le jeu aujourd'hui. Pour écrire « par X », il en faut
  un (voir la question 15).

**15. Jouer entre amis.** Réponse : « Quand on s'inscrit on peut dire que l'on est ami du compte
(donner ID) et cela fera que l'on tombe dans la même alliance. Ce numéro ID, soit on fait avec
un nom unique par joueur soit chaque joueur à un ID ? »

- Décision : à l'inscription, on peut donner l'identifiant d'un ami, et on se retrouve avec lui
  dans la même alliance.
- Lecture, à confirmer : on arrive dans le même monde que l'ami, près de lui s'il y a de la
  place. Les alliances s'ouvrent au jour 9 (palier 9) : on entre alors dans la sienne, s'il y a
  de la place.
- Ouvert : la proposition de la spécification (se déplacer une fois par saison près d'un allié)
  est-elle remplacée par celle-ci, ou garde-t-on les deux ?
- Sa question, ouverte : un nom unique par joueur, ou un identifiant pour chaque joueur ?

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0026.

1. Le 2e et le 3e ont-ils aussi une apparence argent et bronze (réponse 5) ?
2. Les 8 h sont-elles l'heure de Paris ?
3. Le rang du podium APEX : par la puissance, avec les troupes tuées montrées à côté ?
4. Comment un joueur est reconnu : un nom unique, un identifiant, ou les deux (question 15).
   Le podium a aussi besoin d'un nom à montrer (question 12).
5. Arriver avec un ami : même monde, près de lui, puis dans son alliance au jour 9 ? Le
   déplacement une fois par saison est-il gardé ?
6. La notification « tout court » : celle du téléphone ou du navigateur ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans les
récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors R-139.

## Conséquences

- L'effacement de la partie figée 30 jours après la saison est accepté par écrit. Il peut être
  construit, tel que la question 16 le décrit, et rien de plus.
- Trois mécaniques nouvelles entrent dans R-139 : une messagerie dans le jeu, des
  notifications, et un nom ou un identifiant de joueur. Chacune sera conçue avant d'être
  construite, et une notification hors du jeu demandera peut-être un ADR (service ou
  dépendance nouvelle).
- Le chantier de l'APEX (combinaisons cachées, changeant d'une saison à l'autre) et celui des
  accélérateurs (ADR 0026, réponse 9) restent hors R-139.
