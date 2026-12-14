# ADR 0109 — Les connexions « sans rien à bâtir » se comptent tant que tout n'est pas au rang 20

Date : 2026-12-14 · État : accepté. Lecture de Claude des décisions 1A (ADR 0104) et 1 (ADR 0108),
pas une parole du propriétaire. Il change un contrôle : la cible « il n'est presque jamais sans
rien à bâtir » de `packages/bots/src/human.test.ts`.

## Contexte

La cible date d'avant le lot 3 : avec dix connexions par jour, le joueur présent a presque
toujours un chantier à lancer (au plus 25 connexions sur la saison où il n'a rien à bâtir ni
d'évolution à exprimer). Aucun joueur n'avait alors tous ses organites au rang 20 : la cible
mesurait les temps morts pendant la progression.

Le propriétaire a fixé depuis le moment où les très actifs finissent : vers le jour 22 à 24
(ADR 0104, 1A), puis, mot pour mot, « ralentir de 3 jours » (ADR 0108) : tout au rang 20 vers le
jour 25. Une fois tout au rang 20, il ne reste par définition rien à bâtir : les deux ou trois
derniers jours de la saison comptent alors une dizaine de connexions « sans rien à bâtir » par
jour, que la fin de saison (le tournoi des APEX, lot BP-05) doit occuper.

Mesuré avec les robots (journal d'équilibrage, 14/12/2026) : le présent a tout au rang 20 au
jour 26 ; sur la graine des tests, 26 connexions sans rien à bâtir, dont 6 avant ce jour-là (les
derniers chantiers sont en file, plus rien à commander) et 20 après. La cible ne peut tenir que
si le présent finit au jour 27, c'est-à-dire sans APEX possible pour lui, ce qui contredit
l'ADR 0108.

## Décision

1. La cible compte les connexions sans rien à bâtir **des jours où, le soir, tous les organites
   ne sont pas encore au rang 20**. Le seuil ne change pas : 25 au plus.
2. Un joueur qui n'a jamais tout au rang 20 voit toute sa saison comptée, comme avant.
3. Le temps mort après le rang 20 n'est plus mesuré par cette cible : il revient au lot de la
   fin de saison (BP-05), qui devra le mesurer à son tour.
4. Pour que la fenêtre ne devienne pas vide sans qu'on le voie, deux cibles nouvelles du même
   fichier tiennent le jour où tout est au rang 20 : le présent entre le jour 25 et le jour 27,
   le pilleur entre le jour 24 et le jour 26 (ADR 0108).

## Conséquences

- Les autres cibles du même test ne changent pas : « presque jamais à court » (3 au plus) et
  « réserve presque jamais pleine dès le jour 10 » (ADR 0080) comptent toujours toute la saison.
- Si le propriétaire choisit un jour de fin différent, les deux cibles du point 4 suivent sa
  décision, dans le même changement que les chiffres.
