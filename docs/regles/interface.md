# Cahier F — l'interface

Tenu par `interface-senior`. Voir [README.md](README.md) pour le mode d'emploi.
La charte visuelle (`docs/identite/charte.md`, charte v3, ADR 0138) fait foi pour tout ce qui se
voit ; ce cahier dit comment le code doit être écrit pour la respecter et pour durer.

## L'architecture

### F-01 — Aucune règle de jeu dans l'interface

L'interface affiche l'état, envoie des ordres et prévoit avec `core`. Elle ne contient ni
formule, ni coût, ni durée, ni condition de jeu, ni chiffre d'équilibrage. Une raison de refus
affichée vient d'une fonction de `core` qui rend le même code que le serveur ; l'interface ne
fait que la traduire.

- **Pourquoi :** ce que l'écran annonce doit être exactement ce que le serveur fera.
- **Contrôle :** Gardien.

### F-02 — Un composant, un fichier, un rôle

Un composant d'écran tient en 150 lignes et fait une chose. `App.tsx` ne fait qu'assembler. Un
fichier de `src/ui/` n'exporte que des composants : la logique (choix, calculs d'affichage,
enchaînements) vit dans `src/game/` ou dans des hooks, en fonctions testées.

- **Pourquoi :** un composant de 1 700 lignes ne peut être ni relu, ni testé, ni modifié sans
  risque.
- **Contrôle :** Machine (`pnpm regles`) ; Gardien.

### F-03 — Tout passe par la table de déblocage

Une mécanique non débloquée n'est pas rendue du tout : ni onglet vide, ni chiffre en avance.
L'interface ne compare jamais un palier elle-même : elle demande à `src/game/unlock.ts`. Une
action débloquée mais impossible maintenant s'affiche éteinte et dit, à côté, ce qui manque et
où le trouver ; un bouton éteint sans raison visible est interdit.

- **Pourquoi :** c'est la règle n° 1 du jeu.
- **Contrôle :** Machine, à construire (un test par palier : « seuls ces éléments existent ») ;
  Gardien.

### F-04 — Le réseau passe par un seul endroit

Seul `src/game/api.ts` (et ce qu'il compose) parle au serveur. Toute réponse est vérifiée avant
d'être utilisée. Chaque appel a une durée maximale. Une panne est réessayée avec une attente
croissante, et tout de suite au retour du réseau. Un ordre porte son identifiant et n'est
jamais envoyé sous deux identifiants ; les ordres en attente survivent à un rechargement. Une
réponse plus ancienne que la dernière adoptée est ignorée.

- **Pourquoi :** le réseau d'un téléphone coupe ; le serveur peut répondre autre chose que prévu ;
  un million de clients qui réessaient tous ensemble aggravent une panne.
- **Contrôle :** Machine (tests de `api` et du magasin) ; Gardien.

### F-05 — Chaque appel a ses trois états

Attente, réussite, panne : les trois se voient. Le magasin expose l'état de la file d'ordres
(envoi, hors ligne, refusé) et l'écran le montre. Un ordre refusé affiche sa raison. Une panne
ne laisse jamais un écran blanc ou figé ; une erreur de rendu est rattrapée (barrière d'erreur
autour de l'application et de chaque vue PixiJS) et propose de recharger.

- **Pourquoi :** le joueur doit toujours savoir si le jeu l'a entendu.
- **Contrôle :** Machine (tests) ; Gardien.

### F-06 — La session du joueur ne se perd pas

La session est partagée entre les onglets : elle est relue sur l'appareil avant chaque
renouvellement. Le client ne crée jamais un compte neuf quand une session existait. Une session
reçue dans l'adresse de la page n'est adoptée, et la partie en cours n'y est amenée, que si cet
appareil l'a demandée.

- **Pourquoi :** une session remplacée par erreur, c'est une partie perdue ; une session reçue
  d'un lien piégé, c'est une partie volée.
- **Contrôle :** Machine (tests de `api`) ; Gardien.

## Ce qui se voit

### F-07 — Aucun texte en dur

Tout ce que le joueur lit ou entend vient de `@o27/data`, en français et en anglais : textes,
libellés pour lecteur d'écran, unités, signes et ponctuation qui portent un sens. Une phrase est
une seule clé, avec des trous nommés : on ne colle pas deux traductions, on ne change pas la
casse d'une traduction.

- **Pourquoi :** un texte en dur est un texte non traduit, et bientôt deux textes différents.
- **Contrôle :** Machine (`pnpm regles` : textes écrits entre deux balises ou dans un attribut lu
  par le joueur ; tests de `data`) ; Gardien (texte passé par une variable, une propriété ou un
  appel ; signe sans lettre).

### F-08 — Les jetons de design, et rien d'autre

Aucune couleur ni police hors de `src/theme/tokens.css`, qui porte aussi les échelles : tailles
de texte, espacements, couches (`z-index`), durées. PixiJS lit ses couleurs dans
`src/cell/plate.ts`, le seul autre endroit permis. Deux exceptions. D'abord, là où le
navigateur exige une couleur écrite, sans lire les jetons (ADR 0156, G-59) : la balise
`theme-color` d'`index.html` (`--bar`), le manifeste (`theme_color` : `--bar` ;
`background_color` : `--night`) et les pages de présentation `/decouvrir/` et `/discover/`,
écrites par `scripts/make-presentation.cjs`. Ensuite, l'icône du jeu (ADR 0157, G-59) : les trois
teintes de la cellule et le dégradé de l'eau dans `scripts/make-icons.cjs` ; dans
`public/icons/icon.svg`, ces couleurs et celles des jetons que le script y recopie ; rien
d'autre. Un style en ligne (`style={…}`) n'est permis que pour une valeur calculée : une
position, une proportion, une variable CSS.

- **Pourquoi :** une identité se tient par un seul fichier, pas par mille valeurs éparpillées.
- **Contrôle :** Machine (`pnpm regles` : couleurs et polices écrites dans une feuille de style ;
  `pnpm lint` : styles en ligne, dans tout le client ; `theme/browserBar.test.ts` : la balise
  et le manifeste égalent leurs jetons ; `theme/presentation.test.ts` : la page de présentation
  est celle de son script ; `theme/icons.test.ts` : l'icône lit ses jetons et les teintes de la
  cellule du jeu) ; Gardien (police coupée sur plusieurs lignes, couleur fabriquée par
  le code). À construire : contrôle des tailles de texte et des couches, une fois les échelles
  écrites.

### F-09 — Des feuilles de style rangées

Une feuille par écran ou par composant, 400 lignes au plus, des classes qui portent le nom de
leur composant, aucun sélecteur défini deux fois. Jamais de `!important`, sauf dans
`src/theme/motion.css`, pour la seule règle « réduire les animations ».

- **Pourquoi :** dans une feuille de 3 800 lignes, chaque retouche casse un écran ailleurs.
- **Contrôle :** Machine (`pnpm regles` : taille, `!important`) ; Gardien (sélecteur défini deux
  fois, nom des classes).

### F-10 — Téléphone d'abord

Conçu à 375 px de large, puis élargi. Zone tactile de 44 px au moins (`--touch`). Aucun
défilement horizontal. Chaque changement visible est vérifié et capturé en taille téléphone et
ordinateur.

- **Pourquoi :** la majorité des joueurs joue sur téléphone.
- **Contrôle :** Gardien (captures jointes à la PR).

### F-11 — Accessible à tous

Ce qui se clique est un `<button>` ou un lien. Chaque bouton sans texte a un libellé. Tout se
fait au clavier, le focus se voit. Contraste AA pour tout texte et pour l'anneau de focus. Une
information n'est jamais portée par la couleur seule. « Réduire les animations » est respecté
partout : dans une vue PixiJS, la planche est alors dessinée une fois, immobile.

- **Pourquoi :** un jeu mondial est joué par des gens qui voient, entendent et bougent
  différemment — et c'est une obligation légale dans plusieurs pays.
- **Contrôle :** Machine (`pnpm lint`). À construire : test des contrastes des jetons. Gardien.

### F-12 — Des fiches qui se ferment et se lisent

Toute fiche ou modale passe par un seul composant de dialogue : titre relié, focus posé à
l'ouverture, gardé dedans, rendu à la fermeture ; la touche Échap ferme ce qui se ferme.
Deux exceptions. La première, la fiche non modale, qui laisse libre une région de la page pour qu'on y
touche (la lame, pendant le réglage des couleurs, ADR 0152, décision 16) : le focus est gardé
dans la fiche et dans cette région, Tab passe de l'une à l'autre, Échap la ferme depuis l'une ou
l'autre, et un toucher ailleurs la ferme d'abord. La seconde, pendant le guide : Tab va de la
dernière commande de la fiche aux boutons du guide (« Continuer sans guide »), puis revient dans
la fiche, et Échap la ferme de là aussi (ADR 0279).

- **Pourquoi :** sans cela, un joueur au clavier ou au lecteur d'écran est enfermé ou perdu.
- **Contrôle :** Machine, à construire (test du composant de dialogue) ; Gardien.

### F-13 — Aucune perte sans confirmation

Un ordre qui détruit un acquis du joueur (quitter une bannière, supprimer son
compte…) passe par une confirmation en deux temps qui dit ce qui sera perdu. La liste de ces
ordres est dans `data`.

- **Pourquoi :** un doigt qui glisse sur un téléphone ne doit pas coûter trois jours de jeu.
- **Contrôle :** Machine, à construire (chaque ordre de la liste passe par la confirmation) ;
  Gardien.

### F-14 — La charte v3, et ses règles numérotées

Un pictogramme dit un rôle. Les niveaux se voient. La cellule n'est jamais cachée. Un refus dit
ce qui manque et où le trouver. Toute image, tout écran, tout texte suit
`docs/identite/charte.md`, et d'abord ses **règles numérotées G-01 à G-60** (partie 13) : chacune
dit « toujours » ou « jamais » et dit qui la vérifie. Une session qui touche à l'interface lit
la charte avant d'écrire, puis l'annexe de son travail (un écran, un dessin, un mouvement ou un son, la
présentation), que la charte nomme en tête. La charte tient en 6 500 mots ; un détail de plus va dans une
annexe, une phrase du propriétaire va dans un ADR (ADR 0212).

- **Pourquoi :** décisions du propriétaire (ADR 0014, 0100, et la charte v3 de l'ADR 0138) ; l'identité est ce que le joueur
  retient, et elle doit tenir d'une session à l'autre.
- **Contrôle :** Machine, pour la longueur de la charte, ses soixante règles et ses annexes
  (`pnpm regles`, ADR 0212), et pour ce que `docs/identite/charte-controles.md` nomme pour chaque règle : la voix des textes
  (`charte.test.ts` de `data` et du client : G-31 pour les pronoms de la deuxième personne, G-32,
  G-33, G-34 pour le nom des lignées, G-35 pour le pluriel entre parenthèses, le texte abîmé, la
  ponctuation française, et un compte sur une seule ligne, en français et en anglais, ADR 0171), la page de présentation telle que la fabrique son script, et des contrôles qui existaient
  déjà, chacun pour la part que cette annexe nomme. Une règle marquée « Machine, à
  construire » reçoit son contrôle avec le lot qui corrige ses écarts, sans dette nouvelle ;
  d'ici là, le gardien la tient. Gardien pour les règles marquées « Gardien » : il refuse en citant
  le numéro de la règle (« G-49 : des boîtes empilées »).

## Rapide et solide

### F-15 — Un poids plafonné

Le premier chargement ne dépasse pas le budget de `scripts/regles/budgets.json` (code et styles,
compressés). Les vues lourdes se chargent à la demande. Le budget ne monte que par un ADR.

- **Pourquoi :** chaque seconde de chargement perd des joueurs, surtout sur un téléphone moyen.
- **Contrôle :** Machine (`pnpm poids`, en CI après la construction).

### F-16 — Rien ne fuit, rien ne saccade

Tout abonnement, minuterie, écouteur, animation ou application PixiJS créé par un composant est
nettoyé à son démontage. Ce qui ne bouge pas est dessiné une fois, pas à chaque image ; rien
n'est alloué à chaque image. Une vue cachée arrête sa boucle de dessin. Un composant ne calcule
que ce qu'il affiche : une fiche fermée ne calcule rien.

- **Pourquoi :** une fuite ne se voit pas en cinq minutes de test, mais en deux heures de jeu ;
  un téléphone moyen n'a ni la mémoire ni la batterie d'un ordinateur.
- **Contrôle :** Machine (`pnpm lint` : règles des hooks) ; Gardien.

### F-17 — Les hooks dans les règles

Les hooks React sont appelés dans l'ordre, sans condition ; leurs dépendances sont exactes.

- **Pourquoi :** c'est la première source de bugs « ça marche une fois sur deux » dans React.
- **Contrôle :** Machine (`pnpm lint`).

### F-18 — L'heure et le hasard sont injectés

L'heure du jeu vient de l'horloge passée à l'application. Dans tout le client, seul
`src/main.tsx`, qui assemble, lit l'horloge de l'appareil. Le hasard ne sert qu'au décor : le dessin
dans `src/cell/`, le son dans `src/sound/` (ADR 0071), toujours tiré d'une graine, jamais pour
une valeur montrée comme vraie.

- **Pourquoi :** c'est ce qui rend l'interface testable et l'accord avec le serveur exact.
- **Contrôle :** Machine (`pnpm lint`).

### F-19 — Un stockage local tolérant

Tout accès au stockage de l'appareil passe par un seul module, qui rattrape les pannes (stockage
bloqué ou plein). Chaque clé a un nom versionné (`o27.<nom>.v<n>`), déclaré à un seul endroit.
Une valeur absente, ancienne ou abîmée ne casse jamais le jeu. Rien de secret n'y est gardé,
hormis la session du joueur.

- **Pourquoi :** un appareil garde des données de versions très anciennes, et certains
  navigateurs refusent le stockage.
- **Contrôle :** Machine, à construire (un test par clé : absente, ancienne, abîmée) ; Gardien.

### F-20 — Rien de dangereux à l'écran

Aucun `dangerouslySetInnerHTML`. Un texte écrit par un joueur (discussion, nom) s'affiche comme
du texte, jamais comme du HTML ni comme un lien. Un lien vers l'extérieur porte
`rel="noopener noreferrer"`. Le site est servi avec une politique de sécurité du contenu
stricte (`public/_headers`).

- **Pourquoi :** un message de discussion ne doit jamais pouvoir exécuter du code chez un autre
  joueur.
- **Contrôle :** Machine (`pnpm lint`). À construire : les en-têtes et leur test. Gardien.

### F-21 — Une application installée qui se met à jour

Le programme de mise en réserve (`public/sw.js`) ne garde que les fichiers de la version en
ligne et ne retient jamais un joueur sur une ancienne version : une page ouverte apprend qu'une
version neuve existe et se recharge à un moment calme. Il ne garde jamais une réponse du serveur
de jeu.

- **Pourquoi :** une vieille version coincée chez un joueur envoie des ordres que le serveur ne
  comprend plus.
- **Contrôle :** Machine, à construire (test du programme) ; Gardien.

## Les tests de l'interface

### F-22 — La logique d'écran est testée

Toute fonction de `src/game/` a ses tests. La première session d'un nouveau joueur est jouée de
bout en bout dans un vrai navigateur, en taille téléphone, à chaque PR. Un test ne
dépend pas d'une classe de style.

- **Pourquoi :** c'est la minute où l'on gagne ou perd un joueur.
- **Contrôle :** Machine (`pnpm test` ; `pnpm parties` dans la CI, sur le site qui va partir).
