# ADR 0270 — Un chantier garde la durée de son départ

Date : 2026-12-30 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; les points marqués « choix de Claude » sont à confirmer.
Branche `claude/o27-gravure-chantier`, reprise dans `gravure-chantier`. Complète l'ADR 0134 (le chantier vivant), l'ADR 0140 (point 5) et l'ADR 0195 (la jauge).

## Contexte

La part faite d'un chantier se calculait sur la durée qu'aurait le niveau s'il démarrait maintenant. Un bonus pris en plein chantier (le gène Division rapide, une
évolution, une technologie d'alliance) raccourcissait ce total sans toucher la fin : la gravure et la jauge du bouton de niveau reculaient.

Question posée au propriétaire : « un bonus pris pendant un chantier doit-il aussi raccourcir le chantier déjà lancé ? » Sa réponse, le 28/12/2026 : « Non, seulement
les chantiers en attente ». La question et la réponse sont rapportées par le message du commit `04231c9f` ; aucun autre document ne les garde.

Le propriétaire l'a confirmée le 30/12/2026. Question posée : « confirmes-tu ta réponse du 28 décembre ? À la question « un bonus pris pendant un chantier doit-il aussi
raccourcir le chantier déjà lancé ? », tu aurais répondu « Non, seulement les chantiers en attente ». » Sa réponse : « Oui ».

## Décision

1. **Un chantier lancé garde sa durée et sa fin.** Un chantier en file prend sa durée quand il démarre, bonus compris. Le moteur le faisait déjà ; seul l'écran se trompait.
2. **La gravure et la jauge se lisent sur la durée du départ**, `construction.durationMs` (choix de Claude). `startedConstruction` (`packages/core/src/construction.ts`) la
   pose aux trois naissances d'un chantier : au lancement, quand le suivant de la file démarre, et quand la file repart à la relecture d'une ancienne partie.
3. **L'aide de l'alliance et les accélérateurs n'avancent que la fin** (choix de Claude) : la durée du départ reste, la gravure avance d'un coup.

## Sauvegarde 52

`construction.durationMs`, obligatoire dès la 52 : une durée absente ou abîmée est refusée. Le propriétaire a écrit, le 30/12/2026 : « La branche fait passer la sauvegarde
à 52 : elle ne sort qu'après tes versions 50 et 51, et SAVE_VERSION = 52 doit rester à la fusion. » Les 50 et 51 sont celles des ADR 0236 et 0256, sorties avant.

**Une partie plus ancienne** n'a pas noté cette durée. Elle reçoit la durée du niveau calculée sur l'état relu, niveau borné au plus haut possible (B-31), et jamais moins que
le temps qui reste (choix de Claude) : sinon, un bonus déjà pris laisserait la gravure vide jusqu'à ce que le reste passe sous cette durée. **Limite** : pour ces seuls
chantiers, déjà en cours à la mise en ligne avec un bonus pris depuis leur départ, la gravure montre moins que la vraie part faite, puis rattrape son retard d'ici la fin.

**L'exemple figé** `SAVE_V52` porte aussi les champs des versions 50 et 51. Il a été refait avant la mise en ligne ; ensuite, il ne change plus (B-20).

**Site resté ouvert** : il propose de recharger. **Retour arrière** : l'ancien moteur refuse ces parties ; on répare en avant (ADR 0241).

## Vérification

- `packages/core/src/construction-duration.test.ts` : la durée posée au départ, le suivant de la file, l'accélérateur, l'exemple figé, la reprise d'une partie 49.
- `packages/core/src/save-essences.test.ts` : la reprise d'une partie 51, celle des joueurs d'aujourd'hui.
- `packages/client/src/game/slideSteps.test.ts` : un bonus pris en plein chantier ne fait pas reculer la gravure.
- `node scripts/essais/bouton-de-niveau.cjs <adresse> <dossier> bonus-en-chantier` : la jauge, à 320, 375 et 1280 px. `partie.cjs` donne sa durée au chantier d'une scène qui ne la dit pas.
