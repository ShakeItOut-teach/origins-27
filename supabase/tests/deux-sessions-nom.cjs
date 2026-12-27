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
const PURGE = { monde: 2, apex: id(21), autre: id(22) };
const TENU = { monde: 3, apex: id(23), autre: id(24) };
const CLOS = [PURGE, TENU];
const GARDIENS = [id(30), id(31)];
const PORTEURS = {
  Change: id(32),
  Changeur: id(33),
  Garde: id(34),
  Parti: id(35),
  Attend: id(36),
  Suivi: id(38),
  Efface: id(39),
  Redit: id(40),
  Pendant: id(43),
  Repris: id(44),
};
const VOISIN = id(41);
const ARRIVEE = id(42);
const REPRENEUR = id(45);
const SIGNALES = [...Object.values(PORTEURS), ...GARDIENS, VOISIN, ARRIVEE];
const JOUEURS = [MEME, ONGLETS, REJEU, SUPPRIME, PASSE, VITRINE, RENDU]
  .flatMap((comptes) => Object.values(comptes))
  .concat(SIGNALES, REPRENEUR);
const VISITEURS = [PASSE.visiteur, RENDU.visiteur, PORTEURS.Suivi, PORTEURS.Repris];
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

const APEX = CLOS.flatMap(({ monde, apex, autre }) =>
  [apex, autre].map((joueur, rang) => ({ monde, joueur, rang: rang + 1 })),
);

const place = (joueur) => 100 + SIGNALES.indexOf(joueur);

const PREPARER_LES_NOMS_SIGNALES = `
insert into public.gardiens (joueur) values ${GARDIENS.map((un) => `('${un}')`).join(", ")};
insert into public.places (joueur, saison, monde, place) values
  ${SIGNALES.map((un) => `('${un}', ${SAISON}, 1, ${String(place(un))})`).join(", ")};
insert into public.etats_joueur (joueur, saison, etat, version)
select j::uuid, ${SAISON}, '{"tier":4,"counters":{"harvests":3}}', 1
from unnest(array['${PORTEURS.Suivi}', '${PORTEURS.Repris}']) j;
insert into public.vitrines (saison, place, joueur, carte) values
  ${SIGNALES.map((un) => `(${SAISON}, ${String(place(un))}, '${un}', '{"name":"Lycozoon abyssalis"}')`).join(", ")};
insert into public.noms (joueur, nom, forme, choisi_le) values
  ${Object.entries(PORTEURS)
    .map(([nom, un]) => `('${un}', '${nom}', '${nom.toLowerCase()}', now() - interval '8 days')`)
    .join(", ")};
update public.vitrines set carte = carte where saison = ${SAISON};
insert into public.signalements_nom (porteur, nom, forme, revoir_le)
select n.joueur, n.nom, n.forme, now() + interval '30 days' from public.noms n
where n.joueur in (${Object.values(PORTEURS)
  .map((un) => `'${un}'`)
  .join(", ")}) and n.nom not in ('Redit', 'Pendant');`;

const PREPARER = `
insert into auth.users (id, is_anonymous) values
  ${JOUEURS.map((un) => `('${un}', ${String(VISITEURS.includes(un))})`).join(", ")};
insert into public.saisons (debut, graine) values ('2000-04-01', 9);
insert into auth.users (id, is_anonymous, created_at) values
  ${APEX.map(({ joueur }) => `('${joueur}', true, '2000-04-01')`).join(", ")};
insert into public.places (joueur, saison, monde, place)
  values ('${VITRINE.un}', ${SAISON}, 1, 1);
insert into public.etats_joueur (joueur, saison, etat, version) values
  ('${PASSE.visiteur}', ${SAISON}, '{"tier":4,"counters":{"harvests":3}}', 1),
  ${APEX.map(({ joueur }) => `('${joueur}', ${SAISON}, '{}', 1)`).join(", ")};
insert into public.fins_de_saison (saison, joueur, monde, place, pris_le) values
  ${APEX.map(({ monde, joueur, rang }) => `(${SAISON}, '${joueur}', ${String(monde)}, ${String(rang)}, now())`).join(", ")};
insert into public.noms (joueur, nom, forme) values ('${PASSE.visiteur}', 'Passe', 'passe');
insert into public.noms (joueur, nom, forme, choisi_le) values
  ('${RENDU.visiteur}', 'Rendu', 'rendu', now() - interval '61 days');
${PREPARER_LES_NOMS_SIGNALES}`;

const NETTOYER = `
delete from public.noms_retires r
where r.empreinte in (${Object.keys(PORTEURS)
  .map((nom) => `public.empreinte_du_nom('${nom.toLowerCase()}')`)
  .join(", ")});
delete from public.palmares p where p.saison = ${SAISON};
delete from auth.users where id in (${[...JOUEURS, ...APEX.map(({ joueur }) => joueur)].map((un) => `'${un}'`).join(", ")});
delete from public.saisons s where s.debut = '2000-04-01';`;

const choisir = (joueur, nom) => `
  select r ->> 'reponse', r ->> 'neuf', r ->> 'nom' from public.choisir_nom(${SAISON},
    '${joueur}', '${nom}', '${nom.toLowerCase()}', 7, 7, 2) r;`;

const montrer = (joueur) => `
  select public.montrer_vitrine('${joueur}', ${SAISON}, 1, '{"name":"Lycozoon abyssalis"}');`;

const dossier = (nom) => `(select s.id from public.signalements_nom s where s.nom = '${nom}')`;
const decider = (quoi, nom, gardien = 0) =>
  `select public.${quoi}_nom('${GARDIENS[gardien]}', ${dossier(nom)}${quoi === "retirer" ? ", 30" : ""});`;
const signaler = (joueur, nom) => `
  select r ->> 'reponse', r ->> 'neuf' from public.signaler_nom(${SAISON}, '${joueur}',
    ${String(place(PORTEURS[nom]))}, '${nom}', 10, 24, 30) r;`;
const attaquer = (nom) => `
  insert into public.attaques (saison, monde, attaquant, defenseur, place_attaquant,
    place_defenseur, nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
  values (${SAISON}, 1, '${PORTEURS[nom]}', '${VOISIN}', ${String(place(PORTEURS[nom]))},
    ${String(place(VOISIN))}, '${nom}', 'Voisin', '{}', 1, 2, 3);`;
const attaque = (nom, champs = "a.nom_attaquant") => `(
  select ${champs} from public.attaques a where a.attaquant = '${PORTEURS[nom]}'
)`;
const montre = (joueur) =>
  sql(`select distinct v.carte ->> 'name' from public.vitrines v where v.joueur = '${joueur}';`);
const ESPECE = "Lycozoon abyssalis";

const porte = (joueur) => sql(`select n.nom from public.noms n where n.joueur = '${joueur}';`);

async function deuxSessions(premiere, seconde) {
  const fins = await Promise.allSettled([sql(premiere), sql(`${AUTRE_TIENT} ${seconde}`)]);
  const ratee = fins.find((fin) => fin.status === "rejected");
  if (ratee !== undefined) throw ratee.reason;
  return fins.map((fin) => fin.value).join(", ");
}

const ensemble = (premiere, seconde, suite = "") =>
  deuxSessions(`begin; ${premiere} ${SIGNAL} ${AUTRE_ATTEND} ${suite} commit;`, seconde);

const clore = ({ monde }) => `
  insert into public.clotures_monde (saison, monde, comptee_le, tournoi)
  select ${SAISON}, ${String(monde)}, now(), jsonb_build_object('standings',
    jsonb_agg(jsonb_build_object('slot', n, 'rank', n, 'human', true)))
  from generate_series(1, 2) n;
  insert into public.palmares (saison, monde, entree, mesure)
  values (${SAISON}, ${String(monde)},
    '{"champion":{"rank":1},"winner":{"members":[{"rank":1},{"rank":2}]}}', '{}');`;

const clorePendant = (premiere, clos) =>
  deuxSessions(
    `begin; ${premiere} ${SIGNAL}
    ${jusqua(
      `exists (select 1 from public.palmares p
        where p.saison = ${SAISON} and p.monde = ${String(clos.monde)})`,
      "la clôture attend un compte tenu ailleurs",
    )}
    rollback;`,
    clore(clos),
  );

const lies = ({ monde }) =>
  sql(`
    select string_agg(right(a.joueur::text, 2), ',' order by a.rang) from public.palmares_apex a
    where a.saison = ${SAISON} and a.monde = ${String(monde)};`);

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
  "la purge des visiteurs passe pendant la clôture : le visiteur APEX garde son lien": async (
    essai,
  ) => {
    await clorePendant(
      `update public.passage_visiteurs
      set depuis = '2000-03-01', dernier = '00000000-0000-0000-0000-000000000000';
      do $$ begin perform public.purger_visiteurs('2000-05-01', 10000); end; $$;`,
      PURGE,
    );
    attendu(essai, await lies(PURGE), "21,22");
  },
  "un monde se clôt pendant qu'un compte est tenu : la clôture n'attend pas, l'autre est lié":
    async (essai) => {
      await clorePendant(
        `do $$ begin perform 1 from auth.users where id = '${TENU.apex}' for update; end; $$;`,
        TENU,
      );
      attendu(essai, await lies(TENU), "24");
    },
  "un nom est retiré pendant que son porteur en change : le nouveau reste": async (essai) => {
    const rendus = await ensemble(decider("retirer", "Change"), choisir(PORTEURS.Change, "Neuf"));
    attendu(essai, rendus, "fait, fait|true|Neuf");
    attendu(essai, await montre(PORTEURS.Change), "Neuf");
  },
  "son porteur en change pendant que le gardien le retire : le nouveau reste, l'ancien est retiré":
    async (essai) => {
      const rendus = await ensemble(
        choisir(PORTEURS.Changeur, "Suivant"),
        decider("retirer", "Changeur"),
      );
      attendu(essai, rendus, "fait|true|Suivant, fait");
      attendu(essai, await montre(PORTEURS.Changeur), "Suivant");
      attendu(essai, await sql(choisir(VOISIN, "Changeur")), "retire|false|");
    },
  "deux gardiens décident du même nom au même instant : la première décision tient": async (
    essai,
  ) => {
    const rendus = await ensemble(decider("garder", "Garde"), decider("retirer", "Garde", 1));
    attendu(essai, rendus, "fait, deja_garde");
    attendu(essai, await montre(PORTEURS.Garde), "Garde");
  },
  "une attaque part pendant le retrait : elle n'attend pas, et dit l'espèce": async (essai) => {
    await deuxSessions(
      `begin; ${decider("retirer", "Parti")} ${SIGNAL}
      ${jusqua(`${attaque("Parti")} is not null`, "l''attaque attend le retrait")} commit;`,
      attaquer("Parti"),
    );
    attendu(essai, await sql(`select ${attaque("Parti")};`), ESPECE);
  },
  "une attaque est en train de s'écrire quand le retrait arrive : il l'attend, et la nettoie":
    async (essai) => {
      await ensemble(attaquer("Attend"), decider("retirer", "Attend"));
      attendu(essai, await sql(`select ${attaque("Attend")};`), ESPECE);
    },
  "une attaque part pendant un signalement : elle garde les deux noms": async (essai) => {
    await deuxSessions(
      `begin; ${signaler(VOISIN, "Pendant")} ${SIGNAL}
      ${jusqua(`${attaque("Pendant")} is not null`, "l''attaque attend le signalement")} commit;`,
      attaquer("Pendant"),
    );
    const noms = attaque("Pendant", "a.nom_attaquant || ' ' || a.nom_defenseur");
    attendu(essai, await sql(`select ${noms};`), "Pendant Voisin");
  },
  "la partie passe à un compte pendant le retrait : rien à moitié, le gardien recommence": async (
    essai,
  ) => {
    await ensemble(
      `select public.reprendre_partie('${PORTEURS.Suivi}', '${ARRIVEE}', 30, 30, 1, 10);`,
      `do $$ begin
        perform public.retirer_nom('${GARDIENS[0]}', ${dossier("Suivi")}, 30);
        raise exception 'ECHEC : le retrait vise le compte d''avant';
      exception when serialization_failure then null; end; $$;`,
    );
    attendu(essai, await montre(ARRIVEE), "Suivi");
    attendu(essai, await sql(decider("retirer", "Suivi")), "fait");
    attendu(essai, await montre(ARRIVEE), ESPECE);
  },
  "la purge des noms signalés passe pendant une reprise : ni blocage croisé, ni partie perdue":
    async (essai) => {
      await sql(`insert into public.signalements_nom_joueurs (signalement, joueur)
        values (${dossier("Garde")}, '${PORTEURS.Repris}');`);
      const rendus = await ensemble(
        `do $$ begin perform 1 from public.signalements_nom s
          where s.nom in ('Garde', 'Repris') order by s.id for update; end; $$;`,
        `select public.reprendre_partie('${PORTEURS.Repris}', '${REPRENEUR}', 30, 30, 1, 10);`,
        `delete from public.signalements_nom s where s.nom = 'Garde';`,
      );
      attendu(essai, rendus, ", t");
      attendu(essai, await porte(REPRENEUR), "Repris");
    },
  "le porteur supprime son compte pendant le retrait : plus rien à retirer": async (essai) => {
    const rendus = await ensemble(
      `delete from auth.users where id = '${PORTEURS.Efface}';`,
      decider("retirer", "Efface"),
    );
    attendu(essai, rendus, ", parti");
  },
  "le même signalement part deux fois ensemble : il compte une fois": async (essai) => {
    const rendus = await ensemble(signaler(VOISIN, "Redit"), signaler(VOISIN, "Redit"));
    attendu(essai, rendus, "fait|true, fait|false");
    const lignes = await sql(`
      select count(*) from public.signalements_nom_joueurs j
      where j.signalement = ${dossier("Redit")};`);
    attendu(essai, lignes, "1");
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
