# ADR 0257 — Mesurer le rythme de jeu, sans signaler personne

Date : 2026-12-29 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; tout le reste est « choix de Claude, à confirmer », et la fin de cet ADR liste ce qu'il doit trancher.
Branche `rythmes-mesure`, partie de `prochaine-version` (`5cbee430`). Première étape de la détection des robots.
Suite des ADR 0018 (D3 : « Les reçus d'ordres traités (`ordres`) : 7 jours » ; cet effacement vient dans une autre branche), 0054 (une donnée
personnelle gardée 30 jours et dite dans la page de confidentialité ; « la même IP seule ne fait qu'un signalement, que le propriétaire
regarde ») et 0214 (une purge bornée, après une visite).
Changée en partie par l'ADR 0267 (29/12/2026) : le détail des actions part après sept jours, sans toucher aux jours pas encore comptés ; la page de confidentialité le dit.
Aucune sauvegarde changée, aucune dépendance. Aucun appel de plus par ordre, mais une écriture d'index de plus (voir « Coût »).

## Contexte

Le jeu ne sait pas reconnaître un programme qui joue seul. Le propriétaire, mot pour mot :

> 28/12/2026. « Es-tu d'accord pour que je prépare cette détection des robots, avec un simple signalement dans ton onglet Triche et
> aucune sanction automatique ? » Réponse : « Oui pour les 39 étoiles et oui à la détection des robots ».
>
> 29/12/2026. « Oui aux quatre conseils pour la détection des robots », à ces questions :
>
> 1. « Si tu juges « Triche », que se passe-t-il ? Je conseille un avertissement, sans rien reprendre ni effacer. »
> 2. « Peut-on garder 30 jours un résumé du rythme de jeu de chaque compte ? Je conseille oui, en l'écrivant dans la page de
>    confidentialité. En échange, le détail des actions serait effacé après 7 jours, comme tu l'avais déjà décidé. »
> 3. « Deux personnes sur un même compte, est-ce de la triche ? Je conseille non. »
> 4. « Veut-on limiter ce que rapporte le toucher sans arrêt ? Je conseille de mesurer d'abord, puis de mettre une limite par jour
>    assez haute pour qu'aucun humain ne l'atteigne. »

> 29/12/2026, sur deux choix de cet ADR. « Le calcul se fait après la visite d'un joueur, pas à heure fixe. Si personne ne vient, il attend. »
> et « Un compte doit revenir au moins dix fois dans la journée pour que sa régularité compte. Un joueur occasionnel ne peut donc pas passer
> pour un robot. » Réponse : « Ça me va ».

Sans mesure, tout seuil serait une devinette, et une devinette accuserait des joueurs assidus. On mesure donc d'abord.

## Décision

1. **Un résumé par compte et par jour joué**, dans `rythmes_joueur` : la plus longue pause, le nombre de tranches de dix minutes jouées, le
   nombre de retours, et combien de retours sont espacés de la même durée. Aucune heure de jeu n'y est écrite. Le nombre d'actions n'y est pas :
   rien ne le lirait, et `presences.ordres` le compte déjà.
2. **On ne compte que les ordres reçus par le serveur** (`ordres.recu_le`), jamais les visites : une page laissée ouverte ne ressemble pas à
   quelqu'un qui joue. Aucune donnée nouvelle n'est demandée au joueur.
3. **La plus longue pause traverse minuit, et s'écrit 24 heures au plus.** Le calcul d'un jour lit aussi la veille. Au-delà de 24 heures, la durée
   exacte dirait l'heure du retour : elle n'est pas gardée.
4. **Deux retours sont « de la même durée » à 5 % près**, la fenêtre glissant sur les durées. La conception les rangeait dans des cases
   fixes : une minuterie dont l'attente tombe au bord d'une case y était coupée en deux, donc manquée. Les attentes de moins d'une minute
   (rafales) et de plus de deux heures (nuits, repas) ne comptent pas (choix de Claude, à confirmer). Un jour ne compte dans cette part que s'il
   a au moins dix retours (`RHYTHM.fewReturns`) : confirmé par le propriétaire le 29/12/2026.
5. **Gardé 30 jours au plus**, durée lue dans `RHYTHM.keepDays` et refusée au-delà par le schéma et par la base. Effacé avec le compte.
   Porté avec la partie quand un visiteur la lie à un compte.
6. **Rien d'avant la mise en ligne n'est lu.** Le premier jour compté est le troisième, en jours UTC, après la migration. La veille qu'il lit
   commence donc au moins 24 heures après elle : le site a ce temps pour être en ligne et annoncer la mesure. Les premiers chiffres se lisent
   le lendemain de ce premier jour.
7. **Le gardien voit des totaux, sans aucun nom** : le bloc « Rythme des joueurs », en bas des Statistiques, sur les sept derniers jours comptés au
   plus. Les tranches affichées servent à lire une courbe, pas à décider : 2, 4, 6 et 8 heures de pause ; 25, 50 et 75 % de retours de la même
   durée ; 6, 12 et 18 heures jouées, en moyenne par jour joué. Un compte dont aucun jour n'a dix retours va dans « Trop peu de ces retours pour le
   dire ». La conception regardait des fenêtres de quatre jours et demandait vingt retours par jour : ici sept jours, et dix retours par jour. Ces
   nombres vivent dans `RHYTHM`. Les dix retours sont confirmés (29/12/2026) ; les sept jours et les tranches restent un choix de Claude, à confirmer.
8. **Aucun signalement, aucune sanction, aucun seuil.** Voir « Où vivront les seuils ».
9. **Une note de nouveautés**, `privacyPage`, dit à tous que la page de confidentialité a changé. Le propriétaire, le 29/12/2026, à la question « Es-tu
   d'accord pour que j'ajoute les cinq lignes à la page de consignes du serveur et la phrase dans les nouveautés du jeu ? », la phrase étant présentée
   ainsi : « Elle dirait que la page de confidentialité a changé : le jeu garde 30 jours un résumé du rythme de chaque joueur, sans accuser ni punir
   personne. » Réponse : « Oui ». La note écrit « votre rythme de jeu » : « joueur » est un mot banni des nouveautés (charte G-34).

## Comment le compte se fait

`compter_rythmes` part après la réponse d'une visite, au bout de la chaîne des purges, une fois par période
(`SEASON_CLOSING.purgeEveryMinutes`) et par instance. Un ordre n'en déclenche jamais. Une panne va au journal, et la visite a déjà répondu.

- Une ligne, `passage_rythmes`, dit le jour à compter et le dernier compte vu. Deux visites à la fois : la seconde passe (`skip locked`).
- 250 comptes par appel, dans l'ordre des identifiants. Le jour avance quand il n'en reste plus.
- **Un compte se lit de minute jouée en minute jouée**, par l'index `ordres_par_heure` : le premier et le dernier ordre de chacune suffisent, puisqu'une
  attente d'une minute ou plus relie toujours le dernier ordre d'une minute au premier d'une autre. Deux lectures par minute, donc 2 880 au plus
  par compte et par jour, quel que soit son débit : un compte très rapide est mesuré comme les autres et ne peut pas bloquer le lot. Si un
  compte ne s'arrête jamais une minute de tout un jour, sa plus longue pause peut s'écrire plus courte de moins d'une minute.
- Un jour se compte dix minutes après sa fin. Le compter deux fois donne les mêmes lignes.
- Un compte en train de se supprimer est passé, sans faire échouer le lot.
- Les lignes trop vieilles partent d'abord, 250 à la fois.

**Écart avec la conception : pas de `pg_cron`** (le compte après une visite est confirmé par le propriétaire le 29/12/2026). Elle prévoyait un appel chaque nuit par la base. Le compte
rejoint plutôt les huit purges qui partent déjà après une visite (`purgeLater`), pour ne rien monter de neuf : même période, même journal, mêmes
essais, et des nombres qui viennent de `@o27/data`. D'autres purges partent autrement : celle des notifications suit une tâche `pg_cron`, qui
appelle la fonction `pousser` quand une notification est due ; celle des passages part quand un passage s'ouvre. Une tâche de nuit marcherait
aussi. Il faudrait alors écrire ces nombres une seconde fois dans la base, ou ajouter une fonction du serveur qu'elle appelle.
Le prix : sans aucune visite, rien ne se compte ni ne s'efface. Le compte reprend alors où il en était ; aucun jour n'est perdu tant que
`ordres` les garde. Si le jeu se taisait des semaines, l'effacement à 30 jours attendrait la visite suivante.

**La partie portée** suit par un déclencheur sur `etats_joueur`, et non en recopiant les 190 lignes de `porter_la_partie`. `enregistrer` ne
change jamais la colonne `joueur` : aucun coût pour un ordre. Une liaison faite pendant le compte du jour peut fausser ce seul jour.

## Ce qui n'est pas dans cette branche

- **Les réactions trop rapides à une fin de chantier** : elles demandent un brouillon de plus, écrit après certains ordres. Séparées pour que
  chaque changement se relise en dix minutes. Leurs colonnes viendront avec elles.
- **L'effacement du détail des actions après 7 jours** (ADR 0018, D3), promis en échange du résumé. La page de confidentialité ne l'annonce pas
  encore. Il devra garder tout jour pas encore compté, et la veille du premier d'entre eux, que le compte relit : `passage_rythmes.jour` donne
  ce premier jour.
- **Les signalements, l'écran Triche, la limite du toucher.**

## Où vivront les seuils

Le dépôt est public : un seuil écrit ici serait un mode d'emploi. Plus tard, ils vivront dans une table fermée de la base, écrite à la main
par le propriétaire ou à sa demande, jamais dans une migration, un essai ni un ADR (choix de Claude, à confirmer). Le bloc ne dit donc pas « combien de
comptes auraient été signalés », comme la conception le prévoyait : il faudrait un seuil dans le code.

**La façon de mesurer, elle, est publique** (dix minutes, une minute, deux heures, 5 %). Elle est écrite dans la migration, pour que le sens d'une
colonne ne change jamais sans qu'on le voie. Quelqu'un qui la lit peut brouiller son programme ; c'est pourquoi aucun signal ne suffira seul.

## Vie privée

Un résumé en dit moins que le détail déjà gardé dans `ordres`. La page de confidentialité, en français et en anglais, dit : l'heure de chaque action est
gardée avec la partie, le résumé en est tiré, ce qu'il contient, pourquoi, 30 jours, effacé avec le compte. Elle dit aussi que ce résumé ne
donne pas l'heure de jeu et ne punit personne. Les deux tables sont fermées à tous, sauf au serveur. Aucun journal ne nomme un joueur.

## Limites connues

- **Deux personnes sur un même compte** ont de courtes pauses sans programme. Ce n'est pas de la triche (réponse 3).
- **Un joueur qui dort peu, ou en équipes** a de courtes pauses. La plus longue pause sur sept jours l'atténue, sans le résoudre.
- **Toute pause de plus de 24 heures s'écrit 24 heures.** Cela ne change rien ici, où tout au-delà de huit heures se vaut.
- **Un compte arrivé pendant la période est compté à part** : sa première pause n'a pas de début connu. Il rejoint les tranches quand son jour
  d'arrivée sort de la période. Une partie portée vers un vieux compte jamais joué, ou un ancien visiteur sans action la veille du premier jour
  mesuré, peut être mal rangé.
- **Peu de joueurs** : avec trois comptes, un total désigne presque quelqu'un. Seul le gardien le lit.

## Coût

Estimé, pas mesuré : 100 à 150 octets par compte et par jour joué, environ 2 Mo pour 500 comptes. L'index de plus sur `ordres` ajoute
une écriture d'index par ordre. Sa création fait attendre les ordres le temps de lire la table, dont la taille en ligne n'est pas connue
d'ici. Elle est seule dans sa migration : dans la même que le déclencheur sur `etats_joueur`, un ordre reçu à ce moment et la migration se
bloqueraient l'un l'autre.

## Contrôles

- `supabase/tests/acces.sql` : rien d'avant la mise en ligne ; jour pas fini ; pause à cheval sur minuit, bornée à 24 heures ; minuterie, humain,
  rafales, bord des 5 % ; jour sans ordre ; compte de 57 600 ordres en un jour, dont l'essai compte les lignes lues ; lots ; compté deux fois ;
  effacement borné à 30 jours ; paramètres refusés ; partie portée ; compte supprimé ; totaux du gardien, comptes arrivés à part ; accès
  refusés ; index employés.
- `supabase/tests/deux-sessions-rythmes.cjs` : deux visites à la fois ; compte supprimé pendant le compte.
- `supabase/tests/remise-a-zero.sql` : une saison neuve garde les deux tables, ajoutées à la liste gardée de
  `supabase/operations/remise-a-zero-saison-1.sql`. Il ne tourne que dans le flux de la remise à zéro, lancé à la main (ADR 0153, point 5).
- `packages/server/src/rhythm.test.ts` : une fois par période, jamais pour un ordre, panne sans effet sur la visite ; 403 pour qui n'est pas gardien.
- `packages/data/src/rhythm.test.ts`, `packages/client/src/ui/RhythmStats.test.ts`, `LegalPanel.test.ts`.

**Le SQL n'a pas tourné sur ce poste** (ni Docker ni PostgreSQL) : il est relu à la main. La CI joue les migrations, `acces.sql` et
`deux-sessions-rythmes.cjs`. Elle ne joue pas `remise-a-zero.sql` : ses lignes nouvelles sont seulement relues.

Fichiers de la barrière (C-02) : `packages/data/package.json` gagne l'entrée `./rhythm` ; `.github/workflows/ci.yml` gagne l'essai
`deux-sessions-rythmes.cjs`. Rien n'y est retiré ni assoupli.

## Avant et après (C-16)

|                                         | Avant | Après                                                     |
| --------------------------------------- | ----- | --------------------------------------------------------- |
| Rythme de jeu connu du gardien          | rien  | quatre mesures par compte et par jour, montrées en totaux |
| Durée de garde du résumé                | –     | 30 jours                                                  |
| Appels de plus sur le chemin d'un ordre | 0     | 0                                                         |
| Joueurs signalés ou punis               | –     | 0                                                         |

## À confirmer par le propriétaire

- L'effacement du résumé à 30 jours, qui attend lui aussi une visite : la réponse du 29/12/2026 ne parle que du calcul.
- Une attente comptée entre une minute et deux heures, et « la même durée » à 5 % près.
- Les nombres du tableau : sept jours, et les tranches du point 7.
- Une journée découpée en tranches de dix minutes, une pause écrite 24 heures au plus, et rien de lu avant la mise en ligne.
- Les comptes arrivés pendant la période, comptés à part.
- Les réactions trop rapides à une fin de chantier, remises à une autre branche.
- Les seuils, plus tard, dans la base et jamais dans le dépôt.
