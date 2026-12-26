# ADR 0144 — Récits v3 : un combat se raconte en quatre images

Date : 2026-12-19 · État : proposée (lot 4 « Récits » de la refonte totale, branche
`refonte-v3-recits`, partie de `refonte-v3-charte` ; la refonte sort d'un seul coup, jamais lot par
lot sur `main`).
S'appuie sur la charte v3 (ADR 0138). Change la façon dont l'onglet Récits montre un rapport de
combat (le contenu du rapport ne change pas). Ajoute à la charte une
durée (`--dur-story`), trois tailles permises à G-05 et une ligne au tableau « où vit quoi ».
**Remplacée en partie par l'ADR 0168** (demande du propriétaire du 23/12/2026) : les décisions 2, 4
et 6, les tailles de la décision 7 et le geste `storyEnd` de la décision 8. Un combat ne se raconte
plus en images : il se lit en un rapport. La liste (décision 1) et la suite (décision 5) restent ;
la règle « rien n'est inventé » (décision 3) aussi, portée par d'autres fichiers.

Remplacé en partie par l'ADR 0177 (24/12/2026) : à la décision 1, la marque « nouveau » d'une
ligne des Récits.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le propriétaire a validé, dans la nuit du 18 au 19/12/2026, le prototype « v3 » de la refonte
(`refonte-ux\v3\recits.js`, hors du dépôt), dont l'écran des récits : un combat lu comme une
histoire, en quatre images (l'approche, le choc, la clé, le retour), le détail chiffré replié
dessous. Ses mots, rapportés par la session de coordination :

> « Ne mélange pas les styles »

> « faut que tout ce que l'on fait soit épuré »

Et devant la cellule gravée du prototype :

> « Bon, je préfère l'ancienne cellule que celle proposée. J'aime aussi le fond type aquatique
> sombre, le quadrillage n'est qu'une surcouche du fond pas fofolle »

La consigne du lot : tout ce que disent les rapports d'aujourd'hui reste disponible, rangé
autrement ; rien ne disparaît.

## Décision

1. **La liste des récits** (`ui/JournalSheet.tsx`, `ui/JournalRow.tsx`) : un combat est une seule
   ligne qu'on touche, avec le portrait d'en face (la vignette des rivaux à leur teinte de la
   carte, ou le pictogramme de la proie, cerclé vert pour le monde, corail pour un joueur), le
   titre, la sorte et l'heure, le butin ou les pertes (« 1 cellule perdue », accordé au nombre), et
   la pastille d'attente corail (`wait-badge is-alert`, la même que sur l'onglet, jamais le point
   or d'une récompense) tant qu'il n'a pas été vu, avec « Nouveau » dit aux lecteurs d'écran.
   Depuis l'ADR 0177, elle part à l'ouverture du rapport, et ne se pose que sur ce qui s'ouvre.
   Ce « déjà vu » est figé par l'application à l'ouverture de la page, avant qu'elle ne marque
   tout comme lu : la page, chargée à la demande, le reçoit (`reportsOpening`,
   `game/reports-seen.ts`). Les onglets Tous, Combats et Récoltes, le filtre « seulement les
   rapports avec… », les récoltes regroupées et les demi-tours restent. La phrase d'introduction
   de la page s'en va : la liste se comprend seule.
2. **Le récit** (`ui/StoryReader.tsx`, chargé à la demande) : quatre barres en haut, un panneau
   sombre de la charte v3 (`--panel`, pas la planche noire de l'Atlas) numéroté « Pl. I » à
   « Pl. IV », une légende de deux ou trois phrases dessous. Une
   attaque, une chasse ou un raid : l'approche, le choc, la clé, le retour. Une défense, un
   Léviathan ou des renforts : l'approche, le choc, la clé, l'après. Chaque image avance seule
   après `--dur-story` (6 s), sauf si « réduire les animations » est demandé ou si le détail est
   ouvert ; les flèches de l'image reculent et avancent, au doigt comme au clavier. Au bord du récit,
   une flèche disparaît ; si elle avait le focus, l'autre le prend, et le focus ne quitte jamais la
   fenêtre (F-12).
3. **Tout vient du rapport, rien n'est inventé.** `game/story.ts` tire le récit du seul
   `Report.battle` : les sortes de cellules et leur nombre, les forces, les pertes, le butin, la
   réserve pleine, le lieu d'en face. La clé nomme la sorte qui pesait le plus, ou, en défense, ce
   que comptaient la membrane et la Paroi, et dit « sans elles, c'était perdu » seulement si le
   juge du combat du moteur (`battleAdvice`, ADR 0018) le confirme. Le récit ne parle jamais de
   chance : il n'y en a pas. Les phrases s'accordent au nombre, par la règle de pluriel de la
   langue (`pluralForm`) : « Votre cellule fille part », « Vos cellules filles partent ». La clé
   est la même que celle du rapport entier (`game/battleKey.ts`) ; une attaque perdue y dit ce qui
   manquait pour passer (l'écart plus un, car à égalité la garde tient), une seule fois.
4. **Le détail chiffré**, replié sous la légende (`<details>`), est la fiche de combat d'avant
   (`ui/BattleDetail.tsx`, sortie de `ui/BattleSheet.tsx`) : la part de chaque camp en pour cent
   (`battle-share`), les deux camps, chaque sorte
   avec son nombre, sa force, sa part et ses pertes, les lignes ajoutées, les pertes en pour cent,
   le butin, les règles du combat, et le lieu d'en face avec « Voir sur la carte ». Seuls le verdict et
   la clé n'y sont pas répétés : l'image et sa légende les disent. Seul un combat dont le joueur
   garde le rapport se raconte (`ownReport`) ; un combat lu dans le fil de l'alliance, dont le
   butin n'est pas connu, s'ouvre en fiche entière (`ui/BattleWindow.tsx` choisit), pour ne
   jamais dire « sans butin » à tort.
5. **La suite** (`ui/StoryNext.tsx`) : « Refaire », le seul bouton principal de la fenêtre
   (« Voir sur la carte » y est discret, G-10), (le même ordre, refusé avec sa
   raison s'il ne peut pas partir), « Renforcer à la Pouponnière » après des pertes, et le filtre
   sur l'adversaire. Ce sont les actions de la fiche d'avant, aux mêmes repères de test.
6. **La cellule du joueur n'est pas dessinée dans les images.** Elle appartient au lot Cellule ; le
   propriétaire a refusé la gravure du prototype. Le camp du joueur se voit à ses cellules filles
   gravées (avec leur niveau, G-06) et, en défense, au pictogramme de la Paroi. L'image est un
   panneau sombre, sans quadrillage.
7. **La charte** : `--dur-story` (6 s, une image d'un récit) rejoint le tableau des durées ; G-05
   permet, dans l'image d'un récit, 64 px pour une cellule fille (80 sur un écran large), 96 px
   pour le portrait d'en face et la Paroi, 128 px pour la figure de la clé ; le tableau « où vit
   quoi » dit où vivent les récits. Trois pictogrammes au trait rejoignent `ui/LineIcon.tsx` :
   `previous`, `table` (le détail chiffré) et `again` (refaire).
8. **Les gestes** (C-17) : `storyRead` (un récit ouvert), `storyEnd` (lu jusqu'à la dernière
   image), `storyDetail` (le détail ouvert) : pour savoir si les images sont lues, et si le détail
   sert encore.

## Ce que le serveur ne garde pas

Ces trois manques sont signalés, pas comblés : le récit ne les invente pas.

- **Le héros n'est pas dans le rapport.** `Battle` n'a pas de ligne pour le bonus d'un héros : la
  clé d'une défense ne peut pas nommer le héros défensif. Le lot Héros (`refonte-v3-heros`) n'en
  ajoute pas. Pour le dire, il faudra une ligne `hero` dans `BattleLine`, écrite par le moteur et
  gardée par le serveur, avec son test serveur.
- **Le niveau de la Paroi au moment du combat** n'est pas gardé, seulement ce qu'elle a compté.
  Le récit dit donc « Membrane et Paroi : 24 », pas « Paroi niveau 3 ».
- **L'espionnage et les passages de zone** ne sont pas des rapports aujourd'hui : ils ne se
  racontent pas.

## Conséquences

- `reports.text` (la phrase d'introduction) et `reports.missing` (dite désormais par la clé)
  quittent les textes ; `battle.advice.troops` et `battle.advice.home` prennent une forme au
  singulier et une au pluriel.
- Le premier chargement s'allège : la liste des récits et le lecteur se chargent à la demande
  (`ui/OnDemandViews.tsx`, F-15).
- `ui/BattleSheet.tsx` passe de 4 chemins et 44 lignes de fonction au-dessus des règles à zéro ;
  `App.tsx` baisse aussi : `docs/regles/dette.json` baisse.
- Les captures de référence de l'onglet Récits changent, voulues.

## Fichiers

Dans `packages/client/src/` : `game/story.ts`, `game/storyText.ts`, `game/story.test.ts`,
`game/battleKey.ts`, `game/reports-seen.ts`, `game/text.ts`, `ui/StoryFoeFace.tsx`,
`ui/RivalVignette.tsx`, `ui/BattleFoeAt.tsx`, `ui/BattleWindow.test.ts`,
`game/gesture-stats.ts`, `ui/StoryReader.tsx`, `ui/StoryReader.test.ts`, `ui/StoryPlate.tsx`,
`ui/StoryScene.tsx`, `ui/StoryScene.css`, `ui/StoryNext.tsx`, `ui/Story.css`,
`ui/BattleDetail.tsx`, `ui/BattleWindow.tsx`, `ui/BattleSheet.tsx`, `ui/JournalSheet.tsx`,
`ui/JournalRow.tsx`, `ui/Journal.css`, `ui/LineIcon.tsx`, `ui/OnDemandViews.tsx`,
`ui/TabPages.tsx`, `App.tsx`, `theme/tokens.css`, et les tests `ui/JournalSheet.test.ts`,
`ui/BattleFoeAt.test.ts`, `ui/ArrivalBand.test.ts`, `ui/PageHead.test.ts`.
Dans `packages/data/src/` : `i18n/fr/stories.ts`, `i18n/en/stories.ts`, `i18n/fr.ts`,
`i18n/en.ts`, `i18n/*/rivals.ts`, `i18n/*/comfort.ts`, `gestures.ts`. Et `docs/identite/charte.md`, `docs/regles/dette.json`.
