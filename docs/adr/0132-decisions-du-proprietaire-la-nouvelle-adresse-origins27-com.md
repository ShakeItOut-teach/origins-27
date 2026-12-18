# ADR 0132 — Décisions du propriétaire : la nouvelle adresse, origins27.com

Date : 2026-12-18 · État : proposé (à accepter par le propriétaire). Le choix du nom est du
propriétaire ; tout le reste (la façon de déménager, le code, l'ancienne adresse) est une
proposition de Claude, marquée comme telle. Il change un fichier de la barrière :
`.github/workflows/ci.yml` (règle C-02). Il ajoute une table et un chemin du serveur
(`demenagement`), sans dépendance nouvelle.

## Contexte

Le propriétaire a acheté un nom de domaine chez Cloudflare pour le lancement du jeu, et l'a relié
au projet Cloudflare Pages `origins-27` le 18/12/2026. À la question « .com, .fr, ou les deux ? »,
il a répondu, mot pour mot : **« origins27.com seul »**.

Le jeu répondait jusqu'ici à https://origins-27.pages.dev (ADR 0016). Il répond maintenant aux
deux adresses. Mais la session d'un joueur vit dans le stockage de son navigateur
(`localStorage`, `packages/client/src/game/session.ts`), et ce stockage est propre à chaque
adresse : un simple renvoi de l'ancienne adresse vers la nouvelle ferait repartir de zéro chaque
joueur qui n'a pas lié sa partie à un courriel. Une session Supabase ne se copie pas non plus sans
précaution : un jeton de renouvellement déjà servi, présenté de nouveau, fait tomber toute la
session (rotation des jetons de Supabase).

## Décision du propriétaire

1. Le jeu a une seule adresse : **https://origins27.com**. Pas de `.fr`.

## Propositions de Claude

2. **Le visiteur sans partie** qui arrive sur l'ancienne adresse (ou sur `www.origins27.com`) part
   tout de suite pour la même page de la nouvelle, chemin et requête gardés (`?s=` mesure la
   source, `visit.ts`). Si le lien n'avait pas de `?s=`, le site qui l'avait amené part avec lui en
   `?s=` : sans cela, la nouvelle adresse ne verrait que l'ancienne comme source. Le renvoi se fait
   dans la page (`packages/client/src/addressBoot.ts`) : Cloudflare Pages ne sait pas renvoyer
   selon l'adresse demandée sans un réglage du compte, et seule la page sait s'il y a une partie.
   Les pages de présentation, sans partie, partent aussi tout de suite (`make-presentation.cjs`).

3. **Le joueur avec une partie** l'emporte, par un code à usage unique fait par le serveur
   (`packages/server/src/move.ts`, migration `20261218000001_demenagement_de_l_adresse.sql`) :
   1. l'ancienne adresse renouvelle sa session, la confie au serveur (`{ donner }`) et reçoit un
      code de 32 octets tirés au hasard, valable 5 minutes ;
   2. elle garde de côté la session confiée et le code, oublie sa session, puis ouvre la nouvelle
      adresse avec le code dans le fragment : `https://origins27.com/#demenagement=<code>` ;
   3. la nouvelle adresse efface aussitôt le fragment (`history.replaceState`), puis échange le
      code (`{ prendre }`) contre la session.
      Le fragment est choisi parce qu'il n'est jamais envoyé à un serveur, ni dans l'en-tête
      `Referer` ; il est effacé avant le premier appel, et le code ne sert qu'une fois et peu de
      temps. La base ne garde que l'empreinte du code (SHA-256) et la session chiffrée par lui
      (AES-GCM) : sans le code, ce qu'elle garde ne s'ouvre pas.

4. **Un code est pris OU repris, jamais les deux** : la base en décide sous un verrou. La
   session ne sert jamais aux deux adresses à la fois, donc jamais de jeton présenté deux fois.
   - Pris : la nouvelle adresse a la partie. Le compte vide qu'elle avait ouvert est supprimé
     (il garderait une place dans un monde).
   - Une réponse perdue en route se redemande par le même compte, tant que le code vaut.
   - Une vraie partie déjà ouverte à la nouvelle adresse (un courriel, ou une récolte) n'est
     jamais écrasée : le code est annulé (`conflit`), et chacune reste où elle est. C'est la même
     garde que `transferer`.
   - Trop tard (code périmé), ou annulé : la fenêtre ramène à l'ancienne adresse, qui demande au
     serveur ce qu'est devenu son code (`{ reprendre }`) ; jamais pris, il est annulé pour de
     bon, et l'ancienne adresse reprend sa session. Elle ne relance pas le déménagement toute
     seule : le joueur le relance par « Emporter ma partie ».
   - Si le jeton confié a expiré (au-delà d'une heure), l'ancienne adresse ne peut plus demander :
     elle ne reprend sa session que si la nouvelle lui rapporte ce même code, annulé par le
     serveur (`#demenagement-annule=<code>`) ; sinon, elle renvoie le code à la nouvelle adresse,
     qui pose la question pour elle.
   - Pas de réseau : rien n'est décidé, la fenêtre propose de réessayer.

5. **Les notifications** sont liées à l'adresse (un abonnement par programme de mise en réserve).
   Avant de partir, l'ancienne adresse désabonne l'appareil, chez le serveur puis chez le
   navigateur : sans cela, il les recevrait deux fois une fois rallumées à la nouvelle adresse. La
   fenêtre d'arrivée dit de les rallumer, et de réinstaller le jeu sur l'écran d'accueil (une
   application installée est liée à son adresse). Le serveur signe ses envois au nom de
   `https://origins27.com` (`notify.ts`).

6. **Les liens par courriel** reviennent à l'adresse d'où ils ont été demandés
   (`window.location.origin`). La CI ajoute `https://origins27.com` et `https://www.origins27.com`
   aux adresses autorisées de Supabase, en gardant l'ancienne pour les liens déjà envoyés. Un lien
   qui revient à l'ancienne adresse s'y ouvre ; la partie déménage à la visite suivante.

7. **L'ancienne adresse reste en ligne**, sans limite de date : c'est elle qui fait déménager les
   parties et qui renvoie les vieux liens. La fermer serait une décision du propriétaire.

8. **La CI** vérifie, après la mise en ligne, que les deux adresses répondent ; le nom en `www.`
   y entrera quand il répondra.

## Ce qui reste au propriétaire

- Dans Supabase (Authentication › URL Configuration), « Site URL » : `https://origins27.com`.
- Le nom `www.origins27.com` ne répond pas (aucun enregistrement DNS le 18/12/2026) : le relier
  dans Cloudflare, ou le renvoyer vers `origins27.com` par une règle de redirection (gratuite).

## Conséquences

- Une table de plus (`demenagements`), purgée : secrets vidés au bout d'une heure, lignes
  effacées au bout de 30 jours ; un compte supprimé emporte ses lignes.
- Un chemin de plus (`demenagement`), limité à 10 demandes par minute et par joueur.
- Un joueur qui a déjà joué aux deux adresses dans le même navigateur garde deux parties : celle
  de l'ancienne adresse continue là-bas, la fenêtre le dit.
- Un essai accéléré (`?vitesse=`) gardé seulement sur l'appareil, à l'ancienne adresse, ne suit
  pas : il n'est pas sur le serveur.
- L'application Android de la branche `app-mobile-essai` embarque le jeu et l'ouvre sous
  `https://localhost` : elle n'est pas concernée par le déménagement.
