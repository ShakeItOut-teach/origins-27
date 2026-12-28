const { spawn } = require("node:child_process");

const BASE = process.argv[2];
const VERROU = 237;
const id = (n) => `00000000-0000-4000-8000-00000ab370${String(n)}`;
const NAVIGATEUR = id(11);
const APPLI = id(12);
const TABLETTE = id(13);
const JOUEURS = [NAVIGATEUR, APPLI, TABLETTE];
const T = 1_800_000_000_000;
const DUREE = 900_000;
const CLE = "K".repeat(87);
const SEL = "S".repeat(22);
const PREUVE = { appli: "a".repeat(64), tablette: "b".repeat(64), navigateur: "c".repeat(64) };
const CODE = { appli: "47291836", tablette: "11111111", navigateur: "22222222" };
const RECU = { un: "1".repeat(64), deux: "2".repeat(64) };

function sql(texte) {
  return new Promise((resolve, reject) => {
    const psql = spawn("psql", [BASE, "-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1"]);
    let rendu = "";
    let erreurs = "";
    psql.stdout.on("data", (morceau) => (rendu += String(morceau)));
    psql.stderr.on("data", (morceau) => (erreurs += String(morceau)));
    psql.on("error", reject);
    psql.on("close", (code) => {
      if (code === 0) resolve(rendu.trim().replaceAll(/\s*\n\s*/g, ", "));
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
      where l.locktype = 'advisory' and l.classid = 0 and l.objid = ${String(VERROU)} and l.granted)`,
  "la première session n''a rien verrouillé",
);

async function ensemble(premiere, seconde, ensuite = "") {
  const fins = await Promise.allSettled([
    sql(`begin; ${premiere} ${SIGNAL} ${AUTRE_ATTEND} ${ensuite} commit;`),
    sql(`${AUTRE_TIENT} ${seconde}`),
  ]);
  const ratee = fins.find((fin) => fin.status === "rejected");
  if (ratee !== undefined) throw ratee.reason;
  return fins.map((fin) => fin.value).join(" puis ");
}

const ouvrir = (qui, pour) => `
  select public.ouvrir_passage('${pour}', '${PREUVE[qui]}', '${CODE[qui]}', '${CLE}', '${SEL}',
    ${String(T)}, ${String(DUREE)}) ->> 'etat';`;
const donner = (qui, recu) => `
  select public.donner_passage('${CODE[qui]}', '${CLE}', '${NAVIGATEUR}', '${RECU[recu]}',
    'SECRET-${recu}', ${String(T + 1)}, ${String(DUREE)}) ->> 'etat';`;
const prendre = (qui, pour) => `
  select public.attendre_passage('${PREUVE[qui]}', '${pour}', false, false,
    ${String(T + 2)}) ->> 'etat';`;
const fermer = (qui, pour) => `
  select public.attendre_passage('${PREUVE[qui]}', '${pour}', false, true,
    ${String(T + 2)}) ->> 'etat';`;
const garder = `
  select public.reprendre_passage('${RECU.un}', true, ${String(T + 2)});`;
const TENIR = `do $$ begin
  perform pg_advisory_xact_lock(27237, hashtext('${NAVIGATEUR}')); end; $$;`;
const VIEUX = `insert into public.passages
  (preuve, code, cle, sel, pour, de, recu, secret, etat, cree, expire) values
  ('${"d".repeat(64)}', '33333333', '${CLE}', '${SEL}', '${APPLI}', '${NAVIGATEUR}',
    '${"3".repeat(64)}', 'VIEUX', 'pret', ${String(T - 2 * 86_400_000)}, ${String(T - 86_400_000)});`;

const ESSAIS = {
  "l'application prend la partie pendant que le navigateur la garde": {
    avant: donner("appli", "un"),
    ordres: [prendre("appli", APPLI), garder],
    voulu: "parti puis parti",
  },
  "le navigateur garde la partie pendant que l'application la prend": {
    avant: donner("appli", "un"),
    ordres: [garder, prendre("appli", APPLI)],
    voulu: "garde puis perime",
  },
  "deux onglets donnent la partie au même code : elle part une fois": {
    avant: "",
    ordres: [donner("appli", "un"), donner("appli", "deux")],
    voulu: "donne puis perime",
  },
  "la partie est prise pendant qu'on la donne ailleurs : elle ne part pas deux fois": {
    avant: donner("appli", "un"),
    ordres: [prendre("appli", APPLI), donner("tablette", "deux")],
    voulu: "parti puis parti",
  },
  "le navigateur garde la partie pendant que son envoi arrive : elle n'est qu'à lui": {
    avant: "",
    ordres: [donner("appli", "un"), garder],
    voulu: "donne puis garde",
  },
  "l'envoi arrive pendant que le navigateur garde la partie : elle ne part plus": {
    avant: "",
    ordres: [garder, donner("appli", "un")],
    voulu: "inconnu puis perime",
  },
  "la partie est gardée pendant qu'on la donne ailleurs : elle part là-bas": {
    avant: donner("appli", "un"),
    ordres: [garder, donner("tablette", "deux")],
    voulu: "garde puis donne",
  },
  "l'application ferme pendant que sa partie arrive : elle la reçoit": {
    avant: donner("appli", "un"),
    ordres: [prendre("appli", APPLI), fermer("appli", APPLI)],
    voulu: "parti puis parti",
  },
  "une demande en retard arrive après la fermeture : la partie ne part plus": {
    avant: donner("appli", "un"),
    ordres: [fermer("appli", APPLI), prendre("appli", APPLI)],
    voulu: "perime puis perime",
  },
  "le navigateur donne pendant que l'application ferme : la partie ne part pas": {
    avant: "",
    ordres: [fermer("appli", APPLI), donner("appli", "un")],
    voulu: "perime puis perime",
  },
  "l'application ferme pendant que le navigateur donne : le don est annulé": {
    avant: "",
    ordres: [donner("appli", "un"), fermer("appli", APPLI)],
    voulu: "donne puis perime",
  },
  "l'application ferme pendant que le navigateur garde sa partie": {
    avant: donner("appli", "un"),
    ordres: [garder, fermer("appli", APPLI)],
    voulu: "garde puis perime",
  },
  "le navigateur garde sa partie pendant que l'application ferme": {
    avant: donner("appli", "un"),
    ordres: [fermer("appli", APPLI), garder],
    voulu: "perime puis garde",
  },
  "un code s'ouvre pendant que le même joueur donne sa partie : aucun blocage croisé": {
    avant: VIEUX,
    ordres: [TENIR, ouvrir("navigateur", NAVIGATEUR), donner("tablette", "deux")],
    voulu: "donne puis ouvert",
  },
};

const VIDER = "delete from public.passages;";

async function lancer() {
  await sql(`insert into auth.users (id, is_anonymous) values
    ${JOUEURS.map((un) => `('${un}', true)`).join(", ")};`);
  try {
    for (const [nom, { avant, ordres, voulu }] of Object.entries(ESSAIS)) {
      await sql(`${VIDER} ${ouvrir("appli", APPLI)} ${ouvrir("tablette", TABLETTE)} ${avant}`);
      const rendu = await ensemble(...ordres);
      if (rendu !== voulu) throw new Error(`ECHEC : ${nom} : ${rendu}, au lieu de ${voulu}`);
      console.log(`juste : ${nom}`);
    }
  } finally {
    await sql(`${VIDER} delete from auth.users
      where id in (${JOUEURS.map((un) => `'${un}'`).join(", ")});`);
  }
}

lancer().catch((erreur) => {
  console.error(erreur);
  console.log(
    `::error title=Deux sessions, le passage::${String(erreur.message).replaceAll("\n", " ")}`,
  );
  process.exitCode = 1;
});
