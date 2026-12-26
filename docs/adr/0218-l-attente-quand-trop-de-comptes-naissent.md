# ADR 0218 — L'attente quand trop de comptes naissent sur une connexion

Date : 2026-12-26 · État : proposée ; rien ici n'est une phrase du propriétaire, tout est « choix de Claude, à confirmer ». Branche
`creation-refusee`, partie de `prochaine-version`.

Change en partie l'ADR 0214 (« Ce qu'un joueur refusé voit » : il lit maintenant ce qui se passe) et l'ADR 0216 (« Ce qui reste », deuxième point).

Aucune migration, aucun changement du serveur, aucune règle du livre changée, aucune dépendance, aucune clé de stockage nouvelle.

Fichier de la barrière touché (C-02) : `docs/regles/dette.json`, à la baisse seulement (des lignes de commentaire en moins dans `CrashScreen.tsx`).

## Contexte

La création de comptes de visiteurs est limitée à 60 par heure et par adresse (ADR 0214). Au-delà, le service des comptes répond **429**, avec
le code `over_request_rate_limit` et sans dire quand revenir (code public de `supabase/auth`, `internal/api/middleware.go`, lu le 26/12/2026 ; la
réponse n'a pas été provoquée en ligne, il aurait fallu créer des comptes). Le client la prenait pour une panne : page sombre et vide, un essai toutes
les trois secondes. Un invité par le lien d'un ami, sur le Wi-Fi d'une école, pouvait tomber dessus. F-05 demande un message.

Une panne de réseau ou de serveur, à la toute première visite, montre la même page vide. Ce n'est pas corrigé ici.

## Décision

1. **Seul un 429 à la création du compte est ce refus.** Une coupure, un 5xx, une réponse illisible ou un autre refus restent des pannes, réessayées toutes
   les trois secondes. Un 429 du jeu ou du renouvellement d'une session n'est pas concerné : ce joueur a déjà un compte.
2. **L'écran est celui qui existe déjà**, `CrashScreen`, avec une raison de plus (`crowded`) : un titre, un texte, « Recharger ». Titre : « Votre partie
   attend son tour ». Il ne promet aucune durée : le serveur n'en donne pas, et plusieurs appareils attendent peut-être la même place. Il ne paraît
   que tant qu'aucune partie n'est ouverte sur l'appareil. Il ne prend pas le focus et reste sous les fiches de la racine : le retour d'un lien par
   e-mail, ouvert sur un appareil sans compte, doit encore se lire et se fermer.
3. **Le jeu redemande toutes les quinze secondes**, au lieu de trois. Une place se libère par minute : quarante appareils qui attendent font moins de
   trois demandes par seconde au lieu de treize. Un essai refusé n'use aucune place. Revenir sur la page redemande tout de suite, et une seule attente
   court à la fois : chaque aller-retour en ajoutait une.
4. **Le message reste entre deux essais**, même si l'un échoue pour une autre raison (le joueur change de connexion). Il s'efface dès que le compte
   est créé.
5. **Le code de l'ami reste rangé** jusqu'à la première partie rendue (ADR 0216) : rien à changer, un essai le vérifie d'un bout à l'autre.
6. **Mesure (C-17)** : `crowdedSeen`, une fois par ouverture de la page, envoyé avec la première visite réussie et lu dans `/stats`. Un joueur qui
   renonce n'est donc pas compté.

## Écarté

- **Dire « dans une minute »** : faux dès que deux appareils attendent.
- **Une fiche chargée à la demande** : elle pourrait ne pas venir, sur une connexion chargée, et il faudrait la dire en panne elle aussi.
- **Un bouton « Réessayer »** à côté de « Recharger » : deux gestes pour la même chose.

## Laissé de côté : le visiteur effacé qui n'avait jamais commencé

Il lit « Votre partie ne s'ouvre plus ici » (ADR 0214), alors qu'il n'en a jamais eu. On peut le reconnaître sans rien demander au serveur ni rien
exposer : une marque posée sur la session quand l'appareil la crée, retirée à la première partie reçue. Il recevrait alors un compte neuf sans cette
fiche. C'est une autre idée (C-13), et elle change F-06, « le client ne crée jamais un compte neuf quand une session existait » : il faut son ADR et
ses essais (deux onglets, liaison par e-mail, réponse perdue). Déduire la réponse de la partie gardée sur l'appareil ne suffit pas : le retour
d'un lien par e-mail l'efface, et une vraie partie passerait pour absente. Une session d'avant cette marque garde la fiche. Le premier effacement
n'aura lieu que trente jours après la mise en ligne de l'ADR 0214.

## Contrôles

- `packages/client/src/game/crowded.test.ts` : le rythme ; l'ouverture seule, près de l'ami ; trois pannes qui ne sont pas ce refus ; une panne
  pendant l'attente ; une panne après le compte créé ; aller et revenir ; le suivi des combats ensuite ; la mesure.
- `packages/client/src/ui/SeasonGate.test.ts` : les mots dans les deux langues ; jamais sans ce refus ni par-dessus une partie ouverte.
- `packages/client/src/ui/SanctionSheet.test.ts` : l'attente reste sous les fiches de la racine.
