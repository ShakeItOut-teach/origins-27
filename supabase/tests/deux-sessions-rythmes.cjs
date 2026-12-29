const { spawn } = require("node:child_process");

const BASE = process.argv[2];
const VERROU = 257;
const COMPTE = 258;
const RESTE = "fffffff1-0000-4000-8000-000000000001";
const PART = "fffffff1-0000-4000-8000-000000000002";
const LES_DEUX = `('${RESTE}', '${PART}')`;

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

const tenu = (cle) => `exists (select 1 from pg_locks l
  where l.locktype = 'advisory' and l.classid = 0 and l.objid = ${String(cle)} and l.granted)`;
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

const HIER = "(((now() - interval '10 minutes') at time zone 'UTC')::date - 1)";
const RECOMMENCER = `
  update public.passage_rythmes set premier_jour = ${HIER}, jour = ${HIER},
    dernier = 'fffffff0-0000-4000-8000-000000000000' where seul;`;
const COMPTER = "select public.compter_rythmes(10000, 30);";
const effacer = (limite) => `select public.purger_ordres(${String(limite)}, 7);`;
const LOIN = `(${HIER} - 20)`;
const midi = (jour) => `(${jour} + interval '12 hours') at time zone 'UTC'`;
const vieuxOrdres = (premierJour, reste, part) => `
  update public.passage_rythmes set premier_jour = ${premierJour}, jour = ${premierJour} where seul;
  insert into public.ordres (joueur, id, resultat, recu_le) values
    ('${RESTE}', gen_random_uuid(), '{}', ${midi(reste)}),
    ('${PART}', gen_random_uuid(), '{}', ${midi(part)});`;

async function ensemble(premiere, seconde, fin = "") {
  const fins = await Promise.allSettled([
    sql(`begin; ${premiere}
      do $$ begin perform pg_advisory_xact_lock(${String(VERROU)}); end; $$;
      ${jusqua(tenu(COMPTE), "la seconde session attend la première")} ${fin} commit;`),
    sql(`${jusqua(tenu(VERROU), "la première session n''a rien verrouillé")} ${seconde}
      do $$ begin perform pg_advisory_lock(${String(COMPTE)}); end; $$;
      ${jusqua(`not ${tenu(VERROU)}`, "la première session ne finit pas")}`),
  ]);
  const ratee = fins.find((un) => un.status === "rejected");
  if (ratee !== undefined) throw ratee.reason;
  return fins.map((un) => un.value).join(" puis ");
}

const comptes = () =>
  sql(`select string_agg(right(r.joueur::text, 1) || ':' || r.tranches, ' ' order by r.joueur)
    from public.rythmes_joueur r where r.joueur in ${LES_DEUX};`);

const vieux = () =>
  sql(`select string_agg(right(o.joueur::text, 1), ' ' order by o.joueur)
    from public.ordres o where o.joueur in ${LES_DEUX} and o.recu_le < ${midi(`(${LOIN} + 9)`)};`);

const ESSAIS = {
  "deux visites effacent en même temps : chacune son ordre, aucune n'attend l'autre": {
    avant: vieuxOrdres(HIER, LOIN, `${LOIN} + 1`),
    ordres: [effacer(1), effacer(1)],
    lire: vieux,
    voulu: "1 puis 1, ",
  },
  "une visite compte un jour, une autre efface : la veille de ce jour reste": {
    avant: vieuxOrdres(LOIN, `${LOIN} - 2`, `${LOIN} - 1`),
    ordres: [COMPTER, effacer(10)],
    lire: vieux,
    voulu: "0 puis 1, 2",
  },
  "deux visites comptent en même temps : une seule compte, l'autre n'attend pas": {
    ordres: [COMPTER, COMPTER],
    voulu: "2 puis 0, 1:1 2:1",
  },
  "un compte se supprime pendant le compte : il est passé, l'autre est compté": {
    ordres: [
      `do $$ begin perform 1 from auth.users where id = '${PART}' for update; end; $$;`,
      COMPTER,
      `delete from auth.users where id = '${PART}';`,
    ],
    voulu: " puis 1, 1:1",
  },
};

const PREPARER = `
  insert into auth.users (id) values ('${RESTE}'), ('${PART}');
  insert into public.saisons (debut, graine) values ('2000-05-01', 9);
  insert into public.etats_joueur (joueur, saison, etat, version)
  select u.id, s.id, '{}', 1 from auth.users u, public.saisons s
  where u.id in ${LES_DEUX} and s.debut = '2000-05-01';
  insert into public.ordres (joueur, id, resultat, recu_le)
  select u.id, gen_random_uuid(), '{}', ${midi(HIER)}
  from auth.users u where u.id in ${LES_DEUX};`;
const NETTOYER = `
  delete from auth.users where id in ${LES_DEUX};
  delete from public.saisons s where s.debut = '2000-05-01';`;

async function lancer() {
  await sql(PREPARER);
  try {
    for (const [nom, { avant = "", ordres, lire = comptes, voulu }] of Object.entries(ESSAIS)) {
      await sql(`${RECOMMENCER} ${avant}`);
      const rendu = `${await ensemble(...ordres)}, ${await lire()}`;
      if (rendu !== voulu) throw new Error(`ECHEC : ${nom} : ${rendu}, au lieu de ${voulu}`);
      console.log(`juste : ${nom}`);
    }
  } finally {
    await sql(NETTOYER);
  }
}

lancer().catch((erreur) => {
  console.error(erreur);
  console.log(
    `::error title=Deux sessions, les rythmes::${String(erreur.message).replaceAll("\n", " ")}`,
  );
  process.exitCode = 1;
});
