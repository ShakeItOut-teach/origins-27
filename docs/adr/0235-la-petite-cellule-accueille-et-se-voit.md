# ADR 0235 — La petite cellule accueille le joueur, et se voit

Date : 2026-12-27 · État : acceptée pour la fenêtre demandée, « Non merci » et le dessin de la petite cellule (propriétaire,
27/12/2026) ; les points marqués « Choix de Claude » restent à confirmer. Branche `accueil-guide`.
Change en partie l'ADR 0137 (le dessin du guide, sa taille, sa couleur, son mouvement et ses places) et l'ADR 0092 (le guide). S'appuie
sur l'ADR 0147 (l'arrivée), l'ADR 0135 (les coffres d'arrivée) et l'ADR 0082 (un tuto refusé reste passé). Change la charte :
G-14, G-17, G-31, G-34 et G-51 ; ses tailles et ses places dans `charte-ecrans.md`, son mouvement dans `charte-mouvement-son.md`. Rien
sur la partie ni sur la base de données ; trois gestes de plus à compter, aucune dépendance.

## Contexte

Le propriétaire a écrit :

> « J'aimerais que tu envoies au chat qui gère les tutos que la petite cellule qui point n'est pas tout a fait assez visible. J'aimerais qu'il y ait une petite fenêtre quand on rentre sur le jeu qui nous explique que pour commencer nous allons avoir la chance d'ouvrir des coffres qui nous offrent la chance d'avoir un compagnon d'arme très spécial et qu'ensuite elle (la petite cellule) va nous guider dans la construction de notre ville ainsi que de notre armée. / Possibilité de cocher "non merci" ou "je te suis" / Ces messages sont assez courts pour que le joueur ne soit pas impressionné par la quantité de lecture qu'il aura, pas plus de 2 lignes sur un écran de grand téléphone »

Les barres sont des passages à la ligne. Nous lui avons ensuite demandé : « si le joueur touche « Non merci », je pense couper tout le
guide. Il garde ses coffres et retrouve les explications dans l'aide quand il veut. Ça te va ? » Il a répondu :

> « Oui, ça me va pour « Non merci » »

Devant trois images (la fenêtre, le guide avant et après, et trois façons de le dessiner), il a répondu :

> « La petite cellule C »

Il n'a rien dit de la fenêtre elle-même.

## Décision

1. **Une petite fenêtre s'ouvre quand la cellule naît**, juste après « Naître » : la petite cellule en grand, puis « Ouvrez vos coffres : un
   compagnon d'armes très spécial vous y attend. » et « Ensuite, je vous guide pour bâtir votre cellule et votre armée. » Chacune tient en
   deux lignes au plus, de 320 à 1280 px de large, en français et en anglais.
2. **« Je te suis »** ferme la fenêtre, et le guide montre les coffres.
3. **« Non merci » coupe tout le guide** : aucun tuto ne commence plus, ni cette saison ni les suivantes. Le joueur garde ses coffres. Les
   explications restent dans l'aide, où chaque tuto se lance à la main.
4. **La petite cellule C** remplace la bactérie au trait de l'ADR 0137 : pleine, de la couleur de la signature, 52 px au lieu de 40, sur un
   détour de nuit. Elle avance et recule vers ce qu'elle montre au rythme du cadre, et file toujours quand on la touche.
5. **Elle ne cache plus ce qu'elle montre.** Sa place dépend de l'élément : à mi-hauteur au bout d'un bouton large, à droite du médaillon d'une
   évolution, au coin opposé au point d'un lieu de la carte, à la hauteur de l'icône d'un gène, au-dessus de la barre des onglets. Elle ne
   sort plus de l'écran, même quand « Attaquer » est tout en bas.

### Choix de Claude, à confirmer

- **« Votre cellule » au lieu de « ville »** : dans le jeu, on bâtit une cellule, et rien ne s'y appelle une ville.
- **« Vous y attend »** : la demande dit « la chance d'avoir ». Les dix coffres de l'arrivée donnent toujours au moins un héros (ADR 0135).
- **Les deux messages sont dans une seule fenêtre**, l'un sous l'autre : une seule réponse à donner, un seul toucher.
- **Toucher à côté ne fait rien.** La fenêtre paraît juste après un toucher sur « Naître » : un doigt encore posé la fermerait sans qu'on l'ait lue.
- **Échap la ferme sans refuser**, et le guide commence. Il n'y a pas de croix : les deux boutons disent déjà les deux réponses.
- **La petite cellule dit « vous », le joueur lui dit « te »** : « Je te suis » est la phrase demandée. C'est la seule exception au vouvoiement.
- **L'aide « ? » ne paraît qu'au palier 1.** Après « Non merci », le joueur ouvre ses coffres et récolte sans qu'aucune explication soit encore
  à portée. Le montrer plus tôt changerait la table de déblocage.
- **Quelques boutons se décalent un peu quand le guide s'y pose** (rechercher, prendre un gène, ouvrir les coffres, attaquer) : leur libellé glisse pour
  lui laisser sa place, et revient quand il part.

## Quand la fenêtre se montre

- **À la naissance seulement.** Un joueur qui a déjà une partie ne la voit jamais. À une saison nouvelle, celui qui a déjà fait ou refusé un tuto
  sur cet appareil ne la revoit pas.
- **Fermée avec la page, sans réponse, elle revient** à l'ouverture suivante, tant qu'aucun coffre d'arrivée n'est ouvert.
- **Elle passe avant le reste** : le tuto, le bilan du retour et le lien d'un ami attendent la réponse (G-18).
- **Elle se charge à la demande** (F-15). Si elle ne vient pas, aucune panne ne s'affiche : le guide commence, comme avant.
- L'appareil retient la réponse sous `o27.accueil.v1`. Une valeur abîmée ou un stockage bloqué ne cassent rien (F-19).

## La mesure

Trois gestes, comptés par le serveur avec les autres (C-17) : `welcomeSeen` (montrée), `welcomeFollow` (« Je te suis »), `welcomeNo`
(« Non merci »). Échap est la différence. Si plus d'un joueur sur trois refuse, la fenêtre fait fuir ou le guide agace : à revoir. L'effet du
nouveau dessin se lit au temps du premier geste d'un tuto, déjà compté.

## Écarté

- **Deux autres façons de dessiner la petite cellule**, montrées au propriétaire : il a choisi la troisième.
- **Une fenêtre par message** : deux touchers pour lire quatre lignes.
- **Un voile sombre autour de l'élément montré** : refusé à l'ADR 0092 (réponse 5A).
- **Mesurer la page pour placer le guide** : contraire à l'ADR 0092 (« encadré sans aucun calcul »). Les places sont des règles de style.

## Contrôles

- `game/welcome.test.ts`, `game/useWelcome.test.ts` : à la naissance seulement, le retour sans réponse, la saison nouvelle, le stockage abîmé ou bloqué.
- `game/tutorialSeason.test.ts`, `game/useTutorial.test.ts` : « Non merci » coupe tout, pour de bon, sans rien demander à la partie ; l'aide relance un tuto.
- `ui/GuideWelcomeSheet.test.ts` : les deux réponses, Échap, le toucher à côté, le focus, la fenêtre qui ne vient pas, l'ordre des fenêtres.
- `game/useArrival.test.ts` : l'écran est pris jusqu'à la réponse.
- `ui/TutorialGuide.test.ts` : la couleur, la place sur un bouton et sur la carte, « réduire les animations ».
- `packages/server/src/community.test.ts` : le serveur compte les trois gestes.
- `node scripts/essais/accueil-guide.cjs` : dans un vrai navigateur, à quatre tailles, le parcours de la fenêtre, le nombre de lignes, et le guide
  posé tour à tour sur ce qu'il peut montrer : il ne sort pas de l'écran et ne couvre pas le texte de l'élément.

## Reste ouvert

- Rien n'a été essayé sur un vrai téléphone.
- Le guide ne couvre pas le texte de ce qu'il montre, mais il cache encore une partie de deux textes voisins : à 375, 412 et 1280 px de
  large, l'échelle « 10 µm » de la légende sous la plaque ; à 320 px, le début du nom d'un lieu voisin sur la carte.
- L'icône du repère « Tuto en cours » reste la main (ADR 0137).
