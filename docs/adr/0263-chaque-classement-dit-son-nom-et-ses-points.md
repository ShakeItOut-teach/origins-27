# ADR 0263 — Chaque classement dit son nom et ce qui donne des points

Date : 2026-12-29 · État : acceptée (demande du propriétaire du 29/12/2026) ; les choix d'écran sont de Claude. Branche `classement-explique`.
**Change en partie** l'ADR 0250 (sur la fiche de la ligue, le temps qui reste remplace « À minuit ») et l'ADR 0259 (la page Concours commence par le nom du concours ; le dernier a lui aussi un « ? », celui des points). **Complète** les ADR 0172 (les pages en icônes) et 0262, qui cite la demande en entier.

Changée en partie par l'ADR 0271 (30/12/2026) : les concours s'appellent « Meilleur pilleur », « Meilleur gain de puissance » et « Meilleur tueur » ; le dernier paie comme les autres.

## Contexte

> « Dans le ? Des pages on ne voit pas de quel concours il s'agit d'ailleurs.
> Et dans le classement avec l'étoile on ne sait pas ce qui fait qu'on a plus ou moins de points. Peux tu check et corriger s'il te plaît ? »

En vérifiant, deux autres défauts : la fiche de la ligue disait « À minuit », alors que le jour change à l'heure de naissance de la saison (16 h 54 à Paris
pour la saison 2) ; et le classement des duels plaçait premier un joueur qui n'en avait gagné aucun.

## Décision

1. **Le nom du classement ouvert est juste au-dessus de sa liste**, avec son « ? ». La fiche de la ligue passe avant lui, et reste à la même place d'un classement à l'autre.
2. **Le « ? » dit ce qui donne des points**, un nombre et un fait par ligne : tant par niveau d'organite, par gène, par niveau d'évolution, par zone montée, par
   cellule fille. Les nombres sont lus dans `BALANCE.power` et `BALANCE.troops`, jamais recopiés. Celui de la Puissance commence par les deux parts, la cellule et ses
   cellules filles : leur somme est la puissance affichée. Celui des Cellules filles donne la valeur de chaque type connu ; un type pas encore ouvert n'y est pas.
3. **La page Concours commence par le nom du concours**, son numéro sur quatre, ce qu'il compte et le temps qui reste. Son « ? » dit les points, la différence avec le
   Classement (la semaine, pas le total), le concours suivant, et que le dernier ne donne ni coffre ni ressource. Le « ? » des récompenses nomme aussi le concours.
   Le concours « Armée » s'appelle maintenant « Cellules filles », comme son classement (G-34).
4. **Le temps qui reste remplace « minuit »** : « Dans 3 h 20 ». L'aide et les tutos disent « chaque jour ». Les notes déjà publiées ne changent pas.
   Une note de nouveautés, `pointsTold`, l'annonce au palier des classements.
5. **Tant que personne n'a de point, personne n'a de rang** : « – », et « Personne n'a encore de point ». Cela vaut pour les six classements et pour le concours, qui n'annonce pas non plus de gain à qui n'a aucun point.

## Ce qui est vrai, vérifié dans le moteur

- `pointsLegend.test.ts` ajoute un niveau, un gène, une évolution, une zone, puis deux cellules filles de chaque type, et compare la hausse du score au nombre écrit.
- Redescendre d'une zone retire ses points, et une cellule fille perdue aussi. Le « ? » le dit pour les cellules filles, au Classement comme au Concours ; « par zone montée » le laisse entendre pour la zone.
- **Les Spécimens ne suivent pas ces lignes.** Leur score vient du jour et de leur ambition ; seule la zone y pèse pareil. Le « ? » parle donc de vos points, jamais des leurs. Il
  dit seulement, aux Duels, qu'un combat contre un Spécimen ne compte pas.

**Mesure d'usage (C-17).** `legendRanking` et `legendContestPoints` comptent les ouvertures de ces deux « ? » ; `legendLeague` et `legendContest` restent à la ligue et aux récompenses.
