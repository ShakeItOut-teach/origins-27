# ADR 0132 — Décisions du propriétaire : la nouvelle adresse, origins27.com

Date : 2026-12-18 · État : accepté. Le choix du nom et le renvoi de l'ancienne adresse sont du
propriétaire ; la façon de déménager (le protocole, le code) est une proposition de Claude,
marquée comme telle. Il change un fichier de la barrière : `.github/workflows/ci.yml`
(règle C-02). Il ajoute deux tables (`demenagements`, `stats_demenagements`) et un chemin du
serveur (`demenagement`), sans dépendance nouvelle.

Complété le 30/12/2026 (choix de Claude, à confirmer) : le point 5 et « Ce qui reste ouvert », par la
migration `20261231000000_garder_un_compte_nomme_ou_au_museum.sql`. Un compte d'arrivée qui a un nom
choisi ou une planche du Muséum n'est plus pris pour un compte vide, et la base le revérifie quand
un code est redemandé.

## Contexte

Le propriétaire a acheté un nom de domaine chez Cloudflare pour le lancement du jeu, et l'a relié
au projet Cloudflare Pages `origins-27` le 18/12/2026. À la question « .com, .fr, ou les deux ? »,
il a répondu, mot pour mot : **« origins27.com seul »**.

Le jeu répondait jusqu'ici à https://origins-27.pages.dev (ADR 0016). Il répond maintenant aux
deux adresses. Mais la session d'un joueur vit dans le stockage de son navigateur
(`localStorage`, `packages/client/src/game/session.ts`), et ce stockage est propre à chaque
adresse : un simple renvoi de l'ancienne adresse vers la nouvelle ferait repartir de zéro chaque
joueur qui n'a pas lié sa partie à un courriel. Une session Supabase ne se copie pas non plus sans
précaution : un jeton de renouvellement déjà servi, présenté de nouveau, fait tomber toute la
session (rotation des jetons de Supabase).

## Décisions du propriétaire

1. Le jeu a une seule adresse : **https://origins27.com**. Pas de `.fr`.
2. L'ancienne adresse renvoie tout le monde vers la nouvelle. À la question « Acceptez-vous que
   l'ancienne adresse origins-27.pages.dev renvoie tout le monde, parties comprises, vers
   origins27.com ? », il a répondu, mot pour mot : **« oui »**.

Le 28/12/2026, sur les deux codes gardés par un même appareil (point 5 plus bas) : à la question « je
corrige aussi le cas très rare du passage depuis l'ancienne adresse, avant de le mettre en ligne ? »,
la troisième de trois, il a répondu, mot pour mot : **« Oui aux trois, mets en ligne quand c'est
prêt »**.

## Propositions de Claude

3. **Le visiteur sans partie** qui arrive sur l'ancienne adresse (ou sur `www.origins27.com`) part
   tout de suite pour la même page de la nouvelle, chemin et requête gardés (`?s=` mesure la
   source, `visit.ts`). Si le lien n'avait pas de `?s=`, le site qui l'avait amené part avec lui en
   `?s=` : sans cela, la nouvelle adresse ne verrait que l'ancienne comme source. Le renvoi se fait
   dans la page (`packages/client/src/addressBoot.ts`) : Cloudflare Pages ne sait pas renvoyer
   selon l'adresse demandée sans un réglage du compte, et seule la page sait s'il y a une partie.
   Les pages de présentation, sans partie, partent aussi tout de suite (`make-presentation.cjs`).

4. **Le joueur avec une partie** l'emporte en trois sauts, par un code à usage unique lié à
   l'appareil d'arrivée (`packages/server/src/move.ts`, migration
   `20261218000001_demenagement_de_l_adresse.sql`) :
   1. l'ancienne adresse note son départ, puis ouvre
      `https://origins27.com/#demenagement-depuis=<ancienne adresse>` ;
   2. la nouvelle adresse tire un **secret d'appareil** (32 octets au hasard), le garde, et
      revient à l'ancienne avec son empreinte seulement (SHA-256) :
      `#demenagement-appareil=<empreinte>`. Seule une adresse connue du jeu peut la demander ;
   3. l'ancienne adresse, si elle a noté un départ il y a moins de 2 minutes, renouvelle sa
      session et la confie au serveur avec cette empreinte (`{ donner, appareil }`). Elle reçoit
      un code de 32 octets, valable 5 minutes, garde de côté la session confiée et le code,
      oublie sa session, puis ouvre `https://origins27.com/#demenagement=<code>`. La nouvelle
      adresse présente le code et son secret (`{ prendre, preuve }`) ; le serveur compare
      l'empreinte du secret à celle reçue au saut 3.
      Un code ne se prend donc qu'avec le secret de l'appareil qui l'a demandé : un lien
      fabriqué avec la session d'un autre (« lien piégé ») ne fait adopter sa partie à personne,
      et une nouvelle adresse qui n'attend aucun déménagement n'envoie rien au serveur.
      Les fragments (`#…`) ne sont jamais envoyés à un serveur, ni dans l'en-tête `Referer` ; chacun
      est effacé (`history.replaceState`) avant le premier appel, et n'y revient que si l'issue
      reste inconnue (point 5, « Pas de réseau »). La base ne garde que les
      empreintes du code et du secret, et la session chiffrée par le code (AES-GCM) : sans le code,
      ce qu'elle garde ne s'ouvre pas. Le secret ne quitte jamais l'appareil d'arrivée.

5. **Un code est pris OU repris, jamais les deux à la fois** : la base en décide sous un verrou.
   Un code pris puis annulé par un conflit (plus bas) compte ensuite comme jamais pris. La session
   ne sert jamais aux deux adresses à la fois, donc jamais de jeton présenté deux fois, sauf le cas
   sans verrous d'onglets dit dans « Ce qui reste ouvert ».
   - Pris : la nouvelle adresse a la partie. Le compte vide qu'elle avait ouvert est supprimé
     (il garderait une place dans un monde). Si cette suppression échoue, la partie arrive quand
     même et le compte vide reste : l'appareil n'en a plus la session. L'échec est compté
     (`arrivalAccountKept`), envoyé avec la visite suivante et lu dans `/stats`.
   - **Une réponse perdue** : la nouvelle adresse garde le code jusqu'à une issue sûre, et le
     représente à chaque chargement. Le compte qui l'a pris le redemande et reçoit la même
     session, même au-delà des 5 minutes, tant que la session gardée sert (un jour). La page
     n'ouvre pas le jeu tant que l'issue n'est pas connue, mais un autre onglet a pu y jouer : la
     base revérifie donc que ce compte est encore vide. S'il ne l'est plus, le code est annulé
     (`conflit`) et chacune reste où elle est, sauf si l'ancienne adresse sait déjà la partie
     partie (`depart_su`, noté par `reprendre`) : elle a oublié sa session, et annuler le code
     perdrait la partie pour de bon. La session se redonne alors, comme avant. Un code pris avant
     cette migration est traité de même : rien ne dit ce que l'ancienne adresse sait.
   - Une vraie partie déjà ouverte à la nouvelle adresse (un courriel, une récolte, une planche du
     Muséum ou un nom choisi) n'est jamais écrasée : le code est annulé (`conflit`), et chacune
     reste où elle est. La planche et le nom comptent même sans partie : ils survivent à une remise
     à zéro des parties (ADR 0027, 0228), et la suppression du compte les emporterait. Une partie
     sans récolte n'a pas de planche à la clôture (`freeze.ts`) : une planche dit donc toujours une
     partie jouée.
   - **Ce qui ne suffit pas à garder un compte d'arrivée** (choix de Claude, à confirmer) :
     - **un ami**, à la différence du passage par code (ADR 0237, point 7) : là, le joueur choisit
       entre deux parties ; ici, un conflit bloque son vrai jeu à l'ancienne adresse. Or un compte
       né par le lien d'un ami en a un avant toute récolte, et une amitié se refait ;
     - **avoir eu une partie, effacée depuis** (`comptes_ayant_joue`, ADR 0214), à la différence
       aussi du passage par code : sans planche ni nom, ce compte n'a plus de partie à perdre, et un
       conflit bloquerait le vrai jeu du joueur à l'ancienne adresse ;
     - **les coffres d'ami** : qui en a gagné a joué, donc a une récolte pendant la saison et une
       planche après sa clôture ;
     - **un nom quitté ou retiré** (`noms_precedents`) : il n'est plus à lui ;
     - **un avis** : sa note reste, son texte s'efface comme pour tout compte supprimé (ADR 0268) ;
     - **un avertissement de triche** : ce n'est pas une perte pour le joueur ;
     - **le droit de gardien** : il est donné à la main à un compte lié à un courriel (ADR 0012),
       donc déjà gardé.
   - Trop tard (code périmé), ou annulé : la fenêtre ramène à l'ancienne adresse, qui demande au
     serveur ce qu'est devenu son code (`{ reprendre }`) ; jamais pris (ou inconnu : purgé), il
     est annulé pour de bon, et l'ancienne adresse reprend sa session. Elle ne relance pas le
     déménagement toute seule : le joueur le relance par « Emporter ma partie ».
   - Si le jeton confié a expiré (au-delà d'une heure), l'ancienne adresse ne peut plus demander :
     elle renvoie le code à la nouvelle adresse
     (`#demenagement-retour=<code>&demenagement-de=<ancienne adresse>`), qui pose la question
     pour elle, même si elle n'attend plus ce déménagement (après un échec et « Continuer »).
     Sans le secret de l'appareil, le serveur ne donne aucune session et ne laisse prendre aucun
     code. Pris, le code est dit tel. Encore en attente (périmé ou non), il est annulé pour de
     bon, sous le verrou : plus personne ne le prendra, et la reprise relayée est une décision
     de la base, comme `reprendre`. Sans cela, une panne de l'authentification dans les
     5 minutes ferait reprendre la session à l'ancienne adresse pendant que l'appareil attendu
     peut encore la prendre : un jeton présenté deux fois. Annuler un code demande de le
     connaître ; il ne vit que dans les fragments et le stockage du joueur. « Inconnu » ne veut
     plus dire qu'une chose : aucune ligne (purgée, donc jamais prise). Fini sans avoir été
     pris, ou inconnu, la nouvelle adresse
     rend aussitôt la main à l'ancienne avec le code annulé (`#demenagement-annule=<code>`),
     qui reprend sa session et le dit. Pris, la nouvelle adresse s'ouvre sur la partie, qui y
     est. Jamais un renvoi muet vers un jeu vide (règle F-06). Le secret gardé par la nouvelle
     adresse n'est présenté que pour un code qu'elle garde (deux au plus) : pour un autre, il
     ferait redonner une session déjà servie.
   - L'ancienne adresse n'oublie le déménagement en cours que sur une issue sûre : partie suivie
     (`gone`) ou reprise (`kept`).
   - Pas de réseau : rien n'est décidé. À l'ancienne adresse, la fenêtre bloque le jeu et propose
     de réessayer ; à la nouvelle, aussi, et le code reste gardé. Ni « Continuer », ni compte à
     jouer en attendant : une partie commencée là ferait annuler le code, et la partie resterait à
     l'ancienne adresse ; ou, si celle-ci la sait déjà partie, elle serait remplacée, puis
     supprimée. **Réessayer recharge toujours la page**, et le fragment du déménagement
     revient dans l'adresse dès que la fenêtre bloque : au chargement suivant, tout est représenté
     comme la première fois, les codes gardés d'abord, puis celui de l'adresse. L'attente se voit de
     nouveau, bornée comme au premier essai, et un code qui n'a pas eu le temps d'être gardé n'est
     pas oublié. Rien de plus n'est écrit sur l'appareil : un code étranger, venu d'un lien forgé,
     ne vit que dans l'adresse. Coût accepté : le code se voit dans la barre d'adresse tant que la
     fenêtre bloque ; sans le secret de l'appareil, il permet seulement de faire annuler un code
     en attente, et la partie reste alors à l'ancienne adresse. Un code renvoyé par l'ancienne
     adresse est aussi gardé sur l'appareil avant d'être présenté, si c'est un de ceux qu'il attend.
   - Trop de comptes créés sur cette connexion, au moment d'en ouvrir un à la nouvelle adresse :
     ce n'est pas une panne non plus. Au même arrêt du démarrage, l'écran dit « Votre partie
     attend son tour » (ADR 0218), le code reste gardé, et la page se recharge seule toutes les
     15 secondes. L'attente est comptée une fois (`crowdedSeen`), pas à chaque rechargement.
   - Le serveur refuse le compte ouvert à la nouvelle adresse (sa session est perdue) : ce n'est
     pas une panne, réessayer n'y changerait rien. Le jeu s'ouvre et dit lui-même la session
     perdue, avec une phrase de plus : une partie de l'ancienne adresse attend de déménager ici.
     Elle ne dit pas « une autre partie » : le compte refusé peut être celui qui déménage, et
     l'appareil ne le sait pas. **L'arrivée reste gardée**, car
     la base n'a pas reçu le code : elle se représente dès que le joueur a rouvert sa partie ou
     commencé une nouvelle. Après une nouvelle partie, celle qui déménageait arrive si le code est
     encore bon ; sinon, ou si la partie rouverte est liée à un courriel, le code est annulé et la
     fenêtre ramène à l'ancienne adresse. Un second code, lu dans l'adresse pendant ce temps, ne
     prend pas la place du premier : l'appareil ne sait pas lequel est le bon, un lien étranger ou
     un vieil onglet en apporte un aussi. **Les deux restent gardés**, l'ancien est
     présenté d'abord, et aucun n'est oublié avant la réponse de la base ; un code inconnu
     n'efface pas l'échec que l'autre vient de dire. Limite : deux codes au plus. Un troisième,
     arrivé pendant que le compte est toujours refusé, **n'est pas gardé** : il n'a jamais été
     présenté, donc l'ancienne adresse a encore sa partie, alors qu'un code gardé est peut-être déjà
     pris, et sa réponse perdue. Coût accepté : si les deux codes gardés ne sont pas les bons et que
     le troisième l'est, le jeu s'ouvre vide à la nouvelle adresse, et la partie attend, intacte, à
     l'ancienne, qui la reprend une fois le code périmé (5 minutes). Un code renvoyé que l'appareil
     n'attendait plus est gardé aussi, si aucune autre arrivée n'est gardée : rangé alors avec un
     secret jetable, il ne prend rien et sert seulement à le faire annuler.
     **Un code renvoyé qui est l'un des deux gardés** est présenté avec le secret de l'appareil, et
     l'autre reste gardé jusqu'à sa propre réponse, sauf si la partie vient d'arriver. **Si l'appel
     suivant est coupé**, le dernier code qui a échoué reste gardé après le code coupé, qui sera
     représenté d'abord : il est peut-être déjà pris, et la partie arrive sans attendre l'autre. Au
     rechargement, l'échec se redit au lieu d'un jeu vide. Coût accepté :
     un échec par conflit se redit alors comme un code périmé ; le retour proposé est le même. Le
     secret vaut pour les deux codes gardés, sinon une réponse perdue sur le second ouvrirait le jeu
     sur le compte provisoire.

6. **Deux onglets.** À l'ancienne adresse, tout le passage se fait sous le verrou de la session
   (`o27.session`, `navigator.locks`) et relit sous ce verrou le déménagement en cours : deux
   onglets revenus ensemble ne confient la session qu'une fois. À la nouvelle adresse, l'arrivée
   se fait sous le verrou `o27.demenagement` : deux onglets ne prennent le code qu'une fois.

7. **Jamais d'écran blanc ni figé.** Chaque appel est coupé au bout de 10 secondes ; tout le
   passage au bout de 30. Une panne imprévue montre la fenêtre « injoignable », qui propose de
   réessayer. Pendant le transfert, une attente se voit : « Votre partie déménage ».
   **Tant que l'issue n'est pas connue, le reste du démarrage n'a pas lieu**, et pas seulement son
   affichage : `main.tsx` s'arrête à cette fenêtre, et on n'en sort que par un rechargement. Entre
   le déménagement et elle passent la marque de retour en arrière, la provenance du joueur et le
   code d'ami, gardés sur l'appareil (le code quitte alors l'adresse), l'écoute de l'installation,
   le programme de mise en réserve, puis la langue du joueur (ADR 0245), puisque la fenêtre parle :
   rien de tout cela ne touche à la session, au lien par courriel ou à la partie. Si aucune langue
   n'arrive, « Le jeu ne répond pas » tient la place, et rien ne s'ouvre non plus. Un
   lien par courriel n'est donc ni consommé ni effacé derrière elle, la partie gardée sur
   l'appareil n'est pas prise pour une orpheline, et aucune session n'en remplace une autre.
   Rien n'étant affiché derrière elle, la fenêtre se fait attendre à vue pendant qu'elle se
   charge, et sa propre panne reste dans la page, avec « Réessayer », sans pouvoir être fermée. Elle
   dit alors que la partie est gardée : la coupure qui rend le serveur injoignable empêche aussi de
   télécharger la fenêtre, et le message commun à tous les écrans ne parle pas de la partie.

8. **Les notifications** sont liées à l'adresse (un abonnement par programme de mise en réserve).
   Avant de partir, l'ancienne adresse désabonne l'appareil, chez le serveur puis chez le
   navigateur : sans cela, il les recevrait deux fois une fois rallumées à la nouvelle adresse. La
   fenêtre d'arrivée dit de les rallumer, et de réinstaller le jeu sur l'écran d'accueil (une
   application installée est liée à son adresse). Le serveur signe ses envois au nom de
   `https://origins27.com` (`notify.ts`).

9. **Les liens par courriel** reviennent à l'adresse d'où ils ont été demandés
   (`window.location.origin`). La CI ajoute `https://origins27.com` et `https://www.origins27.com`
   aux adresses autorisées de Supabase, en gardant l'ancienne pour les liens déjà envoyés. Un lien
   qui revient à l'ancienne adresse s'y ouvre ; la partie déménage à la visite suivante.
   **Sauf si un déménagement y est déjà noté** : il se règle d'abord, comme à une visite
   ordinaire, avant que le jeu ne s'ouvre. Sinon l'ancienne adresse, qui n'a plus de session,
   ouvrirait un compte neuf derrière un lien refusé, et la visite suivante en effacerait la clé.
   - La partie est arrivée : la page part pour la nouvelle adresse, sur la partie, et le lien
     abandonné s'y dit : « Ce lien a expiré », et où le redemander. La fiche du lien vient d'abord,
     la fenêtre du déménagement ensuite, une fois la première fermée : jamais deux fenêtres l'une
     sur l'autre (G-18). Dans l'autre ordre, « Retrouver ma partie » ferait quitter la page avant
     que le lien soit dit. Tant que le lien n'a pas répondu, sa fiche se signale déjà en route
     (`data-sheet-wait`) : l'accueil du guide, qui attend un écran libre, ne s'ouvre pas dessous.
   - Elle est restée ici : la session est reprise, le jeu s'ouvre dessus et le lien se dit comme
     d'habitude ; la fenêtre du déménagement attend la visite suivante. C'est vrai aussi quand le
     jeton confié a expiré et que la question passe par la nouvelle adresse.
   - Pas de réseau : rien ne s'ouvre, et le lien reste dans l'adresse pour l'essai suivant.

   La règle vaut pour tout lien : seul le service des comptes sait si un code est encore bon, et
   le lui demander demanderait d'ouvrir une session avant d'avoir réglé l'autre. Un lien encore
   valable pour retrouver une autre partie n'est donc pas ouvert quand la partie d'ici est déjà
   arrivée : le joueur le redemande à la nouvelle adresse, qui le lui dit. Pour cela, la page qui
   part avec un lien emporte dans sa requête l'erreur que Supabase pose lui-même sur un lien mort
   (`?error_code=otp_expired`), jamais le code du lien ; le retour par la nouvelle adresse la
   garde. Jusque-là, l'ancienne ouvrait cette autre partie et l'oubliait à la visite suivante. Un lien qui lie un courriel n'y perd rien : le
   courriel est lié dès que le lien est ouvert, avant le retour au jeu ; on n'en parle donc que s'il
   revient avec une erreur.

10. **L'ancienne adresse reste en ligne**, sans limite de date : c'est elle qui fait déménager les
    parties et qui renvoie les vieux liens. La fermer serait une décision du propriétaire.

11. **La CI** vérifie, après la mise en ligne, que les deux adresses répondent ; le nom en `www.`
    y entrera quand il répondra.

12. **La mesure** (règle C-17) : `stats_demenagements` compte, par jour et sans joueur, les codes
    donnés, les parties parties, les « déjà ce compte », les conflits et les codes périmés. Le
    gardien les lit dans `/stats` (30 derniers jours) ; l'écran des statistiques de saison les
    montre. Un code pris puis annulé à la demande suivante (point 5) ne compte plus que comme
    conflit : la base le retire du jour où il a été pris (`pris_le`), jamais d'un autre.

## Ce qui est gardé, et combien de temps

- **En base** (`demenagements`), purgée à chaque nouveau code, 100 lignes au plus par ménage
  (règles B-12, B-13) :
  - une ligne jamais prise (annulée, ou en attente) s'efface au bout de 30 jours : pour
    l'ancienne adresse, un code inconnu veut dire « jamais pris » ;
  - une ligne prise reste, sans sa session, tant que le compte existe : c'est la trace qui dit à
    l'ancienne adresse que la partie est partie ;
  - la session chiffrée est vidée dès que le code est repris, annulé, périmé, ou pris par le
    même compte ; prise, elle ne sert plus un jour après la création du code, et elle est vidée
    à la purge qui suit ce jour ;
  - un compte supprimé emporte ses lignes (C-09). Les totaux de `stats_demenagements` sont
    gardés un an.
- **Sur l'appareil** (règle F-19, clés versionnées dans `newAddress.ts`) : à l'ancienne adresse,
  le départ noté (`o27.demenagement-depart.v1`), le déménagement en cours avec la session confiée
  (`o27.demenagement.v1`), le choix de rester (`o27.demenagement-reste.v1`) ; à la nouvelle,
  l'arrivée attendue (`o27.demenagement-arrivee.v1`) : le secret d'appareil, l'ancienne adresse,
  le code, et un second code (`next`) si le compte d'ici a été refusé entre-temps, ou si l'appel
  d'un code a été coupé après l'échec d'un autre.
  F-19 n'admet de secret sur l'appareil que la session du joueur. Le secret d'appareil et le code
  ne donnent que cette session, rien d'autre, et ne servent qu'au passage d'une adresse à
  l'autre ; ils sont effacés dès que chaque code gardé a eu sa réponse, ou dès que la partie est
  arrivée. Claude les lit comme la session en transit. Si le gardien les lit autrement, F-19 devra
  changer par un ADR accepté par le propriétaire.

## Ce qui reste ouvert

Trouvé le 28/12/2026, en corrigeant l'arrivée qui laissait jouer avant la réponse. La garde du
30/12/2026 (point 5) ferme le cas d'un code redemandé après une récolte, sauf ce que dit le premier
point.

- **Un second onglet déjà ouvert** à la nouvelle adresse, sur le compte provisoire : s'il récolte
  entre la réponse de la base et la suppression de ce compte, cette récolte part avec lui. De même
  s'il récolte avant que le code soit redemandé, quand l'ancienne adresse sait déjà la partie partie.
- **Sans verrous d'onglets** (vieux navigateur), un onglet déjà ouvert sur le compte provisoire, qui
  récolte puis se recharge pendant qu'un autre attend encore la réponse de la base : le code est
  annulé, l'autre onglet reçoit quand même la session, et les deux adresses gardent la même, que la
  rotation des jetons ferait tomber. Il faut deux onglets et une réponse en route à cet instant. Une
  récolte demande `crypto.randomUUID`, que presque aucun navigateur sans verrous ne connaît.
- **Une réponse perdue, puis plus d'un jour sans revenir**, ou un compte d'arrivée refusé après
  avoir pris le code : la base répond que la partie est partie, et plus aucun appareil n'en a la
  session. Seul un courriel la rouvre. Si le refus du compte n'était que passager, la partie est
  redonnée à la visite suivante, sauf si ce compte a récolté entre-temps : le code est alors annulé
  et la partie reste à l'ancienne adresse. Si l'ancienne adresse la sait déjà partie, elle est
  redonnée quand même, et cette récolte est remplacée.
- **Un lien par courriel ouvert à l'ancienne adresse à l'instant même où un autre onglet emporte
  la partie** : la page a pu lire « aucun déménagement noté » juste avant qu'il ne le soit.
- **Une partie ramenée ou gardée ici par un second onglet, pendant qu'une arrivée attend sa
  réponse.** L'écran du passage (« La ramener ici » qui aboutit, « La garder ici », ou un don
  périmé, ADR 0237) remplace alors le compte provisoire, qui rejoint les parties gardées. S'il
  avait déjà pris le code et que la réponse s'était perdue, l'autre partie présente le code, la
  base répond qu'il est parti, et plus aucun appareil n'a la clé. C'est très rare : il faut un
  iPhone ou un iPad, deux parties, deux onglets, une réponse perdue, et ce geste avant que le
  premier onglet recharge. Refuser d'écrire, comme pour un don, enfermerait le joueur : ces
  étapes n'ont pas de croix, et une arrivée peut rester notée si son compte est refusé.
  Représenter le code avec le compte gardé demanderait de renouveler sa clé, de ranger la partie
  du moment, puis de le supprimer : à concevoir à part.
- **Un compte déjà ouvert à l'ancienne adresse par un lien refusé, avant cette version**, pendant
  un déménagement noté : à la visite suivante, sa clé est effacée si le code a moins d'une heure
  ou n'a jamais été pris ; plus tard, si la partie est arrivée, la clé reste mais ce compte ne
  s'ouvre plus. L'appareil ne peut pas trancher seul : il ne sait pas si ce compte a récolté, et
  l'épargner toujours laisserait des joueurs bloqués à l'ancienne adresse sur un jeu vide, loin
  de leur vraie partie. Le garder demanderait de le ranger parmi les parties gardées (ADR 0238)
  et un chemin pour les rouvrir à l'ancienne adresse ; l'ADR 0238 n'en ouvre pas (point 11).
  Question posée au propriétaire sur les parties gardées, la deuxième de trois : « je la mets en
  ligne, sachant qu'elle se rouvre sur origins27.com mais pas à l'ancienne adresse ? » Réponse,
  28/12/2026 : « Oui aux trois, mets en ligne quand c'est prêt ». Elle porte sur la
  partie gardée, dont la clé reste dans le navigateur, et non sur le compte dont la clé est effacée
  ici. Cette version ferme la seule entrée connue vers de nouveaux comptes de ce genre.

## Ce qui reste au propriétaire

- Dans Supabase (Authentication › URL Configuration), « Site URL » : `https://origins27.com`.
- Le nom `www.origins27.com` ne répond pas (aucun enregistrement DNS le 18/12/2026) : le relier
  dans Cloudflare, ou le renvoyer vers `origins27.com` par une règle de redirection (gratuite).

## Conséquences

- Deux tables de plus, purgées comme dit plus haut.
- Un chemin de plus (`demenagement`), limité à 10 demandes par minute et par joueur.
- Un joueur qui a déjà joué aux deux adresses dans le même navigateur garde deux parties : celle
  de l'ancienne adresse continue là-bas, la fenêtre le dit.
- Un essai accéléré (`?vitesse=`) gardé seulement sur l'appareil, à l'ancienne adresse, ne suit
  pas : il n'est pas sur le serveur.
- Un navigateur qui refuse le stockage n'a pas pu garder de partie : il part tout de suite.
- L'application Android de la branche `app-mobile-essai` embarque le jeu et l'ouvre sous
  `https://localhost` : elle n'est pas concernée par le déménagement.
- Les règles SQL sont testées dans `supabase/tests/acces.sql`, partie 8 quaterdecies, y compris
  le plan de la purge. L'ajout du 30/12/2026 n'a pas tourné sur le poste qui l'a écrit, faute de
  base : la CI est la première à le jouer.
