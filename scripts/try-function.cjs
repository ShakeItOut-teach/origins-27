// Essai de la fonction du serveur (supabase/functions/jeu/index.ts) hors de Supabase :
// une fausse base en mémoire, de vraies requêtes, toutes les routes. Ce fichier-là tourne
// sous Deno chez Supabase, hors de nos tests habituels : ici, on le fait tourner sous Node.
// La fonction des notifications (supabase/functions/pousser/index.ts) est essayée à la fin.
// À lancer après `pnpm server:bundle` : `pnpm server:try`.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const root = path.resolve(__dirname, "..");
/** La clé de la tâche planifiée, de la forme que la base tire : 64 signes hexadécimaux. */
const TASK_KEY = "0123456789abcdef".repeat(4);
const ts = require(path.join(root, "node_modules/typescript"));
const JETON = `e30.${Buffer.from('{"sub":"10000000-0000-4000-8000-000000000001"}').toString("base64url")}.signature`;

async function main() {
  const source = fs.readFileSync(path.join(root, "supabase/functions/jeu/index.ts"), "utf8");
  const serverUrl = pathToFileURL(path.join(root, "supabase/functions/_shared/server.js")).href;
  let js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  js = js
    .replace(
      'import { createClient } from "npm:@supabase/supabase-js@2";',
      "const createClient = globalThis.__createClient;",
    )
    .replace('"../_shared/server.js"', JSON.stringify(serverUrl));
  const out = path.join(os.tmpdir(), `o27-fonction-${String(process.pid)}.mjs`);
  fs.writeFileSync(out, js);

  // La fausse base. Un autre humain, Bob, est déjà dans l'océan.
  const BOB_CARD = {
    slot: 41,
    name: "Bobus maximus",
    hue: 200,
    tier: 4,
    zone: 0,
    scores: { power: 5000, cell: 4000, troops: 1000, loot: 0, defense: 0 },
    week: 0,
    contest: 0,
    seenAt: Date.now() - 60_000,
    family: "predation",
  };
  const calls = [];
  const surprises = [];
  const surprise = (message) => {
    surprises.push(message);
    return new Error(message);
  };
  const states = new Map();
  const seasonStart = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const outcomes = new Map();
  let slots = 0;
  let pushKey = null;
  let guardian = false;
  const moves = new Map();
  let passage = null;
  // La limite de débit : la vraie base compte ; ici elle laisse passer tant que `full` est faux.
  let full = false;
  const rpc = {
    prendre_jeton: () => !full,
    prendre_place: () => slots++,
    accueillir_joueur: () => ({ place: slots++, naissance: null, hote: null }),
    compter_amis: () => null,
    avertissements_ami: () => null,
    lire_amis: () => ({ code: null, comptes: 0, payes: 0, coffres: 0, amis: [], nouvelles: [] }),
    lire_demandes_ami: () => ({ recues: [], envoyees: [] }),
    demandes_ami_recues: () => 0,
    demander_ami: () => ({ reponse: "envoyee", neuve: true }),
    repondre_ami: () => ({ reponse: "refusee", neuve: true }),
    purger_demandes_ami: () => 0,
    purger_noms: () => 0,
    purger_signalements_nom: () => 0,
    purger_signalements: () => 0,
    purger_sanctions: () => 0,
    sanction_a_voir: () => ({ id: 3, sorte: "avertissement" }),
    noms_caches: () => [{ name: "Vilain", species: "Lycozoon abyssalis" }],
    signaler_nom: () => ({ reponse: "fait", neuf: true, espece: "Lycozoon abyssalis" }),
    lire_noms_signales: () => (guardian ? [] : null),
    retirer_nom: () => (guardian ? "fait" : null),
    lire_nom: () => null,
    choisir_nom: (a) => ({
      reponse: "fait",
      neuf: true,
      premier: true,
      nom: a.p_nom,
      choisi_le: Date.now(),
    }),
    donner_code_ami: (a) => a.p_codes[0],
    purger_nouvelles_ami: () => 0,
    purger_visiteurs: () => 0,
    compter_rythmes: () => 0,
    statistiques_rythmes: () => (guardian ? { attendu: "2027-01-06" } : null),
    // Le joueur est dans le monde 2 : la foule lue doit être celle de ce monde-là.
    monde_de: () => 2,
    enregistrer(a) {
      const current = states.get(a.p_joueur)?.version ?? 0;
      if (current !== a.p_version_attendue) return false;
      if (a.p_ordre !== null) {
        const key = `${a.p_joueur}/${a.p_ordre}`;
        if (outcomes.has(key)) return false;
        outcomes.set(key, a.p_resultat);
      }
      states.set(a.p_joueur, { etat: a.p_etat, version: current + 1 });
      return true;
    },
    noter_visite: () => null,
    noter_marque: () => null,
    noter_ordre: () => null,
    // Le compte des gestes faits à l'écran (R-141) : des totaux, sans le joueur.
    noter_gestes: () => null,
    statistiques_gestes: () =>
      guardian ? [{ jour: "2027-01-04", palier: 0, geste: "goTo", nombre: 4 }] : null,
    donner_avis: () => true,
    lire_planches: () => [{ season: 1, name: "Protomonas originis" }],
    statistiques: () => (guardian ? { joueurs: 3 } : null),
    lire_foule_du_monde: () => ({ cards: [BOB_CARD], taken: { "d:1:1:5": "2000" } }),
    lire_annonces_heros: () => [
      { name: "Bobus maximus", hero: "heros-megalodon", at: Date.now() - 1000, joueur: "secret" },
    ],
    annoncer_heros: () => null,
    montrer_vitrine: () => null,
    prendre_gisement: () => null,
    rendre_gisement: () => null,
    noter_refus: () => null,
    statistiques_ocean: () => (guardian ? { humains: 2 } : null),
    // Les combats entre humains.
    attaques_dues: () => due.splice(0),
    place_de: () => null,
    noter_attaques: () => null,
    noter_renfort: () => null,
    trouver_attaque: () => null,
    attaque_en_attente: () => true,
    renforts_de: () => [],
    regler_attaque: () => true,
    noter_espionnage: () => null,
    lire_fils: () => ({ attacks: [{ id: "a-1", status: "en_route" }], spies: [] }),
    statistiques_combats: () => (guardian ? { attaques: 1 } : null),
    // La politique des bannières et la discussion d'alliance.
    voter_chef: () => true,
    declarer_guerre: () => true,
    statistiques_alliances: () => (guardian ? { messages7j: 2 } : null),
    // La clôture de la saison (R-139) : l'effacement des saisons finies, la mesure, le podium.
    effacer_saisons_finies: () => 0,
    statistiques_cloture: () => (guardian ? { figees: 4 } : null),
    lire_podium: () => ({ podium: null, joueur: null }),
    // La part des espèces par mutation (QV-18) : 25 joueurs ont choisi, dont 10 la paroi épaisse.
    noter_mutation: () => null,
    // La mesure de la terre ferme (C-17, ADR 0115) : des totaux par saison, sans le joueur.
    noter_terre: () => null,
    noter_heros: () => null,
    noter_heros_lot: () => null,
    statistiques_terre: () => (guardian ? { landRank: { nombre: 2, quantite: 0 } } : null),
    // La mesure des héros (C-17, ADR 0135) : des totaux par saison, sans le joueur.
    statistiques_heros: () => (guardian ? { "chests:opened": { nombre: 3, quantite: 12 } } : null),
    // La mesure de la réserve de départ (C-17, ADR 0141) : des totaux par saison, sans le joueur.
    noter_reserve: () => null,
    statistiques_reserve: () => (guardian ? { "early:above": { nombre: 5, quantite: 6 } } : null),
    lire_parts_mutations: () => ({
      "": 25,
      thickWall: 10,
      fastMetabolism: 25,
      digestivePouch: 15,
      nePasLire: 3,
    }),
    // Les notifications (QV-20) : la clé du serveur gardée au premier besoin, un abonnement.
    prevoir_notifications: () => null,
    lire_cle_push: () => pushKey,
    poser_cle_push(a) {
      pushKey = a.p_cle;
      return pushKey;
    },
    lire_abonnement: () => ["build"],
    ecrire_abonnement: () => null,
    retirer_abonnement: () => null,
    lire_stats_notifications: () => (guardian ? { jours: [], abonnes: { build: 2 } } : null),
    // Le déménagement vers la nouvelle adresse (ADR 0132) : une ligne par empreinte de code,
    // liée à l'empreinte de l'appareil attendu ; la base seule décide « pris » ou « repris ».
    donner_demenagement(a) {
      moves.set(a.p_empreinte, { appareil: a.p_appareil, secret: a.p_secret, etat: "attente" });
      return null;
    },
    prendre_demenagement(a) {
      const row = moves.get(a.p_empreinte);
      if (row === undefined) return { etat: "inconnu" };
      if (row.etat !== "attente") return { etat: row.etat === "parti" ? "deja" : "annule" };
      if (row.appareil !== a.p_appareil) {
        row.etat = "annule";
        return { etat: "annule" };
      }
      row.etat = "parti";
      return { etat: "parti", secret: row.secret };
    },
    reprendre_demenagement(a) {
      const row = moves.get(a.p_empreinte);
      if (row === undefined) return "inconnu";
      if (row.etat === "parti") return "parti";
      row.etat = "annule";
      return "garde";
    },
    ouvrir_passage(a) {
      passage = { ...a, etat: "ouvert" };
      return { etat: "ouvert", code: a.p_code, expire: a.p_maintenant + a.p_duree_ms };
    },
    voir_passage: (a) => ({
      ...{ etat: a.p_code === passage?.p_code ? "ouvert" : "inconnu" },
      ...{ cle: passage?.p_cle, sel: passage?.p_sel, cree: passage?.p_maintenant },
    }),
    donner_passage(a) {
      passage.secret = a.p_secret;
      return { etat: "donne", expire: a.p_maintenant + a.p_duree_ms };
    },
    attendre_passage: () => ({ etat: "parti", secret: passage.secret, vide: true }),
    reprendre_passage: () => "parti",
    finir_passage: () => null,
    lire_stats_demenagements: () => (guardian ? { donne: 2, parti: 1, annule: 1 } : null),
    // La fonction pousser : la clé de la tâche, un lot dû, ce qui est parti.
    verifier_cle_pousser: (a) => (a.p_cle === TASK_KEY ? "ok" : "cle"),
    prendre_notifications: () => ({
      prises: 1,
      envois: [
        {
          endpoint: "https://fcm.googleapis.com/fcm/send/essai",
          p256dh:
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
          auth: "BTBZMqHH6r4Tts7J_aSIgg",
          lang: "fr",
          kind: "attack",
        },
      ],
    }),
    noter_envois: () => null,
    // Les lignes telles que la vraie fonction SQL les construit : le serveur les vérifie.
    lire_messages: () =>
      bench
        ? chat.map((text, index) => ({
            id: index + 1,
            slot: 0,
            name: "Protomonas",
            text,
            at: Date.now(),
            mine: true,
            reported: false,
          }))
        : null,
    ecrire_message(a) {
      if (!bench) return "banc";
      if (chat.length >= 2) return "trop";
      chat.push(a.p_texte);
      return "ok";
    },
    signaler_message: () => true,
    // Le Hall of Fame des saisons passées, lu avec la foule (ADR 0111) : aucun ici.
    lire_palmares: () => [],
    // Masquer, ne plus masquer, retirer (QV-14, QV-15).
    lire_masques: () => hidden.map((slot) => ({ slot, name: "Vorticella" })),
    masquer_joueur() {
      hidden.push(7);
      return "ok";
    },
    demasquer_joueur(a) {
      const at = hidden.indexOf(a.p_place);
      return at !== -1 && hidden.splice(at, 1).length > 0;
    },
    retirer_message: (a) => a.p_message === 1,
  };
  // Une attaque arrivée à l'heure du combat, dont le défenseur n'existe plus.
  let bench = true;
  const chat = [];
  const hidden = [];
  const due = [
    {
      id: "attaque-1",
      attacker: "10000000-0000-4000-8000-000000000001",
      defender: "joueur-parti",
      resolveAt: 1,
      friends: false,
    },
  ];
  const tables = new Set(["saisons", "etats_joueur", "ordres"]);
  const builder = (table) => {
    if (!tables.has(table)) throw surprise(`table inattendue : ${table}`);
    const filters = {};
    let list = null;
    const api = {
      select: () => api,
      lte(column, value) {
        filters[`${column} <=`] = value;
        return api;
      },
      order: () => api,
      limit: () => api,
      eq(column, value) {
        filters[column] = value;
        return api;
      },
      in(column, values) {
        if (table !== "etats_joueur" || column !== "joueur") {
          throw surprise(`liste inattendue : ${table}.${column}`);
        }
        list = values.flatMap((joueur) =>
          states.has(joueur) ? [{ joueur, ...states.get(joueur) }] : [],
        );
        return api;
      },
      then(resolve, reject) {
        const reply =
          list === null
            ? { data: null, error: surprise(`lecture de liste inattendue : ${table}`) }
            : { data: list, error: null };
        return Promise.resolve(reply).then(resolve, reject);
      },
      maybeSingle() {
        if (table === "saisons") {
          const season = { id: 1, debut: seasonStart, graine: 27 };
          return Promise.resolve({
            data: seasonStart <= filters["debut <="] ? season : null,
            error: null,
          });
        }
        if (table === "etats_joueur") {
          return Promise.resolve({ data: states.get(filters.joueur) ?? null, error: null });
        }
        if (table === "ordres") {
          const found = outcomes.get(`${filters.joueur}/${filters.id}`);
          return Promise.resolve({
            data: found === undefined ? null : { resultat: found },
            error: null,
          });
        }
        throw surprise(`table inattendue : ${table}`);
      },
    };
    return api;
  };
  globalThis.__createClient = () => ({
    auth: {
      getUser: (token) =>
        Promise.resolve(
          token === JETON
            ? {
                data: { user: { id: "10000000-0000-4000-8000-000000000001", is_anonymous: true } },
                error: null,
              }
            : { data: { user: null }, error: { message: "inconnu", status: 403 } },
        ),
      admin: {
        deleteUser(id) {
          calls.push(["deleteUser", id]);
          return Promise.resolve({ error: null });
        },
      },
    },
    from: builder,
    rpc(name, args) {
      calls.push([name, args]);
      if (!(name in rpc)) throw surprise(`fonction inattendue : ${name}`);
      // Comme le vrai client : un objet « thenable », qui ne part que si on l'attend.
      return {
        then: (resolve, reject) =>
          Promise.resolve({ data: rpc[name](args), error: null }).then(resolve, reject),
      };
    },
  });

  let handler = null;
  const waiting = [];
  globalThis.Deno = {
    env: { get: (name) => `faux-${name}` },
    serve(fn) {
      handler = fn;
    },
  };
  globalThis.EdgeRuntime = { waitUntil: (p) => waiting.push(p) };

  await import(pathToFileURL(out).href);
  if (handler === null) throw new Error("la fonction ne s'est pas branchée");

  const post = async (route, body, token = JETON, extra = {}) => {
    const response = await handler(
      new Request(`https://faux.test/functions/v1/jeu/${route}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...extra,
        },
        body: JSON.stringify(body),
      }),
    );
    return { status: response.status, body: await response.json() };
  };
  const check = (label, fine, detail) => {
    process.stdout.write(
      `${fine ? "OK   " : "ECHEC"} ${label}${fine ? "" : ` → ${JSON.stringify(detail)}`}\n`,
    );
    if (!fine) process.exitCode = 1;
  };
  const rpcCall = (name) => calls.filter(([n]) => n === name).at(-1)?.[1];

  const unknown = await post("etat", {}, "MAUVAIS");
  check("un inconnu est refusé", unknown.status === 401, unknown);
  check(
    "un inconnu ne prend aucun jeton de débit",
    !calls.some(([n]) => n === "prendre_jeton"),
    calls.map(([n]) => n),
  );

  const info = { lang: "fr", device: "phone", installed: true, source: "discord" };
  const visit = await post("etat", { info }, JETON, { "cf-connecting-ip": "203.0.113.7" });
  await Promise.all(waiting);
  check("etat : 200 et un état", visit.status === 200 && visit.body.state?.tier === 0, visit);
  const [first, token] = calls[0] ?? [];
  check(
    "etat : un jeton de débit est pris avant toute autre fonction de la base",
    first === "prendre_jeton" &&
      token.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      token.p_chemin === "etat" &&
      token.p_max > 0 &&
      token.p_fenetre_ms > 0 &&
      typeof token.p_maintenant === "number",
    calls.slice(0, 3),
  );
  const marked = rpcCall("noter_marque");
  const expectedMark = require("node:crypto")
    .createHmac("sha256", "faux-IP_MARK_KEY")
    .update("ip:203.0.113.7")
    .digest("hex");
  check(
    "etat : la marque de l'adresse est notée, brouillée par la clé, sans l'adresse en clair",
    marked?.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      /^\d{4}-\d\d-\d\d$/.test(marked.p_jour) &&
      /^[0-9a-f]{64}$/.test(marked.p_marque) &&
      marked.p_marque === expectedMark &&
      !JSON.stringify(marked).includes("203.0.113.7") &&
      marked.p_garder_jours > 0 &&
      marked.p_saison === 1,
    marked,
  );
  const noted = rpcCall("noter_visite");
  check(
    "etat : la visite est notée, avec ce que dit l'appareil",
    noted?.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      /^\d{4}-\d\d-\d\d$/.test(noted.p_jour) &&
      noted.p_jour_saison === 4 &&
      noted.p_palier === 0 &&
      noted.p_langue === "fr" &&
      noted.p_appareil === "phone" &&
      noted.p_installe === true &&
      noted.p_source === "discord" &&
      noted.p_planche === null &&
      typeof noted.p_saison === "number",
    noted,
  );

  check(
    "etat : la foule des autres humains accompagne l'état, avec les prises des gisements",
    visit.body.state?.crowd?.cards?.[0]?.name === "Bobus maximus" &&
      visit.body.state.crowd.taken?.["d:1:1:5"] === 2000,
    visit.body.state?.crowd,
  );
  const news = visit.body.state?.crowd?.heroNews;
  check(
    "etat : une annonce de héros dit un nom, un héros, une heure, et rien d'autre",
    news?.length === 1 && Object.keys(news[0]).sort().join() === "at,hero,name",
    news,
  );
  const shown = rpcCall("montrer_vitrine");
  check(
    "etat : la vitrine du joueur est mise à jour, sans son compte dedans",
    shown?.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      shown.p_place === visit.body.state.slot &&
      shown.p_carte?.slot === visit.body.state.slot &&
      typeof shown.p_carte.name === "string" &&
      shown.p_carte.scores?.power >= 0 &&
      !JSON.stringify(shown.p_carte).includes("10000000-0000-4000-8000-000000000001"),
    shown,
  );
  check(
    "etat : la sanction pas encore vue accompagne l'état, lue pour ce joueur et cette saison",
    visit.body.sanction?.id === 3 &&
      visit.body.sanction.sorte === "avertissement" &&
      rpcCall("sanction_a_voir")?.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      rpcCall("sanction_a_voir").p_saison === 1,
    { sanction: visit.body.sanction, lue: rpcCall("sanction_a_voir") },
  );
  const placed = rpcCall("accueillir_joueur");
  check(
    "etat : la place est prise pour ce joueur, avec la taille d'un monde",
    placed?.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      placed.p_saison === 1 &&
      Number.isSafeInteger(placed.p_taille) &&
      placed.p_taille > 0,
    placed,
  );
  const world = rpcCall("monde_de");
  const crowd = rpcCall("lire_foule_du_monde");
  check(
    "etat : la foule lue est celle du monde du joueur, bornée à sa taille et ses dix invités",
    world?.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      world.p_saison === 1 &&
      crowd?.p_saison === 1 &&
      crowd.p_monde === 2 &&
      crowd.p_taille - placed?.p_taille === 10 &&
      Number.isSafeInteger(crowd.p_prises) &&
      crowd.p_prises > 0,
    { world, crowd },
  );
  const reads = calls.filter(([n]) => n === "lire_foule_du_monde").length;
  const asked = rpcCall("attaques_dues");
  check(
    "etat : les attaques arrivées à l'heure du combat sont cherchées, celles du joueur d'abord",
    asked?.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      asked.p_saison === 1 &&
      asked.p_limite > 0,
    asked,
  );
  const closedFight = rpcCall("regler_attaque");
  check(
    "etat : une attaque dont un joueur a disparu est close, sans combat ni écriture",
    closedFight?.p_attaque === "attaque-1" &&
      closedFight.p_resultat === null &&
      Array.isArray(closedFight.p_ecritures) &&
      closedFight.p_ecritures.length === 0,
    closedFight,
  );

  const plain = await post("etat", {});
  await Promise.all(waiting);
  check(
    "etat sans détail : 200, visite notée sans langue",
    plain.status === 200 && rpcCall("noter_visite").p_langue === null,
    plain.status,
  );
  check(
    "etat sans geste : rien n'est noté dans le compte des gestes",
    rpcCall("noter_gestes") === undefined,
    rpcCall("noter_gestes"),
  );

  const gestured = await post("etat", { info, gestures: { goTo: 2 } });
  await Promise.all(waiting);
  const gestures = rpcCall("noter_gestes");
  check(
    "etat avec des gestes : 200, notés sans le joueur, avec le plafond et la durée",
    gestured.status === 200 &&
      gestures?.p_gestes?.goTo === 2 &&
      gestures.p_palier === 0 &&
      /^\d{4}-\d\d-\d\d$/.test(gestures.p_jour) &&
      gestures.p_plafond > 0 &&
      gestures.p_garder_jours > 0 &&
      !("p_joueur" in gestures),
    gestures,
  );

  full = true;
  const before = calls.length;
  const refused = await post("etat", {});
  await Promise.all(waiting);
  const after = calls.slice(before).map(([n]) => n);
  check(
    "au-delà de la limite de débit : 429, et rien d'autre n'est demandé à la base",
    refused.status === 429 &&
      refused.body.status === "tooMany" &&
      after.length === 1 &&
      after[0] === "prendre_jeton",
    { refused, after },
  );
  full = false;

  const order = await post("ordre", {
    orderId: "00000000-0000-4000-8000-000000000001",
    order: { type: "harvest", taps: 3 },
  });
  await Promise.all(waiting);
  check("ordre : 200 et accepté", order.status === 200 && order.body.outcome?.ok === true, order);
  const counted = rpcCall("noter_ordre");
  check(
    "ordre : son type est compté",
    counted?.p_type === "harvest" && counted.p_accepte === true && counted.p_palier === 0,
    counted,
  );

  const openChest = async (orderId) => {
    const reply = await post("ordre", { orderId, order: { type: "openHeroChest", count: 1 } });
    await Promise.all(waiting);
    return reply;
  };
  const early = await openChest("00000000-0000-4000-8000-000000000008");
  check(
    "les héros attendent le palier 4, après les premières troupes (ADR 0279) : refusé au palier 0",
    early.status === 200 &&
      early.body.outcome?.ok === false &&
      early.body.outcome.error === "locked" &&
      calls.every(([n]) => n !== "noter_heros_lot"),
    early.body.outcome,
  );
  const novice = "10000000-0000-4000-8000-000000000001";
  const atTierZero = states.get(novice);
  const organelles = { ...atTierZero.etat.organelles, symbiosome: 1 };
  states.set(novice, { ...atTierZero, etat: { ...atTierZero.etat, tier: 4, organelles } });
  const chest = await openChest("00000000-0000-4000-8000-000000000009");
  states.set(novice, atTierZero);
  const heroNotes = calls.filter(([n]) => n === "noter_heros_lot").map(([, a]) => a);
  check(
    "ordre des héros au palier 4, Symbiosome bâti : accepté, et le coffre ouvert est compté en un seul appel",
    chest.status === 200 &&
      chest.body.outcome?.ok === true &&
      heroNotes.length === 1 &&
      heroNotes[0]?.p_mesures?.["chests:opened"] === 1 &&
      heroNotes.every((a) => !("p_joueur" in a)),
    { chest: chest.body.outcome, heroNotes },
  );
  const grow = await post("ordre", {
    orderId: "00000000-0000-4000-8000-00000000000a",
    order: { type: "starUpHero", hero: "heros-limule" },
  });
  await Promise.all(waiting);
  check(
    "une étoile attend le palier 4 : refusé au palier 0",
    grow.status === 200 && grow.body.outcome?.ok === false && grow.body.outcome.error === "locked",
    grow.body,
  );

  check(
    "les vitrines ne sont lues qu'une fois par minute",
    calls.filter(([n]) => n === "lire_foule_du_monde").length === reads,
    reads,
  );

  const locked = await post("ordre", {
    orderId: "00000000-0000-4000-8000-000000000002",
    order: { type: "build", organelle: "nursery" },
  });
  await Promise.all(waiting);
  check(
    "ordre refusé par les règles : son motif est compté",
    locked.status === 200 &&
      locked.body.outcome?.ok === false &&
      rpcCall("noter_refus")?.p_code === locked.body.outcome.error,
    { locked: locked.body, refus: rpcCall("noter_refus") },
  );
  check(
    "un ordre qui ne récolte rien ne vide aucun gisement",
    !calls.some(([n]) => n === "prendre_gisement"),
    calls.map(([n]) => n),
  );

  const help = await post("ordre", {
    orderId: "00000000-0000-4000-8000-000000000003",
    order: {
      type: "reinforceAlly",
      attack: "00000000-0000-4000-8000-0000000000aa",
      slot: 41,
      party: { hunter: 1, armored: 0, swift: 0 },
    },
  });
  await Promise.all(waiting);
  check(
    "renforts : le serveur cherche l'attaque visée dans la file, dans le monde du joueur",
    help.status === 200 &&
      help.body.outcome?.ok === false &&
      rpcCall("trouver_attaque")?.p_attaque === "00000000-0000-4000-8000-0000000000aa" &&
      rpcCall("trouver_attaque")?.p_joueur === "10000000-0000-4000-8000-000000000001",
    { help: help.body, cherche: rpcCall("trouver_attaque") },
  );

  const moved = await post("ordre", {
    orderId: "00000000-0000-4000-8000-000000000004",
    order: { type: "moveCell", x: 3, y: -120 },
  });
  await Promise.all(waiting);
  check(
    "déplacement : le serveur demande à la file si le joueur est attaqué (R-141)",
    moved.status === 200 &&
      moved.body.outcome?.ok === false &&
      rpcCall("attaque_en_attente")?.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      typeof rpcCall("attaque_en_attente")?.p_saison === "number",
    { moved: moved.body, demande: rpcCall("attaque_en_attente") },
  );

  const feeds = await post("fils", {});
  check(
    "fils : 200, les attaques et les espionnages du banc du joueur",
    feeds.status === 200 &&
      feeds.body.attacks?.[0]?.id === "a-1" &&
      Array.isArray(feeds.body.spies) &&
      rpcCall("lire_fils")?.p_joueur === "10000000-0000-4000-8000-000000000001" &&
      typeof rpcCall("lire_fils")?.p_maintenant === "number",
    feeds,
  );

  const written = await post("discussion", { texte: "  Bravo   connard !  " });
  check(
    "discussion : le message est nettoyé avant d'entrer en base (espaces, grossièretés)",
    written.status === 200 &&
      rpcCall("ecrire_message")?.p_texte === "Bravo •••••• !" &&
      rpcCall("ecrire_message")?.p_par_minute > 0 &&
      written.body.messages?.[0]?.text === "Bravo •••••• !",
    { written: written.body, base: rpcCall("ecrire_message") },
  );
  const empty2 = await post("discussion", { texte: "   " });
  check("discussion : un message vide est refusé (400)", empty2.status === 400, empty2);
  const odd = await post("discussion", { texte: "x", autre: 1 });
  check("discussion : une demande mal formée est refusée (400)", odd.status === 400, odd);
  await post("discussion", { texte: "deux" });
  const flood = await post("discussion", { texte: "trois" });
  check("discussion : au-delà du rythme permis, 429", flood.status === 429, flood);
  const flagged = await post("discussion", { signaler: 1 });
  check(
    "discussion : signaler un message passe par la base",
    flagged.status === 200 && rpcCall("signaler_message")?.p_message === 1,
    flagged,
  );
  const masked = await post("discussion", { masquer: 1 });
  check(
    "discussion : masquer un joueur passe par la base, la liste des masqués revient",
    masked.status === 200 &&
      rpcCall("masquer_joueur")?.p_message === 1 &&
      rpcCall("masquer_joueur")?.p_max > 0 &&
      masked.body.hidden?.[0]?.slot === 7,
    masked,
  );
  const unmasked = await post("discussion", { demasquer: 7 });
  check(
    "discussion : ne plus masquer passe par la base, par la place",
    unmasked.status === 200 &&
      rpcCall("demasquer_joueur")?.p_place === 7 &&
      Array.isArray(unmasked.body.hidden) &&
      unmasked.body.hidden.length === 0,
    unmasked,
  );
  const takenBack = await post("discussion", { retirer: 1 });
  check(
    "discussion : retirer son message passe par la base, avec le délai permis",
    takenBack.status === 200 &&
      rpcCall("retirer_message")?.p_message === 1 &&
      rpcCall("retirer_message")?.p_secondes > 0,
    takenBack,
  );
  bench = false;
  const alone = await post("discussion", {});
  check("discussion : sans banc, 403", alone.status === 403, alone);

  const bad = await post("ordre", { n: 1 });
  check("ordre mal formé : 400", bad.status === 400, bad);

  const feedback = await post("avis", { rating: 4, text: " Bien ", lang: "fr" });
  const kept = rpcCall("donner_avis");
  check(
    "avis : 200, gardé avec le palier et le jour de saison",
    feedback.status === 200 &&
      kept?.p_note === 4 &&
      kept.p_texte === "Bien" &&
      kept.p_langue === "fr" &&
      kept.p_limite === 5 &&
      kept.p_jour_saison === 4,
    { feedback, kept },
  );
  const empty = await post("avis", { rating: null, text: "", lang: "fr" });
  check("avis vide : 400", empty.status === 400, empty);
  rpc.donner_avis = () => false;
  const tooMany = await post("avis", { rating: 1, text: "", lang: "fr" });
  check("avis au-delà de la limite : 429", tooMany.status === 429, tooMany);

  const museum = await post("musee", {});
  check(
    "musée : 200 et les planches",
    museum.status === 200 && museum.body.plates?.[0]?.name === "Protomonas originis",
    museum,
  );

  const podium = await post("podium", {});
  check(
    "podium avant la fermeture : 200, rien à compter, ni podium ni ligne du joueur",
    podium.status === 200 &&
      podium.body.podium === null &&
      podium.body.player === null &&
      !calls.some(([n]) => n === "monde_a_compter"),
    podium,
  );

  const shares = await post("mutations", {});
  check(
    "mutations : 200, les parts de la saison en pour cent, sans nom inconnu",
    shares.status === 200 &&
      shares.body.shares?.thickWall === 40 &&
      shares.body.shares.swiftCilia === 0 &&
      !("nePasLire" in shares.body.shares) &&
      rpcCall("lire_parts_mutations")?.p_saison === 1,
    shares,
  );

  const [[holder, held]] = states;
  states.set(holder, { ...held, etat: { ...held.etat, tier: BOB_CARD.tier } });
  const friends = await post("amis", {});
  const wished = await post("amis", { demander: 7 });
  const answered = await post("amis", { repondre: 7, accepte: false });
  const astray = await post("amis", { demander: 510 });
  const named = await post("nom", { choisir: "Mirtal" });
  const insulted = await post("nom", { choisir: "C0nnard" });
  const reported = await post("nom", { signaler: { place: 7, nom: "Vilain" } });
  const outsider = await post("noms", { retirer: 7 });
  guardian = true;
  const withdrawn = await post("noms", { retirer: 7 });
  guardian = false;
  states.set(holder, held);
  check(
    "noms : le nom vu part à la base, seul un gardien retire",
    reported.body.reported === "done" &&
      rpcCall("signaler_nom")?.p_nom === "Vilain" &&
      outsider.status === 403 &&
      withdrawn.status === 200 &&
      withdrawn.body.decided === "done",
    { reported, outsider, withdrawn },
  );
  check(
    "amis : demander et répondre passent la place visée à la base, une place impossible est refusée",
    wished.body.asked === "sent" &&
      rpcCall("demander_ami")?.p_place === 7 &&
      answered.body.answered === "refused" &&
      rpcCall("repondre_ami")?.p_accepte === false &&
      astray.status === 400,
    { wished, answered, astray },
  );
  check(
    "nom : la forme va à la base, une insulte n'y va pas",
    named.body.chosen === "done" &&
      named.body.name === "Mirtal" &&
      rpcCall("choisir_nom")?.p_forme === "mirtai" &&
      insulted.body.chosen === "insult",
    { named, insulted },
  );
  check(
    "amis : 200, un code de six signes tiré par le serveur, sans ami ni nouvelle",
    friends.status === 200 &&
      /^[A-HJKMNP-Z2-9]{6}$/.test(friends.body.code) &&
      new Set(rpcCall("donner_code_ami")?.p_codes).size > 1 &&
      friends.body.friends.length + friends.body.news.length === 0,
    friends,
  );

  const FCM = "https://fcm.googleapis.com/fcm/send/essai";
  const key = await post("notifications", { action: "read", endpoint: FCM });
  check(
    "notifications : la clé publique du serveur, fabriquée et gardée une fois, et les sortes",
    key.status === 200 &&
      /^[A-Za-z0-9_-]{87}$/.test(key.body.publicKey ?? "") &&
      key.body.kinds?.[0] === "build" &&
      typeof pushKey === "string" &&
      JSON.parse(pushKey).kty === "EC",
    key,
  );
  const subscribed = await post("notifications", {
    action: "subscribe",
    endpoint: FCM,
    p256dh:
      "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
    auth: "BTBZMqHH6r4Tts7J_aSIgg",
    kinds: ["attack"],
    lang: "fr",
  });
  check(
    "notifications : s'abonner écrit l'appareil et ses sortes",
    subscribed.status === 200 && rpcCall("ecrire_abonnement")?.p_sortes?.[0] === "attack",
    subscribed,
  );
  const elsewhere = await post("notifications", {
    action: "read",
    endpoint: "https://evil.test/x",
  });
  check(
    "notifications : une adresse d'envoi inconnue est refusée",
    elsewhere.status === 400,
    elsewhere,
  );
  check(
    "notifications : chaque visite prévoit les instants à prévenir",
    rpcCall("prevoir_notifications")?.p_joueur === "10000000-0000-4000-8000-000000000001",
    rpcCall("prevoir_notifications"),
  );
  // Le déménagement (ADR 0132), par la vraie fonction : empreintes et chiffrement de Deno.
  const { createHash, randomBytes } = require("node:crypto");
  const proof = randomBytes(32).toString("base64url");
  const device = createHash("sha256").update(proof).digest("base64url");
  const given = await post("demenagement", { donner: "RENOUVELLEMENT", appareil: device });
  check(
    "déménagement : donner rend un code, la base ne garde que son empreinte et la session chiffrée",
    given.status === 200 &&
      /^[A-Za-z0-9_-]{43}$/.test(given.body.code ?? "") &&
      ![...moves.keys()].includes(given.body.code) &&
      ![...moves.values()].some((row) => row.secret.includes("RENOUVELLEMENT")),
    given,
  );
  const stolen = await post("demenagement", {
    prendre: given.body.code,
    preuve: randomBytes(32).toString("base64url"),
  });
  check(
    "déménagement : sans le secret de l'appareil, rien n'est donné et le code est annulé",
    stolen.status === 200 &&
      stolen.body.status === "cancelled" &&
      stolen.body.session === undefined,
    stolen,
  );
  const again = await post("demenagement", { donner: "RENOUVELLEMENT", appareil: device });
  const taken = await post("demenagement", { prendre: again.body.code, preuve: proof });
  check(
    "déménagement : avec le secret de l'appareil, la session confiée revient déchiffrée",
    taken.status === 200 &&
      taken.body.status === "moved" &&
      taken.body.session?.access === JETON &&
      taken.body.session?.refresh === "RENOUVELLEMENT",
    taken,
  );
  const keptMove = await post("demenagement", { reprendre: again.body.code });
  const badMove = await post("demenagement", { prendre: "court" });
  check(
    "déménagement : un code pris ne se reprend plus, un corps mal formé est refusé",
    keptMove.status === 200 && keptMove.body.status === "gone" && badMove.status === 400,
    { keptMove, badMove },
  );
  const { createECDH } = require("node:crypto");
  const phone = createECDH("prime256v1");
  const cle = phone.generateKeys("base64url");
  const sel = randomBytes(16).toString("base64url");
  const print = createHash("sha256").update(proof).digest("hex");
  const offered = await post("passage", { ouvrir: print, cle, sel });
  check(
    "passage : l'application reçoit un code de huit chiffres",
    offered.status === 200 && /^[0-9]{8}$/.test(offered.body.code ?? ""),
    offered,
  );
  const typed = await post("passage-code", { voir: offered.body.code });
  const sent = await post("passage-code", {
    ...{ donner: offered.body.code, jeton: "RENOUVELLEMENT", recu: print },
  });
  check(
    "passage : le navigateur tape le code et donne sa partie, chiffrée pour l'application",
    typed.body.status === "open" &&
      sent.body.status === "ready" &&
      passage.secret.length > 100 &&
      !Buffer.from(passage.secret, "base64url").includes("RENOUVELLEMENT"),
    { typed, sent },
  );
  const arrived = await post("passage", { attendre: proof, choisi: false });
  const over = await post("passage", { reprendre: proof, annuler: false });
  const ended = await post("passage", { finir: proof });
  check(
    "passage : l'application la reçoit, le navigateur le sait",
    arrived.body.status === "moved" &&
      arrived.body.sealed === passage.secret &&
      over.body.status === "gone" &&
      ended.body.status === "done",
    { arrived, over, ended },
  );
  const closed = await post("stats", {});
  check("stats pour un compte ordinaire : 403", closed.status === 403, closed);
  guardian = true;
  const open = await post("stats", {});
  check(
    "stats pour un gardien : 200, avec le monde partagé",
    open.status === 200 &&
      open.body.stats?.joueurs === 3 &&
      open.body.stats.ocean?.humains === 2 &&
      open.body.stats.combats?.attaques === 1 &&
      open.body.stats.alliances?.messages7j === 2 &&
      open.body.stats.gestes?.[0]?.nombre === 4 &&
      open.body.stats.cloture?.figees === 4 &&
      open.body.stats.terre?.landRank?.nombre === 2 &&
      open.body.stats.heros?.["chests:opened"]?.quantite === 12 &&
      open.body.stats.reserve?.["early:above"]?.nombre === 5,
    open,
  );

  check(
    "stats pour un gardien : les notifications par sorte",
    open.body.stats?.notifications?.abonnes?.build === 2,
    open.body.stats?.notifications,
  );
  check(
    "stats pour un gardien : les déménagements par issue",
    open.body.stats?.demenagements?.parti === 1,
    open.body.stats?.demenagements,
  );
  const rhythms = await post("stats", { rythmes: true });
  check(
    "stats pour un gardien : le rythme des joueurs, demandé à part",
    rhythms.status === 200 && rhythms.body.rythmes?.attendu === "2027-01-06",
    rhythms,
  );

  const unsure = await post("supprimer", {});
  check(
    "supprimer sans confirmation : 400, rien n'est effacé",
    unsure.status === 400 && !calls.some(([n]) => n === "deleteUser"),
    unsure,
  );
  const gone = await post("supprimer", { confirm: true });
  check(
    "supprimer avec confirmation : 200, le compte du joueur est effacé",
    gone.status === 200 &&
      calls.some(([n, id]) => n === "deleteUser" && id === "10000000-0000-4000-8000-000000000001"),
    gone,
  );
  // La fonction pousser (supabase/functions/pousser/index.ts), avec la même fausse base.
  const pusherSource = fs.readFileSync(
    path.join(root, "supabase/functions/pousser/index.ts"),
    "utf8",
  );
  const pusherJs = ts
    .transpileModule(pusherSource, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    })
    .outputText.replace(
      /import \{ createClient \} from "npm:@supabase\/supabase-js@[0-9.]+";/,
      () => "const createClient = globalThis.__createClient;",
    )
    .replace('"../_shared/server.js"', JSON.stringify(serverUrl));
  const pusherOut = path.join(os.tmpdir(), `o27-pousser-${String(process.pid)}.mjs`);
  fs.writeFileSync(pusherOut, pusherJs);
  handler = null;
  const pushed = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (url, init) => {
    pushed.push({ url, init });
    return Promise.resolve(new Response(null, { status: 201 }));
  };
  await import(pathToFileURL(pusherOut).href);
  if (handler === null) throw new Error("la fonction pousser ne s'est pas branchée");
  const knock = (key) =>
    handler(
      new Request("https://faux.test/functions/v1/pousser", {
        method: "POST",
        headers: key === null ? {} : { "x-cle": key },
        body: "{}",
      }),
    );
  const noKey = await knock(null);
  check(
    "pousser sans la clé de la tâche : 401, rien n'est pris",
    noKey.status === 401 && pushed.length === 0,
    noKey.status,
  );
  const wrongKey = await knock("f".repeat(64));
  check(
    "pousser avec une autre clé : 401, rien n'est pris",
    wrongKey.status === 401 && pushed.length === 0,
    wrongKey.status,
  );
  const pushedReply = await knock(TASK_KEY);
  const pushedBody = await pushedReply.json();
  const sentHeaders = pushed[0]?.init?.headers ?? {};
  check(
    "pousser : le lot est chiffré, signé et envoyé, puis noté",
    pushedReply.status === 200 &&
      pushedBody.sent === 1 &&
      pushed[0]?.url === "https://fcm.googleapis.com/fcm/send/essai" &&
      sentHeaders["Content-Encoding"] === "aes128gcm" &&
      /^vapid t=/.test(sentHeaders.Authorization ?? "") &&
      rpcCall("noter_envois")?.p_envois?.attack === 1,
    { pushedBody, sentHeaders },
  );
  globalThis.fetch = realFetch;
  await Promise.all(waiting);
  check(
    "la fausse base connaît chaque fonction, table et liste que le serveur lui demande",
    surprises.length === 0,
    [...new Set(surprises)],
  );
  fs.unlinkSync(pusherOut);
  fs.unlinkSync(out);
  if (process.exitCode !== 1) {
    process.stdout.write("Fonction du serveur essayée : toutes les routes répondent.\n");
  }
}

main().catch((error) => {
  process.stderr.write(`${String(error instanceof Error ? error.stack : error)}\n`);
  process.exit(1);
});
