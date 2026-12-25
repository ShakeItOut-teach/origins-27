# data — les données du jeu

Équilibrage, table de déblocage, textes français et anglais. Aucune logique.

- Toute donnée est validée par un schéma ; une donnée invalide fait échouer les tests.
- Préférer une formule à peu de paramètres à un tableau rempli à la main.
- La table de déblocage est la source unique : chaque ordre et chaque élément d'interface
  appartient à exactement un palier. Seule exception : un ordre construit mais pas encore
  ouvert n'est dans aucun palier ; il attend dans `UNOPENED_ORDERS` et le moteur le refuse à
  tous (ADR 0077).
- Un texte existe toujours en français et en anglais, en mots simples.
- Le nom d'un geste compté, une statistique ou un mot de « Triche » va dans `i18n/<langue>/guard-*.ts`
  (entrée `@o27/data/guard`), jamais dans les tables communes (ADR 0202).
- Tout changement de chiffre est noté dans `docs/equilibrage/journal.md` avec la mesure avant et après.
