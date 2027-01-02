# ADR 0015 — Le même océan : la foule des humains, entrée du moteur

Date : 2026-11-26 · État : acceptée

Changée en partie par l'ADR 0232 (27/12/2026) : un organisme simulé s'appelle « Spécimen 214 », et l'étiquette « humain » disparaît.

Complétée par l'ADR 0250 (28/12/2026) : la ligue de minuit se lit sur le jour qui s'achève.

Complétée par l'ADR 0259 (29/12/2026) : le concours de la semaine aussi se juge à son dernier instant.

Complétée par l'ADR 0261 (29/12/2026) : la vitrine garde aussi la progression aux concours finis.

Complétée par l'ADR 0271 (30/12/2026) : un concours dure trois jours ; pendant les jours sans concours, la vitrine porte le numéro du suivant.

Complétée par l'ADR 0291 (02/01/2027) : les annonces des héros rares voyagent avec la foule.

## Contexte

Le propriétaire a choisi le monde hybride (`docs/veille/2026-11-25-bilan-jeux-comparables.md`,
partie 4.1). Étape 1 : les vrais joueurs d'une saison se voient dans le même océan, sans se
combattre (`docs/specs/2026-11-26-monde-partage-etape-1-design.md`). Le moteur doit rester pur
(ADR 0009) et le serveur doit rester le seul juge (ADR 0011).

## Décision

- **Une vitrine par joueur et par saison** (`HumanCard`, calculée par `core` avec
  `humanCard`) : place, nom d'espèce, teinte, palier, zone, cinq scores, progression au
  concours, progression aux concours finis de la saison (`ended`, rangée par la base, ADR 0261),
  dernière visite. Aucun identifiant de compte. Table `vitrines`, écrite par la
  fonction du serveur après chaque réponse (`montrer_vitrine`), lue par `lire_vitrines`.
- **La foule est une entrée du calcul**, pas une partie de la sauvegarde : le serveur la pose
  sur l'état (`withCrowd`) avant d'avancer le temps ; `serializeState` ne l'écrit jamais.
  L'appareil la reçoit avec l'état et la garde jusqu'à la réponse suivante.
- **Un humain remplace l'organisme simulé de sa place** dans les classements, les ligues, le
  concours, la Gazette et l'océan. Il porte `human: true`.
- **Pas de combat entre humains à l'étape 1** : espionner ou attaquer une place humaine est
  refusé (`human`) ; un humain ne lance pas non plus d'attaque simulée.
- **Une lecture de la base par minute** au plus : la fonction garde les vitrines une minute en
  mémoire. Si la lecture échoue, le jeu continue sans foule, sauf pour passer minuit :
  la requête échoue et sera refaite (ADR 0250). Un combat dû entre humains attend de même la foule :
  la requête de l'attaquant, du défenseur ou d'un allié dont les renforts attendent ce combat est
  refusée, celle d'un autre joueur continue.

## Pourquoi

- Le moteur reste `état + ordre + maintenant + graine → nouvel état` : la foule fait partie de
  l'état reçu, comme l'heure.
- Rien n'est ajouté à la sauvegarde d'un joueur : pas de migration de parties, pas de risque de
  garder des données d'autrui dans la partie d'un autre.
- Aucun appel de plus par visite : le quota gratuit de Supabase n'est pas touché.

## Conséquences

- L'appareil prévoit avec la foule de sa dernière réponse ; un écart de rang entre deux visites
  est corrigé à la visite suivante (le serveur fait foi pour la ligue de minuit).
- Un absent garde sa dernière vitrine. Son retour au contrôle de l'ordinateur viendra avec
  l'étape 3.
- Les mémoires de calcul (`ranking`, concours, océan) prennent en compte l'empreinte de la foule
  (`crowdStamp`).
- La foule porte aussi `taken` : ce que les humains ont pris dans chaque gisement (table
  `prises`, sans colonne joueur). `depositLeft` en retire la part des autres (`othersTaken`).
  Un humain peut charger un peu trop pendant la minute où la foule n'est pas relue : accepté.
