# ADR 0267 — Le détail des actions part après sept jours

Date : 2026-12-29 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; tout le reste est « choix de Claude, à confirmer », et la fin de cet ADR liste ce qu'il doit trancher.
Branche `purge-ordres`, partie de `prochaine-version` (`d13dd335`). Une part de la tâche R-12 du plan `docs/plans/2026-11-29-mise-aux-regles.md`.
Change en partie l'ADR 0257 (l'effacement qu'il annonçait est là ; la page de confidentialité ne dit plus que l'heure de chaque action est gardée avec la partie).
Suite des ADR 0018 (D3 : « Les reçus d'ordres traités (`ordres`) : 7 jours ») et 0214 (une purge bornée, après une visite). Précise l'ADR 0011 (un ordre rejoué rend sa première réponse, pendant sept jours au moins).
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
4. **Un appareil cesse de renvoyer un ordre six jours après son premier essai** (accepté par le propriétaire le 29/12/2026, voir « Le livre de règles »). Il redemande la partie à la place, et
   raconte l'absence comme au retour dans le jeu. L'ordre n'est pas dit refusé : l'appareil ne sait pas s'il a compté. **Une exception, acceptée elle aussi : la prise des
   coffres d'ami repart toujours.** Le serveur ne donne que les coffres qui restent, donc jamais deux fois les mêmes.
5. **La page de confidentialité le dit** : la liste des actions part au bout de sept jours, les attaques, renforts et espionnages restent plus
   longtemps, et tant que personne ne vient, l'effacement attend.

## L'ordre entre compter et effacer

Le compte tient la ligne de `passage_rythmes` pendant tout son travail et avance `jour` avec le même `commit` que ses résultats. L'effacement lit `jour`
sans attendre. Il lit donc soit le jour en train d'être compté, dont la veille est gardée, soit le suivant, et alors le compte est fini. `jour` ne
recule jamais. Une lecture ancienne garde une ligne de trop, jamais une de moins. Deux effacements à la fois se partagent les lignes (`skip locked`).

Si le compte prend du retard ou tombe en panne, l'effacement s'arrête à sa hauteur. Une panne va au journal, à chaque passage. **Un retard n'y écrit
rien** : il se lit dans les Statistiques du gardien, où le bloc « Rythme des joueurs » donne le dernier jour compté. S'il date de plus de sept jours, des
actions plus vieilles que promis attendent encore. Un passage compte 250 comptes : avec un passage par heure, ce retard ne grandit sans fin qu'à partir
de 6 000 comptes environ (calculé, pas mesuré).

## Un ordre renvoyé après huit jours

**C'était un trou.** La file d'un appareil vit en mémoire et meurt avec la page. Mais une page endormie (téléphone en veille, ordinateur fermé) garde
sa file, et réessaie au réveil avec le même identifiant. Si l'ordre avait été joué et sa réponse perdue, puis sa ligne effacée, le serveur ne le
reconnaît plus et le joue une seconde fois. Essayé avec le vrai moteur : le même toucher renvoyé après huit jours compte 1 tant que la ligne est
là, 2 quand elle n'y est plus.

Un tricheur n'y gagne rien : renvoyer un vieil ordre ou en envoyer un neuf revient au même, et le serveur le juge sur la partie du moment. Le tort est
pour un joueur honnête, dont une action se ferait deux fois.

`sendWhileKnown` (`packages/client/src/game/orderQueue.ts`) retient l'heure du premier essai de l'ordre en tête. Six jours après, il ne l'envoie plus :
l'issue est inconnue, ni acceptée ni refusée. Aucun écran ne dit « refusé », ceux qui dépendaient de lui ne partent pas, les suivants partent. Le magasin
(`store.ts`) refait la visite du retour : l'écran montre la partie du serveur et le bilan de l'absence. Sans réseau, c'est cette visite qui réessaie. Le
jour de marge couvre l'attente de la réponse et une horloge un peu fausse.

La prise des coffres d'ami échappe à cette limite : le serveur recompte ce qui reste, sous verrou (ADR 0205), et le jeu a promis que « la prise repart
toute seule ». Déjà jouée, elle prend les coffres gagnés depuis. S'il n'y en a pas, elle est refusée, et la phrase « ils ont déjà été pris » est vraie.

**Pourquoi pas côté serveur.** L'identifiant est tiré au hasard : il ne dit pas son âge. Le serveur devrait croire une heure envoyée par l'appareil
(B-01), ou garder tous les identifiants, donc une table sans fin (B-13).

**Ce qui reste** : une page ouverte avant cette mise en ligne, endormie plus de sept jours sur un ordre sans réponse, garde l'ancien code. Une horloge
d'appareil reculée de plusieurs jours pendant la veille aussi. Dans les deux cas, une action se ferait deux fois, avec les ressources du joueur. La tâche
R-37, qui voudrait garder la file sur l'appareil, devra garder aussi l'heure du premier essai.

Si d'autres actions attendaient derrière l'ordre oublié, la première part en même temps que la visite. Servie avant elle, elle repose la présence : le
bilan de l'absence peut manquer. Servie après, si sa réponse arrive la première, son effet quitte l'écran jusqu'à la réponse suivante (F-04, tâche R-36).
Le serveur ne perd rien. Un retour ordinaire avec des actions en attente a déjà ces deux défauts. Faire attendre la file est écarté : une visite qui
échoue ou qu'une autre remplace la bloquerait.

## Le livre de règles

B-05 (`docs/regles/backend.md`) disait sans limite de temps que rejouer un ordre rend la première réponse. Elle dit maintenant : sept jours au moins, et
l'appareil cesse de renvoyer avant, sauf pour la prise des coffres d'ami. La page du serveur (`packages/server/CLAUDE.md`) le dit aussi. Le
propriétaire, le 29/12/2026, à la question « Es-tu d'accord pour que […] j'ajoute ces lignes à la page de consignes du serveur et au livre de règles ? »,
« ces lignes » disant que la trace d'une action est gardée 7 jours et qu'un appareil cesse de la renvoyer après 6 jours : « Ok pour le reste ».
L'exception lui a été posée à part, le même jour : « Es-tu d'accord pour que j'écrive dans le livre de règles et dans la page de consignes du serveur que la
prise des coffres d'ami est la seule action qu'un appareil peut renvoyer après 6 jours ? » Réponse : « Oui ».

## Débit, et l'arriéré du premier jour

Un passage efface 100 000 lignes au plus. Avec une seule instance et une visite par heure, cela fait 2 400 000 par jour. Un compte à 600 ordres par minute
en écrit 36 000 par heure : le débit suffit pour deux comptes de ce genre à la fois, pas pour trois. Un compte qui touche sans arrêt dans le jeu en écrit
4 500 par heure au plus (un ordre toutes les 800 ms) ; un programme qui n'en envoie qu'un toutes les 3 secondes, 1 200. Plusieurs instances vont plus vite.
Sans aucune visite, rien ne part.

`ordres` a été vidée le 22/12/2026 (ADR 0153). Pour une sortie le 5 janvier, sept jours d'arriéré partent. Calculé, pas mesuré :

| Ce qu'il y a dans la table                | Lignes trop vieilles | Visites, une par heure au plus et par instance |
| ----------------------------------------- | -------------------: | ---------------------------------------------: |
| 100 joueurs à 200 actions par jour        |              140 000 |                                              2 |
| un compte qui touche sans arrêt en plus   |              896 000 |                                             10 |
| un compte à 600 ordres par minute en plus |            6 188 000 |                      environ 98 (quatre jours) |

## Coût

- Le lot se choisit par l'index `ordres_par_age` et s'efface par l'adresse des lignes (`ctid`) : le coût suit la taille du lot, jamais celle de la
  table. Un `in (select …)` aurait laissé la base relire toute la table pour un gros lot.
- **Cet index porte sur `(recu_le at time zone 'UTC')`, pas sur `recu_le` nu.** `compter_rythmes` cherche, compte par compte, un seul ordre rangé par
  `recu_le`. Avec peu de joueurs dans la table, la base aurait pu juger l'index nu moins cher que `ordres_par_heure` : pour un compte absent, elle aurait
  alors relu les ordres de tout le monde, et le compte, donc l'effacement, aurait pu ne plus avancer. Le compte n'emploie pas cette expression : il ne
  peut pas se servir de cet index. Avant la première analyse automatique qui suit sa création, la base connaît mal cette expression : l'effacement
  reste juste, il peut être plus lent.
- Chaque appel est sa propre transaction. Les seuls verrous sont sur les lignes effacées, que personne ne relit après sept jours, sauf une partie portée
  ou un compte supprimé, qui attendent la fin du lot en cours.
- L'index ajoute une écriture par ordre. Sa création fait attendre les ordres le temps de lire la table : il est seul dans sa migration, pour la
  raison écrite dans l'ADR 0257.
- La place libérée est réemployée par les lignes suivantes ; le fichier de la table ne rétrécit pas.
- **Écart à B-12 (« Pas de requête dans une boucle »), assumé** (choix de Claude, à confirmer) : un passage fait un à cinq appels, borne lue dans
  `ORDER_RECEIPTS.purgePasses`. Ils partent après la réponse, une fois par heure et par instance ; ni le nombre de joueurs ni l'âge de la saison ne
  relèvent cette borne. Un seul appel de 100 000 lignes risquerait d'être annulé en entier (voir « Écarté »). L'envoi des notifications fait de même
  (`NOTIFY.rounds`, ADR 0083).

## Vie privée

La page dit aussi, mieux qu'avant, ce que garde `presences`, une ligne par jour où l'on vient : la première et la dernière heure, le nombre de visites et
d'actions, le temps passé, où en est la partie, l'appareil, la langue, et si le jeu est installé. Elle disait seulement « Les jours où vous venez ». Elle dit
aussi la ligne d'`arrivees`, écrite à la toute première visite : la date et l'heure, l'appareil, la langue, et le lien ou le site d'où l'on vient. Leur durée
de garde ne change pas ici : ces lignes restent tant que le compte existe. L'effacement de `presences` à 400 jours, décidé (ADR 0018, D3), reste l'affaire
de R-12.

« Le détail des actions » est le mot du propriétaire pour `ordres`. La page dit « la liste de vos actions », parce que d'autres tables gardent plus
longtemps l'heure et le détail : `attaques`, `renforts` et `espionnages`, jusqu'à la suppression du compte au plus tard. Leur effacement 30 jours après la
saison, décidé (ADR 0018, 0020), reste aussi l'affaire de R-12.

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
  compte du rythme lit alors la bonne pause ; un compte absent ne relit pas les ordres des autres ; le retard rattrapé, ils partent ;
  refus sans `passage_rythmes` ; paramètres refusés ; lignes lues ; plan ; accès refusés.
- `supabase/tests/deux-sessions-rythmes.cjs` : deux effacements à la fois ; un effacement pendant un compte.
- `packages/server/src/orderReceipts.test.ts` : une fois par heure, jamais pour un ordre, un arriéré, une panne.
- `packages/client/src/game/lateOrder.test.ts` : la page endormie huit jours (ni double, ni faux refus, l'absence racontée), moins de six jours, l'ordre
  lié, les coffres d'ami, toujours sans réseau.
- `packages/data/src/order-receipts.test.ts`, `packages/client/src/ui/LegalPanel.test.ts`.

**Le SQL n'a pas tourné sur ce poste** (ni Docker ni PostgreSQL) : il est relu à la main, la CI est la première à le jouer. Aucune durée n'a été mesurée.

## À confirmer par le propriétaire

- Le silence du jeu quand un appareil oublie une action après six jours : il montre la partie du serveur et le bilan de l'absence, sans parler de
  l'action. Ce bilan peut manquer si une autre action attendait derrière. S'il veut une phrase : « Une action d'avant votre absence n'a peut-être pas compté. »
- L'effacement après une visite, donc jamais si personne ne vient ; la page de confidentialité le dit.
- 20 000 lignes par appel et cinq appels au plus par heure et par instance, donc l'écart à B-12 (voir « Coût »).
