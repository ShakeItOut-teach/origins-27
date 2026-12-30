const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.argv[2];
const OUVERTE = 275;
const JOUEUR = "fffffff2-0000-4000-8000-000000000001";
const REGLAGES = fs
  .readFileSync(path.join(__dirname, "../operations/ouvrir-saison-reglages.json"), "utf8")
  .trim();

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
const attendue = (table) => `exists (select 1 from pg_locks l
  where l.relation = 'public.${table}'::regclass and not l.granted)`;
const OUVERTURE_FAITE = `exists (select 1 from pg_locks l
  where l.locktype = 'advisory' and l.classid = 0 and l.objid = ${String(OUVERTE)} and l.granted)`;

const derniere = async () => Number(await sql("select max(s.id) from public.saisons s;"));
const recommencer = (saison) => `
  select public.ouvrir_saison('recommencer',
    'EFFACER-LES-PARTIES-DE-LA-SAISON-${String(saison)}-EN-COURS', null, null,
    '${REGLAGES}'::jsonb) ->> 'saison_neuve';`;
const VIEILLIR = `
  update public.saisons s set debut = now() - interval '1 hour'
  where s.id = (select max(t.id) from public.saisons t);`;

async function pendant(saison, table, autre) {
  await sql(`${VIEILLIR}`);
  const fins = await Promise.allSettled([
    sql(`begin; ${recommencer(saison)}
      do $$ begin perform pg_advisory_xact_lock(${String(OUVERTE)}); end; $$;
      ${jusqua(attendue(table), "personne n''attend l''ouverture")} commit;`),
    sql(`${jusqua(OUVERTURE_FAITE, "l''ouverture n''a pas commencé")} ${autre}`),
  ]);
  return fins.map((un) => (un.status === "fulfilled" ? un.value : String(un.reason.message)));
}

function verifier(nom, juste, rendu) {
  if (!juste) throw new Error(`ECHEC : ${nom} : ${JSON.stringify(rendu)}`);
  console.log(`juste : ${nom}`);
}

async function lancer() {
  const premiere = await derniere();
  await sql(`update public.saisons set debut = debut - interval '1 day';`);
  const deux = await pendant(premiere, "saisons", recommencer(premiere));
  verifier(
    "deux ouvertures en même temps : une seule ouvre, l'autre est refusée",
    deux[0] === String(premiere + 1) &&
      deux[1].includes("La phrase") &&
      (await derniere()) === premiere + 1,
    deux,
  );

  await sql(`insert into auth.users (id) values ('${JOUEUR}');`);
  const naissance = await pendant(
    premiere + 1,
    "etats_joueur",
    `select public.enregistrer('${JOUEUR}', ${String(premiere + 1)}, 0, '{}', null, null);`,
  );
  const parties = await sql("select count(*) from public.etats_joueur;");
  verifier(
    "une partie naît pendant l'ouverture : elle n'est pas écrite dans l'ancienne saison",
    naissance[0] === String(premiere + 2) && naissance[1] === "f" && parties === "0",
    { naissance, parties },
  );
}

lancer().catch((erreur) => {
  console.error(erreur);
  console.log(
    `::error title=Deux sessions, l'ouverture::${String(erreur.message).replaceAll("\n", " ")}`,
  );
  process.exitCode = 1;
});
