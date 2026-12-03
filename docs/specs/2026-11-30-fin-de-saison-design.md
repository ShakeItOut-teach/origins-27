# La fin de saison : fermeture, podium, médailles, saison suivante — conception (proposition)

Date : 2026-11-30 · État : **proposition ; le propriétaire a répondu aux 16 questions
le 01/12/2026 (ADR 0026 à 0037), puis aux points restants le 02/12/2026 (ADR 0042 à 0045) et le 03/12/2026 (ADR 0051 et 0052), qui l'emportent sur ce document là où ils diffèrent.** Tâche R-139 du plan
`docs/plans/2026-11-29-mise-aux-regles.md`. Rien n'est construit. Ce qui est entre guillemets
et attribué au propriétaire est copié de l'ADR cité ; tout le reste est une proposition ou une
lecture, et c'est dit à chaque fois. Les questions à lui poser sont regroupées en partie 12.
Un texte du jeu qui existe est cité avec sa clé (`museum.aquatic`) ; un texte d'écran entre
guillemets sans clé (« Le podium se compte », « Entrer dans la saison II »…) est un texte
nouveau proposé, à écrire dans `data` en français et en anglais.

Relevé de départ : ce que faisait l'ancien jeu (branche `archive/brouillon-v1`) et ce qui existe
dans le nouveau, fait par `memoire-ancien-jeu` le 30/11/2026 ; chaque fait repris ici a été relu
dans le code de cette branche.

## 1. Ce que le propriétaire a décidé

Mot pour mot, avec l'ADR qui le garde.

- **La fermeture et le podium** (ADR 0023, décision 1) : « Fermeture du server le jour 28.
  Podium des meilleurs joueurs, alliances, apex et choix réalisés. »
- **Le moment** (ADR 0024, décision 2) : « après le jour 27 ». _Lecture retenue par l'ADR, à
  confirmer :_ le serveur ferme au minuit qui clôt le jour 27.
- **La semaine d'après** (ADR 0024, décision 3) : « Oui il peut encore l'ouvrir pendant une
  semaine et parler avec son alliance ».
- **Le podium de tout le serveur** (ADR 0024, décision 4) : « le podium est celui de la saison,
  de tout le server ».
- **Les choix réalisés** (ADR 0024, décision 5) : « Qu'est ce qui à fait que c'est devenu un
  trex ou d'un velociraptor ». _Lecture, à confirmer :_ le podium montre, pour chaque
  organisme, les choix du joueur qui l'ont mené à sa forme finale.
- **Le rythme** (ADR 0024, décision 6) : « on peut dire tous les mois un nouveau server lance
  une saison ». Première réponse, à confirmer (« on peut dire »).
- **Deux classements, une médaille, une apparence** (ADR 0025, premier message) : « donc
  classement du server + un classement saison. Le joueur se voit attribuer une médaille
  d'honneur avec en récompense un skin de cellule gold qui se voit sur la map et sur sa
  cellule. argent pour le second, bronze pour le troisième. » _Lecture, à confirmer :_ « Le
  joueur » est le premier.
- **Après la semaine** (ADR 0025, deuxième message) : « Il peut y avoir un récap des temps
  forts de la saison, des plus gros tops et destructions ou anéantissements et ça passe en
  boucle sur la map. rien de plus ». Première réponse, à confirmer (« Il peut y avoir ») ;
  _lecture, à confirmer :_ « rien de plus » veut dire que le joueur n'y fait plus rien
  d'autre, et que la discussion se ferme.
- **La saison suivante** (ADR 0025, troisième message) : « Un lien d'inscription est
  directement proposé aux joueurs pour la deuxième saison, possibilité de jouer entre amis et
  donc se regrouper après avoir rejoint une alliance dans une même zone. Il y a déjà dans les
  fonctions la possibilité de se téléporter quand on rentre dans une alliance ? auprès du chef
  par exemple ». La dernière phrase est une question ; la réponse (ADR 0025) est non.
- **Les mondes** (ADR 0023, décision 5) : « Pour l'instant deux mondes ne peuvent et ne
  pourront jamais communiquer. » Un monde a 500 places (ADR 0018, D2 ; ADR 0022).
- **Pas de hasard dans un affrontement.** Pour les combats, décision du 26/11/2026, gardée par
  la règle `B-25` ; pour les chasses, ADR 0018, D1 (29/11/2026). Rien de ce qui suit ne tire
  au sort : chaque égalité a un ordre fixe.
- **Les données d'une saison finie** (ADR 0020) : espionnages, renforts, prises, votes,
  guerres et vitrines, « Oui, 30 jours après » la fin de la saison, comme les combats
  (ADR 0018, D3). Effacer des données de joueurs demande son accord écrit.

Ce que le jeu promet déjà au joueur, et que cette conception doit tenir :

- `apex.text` : « Aucune forme aquatique ne gagne : pour finir la saison, votre lignée doit
  sortir des eaux. Elle le peut depuis la zone éclairée, avec un Noyau de niveau {n}. »
- `museum.text` : « À la fin de la saison, votre espèce entre au Muséum, telle qu’elle est ce
  jour-là. Les planches sont gardées avec votre partie. »
- `guide.museum.text` : « À la fin de la saison, votre espèce entre au Muséum, telle qu’elle
  est ce jour-là. Vos planches restent d’une saison à l’autre. »
- `ranking.power.text` : « La cellule et ses troupes, ensemble. C’est ce classement qui fixe
  votre ligue. »
- `docs/CONCEPT.md` : « La victoire, c'est sortir de l'eau. » et « On repart de zéro à la
  saison suivante, avec ce souvenir. »

## 2. Ce qui existe aujourd'hui (relu dans le code)

- **La durée** : `SEASON_DAYS = 27` (`packages/data/src/ids.ts:77`). Le jour de saison est
  `floor((maintenant − début) / 24 h) + 1` (`seasonDay`, `packages/core/src/unlock.ts:9`).
  Le « minuit » du jeu tombe donc à l'heure du début de la saison, pas à 0 h à l'horloge.
- **Le début** : une ligne de `saisons (id, debut, graine)`. La première a été écrite par
  `now()` quand la première migration a tourné (`supabase/migrations/20261123000001_socle.sql:90`) :
  l'heure exacte n'est pas dans le dépôt. La saison en cours finit le 20/12/2026 (plan).
- **Après le jour 27** : `inSeason` (`packages/core/src/advance.ts:230`) ne programme plus rien
  après `début + 27 × 24 h` (ni quêtes du jour, ni ligue, ni attaque de rival simulé). Mais la
  production, les chantiers, les naissances et les expéditions continuent, et le serveur
  accepte les ordres : `handleOrder` et `handleState` (`packages/server/src/service.ts`) ne
  refusent qu'avant le début de la saison (`status: "closed"`).
- **Le serveur ne connaît qu'une saison** : la dernière commencée (`latestSeason`,
  `packages/server/src/season.ts`). Il n'a pas d'état « saison fermée ».
- **La planche du Muséum** (`museumPlate`, `packages/core/src/museum.ts:30`) : saison, nom,
  cousin, rang, total, ligue, lignée et place APEX, grande crise traversée. Elle est réécrite à
  chaque visite (`describeVisit`, `packages/server/src/community.ts:76` ; table `planches`,
  clé `(joueur, saison)`, `saison` = début en millisecondes, sans lien avec `saisons`) : après
  le jour 27, elle peut encore changer.
- **Les classements** : six (`RANKING_IDS`, `packages/data/src/ids.ts:379`), calculés sur les
  500 places du monde du joueur, humains et organismes simulés mêlés (`ranking`,
  `packages/core/src/power.ts`). Aucun classement de toute la saison.
- **La lignée APEX** : `apexLineage` (`packages/core/src/apex.ts:51`) prend la famille de gènes
  la plus forte, nuancée par la seconde (table `LINEAGES`, neuf lignées). Le compte par
  famille vient des mutations choisies (`familyGenes`, `packages/core/src/genes.ts:11`), et la
  liste des mutations garde l'ordre des choix (`apply.ts:172`). La sortie des eaux est
  `state.apex = { endsAt, place }`.
- **Les combats entre humains** : table `attaques`, avec `resultat` (`DuelSummary`,
  `packages/core/src/versus.ts:303` : forces, cellules perdues de chaque côté, butin) et
  `detail` (`Battle` : chaque camp, ses troupes, `lossPercent`). Un camp perd au plus
  `maxLossPercent` (90) de ses cellules (`BALANCE.rivals.combat`).
- **La discussion d'alliance** : `ecrire_message`, `lire_messages`, `signaler_message`, avec
  sa limite par minute et la limite de débit du chemin `discussion` (`RATE_LIMITS`). Elle lit
  la saison en cours du serveur et le monde par `monde_de`.
- **Les places** : table `places`, **`joueur` est la clé primaire** ; `prendre_place` réécrit
  la ligne (`on conflict (joueur) do update`) quand le joueur prend une place dans une autre
  saison (`20261130000005_un_monde_de_500_places.sql`). `etats_joueur` a aussi `joueur` pour
  clé : une seule partie par compte.
- **Se déplacer** : le seul déplacement est `migrate`, monter d'une zone, payant et définitif.
  La case d'un joueur se déduit de sa place et de sa zone (`cellIn`, `ocean.ts:140`).
- **Rien** : ni podium, ni médaille, ni apparence gagnée, ni récapitulatif, ni lien vers la
  saison suivante.

## 3. Le calendrier proposé

Proposition. `F` est l'instant de la fermeture : `début + SEASON_DAYS × 24 h`.

| Quand                    | Ce qui se passe                                                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jour 27                  | Le compte à rebours dit l'heure exacte de la fermeture. La Gazette l'annonce.                                                                                    |
| `F`                      | Tout s'arrête. Le serveur fige chaque partie à `F` et compte les classements.                                                                                    |
| `F` à `F` + 7 jours      | La semaine d'ouverture : on voit sa cellule figée, sa planche, le podium, et on parle avec son alliance. Le lien d'inscription à la saison suivante est proposé. |
| `F` + 7 jours            | La discussion se ferme. Le jeu de la saison finie ne montre plus que le récapitulatif en boucle.                                                                 |
| Saison suivante (`F`) \* | Elle s'ouvre dès la fermeture : un nouveau monde, une nouvelle graine, on y entre par le lien.                                                                   |

\* Proposition sur la question 3 : la saison suivante commence à l'instant `F`, sans attente.
Une nouvelle saison tous les 27 jours, soit à peu près tous les mois. Pour la saison en cours :
fermeture et ouverture de la saison 2 le 20/12/2026, à l'heure où la saison 1 a commencé.
Pourquoi : un nouveau venu n'a jamais une page « revenez dans dix jours » (la première session
est sacrée), et un joueur qui veut continuer n'attend pas. L'autre choix, une date fixe chaque
mois, laisse trois ou quatre jours sans jeu entre deux saisons.

## 4. La fermeture

### 4.1 L'heure

Proposition : `F = saisons.debut + SEASON_DAYS × 24 h`, le même instant pour tous les mondes de
la saison. C'est déjà l'instant où le moteur cesse de programmer (`inSeason`). Pour la saison 1,
c'est le 20/12/2026 à l'heure de `debut` dans la base en ligne. Cette heure n'est pas encore
connue et peut tomber la nuit : la première tâche la lit et l'écrit dans le plan, et la
question 1 demande au propriétaire s'il la garde. L'écran ne dit jamais « minuit » : il dit
l'heure.

### 4.2 Ce qui s'arrête

Proposition. Rien de cette partie n'existe aujourd'hui (partie 2) ; c'est ce que la tâche 1
construirait.

- **Le moteur** : une partie n'avancerait jamais au-delà de `F`. Le serveur appellerait
  `advance` avec `min(horloge, F)` ; une fonction nouvelle du moteur dirait `F` pour un état
  (`seasonEndsAt`), à côté de `seasonOver`. La production, les chantiers, les naissances, les expéditions, les chasses, la
  recherche et la sortie des eaux s'arrêtent à `F`, là où elles en sont. Ce qui n'est pas fini
  ne l'est pas : une sortie des eaux qui arrive après `F` ne compte pas.
- **Les ordres** : refusés à partir de `F`, avec le code existant `closed` (règle `B-15`, liste
  fermée). Aucun code nouveau.
- **Les combats entre humains** : une attaque dont le combat tombe à `F` ou avant est réglée
  comme aujourd'hui. Une attaque ou des renforts encore en route après `F` sont annulés sans
  combat ; les cellules rentrent sans perte (comme un rappel, état `annulee`). Personne ne perd
  de troupes à cause de la fermeture.
- **Les votes et les guerres** passent par des ordres : refusés aussi.
- **Les vitrines** : la dernière écriture est celle de la partie figée à `F`.

Le coût reste borné (`B-22`) : figer à `F` est un rattrapage comme un autre, déjà mesuré par
`packages/core/src/budget.test.ts` (« un an après la fin de la saison »).

### 4.3 Figer toutes les parties, même celles qui dorment

Un joueur qui n'est pas revenu depuis trois jours doit être classé avec ce qu'il aurait eu à
`F`, pas avec sa dernière visite : « un joueur qui dort ne doit pas tout perdre » (principe du
rôle `equilibrage`, `.claude/agents/equilibrage.md`). Proposition :

1. Une table nouvelle `fins_de_saison` : une ligne par joueur et par saison — saison, monde,
   place, bannière, la partie figée à `F` (l'état sérialisé), ses six scores, sa lignée, son
   compte de gènes par famille, ses mutations dans l'ordre, sa sortie des eaux (`endsAt`,
   place), son rang dans son monde et dans la saison. L'état sérialisé y garde son numéro de
   version : tant que la ligne est gardée, les versions suivantes de `deserializeState` doivent
   le relire (`B-20`), et un exemple figé d'une ligne de `fins_de_saison` est gardé dans les
   tests.
2. **La clôture se fait par lots**, dans la fonction du serveur (le moteur est en TypeScript) :
   chaque requête reçue après `F` prend d'abord un lot de parties pas encore figées
   (`for update skip locked`, règle `B-28` : une partie illisible est mise de côté après
   quelques essais et ne bloque pas les autres), les avance à `F`, écrit leur ligne et leur
   vitrine. Les parties d'un lot sont verrouillées par identifiant croissant (`B-29`). Une
   panne du lot ne fait jamais échouer la requête du joueur : elle est écrite au journal du
   serveur et la requête continue, comme les combats dus aujourd'hui (`settleFirst`,
   `packages/server/src/service.ts`). La taille du lot est une donnée (`data`). Comme beaucoup de joueurs reviennent à la
   fermeture, cela suffit presque toujours ; un appel planifié chaque minute après `F` est le
   filet de sécurité (`pg_cron`, prévu aussi par R-12 ; l'appel HTTP depuis la base demande
   l'extension `pg_net` : une dépendance nouvelle, donc un ADR, règle `C-07`).
3. Quand toutes les parties d'un monde sont figées, ce monde calcule ses rangs, puis ses trois
   premiers de chaque podium. Quand tous les mondes ont fini, la saison fusionne les podiums des
   mondes (au plus trois lignes par monde et par podium) : le coût d'une lecture du podium ne
   dépend pas du nombre de joueurs (`B-14`).
4. Tant que ce n'est pas fini, l'écran de fermeture montre déjà les résultats du joueur et dit
   « Le podium se compte » ; il n'invente aucun chiffre provisoire.

### 4.4 Ce qui reste permis pendant la semaine

Lecture des réponses de l'ADR 0024, décision 3, et proposition pour le reste :

- **Voir sa cellule** : la partie figée, dessinée comme en jeu, avec ses niveaux, sans aucun
  bouton d'action. Les ordres n'existent plus à l'écran : la fermeture n'est pas un palier,
  c'est `seasonOver` (moteur) qui la dit ; `src/game/unlock.ts` en tient compte (`F-03`).
- **Voir sa planche** (Muséum), ses rangs, sa ligue finale, et la grande crise traversée s'il
  l'a traversée (`museum.survivor` : « Survivant : {name} ») — ce que l'ancien jeu donnait à
  chacun dans sa fenêtre de fin, même au 400e.
- **Voir le podium** (partie 6).
- **Voir l'océan de son monde, figé à `F`** : c'est la carte où passera le récapitulatif.
- **Parler avec son alliance** : la discussion de sa bannière, dans son monde de la saison
  finie, reste ouverte jusqu'à `F + 7 jours`, avec **la même limite par minute, la même limite
  de débit et les mêmes signalements** qu'en saison (ADR 0024, « Ce qu'on risque »). Le chemin
  `discussion` reçoit la saison visée ; le serveur n'accepte qu'une saison où le joueur a une
  ligne dans `fins_de_saison`, et refuse d'écrire après `F + 7 jours`. La durée de la semaine
  est une donnée (`data`), comme `keepDays` (7) qui efface déjà les vieux messages.
- **Entrer dans la saison suivante** par le lien (partie 9). Le faire ne retire rien : la
  saison finie reste lisible depuis sa ligne de `fins_de_saison`, pas depuis `etats_joueur`.

## 5. Ce qui est figé à la fermeture

Proposition. Tout ce qui suit est écrit une fois, à `F`, et ne change plus :

- **La planche du Muséum** : écrite depuis la partie figée ; une visite après `F` ne la
  réécrit plus. Elle gagne, en champs ajoutés (lisibles par l'ancien client, règle `C-16`) :
  la médaille éventuelle, le rang dans la saison, le compte de gènes par famille et les
  mutations dans l'ordre.
- **La lignée et ce qui l'explique** : la famille la plus forte et la seconde, avec leur
  nombre de gènes ; c'est exactement ce que lit `apexLineage`. Si la sortie des eaux n'est pas
  finie à `F`, la planche dit « restée dans l’eau » (`museum.aquatic`) et montre quand même la
  lignée que « Vos gènes dessinent » (`apex.lineage`).
- **Les choix** : les mutations dans l'ordre où elles ont été choisies, chacune avec sa
  famille ; la zone atteinte ; le niveau du Noyau ; le jour de la sortie des eaux.
- **Les rangs** : dans son monde (comme la planche le fait déjà) et dans la saison.

## 6. Les deux classements, et ce qui classe

### 6.1 Les deux classements

Proposition sur la question 8, à confirmer : « classement du server + un classement saison »
se lit ainsi :

1. **Le classement de son monde** (500 places), celui d'aujourd'hui, avec ses six catégories.
2. **Le classement de toute la saison**, tous mondes confondus, humains seulement.

Le second se montre à la fermeture (c'est le podium). Le montrer aussi pendant la saison,
compté une fois par jour, pourra venir plus tard si le propriétaire le souhaite : ce n'est pas
dans les tâches de la partie 14. Voir un classement n'est pas communiquer : aucun joueur ne touche
un autre monde. Tant qu'un seul monde est ouvert (probablement le cas de la saison 1), les deux
ne diffèrent que par les organismes simulés. Autre lecture possible, que la question lui
soumet : un classement de la saison, et un classement qui dure de saison en saison.

### 6.2 Ce qui classe les joueurs

Proposition sur la question 13. Seuls les humains sont classés pour le podium : un organisme
simulé ne reçoit pas de médaille. Dans l'ordre :

1. **Sortis des eaux avant `F` d'abord.** Le jeu le promet : « Aucune forme aquatique ne
   gagne » (`apex.text`).
2. **Puis la puissance à `F`** (`power` : cellule et troupes, « C’est ce classement qui fixe
   votre ligue »), troupes en sortie comprises (`ranking.troops.text` : « Toutes vos cellules
   filles, à la maison comme en sortie. »).
3. **À égalité** : le score de cellule (`cell`), puis la place prise le plus tôt dans la
   saison. Pas de tirage.

Les cinq autres catégories (cellule, troupes, pillards, défense, duels) ont chacune leur
premier sur la page du podium, nommé, sans médaille : l'ancien jeu avait cinq façons d'être
premier, le nouveau en a six, un podium à une colonne les écraserait.

Mesure de départ (partie 13) : les robots au rythme humain sortent tous des eaux le jour 22 ;
la règle 1 ne trie donc que les joueurs qui ont lâché la course, et la puissance départage les
autres, de peu ; deux robots peuvent finir à la même puissance exacte, d'où la règle 3.

## 7. Le podium

Une page d'atlas (« Planche », titre en capitales, double filet), lisible au téléphone. Proposition :

- **Les joueurs** : les trois premiers de la saison (6.2). Pour chacun : le nom de l'espèce,
  sa médaille, son monde (« Monde 2 »), sa bannière, la figure de sa lignée
  (`/planches/<lignée>.svg`), et ses choix réalisés.
- **Les choix réalisés** (question 2) : une ligne qui dit pourquoi, puis le détail. Exemple
  pour un Dromaéosaure : « Prédation, 5 gènes ; puis Mobilité, 3 gènes → Dromaéosaure. » En
  dessous, les mutations dans l'ordre où le joueur les a choisies, chacune avec le pictogramme
  de sa famille ; la zone, le Noyau, le jour de sortie des eaux. Les noms viennent de `data`
  (`lineage.<id>.name`, `family.<id>.name`, `mutation.<id>.name`).
- **Les alliances** : les trois premières bannières de la saison. Une bannière se compte dans
  son monde (« Abysses, monde 1 ») : deux mondes ne partagent rien. Ce qui les classe :
  la puissance à `F` de leurs membres humains, additionnée. Les organismes simulés ne comptent
  pas : ils sont les mêmes dans tous les mondes (même graine) et ne départagent rien. Pour
  chacune : son nom, son nombre d'humains, son chef élu s'il y en a un, la lignée la plus
  fréquente chez ses membres.
- **L'APEX** : les trois premiers humains sortis des eaux. Proposition sur la question 12 :
  classés **par jour d'arrivée, puis par la puissance à `F`**, et non à la minute. Raison : la
  sortie des eaux s'ouvre le jour 21 et dure 24 h ; à la minute, le premier serait celui qui
  lance l'ordre au « minuit » du jeu, et le jeu pousserait à veiller la nuit. Sous le podium,
  le compte des lignées qui ont pris pied sur la terre ferme cette saison (« 12 Tyrannosaures,
  7 Ptérosaures… »).
- **Le joueur lui-même**, en bas, toujours : son rang dans la saison et dans son monde, sa
  ligue, sa planche. Celui qui n'est pas sur le podium voit sa place.

## 8. La médaille d'honneur et l'apparence

### 8.1 Qui reçoit quoi

Propositions sur les questions 4, 5 et 10 :

- Le premier du classement de la saison (6.2) reçoit la **médaille d'honneur d'or** et
  l'**apparence dorée** ; le deuxième, la médaille et l'apparence d'**argent** ; le troisième,
  celles de **bronze**.
- Les alliances et l'APEX ne reçoivent pas de médaille : leurs trois premiers ont une
  **mention** gravée sur la planche de chaque membre (« Abysses, 1re alliance de la saison » ;
  « 2e à sortir des eaux de la saison »). Une seule médaille par saison et par métal garde sa
  valeur.
- Une médaille est au joueur pour toujours : elle se voit sur sa planche, dans son Muséum, et
  sur le podium de la saison.

### 8.2 L'apparence

« un skin de cellule gold qui se voit sur la map et sur sa cellule ». Proposition, dans la
charte Atlas (`docs/identite/charte.md`) et la règle `F-14` :

- **Sur sa cellule** : le trait de la membrane et son lavis prennent le métal (or : la
  gomme-gutte de la planche noire, `--plate-gamboge`, déjà la teinte de « Récompenser » ;
  argent et bronze : deux jetons nouveaux, à ajouter à la charte et à `tokens.css`, sur
  captures, avec l'accord du propriétaire). Une petite médaille gravée, au chiffre romain
  (I, II, III), est accrochée au bord de la planche comme les étiquettes de niveau.
- **Ce qui ne change pas** : la forme de la cellule, ses organites, leurs médaillons et leurs
  étiquettes de niveau, la lisibilité des alliés et ennemis (cernes bleu, blanc, rouge). Rien
  ne brille : ni halo, ni dégradé, ni scintillement (charte, parties 2 et 7). La médaille dit
  son rang par le chiffre, pas par la couleur seule (charte, partie 10).
- **Sur la carte** : l'organisme garde sa teinte et son cerne ; la même petite médaille est
  posée à côté, jamais dessus.
- **Aucune force** : l'apparence ne change aucun chiffre du jeu (précaution du projet, ADR
  0025, à confirmer avec lui).
- **Qui la voit, combien de temps** (question 11, proposition) : tous les joueurs de son monde,
  pendant toute la saison suivante où il joue ; ensuite elle s'en va, la médaille reste. Les
  autres mondes ne la voient pas : rien ne passe d'un monde à l'autre.

Côté technique (proposition) : la médaille vit dans une table `medailles`, hors des tables de
saison ; à la création de sa partie de la saison suivante, le serveur la donne au moteur, la
partie la garde, et la vitrine gagne un champ `medal` (I, II, III ou rien), ajouté à la liste
fermée de ce que les autres voient (`B-18`) et lisible par l'ancien client (`C-16`).

## 9. La saison suivante

### 9.1 Le lien d'inscription

Propositions sur les questions 7 et 15 :

- **Dès `F`**, l'écran de fermeture a un seul bouton principal : « Entrer dans la saison II ».
  Il reste là pendant la semaine, puis sous le récapitulatif. On n'est jamais emmené de
  soi-même : le joueur clique.
- Pas d'e-mail pour l'instant : seulement dans le jeu.
- Entrer crée la partie de la saison suivante : une place dans le monde ouvert de cette saison
  (`prendre_place`), une partie neuve au palier 0, la médaille portée. La saison finie reste
  visible depuis un onglet « Saison I » tant que dure sa semaine.

### 9.2 Les places et les parties

Proposition technique, pour `backend-senior` (un ADR la fixera) :

- **`places`** prend la clé `(joueur, saison)` : une ligne par saison jouée. Aujourd'hui
  `joueur` seul est la clé et la ligne est réécrite : un joueur entré dans la saison 2 perdrait
  le monde de sa saison 1, alors que la discussion de la semaine et sa vitrine figée en ont
  besoin (`monde_de` retomberait sur le monde 1). `prendre_place`, `monde_de` et `transferer`
  changent dans la même migration ; les lignes d'une saison finie partent 30 jours après sa
  fin, avec les autres tables de saison.
- **`etats_joueur`** garde une partie par compte : celle de la saison en cours. La partie
  finie vit dans `fins_de_saison`. Le serveur reconnaît une partie d'une saison finie à sa
  date de début, et ne la fait plus avancer.
- **La ligne de la saison suivante** dans `saisons` est écrite à l'avance par la clôture :
  début = `F` (la durée vient de `data`, aucun chiffre dans le SQL, règle `B-03`), une graine
  nouvelle écrite dans la ligne.

### 9.3 Jouer entre amis

« se regrouper après avoir rejoint une alliance dans une même zone ». Le jeu ne le permet pas
aujourd'hui. Propositions (question 15), deux pièces :

1. **Le même monde** : le lien d'inscription d'un joueur peut être partagé ; un ami qui entre
   par ce lien est placé dans le même monde que lui s'il y reste de la place. Sans effet tant
   qu'un seul monde est ouvert ; c'est le point 7 laissé ouvert par l'ADR 0022.
2. **Se rapprocher de son alliance** — une mécanique nouvelle, qui demande une règle du moteur
   (ordre nouveau, position gardée dans la partie) : décrite ici, construite par
   `backend-senior`. Inspirée de « Migrer ici » de l'ancien jeu (portée, coût par case,
   durée, cellules rentrées) :
   - **Quand** : une fois l'alliance rejointe (palier 9, jour 9), **une fois par saison**.
   - **Où** : une case d'eau libre de sa zone, à portée de renfort (`reinforcements.cells`,
     25 cases) d'un humain de sa bannière dans son monde, le chef par défaut. Une case, un
     organisme.
   - **Ce qu'elle coûte** : un prix par case parcourue et la durée d'un trajet d'attaque sur la
     même distance (même calcul de temps de trajet). Chiffres dans `data`, réglés pour une
     intention écrite en test des robots : « pour la portée la plus longue, un joueur appliqué
     au jour 9 paie environ une heure de sa production ».
   - **Ce qui l'empêche de servir à fuir** : refusée tant qu'une attaque le vise ou que ses
     propres cellules sont dehors ; pendant le trajet il reste attaquable, et une attaque vise
     un joueur (sa place), pas une case : partir ne l'évite pas. Elle ne peut que rapprocher
     d'un allié, jamais éloigner d'un ennemi choisi.
   - **Ce qui l'empêche de servir à s'entasser** : une fois par saison, une case libre, et un
     banc déjà borné à 20 humains par bannière (`benchHumans`).
   - Pas de hasard, pas de téléportation gratuite.

## 10. Après la semaine : le récapitulatif des temps forts

« des plus gros tops et destructions ou anéantissements et ça passe en boucle sur la map ».
Propositions (question 14), toutes mesurées dans ce que la base garde :

- **Une destruction** : un combat entre humains réglé (`attaques.etat = 'resolue'`, `fought`).
  Sa taille : les cellules détruites des deux côtés,
  `attackerLost + defenderLost + helpersLost` (`resultat`).
- **Un anéantissement** : une destruction où un camp perd la plus grande part possible de ses
  cellules (`detail.attacker.lossPercent` ou `detail.defender.lossPercent` au moins égal à
  `BALANCE.rivals.combat.maxLossPercent`, aujourd'hui 90 %). Le moteur laisse toujours des
  survivants : c'est la pire défaite que les règles permettent.
- **Les tops** de la saison, chacun avec ses deux espèces, leurs places et le jour :
  le plus gros butin en une attaque (`loot`) ; la plus grande bataille
  (`attackerForce + defenderForce`) ; les trois plus grandes destructions ; les trois plus
  grands anéantissements ; la première sortie des eaux ; l'espèce qui a détruit le plus de
  cellules sur toute la saison (`duelPoints`, un temps fort à part des destructions, qui
  comptent un seul combat) ; puis le podium. Dix lignes au plus par saison.
- **La carte** : l'océan de la saison finie, redessiné depuis sa graine (le même pour tous ses
  mondes). Chaque temps fort est une scène de quelques secondes : les deux places marquées, un
  trait de l'une à l'autre, une légende « Fig. 3. — … ». La boucle se termine sur le podium.
  « Réduire les animations » montre les scènes une à une, sans mouvement.
- **Quand et combien de temps** : calculé à `F` + 7 jours, dans une table `temps_forts` (dix
  lignes au plus par saison, partie 11), avant l'effacement des combats 30 jours après la fin. Visible
  à la place du jeu de la saison finie dès la fin de la semaine, puis pour toujours dans le
  Muséum, avec les planches des saisons passées (texte existant `museum.kept` : « Planches des
  saisons passées »).
- Chaque ligne garde le joueur, effacé avec son compte (`on delete set null`) : l'espèce d'un
  compte supprimé devient « une espèce disparue » (`C-09`).

## 11. Ce que le joueur garde, ce qui suit son compte, ce qui s'efface

| Donnée                              | Où (proposé)                    | Durée (proposée)                                     | Suit le compte relié à un e-mail (R-106) |
| ----------------------------------- | ------------------------------- | ---------------------------------------------------- | ---------------------------------------- |
| Planche du Muséum                   | `planches` (existe)             | toujours (comme aujourd'hui)                         | oui                                      |
| Médaille                            | `medailles` (nouvelle)          | toujours                                             | oui                                      |
| Apparence de métal                  | la partie de la saison suivante | la saison suivante                                   | oui (avec la partie)                     |
| Partie figée, rangs, choix          | `fins_de_saison` (nouvelle)     | 30 jours après la fin de la saison (question 16)     | oui                                      |
| Place dans un monde                 | `places` (clé changée)          | 30 jours après la fin de la saison (question 16)     | oui (existe)                             |
| Podium de la saison                 | `podiums` (nouvelle)            | toujours ; le lien au joueur s'efface avec le compte | oui                                      |
| Temps forts                         | `temps_forts` (nouvelle)        | toujours ; le lien au joueur s'efface avec le compte | oui                                      |
| Combats, vitrines, votes, guerres … | tables existantes               | 30 jours après la fin (ADR 0018, 0020)               | R-106                                    |

- Rien d'autre ne passe d'une saison à l'autre : ressources, troupes, alliance, ligue
  repartent de zéro (CONCEPT : « On repart de zéro à la saison suivante, avec ce souvenir. »).
- Un compte supprimé : tout ce qui est à lui part ; il reste sur le podium et les temps forts
  le nom de l'espèce (fabriqué par le jeu, pas écrit par le joueur), sans lien avec lui (`C-09`).
- `planches.saison` est le début en millisecondes, sans clé vers `saisons` : la planche survit à
  l'effacement des tables de saison. `medailles`, `podiums` et `temps_forts` suivent la même
  règle : aucune cascade depuis `saisons`.
- **Comment chaque table nouvelle tient `B-13`** (« sa règle de purge ou d'archivage écrite
  dans la migration qui la crée, et testée ») :
  - `fins_de_saison` et les lignes de `places` d'une saison finie : une ligne par joueur et par
    saison, elles grandissent avec le nombre de joueurs. **Purge** 30 jours après la fin de la
    saison, si le propriétaire l'accepte (question 16) ; sinon il faudra une autre règle avant
    de les créer.
  - Les podiums de chaque monde (au plus trois lignes par monde et par podium) grandissent avec
    le nombre de mondes : ce sont des lignes de travail, **effacées dès que le podium de la
    saison est fusionné**, et au plus tard avec `fins_de_saison`.
  - `podiums` (le podium de la saison fusionné) : **archive bornée**, au plus 3 joueurs,
    3 alliances, 3 APEX, 5 premiers de catégorie et 9 lignées, soit 23 lignes par saison,
    quel que soit le nombre de joueurs ou de mondes.
  - `medailles` : **archive bornée**, 3 lignes par saison (or, argent, bronze).
  - `temps_forts` : **archive bornée**, 10 lignes au plus par saison (partie 10).
  - Avec une saison tous les 27 jours, ces trois archives ajoutent environ 490 lignes par an,
    en tout. La migration écrit ce plafond par saison, et un test vérifie qu'une clôture
    n'écrit jamais plus que lui.
- `transferer` déplace chaque table nouvelle (R-106) ; le test de suppression du compte les
  couvre (`C-09`).
- Un médaillé sans e-mail perd tout s'il perd son appareil : l'écran de fermeture lui propose
  de relier son compte à un e-mail pour garder sa médaille.

## 12. Questions au propriétaire

Chacune a une proposition. Répondre « oui » suffit ; sinon, corriger.

**À confirmer**

1. **L'heure de fermeture.** La saison 1 se ferme le 20/12/2026 à la même heure qu'elle a
   commencé le 23/11 (c'est le « minuit » du jeu). Cette heure n'est pas encore connue : elle
   sera lue dans la base, et elle peut tomber la nuit. L'écran affichera l'heure exacte. On la
   garde, même si elle tombe la nuit ? (Sinon, la saison 1 serait un peu allongée ou
   raccourcie.)
2. **Les choix réalisés.** Sous chaque organisme du podium : sa lignée (par exemple
   Dromaéosaure), sa famille de gènes la plus forte et la seconde avec leur nombre de gènes,
   ses mutations dans l'ordre où il les a choisies, la zone atteinte, le niveau de son Noyau
   et le jour où il est sorti des eaux. Oui ?
3. **Le rythme.** La saison suivante s'ouvre dès la fermeture : saison 2 le 20/12/2026, puis
   une nouvelle saison tous les 27 jours (à peu près un mois). Oui ? Ou une date fixe chaque
   mois (quelques jours sans jeu entre deux saisons) ?
4. **La médaille d'honneur.** « Le joueur » qui la reçoit est le premier du classement de la
   saison. Oui ?
5. **Le 2e et le 3e.** Le 2e reçoit une médaille d'argent et une apparence argentée, le 3e une
   médaille de bronze et une apparence bronze. Oui ? Ou la médaille seulement ?
6. **Après la semaine.** Le jeu de la saison finie ne montre plus que le récapitulatif en
   boucle, et la discussion d'alliance se ferme. Oui ?
7. **Le lien.** On entre dans la saison suivante seulement en cliquant sur le lien (un bouton
   dans le jeu, pas d'e-mail pour l'instant). Oui ?

**À préciser**

8. **Les deux classements, et quand ils se voient.** (1) Celui de votre monde de 500, visible
   pendant toute la saison, comme aujourd'hui ; (2) celui de toute la saison, tous mondes
   ensemble, montré à la fermeture (c'est le podium). Le montrer aussi pendant la saison
   pourra venir plus tard, si vous le voulez. Oui ? Ou vouliez-vous dire un classement qui
   dure de saison en saison ?
9. **Quel classement donne les médailles.** Celui de toute la saison. Oui ?
10. **Alliances et APEX.** Pas de médaille pour eux : une mention sur la planche de chaque
    membre (« 1re alliance de la saison », « 2e à sortir des eaux »). Oui ?
11. **L'apparence.** Tous les joueurs de son monde la voient, sur la carte et sur sa cellule,
    pendant toute la saison suivante ; ensuite elle s'en va, la médaille reste pour toujours.
    Les joueurs des autres mondes ne la voient pas. Elle ne donne aucune force. Oui ?
12. **Le podium APEX.** Les premiers sortis des eaux, comptés par jour d'arrivée, puis
    départagés par la puissance, pour que personne n'ait à veiller la nuit. Oui ?
13. **Ce qui classe les joueurs.** D'abord ceux qui sont sortis des eaux avant la fermeture
    (« Aucune forme aquatique ne gagne »), puis la puissance (cellule et troupes). Oui ?
14. **Le récapitulatif.** Sur la carte de la saison finie ; les « tops » sont : le plus gros
    butin en une attaque, la plus grande bataille, les trois combats qui ont détruit le plus
    de cellules, les trois anéantissements les plus grands (un camp qui perd presque tout),
    la première sortie des eaux, l'espèce qui a détruit le plus de cellules sur toute la
    saison, puis le podium. Visible pour toujours dans le Muséum. Oui ?
15. **Jouer entre amis.** Le lien est proposé dès la fermeture. Un ami qui entre par votre lien
    va dans votre monde s'il y a de la place. Après avoir rejoint une alliance (jour 9), on
    peut une fois par saison s'installer près d'un allié (le chef par défaut), en payant et en
    voyageant, jamais pendant une attaque. Oui ?
16. **Effacer la cellule figée.** C'est un effacement nouveau : l'ADR 0018 (D3) dit que les
    parties, les comptes et le Muséum ne sont jamais effacés par les purges. Voici exactement
    ce qui se passerait :
    - **À la fermeture**, une copie figée de la partie de chaque joueur est faite (sa cellule
      telle qu'elle est à la fermeture, ses rangs, ses choix).
    - **Quand il entre dans la saison suivante**, sa partie de la saison finie est remplacée
      par sa partie neuve (une seule partie par compte). Il ne reste alors de la saison finie
      que la copie figée.
    - **30 jours après la fin de la saison**, la copie figée et sa place dans le monde sont
      effacées, comme les combats. Cela recommence à la fin de chaque saison : la partie de la
      saison suivante sera à son tour figée, puis effacée 30 jours après sa fin.
    - **Un joueur qui ne revient pas** : sa partie reste dans la base et n'avance plus (§9.2) ;
      elle n'est pas effacée. Seules sa copie figée et sa place le sont.
    - **Gardés pour toujours**, et seulement eux : son compte, sa planche du Muséum, sa
      médaille, le podium et le récapitulatif.

    Oui ?

## 13. Mesures

**Mesure de départ** (robots, 30/11/2026, `simulateHuman` de `packages/bots/src/human.ts`,
saison entière de 27 jours, graines 1 à 8, graine du monde 27). « Dix » : 10 connexions de
5 min par jour, 2 attaques par jour ; « trois » : 3 connexions de 5 min, 1 attaque ;
« agressif » : 10 connexions de 5 min, 6 attaques. Deux séries : la place dans l'océan
(`slot`) égale à la graine, puis la place 4 pour toutes les graines. La puissance est
`totalPower`, lue à la fin du jour 27, une minute avant `F` ; le rang est parmi les 500 places
du monde, organismes simulés compris. Le script et la commande pour la rejouer sont dans
`docs/equilibrage/journal.md` (entrée du 30/11/2026), avec chaque partie.

| Profil   | Place   | Zone éclairée | Sortie des eaux | Puissance au jour 27 | Rang au jour 27 |
| -------- | ------- | ------------- | --------------- | -------------------- | --------------- |
| dix      | graine  | jour 18 (8/8) | jour 22 (8/8)   | 38 832 à 48 347      | 3 à 6           |
| trois    | graine  | jour 18 (8/8) | jour 22 (8/8)   | 24 272 à 43 602      | 4 à 41          |
| agressif | graine  | jour 18 (8/8) | jour 22 (8/8)   | 39 882 à 44 172      | 3 à 5           |
| dix      | place 4 | jour 18 (8/8) | jour 22 (8/8)   | 39 877 à 44 607      | 3 à 5           |
| trois    | place 4 | jour 18 (8/8) | jour 22 (8/8)   | 30 845 à 38 267      | 6 à 16          |
| agressif | place 4 | jour 18 (8/8) | jour 22 (8/8)   | 38 735 à 43 705      | 4 à 6           |

Ce que cela dit :

- Tous sortent des eaux le même jour : d'où la règle du jour d'arrivée (partie 7), et la
  règle « sortis des eaux d'abord » (6.2) ne trie que ceux qui ont lâché la course.
- La puissance ne sépare les joueurs que de peu. À place égale (place 4), les robots qui
  viennent dix fois par jour finissent devant ceux qui viennent trois fois (39 877 au moins
  contre 38 267 au plus). Mais quand la place change avec la graine, les écarts se recouvrent :
  un robot « trois » (43 602) passe devant quatre des huit robots « dix ». Entre robots d'un
  même profil, le plus fort a de 11 % à 25 % de puissance de plus que le plus faible, et 80 %
  pour « trois » quand la place change (24 272 à 43 602). La place reçue à l'arrivée pèse donc
  autant que l'assiduité, ce qui est à suivre sur les vrais joueurs (mesure « écart de puissance »
  ci-dessous).
- **Des égalités exactes existent** : à la place 4, deux robots « agressif » finissent tous
  deux à 40 485, et deux autres à 39 882. Les règles de départage (6.2) ne sont donc pas
  théoriques.
- Les organismes simulés les plus ambitieux restent devant : d'où un podium d'humains
  seulement.
- Le profil « absent » sur une saison entière n'existe pas encore : à ajouter (tâche 4).

Une première version de ce tableau, non publiée, donnait d'autres chiffres : la place y
était `graine × 37 modulo 500`, sans que ce soit écrit. Elle est remplacée par celle-ci, qui se
rejoue.

**Intentions écrites en tests** (proposition) :

- à `F`, une partie ne bouge plus, quelle que soit l'heure de la visite ;
- un joueur absent les trois derniers jours est classé comme s'il avait été figé à `F` ;
- le classement ne dépend jamais du hasard, et l'heure d'inscription ne départage que deux
  joueurs à égalité de puissance et de score de cellule ;
- se rapprocher de son alliance coûte environ une heure de production d'un joueur appliqué au
  jour 9 pour la portée la plus longue.

**Mesures en ligne** (règle `C-17`, sans donnée personnelle, sur l'écran du gardien) :

- la clôture : parties à figer, parties figées, minutes pour tout figer, parties mises de côté ;
  ordres refusés `closed` après `F` ;
- la semaine : joueurs revenus chaque jour, ouvertures du podium, messages et signalements de
  la discussion par jour ;
- le passage : part des joueurs de la saison finie entrés dans la suivante, jour par jour ;
  temps entre `F` et l'entrée ; nouveaux venus de la saison suivante ; entrées par le lien d'un
  ami ;
- les médailles : médaillés revenus dans la saison suivante ;
- le récapitulatif : ouvertures, et jusqu'où il est regardé ;
- le classement : écart de puissance entre le 1er et le dernier humain, sorties des eaux par
  jour, lignées sur la terre ferme ;
- le regroupement : déplacements, distance moyenne, attaques subies dans les 24 h avant et
  après.

## 14. Découpage en tâches

Dans l'ordre. Les tâches 1 à 8 doivent être en ligne **avant la fermeture du 20/12/2026** si la
question 3 reçoit « oui » (la saison 2 s'ouvre à `F`) ; sinon la tâche 8 peut attendre la date
choisie. Chaque tâche : une branche, le test d'abord, `pnpm check`, le gardien, une
vérification sur la partie de test en ligne. Toute tâche qui touche l'écran donne des captures
téléphone et ordinateur. Une tâche qui change la forme de l'état sauvegardé tient `B-20` et
`C-16` : la version de l'état monte, un exemple figé de la nouvelle version est ajouté aux
tests, l'ancienne version se relit, et le client d'avant reste compatible (il ignore un champ
qu'il ne connaît pas, ou propose de recharger, sans jamais boucler).

1. **Le moteur et le serveur s'arrêtent à `F`** — `backend-senior`, avec `equilibrage`.
   Fichiers : `packages/core/src/museum.ts` (`seasonEndsAt`), `advance.ts`, `versus.ts`
   (annulation à `F`), `packages/server/src/service.ts`, `war.ts`, `packages/data/src/balance.ts`
   et `schema.ts` (durée de la semaine), l'ADR de la fin de saison. Terminé quand : test du
   moteur, une partie avancée à `F` puis à `F + 1 an` est identique ; test du serveur, un ordre
   après `F` répond `closed` ; une attaque dont le combat tombe après `F` est annulée sans
   perte ; l'heure de `F` de la saison 1 est lue et écrite dans le plan.
2. **Une place par joueur et par saison** — `backend-senior`. Avant les tâches 7 et 8.
   Fichiers : migration nouvelle (`places` à clé `(joueur, saison)`, `prendre_place`,
   `monde_de`, `transferer`), `supabase/tests/acces.sql`. Terminé quand : la section 8 bis
   reste verte (501 appels, le 501e dans un deuxième monde ; une place tenue est sautée ; un
   joueur qui a déjà sa place la retrouve) et `B-14` reste tenue ; test SQL nouveau, un joueur
   qui prend une place dans la saison 2 garde sa ligne de la saison 1, et `monde_de` rend le
   bon monde pour chacune ; `transferer` déplace toutes ses lignes ; le serveur d'avant marche
   encore pendant la mise en ligne (`B-11`, `C-16`).
3. **Figer toutes les parties par lots** — `backend-senior`. Fichiers : migration nouvelle
   (`fins_de_saison`, lot avec `skip locked`, purge), `packages/server/src/play.ts`,
   `community.ts` (la planche n'est plus réécrite après `F`), `supabase/tests/acces.sql`.
   Terminé quand : test SQL, 600 parties sur deux mondes figées par lots, verrouillées par
   identifiant croissant (`B-29`), une ligne illisible mise de côté sans bloquer les autres
   (`B-28`) ; une panne du lot ne fait pas échouer la requête du joueur ; la planche ne change
   plus après `F` ; un joueur absent est figé à `F` ; un exemple figé d'une ligne de
   `fins_de_saison` est relu par `deserializeState`, et le reste à chaque version suivante tant
   que ces lignes sont gardées (`B-20`).
4. **Le robot « absent » sur une saison entière** — `equilibrage`. Fichiers :
   `packages/bots/src/human.ts`, `human.test.ts`, `docs/equilibrage/journal.md`. Terminé
   quand : un profil qui ne vient plus les trois derniers jours est mesuré à côté des trois
   autres (partie 13), avec sa puissance à `F` et son rang.
5. **Le classement de la saison et le podium** — `backend-senior`, avec `equilibrage`.
   Fichiers : `packages/core/src/` (fichier nouveau : classement final, podiums, choix
   réalisés), migration (`podiums`, `medailles`, plafond de lignes par saison),
   `packages/data/src/limits.ts` (chemin `podium` et sa limite, `B-08`). Terminé quand : tests
   du moteur sur les règles de 6.2 et 7 (égalités comprises, aucun hasard) ; podium de deux
   mondes fusionné, podiums des mondes effacés ensuite ; médailles écrites une fois ; une
   clôture n'écrit jamais plus que le plafond par saison (`B-13`) ; tableau de mesure
   avant/après dans `docs/equilibrage/journal.md`.
6. **L'écran de fermeture** — `interface-senior`. Fichiers : `packages/client/src/ui/`
   (`SeasonSheets.tsx`, une page de podium, le mode lecture seule), `src/game/unlock.ts`,
   `packages/data/src/i18n/fr` et `en` (textes nouveaux). Terminé quand : au jour 27, le compte
   à rebours dit l'heure ; après `F`, plus aucun bouton d'action, la cellule figée, la planche,
   les rangs, le podium et ses choix réalisés, « Le podium se compte » tant qu'il n'est pas
   prêt ; un client trop ancien propose de recharger (`C-16`, `F-21`) ; captures.
7. **La discussion pendant la semaine** — `backend-senior`, puis `interface-senior`. Attend la
   tâche 2. Fichiers : `packages/server/src/chat.ts`, `router.ts`, migration (`ecrire_message`,
   `lire_messages` lisent le monde de la saison visée), `ChatPanel.tsx`. Terminé quand : test
   serveur, on écrit dans la discussion de sa saison finie jusqu'à `F + 7 jours`, plus après ;
   la limite par minute, la limite de débit et les signalements marchent comme en saison ; un
   joueur entré dans la saison suivante parle encore à son ancienne alliance pendant la
   semaine.
8. **Le lien et la saison suivante** — `backend-senior`, puis `interface-senior`. Attend la
   tâche 2. Fichiers : `packages/server/src/season.ts`, `service.ts`, `repositories.ts`,
   migration (ligne de la saison suivante), le bouton « Entrer dans la saison II », l'onglet de
   la saison finie. Terminé quand : test serveur, une partie de la saison finie n'avance plus
   et se lit ; entrer crée une partie neuve dans le monde ouvert de la saison suivante ; la
   saison finie reste lisible pendant la semaine ; un nouveau venu entre directement dans la
   saison ouverte.
9. **Médailles et apparence** — `interface-senior`, avec `backend-senior` (médaille gardée dans
   la partie neuve, champ de vitrine). Peut venir **pendant la semaine** : l'apparence ne se
   voit que dans la saison suivante, mais doit être en ligne avant que les médaillés y entrent
   (le même jour si la question 3 reçoit « oui » : à défaut, elle apparaît à leur visite
   suivante). Fichiers : `packages/core/src/player.ts` (forme de l'état), `vitrine.ts`,
   `packages/client/src/cell/draw.ts`, `OceanCanvas.tsx`, `plate.ts`, `theme/tokens.css`,
   `docs/identite/charte.md` et `jetons.json`. Terminé quand : la version de l'état monte, un
   exemple figé est ajouté, une partie de la version d'avant se relit sans médaille, le client
   d'avant affiche sans erreur une vitrine qui porte `medal` (`B-20`, `C-16`) ; test de la
   vitrine (le champ `medal` sort, rien d'autre de neuf, `B-18`) ; captures avant/après d'une
   cellule et de la carte, niveaux lisibles ; aucun chiffre du jeu ne change.
10. **Le récapitulatif des temps forts** — `backend-senior` (calcul, table `temps_forts`), puis
    `interface-senior` (la boucle sur la carte). Doit être en ligne **avant `F` + 7 jours**
    (27/12/2026 pour la saison 1), et calculé avant l'effacement des combats (`F` + 30 jours).
    Terminé quand : test SQL ou serveur sur des combats d'exemple (chaque top, une
    destruction, un anéantissement) ; dix lignes au plus par saison ; la boucle respecte
    « Réduire les animations » ; captures.
11. **Ce qui suit le compte, ce qui s'efface** — `backend-senior`. Avec R-106 et R-12 : les
    tables nouvelles suivent `transferer`, ont leur purge ou leur plafond (partie 11), et sont
    couvertes par le test de suppression du compte. Après la réponse à la question 16 ; avant
    `F` + 30 jours.
12. **Jouer entre amis** — `equilibrage` (règle et chiffres), `backend-senior` (ordre nouveau,
    position gardée dans la partie, lien d'ami), `interface-senior` (choisir l'allié et la
    case). Après le 20/12, avant le jour 9 de la saison 2. Terminé quand : test du moteur (une
    fois par saison, refus pendant une attaque, case libre, portée) ; la version de l'état
    monte, un exemple figé est ajouté, l'ancienne version se relit sans position propre, le
    client d'avant reste compatible (`B-20`, `C-16`) ; mesure des robots avant/après dans le
    journal d'équilibrage ; captures.

Chaque tâche ajoute sa mesure (partie 13) à l'écran du gardien.

## 15. Risques

- **Le délai.** Vingt jours pour huit tâches avant le 20/12. Si elles ne sont pas toutes en
  ligne, la saison continuera comme aujourd'hui (ADR 0023). Repli proposé, dans cet ordre : la
  tâche 1 seule suffit pour que rien ne bouge après `F` ; sans la tâche 8, la saison 2 ouvre
  plus tard, et l'écran de fermeture dit quand.
- **L'heure de `F`.** Elle dépend de l'heure où la première migration a tourné ; si elle tombe
  la nuit, la fermeture aussi. La changer reviendrait à allonger ou raccourcir la saison 1 :
  c'est la question 1, posée au propriétaire, pas une décision à prendre sans lui.
- **Une partie figée trop tard.** Si la clôture par lots s'arrête, le podium n'est pas compté.
  Le filet (appel planifié) et la mesure « parties à figer » le montrent ; un joueur absent
  reste classé avec ce qu'il aurait eu à `F`.
- **Les clients anciens.** Un joueur resté sur une ancienne version verrait encore des boutons
  et recevrait `closed`. La version qui sait fermer doit être en ligne quelques jours avant
  `F`, et un client qui ne comprend pas la réponse doit proposer de recharger, jamais boucler.
- **Changer la clé de `places`.** C'est la table qui tient la limite de 500 par monde : la
  section 8 bis de `supabase/tests/acces.sql` doit rester verte, compteur compris.
- **Plusieurs comptes pour une médaille.** Un joueur pourrait nourrir son compte principal avec
  d'autres comptes (pillages arrangés). Les garde-fous entre humains existent déjà (écart de
  puissance, trois attaques par jour contre une même cible, la moitié de la réserve par semaine
  au plus) ; la mesure de l'écart de puissance et des pillages par paire de joueurs le
  surveillera.
- **Un médaillé devenu une cible.** Il repart de zéro dans la saison suivante, avec une
  apparence que tous voient. La protection des débutants (pas d'attaque entre humains avant le
  palier 6) le couvre au début ; à surveiller.
- **La lecture de « server ».** Le propriétaire emploie « server » pour la saison et pour
  « classement du server » : les questions 3, 8 et 9 peuvent changer la conception des
  classements. Rien n'est construit avant ses réponses.
- **Se rapprocher de son alliance** change le jeu (les renforts portent à 25 cases) : c'est une
  mécanique nouvelle, réglée et mesurée par `equilibrage` avant de sortir, après la saison 1.
- **Effacer des données.** Rien de la partie 11 n'est effacé sans la réponse à la question 16.
