# ADR 0221 — Le film attend un toucher quand le téléphone refuse de le lancer

Date : 2026-12-27 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est un choix de Claude, à
confirmer. Branche `film-iphone`, partie de `prochaine-version`.
Change en partie l'ADR 0184 (point 4 : un navigateur qui refuse de lancer le film ne mène plus droit à la page sans film ; point 5 : la
musique du jeu se tait aussi pendant l'attente du toucher, et une reprise refusée rend le bouton ; point 6 : pendant l'attente, revenir sur
la page n'essaie rien ; point 9 : deux mesures de plus). Rien sur le serveur, aucune règle du livre changée, aucune dépendance.
Changé en partie par l'ADR 0231 (27/12/2026) : le bouton « lecture » est grand et blanc, sa place quand un ami invite change, il a le focus
pendant l'attente, et « C'est parti » est sombre tant que le film n'a pas été vu.

## Contexte

Le propriétaire a écrit, sans qu'une question lui ait été posée :

> « Pourquoi mon ami sur iphone ne voit pas la vidéo sur chrome quand il louvre ? Ou même quand il va sur origins.com ? »
>
> « Origins27.com pardon »

À la question « Sa batterie est-elle jaune ? », il a répondu : « Oui mode jaune ».

Une batterie jaune, c'est le mode économie d'énergie. L'iPhone y refuse qu'une vidéo démarre seule, même muette : `play()` est rejeté avec
`NotAllowedError` ([WebKit 216887](https://bugs.webkit.org/show_bug.cgi?id=216887) ; les responsables de WebKit le veulent ainsi,
[WebKit 219889](https://bugs.webkit.org/show_bug.cgi?id=219889)). Chrome sur iPhone emploie le même moteur que Safari. Le jeu prenait ce
refus pour un échec : il rendait la vidéo et montrait la page sans film, sans dire qu'un toucher suffirait.

## Décision

1. **Refusé, le film attend un toucher.** Quand le navigateur refuse le film muet avec `NotAllowedError`, et seulement là, l'écran devient la
   page sans film, entière (image, six étapes, phrase de fin, accroche, « C'est parti »), avec un bouton « lecture » en plus. Un toucher
   lance le film, muet, et l'écran redevient celui du film. Cela vaut pour tout navigateur qui refuse ainsi, pas seulement un iPhone.
2. **Le toucher lance la vidéo dans le geste même** (`FilmControl.start`). `play()` est appelé en premier, avant la mesure et avant le
   changement d'écran, sans attente. L'élément vidéo n'est jamais retiré de la page pendant l'attente : il reste sous l'image, transparent,
   muet, `playsinline`. Transparent, il cache aussi le bouton que l'iPhone dessine lui-même sur une vidéo refusée. Refusé avant d'avoir
   commencé, il rend sa source, et le téléchargement s'arrête : un joueur qui ne lancera pas le film ne paie pas ses 6,4 Mo. Le toucher
   repose la source dans le même geste, juste avant `play()`. Un film déjà commencé garde sa source, et repart là où il en était.
3. **Pendant l'attente, rien ne bouge** : ni nouvel essai chaque seconde, ni abandon au bout de huit secondes, ni boucle d'images. Quitter la
   page et y revenir n'essaie rien non plus. Au toucher, les huit secondes repartent de zéro. Un film lancé par un toucher et qui
   n'avance pas pendant huit secondes, au départ comme en route, s'arrête, son coupé, et le bouton revient : le joueur peut réessayer.
   L'écran dit que le film arrive, puis qu'il n'est pas venu (ADR 0231).
4. **Le toucher refusé lui aussi : le bouton revient.** Un essai par toucher, jamais plus. WebKit 216887 rapporte des iPhone où même un toucher
   ne suffit pas ; « C'est parti » marche toujours.
5. **Le film déjà lancé, puis arrêté par le téléphone** (page quittée puis retrouvée, pause imposée, son mis ou coupé) : il essaie de reprendre
   comme avant, muet ; si cette reprise est refusée, le bouton revient, et un toucher reprend le film là où il en était.
6. **Rien ne change pour les autres.** Le film qui part seul n'a pas de bouton. « Réduire les animations », les données économisées, un réseau
   2g ou 3g, un fichier absent et un film parti seul qui n'avance plus gardent la page sans film, sans bouton. Refusé avant d'avoir
   commencé, le film dont le fichier manque ne se découvre qu'au toucher : la page sans film revient, sans bouton. Si « réduire les
   animations » s'allume pendant l'attente, le bouton s'en va.
7. **Toujours aucun bouton pour arrêter le film** : le propriétaire l'a refusé (« Non on laisse défiler et basta », ADR 0184).
8. **La mesure** (C-17), en totaux, une fois au plus par arrivée comme les autres gestes du film : `arriveFilmAsk`, le bouton montré ;
   `arriveFilmTouch`, le bouton touché. Ces joueurs étaient comptés dans `arriveFilmStill` : ce total baisse d'autant. `arriveFilmStart` les
   compte dès que le film avance vraiment ; des touchers sans départs diraient que le toucher ne suffit pas.

### Choix de Claude, à confirmer

- **La forme du bouton** : le bouton icône du jeu (`GlyphButton`), un rond blanc de 96 px au triangle plein depuis l'ADR 0231 (48 px, sur son
  panneau, au départ). Son icône est `play` dans `ui/LineIcon.tsx`, qu'aucune autre icône n'emploie ; le double chevron reste l'accélérateur (G-04).
- **Sa place** : au téléphone, au milieu de l'espace libre au-dessus des six étapes, et non au milieu exact de l'écran, où il couvrirait les
  étapes ; sur deux colonnes, au milieu de l'image ; dans une fenêtre basse et étroite, à droite des étapes (ADR 0231). Invité par un ami
  (ADR 0216), au téléphone, il est sous le bandeau qui dit qui invite : « C'est parti » reste à l'écran, et le bandeau ne le déplace pas en
  arrivant. Il ne prend pas la place du bouton du son : un double toucher mettrait le son.
- **Son nom dit à voix haute** : « Lancer le film », « Play the film ». Rien d'écrit à côté tant qu'il n'a pas été touché.
- « C'est parti » a le focus au départ, et le reprend quand le bouton « lecture » s'en va ; pendant l'attente, le bouton « lecture » l'a, et
  c'est lui qui est blanc (ADR 0231).
- La musique du jeu se tait aussi pendant cette attente : elle ne part pas une seconde avant le film.

## Écarté

- **Toucher n'importe où pour lancer le film** : un geste que rien n'annonce (G-19).
- **Lancer le film au premier toucher de « C'est parti »** : ce toucher mène à la descente.
- **Demander au joueur d'arrêter l'économie d'énergie** : c'est au jeu de s'adapter.
- **Retirer le bouton après un toucher refusé** : il ôterait au joueur sa seule chance quand le deuxième toucher suffit.

## Contrôles

- `game/filmPlayer.test.ts` : l'attente, la source rendue puis reposée, le toucher, le refus répété, la patience, la page quittée, la pause,
  le son, le fichier absent.
- `ui/ArrivalFilm.test.ts` : l'écran de l'attente et celui d'après, dans les deux langues, `play()` appelé pendant le toucher, la place du
  bouton quand un ami invite, le focus, la musique du jeu.
- `node scripts/essais/film-accueil.cjs` : dans un vrai navigateur, `play()` est refusé hors d'un vrai clic, à toutes les tailles ; la page
  invitée aussi, et à 320 × 455, avec un serveur imité ; le film touché qui ne vient pas.

## Reste ouvert

- Rien n'a été essayé sur un vrai iPhone en économie d'énergie : l'ami du propriétaire est le premier essai.
