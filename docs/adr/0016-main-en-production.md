# ADR 0016 — Une seule branche : main

Date : 2026-11-29 · État : acceptée

## Contexte

Le 29/11/2026, le propriétaire a fait la bascule annoncée par l'ADR 0003 : la branche `main` a été
remplacée par le contenu de `next`. L'ancien jeu (HTML/JS, GitHub Pages) ne vit plus que dans la
branche `archive/brouillon-v1`. Deux branches de travail (`main` et `next`) prêtaient à confusion.

## Décision

- **Une seule branche : `main`.** La branche `next` est supprimée.
- Chaque push sur `main` passe toutes les vérifications, puis met en ligne le jeu sur
  Cloudflare Pages (https://origins-27.pages.dev) et le serveur sur Supabase (migrations et
  fonction `jeu`).
- Une tâche = une branche courte qui part de `main` et y revient (PR ou fusion), puis disparaît.
- Il n'y a plus de préproduction séparée.

## Conséquences

- Ce qui arrive sur `main` est en ligne dans les minutes qui suivent : `pnpm check` doit être vert
  avant chaque push.
- L'ancienne adresse de préproduction (next.origins-27.pages.dev) n'est plus mise à jour.
- L'ancienne adresse GitHub Pages ne sert plus le jeu.
