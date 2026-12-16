# Plan — une charte stricte, appliquée et contrôlée

Date : 2026-12-14 · Décision : ADR 0100 · Charte : `docs/identite/charte.md`, partie 13

Le propriétaire veut des règles graphiques strictes qui tiennent (ADR 0100). Chaque lot ajoute le
contrôle de ses règles et corrige dans la même branche tous les écarts qu'il trouve, sans dette
nouvelle. Ce qui se voit est montré au propriétaire, téléphone et ordinateur, avant la mise en
ligne.

### CS-01 — La voix des textes

- **Fait :** le 14/12/2026 (branche `charte-stricte`) : G-31 à G-33 et G-35 contrôlées.

### CS-02 — « Réduire les animations » fige les planches

- **Fait :** le 14/12/2026 (branche `charte-stricte`).
- **Quoi :** G-53. Les trois planches PixiJS s'arrêtent au lieu de ralentir, et ne sont
  redessinées et repeintes que si ce qu'elles montrent change.

### CS-03 — Les textes des coulisses

- **Fait :** le 14/12/2026 (branche `charte-stricte`) : 3 phrases retirées, 27 réécrites, la
  règle G-32 étendue et contrôlée par une liste de mots ; la page de présentation refaite par son
  script.
- **Quoi :** demande du propriétaire du 14/12 (ADR 0100, point 8, ses mots exacts). Retirer ou
  réécrire les phrases qui énoncent une règle de conception au lieu d'aider à jouer (« aucun
  hasard », pieds de page qui expliquent la page, annonces de « plus tard »). Inventaire :
  `reports/2026-12-14-textes-coulisses.md` (hors dépôt). Une règle nouvelle dans la charte.

### CS-04 — Les notes de mise à jour

- **Fait :** le 14/12/2026 (branche `charte-stricte`) : la page « Nouveautés » de « Ma partie »,
  les notes dans `packages/data/src/updates.ts` (une note ne paraît qu'avec ce qu'elle montre),
  son ouverture comptée (`updatesOpen`).
- **Quoi :** même demande (ADR 0100, point 8). Une trace écrite de ce qui arrive dans le jeu,
  datée, en français et en anglais ; les annonces de « plus tard » y vont, plus dans les pages.

### CS-05 — L'alerte d'attaque

- **Fait :** le 14/12/2026 (branche `alerte-attaque`, ADR 0102) : choix « 15A 14A 16 A ».
  La bande sous les compteurs, le contour épais, la carte et sa fiche. Le 14/12/2026 aussi
  (branche `attaquant-annonce`, ADR 0105) : le moteur fixe l'attaquant dès l'annonce ; la fiche
  le nomme, et ses cellules filles sont en route sur la carte de l'océan.
- **Quoi :** ADR 0100, point 7. Le temps avant l'attaque toujours au même endroit, sur chaque
  écran ; un contour rouge ; un toucher montre qui attaque et où en sont ses cellules filles sur
  la carte. Planche : questions 14 à 16, répondues (« 15A 14A 16 A »).
- **À savoir :** si le rival annoncé ne peut plus attaquer à l'heure dite, son groupe fait
  demi-tour sans combat (ADR 0105).

### CS-06 — Les cellules filles : l'allure et le Centrosome vivant

- **Fait :** le 14/12/2026 (branche `cellules-filles`, ADR 0107) : choix « 8A 9A », « 10A 11A
  12A 13A », « 17 A 18 A ». Les 28 silhouettes gravées, le rang dans une étiquette de couleur à
  10 px, les icônes qui battent au Centrosome.

### CS-07 — Les cellules filles sur la carte

- **Fait :** le 14/12/2026 (branche `cellules-carte`, ADR 0107, point 5) ; puis, à la demande
  du propriétaire, sans rond de papier sous les silhouettes (branche `cellules-sans-medaillon`).
  L'organisme visé ne s'avance pas au choc : décidé par le propriétaire.

- **Quoi :** ADR 0107, point 5 (choix 10A, 11A, 13A). Le groupe en route montre au plus trois
  silhouettes, qui avancent chacune à la façon de son modèle ; à l'arrivée, le choc (deux pas en
  avant), puis les pertes s'effacent ; le retour avec le butin ; le camp lu au cerne. Ce n'est
  qu'une image : l'issue est calculée (ADR 0018).
- **À savoir :** une attaque et une chasse emmènent un groupe (`party`) ; une récolte, non.
  Le combat se joue entre `arrivesAt` et `resolveAt`, les pertes sont connues ensuite
  (`outcome.losses`).

### CS-08 et suivants — Les autres lots de la charte

- Icônes (choix 1A, 2A, 3A, 4A), listes en lignes (6A), un seul mot par chose (7A), boutons,
  fenêtres par `ui/Dialog.tsx` (G-17), tailles de texte, couleurs, son (question 5 en attente ; seul le toucher d'une cellule fille sous cadenas joue `refuse`,
  ADR 0131).

### CS-09 — La page de présentation et le film passent aux titres en Spectral

- Les titres de la page de présentation (`packages/client/public/decouvrir/index.html`,
  `public/discover/index.html`) et du film (`scripts/video/montage.html`,
  `scripts/make-presentation.cjs`, `scripts/make-video.cjs`) passent en Spectral 600, sans
  capitales ni interlettrage, comme le jeu (ADR 0117, G-39).
- Quand plus rien ne l'emploie, la dépendance `@fontsource-variable/bodoni-moda` est retirée, et
  l'écart toléré de G-39 avec elle.
- À faire avec le nouveau film (demande du propriétaire du 15/12/2026 : refaire le film après les
  chantiers en cours).

### CS-10 — Ce que le gain de place laisse ouvert (ADR 0128)

- **L'arbre des évolutions, au téléphone, en arrivant du Plasmide pendant une évolution en
  cours** : la fiche collée en bas cache encore 14 px du tronc (22 avant l'ADR 0128). À trancher
  avec les deux chemins de l'ADR 0120.
- **Le tronc de la recherche militaire, au téléphone** : il passe encore sous sa fiche collée en
  bas (tronc de 503 à 539 px, fiche dès 506 ; partie du jour 20, 375 × 812). À l'ordinateur, il se
  voit. Même décision à prendre (ADR 0120).
- **Le jour couvert sous 360 px de large** : deux ou trois repères dans la barre du haut peuvent
  couvrir la fin du jour (« 21 / 27 ») sur les téléphones plus étroits que 360 px. À 375 px et à
  360 px, tout tient. Chemins possibles : le jour plus serré, ou les repères qui passent sous la
  barre à ces largeurs.
- **Mesure :** les mêmes points, par le script de mesure des photos (`capture\gain-de-place\outil`,
  hors du dépôt), avant et après.
