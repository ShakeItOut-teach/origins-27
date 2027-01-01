# Charte v3 : présenter le jeu

Annexe de `docs/identite/charte.md` (ADR 0212) : la page de présentation, le film, l'icône. Un « § » et un « G-xx » renvoient à `charte.md`, à lire d'abord ; en cas de doute, la règle numérotée
tranche.

Tout ce qui sert à montrer le jeu est fabriqué par des scripts, jamais retouché à la main :

| Quoi                     | Commande                                        | Ce qu'on change pour le modifier                         |
| ------------------------ | ----------------------------------------------- | -------------------------------------------------------- |
| Les neuf planches d'APEX | `node scripts/make-plates.cjs`                  | Les points de l'animal, dans `scripts/identite/lignees/` |
| L'icône                  | `node scripts/make-icons.cjs`                   | Les mesures en tête du script, recopiées de `cell/`      |
| La vidéo et les captures | `pnpm build` puis `node scripts/make-video.cjs` | Le scénario, dans `scripts/video/scenario.cjs`           |
| La page de présentation  | `node scripts/make-presentation.cjs`            | Les textes en tête du script                             |

L'ordre compte : les planches, puis la vidéo (elle montre les planches et capture le vrai jeu), puis
la page (elle montre les captures et les figures d'APEX du jeu, `public/apex/`).
Un test relance le script de la page et refuse une page qui n'est pas exactement celle qu'il
fabrique (ADR 0118) : un texte changé dans le jeu demande de relancer le script.

**L'icône** (ADR 0155 ; l'icône A2 et les 24 rayons de l'onglet sont des choix du propriétaire du
22/12/2026) : la cellule du jeu, dessinée comme sur la lame, sur l'eau sombre (`--slide-water`), et
autour d'elle les 72 rayons de la première icône, tracés en os (`--bone`). L'onglet (`icon.svg`)
n'en garde que 24, plus épais pour rester nets à 32 points ; l'icône que découpe Android a sa
cellule plus petite, pour tenir dans le cercle sûr (cette épaisseur et cette cellule sont des
choix de Claude, pas du propriétaire). Le script lit ses couleurs dans les jetons. De la cellule du
jeu (`cell/`), il recopie cinq constantes : les valeurs de `CORE` qu'il emploie, `LIGHT`, `SHADOW`,
`MEMBRANE_WAVES` et `CELL_TINTS` ; le reste de son dessin est recopié à la main, sans contrôle.
Une icône changée demande aussi un nouveau nom de réserve dans `public/sw.js` (`CACHE`), sinon les
téléphones gardent l'ancienne en réserve. La machine en contrôle une partie (ADR 0118) : un test
(`theme/icons.test.ts`) refuse une icône qui n'est pas exactement celle que fabrique le script, un
code `#…` écrit dans le script, une des cinq constantes différente de celle du jeu, et une icône
changée qui garde le nom de réserve de la dernière ligne de `RELEASES` ; une ligne de `RELEASES`
réécrite au lieu d'ajoutée ne se voit qu'à la relecture du changement. Une icône déjà posée sur
l'écran d'accueil ne change pas pour autant : sur iPhone, elle reste l'ancienne jusqu'à ce que le
joueur réinstalle le jeu ; sur Android, le navigateur la remet à jour à son rythme.

- **La page ne montre plus de film** depuis le 01/01/2027 (ADR 0278), jusqu'au nouveau ; le script en
  fabrique toujours un, à ne pas remettre en ligne sans la page qui le montre.
- **La vidéo est tournée dans le vrai jeu** : un navigateur sans fenêtre ouvre le jeu construit, à
  la taille d'un téléphone, et joue le scénario. Aucune image n'est truquée. Elle dure moins de
  quarante secondes, sans son, au format d'un téléphone (720 × 1280).
- **La page de présentation** est à l'adresse `/decouvrir/` (en anglais : `/discover/`). Son
  bouton mène au jeu avec `?s=presentation` ; un lien partagé peut porter sa propre source
  (`/decouvrir/?s=discord`), qui est transmise au jeu pour les statistiques d'audience.
- La page de présentation, le film et les images pour les réseaux gardent l'Atlas (papier,
  Spectral) jusqu'à leur refonte, à faire après celle du jeu (G-39).
