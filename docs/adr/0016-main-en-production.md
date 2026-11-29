# ADR 0016 — main est la production, next la préproduction

Date : 2026-11-29 · État : acceptée

## Contexte

Le 29/11/2026, le propriétaire a fait la bascule annoncée par l'ADR 0003 : la branche `main` a été
remplacée par le contenu de `next`. L'ancien jeu (HTML/JS, GitHub Pages) ne vit plus que dans la
branche `archive/brouillon-v1`. Jusqu'ici, seule `next` était mise en ligne.

## Décision

- Un push sur `main` met en ligne la **production** : Cloudflare Pages, branche de production du
  projet `origins-27`, à l'adresse https://origins-27.pages.dev.
- Un push sur `next` met en ligne la **préproduction** : https://next.origins-27.pages.dev.
- Les deux déploient le serveur (migrations et fonction `jeu`) sur **le même projet Supabase** :
  le dernier déploiement fait foi. Les deux déploiements serveur passent l'un après l'autre.
- On itère sur `next` ; `main` avance quand on veut faire passer `next` en production.

## Conséquences

- Une migration poussée sur `next` touche aussi la base de la production : elle doit rester
  compatible avec le client de `main` tant que `main` n'a pas suivi.
- L'ancienne adresse GitHub Pages ne sert plus le jeu.
