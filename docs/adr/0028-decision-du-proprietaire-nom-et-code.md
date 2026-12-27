# ADR 0028 — Les décisions du propriétaire : un nom et un code, Discord, l'heure, le podium APEX

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 24/12/2026 : pour inviter un ami, un lien et un QR code remplacent le nom et le
code (ADR 0186).

Mise à jour du 01/12/2026 : le propriétaire a répondu ensuite sur les amis, les déplacements et
la notification (ADR 0029). La liste « Ce qui reste à préciser pour R-139 » de l'ADR 0029
remplace celle-ci.

Mise à jour du 03/12/2026 : pour « Le podium APEX », le propriétaire a choisi ensuite « Un par
lignée » (ADR 0056, section 4) ; la puissance classe toujours, dans chaque lignée.

Remplacé en partie par l'ADR 0228 (27/12/2026) : « un nom et un code » devient un nom que deux joueurs ne peuvent pas porter, sans code ;
il se choisit dans le jeu et reste d'une saison à l'autre.

## Contexte

L'ADR 0027 laissait ouvert, au point 4 de sa liste « Ce qui reste à préciser pour R-139 », la
façon de reconnaître un joueur : son ami doit pouvoir le désigner à l'inscription (question
15), et le podium APEX doit écrire « par X » (question 12). On a conseillé au propriétaire un
nom choisi par le joueur, suivi d'un code donné par le jeu (par exemple « Thierry#4821 »), et
on lui a posé la question : « Pour reconnaître un joueur : un nom libre avec un code, ou un nom
unique ? »

On lui a ensuite présenté les deux lectures possibles de sa réponse (a et b ci-dessous), et
reposé deux points de la liste de l'ADR 0027 (l'heure de Paris, le rang du podium APEX). Il a
répondu à chacun en citant la question.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent ouvert. Ce
qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de comprendre
ses mots : elle reste à lui faire confirmer.

## Le nom et le code

Réponse : « nom + code et ça peut etre aussi son discord »

- Chaque joueur a un nom qu'il choisit, suivi d'un code donné par le jeu. Deux joueurs peuvent
  choisir le même nom ; le code les distingue. C'est ce nom et ce code qu'on donne pour
  s'inscrire comme ami, et que montre le podium.
- « ça peut etre aussi son discord » : le joueur peut aussi se faire reconnaître par son
  Discord. Deux lectures lui ont été présentées :
  - **lecture a** : il peut écrire son pseudo Discord comme nom, à la main ;
  - **lecture b** : il peut relier son compte Discord au jeu, qui reprend alors son nom
    Discord, et s'en servir pour se connecter.

## Discord

Question citée : « b. Il relie son compte Discord au jeu, qui reprend son nom Discord, et il peut
ensuite se connecter avec Discord au lieu de l'e-mail. Cette connexion n'existe pas encore : il
faudrait la construire. L'ancien jeu l'avait prévue, mais je n'ai pas vérifié si elle a été
activée. » Réponse : « ca avait été fait de mémoire »

- Décision : c'est la lecture b. Le joueur peut relier son compte Discord, le jeu reprend son
  nom Discord, et il peut se connecter avec Discord.
- Son souvenir : la connexion par Discord avait été faite dans l'ancien jeu.
- Fait : l'ancien jeu en avait le code. `cloudDiscord` dans `js/28-compte.js` (branche
  `archive/brouillon-v1`) appelle `signInWithOAuth({provider:"discord", …})`, et le bouton
  ne se montre que si Discord est activé dans Supabase (`cloudProviders`, qui lit
  `/auth/v1/settings`). Le dépôt ne dit pas si Discord a été activé dans le projet Supabase de
  l'ancien jeu ; `docs/SUPABASE.md` de la même branche décrit comment le faire.

## L'heure

Question citée : « Les 8 h sont-elles l'heure de Paris ». Réponse : « oui ».

- Décision : une saison ouvre le 1er du mois à 8 h, heure de Paris, et ferme le 28 à 8 h,
  heure de Paris. L'heure suit le passage à l'heure d'été et d'hiver.

## Le podium APEX

Question citée : « Le podium APEX se classe-t-il par la puissance, avec les troupes tuées
affichées à côté ? » Réponse : « oui ».

- Décision : les APEX se classent par leur puissance à la fermeture ; les troupes qu'ils ont
  tuées sont montrées à côté, sans compter pour le rang.

## Faits

- **Correction de l'ADR 0027.** Sa réponse 12 dit « un joueur n'a pas de nom dans le jeu
  aujourd'hui ». C'est inexact. Un joueur n'a pas de nom qu'il choisit, mais les autres le
  voient sous le nom de son espèce, que le jeu fabrique à partir de ce qu'il a fait
  (`species.text` : « Le nom de votre espèce vient de ce que vous avez fait de votre cellule :
  ses gènes, la zone où elle vit, sa bannière. »). La vitrine du joueur, que voient les autres,
  porte ce nom : `humanCard` y met `speciesOf(state).name` (`packages/core/src/vitrine.ts`),
  et `HumanCard.name` est décrit comme « Le nom de son espèce. »
  (`packages/core/src/types/crowd.ts`). Le classement le montre (`row.name` dans
  `packages/client/src/ui/RankingSheet.tsx`), et la discussion du banc le recopie depuis la
  vitrine (`v_moi ->> 'name'` dans `supabase/migrations/20261128000001_politique_et_discussion.sql`). Il
  change avec la partie et peut être le même pour deux joueurs : il ne peut donc pas servir à
  désigner un ami.
- Le jeu ne relie aujourd'hui aucun compte Discord. Il ne propose que l'e-mail
  (`packages/client/src/game/accountLinks.ts`) et un lien vers le serveur Discord du jeu
  (`DISCORD_URL` dans `packages/client/src/game/config.ts`).
- L'ancien jeu prévoyait une connexion par Discord, à activer plus tard (`README.md` de la
  branche `archive/brouillon-v1` : « Discord dès qu'il sera activé »).

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0027.

1. Le 2e et le 3e ont-ils aussi une apparence argent et bronze (ADR 0027, réponse 5) ?
2. Arriver avec un ami : même monde, près de lui, puis dans son alliance au jour 9 ? Le
   déplacement une fois par saison est-il gardé ?
3. La notification « tout court » : celle du téléphone ou du navigateur ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139.

## Conséquences

- Le nom et le code entrent dans R-139. Ils seront conçus avant d'être construits : où le
  joueur choisit son nom, ce qui est refusé (longueur, mots injurieux), et comment on le
  signale, comme on signale un message de la discussion.
- Le nom d'espèce reste : il dit ce qu'est l'organisme, le nom choisi dit qui le joue.
- La connexion par Discord (lecture b) est un service extérieur de plus pour les comptes : elle
  aura son ADR. Elle demande une application Discord, créée par le propriétaire sur le site de
  Discord ; son code secret reste chez lui et ne passe jamais par un agent.
