// Fonction Supabase (Deno) : la porte d'entrée du jeu. Toute la logique (chemins, saison,
// adaptateurs vers la base, réponses) est dans packages/server, testée sans Supabase : voir
// `createGame` dans packages/server/src/router.ts. Ce fichier ne fait que lire l'environnement,
// créer le client Supabase, le brancher, et traduire la réponse en HTTP (règle B-04).
// `../_shared/server.js` est fabriqué par `pnpm server:bundle` avant le déploiement.
import { createClient } from "npm:@supabase/supabase-js@2";
import { createGame } from "../_shared/server.js";

function env(name: string): string {
  const value = Deno.env.get(name);
  if (value === undefined) throw new Error(`Variable manquante : ${name}`);
  return value;
}

const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false },
});

type Runtime = { EdgeRuntime?: { waitUntil: (work: Promise<unknown>) => void } };

const game = createGame({
  db: admin,
  auth: {
    getUser: (token: string) => admin.auth.getUser(token),
    deleteUser: (playerId: string) => admin.auth.admin.deleteUser(playerId),
  },
  clock: () => Date.now(),
  newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0],
  log: (error: unknown) => {
    console.error(error);
  },
  // Un travail après la réponse (la mesure d'audience) : Supabase le laisse finir.
  waitUntil: (work: Promise<unknown>) => {
    (globalThis as Runtime).EdgeRuntime?.waitUntil(work);
  },
  // La clé de la marque brouillée de l'adresse (R-142b) : sans elle, aucune marque n'est faite.
  markKey: Deno.env.get("IP_MARK_KEY"),
  signer: crypto.subtle,
  // Le calcul des notifications (QV-20, ADR 0083) : la clé publique du serveur, fabriquée une fois.
  push: {
    subtle: crypto.subtle,
    random: (length: number) => crypto.getRandomValues(new Uint8Array(length)),
  },
  // Le déménagement vers la nouvelle adresse (ADR 0132) : empreinte et chiffrement du code.
  move: {
    subtle: crypto.subtle,
    random: (length: number) => crypto.getRandomValues(new Uint8Array(length)),
  },
  passage: {
    subtle: crypto.subtle,
    digest: (algorithm: string, data: Uint8Array) => crypto.subtle.digest(algorithm, data),
    random: (length: number) => crypto.getRandomValues(new Uint8Array(length)),
  },
});

Deno.serve(async (request) => {
  const reply = await game({
    method: request.method,
    path: new URL(request.url).pathname,
    authorization: request.headers.get("Authorization"),
    // Jamais `x-forwarded-for`, que le client peut écrire. Un `cf-connecting-ip` venu du client
    // est refusé par la plateforme (contrôle du 04/12/2026, spécification R-142, partie 13).
    address: request.headers.get("cf-connecting-ip"),
    body: () => request.json().catch(() => null),
  });
  return new Response(reply.body, { status: reply.status, headers: reply.headers });
});
