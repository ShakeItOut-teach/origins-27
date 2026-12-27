# ADR 0121 — Les décisions du propriétaire : la liste des rivaux tient sur une ligne

Date : 2026-12-16 · État : acceptée (demande du propriétaire du 15/12/2026, en commentaire sur une
photo de la page des rivaux au téléphone).
Changée en partie par l'ADR 0232 (27/12/2026) : jusqu'à 400 px le nom est à 19 px ; sous 375 px, plus de points de
conduite, la garde sur la ligne de la durée, et une phrase (« Sur ses gardes encore… ») sur sa propre ligne.

## Contexte

Au téléphone, dans la page des rivaux, le nom d'un rival passait sous le mot « Garde » et ses
chiffres : « Voxiphe » et « Garde 3003–5577 » s'écrivaient l'un sur l'autre. Devant le nom, il y
avait un chiffre romain (I, II, III…) et une pastille de couleur (bleue pour un allié, vide pour un
neutre, losange rouge pour un ennemi).

Le propriétaire a écrit, mot pour mot :

> « Comment peut on laisser cela comme ça ? enlève le chiffre romain. Fais commencer le nom plus
> proche de la cellule, on y met aussi l'icone de l'enemi plutot que sa couleur de cellule. mets le
> bouclier à la place de garde et laisse le reste, normalement ça devrait tenir mieux. »

## Décision

1. **Plus de chiffre romain** devant le nom d'un rival dans la liste.
2. **Le nom commence plus près de la vignette** : l'écart entre la vignette et le nom passe de
   12 à 8 px, et rien ne s'intercale plus entre eux. Dans la liste, la marque d'allié ou d'ennemi
   se pose au coin de la vignette, sur une petite étiquette de papier au filet, comme l'étiquette
   de niveau d'un médaillon (G-06).
3. **L'icône de l'ennemi à la place de la pastille de couleur.** La marque devant un nom devient une
   icône gravée de 20 px :
   - un ennemi porte la mire de la rubrique Rivaux ;
   - un allié porte la bannière de l'onglet Alliance ;
   - un neutre ne porte rien.

   C'est la même marque partout où la pastille servait : la liste et la fiche d'un rival, le
   classement, la fiche d'une alliance et la politique. Sa légende ne montre plus que les deux
   marques qui existent.

4. **Le bouclier à la place du mot « Garde »** : le bouclier gravé de la rubrique Défense, puis le
   nombre. Le mot reste écrit pour le lecteur d'écran, caché à l'œil.
5. **Le reste ne change pas** : la vignette, les points de conduite, la durée dessous, la ligne
   d'un rival visé (filet du bas et nom en gomme-gutte).

## Ce qui change aussi, en passant

- Le nom passe de 22 à 23 px, la taille la plus proche dans l'échelle de la charte (G-40).
- La garde passe de 14 à 15 px, pour la même raison.
- Le nom perd son interlettrage de 0,02 em : les titres n'en ont plus (ADR 0117).
- Les textes « neutre » et « neutres » de la marque sont retirés : plus rien ne les dit.

## Lecture de Claude

- « l'icone de l'enemi plutot que sa couleur de cellule » : Claude l'a lu comme la pastille de
  couleur posée devant le nom (la seule marque de couleur de la ligne en dehors de la vignette), et
  l'a écrit au propriétaire dans le fil du commentaire avant de le faire. La vignette du rival
  garde son dessin et sa teinte.
- Le choix des deux icônes est de Claude : la mire existe déjà pour « les rivaux à viser », la
  bannière pour l'Alliance. Les deux formes diffèrent, la couleur ne porte pas seule la relation
  (charte, « deux états diffèrent aussi par la forme »).
- « on y met aussi l'icone » : Claude a lu « y » comme la cellule, la vignette. Posée devant le
  nom, l'icône prenait la place du nom, qui se coupait (« Voxip… ») ; posée sur la vignette, elle
  laisse au nom toute la ligne. Ailleurs (fiche, classement, alliance), où il n'y a pas de
  vignette, elle reste devant le nom.
- Un neutre sans marque : c'est le cas de tout rival tant que le joueur n'a pas d'alliance, rien
  ne change donc pour lui.
- Un nom trop long pour la ligne se coupe d'un « … » au lieu de passer sous la garde.
- Les règles de la liste quittent `theme/app.css` pour `ui/RivalsView.css`, et celles de la marque
  pour `ui/RelationMark.css` (une feuille par écran, règle F-09) ; les deux blocs qui se
  surchargeaient l'un l'autre n'en font plus qu'un.
- Les tests : `ui/RivalsList.test.ts`.
