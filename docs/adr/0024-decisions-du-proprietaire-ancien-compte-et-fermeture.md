# ADR 0024 — Les décisions du propriétaire : l'ancien compte de visiteur, la fermeture

Date : 2026-11-30 · État : acceptée (réponses du propriétaire du 30/11/2026)

Mise à jour du 30/11/2026 : le propriétaire a envoyé ensuite, le même jour, trois messages sur
les classements, une médaille d'honneur, la fin de la semaine d'ouverture et le passage à la
saison suivante (ADR 0025). La liste à jour de ce qui reste à préciser pour R-139 est dans
l'ADR 0025 ; elle remplace celle d'ici.

## Contexte

L'ADR 0023 laissait ouverte la question de l'ancien compte de visiteur, que le propriétaire
n'avait pas comprise, et cinq précisions sur la fermeture du jour 28 (tâche R-139). Elles lui
ont été reposées le 30/11/2026. Il a répondu en plusieurs messages, le même jour. Cet ADR garde
chaque question et sa réponse, mot pour mot, puis ce que la réponse change. Ce qui n'est pas
entre guillemets n'est pas de lui.

## Décisions

1. **L'ancien compte de visiteur après une liaison à un e-mail.** Explication donnée : « Un
   joueur commence sans donner d'e-mail : le jeu lui crée un compte de visiteur. Plus tard il
   donne son e-mail, et sa partie passe sur son vrai compte. L'ancien compte de visiteur reste
   alors dans la base, vide, sauf les trophées du Muséum gagnés lors des saisons passées. »
   Puis : « Je propose de faire suivre ces trophées sur le vrai compte, puis d'effacer l'ancien
   compte vide. Le joueur ne perd rien. C'est un effacement, donc il me faut votre accord. »
   Question : « Après liaison à un e-mail, j'efface l'ancien compte vide, une fois ses trophées
   déplacés ? » Réponse : « Oui, efface-le ».
   - **L'explication donnée était incomplète.** L'ancien compte n'est pas « vide, sauf les
     trophées ». Aujourd'hui, `transferer` ne déplace que la partie (`etats_joueur`), ses
     ordres (`ordres`) et sa place (`places`). L'ancien compte garde aussi ses planches
     (`planches`), les copies de sa partie (`sauvegardes`), ses présences (`presences`,
     `arrivees`), ses avis (`avis`), sa vitrine (`vitrines`), ses combats (`attaques`,
     `renforts`, `espionnages`), ses votes (`votes_chef`), ses messages d'alliance et ses
     signalements (`messages_alliance`, `signalements_messages`) et ses jetons de débit
     (`debits`). Effacer le compte ferait disparaître presque tout cela d'un coup.
   - Ce que l'accord autorise donc, et seulement cela : effacer l'ancien compte de visiteur
     quand il est **réellement vide**, c'est-à-dire quand tout ce qui est au joueur a suivi sa
     partie sur son compte. Le propriétaire a dit oui à l'effacement d'un compte « vide », et
     on lui a écrit : « Le joueur ne perd rien. »
   - Ce que cela n'autorise pas : effacer un compte auquel une ligne de la base est encore
     rattachée, quelle qu'elle soit (partie, planche, copie de la partie, message, combat,
     vote, avis…) ; effacer un autre compte que l'ancien compte de visiteur du transfert en
     cours.
   - Les anciens comptes déjà laissés par des liaisons passées ne sont visés par aucun accord.
     L'ADR 0020 vise « les comptes de visiteurs qui n'ont jamais joué (aucune partie
     enregistrée) » : ceux-là ont joué, leur partie a seulement changé de compte. Ils ne sont
     pas touchés. Les effacer demanderait une nouvelle question au propriétaire.
   - Tâches du plan : R-106 (tout ce qui est au joueur suit ; l'ancien compte n'est effacé que
     s'il ne lui reste rien) et R-22 (qui ne purge pas ces anciens comptes).
2. **Le moment de la fermeture.** Question, la première des cinq précisions demandées pour
   R-139 : « Le jour 28 commence-t-il à minuit, juste après la fin du jour 27 ? » Réponse :
   « après le jour 27 ».
   - Lecture retenue : le serveur ferme dès la fin du jour 27, au minuit qui le clôt. Sa
     réponse est arrivée seule, sans numéro : elle est lue comme la réponse à cette première
     précision.
3. **Ce que le joueur peut encore faire.** Question, la deuxième précision : « Une fois le
   serveur fermé, le joueur peut-il encore ouvrir le jeu pour voir sa cellule et le podium,
   sans pouvoir jouer ? » Réponse : « Oui il peut encore l'ouvrir pendant une semaine et parler
   avec son alliance ».
   - Après la fermeture, le joueur peut ouvrir le jeu pendant une semaine, voir sa cellule et
     le podium sans jouer, et la discussion de son alliance reste ouverte pendant cette
     semaine.
   - Ce que la réponse ne dit pas : ce qui se passe quand la semaine est finie.
4. **Le podium.** Question, la troisième précision : « Le podium est-il celui de son monde, ou
   de toute la saison ? » Réponse : « le podium est celui de la saison, de tout le server ».
   - Le podium de fin de saison compare tous les joueurs de la saison, tous mondes confondus.
   - Cela répond, pour le podium seulement, à un point laissé ouvert par l'ADR 0023 : à la fin
     de la saison, les mondes voient les meilleurs de tout le serveur. La réponse ne dit rien
     d'un classement de toute la saison pendant la saison, qui reste ouvert.
5. **Les « choix réalisés ».** Question, la quatrième précision : « Que voulez-vous montrer
   sous « choix réalisés » ? » Réponse : « Qu'est ce qui à fait que c'est devenu un trex ou d'un
   velociraptor ».
   - Lecture retenue : le podium montre, pour chaque organisme qu'il présente, les choix du
     joueur qui l'ont mené à sa forme finale. Quels choix du jeu comptent (mutations,
     évolutions, organites, famille…) et comment les montrer : c'est à la spécification de le
     proposer, et au propriétaire de l'accepter.
6. **La saison suivante.** Question, la cinquième précision : « Quand commence la saison
   suivante ? » Réponse : « on peut dire tous les mois un nouveau server lance une saison ».
   - Chaque mois, une nouvelle saison commence sur un nouveau serveur.
   - Ce que la réponse ne dit pas : le jour du mois ; si le joueur d'une saison finie est
     amené de lui-même sur la nouvelle ; ce que devient l'ancien serveur une fois sa semaine
     d'ouverture passée. Il a écrit « on peut dire » : c'est une première réponse, à confirmer
     avec la spécification.

## Ce qui reste à préciser pour R-139

Les cinq précisions ont une réponse. La spécification de R-139 peut être écrite, puis soumise
au propriétaire. Elle devra lui faire confirmer les lectures retenues ci-dessus (la fermeture
au minuit qui clôt le jour 27 ; les choix montrés par le podium) et le rythme d'une saison
par mois, et lui faire préciser ce que ces réponses ne disent pas : ce qui se passe quand la
semaine d'ouverture est finie ; le jour où commence une saison ; le passage d'un joueur d'une
saison à la suivante.

## Ce qu'on risque

- L'effacement de l'ancien compte ne se rattrape pas, et il emporte en cascade presque tout
  ce qui lui est rattaché. Il ne doit partir qu'après le déplacement de tout ce qui est au
  joueur, et seulement s'il ne reste plus aucune ligne rattachée à l'ancien compte : un test
  de la base compare table par table, avant et après (tâche R-106).
- La discussion d'alliance ouverte une semaine après la fermeture est le seul échange entre
  joueurs qui continue : la limite de débit et le signalement des messages doivent rester en
  place pendant cette semaine.

## Ce que cela change dans le dépôt

- Le plan : les décisions, les tâches R-22, R-106 et R-139.
- Une mise à jour en tête des ADR 0020 et 0023, qui disaient ces points encore ouverts.
- Aucune règle de `docs/regles` ne change, et aucun code.
