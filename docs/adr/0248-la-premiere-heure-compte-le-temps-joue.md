# ADR 0248 — La première heure compte le temps joué

Date : 2026-12-28 · État : acceptée (accord du propriétaire du 28/12/2026) ; les points marqués « choix de
Claude » sont à confirmer. Changée en partie par l'ADR 0236 (29/12/2026) : la récolte automatique garde 6 points, et non plus 3.
Branche `heure-de-jeu-reel`, partie de `energie-premiere-heure`. **Change les points 3, 4 et 5 de l'ADR 0246,
sa partie sur la sauvegarde et ses mesures d'usage** ; le reste de l'ADR 0246 tient.

## Contexte

L'ADR 0246 compte l'heure depuis la naissance de la partie. Un joueur qui crée sa partie, joue 3 minutes et revient
2 heures plus tard l'a perdue. Question posée au propriétaire, mot pour mot :

> « Es-tu d'accord pour une heure de jeu réel, à utiliser dans les 24 premières heures, ajoutée juste après la mise
> en ligne de l'énergie ? »

Sa réponse, le 28/12/2026 : « D'accord ! ».

**On lui avait annoncé 57 minutes restantes après 3 minutes de jeu ; la règle en laisse 55.** Le serveur ne voit pas quelqu'un
qui regarde l'écran, il voit des visites et des ordres. Le dernier signe d'une visite peut être suivi de deux minutes de
lecture, et rien ne distingue lire de partir. Ces deux minutes sont comptées à chaque départ. L'autre choix, compter
seulement jusqu'au dernier signe, retirerait l'énergie sans fin à qui lit deux minutes entre deux gestes.

## Décision

1. **L'heure ne compte que le temps joué.** Chaque signe de vie ouvre une fenêtre de deux minutes ; le signe suivant rend ce qui
   en reste et en ouvre une neuve. Entre deux signes, le joueur dépense le temps passé, deux minutes au plus.
   Si le réseau coupe au départ, la visite ou l'ordre redit page cachée est un signe de plus, et coûte lui aussi deux minutes au plus.
   Accepté : c'est rare, et le reste de l'heure est gardé.
2. **Un signe de vie est une visite ou un ordre, accepté ou refusé**, à l'heure du serveur. Un ordre rejoué n'en est pas un, un combat
   réglé pendant l'absence non plus. Un message de discussion n'en est pas un, même s'il fait avancer une quête.
   La page restée ouverte refait une visite à minuit et après une telle quête (ADR 0247) : c'est un signe, deux minutes au plus.
3. **Elle se termine à 60 minutes jouées, ou 24 heures après la naissance.** Ce qui reste est alors perdu.
4. **L'énergie est pleine à la fin de chaque fenêtre** (choix de Claude), et plus seulement à la fin de l'heure. Le joueur parti revient
   avec de quoi jouer.
5. _(Changé par l'ADR 0236 : la récolte automatique garde 6 points, en pause comme après l'heure, et repart seule.)_ **En pause, l'énergie reprend son rythme ordinaire**, et la récolte automatique garde 3 points (choix de Claude). Sans cette réserve,
   elle viderait la jauge pendant l'absence, et l'écran refuserait la sortie que le serveur accepterait.
6. **À l'écran, aucun compte à rebours** (choix de Claude) : le chiffre serait approché et presserait le joueur. Le « ? » de l'énergie dit que
   le temps s'arrête quand on part, et le délai de 24 heures.

Les chiffres sont dans `packages/data` : `energy.firstRefillPauseSeconds` (120) et `energy.firstRefillWithinSeconds` (86 400). Le schéma
refuse une fenêtre plus longue que l'heure, ou une heure plus longue que le délai.

## Dans la partie

`firstHour: { leftMs, endsBy } | null` : ce qui reste après la fenêtre en cours, et l'instant où tout est perdu. `energyAt` dans le futur
dit toujours la fin de la fenêtre. Le champ ne s'écrit plus une fois l'heure finie.

- `openWindow` (`packages/core/src/energy.ts`) calcule chaque fenêtre. Trois fonctions l'appellent : `bornEnergy` à la naissance,
  `hourFromFormer` à la lecture d'une partie 46 ou 47, et `playerSeen` à chaque signe de vie. `applyOrder` et `stampPresence` passent par `playerSeen`.
  Deux signes au même instant ne coûtent rien.
- `advance` ne sait rien de la présence. La fin d'une fenêtre est un instant daté, comme avant.
- _(Changé par l'ADR 0236 : `relaunched` n'existe plus, `sortieSlots` suit la partie elle-même.)_ `energyAt` et `relaunched` prévoient l'énergie d'un instant futur en comptant la fin de la fenêtre. Sans cela, avec des fenêtres de deux
  minutes et des trajets de trois, l'écran se tromperait de place libre à chaque récolte.

**Sauvegarde 48** (`packages/core/src/save-version.ts`, seul endroit où le numéro s'écrit, avec l'exemple figé
`saves-premiere-heure.fixture.ts`). Une partie 46, ou 47 (celle des dix quêtes, ADR 0247), dans sa première heure garde son reste, jusqu'à 24 heures après sa naissance :
`energyAt` disait encore quand elle est née. Une partie dont l'heure est déjà finie n'a rien de plus, car rien ne dit sa naissance.

**Site resté ouvert** : il reçoit une partie plus récente que lui et propose de recharger. **Retour arrière** : l'ancien
moteur refuse ces parties ; on répare en avant, comme pour l'ADR 0241.

## Abus

- Ne rien envoyer pour figer l'heure ne sert à rien : l'énergie ne sert qu'à envoyer des ordres, et chaque ordre est un signe.
- Un signe isolé coûte deux minutes : au plus 30 fenêtres en 24 heures. D'après les règles, à chaque fenêtre, jusqu'à
  9 points envoyés à la main, puis 9 par la récolte automatique pendant l'absence (7 de la jauge pleine, 2 regagnés). Cela fait environ
  540 points au plus, contre 82 au rythme ordinaire, et environ 220 pour dix visites brèves. Les trois sorties, le repos des lieux et la place en réserve les freinent :
  mesuré sur huit mondes, 285 points pour trente visites brèves et 178 pour dix, contre 151 pour dix visites de 15 minutes. Aucun effet
  visible sur la puissance finale (0,4 % ± 1,2 et 0,8 % ± 1,0), et le pilleur reste plus puissant que le récolteur dans les huit mondes.
  Un pilleur à dix visites brèves y perd un peu : −1,0 % ± 0,3 sur 48 autres mondes, en restant devant le récolteur dans tous.
  À dix visites brèves, le récolteur finit au jour 23 dans un monde, avant le grand pilleur ordinaire, avec ou sans cette règle, en restant moins puissant.
- **Variante écartée, « signe »** : ne remplir la jauge qu'au signe suivant ramènerait ces 285 points à 204, sans effet visible
  sur les quatre rythmes étalés, les seuls essayés.
- L'heure et les champs envoyés par l'appareil ne sont jamais lus par la règle ; `retour`, envoyé par la visite, ne sert qu'à la mesure `hourBack`.
- La partie ne se lit ni ne s'écrit plus souvent : chaque visite et chaque ordre l'écrivait déjà. Seul ajout : un appel `noter_gestes` après la
  réponse, par retour compté (29 au plus par partie), puis un à la fin de l'heure.

## Mesures d'usage (C-17)

`packages/server/src/firstHourMeasure.ts` :

- `hourRefill` : une sortie a rempli l'énergie, tant qu'il reste de l'heure ;
- `hourBack` : une ouverture ou un retour de la page, plus de cinq minutes après le dernier signe, avec du temps restant. Compte des retours, pas des
  joueurs : au plus 29 par partie. C'est elle qui dit si la décision sert ;
- `hourUsed` : l'heure est jouée en entier ;
- `hourLost` : les 24 heures sont passées avant, vu à son retour.

`hourStayed` et `hourLater` ne s'écrivent plus : elles se compteraient à chaque fenêtre. Leurs noms restent lisibles chez le gardien.

`hourUsed` s'écrit à la première visite, au premier ordre ou au premier message qui écrit la partie, venu après la fin de l'heure ; `hourLost`, au
premier signe. Les parties qui n'ont ni l'une ni l'autre sont donc
celles dont l'heure court encore et celles dont le joueur n'a plus donné signe après elle, même s'il était revenu pendant. Aucune mesure ne
compte à part ceux qui ne reviennent jamais. `arrivees` compte chaque joueur une seule fois, pas une fois par saison : ne pas en soustraire
ces mesures d'une saison à l'autre. Une heure finie par un combat entre joueurs, réglé
avant la visite, n'est pas comptée.

## Essais réécrits

Aucun contrôle n'est relâché. Trois essais de l'ADR 0246 étaient faux par nature, puisque les visites comptent maintenant :

- « des visites ou une seule après l'absence : la même partie » devient « les mêmes visites, reçues à la même heure, donnent la même partie » ;
- « compte une seule fois qui est encore là à la fin » devient « chaque mesure d'heure compte une fois » ;
- « d'un bond ou par petits pas, c'est pareil » garde sa règle entre deux signes, récolte automatique et absences comprises. Un second essai fait de
  même une fois l'heure finie.

Les essais qui disaient « heure finie » en posant `energyAt` posent aussi `firstHour: null`. `budget.test.ts` ne ferme l'heure que dans l'essai qui
compte les événements de naissance : la fenêtre de deux minutes les couperait en deux. L'essai du robot passe dans
`packages/bots/src/first-hour.test.ts`, avec les mêmes contrôles.

## Un défaut plus ancien, corrigé pour tous

Au retour d'une récolte, la récolte automatique lisait une énergie pas à jour. Le serveur calcule une absence d'un seul bond, l'écran par petits
pas : ils pouvaient donner deux nombres de récoltes, alors que les ADR 0099 et 0246 promettent la même partie. C'était déjà vrai hors de la
première heure ; les pauses l'amenaient dedans. `tripBack` (`packages/core/src/advance.ts`) met maintenant l'énergie à jour avant le nouveau
départ, et rien d'autre : il n'oublie aucun lieu, donc aucune rancune d'un rival pillé, qui se lit encore 24 heures après la réouverture de sa place.

L'effet pour un absent est petit, mesuré par la relecture sur des parties fabriquées parties avec 10 points : aucune récolte de plus dans la
goutte ; vers le gisement le plus proche, 0,03 en moyenne et 1 au plus en 8 h 30 ; vers un gisement à 30 cases ou plus, 0,3 en moyenne en
8 heures, et 0,8 à 60 cases ou plus ; 5 au plus dans le pire cas construit (un gisement à plus de 100 cases, seule ressource qui manque).
Qui vient attaquer ne change pas.

**Avec la rancune gardée (ADR 0249)** : un groupe qui rentre d'un pillage pendant une pause laisse la même rancune qu'à un autre moment, deux heures de
repos de la place puis 24 heures, même quand la première heure finit entre-temps. D'un bond ou par petits pas, la partie est la même.

## Mesures

Les tableaux avant et après sont dans `docs/equilibrage/journal.md`. Mesurée avant la fusion
avec les dix quêtes, la condition du propriétaire, le gros pilleur « globalement plus puissant », tient : il gagne 92 duels sur 96 contre le présent
(93 avant), et finit plus puissant que le récolteur dans les huit mondes. Après la fusion, `tournoi-mondes.test.ts` le confirme sur quatre mondes.

**Remesuré après la fusion avec les dix quêtes (ADR 0247)**, avant la rancune gardée (ADR 0249) :

- le retour deux heures plus tard rend bien le reste de l'heure (55 minutes après 3 minutes de jeu), et la première heure d'une traite ne change pas ;
- `pnpm test:mondes` passe, 34 essais sur 34 ;
- à la fin de la saison, aucun écart démontré pour qui naît au jour 9 ou 18 ;
- **deux contrôles échouent dans `pnpm check`**, sur trois graines (`deplacements.test.ts`) et sur un seul monde (`tournoi.test.ts`). Sur 24 groupes
  et 24 mondes fixés d'avance, aucune baisse du prix de la traversée ni dérive des lignées n'est démontrée ; une baisse de 0,36 h au plus en
  zone 1 reste possible. Le prix d'une case ne bouge pas. Changer ces essais demande l'accord du propriétaire : ils sont laissés tels quels.

Le robot au rythme humain (`packages/bots/src/human.ts`) pose maintenant une présence au début et à la fin de chaque connexion, comme un vrai
appareil. Ceux de `simulate.ts` et de `first-session.ts` n'en posent pas : ils jouent sans partir, et leurs ordres acceptés sont leurs signes,
sauf le profil « absent », dont l'écart est de quelques secondes par visite.

Celui de dix connexions joue 15 minutes à chaque visite du premier jour : son heure couvre environ quatre visites au lieu
d'une. Le propriétaire a accepté « environ 8 débutants sur 10 » pour le défi du premier jour, d'après 20 sur 24 mesurés. Sur 240 débutants, c'est
plutôt 7 sur 10 (70 % ± 3), avec ou sans ce chantier : le premier chiffre était un bon tirage.

## Ce qu'on vérifie

- `packages/core/src/energy.test.ts` et `save-first-hour.test.ts` : la règle, le hasard des signes, la réserve, la relecture des parties 46 et 47.
- `packages/core/src/quests-first-hour.test.ts` et `packages/server/src/chatQuest.test.ts` : les quêtes du jour pendant une pause, un message qui n'est pas un signe.
- `packages/server/src/firstHour.test.ts` et `sorties.test.ts` : ordre rejoué, deux appareils, retour sans visite, combat pendant l'absence.
- `packages/client/src/game/firstHour.test.ts` et `journal.test.ts` : page cachée puis revenue, « Refaire » au retour.
- `packages/bots/src/first-hour.test.ts` : l'heure des robots, d'une traite et en courtes visites.
- `scripts/essais/energie-premiere-heure.cjs` : la jauge, la pause et le retour, l'aide, les nouveautés et le gardien, en français et en anglais.
