# ADR 0267 — Le détail des actions part après sept jours

Date : 2026-12-29 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; tout le reste est « choix de Claude, à confirmer », et la fin de cet ADR liste ce qu'il doit trancher.
Branche `purge-ordres`, partie de `prochaine-version` (`d13dd335`). Une part de la tâche R-12 du plan `docs/plans/2026-11-29-mise-aux-regles.md`.
Change en partie l'ADR 0257 (l'effacement qu'il annonçait est là ; la page de confidentialité ne dit plus que l'heure de chaque action est gardée avec la partie).
Suite des ADR 0018 (D3 : « Les reçus d'ordres traités (`ordres`) : 7 jours ») et 0214 (une purge bornée, après une visite). Précise l'ADR 0011 (un ordre rejoué rend sa première réponse).
Aucune sauvegarde changée, aucun chiffre d'équilibre, aucune dépendance. Aucun appel de plus par ordre, mais une écriture d'index de plus.

**Cette branche ne sort pas avant que le premier compte du rythme ait réussi en ligne, le 2 janvier 2027 au plus tôt** (voir « Avant de mettre en ligne »).

## Contexte

`public.ordres` garde une ligne par action jugée, sans limite : jusqu'à 864 000 par jour pour un compte qui tient 600 ordres par minute (B-13). Le
propriétaire, le 29/12/2026, « Oui aux quatre conseils pour la détection des robots », dont celui-ci :

> « Peut-on garder 30 jours un résumé du rythme de jeu de chaque compte ? Je conseille oui, en l'écrivant dans la page de confidentialité. En
> échange, le détail des actions serait effacé après 7 jours, comme tu l'avais déjà décidé. »

## Qui lit `ordres`

Recherche faite dans les migrations, `packages`, `supabase` et `scripts` :

| Qui                                                   | Pour quoi                                | Après l'effacement                                           |
| ----------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------ |
| `findOutcome` (`packages/server/src/repositories.ts`) | rendre la première réponse d'un ordre    | voir « Un ordre renvoyé après huit jours »                   |
| `enregistrer` et `enregistrer_coffres_ami`            | écrire la ligne ; refuser un doublon     | rien : un doublon de moins de sept jours est toujours refusé |
| `compter_rythmes`                                     | compter un jour fini, et lire sa veille  | gardés tant qu'ils servent                                   |
| `porter_la_partie` (`transferer`, `reprendre_partie`) | porter les lignes au compte d'arrivée    | il en porte moins                                            |
| `purger_visiteurs`                                    | ne pas effacer un compte qui a une ligne | `comptes_ayant_joue` et `etats_joueur` retiennent qui a joué |
| `supabase/operations` (remise à zéro)                 | compter, puis tout effacer               | rien                                                         |

Ne la lisent pas : la triche, l'espionnage, les statistiques (`usage_ordres` et `presences.ordres` comptent à part), le déménagement et le passage
d'une partie (ils déplacent la session, pas les lignes).

## Décision

1. **`purger_ordres(p_limite, p_garder_jours)`** efface les plus vieilles lignes d'abord, si elles ont plus de sept jours **et** datent d'avant la veille
   du premier jour pas encore compté (`passage_rythmes.jour`). La base refuse elle-même moins de sept jours. Sans la ligne de `passage_rythmes`,
   elle refuse d'effacer.
2. **Elle part comme les autres purges**, après la réponse d'une visite, une fois par heure et par instance (`purgeLater`), juste après le compte du
   rythme. Jamais après un ordre.
3. **20 000 lignes par appel, cinq appels au plus par passage** (choix de Claude, à confirmer). Un appel de plus ne part que si le précédent était plein.
   Les nombres vivent dans `ORDER_RECEIPTS` (`packages/data/src/order-receipts.ts`).
4. **Un appareil cesse de renvoyer un ordre six jours après son premier essai** (choix de Claude, à confirmer). Il redemande la partie à la place.
5. **La page de confidentialité dit les deux** : le détail part au bout de sept jours, et tant que personne ne vient, l'effacement attend.

## L'ordre entre compter et effacer

Le compte tient la ligne de `passage_rythmes` pendant tout son travail et avance `jour` avec le même `commit` que ses résultats. L'effacement lit `jour`
sans attendre. Il lit donc soit le jour en train d'être compté, dont la veille est gardée, soit le suivant, et alors le compte est fini. `jour` ne
recule jamais. Une lecture ancienne garde une ligne de trop, jamais une de moins. Deux effacements à la fois se partagent les lignes (`skip locked`).

Si le compte prend du retard ou tombe en panne, l'effacement s'arrête à sa hauteur et le journal le dit.

## Un ordre renvoyé après huit jours

**C'était un trou.** La file d'un appareil vit en mémoire et meurt avec la page. Mais une page endormie (téléphone en veille, ordinateur fermé) garde
sa file, et réessaie au réveil avec le même identifiant. Si l'ordre avait été joué et sa réponse perdue, puis sa ligne effacée, le serveur ne le
reconnaît plus et le joue une seconde fois. Essayé avec le vrai moteur : le même toucher renvoyé après huit jours compte 1 tant que la ligne est
là, 2 quand elle n'y est plus.

Un tricheur n'y gagne rien : renvoyer un vieil ordre ou en envoyer un neuf revient au même, et le serveur le juge sur la partie du moment. Le tort est
pour un joueur honnête, dont une action se ferait deux fois.

`sendWhileKnown` (`packages/client/src/game/orderQueue.ts`) retient l'heure du premier essai de l'ordre en tête. Six jours après, il ne l'envoie plus : il
redemande la partie, et l'ordre est rangé comme refusé, avec ceux qui dépendaient de lui. Les suivants partent. Le jour de marge couvre l'attente de la
réponse et une horloge un peu fausse.

**Pourquoi pas côté serveur.** L'identifiant est tiré au hasard : il ne dit pas son âge. Le serveur devrait croire une heure envoyée par l'appareil
(B-01), ou garder tous les identifiants, donc une table sans fin (B-13).

**Ce qui reste** : une page ouverte avant cette mise en ligne, endormie plus de sept jours sur un ordre sans réponse, garde l'ancien code. Une horloge
d'appareil reculée de plusieurs jours pendant la veille aussi. Dans les deux cas, une action se ferait deux fois, avec les ressources du joueur. La tâche
R-37, qui voudrait garder la file sur l'appareil, devra garder aussi l'heure du premier essai.

## Débit, et l'arriéré du premier jour

Un passage efface 100 000 lignes au plus. Avec une seule instance et une visite par heure, cela fait 2 400 000 par jour. Un compte à 600 ordres par minute
en écrit 36 000 par heure : le débit suffit pour deux comptes de ce genre à la fois, pas pour trois. Le toucher continu le plus simple en écrit
1 200 par heure. Plusieurs instances vont plus vite. Sans aucune visite, rien ne part.

`ordres` a été vidée le 22/12/2026 (ADR 0153). Pour une sortie le 5 janvier, sept jours d'arriéré partent. Calculé, pas mesuré :

| Ce qu'il y a dans la table                | Lignes trop vieilles | Visites, une par heure au plus et par instance |
| ----------------------------------------- | -------------------: | ---------------------------------------------: |
| 100 joueurs à 200 actions par jour        |              140 000 |                                              2 |
| un compte qui touche sans arrêt en plus   |              341 600 |                                              4 |
| un compte à 600 ordres par minute en plus |            6 188 000 |                      environ 98 (quatre jours) |

## Coût

- Le lot se choisit par l'index `ordres_par_age (recu_le)` et s'efface par l'adresse des lignes (`ctid`) : le coût suit la taille du lot, jamais celle de la
  table. Un `in (select …)` aurait laissé la base relire toute la table pour un gros lot.
- Chaque appel est sa propre transaction. Les seuls verrous sont sur les lignes effacées, que personne ne relit après sept jours, sauf une partie portée
  ou un compte supprimé, qui attendent la fin du lot en cours.
- L'index ajoute une écriture par ordre. Sa création fait attendre les ordres le temps de lire la table : il est seul dans sa migration, pour la
  raison écrite dans l'ADR 0257.
- La place libérée est réemployée par les lignes suivantes ; le fichier de la table ne rétrécit pas.

## Vie privée

La page dit aussi, mieux qu'avant, ce que garde `presences`, une ligne par jour où l'on vient : la première et la dernière heure, le nombre de visites et
d'actions, le temps passé, où en est la partie, l'appareil et la langue. Elle disait seulement « Les jours où vous venez ». La durée de garde de
`presences` ne change pas ici : ces lignes restent tant que le compte existe. L'effacement à 400 jours, décidé (ADR 0018, D3), reste l'affaire de R-12.

## Avant de mettre en ligne

Le premier jour compté est le 1er janvier 2027 ; il se compte à partir du 2, à 0 h 10 (UTC). Attendre ce compte, puis lire :

```sql
select p.premier_jour, p.jour, (select count(*) from public.rythmes_joueur) as resumes,
  (select count(*) from public.ordres) as lignes, (select min(o.recu_le) from public.ordres o) as plus_vieille,
  pg_size_pretty(pg_total_relation_size('public.ordres')) as taille
from public.passage_rythmes p;
```

`jour` doit avoir dépassé `premier_jour`, et `resumes` ne pas être nul si quelqu'un a joué ce jour-là. `lignes` et `taille` disent combien de temps
les ordres attendront la création de l'index. Le lendemain de la sortie, `plus_vieille` doit avoir sept jours environ, une fois l'arriéré parti.

Les migrations passent avant le serveur (B-11). Un serveur d'avant n'appelle pas la fonction neuve. Revenir au serveur d'avant arrête l'effacement ;
les lignes parties ne reviennent pas.

## Écarté

- **Une tâche de nuit (`pg_cron`)**, que R-12 prévoyait : même raison que l'ADR 0257.
- **Effacer compte par compte**, par l'index déjà là : il faudrait retenir où l'on en est, et parcourir tous les comptes pour en trouver un en retard.
- **Garder la dernière ligne de chaque compte**, pour reconnaître l'ordre resté sans réponse : ces lignes ne partiraient jamais, et chaque passage les
  relirait toutes.
- **Un seul gros appel** : s'il dépassait la durée permise par la base, il serait annulé en entier, et le suivant aussi.

## Contrôles

- `supabase/tests/acces.sql` : sept jours justes, à la seconde ; du plus ancien au plus récent, par lots ; un jour pas encore compté et sa veille restent, et le
  compte du rythme lit alors la bonne pause ; le retard rattrapé, ils partent ; refus sans `passage_rythmes` ; paramètres refusés ; lignes lues ; plan ;
  accès refusés.
- `supabase/tests/deux-sessions-rythmes.cjs` : deux effacements à la fois ; un effacement pendant un compte.
- `packages/server/src/orderReceipts.test.ts` : une fois par heure, jamais pour un ordre, un arriéré, une panne.
- `packages/client/src/game/lateOrder.test.ts` : la page endormie huit jours, moins de six jours, l'ordre lié, toujours sans réseau.
- `packages/data/src/order-receipts.test.ts`, `packages/client/src/ui/LegalPanel.test.ts`.

**Le SQL n'a pas tourné sur ce poste** (ni Docker ni PostgreSQL) : il est relu à la main, la CI est la première à le jouer. Aucune durée n'a été mesurée.

## À confirmer par le propriétaire

- Un appareil resté endormi plus de six jours sur une action sans réponse l'oublie, au lieu de la renvoyer.
- L'effacement après une visite, donc jamais si personne ne vient ; la page de confidentialité le dit.
- 20 000 lignes par appel et cinq appels au plus par heure.
