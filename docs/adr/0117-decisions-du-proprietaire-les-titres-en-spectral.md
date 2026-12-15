# ADR 0117 — Les décisions du propriétaire : les titres en Spectral gras, sans capitales

Date : 2026-12-15 · État : acceptée (réponse du propriétaire du 15/12/2026).
Remplace le Bodoni des titres (charte, partie 4 ; règles G-39, G-40, G-41 et G-43).

## Contexte

Le propriétaire a demandé, mot pour mot :

> « alors, quelles sont les propositions sur le changement de la tipo des lettres en majuscules ? »

Claude lui a montré deux photos des mêmes pages, les titres sans capitales : A, en Spectral
gras ; B, en Bodoni en minuscules. Claude recommandait B. À la question « Quelle police pour les
titres ? A (Spectral en gras) ou B (Bodoni en minuscules) », il a répondu :

> « A, Spectral »

## Décision

1. **Les titres sont en Spectral gras** : le jeton `--font-title` vaut Spectral. Le jeu ne
   charge plus le Bodoni.
2. **Les titres n'ont plus de capitales forcées.** Un titre s'écrit comme une phrase : une
   majuscule au début et aux noms propres (G-36). Sans capitales, il n'a plus d'interlettrage
   (G-43).
3. **Une seule graisse pour un titre : 600**, le gras de Spectral déjà embarqué (G-41). Les
   titres qui étaient en 400 ou en 700 passent en 600.

## Lecture de Claude

- La question portait sur les titres. Les étiquettes en capitales (12 à 13 px, 0,12 em) et les
  intertitres en petites capitales ne changent pas : ils ne sont pas des titres.
- Le gras de Spectral est le 600 déjà embarqué. C'est lui que montraient les photos A, où les
  titres demandaient 700 : le navigateur prenait le 600, le plus proche. Aucun fichier de police
  n'est ajouté.
- Le Bodoni reste une dépendance du dépôt : la page de présentation
  (`scripts/make-presentation.cjs`) et le film (`scripts/make-video.cjs`) l'emploient encore. Les
  passer en Spectral est un autre chantier, avec le film à refaire.
- Un test (`theme/typography.test.ts`) vérifie que chaque titre est en 600, sans capitales forcées
  ni interlettrage, en comptant ce qu'il reçoit de ses parents et des autres règles qui le visent,
  et que ce qui est écrit dans un titre (« Origins » et « XXVII » sur la page d'ouverture) n'en a
  pas non plus.
- « Votre défense » redevient une vraie étiquette (Spectral en capitales, 0,12 em) : c'était une
  étiquette écrite dans la police des titres.
- La page de présentation et le film gardent le Bodoni jusqu'à la tâche CS-09 du plan de la
  charte ; l'écart est écrit dans G-39.
