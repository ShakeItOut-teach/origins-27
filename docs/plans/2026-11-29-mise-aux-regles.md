# Plan — remettre tout le code aux règles

Date : 2026-11-29 · Rédigé par `chef-de-projet` · Livre de règles : `docs/regles/`

Le 29/11/2026, cinq relecteurs ont lu tout le code contre le livre de règles. Ils ont trouvé
**176 écarts : 15 bloquants, 86 majeurs, 75 mineurs**. Leurs rapports sont archivés dans
`docs/regles/audit-2026-11-29/` (avec la correspondance des numéros de règles). Ce plan les
range en tâches. Il ne recopie pas les rapports : pour le détail d'un écart, ouvrir le rapport
à la ligne citée (« serveur n° 3 » = ligne 3 du tableau de `audit-serveur.md`).

**Comment s'en servir.** Une tâche = une branche courte partie de `main` = une PR. Le test d'abord
(il doit échouer avant la correction), puis le code. `pnpm check` au vert. Puis la revue
`/revue <branche>` close (`pnpm gardien bon "…"`), sans laquelle rien n'arrive sur `main`. Après une
correction qui fait baisser la dette, lancer `pnpm dette` : la ligne du registre doit disparaître ou
baisser dans la même PR. Prendre une tâche dont tout ce qu'elle « attend » est fait. Dans un lot, la
plus urgente est en haut.

**Un fichier en dette ne peut pas grossir.** Une correction qui doit ajouter du code dans un
fichier ou une fonction déjà trop longs commence par y faire de la place : soit la tâche de
découpage du lot 5 passe d'abord, soit un commit de remaniement (du code déplacé, rien de
changé) précède la correction dans la même PR (`C-13`).

**Déjà résolus par la branche `regles-et-gardien`** (8 écarts, aucune tâche) : `pnpm regles`,
`pnpm gardien` et les deux registres de dette existent ; les plafonds de taille (C-03) sont
mesurés ; tests ignorés et marques « à faire » sont refusés ; les règles des hooks sont
branchées ; les planchers de couverture sont dans `vitest.config.ts` ; le format des commits
est revérifié en CI ; le budget de poids existe (`pnpm poids`). Écarts : serveur n° 17 ;
données n° 1, 2, 3, 4, 7, 27, 32.

**Le compteur.**

- Écarts à corriger : 168 — 14 bloquants, 81 majeurs, 73 mineurs (plus les 8 déjà résolus).
- Tâches : 143 — lot 1 : 12 ; lot 2 : 13 ; lot 3 : 15 ; lot 4 : 35 ; lot 5 : 30 ; lot 6 : 9 ;
  lot 7 : 29.
- Les 25 contrôles « à construire » de `docs/regles/dette.json` sont tous rattachés à une
  tâche (cité dans « Terminé quand »). Il en reste 23 : R-10 a livré celui de B-08, R-11 celui de B-14.

**Avancement.** Une tâche faite porte « fait le … » dans son titre.

- 29/11/2026 : R-88, R-94 et R-95 sont en ligne (types du moteur et textes rangés par thème).
  La dette passe de 42 à 39 fichiers ; il reste 14 fichiers trop longs sur 17.
- 30/11/2026 : R-97 est en ligne (la fonction serveur ne fait plus que brancher : 35 lignes).
  Vérifié avec la partie de test : état lu, deux ordres acceptés, récoltes conservées après
  rechargement, Muséum, fils, discussion fermée, statistiques refusées, chemin inconnu. La
  dette passe à 38 fichiers.
- 30/11/2026 : la première étape de R-45 est en ligne : le dialogue commun (`ui/Dialog.tsx`)
  existe et `SheetFrame` passe par lui. Vérifié en ligne le 30/11/2026, avec la partie de
  test, par la session qui tient ce plan : le focus entre dans la fiche, Tab y reste, Échap
  ferme, le focus revient. Les autres fiches n'y passent pas encore : R-45 n'est pas finie.
- 30/11/2026 : R-07 est en ligne (naissances rattrapées par lots ; plus rien de programmé après
  la clôture du jour 27). Avant la sortie, le gardien a comparé avec le moteur d'avant sur
  2 100 absences tirées au sort : aucune différence pendant la saison. Vérifié avec la partie
  de test : état lu, une récolte acceptée, gardée après rechargement. Reste R-137 (une armée
  affamée). Le propriétaire a répondu le même jour sur l'après-jour 27 : le serveur ferme le
  jour 28 (ADR 0023, tâche R-139).
- 30/11/2026 : R-01 est en ligne (deux onglets ouverts ne font plus perdre la partie). Vérifié
  avec la partie de test ouverte dans deux onglets : une récolte dans chacun, lue par l'autre
  après rechargement, la même session, aucun compte créé. La fiche « session perdue » n'a pas
  été provoquée en ligne : cela coûterait la partie de test. Son auteur dit l'avoir vue sur
  son serveur de développement, captures à l'appui (rapport du 30/11/2026). La dette est à
  37 fichiers.
- 30/11/2026 : R-10 est en ligne (chaque chemin du serveur prend d'abord un jeton de débit, par
  compte et par minute, tenu par la base ; contrôle B-08 livré, ADR 0021). Le premier envoi a
  été arrêté par la CI à l'étape « Essai de la fonction du serveur », que `pnpm check` ne
  lance pas : rien n'est parti en ligne, l'essai a été réparé, puis tout est parti. Le job
  « Base de données » a joué la migration et ses tests pour la première fois : vert. Vérifié
  avec la partie de test, par la session qui tient ce plan : état lu après un renouvellement
  de session, cinq touchers donnent cinq ordres acceptés, aucun refus, récoltes gardées après
  rechargement.
- 30/11/2026 : R-02 est en ligne (un lien de connexion par e-mail suit le flux PKCE : il ne
  s'ouvre que sur l'appareil et dans le navigateur qui l'ont demandé ; une session posée dans
  l'adresse n'est plus jamais adoptée ; `/reprendre` refuse un compte d'arrivée anonyme).
  Vérifié avec la partie de test, par la session qui tient ce plan : état lu, puis une adresse
  portant un code inventé (`?code=…`) affiche la fiche `link.notHere.title`, la session ne
  change pas et aucun échange n'est envoyé. Le vrai e-mail n'a été essayé par personne : voir
  « À essayer par le propriétaire ». La dette est à 36 fichiers.
- 30/11/2026 : R-11 est en ligne (un monde a 500 places tenues par la base ; plein, il ouvre
  le monde suivant de la saison ; chaque échange entre joueurs reste dans son monde ; contrôle
  B-14 livré, ADR 0022). Le premier envoi a été arrêté par le job « Base de données » : une
  assertion du test lisait par une fonction `stable` ce que la même instruction venait
  d'écrire. Le test avait tort, pas la fonction ; rien n'était parti en ligne. Après
  réparation, tout le fichier `acces.sql` a passé, plans d'exécution compris. Vérifié avec la
  partie de test, par la session qui tient ce plan : état lu, place inchangée, une
  construction et une récolte acceptées et gardées après rechargement, et la réponse du
  serveur porte la foule du monde (9 vitrines).
- 30/11/2026 : R-04 est en ligne (une erreur d'affichage propose de recharger ; si PixiJS ne
  peut pas dessiner, une planche fixe ou une légende le dit ; la planche vivante, la carte,
  les rivaux, les statistiques et la fiche du lien se chargent à la demande, avec attente,
  panne dite et nouvel essai). Le premier chargement passe de 374,7 Ko à 225,1 Ko, plafond
  inchangé à 375 Ko. Vérifié avec la partie de test, par la session qui tient ce plan : état
  lu, la planche vivante arrive après le code du premier chargement, une construction et une
  récolte acceptées et gardées après rechargement, « Ma partie » s'ouvre. Les écrans de panne
  n'ont pas été provoqués en ligne ; leur auteur les a montrés sur son serveur de
  développement (24 captures, rapport du 30/11/2026). La dette est à 35 fichiers.
- Les numéros de ligne cités dans ce plan datent de la relecture du 29/11/2026. Après un
  découpage ils ne tombent plus juste : chercher par le nom du type, de la fonction ou de la clé.

**Abréviations des chemins.** `client/…`, `core/…`, `data/…`, `server/…`, `bots/…` =
`packages/<paquet>/src/…` ; `fn` = `supabase/functions/jeu/index.ts` ; `mig/` =
`supabase/migrations/` ; `ci.yml` = `.github/workflows/ci.yml`.

**Rôles.** `backend-senior` (serveur, base, moteur, données, robots), `interface-senior` (tout
ce que le joueur voit), `tests-qualite` (contrôles et tests seuls). Le gardien relit tout.

## Décisions du propriétaire

Le propriétaire a répondu le 29/11/2026 (ADR 0018), puis le 30/11/2026 aux points restés
ouverts (ADR 0020), et de nouveau le 30/11/2026 à cinq questions (ADR 0023, qui garde chaque
question et sa réponse mot pour mot). Il a encore répondu le même jour sur l'ancien compte de
visiteur et sur la fermeture (ADR 0024), puis a envoyé trois messages sur les classements, une
médaille d'honneur et l'après-saison (ADR 0025).

**D1 — Le hasard dans les chasses : non.** Une chasse (proie, prédateur, Léviathan,
apprivoisement) se décide par la force et les choix du joueur, comme un combat. La règle `B-25`
le dit. R-27 n'attend plus que R-26.

**D2 — Le joueur n° 501 d'une saison : un autre monde.** Un monde a 500 places ; plein, il en
ouvre un deuxième. R-11 peut commencer.

**D3 — Ce qu'on garde, et combien de temps.** Trois tables décidées le 29/11/2026. Reçus
d'ordres (`ordres`) : 7 jours. Combats (`attaques`) : 30 jours après la fin de leur saison.
Présences (`presences`) : 400 jours. Les parties, les comptes et le Muséum ne sont jamais
touchés. Les autres tables d'une saison ont été décidées le lendemain (plus bas).

**D4 — Le lien de connexion par e-mail : seulement sur l'appareil qui l'a demandé.** R-02 peut
commencer.

**D6 — Les tailles de texte : ramenées à l'échelle de la charte**, sur captures avant et
après. R-69 n'attend plus que R-68.

**D7 — Un relecteur indépendant lancé par la CI : plus tard.**

**D5 — Les avis après la suppression d'un compte : la note seule, anonyme** (30/11/2026,
ADR 0020). Le texte et tout lien avec le joueur sont effacés. Fait par R-23 (ADR 0268).

**Les autres données d'une saison terminée : 30 jours après sa fin** (30/11/2026, ADR 0020).
Espionnages, renforts, prises dans les gisements, votes, guerres et vitrines, comme les
combats. R-12 peut commencer pour ces tables.

**Les comptes de visiteurs sans partie : effacés après 30 jours** (30/11/2026, ADR 0020).
Seuls les comptes anonymes sans partie ; un compte qui a une partie n'est jamais effacé.

**Vérifier en ligne avec une partie de test : oui, une seule** (30/11/2026, ADR 0020). Après
une mise en ligne qui touche le client, le moteur ou le serveur, la partie de test est ouverte
sur le site : l'état se lit, un ordre passe, les récoltes tiennent après rechargement.

**À essayer par le propriétaire — le lien par e-mail (R-02).** Il n'existe pas de boîte de
réception de test : ni l'auteur, ni le gardien, ni la session qui tient ce plan n'ont essayé
un vrai e-mail. Quatre situations à essayer une fois sur le site : (1) « lier mon e-mail »,
lien ouvert dans les 5 minutes sur le même appareil et le même navigateur : la partie reste
et l'e-mail est lié ; (2) le même genre de lien ouvert après plus de 5 minutes : la fiche dit
« Votre e-mail est lié » ; (3) sur un autre appareil, « retrouver ma partie », lien ouvert
sur cet appareil-là : la partie s'ouvre ; (4) ce lien ouvert dans un autre navigateur : la
fiche dit « Ce lien n’a pas été demandé ici ». Non vérifié non plus : les modèles d'e-mail du
projet en ligne (un modèle personnalisé casserait le flux).

**Deux mondes ne communiquent jamais** (30/11/2026, ADR 0023). Réponse du propriétaire :
« Pour l'instant deux mondes ne peuvent et ne pourront jamais communiquer. » Lecture retenue,
la plus stricte : aucun échange entre joueurs de deux mondes, donc pas d'alliances communes
et pas de guerres entre mondes. C'est ce que R-11 applique déjà.

**Encore ouvert — les mondes.** Il a écrit « communiquer », pas « voir » : ce que deux mondes
voient l'un de l'autre pendant la saison reste ouvert (un classement de toute la saison, par
exemple) ; à la fin, le podium est celui de tout le serveur (ADR 0024). Restent ouverts
aussi : la façon de répartir les joueurs ; un classement de toute la saison en plus de celui
du monde (une lecture possible de son « classement du server + un classement saison », ADR 0025) ; dire ou non, au Muséum, de quel monde venait l'espèce ; changer de monde pour
rejoindre un ami (il veut une « possibilité de jouer entre amis », ADR 0025) ; redonner la place d'un compte supprimé à un joueur venu sans lien (à
un ami invité : oui, 25/12/2026, ADR 0186). Rien de cela
ne se voit tant qu'un seul monde est ouvert.

**Le serveur ferme le jour 28, et un podium s'affiche** (30/11/2026, ADR 0023). Réponse du
propriétaire : « Fermeture du server le jour 28. Podium des meilleurs joueurs, alliances, apex
et choix réalisés. » Ce que le jeu fait depuis R-07 n'est pas encore cela : après la clôture du
jour 27, il n'y a plus de quêtes du jour, de récompense de ligue ni d'attaque de rival
simulé, mais la production, les chantiers, les naissances et les expéditions continuent, les
ordres sont acceptés, et aucun podium n'existe. C'est la tâche R-139. La saison est la même
pour tous les joueurs : celle en cours finit le 20/12/2026. C'est une partie de test : aucune
vraie saison n'est ouverte (ADR 0026).

**La fermeture : « après le jour 27 », puis une semaine pour revenir voir** (30/11/2026,
ADR 0024). Cinq réponses du propriétaire. Le serveur ferme « après le jour 27 » (lu : au
minuit qui clôt le jour 27). « Oui il peut encore l'ouvrir pendant une semaine et parler avec
son alliance » : après la fermeture, le joueur ouvre encore le jeu pendant une semaine, voit
sa cellule et le podium sans jouer, et la discussion de son alliance reste ouverte. « le podium
est celui de la saison, de tout le server » : il compare tous les joueurs de la saison, tous
mondes confondus. Les « choix réalisés » : « Qu'est ce qui à fait que c'est devenu un trex ou
d'un velociraptor » (lu : les choix du joueur qui ont mené son organisme à sa forme finale).
La saison suivante : « on peut dire tous les mois un nouveau server lance une saison ».

**Deux classements, une médaille, et l'après-saison** (30/11/2026, ADR 0025). Trois messages
du propriétaire, gardés mot pour mot dans l'ADR 0025. Le premier, sans question posée :
« donc classement du server + un classement saison. Le joueur se voit attribuer une médaille
d'honneur avec en récompense un skin de cellule gold qui se voit sur la map et sur sa cellule.
argent pour le second, bronze pour le troisième. » Il y a donc deux classements ; « Le
joueur » (lu : le premier) reçoit une médaille d'honneur et une apparence dorée de sa cellule
« qui se voit sur la map et sur sa cellule ». Sur la fin de la semaine d'ouverture : « Il peut
y avoir un récap des temps forts de la saison, des plus gros tops et destructions ou
anéantissements et ça passe en boucle sur la map. rien de plus » (première réponse, à
confirmer). Sur le passage à la saison suivante : « Un lien d'inscription est directement
proposé aux joueurs pour la deuxième saison, possibilité de jouer entre amis et donc se
regrouper après avoir rejoint une alliance dans une même zone. » Il a demandé si le jeu permet
déjà de se téléporter en entrant dans une alliance : non (ADR 0025, décision 5).

**Ses réponses à la spécification** (01/12/2026, ADR 0026). Il a répondu à 13 des 16
questions de la spécification de R-139. Aucun joueur réel n'est encore là : « on commencera le
server quand on sera prêt ». Une saison commence le 1er du mois et dure 27 jours pleins.
Le même jour, il a répondu à ce qui restait ouvert (ADR 0027) : il accepte par écrit
l'effacement de la partie figée 30 jours après la saison ; une saison ouvre à 8 h ; le lien
de la saison suivante part aussi par e-mail, par un message dans le jeu et par une
notification ; on peut s'inscrire en donnant l'identifiant d'un ami. Chaque joueur aura un nom qu'il choisit,
suivi d'un code, et « ça peut etre aussi son discord » : on pourra relier son compte Discord
et se connecter avec lui. Les 8 h sont l'heure de Paris, et les APEX du podium se classent par
leur puissance (ADR 0028). Deux amis restent « assez éloignés » et peuvent ensuite rejoindre
la même alliance ; il souhaite « la possibilité de léger déplacements, lents mais possibles et couteux » ; la
notification s'affiche sur le téléphone, et un message arrive dans la messagerie du jeu
(ADR 0029). Le déplacement léger reste dans sa zone, sans autre limite de distance, coûte des ressources et
est impossible si on est attaqué ; il est permis avant l'alliance. Une fois l'alliance
rejointe, on peut aussi « se téléporter près du chef » (ADR 0030). Cette téléportation est
gratuite, immédiate et impossible si on est attaqué ; on en reçoit une en rejoignant
l'alliance. Le déplacement léger n'a pas de limite de nombre. Le 2e et le 3e ont une cellule
argent et bronze. Deux amis sont obligatoirement dans le même monde, placés au hasard
(ADR 0031). Ensuite (ADR 0032) : deux amis restent « un peu éloignés » ; la cellule argent et
bronze dure comme l'or ; il y a deux téléportations, valables 3 jours chacune, celle de
l'alliance (une nouvelle après « 24h de sans alliance obligatoire ») et celle offerte en montant
d'étage ; la téléportation ne fait pas changer de zone ; les coordonnées sont sur la carte
dès l'ouverture. La zone « skins » sera une boutique qui vend des apparences, « notre
business modele », avec un onglet qui les montre (ADR 0033). La téléportation de l'étage mène
au hasard quand on n'a de lien ni avec un allié ni avec un chef ; les rappels arrivent par
messages, avec un espace « stock » à ouvrir ; les coordonnées sont sur la carte dès
l'ouverture de la saison (ADR 0034). La boutique d'apparences est un onglet, en argent réel,
sans avantage, hors podium, avec des apparences de saison gardées au compte ; le paiement
attend « le premier mois en beta test » et le lancement en réel. Aucun échange ni don entre
joueurs ; les comptes multiples seront détectés, signalés puis bannis. Un chef qui vit plus
profond et qui est inactif est retiré, puis l'alliance vote (ADR 0035). Il faut passer 24 h
sans alliance avant d'en rejoindre une autre ; deux joueurs liés vivent dans la même zone et
montent ensemble ; l'alliance a un groupement attitré, réservé à elle, quand on monte ; un
chef sans connexion pendant 24 h est retiré (où qu'il vive, ADR 0043), puis un vote de 12 h choisit parmi 4 vice-chefs ; un compte multiple
est banni d'office, puni par les léviathans (ADR 0036) ; la
boutique vient après le lancement en réel, en argent réel seulement (ADR 0036). Un
avertissement précède le bannissement ; en cas de récidive, c'est la cellule qui est effacée,
pas le compte (accord à confirmer). Des rangs d'alliance avec leurs pouvoirs ; les vice-chefs
sont nommés automatiquement, et seul le chef peut changer ce choix. Les rappels arrivent à
l'obtention, puis aux reconnexions du lendemain et du surlendemain. Le lien entre deux joueurs
sert à se retrouver dans la même zone, chacun paie sa montée, et un coin « amis » permet de
le défaire (ADR 0037). L'inscription d'office ne vaut que pour la première alliance ; le chef
inactif est rétrogradé au rang le plus bas ; les vice-chefs sont nommés selon la régularité,
2 h après la création de l'alliance, quand elle a plus de 10 membres. Un tricheur reçoit un
avertissement, puis une rétrogradation de zone avec des léviathans surpuissants et une
fenêtre qui explique, puis sa cellule est effacée (accord écrit donné). Un point rouge marquerait ce qui est nouveau dans le stock (à confirmer). 4 rangs d'alliance (ADR 0042). Après sa première alliance, un joueur peut rester sans
alliance ; le chef inactif est rétrogradé où qu'il vive, puis gardé ou exclu par le nouveau
chef ; sans vice-chef, le nouveau chef est choisi parmi tous les membres ; la deuxième sanction fait
redescendre jusqu'à la première zone ; chaque alliance a un groupement, invisible, dans chaque
zone (ADR 0043). Une alliance de 10 membres ou moins peut avoir des vice-chefs, choisis par
le chef ; l'accord écrit est donné pour effacer la cellule des comptes « nourrissière » et
supprimer ces comptes s'ils récidivent (ADR 0044). Les 4 rangs comptent chef et vice-chef, il
en reste 2 à choisir ; la deuxième sanction est le bannissement, qu'il peut annuler ; le point
rouge du stock est ajouté, et seules les téléportations ont des rappels (ADR 0045) ; jusqu'à
10 membres, le chef choisit ses vice-chefs (ADR 0044). L'échelle est chef, vice-chef,
« confirmés », « novices », et le chef inactif tombe aux novices ; nous proposons les noms des
2 autres rangs et l'alliance décide ; le groupement de chaque alliance est caché ; le vote
parmi tous les membres ne vaut que sans vice-chef, et jusqu'à 10 membres le chef nomme
jusqu'à 4 vice-chefs (ADR 0051). Il garde la paire « Symbiotes » et « Spores » ; l'alliance
choisit ses noms dans une liste liée au thème du jeu, et seul le chef les change (ADR 0052). Il vise
début janvier pour la première vraie saison ;
on construit la fin de saison en parallèle, et les étapes A, D et E sont commencées le
03/12/2026 (D a sa tâche, R-141, créée le même jour ; E aura la sienne, R-142, à créer) ; la liste des noms garde la
paire E et ajoute la paire F (« Ancêtres » et « Embryons ») ; « tous deviennent des spores »
et peuvent être promus par le chef et les vice-chefs (ADR 0053).

**Encore ouvert — la fermeture et le podium.** La liste à jour de ce qui reste à lui faire
confirmer ou préciser est dans l'ADR 0053 (« Ce qui reste à préciser pour R-139 ») ; elle
remplace celles des ADR 0025 à 0045, 0051 et 0052.

**L'arbre de l'alliance** (02/12/2026, ADR 0038, tâche R-140). Les noms « L'arbre de
l'alliance », « Symbiose » et « recherche conseillée », les maturations et les quatre
recherches de la Symbiose sont gardés ; « tous les chefs » choisissent la conseillée. À lui
faire confirmer : 50 places au plus par alliance (« on pourrait fixer à 50 max non ? »),
10 alliances par monde (« Il peut y avoir 10 alliances du coup »), des alliances ouvertes plus
tôt (« Sans alliance pendant 10 jours c'est déjà beaucoup »). Le don reste sans réponse. La
liste à jour est dans l'ADR 0038 (« Ce qui reste à préciser pour R-140 »).
Suite du même jour (ADR 0039) : 50 places, qui « peut monter à 70 avec les recherches » ; le
placement automatique « rempli de joueurs actifs » chaque alliance ; le nombre d'alliances suit
le nombre de joueurs actifs, « au prorata » (10 pour 500, 6 pour 300) ; le don, « Plus ça va
plus c'est cher ». La liste à jour est désormais dans l'ADR 0039.
Fin du même jour (ADR 0040) : une alliance pleine refuse les nouveaux, « il faut faire de la
place par les recherches ou virer un membrer » ; un joueur inactif « reste dans l'alliance.
C'est au chef de décider et d'avoir un pannel pour la gestion de son alliance » ; « deux
alliances au minimum », avec « des alliances de bots qui complètent » ; le placement remplit la
moins remplie jusqu'à 50 (« D'accord ») ; l'arbre fini vers le jour 24 (« Ca me va »). La liste
à jour est désormais dans l'ADR 0040.
Suite (ADR 0041) : « on reste à 9 », lu comme « le nombre d'alliances est fixé au jour 9 » ;
un joueur est actif s'il est venu dans les 3 derniers jours, et un joueur sans alliance qui revient
est placé, « oui s'il reprogresse » ; « On complète, ya toujours 500 joueurs », un joueur qui
arrive efface un bot sans prendre sa puissance, un joueur qui part n'est pas remplacé. La liste
à jour est désormais dans l'ADR 0041.
Suite (ADR 0046) : 10 alliances de 50, joueurs et bots mêlés, « on peut tester comme cela et
voir comment ça se rempli », à revoir vers « 5000 joueurs » ; on peut laisser des membres
créer une alliance, « ça reste leur choix » ; un nouveau joueur n'a pas d'alliance tant qu'il
n'est pas prêt, puis il entre dans une alliance qui a une place (en postulant, par exemple) ; les
places 51 à 70, « Oui mais il doit postuler » ; un joueur qui revient « repostule de lui
meme ». La liste à jour est désormais dans l'ADR 0046.
Suite (ADR 0047) : la première alliance reste donnée d'office, même après le jour 9, « placé
autotmatiquement uqand meme » ; « prêt », c'est le palier 9 ; le chef et ses vice-chefs
acceptent qui postule ; « des joueurs isolés peuvent se créer une alliance », qui « ne recoit
pas de bots ». La liste à jour est désormais dans l'ADR 0047.
Suite (ADR 0048) : les joueurs isolés sont les joueurs sans alliance ; « On peut être seul et
cela coute pas grand chose, une demi journée d'économies de production quoi » ; « il peut y
en avoir beaucoup des alliances » ; une alliance de bots devient alliance de joueurs quand
celles des joueurs sont pleines ; un joueur qui ne vient plus garde sa place, aucun bot ne la
reprend. La liste à jour est désormais dans l'ADR 0048.
Suite (ADR 0049) : le prix d'une alliance est la production de 12 heures en sucre et en
briques, « oui, pas de prot » ; on la crée dès qu'on est sans alliance ; elle vient en plus
des 10, et le nombre d'alliances n'a pas de maximum. La liste à jour est désormais dans
l'ADR 0049.
Suite (ADR 0050) : « oui », le jeu ne place d'office que dans les 10 alliances du monde, et
on entre dans une alliance créée en postulant ; « oui », une alliance créée disparaît quand
son dernier membre la quitte. La liste à jour est désormais dans l'ADR 0050.

**Après une liaison à un e-mail, l'ancien compte de visiteur est effacé s'il est réellement
vide** (30/11/2026, ADR 0024). Question : « Après liaison à un e-mail, j'efface l'ancien
compte vide, une fois ses trophées déplacés ? » Réponse : « Oui, efface-le ». L'explication
qui lui a été donnée était incomplète : l'ancien compte garde bien plus que ses planches
(copies de la partie, présences, avis, vitrine, combats, votes, messages d'alliance…), et
tout cela partirait avec lui. L'accord ne vaut donc que pour un compte réellement vide : tout
ce qui est au joueur suit d'abord sa partie, puis l'ancien compte n'est effacé que s'il ne lui
reste plus rien, d'un seul coup (R-106). Les anciens comptes déjà laissés par des liaisons
passées ne sont visés par aucun accord (ils ont joué : l'ADR 0020 ne les couvre pas) : ils ne
sont pas touchés.

**Les avis sont gardés tant que le compte existe ; les compteurs d'usage, 400 jours**
(30/11/2026, ADR 0023). `avis` n'est pas purgée tant que le compte existe ; `usage_ordres` et
`usage_refus` (compteurs par jour, sans joueur) sont effacés après 400 jours. R-12 peut être
livrée en entier.

**Avec la note d'un avis, on garde le jour, le palier et la langue** (30/11/2026, ADR 0023).
Question : « garder aussi le jour, le palier et la langue, ou le chiffre seul ? » Réponse :
« on peut garder ». Le texte et tout lien avec le joueur sont toujours effacés (D5).

## Lot 1 — Ce qui peut coûter une partie à un joueur (bloquants)

### R-01 — Deux onglets ouverts ne font plus perdre la partie — fait le 30/11/2026

- **Règles :** F-06, F-04, C-16
- **Gravité :** bloquant
- **Rôle :** interface-senior
- **Fichiers :** `client/game/api.ts` (et un `client/game/session.ts` si la PR s'y prête), leurs
  tests
- **Constat :** la session n'est lue qu'une fois (`api.ts:89-95`). Un renouvellement refusé
  crée un compte anonyme neuf qui écrase la session (`api.ts:117-137`). Deux onglets suffisent.
- **Terminé quand :** test « deux `createApi` sur le même stockage » : le second relit la
  session de l'autre, aucun compte n'est créé ; renouvellements sérialisés entre onglets ; une
  session perdue mène à « retrouver ma partie par e-mail », jamais à un compte neuf.
- **Suites, rangées dans d'autres tâches :** le verrou entre onglets n'a pas de durée maximale
  (R-36) ; `forget` peut lever quand le stockage est plein, et une écriture retentée peut
  recouvrir une session plus récente rangée par un autre onglet (R-03) ; aucun code d'erreur
  ne part au serveur et les sessions perdues ne sont pas comptées (R-127) ; aucun test ne
  monte la fiche dans le DOM (R-45). Limite connue, sans remède côté client : pendant le
  passage à cette version, un onglet resté sur l'ancienne peut encore créer un compte neuf.
- **Attend :** rien
- **Écarts couverts :** socle n° 2

### R-02 — Un lien piégé ne peut plus voler une partie — fait le 30/11/2026

- **Règles :** F-06
- **Gravité :** bloquant
- **Rôle :** interface-senior (avec backend-senior pour `/reprendre`)
- **Fichiers :** `client/game/api.ts`, `client/main.tsx`, `fn` (`/reprendre`), tests
- **Constat :** toute session trouvée dans `#access_token=` est adoptée (`api.ts:67-81`,
  `main.tsx:91-97`), puis `reprendre` déplace la partie de la victime vers ce compte
  (`fn`:118-136).
- **Terminé quand :** flux PKCE (ou jeton à usage unique) ; test : `takeSessionFromHash` sans
  demande préalable rend `false` et `reprendre` n'est pas appelé.
- **Suites, rangées dans d'autres tâches :** l'échange du lien n'a pas de durée maximale,
  l'adoption de sa session ne passe pas sous le verrou entre onglets, et la fiche
  `link.notHere.title` s'affiche aussi pour un lien déjà utilisé, une réponse perdue ou un
  `error_code` vide (R-36) ; quand le morceau de la fiche ne se télécharge pas, le joueur ne
  voit aucune explication (R-04) ; les retours de lien ne sont pas comptés (R-127) ; les clés
  `o27.lien.v1` et `o27.session.precedente` et le statut du secret d'une demande (R-40) ; le
  code `error: "ancien"` de `/reprendre` (R-107). Limite connue, que D4 ne couvre pas : un
  joueur qui tape l'e-mail d'un autre puis ouvre le lien que celui-ci lui fait suivre peut
  encore perdre sa partie ; afficher l'e-mail du compte ouvert est à proposer au
  propriétaire. Les captures « ordinateur » de la relecture sont réduites par l'outil
  (388×242) : en pleine taille la prochaine fois.
- **Attend :** rien (D4 : oui)
- **Écarts couverts :** socle n° 1

### R-03 — Un stockage bloqué ou plein ne donne plus une page blanche

- **Règles :** F-19, F-05
- **Gravité :** bloquant
- **Rôle :** interface-senior
- **Fichiers :** nouveau `client/game/storage.ts`, `client/main.tsx`, `client/App.tsx`,
  `client/ui/ApexSheets.tsx`
- **Constat :** `window.localStorage` est lu sans protection dès le chargement du module
  (`main.tsx:24, 78, 92…`, `App.tsx:230, 250…`). Cookies refusés ou stockage plein : exception,
  page blanche avant React.
- **Terminé quand :** un seul module ouvre le stockage, rattrape l'accès et retombe sur un
  stockage en mémoire ; test avec un stockage dont l'accès et `setItem` lèvent ; plus aucun
  `window.localStorage` hors de ce module. Suites de R-01 : `forget` de `client/game/session.ts`
  ne lève plus quand le stockage est plein ; une écriture de session retentée ne recouvre pas
  une session plus récente rangée par un autre onglet.
- **Fait le 27/12/2026 (ADR 0222) :** un appareil qui refuse d'écrire la partie n'arrête plus le jeu
  (`client/game/store.ts`). Le reste demeure.
- **Attend :** rien
- **Écarts couverts :** écrans n° 3

### R-04 — Une erreur d'affichage propose de recharger au lieu d'une page blanche — fait le 30/11/2026

- **Règles :** F-05, F-14, C-05
- **Gravité :** bloquant
- **Rôle :** interface-senior
- **Fichiers :** nouveau `client/ui/ErrorBoundary.tsx`, `client/main.tsx`,
  `client/cell/CellCanvas.tsx`, `MapCanvas.tsx`, `OceanCanvas.tsx`, textes dans `data`
- **Constat :** aucune barrière d'erreur (`main.tsx:158-162`) : une exception de rendu démonte
  tout. `void app.init()` sans `catch` et perte du contexte WebGL non gérée : la cellule
  disparaît (`CellCanvas.tsx:47-55`).
- **Terminé quand :** barrière autour de `<App>` et de chaque vue PixiJS ; planche fixe
  `public/planches/cellule.svg` si PixiJS échoue ; test : un enfant qui lève affiche le bouton
  « Recharger ». Suite de R-02 : quand le morceau de la fiche du retour d'un lien ne se
  télécharge pas, le joueur le sait et peut réessayer (fait : `createPart`,
  `client/game/lazyPart.ts`).
- **Suites, rangées dans d'autres tâches :** après une mise en ligne, le site renvoie la
  page du jeu à la place d'un morceau disparu : « Réessayer » ne peut alors pas réussir,
  « Recharger » répare (R-41 ; depuis le 28/12/2026, `sw.js` ne garde plus cette page) ;
  le journal de `client/game/crash.ts` n'est lu par aucun code, et les erreurs hors rendu ne sont pas notées (R-127) ; la descente du plafond
  de poids (R-52). Sans tâche encore, à proposer : une planche fixe par palier (un débutant
  dont l'appareil ne peut pas animer voit une cellule avec des organites qu'il n'a pas) ;
  une autre issue que « Recharger » quand la même erreur revient à chaque chargement ; le
  cartouche de la goutte en panne recouvre le bas d'un médaillon sur téléphone.
- **Attend :** rien
- **Écarts couverts :** écrans n° 1 ; socle n° 13

### R-05 — Serveur lent ou absent : le joueur voit qu'on attend, et peut réessayer

- **Règles :** F-05, F-04
- **Gravité :** bloquant
- **Rôle :** interface-senior
- **Fichiers :** `client/game/store.ts`, `client/App.tsx`, nouveau `client/ui/SyncBadge.tsx`,
  textes dans `data`
- **Constat :** avant la première réponse, l'écran est un `<main>` vide (`App.tsx:652-654`).
  Le magasin réessaie toutes les 3 s, sans fin et sans attente croissante (`store.ts:27,
165-168`) ; la file d'ordres est invisible (`store.ts:154-170`).
- **Terminé quand :** attente croissante avec écart aléatoire (1 s à 60 s), relance au retour
  du réseau ; `getStatus()` abonnable ; écran d'attente puis « hors ligne » + « Réessayer »
  après deux échecs ; badge d'envoi toujours visible ; test avec un `Remote` qui rejette.
  Suite de R-10 : un refus pour trop de demandes (429) suit la même attente croissante, et la
  discussion n'affiche plus son message `chat.tooMany` (« Trop de messages d’un coup : attendez
  une minute. ») quand c'est une simple lecture qui est limitée. Exception : le 429 de la
  création d'un compte garde ses 15 s fixes (ADR 0218, décision 3).
- **Fait le 27/12/2026 (ADR 0218) :** la panne à la première visite se dit, avec « Recharger » ;
  la visite repart au retour du réseau. Restent l'attente croissante, `getStatus()`, l'écran
  avant la première réponse et le badge d'envoi.
- **Attend :** rien
- **Écarts couverts :** écrans n° 2, 18 ; socle n° 4

### R-06 — Un site resté ouvert propose de recharger quand le serveur est plus récent — fait le 04/12/2026

- **Règles :** C-16, F-04
- **Gravité :** bloquant
- **Rôle :** interface-senior
- **Fichiers :** `client/game/api.ts`, `client/game/store.ts`, écran de mise à jour, textes
- **Constat :** `deserializeState` refuse toute version > 11 (`core/player.ts:1024-1033`). Le
  jour où le serveur enverra la version 12, un onglet ouvert renverra ses ordres toutes les 3 s
  pour toujours, sans rien dire (`api.ts:195-201`).
- **Terminé quand :** erreur typée `clientTooOld` ; le magasin passe à l'état « mise à jour » et
  l'écran propose « Recharger » ; test : un état de version 99 ne déclenche aucun réessai.
- **Attend :** rien (doit sortir avant R-08)
- **Écarts couverts :** socle n° 3

### R-07 — Revenir après une longue absence ne bloque plus la partie — fait le 30/11/2026

- **Règles :** B-22, B-21
- **Gravité :** bloquant
- **Rôle :** backend-senior
- **Fichiers :** `core/advance.ts`, `core/apply.ts`, `core/rivals.ts`, tests
- **Constat :** chaque naissance de cellule fait un tour complet de la boucle d'`advance`
  (`advance.ts:298, 362-363`), sans plafond. Après le jour 27, minuits et attaques de robots
  restent des événements (`advance.ts:305-308`, `rivals.ts:635-640`).
- **Terminé quand :** naissances par lots (`troopBorn` garde son nom et gagne `count`,
  facultatif : C-16) ; plus rien de programmé après la saison ; le test `budget.test.ts`
  compte les tours de boucle (ADR 0019). Ce que la tâche livre vraiment : les naissances par
  lots hors famine (pendant la crise, un lot s'arrête quand la production change), et plus
  rien après la saison. La famine en régime permanent passe à R-137 : la ligne B-22 reste dans
  `controles_a_construire`.
- **Attend :** rien
- **Écarts couverts :** moteur n° 2, 8

### R-08 — Une sauvegarde change de version quand sa forme change

- **Règles :** B-20, C-16, B-27
- **Gravité :** bloquant
- **Rôle :** backend-senior
- **Fichiers :** `core/types.ts`, `core/player.ts`, nouveau `packages/core/fixtures/saves/`
- **Constat :** la version est restée à 11 alors qu'au moins 8 champs sont arrivés
  (`types.ts:387`, `player.ts:1054`). Un retour à la version d'avant perdrait ces champs. Les
  « anciennes sauvegardes » des tests sont refaites à partir d'aujourd'hui (`hunt.test.ts:621`).
- **Terminé quand :** version 12 et table des versions dans `deserializeState` ; un test fige
  la liste des clés de `serializeState` avec sa version ; livre le contrôle **B-20 « un exemple
  figé de chaque version de sauvegarde »** (fichiers jamais régénérés).
- **Attend :** R-06 en ligne
- **Écarts couverts :** moteur n° 1, 9

### R-09 — Quitter sa bannière demande une confirmation

- **Règles :** F-13
- **Gravité :** bloquant
- **Rôle :** interface-senior
- **Fichiers :** nouveau `client/ui/ConfirmButton.tsx`, `client/ui/AllianceSheet.tsx`,
  `client/ui/PoliticsPanel.tsx`, liste des ordres dans `data`
- **Constat :** « Rejoindre » une autre bannière (`AllianceSheet.tsx:371-380`) part en un toucher,
  sans retour possible. Le compagnon n'existe plus (ADR 0170).
- **Terminé quand :** liste des ordres destructeurs dans `data` ; confirmation en deux temps qui
  dit ce qui sera perdu ; livre le contrôle **F-13 « chaque ordre irréversible passe par la
  confirmation »**.
- **Attend :** rien
- **Écarts couverts :** écrans n° 4, 5

### R-10 — Chaque chemin du serveur a sa limite de débit — fait le 30/11/2026

- **Règles :** B-08
- **Gravité :** bloquant
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration (`debits`, `prendre_jeton`), `data` (limites chiffrées),
  `server/service.ts`, `fn`, `supabase/tests/acces.sql`
- **Constat :** aucune limite sur `/etat`, `/ordre`, `/fils`… (`fn`:108-545) : un script en
  boucle charge la base de tous. `donner_avis` et `ecrire_message` comptent puis écrivent sans
  verrou (`mig/20261125000001`:218).
- **Terminé quand :** limites écrites dans `data`, tenues par la base, vérifiées avant tout autre
  travail, réponse `tooMany` ; verrou avant le comptage ; livre le contrôle **B-08 « un test de
  limite de débit par chemin du serveur »**.
- **Suites, rangées dans d'autres tâches :** une demande sans session valide n'a pas de limite,
  et les refus pour trop de demandes ne sont pas comptés (R-22, faite) ; aucun essai à deux sessions
  ne lance deux envois en même temps, et le test du verrou de `ecrire_message` passe même
  sans l'appel qu'il vise (R-15) ; l'attente du client sur un refus (R-05) ; les étapes de la
  CI que `pnpm check` ne lance pas (R-122). Les chiffres des limites sont une proposition
  technique : le propriétaire n'a rien décidé à leur sujet.
- **Attend :** rien
- **Écarts couverts :** serveur n° 1, 22

### R-11 — Un monde a 500 places et la base le tient — fait le 30/11/2026

- **Règles :** B-14, B-12
- **Gravité :** bloquant
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration (`prendre_place`, `lire_foule`, colonne `monde`), `data`
  (taille du monde), `core/crowd.ts`, `server/war.ts`, ADR de répartition
- **Constat :** les places ne sont pas plafonnées (`mig/20261123000004`:6-23) ; `lire_foule`
  renvoie toutes les vitrines sans `limit` (`mig/20261128000001`:163-204) ; au-delà de 1 000,
  des humains deviennent invisibles (`crowd.ts:11`).
- **Terminé quand :** `lire_foule` bornée ; ADR ; livre le contrôle **B-14 « un monde plein
  refuse un joueur de plus »** (501 appels à `prendre_place`).
- **Suites, rangées dans d'autres tâches :** les chemins gardés pour le serveur d'avant les
  mondes, dont l'ancienne `lire_foule` sans borne (R-138) ; le test serveur de deux premières
  visites simultanées (R-104) ; un essai à deux sessions de `prendre_place` (R-15). Le
  propriétaire n'a décidé que D2 : tout le reste de la répartition est une proposition
  technique, et l'ADR 0022 liste huit points qui lui reviennent (voir « Encore ouvert — les
  mondes »).
- **Attend :** rien (D2 : un autre monde)
- **Écarts couverts :** serveur n° 2

### R-12 — Les tables qui grossissent sont purgées chaque nuit

- **Règles :** B-13, B-27
- **Gravité :** bloquant
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration (`purger()`, `pg_cron`, index `ordres (recu_le)`),
  `supabase/tests/acces.sql`
- **Constat :** aucune purge pour `ordres`, `presences`, `attaques`, `espionnages`, `renforts`,
  `prises`, `votes_chef`, `guerres`, `vitrines` (`mig/20261123000001`:20-26,
  `mig/20261127000001`:8-69). `ordres` seule atteindra des milliards de lignes.
- **Terminé quand :** durées écrites dans `data` comme décidées ; livre le contrôle **B-13 « un
  test de purge pour chaque table qui grossit »**.
- **Attend :** rien. Durées décidées : `ordres` 7 jours, `presences` 400 jours ; `attaques`,
  `espionnages`, `renforts`, `prises`, `votes_chef`, `guerres` et `vitrines` 30 jours après la
  fin de leur saison (ADR 0018 et 0020) ; `usage_ordres` et `usage_refus` 400 jours ; `avis`
  n'est pas purgée tant que le compte existe (ADR 0023)
- **Écarts couverts :** serveur n° 3

## Lot 2 — Serveur et base : tenir la charge

### R-13 — Votes, guerres, prises et vitrine s'écrivent avec l'état, d'un seul coup

- **Règles :** B-06, B-07, B-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration (`enregistrer` reçoit `p_effets`), `server/service.ts`,
  `server/politics.ts`, `fn`
- **Constat :** vote, guerre, paix, espionnage et file d'attaque s'écrivent après l'état, hors
  transaction (`service.ts:141-154`) ; le chef est revérifié en SQL et le refus ignoré
  (`politics.ts:24-26`). Prises et vitrine passent par `later()` (`fn`:447, 472-482).
- **Terminé quand :** test : un effet refusé refuse l'ordre, état inchangé ; `later()` ne sert
  plus qu'à la mesure d'audience ; le chef se décide dans `core` seulement.
- **Attend :** rien
- **Écarts couverts :** serveur n° 4, 5

### R-14 — Un combat illisible ne bloque plus la file des combats

- **Règles :** B-28, B-12
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration (`attaques_dues` : `for update skip locked`, `essais`),
  `server/war.ts`, tests
- **Constat :** toutes les visites rejouent le même combat (`war.ts:185-197`) ; un combat qui
  lève reste `en_route` et bloque la file de la saison (`mig/20261127000001`:160-181).
- **Terminé quand :** livre le contrôle **B-28 « une ligne empoisonnée ne bloque pas la file »**.
- **Attend :** rien
- **Écarts couverts :** serveur n° 9

### R-15 — Deux combats croisés ne se bloquent plus l'un l'autre

- **Règles :** B-29, B-06, C-10
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration (`regler_attaque`), `server/war.ts`, `supabase/tests/`
  (essais à deux sessions par `dblink`), `server/war.test.ts`
- **Constat :** `regler_attaque` verrouille dans l'ordre reçu (`mig/20261127000001`:216-224) ;
  `40P01` n'est pas rattrapé. Aucun test d'ordres simultanés en base, ni de `settle` qui lève.
- **Terminé quand :** verrous par identifiant croissant ; livre le contrôle **B-29 « verrous
  par identifiant croissant, test à deux sessions »** ; tests deux `enregistrer` simultanés et
  `war.settle` / `politics.vote` qui lèvent. Suites de R-10 : un essai à deux sessions où deux
  envois partent en même temps vers `ecrire_message` et `donner_avis` (un seul passe la
  limite) ; le test du verrou de `ecrire_message` refait avec un joueur qui n'a encore rien
  écrit. Suite de R-11 : un essai à deux sessions de `prendre_place` sur la même saison : deux
  joueurs qui prennent une place en même temps n'obtiennent pas la même ; le 500ᵉ et le 501ᵉ,
  arrivant en même temps, ouvrent un seul deuxième monde.
- **Attend :** rien
- **Écarts couverts :** serveur n° 10, 18

### R-16 — Le site part après le serveur, vérifié par un vrai joueur de test

- **Règles :** B-27, C-16, C-05
- **Gravité :** majeur
- **Rôle :** tests-qualite
- **Fichiers :** `ci.yml` (avec ADR : fichier de la barrière)
- **Constat :** site et serveur partent en parallèle (`ci.yml`, `deploy` et `deploy-server`
  ont les mêmes `needs`) ; le contrôle ne vérifie qu'un 401 ; aucun retour arrière.
  `pages project create … || true` avale toute erreur ; sans secrets, la CI reste verte.
- **Terminé quand :** `deploy` attend `deploy-server` ; retour à la fonction précédente si le
  contrôle échoue ; livre le contrôle **B-27 « joueur de test après la mise en ligne, le site
  après le serveur »** ; sur `main`, des secrets absents font échouer le job.
- **Avancement (24/12/2026, ADR 0180) :** le site attend le serveur, et un essai de la barrière le garde. Restent le
  joueur de test, le retour arrière et les secrets absents.
- **Attend :** rien
- **Écarts couverts :** serveur n° 11 ; données n° 31

### R-17 — Toute entrée est bornée, corps compris

- **Règles :** B-02
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `data/schema.ts` (`ResumeRequestSchema`, `DeleteRequestSchema`),
  `server/` (lecture bornée du corps), `fn`, `scripts/try-function.cjs`
- **Constat :** `request.json()` lit tout le corps sans plafond (`fn`:119, 140, 243…) ;
  `/reprendre` et `/supprimer` n'ont pas de schéma (`fn`:121, 141).
- **Terminé quand :** corps > 8 Kio refusé avant lecture ; livre le contrôle **B-02 « un test
  entrée invalide et corps trop gros par chemin »**.
- **Attend :** rien (plus simple après R-97)
- **Écarts couverts :** serveur n° 6

### R-18 — Le serveur ne répond qu'aux adresses du jeu

- **Règles :** B-17
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `fn` (ou `server/` après R-97), `scripts/try-function.cjs`
- **Constat :** `Access-Control-Allow-Origin: *` (`fn`:31-35).
- **Terminé quand :** liste fermée lue dans l'environnement, `Vary: Origin` ; test : une
  origine étrangère ne reçoit pas l'en-tête.
- **Attend :** rien
- **Écarts couverts :** serveur n° 7

### R-19 — Chaque appel à la base a une durée maximale

- **Règles :** B-15
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `fn`, `server/` (adaptateurs), `scripts/try-function.cjs`
- **Constat :** ni l'auth, ni `rpc`, ni `from` n'ont de durée maximale (`fn`:87, 113, 154, 293,
  399-437).
- **Terminé quand :** `abortSignal` sur chaque appel, réponse `busy` (503 + `Retry-After`) ;
  test avec une fausse base qui ne répond jamais.
- **Attend :** rien
- **Écarts couverts :** serveur n° 12

### R-20 — Le jeton se vérifie sur place, la saison se garde une minute

- **Règles :** B-12, B-30
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `fn`, `server/` (cache de saison borné)
- **Constat :** chaque requête appelle l'auth par le réseau (`fn`:113) puis relit la saison
  (`fn`:216-222) : deux allers-retours fixes avant le jeu.
- **Terminé quand :** vérification locale du jeton ; saison en mémoire d'instance, bornée en
  durée (60 s), même résultat mémoire vidée (test).
- **Attend :** rien
- **Écarts couverts :** serveur n° 13

### R-21 — Les statistiques ne relisent plus toute la base

- **Règles :** B-12, B-14, B-13
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration (`stats_jour`, index `messages_alliance (cree_le)`)
- **Constat :** `statistiques` compte `auth.users` et lit le jsonb de tous les états à chaque
  appel (`mig/20261125000001`:240-361) ; `ecrire_message` balaie tous les vieux messages à
  chaque message (`mig/20261128000001`:233).
- **Terminé quand :** statistiques pré-agrégées la nuit ; purge des messages déplacée dans
  `purger()` ; test SQL.
- **Attend :** R-12
- **Écarts couverts :** serveur n° 14

### R-22 — Les comptes anonymes sont limités et nettoyés — fait le 26/12/2026 (ADR 0214)

- **Règles :** B-08, B-13, C-09
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `supabase/config.toml`, nouvelle migration (`transferer`, `purger()`)
- **Constat :** comptes anonymes illimités et jamais effacés (`config.toml`:7-9) ; après
  `/reprendre`, le compte vide reste pour toujours (`fn`:118-137).
- **Terminé quand :** limite par adresse ; purge, après 30 jours, des comptes de visiteurs qui
  n'ont jamais eu ni partie ni planche du Muséum (ADR 0020) ; tests SQL, dont un qui montre
  qu'un ancien compte laissé par une liaison à un e-mail n'est pas purgé (il a joué). L'ancien
  compte d'une liaison à venir est l'affaire de R-106 (ADR 0024). Suites de R-10 : une
  demande sans session valide est limitée elle aussi (aujourd'hui elle coûte un appel au
  service des comptes, sans limite) ; les refus pour trop de demandes sont comptés par jour
  et par chemin, sans donnée personnelle (C-17).
- **Fait :** 60 comptes par heure et par adresse, posés par la mise en ligne ; `purger_visiteurs`,
  30 jours après la création et après le dernier appel connu ;
  le jeton de débit pris avant la vérification de la session ; un joueur
  arrêté compte une fois par fenêtre et par chemin dans `usage_refus`. Livrée
  sans attendre R-12 : `purger()` n'existe pas encore, la purge suit celles qui existent.
- **Fait ensuite :** un nouveau joueur refusé lit pourquoi il attend (F-05, ADR 0218).
- **Reste :** un
  visiteur effacé qui revient lit que sa partie ne s'ouvre plus, alors qu'il n'en a jamais eu :
  côté client, retenir si l'appareil a déjà reçu une partie, et sinon ouvrir un compte neuf sans
  cette fiche ; les comptes créés avant cette mise en ligne ne sont pas dans
  `comptes_ayant_joue`, la date `depuis` seule les protège, et ils ne sont jamais purgés ;
  l'ancien compte d'une liaison est l'affaire de R-106, et n'est marqué que si sa partie est née
  après cette mise en ligne.
- **Attend :** rien
- **Écarts couverts :** serveur n° 15

### R-23 — Supprimer son compte efface aussi le texte de ses avis — fait le 29/12/2026

- **Règles :** C-09
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration, `supabase/tests/acces.sql`
- **Constat :** les avis restaient après suppression, texte libre compris
  (`mig/20261125000001`:47, `acces.sql`:961-963).
- **Terminé quand :** test : après suppression, aucun avis de ce joueur n'a de texte ni de
  lien ; il reste la note, le jour (`jour` et `jour_saison`), le palier et la langue ;
  `cree_le`, qui porte l'heure exacte, est ramenée au jour ; les textes d'avis de comptes
  déjà supprimés sont effacés.
- **Attend :** rien (D5 : le texte et le lien sont effacés — ADR 0020 ; la note, le jour, le
  palier et la langue restent — ADR 0023)
- **Écarts couverts :** serveur n° 16

### R-138 — Retirer les chemins gardés pour le serveur d'avant les mondes

- **Règles :** B-14, B-11, B-12
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration (`prendre_place`, `place_de`, `trouver_attaque`,
  `prendre_gisement`, `lire_foule`, `voix_des_bannieres`), `supabase/tests/acces.sql`, ADR 0022
- **Constat :** pour que le serveur en ligne continue de marcher pendant la mise en ligne de
  R-11, la migration `20261130000005` garde des chemins d'avant les mondes :
  `prendre_place` appelable sans joueur ni taille de monde (une place sans plafond, refusée
  dès qu'un deuxième monde est ouvert, pour qu'un ancien serveur ne donne pas une place du
  monde 2 à un joueur rangé au monde 1) ; `p_joueur` facultatif (« monde 1 ») pour
  `place_de`, `trouver_attaque` et `prendre_gisement` ; `lire_foule (bigint)` et
  `voix_des_bannieres (bigint)`, inchangées, qui lisent tous les mondes d'une saison sans
  borne (relecture de R-11 par le gardien).
- **Terminé quand :** une nouvelle migration, jouée après la mise en ligne du serveur de R-11,
  rend `p_joueur` et `p_taille` obligatoires pour `prendre_place` et `p_joueur` pour les
  trois autres, et supprime `lire_foule (bigint)` et `voix_des_bannieres (bigint)` ; tests
  SQL : l'ancien appel est refusé, aucune lecture de la foule sans borne ne reste ; ADR 0022 mis
  à jour.
- **Attend :** R-11 en ligne
- **Écarts couverts :** aucun des rapports — relecture de R-11

### R-143 — `transferer` verrouille les deux parties dans un ordre fixe — fait le 25/12/2026

- **Règles :** B-29
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** nouvelle migration (`transferer`), `supabase/tests/acces.sql`
- **Constat :** `transferer` verrouille la partie du compte (`p_vers`), puis celle de
  l'anonyme (`p_de`), et non par identifiant croissant. Depuis la tâche A2 de R-139,
  `ecrire_lot_fige` verrouille plusieurs parties d'un lot par joueur croissant : un
  transfert qui croise un lot en cours d'écriture peut s'attendre en croix avec lui. La base le
  détecte et annule l'une des deux opérations, qui sera refaite ; rien ne se perd. L'écart
  existait avant A2 (migration du 30/11/2026), A2 ne l'aggrave pas (relecture d'A2 par le
  gardien, 03/12/2026).
- **Terminé quand :** `transferer` verrouille d'abord les deux parties par identifiant
  croissant, avant toute écriture ; même signature et même réponse (B-11) ; test SQL.
- **Fait :** `20261225000001_relire_le_titre_d_apex.sql` (ADR 0187), avec un défaut trouvé en le relisant : deux demandes
  en même temps effaçaient la place et la partie figée que la première venait d'amener. Essais à deux sessions dans
  `supabase/tests/deux-sessions.cjs`.
- **Attend :** rien
- **Écarts couverts :** aucun des rapports — relecture de la tâche A2 de R-139

## Lot 3 — Moteur et données

### R-24 — Une sauvegarde abîmée donne une erreur propre, plus une panne

- **Règles :** B-31, C-05, B-15
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/player.ts`, `core/apply.ts`, `core/ocean.ts`, `server/service.ts`
- **Constat :** `deserializeState` lève environ 45 `TypeError` sans code (`player.ts:459-1051`),
  non rattrapées par le serveur (`service.ts:120-123`) : erreur 500 à chaque visite. `migrate`
  appelle `cellIn` pour qu'il lève (`apply.ts:213-214`).
- **Terminé quand :** résultat typé `corruptSave` ; `zoneClosed` au lieu de l'exception ; livre
  le contrôle **B-31 « relecture d'états abîmés sans exception »** (fast-check).
- **Attend :** rien
- **Écarts couverts :** moteur n° 10, 20

### R-25 — Les pertes d'une armée se comptent en une fois

- **Règles :** B-22
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/hunt.ts`, `core/advance.ts`, `core/leviathan.ts`, tests
- **Constat :** les pertes sont retirées une cellule à la fois (`hunt.ts:120-127`,
  `advance.ts:80-84`, `leviathan.ts:108-112`) : 5 millions de tours pour une grosse défense.
- **Terminé quand :** test d'équivalence sur petites armées (fast-check) ; un million de
  cellules dans un temps fixe.
- **Attend :** rien
- **Écarts couverts :** moteur n° 7

### R-26 — Qui attaque suit les caractères ; l'issue ne dépend jamais de la graine

- **Règles :** B-25 ; décisions du propriétaire (ADR 0073, décision 3)
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/incoming.ts`, `core/character.ts`, tests, `docs/equilibrage/journal.md`
- **Constat :** l'attaquant est tiré parmi des voisins de forces différentes : à défense
  égale, l'issue dépendait de la graine. Le propriétaire veut des organismes « difficiles à
  prédire » (ADR 0073) : le tirage reste, mais il ne choisit que l'attaquant.
- **Terminé quand :** le tirage du prochain attaquant est pondéré par le caractère de chacun
  (le pillard vient souvent, le paisible presque jamais, l'opportuniste quand le joueur a sorti
  ses troupes, le défensif riposte) ; le contrôle **B-25** vérifie qu'à attaquant et forces
  donnés, l'issue ne dépend pas de la graine, pour les raids, les défenses et les duels ;
  mesuré par les robots.
- **Fait :** le tirage pondéré et le contrôle B-25 **des défenses**
  (`packages/core/src/incoming.test.ts` : « à attaquant et forces donnés, même issue quelle
  que soit la graine »), livrés avec l'ADR 0073. Restent les contrôles B-25 des raids et des
  duels.
- **Attend :** rien
- **Écarts couverts :** moteur n° 4

### R-27 — Les chasses suivent la règle décidée pour le hasard

- **Règles :** B-25, B-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/hunt.ts`, `data/balance.ts`, `core/hunt.test.ts`, journal d'équilibrage
- **Constat :** l'issue d'une chasse est tirée (`hunt.ts:225-229`) ; le test vérifie même que
  « le sort décide » (`hunt.test.ts:395`). Chances bornées, multiplicateurs et pertes écrits en
  dur (`hunt.ts:61, 71, 80-81`).
- **Terminé quand :** plus aucun tirage dans l'issue d'une chasse (D1, ADR 0018) : le contrôle
  B-25 de R-26 couvre aussi les chasses ; les chiffres viennent de `BALANCE.hunt` ; la
  spécification du palier 4 est réécrite ; le journal d'équilibrage note la mesure avant et
  après.
- **Attend :** R-26 (D1 : pas de tirage)
- **Écarts couverts :** moteur n° 3, 15
- **Fait :** livré le 07/12/2026, à la demande du propriétaire (« Enlevons ce hasard »), sans
  attendre R-26. Plus aucun tirage dans l'issue d'une chasse : le groupe gagne s'il est plus fort
  que la proie, et toucher double sa force (`BALANCE.hunt.strikeAttackPercent`). Le test
  « même chasse, toute graine, même issue » est dans `core/hunt.test.ts` ; R-26 le reprendra
  dans le contrôle B-25 commun. Spécification du palier 4 réécrite, mesure au journal.

### R-28 — La mémoire des anneaux de l'océan est bornée

- **Règles :** B-30, B-14
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/ocean.ts`, test
- **Constat :** `ringCache` (`ocean.ts:73, 109`) garde une entrée par monde et par zone, sans
  jamais se vider.
- **Terminé quand :** test : 10 000 graines, taille de la mémoire sous un plafond.
- **Attend :** rien
- **Écarts couverts :** moteur n° 5

### R-29 — Les mémoires de calcul du moteur passent par un seul module sûr

- **Règles :** B-30, B-19
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** nouveau `core/memo.ts`, `rivals.ts`, `power.ts`, `contest.ts`, `crowd.ts`,
  `ocean.ts`, `banners.ts`, `alliance.ts`, `world.ts`, `predators.ts`, `events.ts`…
- **Constat :** environ 20 mémoires dans des `let` de module, à clé écrite à la main
  (`rivals.ts:146-147`, `power.ts:192-202`, `crowd.ts:18-21`…). Rien ne prouve que le résultat
  est le même sans elles.
- **Terminé quand :** livre le contrôle **B-30 « mémoires de calcul bornées, même résultat
  mémoire vidée »** (lint : pas de `let`/`Map` de module hors `memo.ts`).
- **Attend :** R-28
- **Écarts couverts :** moteur n° 6

### R-30 — Le palier d'une mécanique ne s'écrit que dans la table de déblocage

- **Règles :** B-23
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/stats.ts`, `rivals.ts`, `versus.ts`, `alliance.ts`, `events.ts`,
  `quests.ts`, `contest.ts`, `power.ts`, `drills.ts`, `apex.ts`, `genes.ts`, `data/balance.ts`
- **Constat :** le moteur ouvre des mécaniques entières par `BALANCE.x.tier` (`stats.ts:114`,
  `rivals.ts:194`, `versus.ts:139`…), en plus de `UNLOCKS`.
- **Terminé quand :** paliers de mécanique lus dans `UNLOCKS` ; test : chaque `tier` de contenu
  est au moins celui de sa mécanique.
- **Attend :** rien
- **Écarts couverts :** moteur n° 11

### R-31 — Les tests de propriétés jouent tous les ordres, jusqu'au palier 12

- **Règles :** B-19, B-21
- **Gravité :** majeur
- **Rôle :** tests-qualite
- **Fichiers :** `core/engine.test.ts` (ou un générateur partagé)
- **Constat :** les propriétés ne lancent que des ordres des paliers 0 à 5
  (`engine.test.ts:281-374`), sans foule.
- **Terminé quand :** générateur construit depuis `ORDER_TYPES` ; un test échoue si un type
  d'ordre n'a pas de générateur.
- **Attend :** rien
- **Écarts couverts :** moteur n° 12

### R-32 — La taille d'une partie reste bornée après une saison

- **Règles :** B-21
- **Gravité :** majeur
- **Rôle :** tests-qualite
- **Fichiers :** `bots/` ou `core/` (test d'une saison jouée)
- **Constat :** aucun test de taille de l'état après une saison simulée.
- **Terminé quand :** livre le contrôle **B-21 « taille de l'état après une saison simulée »**.
- **Attend :** R-07
- **Écarts couverts :** moteur n° 13

### R-33 — Le schéma refuse une donnée d'équilibrage incohérente

- **Règles :** B-24
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `data/schema.ts` (`superRefine` par bloc), `data/data.test.ts`
- **Constat :** `min ≤ max`, zones qui rétrécissent, ligues croissantes, récompenses, paliers de
  l'APEX… ne sont pas vérifiés entre champs (`schema.ts:326-327, 352-353, 409-410…`).
- **Terminé quand :** un test « donnée incohérente refusée » par bloc.
- **Attend :** rien
- **Écarts couverts :** données n° 10

### R-34 — Aucun chiffre d'équilibrage écrit dans un texte

- **Règles :** B-24, C-15
- **Gravité :** majeur
- **Rôle :** backend-senior (avec interface-senior pour l'affichage)
- **Fichiers :** `data/i18n/fr.ts`, `data/i18n/en.ts`, écrans qui remplissent les trous
- **Constat :** des dizaines de chiffres en toutes lettres (« 3 jours », « palier 6 », « 5 % »…,
  `fr.ts:142-143, 169, 304-310…`). Au premier rééquilibrage, le texte mentira.
- **Terminé quand :** paramètres remplis depuis `BALANCE` ; test : aucun chiffre dans `fr`/`en`
  hors liste blanche.
- **Attend :** rien
- **Écarts couverts :** données n° 11

### R-139 — La saison se ferme le jour 28 et montre son podium

- **Règles :** B-22 (ADR 0019, point 2) ; décision du propriétaire du 30/11/2026 (ADR 0023)
- **Gravité :** majeur
- **Rôle :** `equilibrage` et `memoire-ancien-jeu` pour la spécification, puis
  `backend-senior` et `interface-senior`
- **Fichiers :** une spécification dans `docs/specs/` d'abord ; elle dira les fichiers du
  moteur, du serveur et de l'écran
- **Constat :** le propriétaire veut : « Fermeture du server le jour 28. Podium des meilleurs
  joueurs, alliances, apex et choix réalisés. » Aujourd'hui, après la clôture du jour 27, la
  production, les chantiers, les naissances et les expéditions continuent, les ordres sont
  acceptés, et aucun podium n'existe.
- **Réponses du propriétaire (ADR 0024) :** le serveur ferme « après le jour 27 » (lecture :
  au minuit qui clôt le jour 27) ; pendant une semaine, le joueur ouvre encore le jeu, voit sa
  cellule et le podium sans jouer, et parle avec son alliance ; le podium est celui de toute
  la saison, tous mondes confondus ; il montre les choix qui ont mené chaque organisme à sa
  forme finale (lecture) ; chaque mois, un nouveau serveur lance une saison (première réponse,
  à confirmer).
- **Messages du propriétaire (ADR 0025) :** deux classements, « classement du server + un
  classement saison » ; « Le joueur » (lu : le premier) reçoit une médaille d'honneur et « un
  skin de cellule gold qui se voit sur la map et sur sa cellule » ; « argent pour le second,
  bronze pour le troisième » ; après la semaine d'ouverture, « Il peut y avoir un récap des
  temps forts de la saison » en boucle (première réponse, à confirmer) ; un lien d'inscription
  à la saison suivante, et des amis qui se regroupent après avoir rejoint une alliance. Si
  médailles et apparence durent au-delà de la saison, elles suivent le compte du joueur
  (R-106) et survivent à l'effacement des tables de saison (R-12). L'apparence ne cache ni la
  cellule ni ses niveaux (F-14, charte). Ce qui reste à trancher : ADR 0053, « Ce qui reste à
  préciser pour R-139 ».
- **Réponses du propriétaire (ADR 0026 et 0027) :** les 16 questions ont une réponse ; ce qui
  reste à trancher est dans l'ADR 0053, qui remplace les listes des ADR 0025 à 0045, 0051 et 0052.
  Un nom choisi et un code pour chaque joueur (ADR 0028 ; sans code depuis l'ADR 0228). Amis « un peu éloignés » (ADR 0032) ; déplacements légers,
  lents et coûteux (ADR 0029). Téléportation près du chef après l'alliance (ADR 0030), gratuite et immédiate (ADR 0031), valable 3 jours ; une autre offerte en montant d'étage ;
  coordonnées sur la carte (ADR 0032). Boutique d'apparences, modèle économique (ADR 0033). Un « stock » à ouvrir, rappels par
  messages (ADR 0034). Paiement après le mois de test et le lancement en réel ; chef plus profond et inactif
  retiré (ADR 0035). 24 h sans alliance, liens qui montent ensemble, vice-chefs, bannissement
  des comptes multiples (ADR 0036). Rangs d'alliance, avertissement, cellule effacée et non
  le compte, rappels, coin « amis » (ADR 0037). Inscription d'office pour la première alliance
  seulement, chef rétrogradé, vice-chefs, ordre des sanctions, point rouge du stock, 4 rangs
  (ADR 0042). Rester sans alliance, chef rétrogradé où qu'il vive, vote parmi tous les
  membres, retour à la première zone, groupement dans chaque zone (ADR 0043). Vice-chefs d'une petite alliance, accord pour les
  comptes « nourrissière » (ADR 0044). 4 rangs, bannissement, point rouge du stock (ADR 0045).
  Échelle des rangs, noms proposés par nous et choisis par l'alliance, groupement caché, vote
  et vice-chefs d'une petite alliance (ADR 0051). Paire « Symbiotes » et « Spores », liste liée au thème, seul le chef change
  les noms (ADR 0052). Début janvier, chantier en parallèle (étapes A, D et E
  commencées), paires E et F, « tous deviennent des spores » et promotion par le chef et les
  vice-chefs (ADR 0053).
- **Découpage en étapes (03/12/2026)** : la fin de saison se construit en parallèle (ADR 0053,
  section 2 : « On va essayer en parallèle »), pour ouvrir la première vraie saison « Dans
  l'idée debut janvier » (ADR 0053, section 1 ; lecture, à confirmer : début janvier 2027, une
  intention qui peut bouger). Le découpage est une **proposition, pas de lui** (ADR 0053,
  section 2), repris dans la spécification (partie 14) :
  - **A, la saison se ferme** : arrêt à `F`, parties figées par lots, classement de la saison
    et podium comptés sans hasard, écran de fermeture — en cours depuis le 03/12/2026, une
    branche par tâche ;
  - **B, la saison suivante** : une place par saison, lien d'inscription, semaine de
    discussion, médaille et apparence, récapitulatif ; après A, plus tard ;
  - **C, la vie d'alliance** : rangs, vice-chefs, chef inactif, vote, groupement caché, avec
    l'arbre d'alliance (R-140) ;
  - **D, le stock et les téléportations** : une tâche R-141, à créer dans le plan, commencée
    dans une autre session ;
  - **E, la lutte contre la triche** : une tâche R-142, à créer dans le plan, commencée dans
    une autre session ;
  - **F, la boutique** : après le lancement en réel (ADR 0036).

  Les questions de l'étape A ont reçu leurs réponses le 03/12/2026 (ADR 0056 ; spécification,
  partie 12 bis) : le podium APEX montre « Un par lignée » (tâche A4) ; la saison de test, il
  dit « La laisser fermer » le 20/12/2026 ; sa réponse sur le changement d'heure laisse deux
  lectures, à lui faire confirmer avant la saison de mars 2027.

  **L'heure de fermeture de la saison en ligne (tâche A1, 03/12/2026).** La saison en ligne a
  commencé le 23/11/2026 entre 20 h 59 et 21 h 10, heure de Paris (lu dans les heures de la
  CI qui a appliqué la migration de la première saison, entre 19 h 59 min 32 s et 20 h 10 min
  23 s UTC ; la ligne de `saisons` elle-même n'est pas lisible de l'extérieur). Elle ferme
  27 jours plus tard : **le 20/12/2026 entre 20 h 59 et 21 h 10, heure de Paris**. Après
  cette heure, une fois A1 en ligne, les ordres sont refusés (`closed`) et chaque partie
  reste figée à la fermeture. Lue en ligne le 03/12/2026 dans la partie de test (ADR 0056,
  section 1) : `seasonStart` = 1795464623278, soit **le 20/12/2026 à 21 h 10 min 23 s, heure
  de Paris**.

  **La mesure de la clôture (relecture de la tâche A2, 03/12/2026).** Les parties à figer,
  figées et mises de côté (spécification, partie 13) se lisent sur l'écran du gardien au plus
  tard avec la tâche A4 : tant que l'appel planifié n'existe pas (spécification, partie 4.3,
  point 8), c'est elle qui montre qu'une clôture attend.

  **Le podium (tâche A4, 03/12/2026).** Après son lot à figer, chaque requête fait un pas de la
  clôture : compter un monde, faire avancer le podium, ou numéroter un lot de rangs de la
  saison ; le chemin `podium` lit ensuite le podium et la ligne du joueur. La mesure de la
  clôture est sur l'écran du gardien. Le test à deux sessions de B-29 reste à construire :
  l'ordre des verrous du décompte est relu par le gardien. Les lignes de travail du podium
  partent 30 jours après la fin avec les parties figées, le podium reste.

  **L'écran de fermeture (tâche A5, 03/12/2026).** Le jour 27, le haut de l'écran dit l'heure de
  la fermeture et le temps qui reste. Dès la fermeture, l'écran de fermeture remplace le jeu :
  plus aucun bouton d'action, la cellule figée, la planche, le podium (les premiers, les
  alliances, le premier de chaque catégorie, l'APEX de chaque lignée, les lignées sorties des
  eaux), puis la place du joueur et la discussion de son alliance. Tant que le podium se compte,
  il le dit ; une panne aussi. Il se vérifie en ligne le 20/12/2026 ; d'ici là, par les tests et
  par captures avec des chiffres simulés.

- **Terminé quand :** la spécification est écrite et acceptée par le propriétaire ; le jour 28
  venu, le serveur est fermé comme elle le dit et l'écran montre le podium ; tests du moteur
  et du serveur ; captures téléphone et ordinateur.
- **Attend :** rien pour écrire la spécification ; elle fera préciser au propriétaire ce que
  ses réponses ne disent pas (liste dans l'ADR 0053). À livrer avant que le propriétaire
  ouvre la première vraie saison, qu'il vise début janvier (ADR 0053, section 1) ; plus
  d'échéance au 20/12/2026 (ADR 0026, réponse 1).
- **Écarts couverts :** aucun des rapports — décision du propriétaire

### R-140 — L'arbre de l'alliance

- **Règles :** B-01, B-06, B-19, B-20, B-23, B-25, C-15, C-16, C-17, F-03, F-14 ;
  décisions du propriétaire des 01, 02 et 03/12/2026 (ADR 0036, section 6 ; ADR 0037,
  sections 4 et 10 ; ADR 0038 à 0041 et 0046 à 0050)
- **Gravité :** majeur
- **Rôle :** `equilibrage` pour la spécification et les chiffres, puis `backend-senior` et
  `interface-senior`
- **Fichiers :** `docs/specs/2026-12-01-arbre-d-alliance-design.md` d'abord ; elle dit les
  fichiers de `data`, du moteur, du serveur et de l'écran (sa partie 13)
- **Constat :** le propriétaire veut : « Oui c'est un espace dédié dans les menus de
  l'alliance pour donner des rss afin qu'elle progresse sur ses recherches, exemple avoir plus
  de membres. Il faut un arbre d'alliance quoi comme dans ROC (le jeu) », puis, à la
  proposition de faire notre propre arbre sans copier un autre jeu : « Oui biensur. »
  (ADR 0037, section 10).
  Aujourd'hui, les neuf technologies sont toutes ouvertes dès le début, sans durée, au milieu
  de la fiche d'alliance ; aucune ne donne plus de membres ; chaque partie garde sa propre
  copie des technologies et de la recommandée.
- **Réponses du propriétaire (ADR 0038) :** les noms, les maturations et les quatre recherches
  de la Symbiose sont gardés ; « tous les chefs » choisissent la conseillée ; 50 places au plus
  par alliance et 10 alliances par monde, lectures à confirmer ; « Sans alliance pendant 10
  jours c'est déjà beaucoup », lu comme « ouvrir les alliances plus tôt », à confirmer ; le
  don reste sans réponse.
- **Réponses du propriétaire (ADR 0039) :** 50 places par alliance, jusqu'à 70 avec les
  recherches ; le placement automatique remplit chaque alliance de joueurs actifs ; le nombre
  d'alliances suit le nombre de joueurs actifs, « au prorata » ; le prix du don monte avec la
  progression ; « nickel » au jour 9, lu comme « les alliances restent au jour 9 ». Ce qui
  reste à trancher est dans l'ADR 0039 (« Ce qui reste à préciser pour R-140 »).
- **Réponses du propriétaire (ADR 0040) :** 50 places, 70 avec les recherches, et le jour 9 sont
  confirmés ; le chef et ses vice-chefs choisissent la conseillée ; une alliance pleine refuse
  les nouveaux, elle fait de la place par Banc élargi ou en retirant un membre ; un joueur
  inactif reste dans son alliance, le chef décide, avec un panneau de gestion ; au moins deux
  alliances par monde, complétées par des alliances de bots ; le placement remplit la moins
  remplie jusqu'à 50 ; l'arbre fini vers le jour 24 lui va. Ce qui reste à trancher est dans
  l'ADR 0040 (« Ce qui reste à préciser pour R-140 »).
- **Réponses du propriétaire (ADR 0041) :** un joueur est actif s'il est venu dans les 3
  derniers jours ; un joueur sans alliance qui revient est placé s'il reprogresse ; un monde
  compte toujours 500 organismes, les bots complètent les joueurs ; un joueur qui arrive efface
  un bot sans prendre sa puissance ; un joueur qui part n'est pas remplacé ; « on reste à 9 »,
  lu comme « le nombre d'alliances est fixé au jour 9 », à confirmer. Ce qui reste à trancher
  est dans l'ADR 0041 (« Ce qui reste à préciser pour R-140 »).
- **Réponses du propriétaire (ADR 0046) :** 10 alliances de 50 organismes par monde, joueurs
  et bots mêlés, à l'essai, à revoir vers 5 000 joueurs (« rappelle moi qu'on revoit cette
  règle ») ; des membres peuvent créer une alliance ; un nouveau joueur n'a pas d'alliance
  tant qu'il n'est pas prêt, puis il entre dans une alliance qui a une place (en postulant, par
  exemple) ; les places 51 à 70 se prennent en postulant ; un joueur qui revient sans alliance
  postule lui-même, le jeu ne le place plus. Ce qui reste à trancher est dans l'ADR 0046
  (« Ce qui reste à préciser pour R-140 »).
- **Réponses du propriétaire (ADR 0047) :** le jeu place tout seul chaque joueur dans sa
  première alliance, même s'il n'est prêt qu'après le jour 9 ; « prêt », c'est le palier 9 ;
  le chef et ses vice-chefs acceptent ou refusent qui postule ; « des joueurs isolés
  peuvent se créer une alliance » (lu comme « sans alliance », à confirmer), qui ne reçoit pas
  de bots. Ce qui reste à trancher est dans l'ADR 0047 (« Ce qui reste à préciser pour
  R-140 »).
- **Réponses du propriétaire (ADR 0048) :** les joueurs isolés sont les joueurs sans
  alliance ; un joueur peut créer une alliance seul, pour « une demi journée d'économies de
  production » ; un monde peut avoir beaucoup d'alliances ; quand les alliances de joueurs
  ont 50 joueurs, une alliance de bots devient alliance de joueurs ; un joueur qui ne vient
  plus garde sa place, aucun bot ne la reprend. Ce qui reste à confirmer est dans l'ADR 0048
  (« Ce qui reste à préciser pour R-140 »).
- **Réponses du propriétaire (ADR 0049) :** créer une alliance coûte la production de
  12 heures de la cellule, en sucre et en briques, sans protéines ; on peut en créer une dès
  qu'on est sans alliance ; elle vient en plus des 10 alliances du monde, et leur nombre n'a
  pas de maximum. Ce qui reste à confirmer est dans l'ADR 0049 (« Ce qui reste à préciser
  pour R-140 ») : le placement d'office dans les 10 alliances seulement, et l'alliance créée
  qui disparaît quand son dernier membre part.
- **Réponses du propriétaire (ADR 0050) :** le jeu ne place d'office les joueurs que dans les
  10 alliances du monde ; on entre dans une alliance créée en postulant, si son chef ou ses
  vice-chefs acceptent ; une alliance créée disparaît quand son dernier membre la quitte. Il
  ne reste plus de point à confirmer sur les places, le placement et la création d'une
  alliance (ADR 0050, « Ce qui reste à préciser pour R-140 »).
- **Terminé quand :** la spécification est écrite (fait le 01/12/2026, état : proposition) et
  acceptée par le propriétaire (ADR 0038 à 0041 et 0046 à 0050, puis la proposition des rangs
  d'alliance) ; l'arbre est construit comme elle le dit, commun à tout le banc, sans rien
  retirer de ce qu'une alliance a déjà gagné ; tests du moteur (ouverture, maturation, relecture
  d'un ancien état) et du serveur ; mesures branchées ; captures téléphone et ordinateur.
- **Attend :** la proposition des rangs d'alliance et de leurs pouvoirs (ADR 0037, section 2 ;
  4 rangs, ADR 0042, section 11, et ADR 0045, section 1 ; échelle et noms, ADR 0051, sections 1
  et 2, et ADR 0052 ; promotion, ADR 0053, section 4), où entreront le choix de la
  recherche conseillée, le panneau du chef, le retrait d'un
  membre et l'accord donné à qui postule.
- **S'y ajoute (ADR 0082) :** QV-21 du plan `2026-12-08-qualite-de-vie.md` : quand quelqu'un
  postule, une pastille sur l'onglet Alliance du chef et de ses vice-chefs, et « Accepter ·
  Refuser » dans la même fiche.
- **Écarts couverts :** aucun des rapports — décision du propriétaire

### R-141 — Le stock et les téléportations

- **Règles :** B-01, B-02, B-03, B-05, B-09, B-12, B-13, B-14, B-18, B-19, B-20, B-21, B-23,
  B-24, B-25, C-09, C-15, C-16, C-17, F-03, F-07, F-11, F-12, F-13, F-19 ; décisions du
  propriétaire du 01 au 03/12/2026 (ADR 0027 et 0028 ; ADR 0029 à 0032, 0034 et 0035 ;
  ADR 0036, sections 2, 3 et 8 ; ADR 0037, sections 5 et 7 ; ADR 0042, sections 6, 7 et 10 ;
  ADR 0043, sections 4 et 5 ; ADR 0045, section 3 ; ADR 0051, section 3)
- **Gravité :** majeur
- **Rôle :** `equilibrage` pour les chiffres, `backend-senior` et `interface-senior`
- **Fichiers :** `docs/specs/2026-12-03-stock-et-teleportations-design.md` d'abord ; elle dit
  les fichiers de `data`, du moteur, du serveur et de l'écran (sa partie 15)
- **Constat :** le propriétaire veut « un espace genre "stock" à ouvrir » (ADR 0034), avec
  un point rouge sur ce qui est nouveau et l'objet qu'on voit partir vers lui (ADR 0045) ; des
  rappels « Plus particulièrement les téléportations » (ADR 0042), par « message du jeu »
  (ADR 0035), « Quand on obtient la chose et quand on se reconnecte le lendemain et le
  surlendemain » (ADR 0037) ; une téléportation près du chef en entrant dans une alliance,
  gratuite, immédiate, valable 3 jours (ADR 0030 à 0032) ; une autre offerte en montant
  d'étage (ADR 0031, 0032, 0034, 0035) ; les coordonnées « Dès le jour ou elle ouvre »
  (ADR 0032) ; des « léger déplacements, lents mais possibles et couteux » (ADR 0029) ; deux
  amis dans le même monde, « un peu éloignés » (ADR 0032), et un coin « amis » (ADR 0037).
  Aujourd'hui, rien de cela n'existe : la place d'une cellule se calcule et ne se garde pas,
  les coffres ont leur bouton, les accélérateurs ne sont qu'un nombre, aucune messagerie,
  aucun ami.
- **Terminé quand :** la spécification est écrite (fait le 03/12/2026, état : proposition) et
  acceptée par le propriétaire (questions de sa partie 13) ; ses six tâches (partie 15) sont
  en ligne : coordonnées, stock et point rouge, case propre et petits déplacements, les deux
  téléportations, messagerie et rappels, l'ami et le coin « amis » ; tests du moteur et du
  serveur ; version de la partie montée avec son exemple figé ; mesures branchées ; captures
  téléphone et ordinateur.
- **Attend :** les réponses aux questions de la spécification (partie 13) ; le nom et le code
  du joueur (R-139, ADR 0028) pour l'ami. La messagerie est partagée avec R-139 : la première
  des deux tâches qui en a besoin la construit. Les amis : la partie 9.3 et la tâche 12 de la
  spécification de R-139 (_Jouer entre amis_) ont été écrites avant les ADR 0029 à 0032, qui
  les remplacent ; proposition, à faire accepter : R-141 construit l'ami, son placement et la
  case propre, et la spécification de R-139 est mise à jour avec sa session. Quitter une
  alliance et les 24 h sans alliance n'ont pas encore de tâche : retirer la téléportation
  d'alliance à la sortie attend celle qui les construira. Mise à jour du 24/12/2026 : l'ami et le
  coin « amis » sortent de cette tâche ; ils sont conçus par l'ADR 0186 et
  `docs/specs/2026-12-24-amis-et-photo-de-profil-design.md` (branches, partie 12), par un lien et
  non plus par le nom et le code.
- **Mesures à brancher (`C-17`, spécification partie 14) :** les petits déplacements sont en
  ligne (04/12/2026), mais seul le nombre d'ordres est compté, par le serveur ; restent la
  distance, le prix payé et la part des trajets qui finissent dans des eaux riches.
- **Écarts couverts :** aucun des rapports — décision du propriétaire

### R-142 — La lutte contre la triche

- **Règles :** B-01, B-02, B-05, B-06, B-08, B-09, B-13, B-20, B-22, B-25, B-27, C-08, C-09,
  C-15, C-17, F-13 ; décisions du propriétaire (ADR 0035, section 6 ; ADR 0036, sections 5
  et 6 ; ADR 0037, sections 3, 8 et 9 ; ADR 0042, sections 4, 7, 8 et 9 ; ADR 0043,
  section 4 ; ADR 0044, section 3 ; ADR 0045, section 2 ; ADR 0054 ; ADR 0055 ; ADR 0057 ; ADR 0058)
- **Gravité :** majeur
- **Rôle :** `backend-senior` et `interface-senior` ; `equilibrage` pour les seuils de la
  détection et la force des léviathans de la sanction
- **Fichiers :** `docs/specs/2026-12-03-lutte-contre-la-triche-design.md` d'abord ; elle dit
  les fichiers de `data`, du moteur, du serveur, de la base et de l'écran (sa partie 13)
- **Constat :** le propriétaire veut : « D'ailleurs il faut détecter le multi comptes et
  signaler puis bannir. » (ADR 0035), puis « Avertissement, puis rétrogradation de zone avec
  attaques de léviathans surpuissants avec une fenetre de pop up qui apparait à sa connection
  pour lui expliquer ce qui s'est passé et pourquoi et la qui explique la prochaine récidive :
  Suppression cellule pure et simple. » (ADR 0042). Pour les comptes « nourrissière » : « oui
  cellules. Si récidive, compte pour les "nourrissière" » (ADR 0042). Aujourd'hui, rien ne
  détecte ni ne sanctionne les comptes multiples ; aucun ordre ne fait passer des ressources
  d'un joueur à un autre, sauf le pillage, borné par ses garde-fous.
- **Réponses du propriétaire (ADR 0054) :** « Il faut check si c'est la même IP qui a deux
  villages. Les liens amis aussi, s'ils sont à sens unique c'est de la triche. » ; la même IP
  avec des pillages, c'est de la triche et la sanction part toute seule, la même IP seule ne
  fait qu'un signalement ; « à sens unique », c'est « Un seul profite » ; les effacements
  partent « tout seul » ; les léviathans « Partent aussitôt » après la dernière troupe ; une
  cellule effacée repart « à zéro » ; une marque brouillée de l'IP, gardée 30 jours ; chaque
  saison, les sanctions repartent à zéro.
- **Accords d'effacement :** la cellule d'un tricheur qui récidive (ADR 0042, section 9) ; la
  cellule des comptes « nourrissière », et ces comptes s'ils récidivent (ADR 0044, section 3) ;
  ils partent tout seuls (ADR 0054, section 2). Pas le compte principal d'un tricheur.
- **Terminé quand :** chaque sanction marche en ligne comme les décisions le disent, avec un
  test pour chacune (avertissement, bannissement et son annulation avec ou sans troupes,
  effacement de la cellule, comptes « nourrissière ») ; le propriétaire voit les signalements
  et les sanctions, et annule un bannissement depuis l'onglet « Triche » ; un test garde
  l'interdiction des échanges et des dons entre joueurs ; le contrôle de l'en-tête fabriqué,
  fait en ligne sur la partie de test (`cf-connecting-ip` et `x-forwarded-for` fabriqués ne
  changent pas la marque de l'IP ; sa définition est dans la partie 13 de la spécification),
  est réussi (avant cela, la même IP ne fait qu'un signalement) ; la page de confidentialité parle de la
  marque de l'IP ; mesures branchées ; captures téléphone et ordinateur.
- **Fait :** R-142a, le test qui garde l'interdiction des échanges et des dons sur le chemin du
  combat et du pillage (`packages/core/src/versus.test.ts`, « aucun échange entre joueurs : le
  pillage est le seul passage »). R-142b, la marque brouillée de l'IP gardée 30 jours, sa purge
  bornée et le texte de la page de confidentialité (`packages/server/src/mark.ts`,
  `marques_adresse`) ; la clé `IP_MARK_KEY` est posée, et le contrôle de l'en-tête fabriqué
  est réussi en ligne le 04/12/2026 (partie 13 de la spécification). R-142c, la base et le serveur des signalements : la
  même IP dans un monde, la même IP avec des pillages où un seul profite, lus et écartés par un
  gardien (`POST …/triche`, `packages/server/src/cheat.ts`, `signalements_triche`), purgés
  avec l'effacement des saisons finies. R-142c2, l'onglet « Triche » de « Ma partie » pour un
  gardien, son point rouge et son bouton « Pas de triche »
  (`packages/client/src/ui/CheatPanel.tsx`), vérifié en ligne le 04/12/2026 avec la partie de
  test devenue gardien ; reste à lui retirer ce droit (ADR 0055, section 4). Avant R-142d, le
  site relit déjà la vue par un schéma qui écarte les champs inconnus (`CheatViewReadSchema`,
  partie 13 de la spécification), mis en ligne seul, avant tout changement du serveur. R-142d1,
  la base et le serveur de l'avertissement : la table `sanctions`, le jugement compte par
  compte, chaque compte désigné par son numéro dans le signalement (`juger_signalement`,
  « Tricheur » seulement au-delà de 20 % d'écart, ADR 0061), la même IP avec des pillages jugée
  par le jeu quand le butin de la saison va dans un seul sens, qui avertit tout de suite celui qui
  profite, la sanction à voir jointe à la réponse de `/etat` et « J'ai compris »
  (`POST …/sanction`, `packages/server/src/sanction.ts`), la vue nouvelle du gardien
  (`lire_triche_et_sanctions`) avec les mesures de la saison. R-142d2, l'écran : le bouton
  « Triche » à côté de « Pas de triche », son choix par compte (« Tricheur » seulement là où il
  est possible) et sa confirmation qui dit ce qui arrive à chacun (`CheatJudge.tsx`, règle
  F-13) ; le butin de la saison de chaque compte ; les sanctions et les mesures de la saison
  (`CheatSanctions.tsx`) ; la fenêtre de l'avertissement à la connexion et « J'ai compris »
  (`SanctionSheet.tsx`) ; la page « Règles et confidentialité » dit les sanctions. Le site lit
  ces champs « s'ils sont là » : la réponse d'un serveur d'avant se lit encore, sans « Triche ».
  Reste R-142d3 : les faits qui manquent encore pour juger (partie 6.1 : puissance, âge du
  compte, jours de visite, part et dates des pillages), avec la base et le serveur.
- **Réponses du 03/12/2026 (ADR 0055) :** deux amis où un seul profite, « Oui, toute seule
  (Recommandé) » ; des pillages seuls, « Aucun signalement. C'est le jeu. ni sanction » ; une
  « nourrissière » à la saison suivante, « Effacer la cellule (Recommandé) » ; la partie de test
  devient gardien le temps des vérifications, « Oui, le temps de vérifier ». Puis (ADR 0057) :
  la récidive, « Oui (Recommandé) » ; l'annulation remet la zone, « Oui, elle remonte
  (Recommandé) » ; les léviathans, « Aussi les réserves ». Puis (ADR 0058) : les réserves à l'annulation, « Même
  choix (Recommandé) » ; le banni sans troupes, « attaques en boucle jusqu'a ce qu'il soit attaqué
  même s'il se déplace. C'est cheaté il doit perdre » ; le préjudice repris, « il vole autant de rss
  que le préjudice cause pour ré équilibrer la balance de la triche. Donc meme ce qui est
  protégé ça le vole. Et s'il faut ré attaquer plus tard il ré apparait là ou il est et le ré
  attaque. », puis « Butin arrangé (Recommandé) » et « Préjudice + une part » ; rendre à un joueur
  gracié, « Oui, tout (Recommandé) » ; les deux lectures, « Oui (Recommandé) » ; un tricheur qui
  ne devrait rien, « S'il ne doit rien, c'est qu'il n'a pas triché. ». Le préjudice d'une même
  IP seule jugée « Tricheur », resté sans réponse, a la sienne le 04/12/2026 : « Butin entre eux
  (Recommandé) », puis « S'il ne se volent pas des ressources ou que c'est à l'équilibre de 20%
  d'écart ce n'est pas grave. ce ne sont pas des tricheurs ce sont juste des amis qui jouent
  ensemble » (ADR 0061, avec notre lecture de ces 20 %).
- **Attend :** la mise en ligne du signal des amis (R-142g), écrit par la branche `amis-triche` (ADR 0211) ;
  entre amis, l'ami pillé reçoit un avertissement à lui (« Avertissement », le 26/12/2026), et R-142e comme R-142f le laissent de
  côté ; le propriétaire,
  qui retire le droit de gardien de la partie de test à la fin des vérifications de R-142
  (ADR 0055, section 4). Le reste n'attend rien.
- **Écarts couverts :** aucun des rapports — décision du propriétaire

### R-145 — Le jeu par onglets

- **Règles :** C-15, C-17, F-01, F-02, F-03, F-08, F-09, F-11, F-14 ; décisions du propriétaire
  (ADR 0062)
- **Gravité :** majeur
- **Rôle :** `interface-senior`
- **Fichiers :** `packages/client/src/game/tabs.ts`, `ui/TabBar.tsx`, `ui/RubricBar.tsx`,
  `ui/TabPages.tsx`, `ui/WaitBadge.tsx`, `App.tsx` ; textes `packages/data/src/i18n/*/tabs.ts`
- **Constat :** le propriétaire : « Il faut fonctyionner par onglets. Sur le jeu, on doit
  beacoup trop défiler. » (ADR 0062). Onze boutons s'empilaient sous la cellule ; la page de la
  cellule faisait près de deux écrans au téléphone.
- **Terminé quand :** sept onglets rangés en rubriques, barre fixe en bas au téléphone,
  colonne à gauche sur ordinateur ; la cellule tient dans un écran ; chaque onglet et chaque
  rubrique ouverts sont comptés et montrés sur l'écran des statistiques ; captures téléphone
  et ordinateur.
- **Fait :** livré le 04/12/2026 sans l'arbre de la recherche (R-146) : la rubrique Évoluer
  garde ses listes d'aujourd'hui.

### R-146 — L'arbre de la recherche

- **Règles :** C-01, C-12, F-01, F-02, F-07 ; décisions du propriétaire (ADR 0062, décision 5
  et lectures)
- **Gravité :** moyen
- **Rôle :** `interface-senior`
- **Fichiers :** `packages/client/src/game/researchTree.ts`, `ui/ResearchTree.tsx`,
  `ui/TreeDetail.css`, les détails d'évolution, de pouvoir militaire et de gène ; dans le
  moteur, `evolutionBonus`, `drillBonus`, `familyTroop`. Le travail est prêt sur la branche
  `onglets-arbre`, à reposer sur `main` après R-145.
- **Constat :** le propriétaire : « Quand on est dans des onglets, les recherches sont
  graphiquement bien organisées en graphiques, comme un arbre qui aurait plusieurs branches,
  facilement compréhensibles » (ADR 0062).
- **Terminé quand :** les rubriques Cellule, Troupes et Gènes de l'onglet Évoluer sont
  dessinées en arbre (le tronc en bas, une branche par famille, un médaillon par évolution
  avec son niveau) ; l'arbre vient avant les phrases d'explication ; les bonus montrés
  viennent du moteur ; captures téléphone et ordinateur.
- **Fait :** livré le 06/12/2026, après l'accord du propriétaire sur les captures (ADR 0062).
  L'arbre passe avant les phrases dans les trois rubriques ; les anciens styles des listes
  quittent la grande feuille.

### R-147 — Retenir où l'on en était dans chaque onglet

- **Règles :** C-15, C-17, F-01, F-02 ; décisions du propriétaire (ADR 0067)
- **Gravité :** moyen
- **Rôle :** `interface-senior`
- **Fichiers :** `packages/client/src/game/placeScroll.ts`, `game/treeChoice.ts`,
  `ui/TabPages.tsx`, les panneaux de la recherche, `App.tsx` ; le geste `spotBack` dans
  `packages/data/src/gestures.ts`
- **Constat :** le propriétaire : « là où ça défile, on peut, si arbre complété, demander à
  retenir l'endroit ou l'on était pour y retourner à chaque retour dans l'onglet » (ADR 0067).
  Chaque changement d'onglet ramenait en haut de la page.
- **Terminé quand :** chaque page (onglet et rubrique) rouvre à la hauteur où on l'avait
  laissée, la cellule toujours en haut ; chaque arbre rouvre sur le médaillon touché ; le
  retour est compté (`spotBack`) ; essai au téléphone avec de vrais touchers.
- **Fait :** livré le 06/12/2026.

### R-148 — Le caractère d'un organisme se lit sur sa fiche, une fois espionné

- **Règles :** C-15, F-01 ; décisions du propriétaire (ADR 0073, décision 2)
- **Gravité :** moyen
- **Rôle :** `interface-senior`
- **Fichiers :** la fiche d'un rival et d'un organisme de l'océan, l'espionnage
  (`core/spy.ts`), les textes FR/EN
- **Constat :** depuis l'ADR 0073, chaque organisme simulé a un caractère (pillard, défensif,
  paisible, opportuniste), mais rien ne l'affiche.
- **Terminé quand :** la fiche montre le caractère après un espionnage, et seulement après ;
  maquette montrée au propriétaire avant ; test de l'écran.
- **Attend :** rien

### R-149 — Des points de vie pour les cellules filles

- **Règles :** B-25, C-15, C-17 ; demande du propriétaire (ADR 0096, décision 8)
- **Gravité :** moyen
- **Rôle :** `equilibrage` pour la spécification, puis `backend-senior` et `interface-senior`
- **Fichiers :** à dire dans la spécification : les combats (`core/battle.ts`, `versus.ts`,
  `hunt.ts`), les pertes, la fiche d'une cellule fille au Centrosome, les rapports
- **Constat :** le propriétaire, le 13/12/2026, en jouant au Centrosome : « Il faut des PV à
  nos troupes » (ADR 0096, qui garde ses mots). Aujourd'hui une cellule fille n'a qu'une
  attaque et une défense ; les pertes d'un combat se comptent d'un coup. Des points de vie
  changent la façon dont un combat se résout : l'ADR 0096 l'a laissé hors de la file des
  naissances.
- **Terminé quand :** une spécification (`docs/specs/`) dit ce que sont les points de vie,
  comment ils jouent dans un combat sans hasard (B-25), ce qu'en montre la fiche d'une cellule
  fille, et comment les mesurer ; elle est montrée au propriétaire et acceptée par un ADR
  avant toute ligne de code.
- **Attend :** l'accord du propriétaire sur la spécification

## Lot 4 — Interface : pannes, accessibilité, justesse

### R-35 — Une réponse sans résumé d'absence ne bloque plus un nouvel appareil

- **Règles :** C-01, F-04, C-16
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/game/api.ts`, `client/game/store.ts`, `client/main.tsx`,
  `client/App.tsx`
- **Constat :** `(payload as { absence }).absence` n'est pas vérifié (`api.ts:213`) : sans ce
  champ, `worthTelling(undefined)` plante et `adopt` n'est jamais appelé. Le type
  `AbsenceSummary` ment (`App.tsx:1765-1782`, `main.tsx:45`).
- **Terminé quand :** lecture par schéma tolérant ; test « réponse sans absence ».
- **Attend :** rien
- **Écarts couverts :** socle n° 9 ; écrans n° 43

### R-36 — Le réseau : délai maximal, réponses dans l'ordre, relecture au retour

- **Règles :** F-04, C-16
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/game/api.ts`, `client/game/store.ts`, tests
- **Constat :** `fetch` sans délai : une requête muette bloque tous les ordres (`api.ts:97-111`).
  Une réponse ancienne peut remplacer un état plus récent (`store.ts:143-150`). Rien ne relit
  l'état au retour de l'onglet (`store.ts:228-250`). Le 11/12/2026, l'ADR 0094 fait relire
  l'état au retour de la page (`client/game/pageVisibility.ts`, testé dans
  `store-return.test.ts`) : ce point est fait. Le 27/12/2026, l'ADR 0218 coupe chaque appel de
  `api.ts` après dix secondes, échange du lien compris (`client/game/callTime.test.ts`) : ce point
  est fait aussi ; l'ordre des réponses et le verrou entre onglets restent.
- **Terminé quand :** tests « requête muette abandonnée », « réponse lente puis rapide »,
  « `visibilitychange` relit l'état ». Suite de R-01 : le verrou entre onglets de
  `client/game/session.ts` a lui aussi une durée maximale, avec son test. Suites de R-02 :
  l'échange du lien (`POST /auth/v1/token?grant_type=pkce`, `client/game/link.ts`) a une durée
  maximale ; l'adoption de la session du lien passe sous ce verrou (aujourd'hui un autre
  onglet qui renouvelle sa session peut récrire par-dessus : rien n'est volé, le lien est à
  redemander) ; un lien déjà utilisé, une réponse perdue ou un `error_code` vide ne disent
  plus `link.notHere.title`.
- **Attend :** R-05
- **Écarts couverts :** socle n° 5, 6, 8

### R-37 — Les ordres en attente survivent à la fermeture de l'application

- **Règles :** F-04, F-19
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/game/store.ts`, tests
- **Constat :** la file d'ordres ne vit qu'en mémoire (`store.ts:117, 137`) ; hors ligne, elle
  grossit sans limite (un ordre de touchers toutes les 800 ms).
- **Terminé quand :** file gardée sur l'appareil (clé versionnée de R-40) et rejouée au
  démarrage ; touchers fusionnés dans la limite du schéma ; test « file relue après
  redémarrage ».
- **Attend :** R-40
- **Écarts couverts :** socle n° 7

### R-38 — Un ordre refusé dit pourquoi

- **Règles :** F-05
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** nouveau `client/game/useOrders.ts`, `client/game/api.ts`, `client/App.tsx`,
  fiches qui envoient des ordres
- **Constat :** le résultat de `store.send` est jeté partout (`App.tsx:952-954, 1044…`,
  `PoliticsPanel.tsx:88`…). Un refus du serveur est annulé à l'écran sans un mot
  (`api.ts:220-222`).
- **Terminé quand :** un seul `send` qui rend le résultat ; bande `refusal.<code>` pour tout
  refus, du moteur ou du serveur ; test. (C'est l'étape 13 du découpage d'`App.tsx`.)
- **Attend :** rien
- **Écarts couverts :** écrans n° 17 ; socle n° 10

### R-39 — Un nouvel appareil ne rejoue pas tout le guide d'un joueur avancé

- **Règles :** F-17, F-03
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/App.tsx`, `client/game/guide.ts`
- **Constat :** `guideSeen` est lu au palier de l'état provisoire (0) avant la réponse du
  serveur (`App.tsx:263`).
- **Terminé quand :** la partie jouable ne se monte qu'une fois l'état reçu ; test : appareil
  neuf, joueur de palier 8, aucune fiche des paliers 0 à 7 ne s'ouvre seule.
- **Attend :** R-05
- **Écarts couverts :** écrans n° 23

### R-40 — Toutes les clés du stockage au même endroit, versionnées

- **Règles :** F-19, C-09
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** nouveau `client/game/storageKeys.ts`, `api.ts`, `store.ts`, `speed.ts`,
  `guide.ts`, `text.ts`, `visit.ts`, `client/App.tsx`, `client/ui/ApexSheets.tsx`,
  `client/main.tsx`
- **Constat :** 13 clés dans 8 fichiers, 9 sans version (`App.tsx:123, 125`,
  `ApexSheets.tsx:135`…). Après suppression du compte, guide, Muséum et langue restent
  (`main.tsx:140-144`). La source relue n'est pas nettoyée (`visit.ts:45-46`).
- **Terminé quand :** format `o27.<nom>.v<n>`, ancien nom relu une version ; `clearAll()` à la
  suppression ; livre le contrôle **F-19 « un test par clé de stockage : absente, ancienne,
  abîmée »**. Suites de R-02 : les clés `o27.lien.v1` et `o27.session.precedente` (sans numéro
  de version) entrent dans ce test ; un ADR écrit que le secret d'une demande de lien fait
  partie de « la session du joueur » au sens de F-19 (le gardien l'a tranché ainsi à la
  relecture de R-02).
- **Attend :** R-03
- **Écarts couverts :** écrans n° 29, 42 ; socle n° 28, 44

### R-41 — L'application installée se met à jour et ne remplit plus l'appareil

- **Règles :** F-21, F-19
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `packages/client/public/sw.js`, `client/main.tsx`, test du programme
- **Constat :** la réserve `/assets/` grossit à chaque mise en ligne (`sw.js:41-48`) ; une
  application ouverte garde son ancien code sans limite (`sw.js:13-15`, `main.tsx:71-75`).
- **Terminé quand :** seuls les fichiers de la version en ligne restent ; mise à jour au retour
  au premier plan, rechargement à un moment calme ; livre le contrôle **F-21 « test du
  programme de mise en réserve »**. Suite de R-04 : l'écran dit qu'une nouvelle version est
  là au lieu de proposer un nouvel essai qui ne peut pas réussir.
- **Fait le 28/12/2026 :** la page renvoyée à la place d'un fichier absent n'est plus gardée sous
  son nom, et une page déjà gardée ainsi est remplacée dès que le fichier revient. `sw.js` rend
  une erreur à sa place : l'hébergeur la dit bonne 4 heures, et l'onglet la resservirait sans
  rien redemander (`serviceWorker.test.ts`, `scripts/essais/langue-seule.cjs`). Une réserve
  pleine, ou qui refuse de s'ouvrir ou de se lire, n'empêche plus de servir ce que le réseau a
  rendu ; un téléchargement coupé laisse toujours la place à la page gardée. Sous `/assets/`,
  `public/assets/404.html` fait rendre un vrai 404 (ADR 0245).
- **Attend :** rien
- **Écarts couverts :** socle n° 16, 17

### R-42 — Le site est servi avec ses en-têtes de sécurité

- **Règles :** F-20
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** nouveau `packages/client/public/_headers`, `packages/client/vite.config.ts`,
  test
- **Constat :** aucune `Content-Security-Policy`, ni `frame-ancestors`, ni `Referrer-Policy`
  (`index.html`). `sourcemap: true` publie le code source (`vite.config.ts:6`).
- **Terminé quand :** règle à part pour `/decouvrir/*` et `/discover/*` ; sourcemaps cachées ;
  livre le contrôle **F-20 « en-têtes de sécurité du site et leur test »**.
- **À savoir :** la page a deux scripts et un style écrits en elle (la langue, ADR 0245 ; le secours
  d'une page vide, ADR 0260) : la politique les permet par leur empreinte, calculée à la construction.
- **Attend :** rien
- **Écarts couverts :** socle n° 18, 46

### R-43 — Les clés de texte ne se fabriquent plus à la main

- **Règles :** C-01, F-07
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `data` (constructeurs de clés), `client/ui/*.tsx` cités, `client/App.tsx`,
  `client/game/guide.ts`, `client/game/speed.ts`, `client/game/store.ts`
- **Constat :** environ 35 clés forcées `as TextKey` (`App.tsx:623, 1091`, `WorldView.tsx:79`…,
  `guide.ts:61-62`) ; un `as` sur une valeur de l'appareil (`speed.ts:48`) et un élargissement
  de type (`store.ts:92-93`).
- **Terminé quand :** plus aucun `as TextKey` ; test qui parcourt tous les identifiants et
  vérifie chaque clé en FR et EN ; gardes de type à la place des `as`.
- **Attend :** rien
- **Écarts couverts :** écrans n° 25 ; socle n° 31

### R-44 — Ce qui vient du stockage ou du serveur est vérifié avant d'être affiché

- **Règles :** C-01
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/ApexSheets.tsx`, `client/game/community.ts`
- **Constat :** planches du Muséum forcées `raw as MuseumPlate[]` (`ApexSheets.tsx:138-145`) ;
  double `as` sur un statut, et `"toString"` passe (`community.ts:240-241`).
- **Terminé quand :** `readPlates` réutilisé ; `Object.hasOwn` ; tests avec valeurs abîmées.
- **Attend :** rien
- **Écarts couverts :** écrans n° 24 ; socle n° 30

### R-45 — Toutes les fiches passent par un seul dialogue accessible

- **Règles :** F-12, F-11
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** nouveau `client/ui/Dialog.tsx`, `SheetFrame.tsx` et ses copies (`App.tsx`,
  `MutationChoice.tsx`, sorti d'`App.tsx` le 08/12/2026,
  `QuestSheet.tsx`, `AccountSheet.tsx`, `AllianceSheet.tsx`, `RivalsView.tsx`,
  `FeedsPanel.tsx`, `ChestOverlay.tsx`), `GuidePanel.tsx`
- **Constat :** aucune fiche ne prend, ne garde ni ne rend le focus, ni ne se ferme par Échap ;
  fermeture par `onClick` sur un `<div>` (`SheetFrame.tsx:12-38`). Une fiche s'ouvre dans une
  autre (`FeedsPanel.tsx:361`).
- **Terminé quand :** livre le contrôle **F-12 « test du composant de dialogue »** ; pile de
  fiches, une seule modale à la fois ; `pnpm dette` retire les `no-restricted-syntax` de ces
  fichiers.
- **Avancement :** première étape faite le 30/11/2026 : `ui/Dialog.tsx`, sa logique de focus
  (`game/dialogFocus.ts`, testée) et `SheetFrame.tsx` qui passe par lui. La fiche « session
  perdue » de R-01 (`SessionLostSheet.tsx`) y passe aussi. Restent : les copies de
  `SheetFrame` listées dans « Fichiers », `GuidePanel.tsx`, la pile de fiches et le contrôle
  F-12, encore « à construire ». Ce contrôle devra aussi monter la fiche « session perdue »
  (un `alertdialog` sans fermeture) ; un outil de test React demande un ADR. Le 23/12/2026,
  `ChestOverlay.tsx` passe par le dialogue, avec sa croix (ADR 0166).
  Le 24/12/2026, `AccountSheet.tsx` y passe aussi (ADR 0183).
- **Attend :** rien
- **Écarts couverts :** écrans n° 19, 48

### R-46 — Tout se joue au clavier et au lecteur d'écran

- **Règles :** F-11
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/WorldView.tsx`, `client/ui/RaidBubble.tsx`, nouveau
  `client/ui/Tabs.tsx` (`App.tsx`, `ResearchView.tsx`, `RankingSheet.tsx`,
  `JournalSheet.tsx`), `client/cell/CellCanvas.tsx`
- **Constat :** l'océan ne se déplace qu'au doigt (`WorldView.tsx:281-291`) ; onglets sans
  `tabpanel` ni flèches ; la bulle ignore `click` (`RaidBubble.tsx:93-96`) ; la lame est une
  `<div role="button">` et Entrée maintenue répète les touchers (`CellCanvas.tsx:125-137`).
- **Terminé quand :** tests clavier (flèches dans l'océan et les onglets, bulle par `click`,
  `event.repeat` ignoré).
- **Attend :** rien
- **Écarts couverts :** écrans n° 20, 32, 33 ; socle n° 35

### R-47 — Contraste AA partout, anneau de focus visible

- **Règles :** F-11
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/theme/tokens.css` (jeton `--focus`), feuilles de `client/theme/`
- **Constat :** nom du rival visé en gomme-gutte sur papier (1,81:1, `app.css:4067`), texte os
  sur gomme-gutte (1,89:1), lignes pâlies par `opacity` ; anneau de focus à 1,81:1
  (`app.css:538, 635`).
- **Terminé quand :** `:focus-visible` global ; livre le contrôle **F-11 « contrastes AA des
  jetons »** ; captures téléphone et ordinateur.
- **Attend :** R-98
- **Écarts couverts :** socle n° 21, 22

### R-48 — Un seul crochet PixiJS : boucle arrêtée quand la vue est cachée

- **Règles :** F-16, F-11, C-04
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** nouveau `client/cell/usePixiApp.ts`, `CellCanvas.tsx`, `MapCanvas.tsx`,
  `OceanCanvas.tsx`
- **Constat :** vues cachées montées : 3 contextes WebGL et 3 boucles à 60 images/s
  (`CellCanvas.tsx:63-66`…). « Réduire les animations » ralentit au lieu de figer, lu une fois
  (`CellCanvas.tsx:27, 81`). Création et destruction copiées trois fois.
- **Terminé quand :** tests : vue cachée, `ticker` arrêté ; réglage actif, deux images
  identiques ; destruction complète.
- **Attend :** R-04
- **Écarts couverts :** socle n° 12, 14, 34

### R-49 — Ce qui ne bouge pas est dessiné une fois

- **Règles :** F-16
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/cell/` (après découpage), `OceanCanvas.tsx`, `MapCanvas.tsx`
- **Constat :** chaque image redessine toute la scène (500 organismes, 130 arbres, côtes) et
  alloue des objets (`draw.ts:252`, `OceanCanvas.tsx:146-149, 178-203`, `MapCanvas.tsx:226`).
- **Terminé quand :** couches immobiles redessinées seulement au changement de caméra ou de
  taille ; mesure jointe à la PR (temps par image avant et après).
- **Attend :** R-48, R-84, R-85
- **Écarts couverts :** socle n° 11

### R-50 — Une fiche fermée ne calcule rien

- **Règles :** F-16
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/App.tsx`, `client/ui/RankingSheet.tsx`, `client/ui/WorldView.tsx`
- **Constat :** l'état change toutes les 250 ms ; le classement des 500 organismes est recalculé
  même caché (`App.tsx:584`), l'océan aussi (`WorldView.tsx:107-111`).
- **Terminé quand :** test : `RankingSheet` fermé, zéro rendu sur 10 tics ; mesure au
  profileur jointe.
- **Attend :** R-74
- **Écarts couverts :** écrans n° 21

### R-51 — La langue et les termes passent par un contexte, plus par une variable globale

- **Règles :** F-17
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/game/text.ts`, `client/App.tsx`, `client/ui/LexiconSheet.tsx`
- **Constat :** `setScience(science)` modifie une variable globale pendant le rendu
  (`App.tsx:253`), lue partout par `translate` (`text.ts:16-37`).
- **Terminé quand :** `TextContext` et `useText()` ; test.
- **Attend :** rien
- **Écarts couverts :** écrans n° 22

### R-52 — Les vues lourdes se chargent à la demande

- **Règles :** F-15
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/App.tsx`, `client/ui/MapView.tsx`, `client/ui/AccountSheet.tsx`,
  `client/main.tsx`, feuilles de polices
- **Constat :** carte, océan, PixiJS, statistiques et toutes les fiches sont dans le premier
  chargement (`App.tsx:48, 79`, `main.tsx:1-8`) ; une police inutilisée (`opsz-italic.css`).
- **Terminé quand :** `React.lazy` avec attente visible ; le budget de `budgets.json` descend de
  375 à 250 Ko (contrôle « à construire » F-15, avec son ADR) ; `pnpm poids` le prouve dans
  la PR.
- **Avancement :** R-04 a dû faire de la place avant d'ajouter sa barrière : la planche
  vivante, la carte et l'océan, les rivaux, les statistiques et la fiche du lien se chargent
  déjà à la demande, et le premier chargement pèse 225,1 Ko. Restent ici : l'ADR et la descente
  du plafond de `budgets.json` à 250 Ko, la police `opsz-italic.css`, les fiches encore dans
  le premier chargement. Le 25/12/2026, les textes des écrans du gardien viennent avec eux
  (ADR 0202) : 362,9 Ko, contre 374,5. Le 28/12/2026, le premier chargement ne porte que la
  langue du joueur (ADR 0245) : 341,5 Ko, contre 369,5. Reste aussi, de la décision 8 de
  l'ADR 0152 : sortir les textes des vues à la demande (`hero.*`, `story.*`, `cut.*`,
  `arrival.*`, 3,0 Ko).
- **Attend :** rien (R-04 est faite)
- **Écarts couverts :** écrans n° 28 ; socle n° 15

### R-53 — « Peut-il payer ? » se demande au moteur

- **Règles :** F-01
- **Gravité :** majeur
- **Rôle :** interface-senior (avec backend-senior pour `core`)
- **Fichiers :** `core` (`canPay`), `client/App.tsx`, `DrillPanel.tsx`, `EvolutionPanel.tsx`,
  `CompanionPanel.tsx`, `GenesPanel.tsx`, `ApexSheets.tsx`, `WorldView.tsx`, `AllianceSheet.tsx`
- **Constat :** le calcul est recopié 11 fois (`App.tsx:162-165`, `DrillPanel.tsx:33`…).
- **Terminé quand :** `core.canPay` testé ; plus aucune copie.
- **Attend :** rien
- **Écarts couverts :** écrans n° 8

### R-54 — Les raisons de refus viennent du moteur, avec le code du serveur

- **Règles :** F-01, F-03
- **Gravité :** majeur
- **Rôle :** interface-senior (avec backend-senior pour `core`)
- **Fichiers :** `core` (`preyOffer`, `raidOffer`, `placeOffer`, `gatherOffer`, `migrateOffer`,
  `escortOffer`), `PreySheet.tsx`, `RivalsView.tsx`, `MapView.tsx`, `WorldView.tsx`,
  `EventsSheet.tsx`, `FeedsPanel.tsx`
- **Constat :** chaque fiche réécrit ses conditions de refus dans son ordre
  (`PreySheet.tsx:53-58`, `WorldView.tsx:541-548`…) : l'écran peut proposer ce que le serveur
  refuse.
- **Terminé quand :** chaque `*Offer` rend `blocked` avec le code d'`applyOrder` ; test : même
  code que le moteur pour chaque refus.
- **Attend :** R-53
- **Écarts couverts :** écrans n° 9

### R-55 — Le coût et la durée des cellules filles viennent du moteur

- **Règles :** F-01
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/TroopPanel.tsx`, `core`, `data`
- **Constat :** coût, « ×2 », borne 1 000 000 et fin de formation recalculés dans l'écran
  (`TroopPanel.tsx:66-69, 117-127`).
- **Terminé quand :** `trainCost`, `trainingEndsAt`, limite du schéma exportée ; tests.
- **Attend :** R-53
- **Écarts couverts :** écrans n° 10

### R-56 — Taux net, réserve pleine, énergie, fenêtres de frappe : par le moteur

- **Règles :** F-01, F-03
- **Gravité :** majeur
- **Rôle :** interface-senior (avec backend-senior pour `core`)
- **Fichiers :** `core`, `data`, `client/App.tsx`, `MapView.tsx`, `PreySheet.tsx`,
  `RivalsView.tsx`, `client/game/store.ts`, `missing.ts`, `research.ts`
- **Constat :** formules de jeu dans l'écran (`App.tsx:757, 771-772, 811`, `PreySheet.tsx:60-61`)
  et dans le socle : limite de 100 touchers recopiée (`store.ts:42`), taux net
  (`missing.ts:18-21`), Gènes ouverts par `hunt` (`research.ts:16`).
- **Terminé quand :** `netRate`, `isFull`, `nextEnergyAt`, `leviathanWarning`, `strikeWindow`
  dans `core`, testés ; élément `genes` dans `UNLOCKS`.
- **Attend :** rien
- **Écarts couverts :** écrans n° 11 ; socle n° 32

### R-57 — Les règles de combat quittent l'écran

- **Règles :** F-01
- **Gravité :** majeur
- **Rôle :** interface-senior (avec backend-senior pour `core`)
- **Fichiers :** `client/ui/RivalsView.tsx`, `client/ui/BattleSheet.tsx`, `core`, `data`
- **Constat :** brouillard ×0,7 / ×1,3, force contre un humain, fourchette d'espionnage et
  pertes prévues calculés dans l'écran (`RivalsView.tsx:53-55, 271-278`, `BattleSheet.tsx:254`).
- **Terminé quand :** `guardRange`, `humanRaidForce`, `spyTroopRange`, `plannedLoss` dans
  `core`, testés.
- **Attend :** R-83
- **Écarts couverts :** écrans n° 12

### R-58 — Bonus, seuils et récompenses ne sont plus écrits dans l'écran

- **Règles :** F-01
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `DrillPanel.tsx`, `EvolutionPanel.tsx`, `AllianceSheet.tsx`,
  `AdvancedSheet.tsx`, `ContestSheet.tsx`, `ApexSheets.tsx`, `client/App.tsx`, `core`, `data`
- **Constat :** pourcentages, « 3 organites », « niveau 5 », tranches de récompenses et niveau
  de Noyau exigé en dur (`DrillPanel.tsx:31-32`, `AllianceSheet.tsx:42, 96`, `App.tsx:1904`).
- **Terminé quand :** fonctions d'offre de `core` (`levelOffer`, `shopOffer`, `rewardBands`…)
  testées ; aucun chiffre d'équilibrage dans ces fichiers.
- **Attend :** R-70
- **Écarts couverts :** écrans n° 13

### R-59 — Le badge « Événements » annonce le même nombre que la liste

- **Règles :** F-01
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `core` (`reachableEvents`), `EventsSheet.tsx`, `client/App.tsx`, `WorldView.tsx`
- **Constat :** trois filtres différents (`EventsSheet.tsx:44-46`, `App.tsx:589-591`,
  `WorldView.tsx:488`).
- **Terminé quand :** une seule fonction aux trois endroits ; test.
- **Attend :** rien
- **Écarts couverts :** écrans n° 14

### R-60 — Toute la mer peut être mise à portée du doigt — fait le 09/12/2026

- **Règles :** F-01
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/game/worldView.ts`, test
- **Constat :** `EDGE = 126` (`worldView.ts:21`) alors que la plus grande zone fait 140.
- **Terminé quand :** limite tirée d'`OCEAN` de `data` ; test « chaque case peut être centrée ».
- **Fait :** la limite vient d'`oceanRadius()` du moteur (140, tiré d'`OCEAN`). Le test « chaque
  case de l'océan peut être centrée » le vérifie de près et à mi-recul ; la vue peut aussi dépasser
  le bord d'une demi-vue, pour que le bord vienne au milieu de l'écran (demande du 08/12/2026).
- **Attend :** rien
- **Écarts couverts :** socle n° 27

### R-61 — L'écran demande à la table de déblocage, jamais au palier lui-même

- **Règles :** F-03
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/App.tsx`, `AdvancedSheet.tsx`, `TroopPanel.tsx`, `MapView.tsx`,
  `WorldView.tsx`, `RivalsView.tsx`, `client/game/unlock.ts`, `data/unlocks.ts`
- **Constat :** onze comparaisons de `state.tier` à `BALANCE.*.tier` ou à un nombre
  (`App.tsx:434, 443, 709, 1817`…).
- **Terminé quand :** tout passe par `isVisible` ; `opensView` dans la table ; le test par
  palier de R-102 reste vert.
- **Attend :** R-102
- **Écarts couverts :** écrans n° 15

### R-62 — La logique cachée dans `ui/` part dans `game/`, avec ses tests

- **Règles :** F-02, F-22, C-11
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `AdvancedSheet.tsx`, `StorageHint.tsx`, `MissingHint.tsx`, `RankingSheet.tsx`,
  `JournalSheet.tsx`, `GazetteSheet.tsx`, `FeedsPanel.tsx`, `CompanionPanel.tsx`,
  `AllianceSheet.tsx` → `client/game/{advanced,missing,ranking,reports,gazette,feeds,banner}.ts`
- **Constat :** des règles et des textes composés sont exportés depuis `ui/` et échappent aux
  tests (`JournalSheet.tsx:14-42`, `FeedsPanel.tsx:56-166`…). La part de `RivalsView.tsx` est
  faite par R-83.
- **Terminé quand :** un fichier de `ui/` n'exporte que des composants ; chaque fonction déplacée
  a son test. Déplacement sans changement de comportement.
- **Attend :** rien
- **Écarts couverts :** écrans n° 7

### R-63 — Plus aucun texte, unité ou signe écrit dans les composants

- **Règles :** F-07
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/App.tsx`, `TitlePage.tsx`, `RivalsView.tsx`, `TroopPanel.tsx` et les
  autres fichiers cités, `client/game/text.ts`, `data`, `scripts/make-presentation.cjs`,
  `public/decouvrir/`, `public/discover/`
- **Constat :** « EN/FR », « h », « % », « /min », chiffres romains, « : » à la française,
  `aria-label` composés (`App.tsx:665, 671`, `TitlePage.tsx:21-22`…) ; « s » et « min » en dur
  (`text.ts:80-85`) ; pages de présentation recopiées à la main.
- **Terminé quand :** `pnpm regles` n'affiche plus `F-07/texte` ; `pnpm dette` retire ses quatre
  lignes ; les deux pages sont générées depuis un seul fichier de textes.
- **Attend :** rien
- **Écarts couverts :** écrans n° 26 ; socle n° 36

### R-64 — Une phrase est une seule clé, jamais deux traductions collées

- **Règles :** F-07
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/App.tsx`, `SeasonSheets.tsx`, `EventsSheet.tsx`, `AllianceSheet.tsx`,
  `QuestSheet.tsx`, `ApexSheets.tsx`, `StorageHint.tsx`, `EvolutionPanel.tsx`,
  `AdvancedSheet.tsx`, `data/i18n`
- **Constat :** `t("label.in") + " " + compte` et `.toLowerCase()` sur une traduction
  (`App.tsx:830, 855-856`…).
- **Terminé quand :** une clé par phrase avec trous nommés ; plus aucune concaténation de `t()`.
- **Attend :** rien
- **Écarts couverts :** écrans n° 27

### R-65 — Les couleurs passent par les jetons et suivent la charte

- **Règles :** F-08, F-14
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** feuilles de `client/theme/`, `client/cell/draw.ts` (après R-84),
  `client/cell/oceanLife.ts`, `client/cell/land.ts`, `client/cell/plate.ts`, `client/App.tsx`,
  `RivalVignette.tsx`, `icons.tsx`, `MapView.tsx`, `tokens.css`
- **Constat :** couleurs en dur, parfois hors charte (`app.css:2138-2211`, `draw.ts:464`,
  `oceanLife.ts:291`) ; `PLATE.moss` sur l'île de papier (`land.ts:79-82`) ; teintes et tailles
  d'icônes en dur dans les `.tsx` (`App.tsx:154-160`, `icons.tsx:11-12`).
- **Terminé quand :** `pnpm regles` n'affiche plus `F-08/couleur` ; captures avant et après.
- **Attend :** R-98
- **Écarts couverts :** socle n° 20, 39 ; écrans n° 34

### R-66 — Les cibles de l'océan font 44 px, la hauteur suit l'écran du téléphone

- **Règles :** F-10
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** feuilles `world.css` et voisines (après R-98)
- **Constat :** `.organism` mesure 40 × 40 px (`app.css:1749-1751`) ; des tailles en `vh`
  bougent avec la barre d'adresse (`app.css:500, 1356, 3855`).
- **Terminé quand :** zone touchable de 48 px ; `dvh` partout ; captures téléphone.
- **Attend :** R-98
- **Écarts couverts :** socle n° 23, 45

### R-67 — Aucun style ne dépend d'un identifiant de test

- **Règles :** F-09, F-22
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `counters.css` (après R-98), `client/App.tsx` (ou `Counters.tsx` après R-75)
- **Constat :** la mise en page des compteurs dépend de `[data-testid="counter-proteins"]` et
  de `:has()` (`app.css:1088-1137, 1563`).
- **Terminé quand :** classe `is-four` posée par le composant ; aucun `data-testid` dans les
  feuilles.
- **Attend :** R-98
- **Écarts couverts :** socle n° 25

### R-68 — Les couches d'affichage ont leur échelle de jetons

- **Règles :** F-08, F-09
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `tokens.css`, feuilles de `client/theme/`, hôte des fiches (portail)
- **Constat :** 11 valeurs de `z-index` sans échelle et un contournement
  `.hub:has(.veil) { z-index: 50 }` (`app.css:130, 656, 871…`).
- **Terminé quand :** jetons `--layer-*` ; fiches dans un portail ; plus aucun `z-index` en
  chiffre.
- **Attend :** R-98, R-45
- **Écarts couverts :** socle n° 26

### R-69 — Les tailles de texte suivent l'échelle de la charte

- **Règles :** F-08
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `tokens.css` (`--text-11` à `--text-40`), feuilles de `client/theme/`
- **Constat :** aucun jeton de taille ; environ 300 tailles en dur, souvent hors échelle
  (12, 14, 18 px…) ; espacements en dur (`app.css:415, 621-622…`).
- **Terminé quand :** captures avant et après validées ; livre le contrôle **F-08 « tailles de
  texte et couches contrôlées par la machine »** (avec les couches de R-68).
- **Attend :** R-68 (D6 : oui)
- **Écarts couverts :** socle n° 19

## Lot 5 — Découper les gros fichiers (la dette de taille)

Ces tâches **ne changent aucun comportement** : elles déplacent du code. Un remaniement ne
voyage jamais avec une correction (C-13). Les tests existants restent verts sans être retouchés ;
l'ancien fichier reste comme relais (`export … from`) tant que des imports y pointent. Le
découpage suit celui proposé par le rapport cité, qui fait foi pour le détail. Chaque tâche est
terminée quand `pnpm regles` n'affiche plus `C-03/fichier` pour ce fichier et que `pnpm dette`
a retiré sa ligne (et, quand ils disparaissent aussi, ses `C-03/fonction` et `C-03/chemins`).
Les autres lignes `C-03` de `dette.json` (fonctions longues dans des fichiers de taille
correcte) baissent avec les tâches qui touchent ces fichiers.

Avant la première étape d'`App.tsx` : le test par palier de R-102, qui fige la liste des
éléments visibles et doit rester vert à chaque étape.

### R-70 — App.tsx, étape 1 : la fiche d'organite et le choix de mutation

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/App.tsx` → `client/ui/OrganelleSheet.tsx` (fiche d'organite,
  `canAfford` part avec elle), `client/ui/MutationChoice.tsx`
- **Constat :** `App.tsx` fait 2 133 lignes (`C-03/fichier` : 1 621 de trop).
- **Terminé quand :** `App.tsx` a perdu ces deux composants ; R-102 vert.
- **Attend :** R-102
- **Écarts couverts :** (préparation de écrans n° 6, couvert par R-81)
- **Avancement :** le choix de mutation est sorti d'`App.tsx` le 08/12/2026 (son fichier a été retiré le
  23/12/2026), `canAfford` le 14/12/2026 vers `game/afford.ts`, sans attendre la fiche, et la fiche
  d'organite le 25/12/2026 vers `ui/OrganelleSheet.tsx`. Reste R-102.

### R-71 — App.tsx, étape 2 : une bannière de note unique

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** nouveau `client/ui/Notice.tsx` (bannière `.loss`, `role="status"`, croix)
- **Constat :** le même motif de bannière est copié une dizaine de fois dans `App.tsx`.
- **Terminé quand :** les bannières passent par `Notice` ; R-102 vert.
- **Attend :** R-70
- **Écarts couverts :** (préparation de écrans n° 6)

### R-72 — App.tsx, étape 3 : les notes nées des événements du moteur

- **Règles :** C-03, F-02, F-22
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/game/notes.ts` (`notesFromEvents`, pur, testé),
  `client/game/useGameNotes.ts`, `client/ui/GameNotes.tsx`
- **Constat :** 13 notes et leur abonnement vivent dans `App`.
- **Terminé quand :** `notesFromEvents` testé ; R-102 vert.
- **Attend :** R-71
- **Écarts couverts :** (préparation de écrans n° 6)

### R-73 — App.tsx, étape 4 : la pile des fiches et la cible du guide

- **Règles :** C-03, F-02, F-22
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/game/sheets.ts` (type `Sheet`, pile, `useSheets`),
  `client/game/guideTarget.ts` (`guideAction`, pur, testé)
- **Constat :** 17 drapeaux de fiches et un `switch` du guide dans `App`.
- **Terminé quand :** `guideAction` testé ; R-102 vert.
- **Attend :** R-72
- **Écarts couverts :** (préparation de écrans n° 6)

### R-74 — App.tsx, étape 5 : le modèle de l'écran

- **Règles :** C-03, F-02, F-22
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/game/screen.ts` (`screenModel`, pur, testé)
- **Constat :** une trentaine de valeurs dérivées de l'état calculées dans `App`.
- **Terminé quand :** `screenModel` testé ; R-102 vert.
- **Attend :** R-73
- **Écarts couverts :** (préparation de écrans n° 6)

### R-75 — App.tsx, étape 6 : la barre du haut et les compteurs

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/TopBar.tsx`, `client/game/taps.ts` (pur, testé),
  `client/ui/Counters.tsx`
- **Constat :** barre du haut, touchers et compteurs dans `App`.
- **Terminé quand :** R-102 vert.
- **Attend :** R-74
- **Écarts couverts :** (préparation de écrans n° 6)

### R-76 — App.tsx, étape 7 : les bandeaux d'alerte

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/AlertStrips.tsx`
- **Constat :** ouverture, alarme, attaque, crise, anoxie, Léviathan dans `App`.
- **Terminé quand :** R-102 vert.
- **Attend :** R-75
- **Écarts couverts :** (préparation de écrans n° 6)

### R-77 — App.tsx, étape 8 : la lentille de la cellule

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/CellLens.tsx` (lentille, échelle, emplacements, file de
  construction, `SLOT_POSITION`)
- **Constat :** la vue de la cellule est écrite dans `App`.
- **Terminé quand :** R-102 vert.
- **Attend :** R-76
- **Écarts couverts :** (préparation de écrans n° 6)

### R-78 — App.tsx, étape 9 : les onglets des vues

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/ViewTabs.tsx`
- **Constat :** le routage des quatre vues est écrit dans `App`.
- **Terminé quand :** R-102 vert.
- **Attend :** R-77
- **Écarts couverts :** (préparation de écrans n° 6)

### R-79 — App.tsx, étape 10 : les accès et l'hôte des fiches

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/Hub.tsx` (boutons d'accès et badges), `client/ui/SheetHost.tsx`
  (rend la fiche du sommet de la pile)
- **Constat :** toutes les `{xOpen && <XSheet/>}` sont dans `App`.
- **Terminé quand :** R-102 vert.
- **Attend :** R-78
- **Écarts couverts :** (préparation de écrans n° 6)

### R-80 — App.tsx, étape 11 : les frappes de chasse et de raid

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/FightPrompts.tsx`
- **Constat :** bouton « Frapper » et bulle du raid dans `App`.
- **Terminé quand :** R-102 vert.
- **Attend :** R-79
- **Écarts couverts :** (préparation de écrans n° 6)

### R-81 — App.tsx, étape 12 : les voiles d'absence et de palier ; App n'assemble plus que

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/AbsenceNote.tsx`, `client/ui/RevealNote.tsx` (sur `Dialog` de R-45)
- **Constat :** `App` fait environ 1 700 lignes, 45 états, 20 gestionnaires (`App.tsx:167-1862`).
  L'étape 13 du rapport (`useOrders`, `storageKeys`) est faite par R-38 et R-40.
- **Terminé quand :** `App` ne fait qu'assembler (≈ 120 lignes) ; `pnpm regles` n'affiche plus
  `App.tsx` dans `C-03/fichier` ; R-102 vert.
- **Attend :** R-80, R-45, R-38, R-40
- **Écarts couverts :** écrans n° 6

### R-82 — WorldView.tsx en sept morceaux

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/WorldView.tsx` → `DepositSheet.tsx`, `MigrateSheet.tsx`,
  `PredatorSheet.tsx`, `WorldMarker.tsx`, `WorldMarkers.tsx`, `WorldHud.tsx` (dans `ui/`) ;
  `client/game/useCameraGestures.ts`, `client/game/oceanScene.ts` (pur, testé)
- **Constat :** 792 lignes (`C-03/fichier` : 361 de trop). Découpage : `audit-ecrans.md`,
  « ui/WorldView.tsx ».
- **Terminé quand :** `WorldView` garde la mesure, la sélection et l'assemblage.
- **Attend :** R-102
- **Écarts couverts :** (dette `C-03/fichier`, sans numéro d'écart)

### R-83 — RivalsView.tsx en morceaux, et un seul choix du groupe

- **Règles :** C-03, F-02
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/RivalsView.tsx` → `PartyPicker.tsx`, `DefensePanel.tsx`,
  `RivalRow.tsx`, `RivalSheet.tsx`, `SpyReport.tsx`, `RaidChance.tsx`, `SpyButton.tsx` ;
  `client/game/party.ts`, `client/game/rivals.ts`, `client/game/night.ts` (purs, testés),
  `fillText` dans `client/game/text.ts`, `client/game/clipboard.ts` ; `PreySheet.tsx`,
  `FeedsPanel.tsx`, `BattleSheet.tsx`, `SeasonSheets.tsx`, `GazetteSheet.tsx`
- **Constat :** 684 lignes (247 de trop). Trois copies du choix du groupe, deux `fill`, deux
  presse-papiers (`PreySheet.tsx:46-48`, `FeedsPanel.tsx:353-355`). Découpage :
  `audit-ecrans.md`, « ui/RivalsView.tsx ».
- **Terminé quand :** `RivalsView` ≈ 60 lignes ; une seule copie de chaque fonction.
- **Attend :** R-102
- **Écarts couverts :** écrans n° 47

### R-84 — cell/draw.ts par partie du dessin

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/cell/draw.ts` → `geometry.ts` (`ellipse`, `turned`, cercle gradué),
  `color.ts`, `relief.ts`, `decor.ts`, `membrane.ts`, `traits.ts` (une fonction par mutation),
  `organelles.ts` (une par organite), `ripples.ts`, `drawScene.ts` (l'ordre de dessin)
- **Constat :** 290 lignes de trop. Découpage : `audit-socle-client.md`, « cell/draw.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** rien
- **Écarts couverts :** (dette `C-03/fichier`)

### R-85 — cell/oceanLife.ts par sorte d'être dessiné

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/cell/oceanLife.ts` → `organisms.ts`, `deposits.ts`, `predators.ts`,
  `eventZones.ts` (et `geometry.ts` de R-84)
- **Constat :** 86 lignes de trop. Découpage : `audit-socle-client.md`, « cell/oceanLife.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** R-84
- **Écarts couverts :** (dette `C-03/fichier`)

### R-86 — game/community.ts : lectures d'un côté, appels de l'autre

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/game/community.ts` → `read.ts` (partagé avec `api.ts`), `stats.ts`,
  `feeds.ts`, `chat.ts`, `museum.ts`
- **Constat :** 16 lignes de trop. Découpage : `audit-socle-client.md`, « game/community.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** rien
- **Écarts couverts :** (dette `C-03/fichier`)

### R-87 — core/player.ts : la sauvegarde dans son dossier

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/player.ts` → `core/save/write.ts`, `guards.ts`, `battle.ts`,
  `sorties.ts`, `progress.ts`, `read.ts`
- **Constat :** 657 lignes de trop. Découpage : `audit-moteur.md`, « player.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** rien (plus simple après R-24 et R-08)
- **Écarts couverts :** (dette `C-03/fichier`)

### R-88 — core/types.ts par sujet — fait le 29/11/2026

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/types.ts` → `core/types/units.ts`, `state.ts`, `combat.ts`, `crowd.ts`,
  `events.ts`, `result.ts`
- **Constat :** 223 lignes de trop. Découpage : `audit-moteur.md`, « types.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** rien
- **Écarts couverts :** (dette `C-03/fichier`)

### R-89 — core/apply.ts : un fichier par famille d'ordres

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/apply.ts` → `core/orders/economy.ts`, `mutations.ts`, `sorties.ts` (avec
  `depart`, aujourd'hui copié trois fois), `companion.ts`, `protection.ts`
- **Constat :** 308 lignes de trop. Découpage : `audit-moteur.md`, « apply.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** rien
- **Écarts couverts :** (dette `C-03/fichier`)

### R-90 — core/rivals.ts : identité, portée, force, raid, défense, protections

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/rivals.ts` → `core/rivals/identity.ts`, `reach.ts`, `strength.ts`,
  `raid.ts`, `defense.ts`, `protection.ts`
- **Constat :** 191 lignes de trop. Découpage : `audit-moteur.md`, « rivals.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** R-26 (pour ne pas déplacer un code qui va changer)
- **Écarts couverts :** (dette `C-03/fichier`)

### R-91 — core/versus.ts, et le duel coupé en étapes

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `core/versus.ts` → `core/versus/target.ts`, `spy.ts`, `escort.ts`, `duel.ts`
  (`resolveDuel` coupé en `duelSides`, `duelLosses`, `defenderAfter`, `attackerAfter`,
  `helpersAfter`, `bouncedDuel`)
- **Constat :** 70 lignes de trop ; `resolveDuel` fait environ 225 lignes. Découpage :
  `audit-moteur.md`, « versus.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** rien
- **Écarts couverts :** (dette `C-03/fichier`)

### R-92 — data/schema.ts par thème

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `data/schema.ts` → `data/schema/primitives.ts`, `cell.ts`, `troops.ts`,
  `fights.ts`, `world.ts`, `economy.ts`, `alliance.ts`, `balance.ts`, `unlock.ts`, `orders.ts`,
  `requests.ts`
- **Constat :** 329 lignes de trop. Découpage : `audit-donnees.md`, « schema.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** rien (R-33 se fait mieux après)
- **Écarts couverts :** (dette `C-03/fichier`)

### R-93 — data/balance.ts par thème

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `data/balance.ts` → `data/balance/cell.ts`, `troops.ts`, `fights.ts`,
  `world.ts`, `economy.ts`, `alliance.ts`
- **Constat :** 468 lignes de trop. Découpage : `audit-donnees.md`, « balance.ts ».
- **Terminé quand :** critères du lot.
- **Attend :** R-92
- **Écarts couverts :** (dette `C-03/fichier`)

### R-94 — data/i18n/fr.ts par thème — fait le 29/11/2026

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `data/i18n/fr.ts` → `data/i18n/fr/cell.ts`, `troops.ts`, `map.ts`,
  `rivals.ts`, `ranking.ts`, `alliance.ts`, `gazette.ts`, `guide.ts`, `account.ts`
- **Constat :** 873 lignes de trop. Découpage : `audit-donnees.md`, « fr.ts et en.ts ».
- **Terminé quand :** critères du lot ; `TextKey` inchangé.
- **Attend :** rien
- **Écarts couverts :** (dette `C-03/fichier`)

### R-95 — data/i18n/en.ts par thème, vérifié morceau par morceau — fait le 29/11/2026

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `data/i18n/en.ts` → `data/i18n/en/…` (mêmes morceaux, chacun en
  `satisfies Record<keyof typeof frCell, string>`)
- **Constat :** 855 lignes de trop.
- **Terminé quand :** critères du lot ; le compilateur vérifie toujours chaque clé.
- **Attend :** R-94
- **Écarts couverts :** (dette `C-03/fichier`)

### R-96 — bots/human.ts : une fonction par décision du joueur

- **Règles :** C-03
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `bots/human.ts` → `bots/human/options.ts`, `build.ts`, `army.ts`,
  `harvest.ts`, `session.ts`, `report.ts`
- **Constat :** 159 lignes de trop. Découpage : `audit-donnees.md`, « human.ts ».
- **Terminé quand :** critères du lot ; mêmes rapports des robots à graine égale.
- **Attend :** rien
- **Écarts couverts :** (dette `C-03/fichier`)

### R-97 — La fonction Supabase ne fait plus que reconnaître, brancher, répondre — fait le 30/11/2026

- **Règles :** B-04, C-03, C-01
- **Gravité :** majeur
- **Rôle :** backend-senior
- **Fichiers :** `fn` → `server/` (`handleResume`, `handleDelete`, `handleStats`,
  `currentSeason`, `createSupabaseRepositories`, `crowdCache`)
- **Constat :** 546 lignes : logique de `/reprendre`, `/supprimer`, `/stats`, choix de saison,
  cache de foule, `as` sur des valeurs de la base (`fn`:315, 324-333).
- **Terminé quand :** `pnpm regles` n'affiche plus `B-04/taille` ni `fn` dans `C-03` ; les
  adaptateurs vérifient les valeurs par schéma ; tests de `server`.
- **Attend :** rien
- **Écarts couverts :** serveur n° 8

### R-98 — app.css en 26 feuilles, dans le même ordre

- **Règles :** F-09
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** `client/theme/app.css` → `base.css`, `controls.css`, `sheet.css`,
  `topbar.css`, `counters.css`, `lens.css`, `organelle-sheet.css`, `map.css`, `world.css`,
  `views.css`, `page-atlas.css`, `rivals.css`, `research.css`, `troops.css`, `prey-raid.css`,
  `quests-chest.css`, `journal-battle.css`, `alliance.css`, `gazette.css`, `ranking.css`,
  `guide-lexicon.css`, `apex.css`, `menu-account.css`, `stats.css`, `flights.css`,
  `opening.css`, `trial.css`, `wide.css`, `motion.css` (en dernier) ; `client/main.tsx`
- **Constat :** 4 424 lignes ; `!important` hors de `motion.css` (`app.css:861-862`).
  Découpage ligne à ligne : `audit-socle-client.md`, « theme/app.css ».
- **Terminé quand :** chaque feuille < 400 lignes ; `pnpm regles` n'affiche plus `F-09/taille`
  ni `F-09/important` ; captures identiques avant et après.
- **Attend :** rien
- **Écarts couverts :** socle n° 37

### R-99 — Chaque sélecteur n'est défini qu'une fois

- **Règles :** F-09
- **Gravité :** majeur
- **Rôle :** interface-senior
- **Fichiers :** feuilles de `client/theme/`
- **Constat :** `.sheet`, `.view`, `.page`, `.counters`, `.defense`, `.rival`… sont redéfinis
  plus loin (`app.css:676/711` puis `3077`…).
- **Terminé quand :** chaque paire fusionnée avec les valeurs qui gagnent aujourd'hui ; captures
  identiques.
- **Attend :** R-98
- **Écarts couverts :** socle n° 24

## Lot 6 — Les contrôles automatiques à construire

Les 25 contrôles « à construire » de `dette.json` sont livrés ainsi : B-02 R-17, B-08 R-10,
B-13 R-12, B-14 R-11, B-20 R-08, B-21 R-32, B-22 R-07 puis R-137, B-25 R-26, B-27 R-16, B-28 R-14,
B-29 R-15, B-30 R-29, B-31 R-24, F-08 R-69, F-11 R-47, F-12 R-45, F-13 R-09, F-19 R-40,
F-15 R-52, F-20 R-42, F-21 R-41. Restent ces quatre. Chacun touche la barrière : ADR dans la
même PR. Cinq tâches de plus (R-133 à R-137) sont nées des relectures du gardien, le jour
même : elles ne viennent pas des cinq rapports. R-138 (lot 2) est née de la relecture de R-11,
R-143 (lot 2) de celle de la tâche A2 de R-139.
R-139 (lot 3) vient d'une décision du propriétaire (ADR 0023), R-140 (lot 3) aussi (ADR 0036 et
0037 ; réponses : ADR 0038 à 0041 et 0046 à 0050), R-141 (lot 3) aussi (ADR 0027 à 0032, 0034 à 0037, 0042,
0043, 0045 et 0051), et R-142 (lot 3) aussi (ADR 0035 à 0037 et 0042 à 0045 ; réponses :
ADR 0054, 0055, 0057 et 0058).

### R-100 — Lint et contrôle de types de la fonction Supabase

- **Règles :** C-01, B-04, C-18
- **Gravité :** majeur
- **Rôle :** tests-qualite
- **Fichiers :** `eslint.config.js`, `tsconfig.json`, `ci.yml` (`deno check`, `deno lint`), `fn`
- **Constat :** `supabase/**` est exclu du lint et des types (`eslint.config.js`, `ignores`) ;
  `supabase-js@2` est importé sans version exacte (`fn`:16).
- **Terminé quand :** livre le contrôle **C-01 « lint et types de supabase/functions »** ;
  import à version exacte.
- **Attend :** R-97
- **Écarts couverts :** données n° 5

### R-101 — Des outils de mise en ligne figés et des dépendances auditées

- **Règles :** C-18, C-07
- **Gravité :** majeur
- **Rôle :** tests-qualite
- **Fichiers :** `ci.yml`, `package.json`, `pnpm-lock.yaml`, `.github/dependabot.yml`,
  `scripts/regles/`
- **Constat :** actions en `@v4`, `supabase@2` et `wrangler@4` par `npx --yes`
  (`ci.yml:20-23, 56, 93…`) ; aucun audit ; `@vitest/coverage-v8` exact face à `vitest` en `^`.
- **Terminé quand :** actions figées par SHA, `supabase` et `wrangler` verrouillés, `pnpm audit`
  en CI, versions alignées ; livre le contrôle **C-18 « versions exactes des outils de la CI,
  audit des dépendances »**.
- **Attend :** rien
- **Écarts couverts :** données n° 8, 9, 29

### R-102 — Les tests d'écran tournent, et un test par palier

- **Règles :** F-03, F-22
- **Gravité :** majeur
- **Rôle :** tests-qualite
- **Fichiers :** `vitest.config.ts` (`*.test.tsx`, environnement par paquet), premier test de
  rendu d'`App` dans `packages/client/src/`
- **Constat :** aucun `*.test.tsx` et aucun environnement de rendu (`vitest.config.ts`) : rien
  ne vérifie qu'à un palier, seuls ses éléments existent à l'écran.
- **Terminé quand :** livre le contrôle **F-03 « un test par palier : seuls ces éléments
  existent à l'écran »** (rendu de 0 à `MAX_RELEASED_TIER`, comparé à la table).
- **Attend :** rien
- **Écarts couverts :** écrans n° 16

### R-103 — La première session jouée dans un vrai navigateur, à chaque PR

- **Règles :** F-22, C-11, F-21
- **Gravité :** majeur
- **Rôle :** tests-qualite
- **Fichiers :** Playwright (ADR : dépendance nouvelle), `ci.yml`
- **Constat :** l'ADR 0002 a choisi Playwright, mais aucun parcours n'existe ; ni la première
  minute du joueur, ni le programme de mise en réserve ne sont joués en vrai.
- **Terminé quand :** « Naître → toucher → construire la Centrale » à 375 px sur le site
  construit ; livre le contrôle **F-22 « parcours de bout en bout (Playwright) en CI »**.
  Le parcours mesure aussi la place de la planche (ADR 0097, en remplacement d'un test qui
  lisait la feuille de style) : à 375 × 812 et à 1280 × 800, avec et sans le bandeau du tuto,
  la boîte de la cellule (onglet Cellule) et celle de la goutte (onglet Carte) sont égales.
- **Attend :** R-102
- **Écarts couverts :** données n° 6 ; socle n° 29

### R-133 — `pnpm dette` laisse les registres en forme

- **Règles :** C-02, C-15
- **Gravité :** mineur
- **Rôle :** tests-qualite
- **Fichiers :** `package.json` (commande `dette`), un ADR
- **Constat :** `eslint --prune-suppressions` réécrit `eslint-suppressions.json` sans saut de
  ligne final ; `pnpm format` échoue ensuite. Les auteurs de R-88 et de R-94 ont dû annuler ce
  changement à la main.
- **Terminé quand :** `pnpm dette` remet lui-même le registre en forme ; un essai de la barrière
  le prouve ; l'ADR nomme `package.json`.
- **Attend :** rien
- **Écarts couverts :** aucun des rapports — relectures de R-88 et de R-94

### R-134 — Une clé de texte ne s'écrit que dans un seul fichier

- **Règles :** B-24
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `data/data.test.ts`
- **Constat :** `fr.ts` et `en.ts` assemblent neuf morceaux par `{ ...a, ...b }`. Une clé écrite
  dans deux morceaux serait écrasée sans rien dire, et les types ne le voient pas. Il n'y a
  aucun doublon aujourd'hui.
- **Terminé quand :** un test compare la somme des tailles des morceaux au nombre de clés, en
  français et en anglais, et échoue si une clé est écrite deux fois.
- **Attend :** rien
- **Écarts couverts :** aucun des rapports — relecture de R-94

### R-135 — Les règles de lint du livre ont leurs essais

- **Règles :** C-02, F-08, F-11, F-18, F-20
- **Gravité :** mineur
- **Rôle :** tests-qualite
- **Fichiers :** `scripts/regles/`, `eslint.config.js`, `docs/regles/communes.md`, un ADR
- **Constat :** les interdits d'écran, l'heure et le hasard injectés et les options de test
  interdites sont écrits dans `eslint.config.js` sans essai automatique : une faute dans un
  sélecteur les éteindrait sans bruit. Une option de test passée par une variable échappe au
  lint, et `C-02` ne dit pas que ce cas reste au gardien. `pnpm gardien bon` affiche un
  avertissement de Node (DEP0190).
- **Terminé quand :** un essai de la barrière fait passer un fichier fautif par ESLint pour
  chaque interdit et vérifie le refus ; `C-02` nomme ce qui reste au gardien ; l'avertissement a
  disparu ; l'ADR nomme ce qu'il touche.
- **Attend :** rien
- **Écarts couverts :** aucun des rapports — relectures de l'ADR 0017

### R-136 — Décider si un verdict survit à une simple remise à jour

- **Règles :** C-14
- **Gravité :** mineur
- **Rôle :** tests-qualite
- **Fichiers :** `scripts/regles/gardien.cjs`, `docs/regles/README.md`, un ADR
- **Constat :** le verdict nomme tout le contenu du dépôt. Quand deux branches sont relues en
  même temps, la seconde doit être remise à jour sur `main` puis recevoir un second verdict,
  alors que rien de ce qui a été relu n'a changé (vécu avec R-88 et R-94).
- **Terminé quand :** un ADR tranche : garder la règle telle quelle, ou faire porter le verdict
  sur le changement lui-même, qui survit à une remise à jour sans conflit. Si la règle change :
  essais de la barrière et livre mis à jour dans la même PR.
- **Attend :** rien
- **Écarts couverts :** aucun des rapports — mise en ligne de R-88 et de R-94

### R-137 — Une armée affamée se rattrape aussi dans un budget fixe

- **Règles :** B-22
- **Gravité :** bloquant
- **Rôle :** backend-senior
- **Fichiers :** `core/births.ts`, `core/advance.ts`, `core/budget.test.ts`
- **Constat :** quand une file de naissances dépasse ce que la cellule peut nourrir, une vague
  de famine passe chaque minute tant que des cellules naissent, et chaque vague coupe le lot de
  naissances. 27 jours d'absence avec une file de 100 000 ou de 1 000 000 de naissances et une
  armée affamée demandent 65 200 à 72 362 tours de boucle, environ 9 secondes : la partie reste
  bloquée (relecture de R-07 par le gardien).
- **Terminé quand :** famine et naissances en régime permanent rattrapées à coût borné, avec le
  résultat exact d'avant (comparaison large contre le moteur de `main`) ; `budget.test.ts`
  mesure aussi une armée affamée ; la ligne B-22 sort de `controles_a_construire` de
  `docs/regles/dette.json`.
- **Attend :** R-07
- **Écarts couverts :** aucun des rapports — relecture de R-07

### R-144 — Deux tests du moteur et des robots tiennent leur délai sur un PC chargé

- **Règles :** C-12, C-02
- **Gravité :** mineur
- **Rôle :** tests-qualite
- **Fichiers :** `core/budget.test.ts`, `bots/human.test.ts`
- **Constat :** le 04/12/2026, deux `pnpm check` entiers ont échoué par un délai dépassé, avec
  plusieurs vérifications à la fois sur le PC : `budget.test.ts:60` (« 27 jours d'absence et la
  plus grosse file de naissances : dans le budget », 5 767 ms pour 5 000) et `human.test.ts`
  (« rejouée avec la même graine, elle donne le même récit », plus de 60 s). Relancés seuls, ils
  passent. Ils sont trop près de leur délai (relecture de la lecture souple de R-142d par le
  gardien).
- **Terminé quand :** les deux tests sont allégés, ou portent un délai explicite et justifié,
  sans affaiblir ce qu'ils contrôlent (règle `C-02`) ; deux `pnpm check` en même temps passent.
- **Attend :** rien
- **Écarts couverts :** aucun des rapports — relecture de R-142d

## Lot 7 — Mineurs

### R-104 — Un essai perdu ne brûle plus une place dans le monde

- **Règles :** B-06
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `server/service.ts`, migration (`enregistrer`)
- **Constat :** `nextSlot()` est appelé à chaque essai, avant l'écriture
  (`service.ts:116-126, 167-170`).
- **Terminé quand :** test : deux premières visites simultanées prennent une seule place.
  Depuis R-11, un joueur qui a déjà sa place la retrouve (`prendre_place`) : le côté base est
  fait, il reste ce test côté serveur.
- **Attend :** rien (R-11 est faite)
- **Écarts couverts :** serveur n° 19

### R-105 — Une visite sans changement n'écrit rien

- **Règles :** B-12
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `server/service.ts`
- **Constat :** `/etat` réécrit l'état et monte la version à chaque visite
  (`service.ts:212-217`).
- **Terminé quand :** test : deux `/etat` sans changement, une seule écriture.
- **Attend :** rien
- **Écarts couverts :** serveur n° 20

### R-106 — Reprendre sa partie déplace aussi vitrine, attaques et votes

- **Règles :** B-06
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** migration (`transferer`), `supabase/tests/acces.sql`
- **Constat :** `transferer` ne déplaçait que l'état et les ordres (`mig/20261123000003`:35-38).
- **Terminé quand :** tout ce qui est au joueur suit sa partie. Aujourd'hui suivent, par
  `porter_la_partie` : `etats_joueur`, `ordres`, `places`, `fins_de_saison`, `planches` (ADR 0187), `codes_ami`,
  `invitations`, `amities`, `nouvelles_ami`, `marques_adresse` et `sanctions` (ADR 0209) ; par `porter_le_nom`
  (ADR 0228 et 0230) : `noms`, `noms_precedents`, `palmares_apex`, `vitrines`, `signalements_nom` et
  `signalements_nom_joueurs` ; par un déclencheur sur `etats_joueur` : `rythmes_joueur` (ADR 0257) et `avis`
  (ADR 0268). `demandes_ami` est effacée des deux côtés (ADR 0225). Restent sur l'ancien compte `sauvegardes`,
  `presences`, `arrivees`, `gardiens`, `attaques`, `renforts`, `espionnages`, `votes_chef`,
  `messages_alliance`, `signalements_messages`, `masques_discussion`, `debits`, `abonnements_push`,
  `notifications_prevues`, `demenagements`, `passages` et `signalements_comptes`, qui suit en même temps que
  `attaques`, jamais avant. Pour
  chaque table : elle suit, ou la raison pour laquelle elle ne suit pas est écrite. Puis, dans
  la même opération, l'ancien compte de visiteur est effacé seulement si plus aucune ligne ne
  lui est rattachée (ADR 0024) ; sinon il reste. La trace `comptes_ayant_joue` (ADR 0214) n'est pas
  au joueur : elle ne suit pas, ne compte pas parmi les lignes rattachées, et part avec l'ancien
  compte ; si une autre ligne le retient, elle reste aussi. `debits` : même traitement. Test SQL qui compare table par table, avant
  et après : rien de ce qui était au joueur n'a disparu ; si le déplacement échoue, rien n'est
  effacé. Les anciens comptes des liaisons passées ne sont pas touchés.
- **Attend :** rien
- **Écarts couverts :** serveur n° 21

### R-107 — Une seule forme d'erreur, des journaux sans donnée personnelle

- **Règles :** B-15, B-16, C-05
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `server/` (après R-97), `scripts/try-function.cjs`
- **Constat :** l'objet d'erreur brut est journalisé (`fn`:53, 56, 89…) ; codes hors liste et
  deux formes de réponse (`fn`:110, 114, 123…) ; une erreur ignorée (`fn`:174).
- **Terminé quand :** `logError(path, code, error)` ; test : toute erreur a la forme `{ status }`
  avec un code de la liste fermée. Suite de R-02 : `/reprendre` répond encore
  `{ error: "ancien" }`, hors de cette liste.
- **Attend :** R-97
- **Écarts couverts :** serveur n° 23, 24

### R-108 — La discussion s'ouvre selon la table de déblocage

- **Règles :** B-23
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `server/chat.ts`, migration
- **Constat :** ouverte selon `BALANCE.alliance.tier` comparé au palier de la vitrine
  (`chat.ts:18-23`).
- **Terminé quand :** `core` décide ; test.
- **Attend :** rien
- **Écarts couverts :** serveur n° 25

### R-109 — Un test parcourt tous les ordres : refusés au palier d'avant

- **Règles :** B-23
- **Gravité :** mineur
- **Rôle :** tests-qualite
- **Fichiers :** `core` (test), `data/data.test.ts`
- **Constat :** environ 19 ordres sans test « locked » ; rien ne vérifie que `ORDER_TYPES` et
  `OrderSchema` sont la même liste (`data.test.ts:33-46`).
- **Terminé quand :** les deux tests existent et parcourent la table.
- **Attend :** rien
- **Écarts couverts :** moteur n° 14 ; données n° 16

### R-110 — Les derniers chiffres en dur du moteur viennent de `data`

- **Règles :** B-03
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `core/rivals.ts`, `crisis.ts`, `banners.ts`, `power.ts`, `reports.ts`,
  `vitrine.ts`, `events.ts`, `versus.ts`, `data/balance.ts`
- **Constat :** poids d'une brique, moitié de force, courbe de crise, 65 %, plafonds du journal,
  `29 * DAY_MS`, `/ 7` (`rivals.ts:442`, `crisis.ts:49-50`, `events.ts:275`…).
- **Terminé quand :** tous tirés de `data` ; mêmes résultats.
- **Attend :** R-26
- **Écarts couverts :** moteur n° 16, 17

### R-111 — La relecture refuse ce qui est mal formé ou trop long

- **Règles :** B-20, B-21, C-01
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `core/save/read.ts` (après R-87)
- **Constat :** `duels`, `intel`, `apex`, `contest`, `nightStart` mal formés sont écartés sans
  rien dire (`player.ts:860-907, 1065-1101`) ; listes non bornées, mutation en double ; `as
number` sur des valeurs de la base (`player.ts:908-909`).
- **Terminé quand :** tests fast-check : champ abîmé refusé, liste trop longue refusée.
- **Attend :** R-24, R-87
- **Écarts couverts :** moteur n° 18, 19, 23

### R-112 — Les codes d'erreur jamais renvoyés disparaissent

- **Règles :** C-04, C-16
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `core/types.ts`
- **Constat :** `troopsFull` et `energyFull` ne sont jamais renvoyés (`types.ts:772, 834`).
- **Terminé quand :** retirés après vérification qu'aucun client ne les lit.
- **Attend :** rien
- **Écarts couverts :** moteur n° 21

### R-113 — Chaque commentaire au-dessus de ce qu'il décrit

- **Règles :** C-04, C-15
- **Gravité :** mineur
- **Rôle :** backend-senior et interface-senior
- **Fichiers :** `core/types.ts`, `core/player.ts`, `data/schema.ts`, `data/balance.ts`,
  `bots/cibles.test.ts`, `client/index.ts`, `client/game/text.ts`, `client/cell/MapCanvas.tsx`,
  `client/game/api.ts`
- **Constat :** commentaires orphelins ou faux (`types.ts:185, 632`, `schema.ts:272-276`,
  `index.ts:1`) ; `isRecord`, `ellipse`, cercle gradué recopiés.
- **Terminé quand :** commentaires justes ; une seule copie (modules de R-84 et R-86).
- **Attend :** R-84, R-86, R-88
- **Écarts couverts :** moteur n° 22 ; données n° 18 ; socle n° 40

### R-114 — Les documents disent ce que fait le code

- **Règles :** C-15
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `packages/bots/CLAUDE.md`, nouvel ADR qui complète les ADR 0006 et 0013
- **Constat :** `bots/CLAUDE.md` parle encore de « rivaux simulés » joués par des robots
  (l'ADR 0017 a corrigé la règle `B-26`) ; l'ADR 0013 parle du « carnet », périmé depuis
  l'ADR 0014 (le rôle `interface-senior` est déjà à jour).
- **Terminé quand :** les deux documents disent ce qui est.
- **Attend :** rien
- **Écarts couverts :** données n° 12 ; socle n° 47

### R-115 — Les données hors schéma passent par un schéma

- **Règles :** B-24
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `data/ids.ts`, `data/guide.ts`, `data/unlocks.ts`, `data/schema.ts`
- **Constat :** `FOSSIL_AGES`, `GUIDE_STEP_TIERS`, `MAX_RELEASED_TIER`… sans schéma ;
  `GuideStepSchema` non strict (`guide.ts:50, 99`).
- **Terminé quand :** schémas et tests.
- **Attend :** rien
- **Écarts couverts :** données n° 13

### R-116 — Aucun palier écrit en dur dans le guide ni dans les robots

- **Règles :** B-23, C-04
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `data/unlocks.ts`, `data/guide.ts`, `bots/human.ts`, `bots/simulate.ts`,
  `docs/adr/` (ADR 0004 aligné par un nouvel ADR)
- **Constat :** `FIRST_ATTACKABLE_TIER = 5` inutilisé et contredit par le 6 du code
  (`unlocks.ts:130`) ; `reports: 5` et `tier >= 3/4/5` en dur (`guide.ts:99`, `human.ts:338`).
- **Terminé quand :** paliers lus par `orderTier` ; constante supprimée ou seule source.
- **Attend :** R-96
- **Écarts couverts :** données n° 14, 15

### R-117 — Les textes que personne n'affiche sont retirés

- **Règles :** C-04
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `data/i18n/fr.ts`, `en.ts`, test
- **Constat :** environ 24 clés jamais citées (`state.nurseryFull`, `label.blind`…).
- **Fait :** vingt-six textes retirés le 23/12/2026, `state.nurseryFull` et `label.blind` compris.
- **Reste :** le test qui signale une clé jamais citée, et cinq clés : `counter.gain`,
  `counter.rateShort.gain`, `counter.rateShort.loss`, `counter.cap` et `league.note`.
- **Terminé quand :** retirées ou rebranchées ; test qui signale une clé jamais citée.
- **Attend :** rien
- **Écarts couverts :** données n° 17

### R-118 — Les mêmes trous en français et en anglais, et un anglais cohérent

- **Règles :** B-24
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `data/i18n/fr.ts`, `en.ts`, `data/data.test.ts`
- **Constat :** paramètres différents (`guide.build.text`, `guide.spy.text`) ; « defence » et
  « defense » ; « 1e » ; codes techniques affichés (`fr.ts:1031`).
- **Terminé quand :** test : même ensemble de paramètres par clé.
- **Attend :** rien
- **Écarts couverts :** données n° 19, 20

### R-119 — Des robots lisibles et typés

- **Règles :** C-04, C-01
- **Gravité :** mineur
- **Rôle :** backend-senior
- **Fichiers :** `bots/human/*` (après R-96), `bots/simulate.ts`, `core` (constantes exportées)
- **Constat :** `leaveWater` envoyé deux fois, dont une cachée (`human.ts:442-446`) ; `absorb`
  non typé (`simulate.ts:158-181`) ; `tierSeconds` sur 6 paliers ; constantes recopiées.
- **Terminé quand :** mêmes rapports à graine égale.
- **Attend :** R-96
- **Écarts couverts :** données n° 21, 22, 23, 25

### R-120 — Les tests des robots tiennent dans le délai par défaut

- **Règles :** C-02, C-12
- **Gravité :** mineur
- **Rôle :** tests-qualite
- **Fichiers :** `bots/simulate.ts`, `bots/cibles.test.ts`, `bots/human.test.ts`
- **Constat :** délais relevés à 30 et 60 s : les robots avancent seconde par seconde.
- **Terminé quand :** robots d'événement en événement ; délais par défaut.
- **Attend :** R-119
- **Écarts couverts :** données n° 24

### R-121 — Frontières de `data` et `bots`, et l'ADR de l'outillage

- **Règles :** C-06, C-07, B-26
- **Gravité :** mineur
- **Rôle :** tests-qualite
- **Fichiers :** `.dependency-cruiser.cjs`, nouvel ADR
- **Constat :** `data` et `bots` peuvent importer n'importe quelle bibliothèque
  (`.dependency-cruiser.cjs:34-40`) ; l'horloge y est déjà interdite. `vite`, `eslint`,
  `prettier`, `lefthook`, `commitlint` n'ont pas d'ADR (l'ADR 0017 couvre les deux autres).
- **Terminé quand :** `data` → `zod` seul, `bots` → aucune bibliothèque ; ADR « outillage ».
- **Attend :** rien
- **Écarts couverts :** données n° 26, 28

### R-122 — Le crochet avant envoi et le modèle de PR disent tout ce qui compte

- **Règles :** C-14, C-15, B-24, C-17
- **Gravité :** mineur
- **Rôle :** tests-qualite
- **Fichiers :** `lefthook.yml`, `.github/pull_request_template.md` (ADR : barrière)
- **Constat :** le crochet ne construit ni le site ni le serveur (`lefthook.yml:14-17`) ; le
  modèle ne demande ni journal d'équilibrage, ni ADR, ni mesure, ni verdict. Le 30/11/2026,
  R-10 a passé `pnpm check`, le verdict et le crochet, puis la CI l'a arrêté à l'étape « Essai
  de la fonction du serveur ». Depuis l'ADR 0133 (18/12/2026), `pnpm check` lance
  `pnpm server:bundle` et `pnpm server:try`, donc le crochet et le verdict aussi. Restent en CI
  seule `pnpm build` et `pnpm poids`, que l'auteur et le gardien lancent à la main avant le
  verdict, et le modèle de PR (journal d'équilibrage, ADR, mesure, verdict).
- **Terminé quand :** les deux fichiers à jour, ou ce qui ne tourne qu'en CI écrit.
- **Attend :** rien
- **Écarts couverts :** données n° 30, 33

### R-123 — Un manque se dit en mots, pas seulement en couleur

- **Règles :** F-03, F-11
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** `AllianceSheet.tsx`, `RivalsView.tsx`, `CompanionPanel.tsx`, `EventsSheet.tsx`,
  `MapView.tsx`, `WorldView.tsx`, `PreySheet.tsx`, `GenesPanel.tsx`
- **Constat :** boutons éteints sans raison (`AllianceSheet.tsx:240-247`) ; le manque n'est
  porté que par la couleur (`.cost.is-missing`).
- **Terminé quand :** test : tout bouton éteint a sa raison ; losange et texte masqué.
- **Attend :** R-54
- **Écarts couverts :** écrans n° 30, 31

### R-124 — Minuteries nettoyées, dépendances des hooks exactes

- **Règles :** F-16, F-17
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** `GainFlights.tsx`, `client/App.tsx`, `WorldView.tsx`, `ApexSheets.tsx`
- **Constat :** minuterie jamais annulée (`GainFlights.tsx:105-107`) ; dépendances choisies à la
  main (`App.tsx:359-362`, `WorldView.tsx:86`, `ApexSheets.tsx:163-171`).
- **Terminé quand :** test de démontage avec faux minuteurs ; `pnpm dette` retire les trois
  `react-hooks/exhaustive-deps`.
- **Attend :** rien
- **Écarts couverts :** écrans n° 35, 36

### R-125 — L'heure murale vient de `main.tsx`, jamais d'un composant

- **Règles :** F-18
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** `client/main.tsx`, `client/App.tsx`, `RivalsView.tsx`, `GainFlights.tsx`,
  nouveau `client/game/night.ts` (s'il n'existe pas déjà par R-83)
- **Constat :** `Date.now()` et `new Date()` dans les composants (`App.tsx:391, 411, 763`,
  `RivalsView.tsx:68`). Le livre final réserve aussi le hasard à `src/cell/` : le registre
  compte `GainFlights.tsx`.
- **Terminé quand :** `pnpm dette` retire les `no-restricted-properties` d'`App.tsx` et de
  `GainFlights.tsx`.
- **Attend :** rien
- **Écarts couverts :** écrans n° 37

### R-126 — Le lien Discord porte `noopener noreferrer`

- **Règles :** F-20
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/LegalPanel.tsx`, `eslint.config.js` (règle exacte, ADR)
- **Constat :** `rel="noreferrer"` seul (`LegalPanel.tsx:19`) ; le lint actuel ne vérifie que
  la présence de `rel`.
- **Terminé quand :** les deux mots exigés par le lint.
- **Attend :** rien
- **Écarts couverts :** écrans n° 38 ; socle n° 42

### R-127 — Le client journalise ses erreurs par un code

- **Règles :** C-05, F-05
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** nouveau `client/game/report.ts`, `client/main.tsx`, `ApexSheets.tsx`,
  `client/game/community.ts`, `client/game/store.ts`, `FeedbackPanel.tsx`, `ChatPanel.tsx`,
  `client/game/useGuardViews.ts`, `ui/DeletePanel.tsx`
- **Constat :** `catch(() => undefined)` (`main.tsx:73`), `catch` muets (`community.ts:438-483`),
  `void promise.then(...)` sans rejet (`ChatPanel.tsx:38`, `client/game/useGuardViews.ts`,
  `ui/DeletePanel.tsx:35`).
- **Terminé quand :** chaque `catch` appelle `report(code)` ; `finally` pour `busy`. Suites de
  R-01 : un code stable part au serveur quand l'écriture de la session échoue
  (`stockage_plein`) et quand une session est perdue ; le serveur compte par jour les
  sessions perdues et le choix fait sur la fiche (lien par e-mail, nouvelle partie), sans
  donnée personnelle (C-17). Suite de R-02 : les retours de lien sont comptés de la même façon
  (ouvert, pas demandé ici, expiré, échec, e-mail lié). Suite de R-04 : le journal de
  `client/game/crash.ts` (`takeCrashes` : codes `rendu_casse`, `morceau_absent`, `pixi_init`,
  `webgl_perdu`, `dessin_casse`, `son_casse`, `musique_absente`, `film_absent`) part au serveur, et les erreurs hors rendu (`error`,
  `unhandledrejection`) y sont notées.
- **Attend :** rien
- **Écarts couverts :** écrans n° 39, 41 ; socle n° 33

### R-128 — Coffre, copie, discussion : chaque petit échec se dit

- **Règles :** F-05
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** `ChestOverlay.tsx`, `SeasonSheets.tsx`, `GazetteSheet.tsx`, `ChatPanel.tsx`,
  `AccountSheet.tsx`, `ApexSheets.tsx`, `RivalsView.tsx`
- **Constat :** coffre refusé fermé sans un mot (`ChestOverlay.tsx:46-47`), « espionnage
  échoué » même quand l'ordre est refusé (`RivalsView.tsx:436, 454`).
- **Terminé quand :** message de refus, d'attente ou d'échec à chaque endroit cité ; tests.
- **Avancement :** le 23/12/2026, le coffre refusé garde sa scène et dit pourquoi (ADR 0166). Les
  autres endroits restent.
- **Attend :** R-38
- **Écarts couverts :** écrans n° 40

### R-129 — Le panneau des statistiques s'affiche sans caractères abîmés

- **Règles :** F-07
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** `client/ui/StatsPanel.tsx`, `data`, `scripts/regles/` (contrôle, ADR)
- **Constat :** fichier doublement encodé : « â€“ », « â˜… » (`StatsPanel.tsx:12, 110, 245`).
- **Terminé quand :** UTF-8 ; textes dans `data` ; `pnpm regles` refuse `Ã`, `â€`, `Â`.
- **Attend :** rien
- **Écarts couverts :** écrans n° 44

### R-130 — Identifiants, jour de saison, sortes d'événements : par le moteur

- **Règles :** F-01, C-16
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** `core`, `JournalSheet.tsx`, `WorldView.tsx`, `FeedsPanel.tsx`, `App.tsx`,
  `GazetteSheet.tsx`, `client/cell/oceanLife.ts` (après R-85)
- **Constat :** l'écran connaît `e:`, `o:`, `v:` (`JournalSheet.tsx:28`) ; jour borné en trois
  copies (`App.tsx:668`) ; sortes d'événements recopiées (`oceanLife.ts:484, 546-557`).
- **Terminé quand :** `isEventPrey`, `organismId`, `displayDay` dans `core` ; `switch`
  exhaustif sur `ZoneEventKind`.
- **Attend :** R-85
- **Écarts couverts :** écrans n° 45, 46 ; socle n° 41

### R-131 — Ni halo, ni dégradé, ni rebond, comme le veut la charte

- **Règles :** F-14
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** `client/cell/` (après R-84), feuilles de `client/theme/`
- **Constat :** halo de 10 cercles (`draw.ts:281-285`), dégradés, courbes qui rebondissent,
  pulsations sans fin (`app.css:509, 558, 691…`).
- **Terminé quand :** captures avant et après.
- **Attend :** R-84, R-98
- **Écarts couverts :** socle n° 38

### R-132 — Les pages de présentation s'affichent bien sur Discord et sur iPhone

- **Règles :** F-14, F-11
- **Gravité :** mineur
- **Rôle :** interface-senior
- **Fichiers :** `public/decouvrir/index.html`, `public/discover/index.html`
- **Constat :** `og:image` relatif, vidéo en WebM seulement, focus en gomme-gutte sur papier
  (`decouvrir/index.html:12, 36, 105`).
- **Terminé quand :** adresse complète, source MP4, jeton de focus du jeu.
- **Attend :** R-47, R-63
- **Écarts couverts :** socle n° 43

## Traçabilité

Chaque écart des cinq rapports, et la tâche qui le corrige. « Résolu » : déjà fait par la
branche `regles-et-gardien`.

**Serveur** (`audit-serveur.md`, 25 écarts)

| n°  | Tâche | n°  | Tâche | n°  | Tâche | n°  | Tâche  | n°  | Tâche |
| --- | ----- | --- | ----- | --- | ----- | --- | ------ | --- | ----- |
| 1   | R-10  | 6   | R-17  | 11  | R-16  | 16  | R-23   | 21  | R-106 |
| 2   | R-11  | 7   | R-18  | 12  | R-19  | 17  | Résolu | 22  | R-10  |
| 3   | R-12  | 8   | R-97  | 13  | R-20  | 18  | R-15   | 23  | R-107 |
| 4   | R-13  | 9   | R-14  | 14  | R-21  | 19  | R-104  | 24  | R-107 |
| 5   | R-13  | 10  | R-15  | 15  | R-22  | 20  | R-105  | 25  | R-108 |

**Moteur** (`audit-moteur.md`, 23 écarts)

| n°  | Tâche | n°  | Tâche | n°  | Tâche | n°  | Tâche | n°  | Tâche |
| --- | ----- | --- | ----- | --- | ----- | --- | ----- | --- | ----- |
| 1   | R-08  | 6   | R-29  | 11  | R-30  | 16  | R-110 | 21  | R-112 |
| 2   | R-07  | 7   | R-25  | 12  | R-31  | 17  | R-110 | 22  | R-113 |
| 3   | R-27  | 8   | R-07  | 13  | R-32  | 18  | R-111 | 23  | R-111 |
| 4   | R-26  | 9   | R-08  | 14  | R-109 | 19  | R-111 |     |       |
| 5   | R-28  | 10  | R-24  | 15  | R-27  | 20  | R-24  |     |       |

**Données** (`audit-donnees.md`, 33 écarts)

| n°  | Tâche  | n°  | Tâche | n°  | Tâche | n°  | Tâche  | n°  | Tâche  |
| --- | ------ | --- | ----- | --- | ----- | --- | ------ | --- | ------ |
| 1   | Résolu | 8   | R-101 | 15  | R-116 | 22  | R-119  | 29  | R-101  |
| 2   | Résolu | 9   | R-101 | 16  | R-109 | 23  | R-119  | 30  | R-122  |
| 3   | Résolu | 10  | R-33  | 17  | R-117 | 24  | R-120  | 31  | R-16   |
| 4   | Résolu | 11  | R-34  | 18  | R-113 | 25  | R-119  | 32  | Résolu |
| 5   | R-100  | 12  | R-114 | 19  | R-118 | 26  | R-121  | 33  | R-122  |
| 6   | R-103  | 13  | R-115 | 20  | R-118 | 27  | Résolu |     |        |
| 7   | Résolu | 14  | R-116 | 21  | R-119 | 28  | R-121  |     |        |

**Écrans** (`audit-ecrans.md`, 48 écarts)

| n°  | Tâche | n°  | Tâche | n°  | Tâche | n°  | Tâche | n°  | Tâche |
| --- | ----- | --- | ----- | --- | ----- | --- | ----- | --- | ----- |
| 1   | R-04  | 11  | R-56  | 21  | R-50  | 31  | R-123 | 41  | R-127 |
| 2   | R-05  | 12  | R-57  | 22  | R-51  | 32  | R-46  | 42  | R-40  |
| 3   | R-03  | 13  | R-58  | 23  | R-39  | 33  | R-46  | 43  | R-35  |
| 4   | R-09  | 14  | R-59  | 24  | R-44  | 34  | R-65  | 44  | R-129 |
| 5   | R-09  | 15  | R-61  | 25  | R-43  | 35  | R-124 | 45  | R-130 |
| 6   | R-81  | 16  | R-102 | 26  | R-63  | 36  | R-124 | 46  | R-130 |
| 7   | R-62  | 17  | R-38  | 27  | R-64  | 37  | R-125 | 47  | R-83  |
| 8   | R-53  | 18  | R-05  | 28  | R-52  | 38  | R-126 | 48  | R-45  |
| 9   | R-54  | 19  | R-45  | 29  | R-40  | 39  | R-127 |     |       |
| 10  | R-55  | 20  | R-46  | 30  | R-123 | 40  | R-128 |     |       |

**Socle du client** (`audit-socle-client.md`, 47 écarts)

| n°  | Tâche | n°  | Tâche | n°  | Tâche | n°  | Tâche | n°  | Tâche |
| --- | ----- | --- | ----- | --- | ----- | --- | ----- | --- | ----- |
| 1   | R-02  | 11  | R-49  | 21  | R-47  | 31  | R-43  | 41  | R-130 |
| 2   | R-01  | 12  | R-48  | 22  | R-47  | 32  | R-56  | 42  | R-126 |
| 3   | R-06  | 13  | R-04  | 23  | R-66  | 33  | R-127 | 43  | R-132 |
| 4   | R-05  | 14  | R-48  | 24  | R-99  | 34  | R-48  | 44  | R-40  |
| 5   | R-36  | 15  | R-52  | 25  | R-67  | 35  | R-46  | 45  | R-66  |
| 6   | R-36  | 16  | R-41  | 26  | R-68  | 36  | R-63  | 46  | R-42  |
| 7   | R-37  | 17  | R-41  | 27  | R-60  | 37  | R-98  | 47  | R-114 |
| 8   | R-36  | 18  | R-42  | 28  | R-40  | 38  | R-131 |     |       |
| 9   | R-35  | 19  | R-69  | 29  | R-103 | 39  | R-65  |     |       |
| 10  | R-38  | 20  | R-65  | 30  | R-44  | 40  | R-113 |     |       |

**Tâches du lot 5 sans numéro d'écart propre.** R-70 à R-80 préparent écrans n° 6 (couvert par
R-81). R-82, R-84 à R-96 corrigent la dette `C-03/fichier` de `dette.json`, que les rapports
mesurent sans lui donner de numéro.

**Contradictions tranchées en ouvrant le code.**

- Stockage : le socle juge les lectures tolérantes, les écrans voient une page blanche. Les deux
  ont raison : les valeurs sont lues avec prudence, mais l'accès à `window.localStorage` lui-même
  n'est pas protégé (`main.tsx:24`, au chargement du module). → R-03.
- Test par palier : le socle le dit présent (`unlock.test.ts`), les écrans absent. Le test
  existant vérifie la fonction, pas l'écran ; la règle `F-03` demande l'écran. → R-102.
- Hasard du décor : les écrans le jugent conforme dans `GainFlights.tsx` ; le livre final le
  réserve à `src/cell/`, et le registre de lint le compte. → R-125.
- `!important` : les écrans le jugent conforme, le socle non ; le livre final ne le permet que
  dans `motion.css`. → R-98.
- Version des sauvegardes : le serveur juge `C-16` conforme (versions 1 à 11 relues), le moteur
  non. Le moteur a raison : la version est restée 11 (`types.ts:386`) alors que la forme a
  changé. → R-08, qui ne sort qu'après R-06.
