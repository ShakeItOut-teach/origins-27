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

### CS-06 et suivants — Les autres lots de la charte

- Icônes (choix 1A, 2A, 3A, 4A), listes en lignes (6A), un seul mot par chose (7A), boutons,
  fenêtres par `ui/Dialog.tsx` (G-17), tailles de texte, couleurs, son (question 5 en attente).
