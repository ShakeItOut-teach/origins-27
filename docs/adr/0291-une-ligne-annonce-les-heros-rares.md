# ADR 0291 — Décision du propriétaire : une ligne annonce les héros rares à tout l'océan

Date : 2027-01-02 · État : décidé par le propriétaire (02/01/2027) ; ce qui n'est pas entre guillemets
est de Claude, et reste à lui confirmer. Change en partie l'ADR 0166 (le héros que l'on n'a pas encore paraît aussi,
en silhouette, dans la ligne) et l'ADR 0168 (le héros d'un autre joueur, net dans un rapport de combat, ne
l'est pas ici). Complète l'ADR 0015 (ce qui voyage avec la foule du monde), l'ADR 0153 (ce que la remise à zéro
efface) et l'ADR 0239 (le moment calme sert à une seconde chose). Ajoute à la liste de B-18.

## Contexte

Le propriétaire, le 02/01/2027, mot pour mot :

> « On peut faire une annonce en bandeau qui passe pour le déblocage d'un légendaire et d'un mythique. »

Claude a proposé d'annoncer tous les Mythiques, et seulement le premier Légendaire de chaque joueur, parce qu'un
Légendaire est garanti tous les 50 coffres, et a prévenu que l'annonce dit aussi aux rivaux quel héros on a.
Il a répondu :

> « 1 oui on peut faire l'annonce du premier légendaire débloqué qui passe devant l'écran de tous le server »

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
4. **Ce qui sort, et rien d'autre** : le nom affiché de l'espèce, le héros, l'heure. Ni compte, ni place, ni
   coordonnées, ni niveau, ni étoiles. Le nom est lu au moment de montrer : un nom changé, retiré ou signalé suit les
   règles de partout. Un compte supprimé emporte ses annonces. Les Spécimens n'ont pas de compte, donc pas d'annonce.
5. **Par où ça passe.** Avec la foule du monde, que le serveur relit déjà une fois par minute et par monde actif. Une petite lecture
   de plus à ce moment-là, jamais par joueur ni par ordre ; aucune interrogation nouvelle chez le joueur.
   Une annonce vit dix minutes (`HERO_NEWS`, `data/src/hero-news.ts`), 50 au plus par lecture ; chaque écriture
   efface au passage jusqu'à 100 annonces périmées.
6. **À l'écran.** Une seule ligne, dans la partie libre de la première rangée du haut, à gauche des boutons ronds. Elle y traverse de
   droite à gauche en dix secondes (`--dur-crossing`) sur le fond de la barre : elle cache un instant le nom de la zone et le
   jour, jamais un bouton. Elle ne prend pas le toucher, ne décale rien, ne fait aucun bruit. Trois lignes à la suite au plus,
   puis une seule qui compte les autres.
7. **Le moment calme** est celui de l'ADR 0239. Le code rejoint `game/screenBusy.ts` : `game/calmMoment.ts` n'existe
   plus, parce que ce fichier à part, chargé des deux côtés, faisait dépasser le premier chargement. Une fenêtre qui s'ouvre
   pendant la traversée retire la ligne ; elle repasse au calme suivant, sans être redite au lecteur d'écran.
8. **« Réduire les animations »** : la ligne paraît six secondes, immobile, puis s'en va. Sous 360 points de large, elle
   laisse alors sa petite image, pour que les mots tiennent.
9. **Un héros que le lecteur n'a pas** garde sa silhouette et son cadenas, comme dans la liste des héros, qui donne déjà son
   nom et sa rareté.
10. **La règle n° 1** : rien avant le palier qui ouvre les héros.

## Ce que cela ajoute à B-18

Pendant dix minutes, tout joueur du même océan apprend qu'une espèce, par son nom, a débloqué tel héros, et à quelle
heure. C'est la conséquence dite au propriétaire avant sa réponse.

## Exceptions à la charte, voulues par la demande

Barrière : ce changement touche `docs/regles/backend.md` (B-18) et `docs/identite/charte.md` (G-30, G-51, G-55) ; les lieux du flou passent dans `charte-dessin.md`.

Un texte qui traverse l'écran n'est pas de ce que G-51 laisse bouger, et dix secondes dépassent G-55 : c'est « qui
passe », mot du propriétaire. Une seule chose bouge, par `transform`, et une seule fois.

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
- Le bas de l'écran ou une rangée de plus : la ligne y couvrait un bouton sur au moins un onglet, à 320 points de large.

## Contrôle

`core/src/hero-news.test.ts`, `server/src/heroNews.test.ts`, `client/src/game/heroNews.test.ts`,
`client/src/ui/HeroNewsBand.test.ts`, `supabase/tests/acces.sql` (champs, mondes séparés, dix minutes, purge, compte
supprimé, droits), `supabase/tests/remise-a-zero.sql`, `pnpm server:try`.
