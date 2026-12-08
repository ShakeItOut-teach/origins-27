# ADR 0083 — Les notifications sur le téléphone, sans bibliothèque ni service payant

Date : 2026-12-08 · État : acceptée (tâche QV-20, lot 6 du plan de qualité de vie)

## Contexte

Le propriétaire a demandé les notifications de Travian Plus (ADR 0082) : au choix du joueur, par
sorte, une attaque en route, un bouclier qui tombe dans une heure, un chantier fini. L'ADR 0013
a rendu le jeu installable pour cela ; il disait déjà : un abonnement par appareil gardé sur le
serveur, la demande d'autorisation faite après un geste du joueur, jamais à l'arrivée.

Le plan attendait une décision sur l'outil d'envoi : les clés, la fonction du serveur, la tâche
planifiée. Sans ressource payante.

## Décision

### 1. Le protocole standard du navigateur, écrit à la main

- Les notifications partent par le protocole « Web Push » des navigateurs (normes RFC 8030,
  8291 et 8292). Chaque navigateur a son service d'envoi (Google pour Chrome et Android, Apple
  pour l'iPhone, Mozilla pour Firefox). Il est gratuit et on ne peut pas s'en passer : c'est lui
  qui réveille le téléphone.
- **Aucune dépendance nouvelle.** Le chiffrement du message (RFC 8291) et la signature du
  serveur (RFC 8292) sont écrits à la main dans `packages/server/src/push.ts`, avec le calcul
  du navigateur et de Deno (`crypto.subtle`), comme la marque de l'adresse (ADR 0054). Ils sont
  testés avec l'exemple chiffré de la RFC 8291, octet par octet.
- Le message est chiffré pour le seul appareil : le service d'envoi ne lit rien. Il ne contient
  que la sorte et son texte (« Une attaque est en route »), jamais un nom, une place ou un chiffre
  de la partie.

### 2. Les clés

- La paire de clés du serveur (la « clé VAPID ») est fabriquée par le serveur lui-même la
  première fois qu'il en a besoin, puis gardée chiffrée dans le coffre de la base (Supabase
  Vault). Elle n'est ni dans le dépôt, ni dans un réglage à poser à la main.
- La clé publique est donnée à l'appareil quand il s'abonne. La paire ne sort du coffre que
  vers les deux fonctions du serveur, par le rôle de service : `jeu` en tire la clé publique
  pour la donner à l'appareil, `pousser` signe ses envois. Jamais vers un joueur.
- Si la clé change un jour, l'appareil le voit en ouvrant la fiche : son abonnement a été fait
  avec une autre clé que celle que le serveur donne. La fiche le montre alors comme éteint, et
  le geste suivant défait l'abonnement puis le refait avec la nouvelle clé. Un service d'envoi
  qui refuse un message (403 et autres codes) est seulement noté au journal, sans l'adresse :
  seuls 404 et 410 (appareil disparu, RFC 8030) retirent un abonnement.

### 3. Qui envoie, et quand

- Après chaque visite et chaque ordre accepté, le serveur demande au moteur les prochains
  instants à prévenir (`notifyMoments` dans `core`) : la fin du chantier en cours ;
  `NOTIFY.shieldLeadMinutes` minutes avant la fin du bouclier (le texte reçoit ce chiffre de
  `data`, jamais écrit en dur) ; l'instant où l'attaque d'un rival simulé devient visible (le même
  avertissement qu'à l'écran, rien pendant la nuit protégée). Il les écrit en base pour ce
  joueur, à la place des précédents, s'il a un abonnement. Une sorte que son palier n'a pas
  encore ouverte n'est jamais prévue.
- Une attaque d'un autre humain est prévenue par la base elle-même, dès qu'elle part (un
  déclencheur sur la file des attaques) ; rappelée avant l'envoi, elle ne part plus.
- Une tâche de la base (`pg_cron`, compris dans Supabase) regarde chaque minute s'il y a des
  notifications dues. S'il y en a, elle appelle la fonction `pousser` (par `pg_net`, compris lui
  aussi). Sans notification due, rien n'est appelé : la fonction ne coûte rien la nuit.
- `pousser` est une seconde fonction Supabase, sans jeton de joueur. Elle n'obéit qu'à une clé
  tirée au hasard dans la base à sa création et gardée dans le coffre : la tâche la lit et
  l'envoie, la fonction la fait vérifier par la base. Une clé qui n'a pas la forme de celle de
  la tâche (64 signes hexadécimaux) est refusée sans toucher la base.
- Sa limite de débit (règle B-08) : n'ayant pas de joueur, la base reconnaît d'abord l'appelant
  (la clé de la tâche, ou non), puis compte l'appel sur sa ligne de `appels_pousser` : une pour
  la tâche, une pour tous les inconnus, `NOTIFY.pushCallsMax` appels par minute chacune ; au-delà,
  « trop de demandes » (429). Des inconnus, même nombreux, n'entament jamais la place de la
  tâche : ils ne peuvent pas couper les notifications de tous.
- Le débit suit la file : un appel prend un lot (`NOTIFY.batch`) ; tant que le lot était plein,
  il en prend un autre, jusqu'à `NOTIFY.rounds` lots et `NOTIFY.roundsBudgetMs` (la tâche
  attend 60 s au plus). Chaque notification prise est effacée ; un abonnement que le service
  d'envoi dit disparu est retiré. Une notification prise trop tard (`NOTIFY.lateMinutes`) ne
  part plus, mais elle est comptée (`en_retard`) : si la file prend du retard, cela se voit.
- Le journal ne reçoit jamais l'adresse d'un appareil (règle B-16) : une panne d'envoi y est
  notée par le service seulement, car l'erreur du réseau, elle, contient l'adresse.
- Comme pour la marque de l'adresse, la fonction `pousser` ne fait que brancher : toute la
  logique est dans `packages/server` (règle B-04).

### 4. Le joueur choisit

- Dans « Ma partie », une ligne par sorte que son palier a ouverte, éteinte au départ. Allumer
  la première demande l'autorisation du navigateur : c'est le geste du joueur.
- Sur iPhone, le jeu doit être installé : sinon, la ligne dit comment l'ajouter à l'écran
  d'accueil. Un navigateur qui ne sait pas recevoir de notification ne montre rien.
- Tout éteindre retire l'abonnement de l'appareil. Supprimer son compte retire tous ses
  abonnements et toutes ses notifications prévues.

### 5. Ce qui est mesuré

- Les abonnés par sorte (lus dans la table des abonnements) ; par jour et par sorte : les
  notifications envoyées, les visites dans l'heure qui suit un envoi, les abonnements, les
  désabonnements, les abonnements perdus (disparus chez le service d'envoi), les notifications
  jetées en retard. Totaux sans joueur, montrés dans les statistiques du gardien. Le geste
  `notifyOpen` compte les jeux ouverts en touchant une notification.

## Conséquences

- Deux extensions de la base sont activées : `pg_cron` et `pg_net`. Elles sont fournies par
  Supabase, sans supplément.
- La CI met en ligne une seconde fonction (`pousser`), sans vérification de jeton par la
  plateforme (`verify_jwt = false`) : elle vérifie sa clé elle-même. `.github/workflows/ci.yml`
  gagne deux étapes : la mise en ligne de `pousser` (avec l'outil de Supabase en version exacte,
  règle C-18), puis un contrôle qu'un appel sans la clé de la tâche est refusé (401).
- Les tables nouvelles ont leur purge : une notification prévue part ou s'efface quand elle est
  remplacée ; les statistiques s'effacent après 90 jours ; un abonnement part avec le compte ou
  quand le service d'envoi le dit disparu.
- Le lien de la saison suivante (ADR 0029) pourra partir par le même chemin, plus tard.
