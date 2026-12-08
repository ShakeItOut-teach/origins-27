// Fonction Supabase (Deno) : envoie les notifications dues aux téléphones (QV-20, ADR 0083).
// Elle est appelée chaque minute par la tâche planifiée de la base, seulement quand des
// notifications sont dues, avec la clé de la tâche (en-tête `x-cle`). Toute la logique est dans
// packages/server (`createPusher`, dans notify.ts), testée sans Supabase : ce fichier ne fait
// que lire l'environnement, brancher la base, le calcul et l'envoi, et traduire la réponse en
// HTTP (règle B-04). La plateforme ne vérifie pas de jeton (`verify_jwt = false`) : la fonction
// vérifie la clé elle-même, par la base.
// `../_shared/server.js` est fabriqué par `pnpm server:bundle` avant le déploiement.
// Le journal ne reçoit que ce que `createPusher` lui donne : jamais l'adresse d'un appareil.
// Version exacte (règle C-18).
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { createPusher } from "../_shared/server.js";

function env(name: string): string {
  const value = Deno.env.get(name);
  if (value === undefined) throw new Error(`Variable manquante : ${name}`);
  return value;
}

const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false },
});

const push = createPusher({
  db: admin,
  clock: () => Date.now(),
  log: (error: unknown) => {
    console.error(error);
  },
  crypto: {
    subtle: crypto.subtle,
    random: (length: number) => crypto.getRandomValues(new Uint8Array(length)),
  },
  send: async (request) => {
    const response = await fetch(request.endpoint, {
      method: "POST",
      headers: request.headers,
      body: request.body,
      // Le temps maximal d'un envoi (règle B-15), donné par `data`.
      signal: AbortSignal.timeout(request.timeoutMs),
    });
    await response.body?.cancel();
    return response.status;
  },
});

Deno.serve(async (request) => {
  const reply = await push({ method: request.method, key: request.headers.get("x-cle") });
  return new Response(reply.body, { status: reply.status, headers: reply.headers });
});
