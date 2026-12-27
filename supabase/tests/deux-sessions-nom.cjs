const { spawn } = require("node:child_process");

const BASE = process.argv[2];

const id = (n) => `00000000-0000-4000-8000-00000ab200${String(n)}`;
const MEME = { un: id(11), deux: id(12) };
const ONGLETS = { un: id(13) };
const REJEU = { un: id(14) };
const SUPPRIME = { un: id(15) };
const PASSE = { visiteur: id(16), compte: id(17) };
const VITRINE = { un: id(18) };
const RENDU = { visiteur: id(19), autre: id(20) };
const JOUEURS = [MEME, ONGLETS, REJEU, SUPPRIME, PASSE, VITRINE, RENDU].flatMap((comptes) =>
  Object.values(comptes),
);
const VISITEURS = [PASSE.visiteur, RENDU.visiteur];
const SAISON = `(select s.id from public.saisons s where s.debut = '2000-04-01')`;
const VERROU = 146;

function sql(texte) {
  return new Promise((resolve, reject) => {
    const psql = spawn("psql", [BASE, "-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1"]);
    let rendu = "";
    let erreurs = "";
    psql.stdout.on("data", (morceau) => (rendu += String(morceau)));
    psql.stderr.on("data", (morceau) => (erreurs += String(morceau)));
    psql.on("error", reject);
    psql.on("close", (code) => {
      if (code === 0) resolve(rendu.trim());
      else reject(new Error(erreurs.trim() || `psql s'arrête avec le code ${String(code)}`));
    });
    psql.stdin.end(texte);
  });
}

const jusqua = (condition, echec) => `
do $$
begin
  for essai in 1..200 loop
    if ${condition} then
      return;
    end if;
    perform pg_sleep(0.05);
  end loop;
  raise exception 'ECHEC : ${echec}';
end;
$$;`;

const SIGNAL = `do $$ begin perform pg_advisory_xact_lock(${String(VERROU)}); end; $$;`;
const AUTRE_ATTEND = jusqua(
  `exists (select 1 from pg_locks l
      where not l.granted and pg_backend_pid() = any (pg_blocking_pids(l.pid)))`,
  "la seconde session n''attend pas la première",
);
const AUTRE_TIENT = jusqua(
  `exists (select 1 from pg_locks l
      where l.locktype = 'advisory' and l.objid = ${String(VERROU)} and l.granted)`,
  "la première session n''a rien verrouillé",
);

const PREPARER = `
insert into auth.users (id, is_anonymous) values
  ${JOUEURS.map((un) => `('${un}', ${String(VISITEURS.includes(un))})`).join(", ")};
insert into public.saisons (debut, graine) values ('2000-04-01', 9);
insert into public.places (joueur, saison, monde, place)
  values ('${VITRINE.un}', ${SAISON}, 1, 1);
insert into public.etats_joueur (joueur, saison, etat, version) values
  ('${PASSE.visiteur}', ${SAISON}, '{"tier":4,"counters":{"harvests":3}}', 1);
insert into public.noms (joueur, nom, forme) values ('${PASSE.visiteur}', 'Passe', 'passe');
insert into public.noms (joueur, nom, forme, choisi_le) values
  ('${RENDU.visiteur}', 'Rendu', 'rendu', now() - interval '61 days');`;

const NETTOYER = `
delete from auth.users where id in (${JOUEURS.map((un) => `'${un}'`).join(", ")});
delete from public.saisons s where s.debut = '2000-04-01';`;

const choisir = (joueur, nom) => `
  select r ->> 'reponse', r ->> 'neuf', r ->> 'nom' from public.choisir_nom(${SAISON},
    '${joueur}', '${nom}', '${nom.toLowerCase()}', 7, 7, 2) r;`;

const montrer = (joueur) => `
  select public.montrer_vitrine('${joueur}', ${SAISON}, 1, '{"name":"Lycozoon abyssalis"}');`;

const porte = (joueur) => sql(`select n.nom from public.noms n where n.joueur = '${joueur}';`);

async function ensemble(premiere, seconde) {
  const fins = await Promise.allSettled([
    sql(`begin; ${premiere} ${SIGNAL} ${AUTRE_ATTEND} commit;`),
    sql(`${AUTRE_TIENT} ${seconde}`),
  ]);
  const ratee = fins.find((fin) => fin.status === "rejected");
  if (ratee !== undefined) throw ratee.reason;
  return fins.map((fin) => fin.value).join(", ");
}

function attendu(essai, rendu, voulu) {
  if (rendu !== voulu) throw new Error(`ECHEC : ${essai} : ${rendu}, au lieu de ${voulu}`);
}

const ESSAIS = {
  "deux joueurs demandent le même nom au même instant : un seul l'obtient": async (essai) => {
    const rendus = await ensemble(choisir(MEME.un, "Mirtal"), choisir(MEME.deux, "Mirtal"));
    attendu(essai, rendus, "fait|true|Mirtal, pris|false|");
    attendu(essai, await porte(MEME.deux), "");
  },
  "un joueur choisit deux noms dans deux onglets : le premier seul": async (essai) => {
    const rendus = await ensemble(choisir(ONGLETS.un, "Corail"), choisir(ONGLETS.un, "Velum"));
    attendu(essai, rendus, "fait|true|Corail, trop_tot|false|Corail");
  },
  "la même demande part deux fois : un seul nom neuf": async (essai) => {
    const rendus = await ensemble(choisir(REJEU.un, "Nacre"), choisir(REJEU.un, "Nacre"));
    attendu(essai, rendus, "fait|true|Nacre, fait|false|Nacre");
  },
  "un compte se supprime pendant qu'il choisit : aucun nom ne reste": async (essai) => {
    const rendus = await ensemble(
      `delete from auth.users where id = '${SUPPRIME.un}';`,
      choisir(SUPPRIME.un, "Ambre"),
    );
    attendu(essai, rendus, ", ||");
    attendu(essai, await sql("select count(*) from public.noms n where n.forme = 'ambre';"), "0");
  },
  "un compte choisit pendant que la partie du visiteur lui arrive : le nom du visiteur est là":
    async (essai) => {
      const rendus = await ensemble(
        `select public.reprendre_partie('${PASSE.visiteur}', '${PASSE.compte}', 30, 30, 1, 10);`,
        choisir(PASSE.compte, "Autre"),
      );
      attendu(essai, rendus, "t, trop_tot|false|Passe");
      attendu(essai, await porte(PASSE.visiteur), "");
    },
  "une visite écrit la vitrine pendant que le nom se choisit : la vitrine porte le nom neuf":
    async (essai) => {
      await sql(montrer(VITRINE.un));
      await ensemble(choisir(VITRINE.un, "Lagune"), montrer(VITRINE.un));
      const vitrine = await sql(`
        select v.carte ->> 'name', v.carte ->> 'species' from public.vitrines v
        where v.joueur = '${VITRINE.un}';`);
      attendu(essai, vitrine, "Lagune|Lycozoon abyssalis");
    },
  "un nom abandonné se libère et un autre le prend pendant que l'ancien le redemande : il est pris":
    async (essai) => {
      const rendus = await ensemble(
        `select public.purger_noms(60, 30, 200) > 0;
      select public.choisir_nom(${SAISON}, '${RENDU.autre}', 'Rendu', 'rendu', 7, 7, 2)
        ->> 'reponse';`,
        choisir(RENDU.visiteur, "Rendu"),
      );
      attendu(essai, rendus, "t\nfait, pris|false|");
    },
};

async function lancer() {
  await sql(PREPARER);
  try {
    for (const [nom, essai] of Object.entries(ESSAIS)) {
      await essai(nom);
      console.log(`juste : ${nom}`);
    }
  } finally {
    await sql(NETTOYER);
  }
}

lancer().catch((erreur) => {
  console.error(erreur);
  console.log(
    `::error title=Deux sessions, le nom::${String(erreur.message).replaceAll("\n", " ")}`,
  );
  process.exitCode = 1;
});
