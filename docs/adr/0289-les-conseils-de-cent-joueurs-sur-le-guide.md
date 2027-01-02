# ADR 0289 — Décision du propriétaire : les conseils de cent joueurs sur le guide du départ

Date : 2027-01-02 · État : décidé par le propriétaire (02/01/2027) ; ce qui n'est pas entre guillemets
est de Claude, et reste à lui confirmer. Change en partie l'ADR 0279 (les coffres du départ, la fenêtre de fin),
l'ADR 0283 (ses phrases, et la bande : un fil, un mot quand un toucher est refusé), l'ADR 0288 (point 2, le mot de
l'onglet s'étend à toutes les phrases), l'ADR 0235 (« Non merci » se repropose une fois) et l'ADR 0166
(pendant le guide, le lot s'ouvre d'un coup après le premier coffre).
Changé en partie par l'ADR 0290 (02/01/2027) : « Finir » est codé sur la plaque, et le classement s'ouvre au jour 2.

## Contexte

Cent joueurs imaginés par des IA, qui ne savaient rien du jeu, ont joué son début. Les conseils viennent de ce
qui les a arrêtés ou fait hésiter. Le propriétaire, le 02/01/2027, mot pour mot, devant la liste des conseils :

> « Change toutes les recommandations proposées elles sont cohérentes »

puis :

> « Suivons les conseils des 100 joueurs »

## Décision

1. **Les coffres.** Le premier s'ouvre en grand, avec son explication. Ensuite le bouton blanc est celui qui ouvre
   tous les autres du lot, c'est lui que la petite cellule montre, et le bilan explique les essences.
   Le second lot s'ouvre d'un coup. Sur la page des coffres, pendant cette étape, ce bouton est le blanc et le seul qui
   réponde : sur neuf joueurs rejoués le 02/01/2027, cinq avaient continué d'ouvrir un par un, et les deux arrêtés là
   n'avaient jamais touché « Ouvrir les 10 ». Dans la scène, « Ouvrir le suivant » reste à côté et répond. Hors du guide, rien ne
   change. Le contenu et les chances sont les mêmes.
2. **Le mot de l'onglet.** Quand il faut changer d'onglet, la phrase reprend le mot écrit dessus : « Dans Carte, récoltez du
   sucre. » Un essai compare les deux textes, en français et en anglais.
3. **Un toucher refusé parle.** La phrase laisse sa place 1,6 seconde à « D'abord ce qui est entouré. », ou à
   « Attendez leur retour. » pendant un trajet. Un lecteur d'écran l'entend une fois, puis plus avant
   10 secondes.
4. **« Non merci ».** Après une minute de jeu visible sans rien qui avance, la bande demande « Voulez-vous un peu
   d'aide ? », avec les deux mêmes réponses. Une seule fois par partie, sans bloquer le jeu ; elle s'en va
   dès que le joueur avance seul. Le second « Non merci » est définitif.
5. **Comment on gagne.** La fenêtre de fin dit les jours qui restent vraiment et le but. Elle y ajoute la place du joueur
   et la prochaine à prendre, lues comme dans l'onglet Saison, seulement quand le classement est ouvert
   (règle n° 1). L'identité de l'APEX n'est jamais dite (B-18).
6. **Les mots simples d'abord.** Une partie neuve commence avec eux ; la question reste à sa place. Une partie
   en cours garde son choix, et les vrais termes si elle n'a rien choisi. Le Noyau et l'APEX gardent leur nom
   dans les deux.
7. **Où on en est.** Neuf traits au bas de la bande, un par grande étape : épais quand elle est atteinte, fin sinon. Le nom
   de la bande dit « étape 3 sur 9 » au lecteur d'écran.
8. Sous 360 px de large, la petite cellule passe de 52 à 40 px, pour tenir dans un onglet sans toucher son nom.

« Finir » directement sur le chantier, dernier conseil, n'est pas codé : ses dessins attendent le choix du propriétaire.

## Conséquences

- Le guide finit d'habitude avant que le classement s'ouvre (palier 7) : la place ne se lit alors pas.
  La montrer plus tôt demande de changer la table de déblocage, donc un accord.
- Trois gestes de plus à compter : l'aide reproposée, l'aide reprise, un toucher à côté (C-17).
- Ni ordre, ni sauvegarde, ni serveur ne changent.
- La fiche de l'espèce et celle des crises se chargent à la demande, pour que le premier chargement garde son plafond.

## Écarté

- Ouvrir tous les coffres sans montrer le premier : c'est lui qui apprend ce qu'est un héros.
- Une phrase de plus sous la bande pour dire où l'on en est : une ligne de plus à lire, et le jeu se décale.
