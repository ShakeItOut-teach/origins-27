# ADR 0245 — Le premier chargement ne porte que la langue du joueur

Date : 2026-12-28 · État : acceptée pour la décision du propriétaire du 21/12/2026 (ADR 0152,
décision 8) ; les choix techniques ci-dessous sont ceux de Claude. Complète l'ADR 0152. Applique F-15
sans toucher à son plafond.

## Contexte

La question posée au propriétaire, mot pour mot (ADR 0152) :

> « **Poids au chargement.** Ne charger que la langue du joueur libérerait de la place. → Je recommande
> de le faire après la mise en ligne, comme chantier séparé. »

Sa réponse, mot pour mot :

> « Ok pour la langue et si on change on charge l'autre. Ok après. »

Le premier chargement portait le français et l'anglais : 369,5 Ko pour 375 permis. Une branche en cours
le mène à 376,5 Ko. Le plafond ne monte pas.

## Décision

1. **Chaque langue a son fichier** : `packages/data/src/texts-fr.ts` et `texts-en.ts`, sortis par
   `@o27/data/texts-fr` et `@o27/data/texts-en`. Le jeu demande celui du joueur, et l'autre seulement
   s'il change de langue. Les tables elles-mêmes ne bougent pas : serveur, robots, tests et scripts
   lisent toujours les deux, et le contrôle « mêmes clés en français et en anglais » reste.
2. **La langue arrive avant le premier écran.** Un petit script, posé dans la page à la construction
   (`packages/client/src/languagePreload.ts`), lit le choix gardé ou la langue de l'appareil et demande
   le bon fichier en même temps que le jeu, sans aller-retour de plus. Le jeu l'attend avant de dessiner.
   Un test compare le choix du script à celui du jeu. Un texte absent est une erreur, jamais une clé
   affichée.
3. **Quatre textes sont toujours là, dans les deux langues** (`i18n/<langue>/always.ts`) : les trois de
   l'écran « Le jeu ne répond pas », qui doit parler quand rien n'est arrivé, et la forme d'une citation
   de la discussion, qui se reconnaît dans les deux langues.
4. **Changer de langue.** La langue du moment reste à l'écran, la rangée dit l'attente. Le choix n'est
   gardé qu'une fois l'autre langue arrivée. En cas d'échec, la rangée dit pourquoi et quoi faire (F-05,
   G-38) : réessayer, puis, au second échec, recharger la page ; le choix est alors gardé avant de
   recharger. C'est le mécanisme des vues à la demande (`lazyPart.ts`), avec le même compte des échecs.
   Si le réseau revient pendant que la rangée est à l'écran, la langue arrive seule ; la fiche fermée,
   la demande est oubliée.
5. **La langue du joueur ne vient pas au démarrage** : le jeu essaie l'autre, sans toucher au choix
   gardé, et la prochaine ouverture retrouve la sienne. Si aucune ne vient, « Le jeu ne répond pas »
   s'affiche, et le jeu réessaie au retour du réseau, ou après 3, 6, 12, 24, 48 puis 60 secondes.
6. **La saison close** a son propre bouton de langue : il dit la même attente et le même échec.

## Les cas

- **Site ouvert pendant une mise en ligne** (C-16) : l'ancien fichier de l'autre langue n'existe plus,
  l'hébergeur rend la page à sa place. L'import échoue, la rangée propose de réessayer puis de
  recharger ; la page rechargée est la nouvelle, dans la langue voulue.
- **Application installée, hors connexion** (F-21) : le service worker garde la langue du joueur comme
  le reste du code, et la recopie quand sa réserve change de nom, puisque la page la nomme. L'autre
  langue n'est pas gardée tant qu'elle n'a pas servi : la rangée le dit.
- **Safari d'avant la version 17** ne connaît pas `modulepreload` : la langue y vient après le code du
  jeu, avec un aller-retour de plus. Rien d'autre ne change.
- **En-têtes de sécurité** (F-20, à construire) : la politique de contenu devra permettre ce script de
  la page par son empreinte.

## Fichiers de la barrière

- `scripts/regles/poids.cjs` : le fichier de langue n'est plus cité par une balise de la page, la mesure
  ne le voyait plus et annonçait 36 Ko de moins qu'en vrai. Elle ajoute la langue la plus lourde, et
  échoue si elle ne trouve pas les deux fichiers.
- `vitest.config.ts` : `packages/client/src/bothLanguages.setup.ts` donne les deux langues aux tests du
  client, comme le démarrage donne la sienne au jeu.
- `packages/data/package.json` : les deux entrées, et `"sideEffects": false`. Sans lui, le constructeur
  gardait les deux langues dans le premier chargement ; `firstLoad.test.ts` le tient, et refuse qu'un
  fichier du premier chargement demande une table de langue à `@o27/data`.

## Mesures

`pnpm build` puis `pnpm poids`, le 28/12/2026 :

|                              | avant    | après                         |
| ---------------------------- | -------- | ----------------------------- |
| Code du premier chargement   | 369,5 Ko | 341,4 Ko, dont 36,1 de textes |
| Styles du premier chargement | 19,3 Ko  | 19,4 Ko                       |

Vingt-huit Ko libérés. À débit ralenti (200 Ko/s, 300 ms d'attente), trois essais chacun : l'arrivée
s'affiche en 10,1 s avant, en 9,7 à 9,9 s après.

**Laissé de côté** : la décision 8 retirait aussi les textes des vues à la demande (`hero.*`, `story.*`,
`cut.*`, `arrival.*`). Mesurés dans le fichier de langue, ils pèsent 3,0 Ko à eux quatre : ce sera un
autre changement (C-13).

## Vérifier

`node scripts/essais/langue-seule.cjs <dist> <dossier d'images>` rejoue chaque cas sur la version
construite, au téléphone et à l'ordinateur, dans les deux langues ; `scripts/essais/site.cjs` sert le
site et coupe le serveur du jeu.
