# ADR 0240 — Le bouclier de nuit dure 8 h 30

Date : 2026-12-27 · État : acceptée pour la durée et pour la borne du grand pilleur (décisions du propriétaire, citées entre guillemets) ; proposée pour ce qui est marqué « choix de Claude, à confirmer ».
Branche `nuit-plus-longue`, posée sur `main` (28bbac63).

Change en partie l'ADR 0080 (décision 4, le bouclier de nuit seulement). Change en partie l'ADR 0145 (les bornes du grand pilleur et du récolteur dans les huit mondes). Change en partie l'ADR 0200 (la sortie au jour 25 au plus tard dans les sept autres mondes) et l'ADR 0142 (les dates du grand pilleur, jugées dans chaque monde).

Changé en partie par l'ADR 0247 (28/12/2026) : le grand pilleur peut sortir des eaux au jour 26 dans un monde sur huit au plus, même s'il a tout fini au jour 24.

Changé en partie par l'ADR 0236 (29/12/2026) : le récolteur a tout au rang 20 au jour 25 au plus tôt au milieu des huit mondes, et plus dans chacun ; il finit toujours après le grand pilleur, avec
la même exception.

Fichier de la barrière touché (C-02) : `docs/regles/dette.json`, à la baisse seulement. Aucun format de sauvegarde changé, aucune migration, aucune
dépendance. Une seule borne de contrôle change, avec l'accord du propriétaire : voir « La borne du grand pilleur ».

## Ce que le propriétaire a décidé

Le 27/12/2026 au soir, mot pour mot :

> « Mettons un shield de nuit a 8h30. Vaut mieux plus que pas assez »

Le 08/12/2026, il avait demandé de « baisser les deux très faiblement », la nuit et les pertes de la défense (ADR 0080, décision 4). La nuit était passée de 8 heures à
7 h 30. Elle passe maintenant à 8 h 30, plus que les 8 heures d'origine. Il n'a parlé que de la nuit : **les pertes de la défense restent à 15,5 %**.

## Décision

1. `rivals.night.hours` : 7,5 → **8,5** (`packages/data/src/rivals.ts`). Un seul chiffre ; le moteur, le serveur et le site le lisent tous là.
2. Le reste du bouclier ne change pas : l'heure se choisit une fois par 24 heures, attaquer fait perdre la nuit en cours, et la suivante revient.
3. L'écran Défense, le tuto « Régler sa nuit » et la FAQ écrivent « 8 h 30 » en français comme en anglais. Une note de nouveautés l'annonce sans chiffre (choix de Claude, à
   confirmer). Tant que l'heure n'est pas choisie, l'écran Défense et la FAQ le disent ; le bouton s'appelle « Régler ma nuit » (choix de Claude, à confirmer).

## Le jour de la mise en ligne

La fin d'une nuit se calcule, elle n'est pas gardée dans la partie. Donc :

- **Une nuit en cours** gagne une heure tout de suite.
- **Une nuit déjà perdue** parce que le joueur a attaqué reste perdue jusqu'à la fin qu'elle avait alors ; seule l'heure ajoutée le protège, cette nuit-là.
- **Une attaque déjà annoncée** qui tombe dans l'heure ajoutée fait demi-tour, avec la raison « nuit » dans le rapport. Une notification déjà prévue pour elle peut encore partir, une
  fois. Pour un joueur absent, les alertes suivantes, écrites d'avance elles aussi (trois attaques au plus en tout), peuvent partir trop tôt ou après l'attaque ; elles redeviennent
  justes à sa visite suivante.
- **Un site resté ouvert** écrit encore « 7 h 30 », et se dit exposé pendant la dernière heure de la nuit, jusqu'à son rechargement. Il peut même y montrer une attaque qui n'aura pas
  lieu : le serveur, qui connaît la nouvelle durée, la corrige à la visite ou à l'ordre suivant. S'il attaque pendant cette heure, son écran ne l'avertit pas que l'attaque
  met fin à sa protection : il perd le reste de sa nuit, et la prochaine attaque contre lui, si elle était prévue plus tard, est avancée à 5 à 11 heures après la sienne.
  « Recharger » ne lui est pas proposé, puisque la partie garde le même format.

## Une nuit perdue ne se rachète pas

La relecture de cette branche a trouvé une faille déjà en ligne. Le jeu reconnaissait une nuit perdue à sa fin recalculée : qui attaquait pendant sa nuit, puis choisissait une heure
plus tardive, était de nouveau à l'abri dès cette heure. C'était contraire à la règle : qui attaque pendant sa nuit la perd, et la suivante revient.

Le 28/12/2026, la session qui coordonne l'a dit au propriétaire, mot pour mot :

> « Un relecteur pense avoir trouvé une faille qui existe déjà en ligne : un joueur pourrait attaquer pendant sa nuit protégée, puis changer l'heure de sa nuit pour être de nouveau à l'abri. »

Sa réponse, mot pour mot :

> « Ok, corrige aussi la faille de la nuit si elle est confirmée »

Une contre-vérification l'a confirmée. **La nuit perdue le reste maintenant jusqu'à la fin qu'elle avait au moment de l'attaque**, même si l'heure ou la durée change ensuite. Ce qui est
réglé au-delà protège : une nuit neuve qui commence avant cette fin protège à partir d'elle, au lieu d'être perdue en entier. Rien d'autre ne change, ni la partie gardée, ni l'heure
qui se choisit une fois par 24 heures.

Trois essais le gardent (`packages/core/src/protection.test.ts`). Les huit mondes restent verts : les robots règlent leur nuit une seule fois.

## Ce que les robots disent

Les mêmes mondes avec 7 h 30 et 8 h 30, sur 28bbac63 (journal d'équilibrage, 28/12/2026) :

- le pilleur garde son avance sur le récolteur : 145 % puis 146 % en médiane, pour plus de 125 % exigés ; le monde 33 descend de 130 à 124 %, le monde du test monte de 125 à 129 % ;
- rangs et puissances ne bougent presque pas : 3 % de puissance au plus, en plus ou en moins, dans les cinq rythmes.

**Avec les bornes d'avant, deux contrôles de `pnpm test:mondes` étaient rouges, tous deux à cause du grand pilleur du monde 33** (graine 3, place 12) :

- il a tout au rang 20 au **jour 25**, pour 24 au plus. Il sort des eaux au **jour 26**, pour 25 au plus : cette seconde borne n'était pas atteinte par l'essai, arrêté avant ;
- le récolteur de ce monde finit le même jour, le 25, alors qu'il devait finir après lui.

Sur 40 mondes, le grand pilleur finit après le jour 24 dans trois mondes, au lieu d'un, toujours au jour 25 ; en moyenne, 0,2 jour plus tard. Les
compensations essayées dérèglent un autre joueur (journal) : aucun autre chiffre du jeu n'a été réglé.

**Limite de cette mesure** (levée le 28/12/2026, voir « La mesure refaite ») : le robot règle sa nuit à 23 h UTC, alors que ses journées commencent à 15 h UTC. À son heure, il est protégé de 15 h à 23 h 30 et dort de 23 h à 7 h : la nuit
de 8 h 30 ne couvre que 30 minutes de son sommeil, celle de 7 h 30 n'en couvrait aucune. Ce défaut date du 24/11/2026. Ces chiffres comparent donc deux durées de protection placées
l'après-midi et le soir ; ils ne disent pas ce que gagne un joueur protégé pendant son sommeil. Le robot se corrige dans un changement à part, avec toutes les saisons remesurées ; la
borne ci-dessous sera alors revue, et resserrée si le jour 25 ne sert plus.

## La mesure refaite, avec un robot protégé quand il dort

Le 28/12/2026, sur la branche `nuit-des-robots`, le robot se met à l'abri à 23 h de son heure (`packages/bots/src/human.ts`), gardé par l'essai « la nuit du robot couvre son sommeil ».
Aucune règle, aucune borne et aucun chiffre du jeu ne changent. Les chiffres plus haut et plus bas restent ceux de l'ancien robot ; les nouveaux sont au journal d'équilibrage, même jour.

- **Presque rien ne bouge** : sur 80 mondes, le grand pilleur a tout au rang 20 0,06 jour plus tôt (erreur type 0,09), avec une médiane au jour 23 avant comme après ; sur 40 mondes, 0,15 jour
  plus tôt (0,14). Le plus gros écart est celui du joueur à quatre visites, qui perd 3 % de puissance sur 40 mondes (erreur type 1) et 2 % sur 80 (0,6). Le grand pilleur garde 146 % de la
  puissance du récolteur, en médiane des huit mondes.
- **Les 33 contrôles de `pnpm test:mondes` sont verts, et le jour 25 ne sert plus à aucun des huit mondes.** Le monde 33 finit au jour 23 et sort au jour 24. Les contrôles d'avant cet ADR
  (jour 24, sortie au jour 25, récolteur strictement après) sont verts eux aussi.
- **Le jour 25 existe toujours ailleurs** : 3 mondes sur 80 (4 avec l'ancien robot). Cinq sur 80 sortent des eaux au jour 26, dont deux après avoir fini au jour 24, ce que la borne refusait (permis dans un monde sur huit au plus depuis l'ADR 0247).

**La borne n'est ni resserrée ni élargie ici.** La garder, ou revenir au jour 24, revient au propriétaire : aujourd'hui les deux sont vertes. Si un changement rebattait les huit mondes au
hasard, les contrôles du grand pilleur tomberaient environ deux fois sur cinq avec le jour 24, une fois sur cinq avec cette borne. Le récolteur doit aussi finir au jour 25 au plus tôt, dans
les deux cas, et 3 mondes sur 80 le font finir au jour 24 (aucun avec l'ancien robot). Avec ce contrôle, le risque monte à environ trois fois sur cinq avec le jour 24, deux fois sur cinq
avec cette borne. Les bornes du présent et des quatre visites, communes aux deux choix, ne sont pas comptées.

## La borne du grand pilleur

Le 28/12/2026, la session qui coordonne a posé trois questions au propriétaire. La première, mot pour mot :

> « dans une partie d'essai sur huit, le plus gros attaquant peut-il tout finir au jour 25 au lieu de 24, et donc sortir des eaux au jour 26, le joueur qui ne fait que récolter pouvant finir le même jour que lui ? »

Sa réponse aux trois, mot pour mot :

> « Oui aux trois, mets en ligne quand c'est prêt »

C'est la règle que le joueur présent a déjà (ADR 0145, complément « le monde 88 », « D »). **Ce qui change, et rien de plus**, dans les huit mondes de `pnpm test:mondes` :

- **Le grand pilleur a tout au rang 20 au jour 24 au plus tard dans sept mondes sur huit au moins ; un monde au plus peut finir au jour 25 ; jamais après le jour 25.** Le
  plancher, le jour 21, ne change pas.
- **Dans ce monde-là seulement**, il peut sortir des eaux au jour 26, et le récolteur peut finir le même jour que lui. (Changé par l'ADR 0247 pour la sortie : un monde sur huit au plus au jour 26,
  qu'il ait fini au jour 24 ou 25.)
- **Dans tous les autres**, il sort au jour 25 au plus tard (sortie changée par l'ADR 0247) et le récolteur finit après lui. Partout, le récolteur finit au jour 25 au plus tôt et le pilleur sort parmi les dix
  premiers.

Deux contrôles : `packages/bots/mondes/saison.ts` (chaque monde : jours 21 à 25, et la sortie qui en dépendait, jugée à part depuis l'ADR 0247) et `packages/bots/mondes/equilibre.test.ts` (les huit ensemble : au plus
un au jour 25, et le récolteur). Les médianes de l'ADR 0219 gardent leurs limites, et `packages/bots/src/human.test.ts` ne change pas.

**Avec cette borne, les 33 contrôles de `pnpm test:mondes` sont verts.** Seul le monde 33 s'en sert.

**Contre-épreuve**, par des essais jetables sur des dates falsifiées : un contrôle échoue si le grand pilleur finit au jour 26 ou jamais, si deux mondes finissent au jour 25, s'il
sort au jour 26 après avoir fini au jour 24 (permis dans un monde depuis l'ADR 0247), ou au jour 27 après avoir fini au jour 25, et si le récolteur finit avant le jour 25.

**Ce qui reste fragile** : sur 40 mondes, trois finissent au jour 25, et quatre des huit sont au jour 24. Un prochain changement peut en mettre deux au jour 25 parmi les huit.
Sur ces 40 mondes, quatre sortent des eaux après le jour 25, pour trois qui finissent au jour 25 : un au moins finit au jour 24 au plus tard et sort pourtant après le jour 25, ce que
la borne refuse. Aucun des huit n'est dans ce cas aujourd'hui ; un prochain changement peut en mettre un. Dans les deux cas, le contrôle sera rouge, et la question reviendra au
propriétaire. (C'est arrivé avec les dix quêtes : depuis l'ADR 0247, un monde sur huit au plus peut sortir au jour 26, même fini au jour 24 ; deux mondes, ou le jour 27, restent rouges.)
