# ADR 0291 — Décision du propriétaire : une ligne annonce les héros rares à tout l'océan

Date : 2027-01-02 · État : décidé par le propriétaire (02/01/2027) ; ce qui n'est pas entre guillemets
est de Claude, et reste à lui confirmer. Change en partie l'ADR 0166 (dans cette ligne, un héros que l'on n'a pas
encore se montre net, sans silhouette ni cadenas) et étend l'ADR 0168 (le héros d'un autre joueur, net dans un
rapport de combat, l'est aussi ici). Complète l'ADR 0015 (ce qui voyage avec la foule du monde), l'ADR 0153 (ce que la remise à zéro
efface) et l'ADR 0239 (le moment calme sert à une seconde chose). Ajoute à la liste de B-18.

## Contexte

Le propriétaire, le 02/01/2027, mot pour mot :

> « On peut faire une annonce en bandeau qui passe pour le déblocage d'un légendaire et d'un mythique. »

Claude a proposé d'annoncer tous les Mythiques, et seulement le premier Légendaire de chaque joueur, parce qu'un
Légendaire est garanti tous les 50 coffres, et a prévenu que l'annonce dit aussi aux rivaux quel héros on a.
Il a répondu :

> « 1 oui on peut faire l'annonce du premier légendaire débloqué qui passe devant l'écran de tous le server »

Le même jour, après avoir vu les premières images, il a demandé trois retouches :

> « Faut mettre le nom du joueur qui l'a débloqué »

> « On peut le montrer en tout petit aussi »

> « Comme tu l'as fait dans le screen quand don débloque le héros »

Lecture de Claude, pas ses mots : « le » est l'animal débloqué, et « le screen » est la première image montrée, sur la
Cellule au téléphone, où un petit médaillon rond à fond clair, cerclé de la couleur de la rareté, montre l'animal net.

## Décision

1. **Ce qui s'annonce.** Un Mythique chaque fois qu'il devient à un joueur ; un Légendaire seulement si le joueur n'en avait
   aucun dans la saison. La règle est `heroesToAnnounce(avant, après)` (`core/src/hero-news.ts`), pure : elle compare les
   héros possédés. La version de sauvegarde ne change pas. Les héros repartent à zéro à chaque saison, donc
   « le premier » aussi.
2. **C'est le serveur qui constate.** Il compare l'état d'avant et d'après chaque écriture, quel que soit l'ordre : un coffre, des
   essences, un combat réglé chez l'attaquant, le défenseur ou un renfort. Un client ne peut rien
   déclarer. Un ordre rejoué rend l'ancienne réponse et n'annonce rien ; la clé (joueur, saison, héros) empêche un double.
3. **L'annonce ne coûte rien à l'ordre.** Elle s'écrit après la réponse. Une panne se journalise sans nom ni identifiant, et
   l'ordre du joueur reste bon.
4. **Ce qui sort, et rien d'autre** : le nom du joueur, le héros, l'heure. Ni compte, ni place, ni
   coordonnées, ni niveau, ni étoiles. Le nom est celui qu'il a choisi, sinon celui de son espèce (ADR 0228) ; derrière un nom
   choisi, l'espèce ne se dit pas. Il est lu au moment de montrer : un nom changé, retiré ou signalé suit les
   règles de partout, et l'espèce revient. Dans la phrase, il est plus gras que le reste, et droit. Un compte supprimé emporte ses annonces. Les Spécimens n'ont pas de compte, donc pas d'annonce.
5. **Par où ça passe.** Avec la foule du monde, que le serveur relit déjà une fois par minute et par monde actif. Une petite lecture
   de plus à ce moment-là, jamais par joueur ni par ordre ; aucune interrogation nouvelle chez le joueur.
   Une annonce vit dix minutes (`HERO_NEWS`, `data/src/hero-news.ts`), 50 au plus par lecture ; chaque écriture
   efface au passage jusqu'à 100 annonces périmées.
6. **À l'écran.** Une bande fine, juste sous la barre des ressources, derrière la languette de l'ambre. Elle entre par la droite,
   s'arrête environ cinq secondes, la phrase entière à l'écran, puis sort par la gauche : sept secondes en tout
   (`--dur-crossing`). Une phrase trop longue passe sur deux lignes, rien n'est coupé. La bande couvre un instant le haut de la
   plaque ou de la carte. Elle ne prend pas le toucher, ne décale rien, ne fait aucun bruit. Trois lignes à la suite au plus,
   puis une seule qui compte les autres.
   Elle prend toute la largeur, sauf là où un bouton fixe serait dessous : sur la Carte et l'Alliance, elle s'arrête avant la
   colonne de droite (48 points de bouton) ; là où la page a des rubriques (Évoluer, Récits, Saison), elle passe sous leur
   rangée ; sur un écran large, elle reste entre les deux bandeaux.
7. **Le moment calme** est celui de l'ADR 0239. Le code rejoint `game/screenBusy.ts` : `game/calmMoment.ts` n'existe
   plus, parce que ce fichier à part, chargé des deux côtés, faisait dépasser le premier chargement. Une fenêtre qui s'ouvre
   pendant la traversée retire la ligne ; elle repasse au calme suivant, sans être redite au lecteur d'écran.
8. **« Réduire les animations »** : la ligne paraît six secondes, immobile, puis s'en va. Rien ne
   traverse.
9. **L'animal, en tout petit**, dans le même médaillon pour tout le monde, que le lecteur ait ce héros ou non : fond clair,
   cercle de la couleur de la rareté, ni silhouette ni cadenas. Pour se reconnaître à cette taille, il est cadré sur la tête
   et l'avant du corps (`HEAD_SIDE` dit de quel côté est la tête ; un essai l'exige de tout héros rare). Ailleurs, un
   héros que l'on n'a pas garde sa silhouette.
10. **La règle n° 1** : rien avant le palier qui ouvre les héros.
11. **Le premier chargement.** L'écran de fermeture (`ui/ClosedSeason.tsx`), qui ne sert qu'entre deux saisons, se charge à
    la demande (F-15), environ 2 500 octets de moins au départ. Il est préparé quelques secondes après l'ouverture, avec « Ma partie » : il
    est donc déjà là quand la saison finit, même sans connexion.

## Ce que cela ajoute à B-18

Pendant dix minutes, tout joueur du même océan apprend qu'un joueur, par son nom choisi ou celui de son espèce, a débloqué tel héros, et à quelle
heure. C'est la conséquence dite au propriétaire avant sa réponse.

## Exceptions à la charte, voulues par la demande

Barrière : ce changement touche `docs/regles/backend.md` (B-18) et `docs/identite/charte.md` (G-30, G-51, G-55) ; les lieux du flou passent dans `charte-dessin.md`, sans cette ligne.

Un texte qui traverse l'écran n'est pas de ce que G-51 laisse bouger, et sept secondes dépassent G-55 : c'est « qui
passe », mot du propriétaire. La phrase se lit à l'arrêt ; une seule chose bouge, par
`transform`, et une seule fois.

## Conséquences

- Une lecture de plus par minute et par monde actif, pour chaque instance du serveur ; une écriture par héros rare.
- L'annonce arrive avec la foule : jusqu'à une minute après, même la sienne, et au prochain échange avec le serveur. Un
  écran laissé immobile la voit à son échange suivant, ou jamais s'il dépasse dix minutes. C'est le prix de « aucune
  interrogation nouvelle ».
- L'appareil retient les lignes déjà passées : un autre appareil du même joueur les montre aussi.
- Le geste `heroNewsSeen` compte les lignes vues (C-17).

## Écarté

- Le temps réel de Supabase : une connexion ouverte par joueur, pour quelques lignes par jour.
- Une annonce par Légendaire : tous les 50 coffres et par joueur, on ne la lirait plus.
- La garder dans l'état du joueur : la version de sauvegarde monterait pour rien.
- Le coin du haut, à gauche des boutons ronds (première version) : trop discret, et la phrase y passait coupée.
- La silhouette et le cadenas dans la ligne (première version) : le propriétaire veut voir l'animal.

## Contrôle

`core/src/hero-news.test.ts`, `server/src/heroNews.test.ts`, `client/src/game/heroNews.test.ts`,
`client/src/ui/HeroNewsBand.test.ts`, `client/src/game/nameVeil.test.ts`, `client/src/ui/LazyClosedSeason.test.ts`,
`supabase/tests/acces.sql` (champs, nom choisi, retiré, refusé ou absent, mondes séparés, dix minutes, purge, compte
supprimé, droits), `supabase/tests/remise-a-zero.sql`, `pnpm server:try`.
