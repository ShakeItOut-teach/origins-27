const { spawn } = require("node:child_process");

const BASE = process.argv[2];

const id = (n) => `00000000-0000-4000-8000-00000ab000${n}`;
const DOUBLE = { visiteur: id(21), compte: id(22) };
const CROISE = { visiteur: id(31), compte: id(32) };
const AMIS = { hote: id(41), un: id(42), deux: id(43), onglets: id(44) };
const DEPART = { reste: id(51), part: id(52) };
const PRISE = { hote: id(61) };
const COMPTE = { hote: id(62), invite: id(63) };
const MELE = { hote: id(64), invite: id(65) };
const QUITTE = { hote: id(66), parti: id(67), reste: id(68) };
const COFFRES = [PRISE, COMPTE, MELE, QUITTE];
const DISPARU = { visiteur: id(81), compte: id(82) };
const PERDU = { visiteur: id(83), ami: id(84), compte: id(85) };
const NE = { visiteur: id(86), hote: id(87), compte: id(88) };
const VENU = { visiteur: id(89), ancien: id(90), dernier: id(91), compte: id(92), venu: id(93) };
const SUIVI = { visiteur: id(23), compte: id(24), venu: id(25) };
const CESSE = { visiteur: id(26), compte: id(27), venu: id(28) };
const LACHE = { compte: id(33), venu: id(34), visiteur: id(35) };
const PENDANT = [SUIVI, CESSE, LACHE];
const INVITES = { hote: id(36), visiteur: id(37), compte: id(38) };
const PILLAGE = { pilleur: id(94), pille: id(95) };
const FENETRE = { pilleur: id(96), pille: id(97) };
const MENACE = { hote: id(45), tenu: id(46), venu: id(47) };
const REJOUE = { hote: id(53), ancien: id(54), place: id(55) };
const NAISSANCE = { naissant: id(98), vide: id(99) };
const ONGLETS = { un: id(11), deux: id(12) };
const CROISEES = { un: id(13), deux: id(14) };
const TRENTE = { un: id(15), deux: id(16), plein: id(17) };
const AVIS = { un: id(18), deux: id(19) };
const LIEN = { hote: id(20), de: id(29), venu: id(30) };
const ACCORD = { hote: id(39), de: id(40), venu: id(48) };
const DEMENAGE = { visiteur: id(49), compte: id(50), autre: id(56) };
const DEMANDEUR = { visiteur: id(57), compte: id(58), autre: id(59) };
const SUPPRIME = { reste: id(60), part: id(69) };
const RETIRE = { reste: id(70), part: id(71) };
const ORDRE = { un: id(72), deux: id(73) };
const TIERS = { visiteur: id(76), compte: id(77), lie: id(78) };
const COMMUN = { ami: id(10), visiteur: id(79), compte: id(80) };
const DEMANDES = [
  ONGLETS,
  CROISEES,
  TRENTE,
  AVIS,
  LIEN,
  ACCORD,
  DEMENAGE,
  DEMANDEUR,
  SUPPRIME,
  RETIRE,
  ORDRE,
  TIERS,
  COMMUN,
];
const PARTI = { hote: id(74), venu: id(75) };
const placeDe = (joueur) => Number(joueur.slice(-2));
const enPlace = DEMANDES.flatMap(({ compte, venu, ...places }) => Object.values(places));
const TOUS = [
  DOUBLE,
  CROISE,
  AMIS,
  DEPART,
  ...COFFRES,
  DISPARU,
  PERDU,
  NE,
  VENU,
  ...PENDANT,
  INVITES,
  PILLAGE,
  FENETRE,
  MENACE,
  REJOUE,
  NAISSANCE,
  PARTI,
  ...DEMANDES,
].flatMap((comptes) => Object.values(comptes));
const BUTIN = '{"fought":true,"attackerWon":true,"loot":5}';
const SAISON_AMIS = `(select s.id from public.saisons s where s.debut = '2000-03-01')`;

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

const VERROU = 143;
const PURGE_FAITE = 144;
const LECTURE_FAITE = 145;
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

const verrouTenu = (cle) => `exists (select 1 from pg_locks l
  where l.locktype = 'advisory' and l.objid = ${String(cle)} and l.granted)`;

const PREPARER = `
insert into auth.users (id, is_anonymous) values
  ('${DOUBLE.visiteur}', true), ('${DOUBLE.compte}', false),
  ('${CROISE.visiteur}', true), ('${CROISE.compte}', false),
  ${Object.values(AMIS)
    .map((un) => `('${un}', true)`)
    .join(", ")},
  ('${DEPART.reste}', false), ('${DEPART.part}', false),
  ('${DISPARU.visiteur}', true), ('${DISPARU.compte}', false),
  ('${PERDU.visiteur}', true), ('${PERDU.ami}', false), ('${PERDU.compte}', false),
  ('${NE.visiteur}', true), ('${NE.hote}', false), ('${NE.compte}', false),
  ('${INVITES.visiteur}', true), ('${INVITES.hote}', false), ('${INVITES.compte}', false),
  ('${VENU.visiteur}', true), ('${VENU.ancien}', false), ('${VENU.dernier}', false),
  ('${VENU.compte}', false), ('${VENU.venu}', true),
  ${PENDANT.map(
    ({ visiteur, compte, venu }) =>
      `('${visiteur}', true), ('${compte}', false), ('${venu}', true)`,
  ).join(", ")},
  ${[...COFFRES, PILLAGE, FENETRE, MENACE, REJOUE, PARTI]
    .flatMap((comptes) => Object.values(comptes))
    .map((un) => `('${un}', true)`)
    .join(", ")};
insert into auth.users (id, is_anonymous, created_at) values
  ('${NAISSANCE.naissant}', true, '2000-03-02'), ('${NAISSANCE.vide}', true, '2000-03-02');
insert into public.saisons (debut, graine) values ('2000-03-01', 9);
insert into auth.users (id, is_anonymous) values
  ${DEMANDES.flatMap((comptes) => Object.entries(comptes))
    .map(([role, un]) => `('${un}', ${String(role === "visiteur" || role === "venu")})`)
    .join(", ")};
insert into public.places (joueur, saison, monde, place) values
  ${enPlace.map((un) => `('${un}', ${SAISON_AMIS}, 70, ${String(placeDe(un))})`).join(", ")};
insert into public.etats_joueur (joueur, saison, etat, version)
select p.joueur, p.saison, '{"tier":4,"counters":{"harvests":3}}', 1
from public.places p where p.saison = ${SAISON_AMIS} and p.monde = 70;
insert into public.codes_ami (joueur, code) values
  ('${LIEN.hote}', 'JEN222'), ('${ACCORD.hote}', 'ACCRD2');
insert into public.demandes_ami (de, vers, saison) values
  ('${TRENTE.un}', '${TRENTE.plein}', ${SAISON_AMIS}),
  ('${TRENTE.deux}', '${TRENTE.plein}', ${SAISON_AMIS}),
  ('${AVIS.un}', '${AVIS.deux}', ${SAISON_AMIS}),
  ('${LIEN.de}', '${LIEN.hote}', ${SAISON_AMIS}),
  ('${ACCORD.de}', '${ACCORD.hote}', ${SAISON_AMIS}),
  ('${DEMANDEUR.visiteur}', '${DEMANDEUR.autre}', ${SAISON_AMIS}),
  ('${RETIRE.part}', '${RETIRE.reste}', ${SAISON_AMIS}),
  ('${TIERS.visiteur}', '${TIERS.lie}', ${SAISON_AMIS}),
  ('${TIERS.lie}', '${TIERS.visiteur}', ${SAISON_AMIS});
insert into public.places (joueur, saison, monde, place)
values ('${AMIS.hote}', ${SAISON_AMIS}, 1, 0), ('${REJOUE.place}', ${SAISON_AMIS}, 60, 0),
  ('${PARTI.hote}', ${SAISON_AMIS}, 61, 0),
  ${PENDANT.map(({ visiteur }, rang) => `('${visiteur}', ${SAISON_AMIS}, ${String(50 + rang)}, 0)`).join(", ")};
insert into public.codes_ami (joueur, code) values
  ('${AMIS.hote}', 'DEUX22'), ('${VENU.visiteur}', 'VENU22'),
  ('${SUIVI.visiteur}', 'SUVE22'), ('${CESSE.visiteur}', 'CESS22'), ('${CESSE.compte}', 'RESTE2'),
  ('${LACHE.visiteur}', 'TENU22'), ('${MENACE.hote}', 'MENA22'), ('${REJOUE.hote}', 'REJE22'),
  ('${PARTI.hote}', 'PARTE2');
insert into public.invitations (invite, inviteur, saison, naissance, cree_le) values
  ('${NE.visiteur}', '${NE.hote}', ${SAISON_AMIS}, 'ailleurs', now()),
  ('${MENACE.tenu}', '${MENACE.hote}', ${SAISON_AMIS}, 'ailleurs', '2000-03-01'),
  ('${REJOUE.ancien}', '${REJOUE.hote}', ${SAISON_AMIS}, 'ailleurs', '2000-03-01'),
  ('${REJOUE.place}', '${REJOUE.hote}', ${SAISON_AMIS}, 'ailleurs', '2000-03-02');
insert into public.invitations (invite, inviteur, saison, naissance, compte_le) values
  ('${INVITES.visiteur}', '${INVITES.hote}', ${SAISON_AMIS}, 'ailleurs', now()),
  ('${INVITES.compte}', '${INVITES.hote}', ${SAISON_AMIS}, 'ailleurs', null);
insert into public.amities (petit, grand) values
  ('${DOUBLE.compte}', '${CROISE.compte}'), ('${DEPART.reste}', '${DEPART.part}'),
  ('${PERDU.visiteur}', '${PERDU.ami}'), ('${VENU.visiteur}', '${VENU.ancien}');
insert into public.amities (petit, grand) values ('${VENU.visiteur}', '${VENU.dernier}');
insert into public.amities (petit, grand, finie_le) values
  ('${COMMUN.ami}', '${COMMUN.compte}', now()), ('${COMMUN.ami}', '${COMMUN.visiteur}', null);
insert into public.nouvelles_ami (joueur, sorte, autre) values
  ('${COMMUN.ami}', 'fini', '${COMMUN.compte}'), ('${COMMUN.ami}', 'ami', '${COMMUN.visiteur}');
insert into public.amities (petit, grand, cree_le) values
  ('${PILLAGE.pilleur}', '${PILLAGE.pille}', '2000-03-01'),
  ('${FENETRE.pilleur}', '${FENETRE.pille}', '2000-03-01');
insert into public.attaques (saison, monde, attaquant, defenseur, place_attaquant,
  place_defenseur, nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat, etat, resultat)
select ${SAISON_AMIS}, 1, '${PILLAGE.pilleur}', '${PILLAGE.pille}', 1, 2, 'a', 'b', '{}',
  t.debut + n * 3600000, t.debut + n * 3600000 + 60000, t.debut + n * 3600000 + 60000,
  case when n = 3 then 'en_route' else 'resolue' end,
  case when n < 3 then '${BUTIN}'::jsonb end
from generate_series(1, 3) n,
  (select extract(epoch from timestamptz '2000-03-02 00:00+00')::bigint * 1000 as debut) t;
do $$
declare
  la_saison bigint;
begin
  select id into strict la_saison from public.saisons order by debut desc limit 1;
  perform public.enregistrer('${DOUBLE.visiteur}', la_saison, 0,
    '{"counters":{"harvests":6}}', null, null);
  perform public.enregistrer('${CROISE.visiteur}', la_saison, 0,
    '{"counters":{"harvests":7}}', null, null);
  perform public.enregistrer('${CROISE.compte}', la_saison, 0,
    '{"counters":{"harvests":0}}', null, null);
  perform public.enregistrer('${DISPARU.visiteur}', la_saison, 0,
    '{"counters":{"harvests":8}}', null, null);
  perform public.enregistrer('${DISPARU.compte}', la_saison, 0,
    '{"counters":{"harvests":0}}', null, null);
  perform public.enregistrer('${PERDU.visiteur}', la_saison, 0,
    '{"counters":{"harvests":9}}', null, null);
  perform public.enregistrer('${NE.visiteur}', la_saison, 0,
    '{"counters":{"harvests":4}}', null, null);
  perform public.enregistrer('${INVITES.visiteur}', la_saison, 0,
    '{"counters":{"harvests":2}}', null, null);
  perform public.enregistrer('${VENU.visiteur}', la_saison, 0,
    '{"counters":{"harvests":5}}', null, null);
  perform public.enregistrer(u.joueur, la_saison, 0, '{"counters":{"harvests":3}}', null, null)
  from unnest(array[${PENDANT.map(({ visiteur }) => `'${visiteur}'`).join(", ")}]::uuid[]) u (joueur);
  insert into public.places (joueur, saison, monde, place)
  values ('${DOUBLE.visiteur}', la_saison, 98, 41);
  insert into public.fins_de_saison (saison, joueur, monde, place, pris_le)
  values (la_saison, '${DOUBLE.visiteur}', 98, 41, now());
  insert into public.etats_joueur (joueur, saison, etat, version)
  select u.joueur, la_saison, '{"tier":4}', 1
  from unnest(array[${[
    ...COFFRES.flatMap((comptes) => Object.values(comptes)),
    MENACE.tenu,
    REJOUE.ancien,
  ]
    .map((un) => `'${un}'`)
    .join(", ")}]::uuid[]) u (joueur);
  insert into public.codes_ami (joueur, code, coffres_gagnes) values
    ('${PRISE.hote}', 'PRSE22', 3), ('${COMPTE.hote}', 'CMPT22', 0), ('${MELE.hote}', 'MEXE22', 3),
    ('${QUITTE.hote}', 'QTTE22', 0);
  insert into public.invitations (invite, inviteur, saison, naissance) values
    ('${COMPTE.invite}', '${COMPTE.hote}', la_saison, 'ailleurs'),
    ('${MELE.invite}', '${MELE.hote}', la_saison, 'ailleurs'),
    ('${QUITTE.parti}', '${QUITTE.hote}', la_saison, 'ailleurs'),
    ('${QUITTE.reste}', '${QUITTE.hote}', la_saison, 'ailleurs');
end;
$$;`;

const NETTOYER = `delete from auth.users where id in (${TOUS.map((un) => `'${un}'`).join(", ")});
delete from public.saisons s where s.debut = '2000-03-01';`;

async function ensemble(premiere, seconde) {
  const fins = await Promise.allSettled([sql(premiere), sql(seconde)]);
  const ratee = fins.find((fin) => fin.status === "rejected");
  if (ratee !== undefined) throw ratee.reason;
  return fins.map((fin) => fin.value);
}

function attendu(essai, rendu, voulu) {
  if (rendu !== voulu) throw new Error(`ECHEC : ${essai} : ${rendu}, au lieu de ${voulu}`);
}

const transferer = ({ visiteur, compte }) =>
  `select public.transferer('${visiteur}', '${compte}');`;

const supprimerPendant = (parti, autre) =>
  ensemble(
    `begin;
    do $$ begin perform 1 from auth.users where id = '${parti}' for update; end; $$;
    ${SIGNAL} ${AUTRE_ATTEND}
    delete from auth.users where id = '${parti}'; commit;`,
    `${AUTRE_TIENT} ${autre}`,
  );

const arriver = (joueur, code = "DEUX22", enAttente = 300, amis = 30) => `
  select r ->> 'place', r ->> 'naissance' from public.accueillir_joueur(${SAISON_AMIS},
    '${joueur}', 2, 1, ${String(amis)}, '${code}', array[1], array[2], ${String(enAttente)}, 4, 30, 1, 10, 10) r;`;

const arriverEnsemble = (un, deux) =>
  ensemble(
    `begin; ${arriver(un)} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
    `${AUTRE_TIENT} ${arriver(deux)}`,
  );

const naitrePendant = (comptes, code) =>
  ensemble(
    `begin; ${transferer(comptes)} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
    `${AUTRE_TIENT} ${arriver(comptes.venu, code)}`,
  );

const liens = ({ visiteur, compte, venu }) =>
  sql(`
    select (select string_agg(right(i.inviteur::text, 2) || ' ' || i.naissance, ',')
        from public.invitations i where i.invite = '${venu}'),
      (select string_agg(right(a.petit::text, 2) || ' ' || right(a.grand::text, 2), ',')
        from public.amities a where '${venu}' in (a.petit, a.grand)),
      (select string_agg(right(n.joueur::text, 2) || ' ' || n.sorte, ',')
        from public.nouvelles_ami n where n.autre = '${venu}'),
      (select string_agg(right(p.joueur::text, 2) || ' ' || p.place, ',' order by p.place)
        from public.places p join public.places v on v.saison = p.saison and v.monde = p.monde
        where v.joueur = '${venu}' and p.joueur in ('${visiteur}', '${compte}', '${venu}'));`);

const demanderCode = (code) =>
  `select public.donner_code_ami('${CROISE.compte}', array['${code}']);`;

const lire = (joueur) => `
  select public.voir_nouvelles_ami('${joueur}', max(n.id), array['fini', 'ami'])
  from public.nouvelles_ami n;`;

const finir = (joueur, petit, grand) => `
  select public.finir_ami('${joueur}', (select a.numero from public.amities a
    where a.petit = '${petit}' and a.grand = '${grand}'));`;

const prendre = (joueur, ordre) => `
  select public.enregistrer_coffres_ami('${joueur}', ${SAISON_AMIS}, 1,
    '{"tier":4,"prise":"${ordre}"}', '${id(ordre)}', '{"ok":true}', 3);`;

const regler = ({ pilleur }) => `
  select public.regler_attaque((select a.id from public.attaques a
    where a.attaquant = '${pilleur}' and a.etat = 'en_route'), '[]', '${BUTIN}', null,
    604800000, 3, 30);`;

const fermer = ({ pille }) => `
  select public.voir_avertissement_ami('${pille}', (select a.numero from public.amities a
    where a.grand = '${pille}'), ${SAISON_AMIS});`;

const compter = (joueur) => `
  select r ->> 'amis' from public.compter_amis(${SAISON_AMIS}, '${joueur}', 4, 30, 1, 10, 10) r;`;

const coffres = (joueur) =>
  sql(`select c.comptes, c.coffres_gagnes, c.coffres_pris, e.version, e.etat ->> 'prise'
    from public.codes_ami c join public.etats_joueur e on e.joueur = c.joueur
    where c.joueur = '${joueur}';`);

const naitre = (joueur) => `select public.enregistrer('${joueur}', ${SAISON_AMIS}, 0,
    '{"counters":{"harvests":0}}', null, null);`;

const demander = (de, vers) => `
  select (r ->> 'reponse') || ' ' || (r ->> 'neuve')
  from public.demander_ami(${SAISON_AMIS}, '${de}', ${String(placeDe(vers))}, 4, 30, 10, 7) r;`;

const repondre = (qui, de, accepte, amis = 30) => `
  select (r ->> 'reponse') || ' ' || (r ->> 'neuve')
  from public.repondre_ami(${SAISON_AMIS}, '${qui}', ${String(placeDe(de))}, ${String(accepte)},
    ${String(amis)}, 7) r;`;

const lienEntre = (comptes) => {
  const tous = `array[${Object.values(comptes)
    .map((un) => `'${un}'`)
    .join(", ")}]::uuid[]`;
  return sql(`
    select (select string_agg(right(a.petit::text, 2) || ' ' || right(a.grand::text, 2), ','
        order by a.petit, a.grand)
        from public.amities a where a.petit = any (${tous}) or a.grand = any (${tous})),
      (select string_agg(right(d.de::text, 2) || '>' || right(d.vers::text, 2), ','
        order by d.de, d.vers)
        from public.demandes_ami d where d.de = any (${tous}) or d.vers = any (${tous})),
      (select string_agg(right(n.joueur::text, 2) || ' ' || n.sorte, ',' order by n.id)
        from public.nouvelles_ami n where n.joueur = any (${tous}));`);
};

const tour = (premiere, seconde) =>
  ensemble(`begin; ${premiere} ${SIGNAL} ${AUTRE_ATTEND} commit;`, `${AUTRE_TIENT} ${seconde}`);

const ESSAIS = {
  "la même demande d'ami dans deux onglets : une seule demande": async (essai) => {
    const { un, deux } = ONGLETS;
    const rendus = await tour(demander(un, deux), demander(un, deux));
    attendu(essai, rendus.join(", "), "envoyee true, envoyee false");
    attendu(essai, await lienEntre(ONGLETS), "|11>12|");
  },
  "deux demandes d'ami croisées : une seule amitié, sans demande qui reste": async (essai) => {
    const { un, deux } = CROISEES;
    const rendus = await tour(demander(un, deux), demander(deux, un));
    attendu(essai, rendus.join(", "), "envoyee true, ami true");
    attendu(essai, await lienEntre(CROISEES), "13 14||13 ami");
  },
  "deux acceptations ensemble pour la dernière place d'ami : une seule passe": async (essai) => {
    const { un, deux, plein } = TRENTE;
    const rendus = await tour(repondre(plein, un, true, 1), repondre(plein, deux, true, 1));
    attendu(essai, rendus.join(", "), "ami true, plein false");
    attendu(essai, await lienEntre(TRENTE), "15 17|16>17|15 ami");
  },
  "accepter et refuser dans deux onglets : l'amitié reste": async (essai) => {
    const { un, deux } = AVIS;
    const rendus = await tour(repondre(deux, un, true), repondre(deux, un, false));
    attendu(essai, rendus.join(", "), "ami true, ami false");
    attendu(essai, await lienEntre(AVIS), "18 19||18 ami");
  },
  "une naissance par le lien prend la dernière place d'ami pendant une acceptation": async (
    essai,
  ) => {
    const rendus = await tour(
      arriver(LIEN.venu, "JEN222", 300, 1),
      repondre(LIEN.hote, LIEN.de, true, 1),
    );
    attendu(essai, rendus[1], "plein false");
    attendu(essai, await lienEntre(LIEN), "20 30|29>20|20 arrive");
  },
  "une acceptation prend la dernière place d'ami pendant une naissance par le lien": async (
    essai,
  ) => {
    const rendus = await tour(
      repondre(ACCORD.hote, ACCORD.de, true, 1),
      arriver(ACCORD.venu, "ACCRD2", 300, 1),
    );
    attendu(essai, rendus.join(", "), "ami true, 2|invite");
    attendu(essai, await lienEntre(ACCORD), "39 40||40 ami,39 arrive");
  },
  "le joueur visé passe à son compte pendant la demande : elle va au compte": async (essai) => {
    const rendus = await tour(transferer(DEMENAGE), demander(DEMENAGE.autre, DEMENAGE.visiteur));
    attendu(essai, rendus.join(", "), "t, envoyee true");
    attendu(essai, await lienEntre(DEMENAGE), "|56>50|");
  },
  "qui a demandé passe à son compte pendant la réponse : plus de demande": async (essai) => {
    const rendus = await tour(
      transferer(DEMANDEUR),
      repondre(DEMANDEUR.autre, DEMANDEUR.visiteur, true),
    );
    attendu(essai, rendus.join(", "), "t, aucune false");
    attendu(essai, await lienEntre(DEMANDEUR), "||");
  },
  "le joueur visé supprime son compte pendant la demande : personne": async (essai) => {
    const rendus = await supprimerPendant(SUPPRIME.part, demander(SUPPRIME.reste, SUPPRIME.part));
    attendu(essai, rendus.join(", "), ", personne false");
    attendu(essai, await lienEntre(SUPPRIME), "||");
  },
  "qui a demandé supprime son compte pendant la réponse : plus de demande": async (essai) => {
    const rendus = await supprimerPendant(RETIRE.part, repondre(RETIRE.reste, RETIRE.part, true));
    attendu(essai, rendus.join(", "), ", aucune false");
    attendu(essai, await lienEntre(RETIRE), "||");
  },
  "un joueur lié par une demande supprime son compte pendant le transfert : la partie suit, sans blocage croisé":
    async (essai) => {
      const rendus = await supprimerPendant(TIERS.lie, transferer(TIERS));
      attendu(essai, rendus.join(", "), ", t");
      attendu(essai, await lienEntre(TIERS), "||");
    },
  "un ami commun lit ses nouvelles pendant une reprise : il n'attend pas, la partie suit": async (
    essai,
  ) => {
    const rendus = await ensemble(
      `begin; ${transferer(COMMUN)} ${SIGNAL}
      ${jusqua(verrouTenu(LECTURE_FAITE), "la lecture attend la reprise")} commit;`,
      `${AUTRE_TIENT} ${lire(COMMUN.ami)}
      do $$ begin perform pg_advisory_lock(${String(LECTURE_FAITE)}); end; $$;
      ${jusqua(`not ${verrouTenu(VERROU)}`, "la reprise ne finit pas")}`,
    );
    attendu(essai, rendus.join(", "), "t, ");
    const restes = await sql(`
      select n.sorte, right(n.autre::text, 2), n.vue_le is null
      from public.nouvelles_ami n where n.joueur = '${COMMUN.ami}';`);
    attendu(essai, restes, "ami|80|t");
  },
  "une demande attend la saison sans tenir le verrou d'ami dont une naissance a besoin": async (
    essai,
  ) => {
    const { un, deux } = ORDRE;
    const rendus = await ensemble(
      `begin;
      do $$ begin perform 1 from public.saisons where debut = '2000-03-01' for update; end; $$;
      ${SIGNAL} ${AUTRE_ATTEND}
      select pg_try_advisory_xact_lock(27003, hashtext('${deux}'));
      commit;`,
      `${AUTRE_TIENT} ${demander(un, deux)}`,
    );
    attendu(essai, rendus.join(", "), "t, envoyee true");
  },
  "un visiteur commence sa partie pendant la purge : il reste, et la purge n'attend pas": async (
    essai,
  ) => {
    const rendus = await ensemble(
      `begin; ${naitre(NAISSANCE.naissant)} ${SIGNAL}
      ${jusqua(verrouTenu(PURGE_FAITE), "la purge attend la naissance")} commit;`,
      `${AUTRE_TIENT}
      update public.passage_visiteurs set depuis = '2000-03-01' where seul;
      select public.purger_visiteurs('2000-04-01', 10000);
      do $$ begin perform pg_advisory_lock(${String(PURGE_FAITE)}); end; $$;
      ${jusqua(`not ${verrouTenu(VERROU)}`, "la naissance ne finit pas")}`,
    );
    attendu(essai, rendus.join(", "), "t, 1");
    const restes = await sql(`
      select string_agg(right(u.id::text, 2), ' ') from auth.users u
      where u.id in ('${NAISSANCE.naissant}', '${NAISSANCE.vide}');`);
    attendu(essai, restes, "98");
  },
  "deux transferts en même temps : le second ne touche ni à la place ni à la partie figée": async (
    essai,
  ) => {
    const rendus = await ensemble(
      `begin; ${transferer(DOUBLE)} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
      `${AUTRE_TIENT} ${transferer(DOUBLE)}`,
    );
    attendu(essai, rendus.join(", "), "t, f");
    const restes = await sql(`
      select (select e.etat -> 'counters' ->> 'harvests' from public.etats_joueur e
          where e.joueur = '${DOUBLE.compte}'),
        (select p.place from public.places p where p.joueur = '${DOUBLE.compte}'),
        (select f.place from public.fins_de_saison f where f.joueur = '${DOUBLE.compte}');`);
    attendu(essai, restes, "6|41|41");
  },
  "la partie du visiteur tenue ailleurs : le transfert attend sans tenir celle du compte": async (
    essai,
  ) => {
    const rendus = await ensemble(
      `begin;
      do $$ begin
        perform 1 from public.etats_joueur where joueur = '${CROISE.visiteur}' for update;
        if not found then raise exception 'ECHEC : partie attendue'; end if;
      end; $$;
      ${SIGNAL} ${AUTRE_ATTEND}
      do $$ begin
        perform 1 from public.etats_joueur where joueur = '${CROISE.compte}' for update nowait;
        if not found then raise exception 'ECHEC : la partie du compte a disparu'; end if;
      exception when lock_not_available then
        raise exception 'ECHEC : le transfert tient déjà la partie du compte';
      end; $$;
      commit;`,
      `${AUTRE_TIENT} ${transferer(CROISE)}`,
    );
    attendu(essai, rendus.join(", "), ", t");
  },
  "le compte d'arrivée supprimé pendant le transfert : ni blocage croisé, ni partie perdue": async (
    essai,
  ) => {
    const rendus = await supprimerPendant(DISPARU.compte, transferer(DISPARU));
    attendu(essai, rendus.join(", "), ", f");
    const restes = await sql(`
      select e.etat -> 'counters' ->> 'harvests' from public.etats_joueur e
      where e.joueur = '${DISPARU.visiteur}';`);
    attendu(essai, restes, "8");
  },
  "un ami du visiteur supprime son compte pendant le transfert : la partie suit, sans cet ami":
    async (essai) => {
      const rendus = await supprimerPendant(PERDU.ami, transferer(PERDU));
      attendu(essai, rendus.join(", "), ", t");
      const restes = await sql(`
        select (select e.etat -> 'counters' ->> 'harvests' from public.etats_joueur e
            where e.joueur = '${PERDU.compte}'),
          (select count(*) from public.amities a where '${PERDU.compte}' in (a.petit, a.grand));`);
      attendu(essai, restes, "9|0");
    },
  "qui a invité les deux comptes supprime le sien pendant le transfert : la partie suit, sans blocage croisé":
    async (essai) => {
      const rendus = await supprimerPendant(INVITES.hote, transferer(INVITES));
      attendu(essai, rendus.join(", "), ", t");
      const restes = await sql(`
        select (select e.etat -> 'counters' ->> 'harvests' from public.etats_joueur e
            where e.joueur = '${INVITES.compte}'),
          (select count(*) from public.invitations i
            where i.inviteur = '${INVITES.hote}'
              or i.invite in ('${INVITES.visiteur}', '${INVITES.compte}'));`);
      attendu(essai, restes, "2|0");
    },
  "deux invités arrivent ensemble : la dernière place ordinaire à l'un, celle d'invité à l'autre":
    async (essai) => {
      const rendus = await arriverEnsemble(AMIS.un, AMIS.deux);
      attendu(essai, rendus.join(", "), "1|ocean, 2|invite");
    },
  "un invité ouvre le lien dans deux onglets : une seule place, une seule invitation": async (
    essai,
  ) => {
    const rendus = await arriverEnsemble(AMIS.onglets, AMIS.onglets);
    attendu(essai, rendus.join(", "), "0|plein, 0|plein");
    const restes = await sql(`
      select (select count(*) from public.places p where p.joueur = '${AMIS.onglets}'),
        (select count(*) from public.invitations i where i.invite = '${AMIS.onglets}'),
        (select count(*) from public.amities a where '${AMIS.onglets}' in (a.petit, a.grand));`);
    attendu(essai, restes, "1|1|1");
  },
  "le compte d'arrivée naît par un lien pendant le transfert : la partie suit, son invitation reste":
    async (essai) => {
      const rendus = await ensemble(
        `begin; ${arriver(NE.compte)} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
        `${AUTRE_TIENT} ${transferer(NE)}`,
      );
      attendu(essai, rendus[1], "t");
      const restes = await sql(`
        select (select e.etat -> 'counters' ->> 'harvests' from public.etats_joueur e
            where e.joueur = '${NE.compte}'),
          (select i.inviteur = '${AMIS.hote}' from public.invitations i
            where i.invite = '${NE.compte}'),
          (select count(*) from public.invitations i where i.invite = '${NE.visiteur}');`);
      attendu(essai, restes, "4|t|0");
    },
  "un ami naît par le lien du visiteur pendant la reprise : c'est lui qui passe la borne": async (
    essai,
  ) => {
    const rendus = await ensemble(
      `begin; ${arriver(VENU.venu, "VENU22")} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
      `${AUTRE_TIENT}
      select public.reprendre_partie('${VENU.visiteur}', '${VENU.compte}', 2, 30, 1, 10);`,
    );
    attendu(essai, rendus[1], "t");
    const restes = await sql(`
      select string_agg(right(a.petit::text, 2) || ' ' || right(a.grand::text, 2), ','
        order by a.petit, a.grand)
      from public.amities a
      where a.finie_le is null and '${VENU.compte}' in (a.petit, a.grand);`);
    attendu(essai, restes, "90 92,91 92");
  },
  "un ami naît par le lien du visiteur, son transfert encore ouvert : tout va au compte": async (
    essai,
  ) => {
    const rendus = await naitrePendant(SUIVI, "SUVE22");
    attendu(essai, rendus.join(", "), "t, 1|ocean");
    attendu(essai, await liens(SUIVI), "24 ocean|24 25|24 arrive|24 0,25 1");
    attendu(essai, await sql(arriver(SUIVI.venu, "SUVE22")), "1|ocean");
    await sql(`insert into public.etats_joueur (joueur, saison, etat, version)
      values ('${SUIVI.venu}', ${SAISON_AMIS}, '{"tier":4}', 1);`);
    attendu(essai, await sql(compter(SUIVI.compte)), "1");
    attendu(essai, await coffres(SUIVI.compte), "1|1|0|2|");
  },
  "le code du visiteur cesse de marcher pendant la naissance : la place reste, sans aucun lien":
    async (essai) => {
      const rendus = await naitrePendant(CESSE, "CESS22");
      attendu(essai, rendus.join(", "), "t, 1|");
      attendu(essai, await liens(CESSE), "|||27 0,28 1");
      attendu(essai, await sql(arriver(CESSE.venu, "CESS22")), "1|");
      attendu(essai, await liens(CESSE), "|||27 0,28 1");
    },
  "la naissance attend le verrou du compte sans plus tenir celui du visiteur": async (essai) => {
    const verrou = (joueur) => `(27003, hashtext('${joueur}'))`;
    const rendus = await ensemble(
      `do $$ begin perform pg_advisory_lock${verrou(LACHE.compte)}; end; $$;
      begin; ${transferer(LACHE)} ${SIGNAL} ${AUTRE_ATTEND} commit;
      ${AUTRE_ATTEND}
      select pg_try_advisory_lock${verrou(LACHE.visiteur)};`,
      `${AUTRE_TIENT} ${arriver(LACHE.venu, "TENU22")}`,
    );
    attendu(essai, rendus.join(", "), "t\nt, 1|ocean");
    attendu(essai, await liens(LACHE), "33 ocean|33 34|33 arrive|33 0,34 1");
  },
  "deux onglets demandent un code ensemble : un seul code, le même": async (essai) => {
    const rendus = await ensemble(
      `begin; ${demanderCode("PREM22")} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
      `${AUTRE_TIENT} ${demanderCode("SEC222")}`,
    );
    attendu(essai, rendus.join(", "), "PREM22, PREM22");
  },
  "deux amis finissent leur amitié ensemble : une seule fin, une seule nouvelle": async (essai) => {
    const rendus = await ensemble(
      `begin; ${finir(DOUBLE.compte, DOUBLE.compte, CROISE.compte)} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
      `${AUTRE_TIENT} ${finir(CROISE.compte, DOUBLE.compte, CROISE.compte)}`,
    );
    attendu(essai, rendus.join(", "), "t, f");
    const restes = await sql(`
      select string_agg(n.sorte, ',') from public.nouvelles_ami n
      where n.joueur in ('${DOUBLE.compte}', '${CROISE.compte}');`);
    attendu(essai, restes, "fini");
  },
  "un ami supprime son compte pendant que l'autre finit l'amitié : ni blocage croisé, ni nouvelle":
    async (essai) => {
      const rendus = await supprimerPendant(
        DEPART.part,
        finir(DEPART.reste, DEPART.reste, DEPART.part),
      );
      attendu(essai, rendus.join(", "), ", f");
      const restes = await sql(`
        select count(*) from public.nouvelles_ami n
        where '${DEPART.reste}' in (n.joueur, n.autre);`);
      attendu(essai, restes, "0");
    },
  "deux prises des coffres d'ami ensemble : une seule prend": async (essai) => {
    const rendus = await ensemble(
      `begin; ${prendre(PRISE.hote, 71)} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
      `${AUTRE_TIENT} ${prendre(PRISE.hote, 72)}`,
    );
    attendu(essai, rendus.join(", "), "t, f");
    attendu(essai, await coffres(PRISE.hote), "0|3|3|2|71");
  },
  "deux visites comptent ensemble : un ami ne compte qu'une fois": async (essai) => {
    const rendus = await ensemble(
      `begin; ${compter(COMPTE.hote)} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
      `${AUTRE_TIENT} ${compter(COMPTE.hote)}`,
    );
    attendu(essai, rendus.join(", "), "1, ");
    attendu(essai, await coffres(COMPTE.hote), "1|1|0|1|");
  },
  "un ami compté pendant une prise : la prise passe, son coffre reste à prendre": async (essai) => {
    const rendus = await ensemble(
      `begin; ${compter(MELE.hote)} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
      `${AUTRE_TIENT} ${prendre(MELE.hote, 73)}`,
    );
    attendu(essai, rendus.join(", "), "1, t");
    attendu(essai, await coffres(MELE.hote), "1|4|3|2|73");
  },
  "un invité supprime son compte pendant qu'on le compte : l'autre compte, sans attendre": async (
    essai,
  ) => {
    const rendus = await ensemble(
      `begin;
      do $$ begin perform 1 from auth.users where id = '${QUITTE.parti}' for update; end; $$;
      ${SIGNAL}
      ${jusqua(
        `exists (select 1 from public.codes_ami c where c.joueur = '${QUITTE.hote}' and c.comptes > 0)`,
        "compter attend le compte qui se supprime",
      )}
      delete from auth.users where id = '${QUITTE.parti}'; commit;`,
      `${AUTRE_TIENT} ${compter(QUITTE.hote)}`,
    );
    attendu(essai, rendus.join(", "), ", 1");
    attendu(essai, await coffres(QUITTE.hote), "1|1|0|1|");
    const restes = await sql(`
      select string_agg(n.sorte, ',' order by n.id) from public.nouvelles_ami n
      where n.joueur = '${QUITTE.hote}';`);
    attendu(essai, restes, "arrive,compte");
  },
  "un invité au palier 4 tenu ailleurs pendant la naissance de trop : son invitation reste, et compte à la visite suivante":
    async (essai) => {
      await ensemble(
        `begin;
        do $$ begin perform 1 from auth.users where id = '${MENACE.tenu}' for update; end; $$;
        ${SIGNAL}
        ${jusqua(
          `exists (select 1 from public.invitations i where i.invite = '${MENACE.venu}')`,
          "la naissance attend l''invité tenu ailleurs",
        )}
        commit;`,
        `${AUTRE_TIENT} ${arriver(MENACE.venu, "MENA22", 1)}`,
      );
      const restes = await sql(`
        select string_agg(right(i.invite::text, 2), ',' order by i.invite)
        from public.invitations i where i.inviteur = '${MENACE.hote}' and i.compte_le is null;`);
      attendu(essai, restes, "46,47");
      attendu(essai, await sql(compter(MENACE.hote)), "1");
    },
  "qui invite supprime son compte pendant une naissance rejouée avec une invitation en trop : pas de blocage croisé":
    async (essai) => {
      const rendus = await supprimerPendant(REJOUE.hote, arriver(REJOUE.place, "REJE22", 1));
      attendu(essai, rendus.join(", "), ", 0|ailleurs");
      const restes = await sql(`
        select count(*) from public.invitations i where i.inviteur = '${REJOUE.hote}';`);
      attendu(essai, restes, "0");
    },
  "qui invite supprime son compte pendant une naissance par son lien : la place reste, sans aucun lien":
    async (essai) => {
      const { hote, venu } = PARTI;
      const rendus = await supprimerPendant(hote, arriver(venu, "PARTE2"));
      attendu(essai, rendus.join(", "), ", 1|");
      attendu(essai, await liens({ visiteur: hote, compte: hote, venu }), "|||75 1");
    },
  "l'ami pillé supprime son compte pendant le troisième pillage : ni blocage croisé, ni triche":
    async (essai) => {
      const rendus = await supprimerPendant(PILLAGE.pille, regler(PILLAGE));
      attendu(essai, rendus.join(", "), ", f");
      const restes = await sql(`
        select (select count(*) from public.signalements_comptes c
            where c.joueur = '${PILLAGE.pilleur}'),
          (select count(*) from public.sanctions s where s.joueur = '${PILLAGE.pilleur}');`);
      attendu(essai, restes, "0|0");
    },
  "l'ami pillé ferme sa fenêtre dans deux onglets : une seule heure notée": async (essai) => {
    const rendus = await ensemble(
      `begin; ${fermer(FENETRE)} ${SIGNAL} ${AUTRE_ATTEND} commit;`,
      `${AUTRE_TIENT} ${fermer(FENETRE)}`,
    );
    attendu(essai, rendus.join(", "), "t, f");
    const restes = await sql(`
      select a.petit_vu_le is null, a.grand_vu_le is not null from public.amities a
      where a.grand = '${FENETRE.pille}';`);
    attendu(essai, restes, "t|t");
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
  console.log(`::error title=Deux sessions::${String(erreur.message).replaceAll("\n", " ")}`);
  process.exitCode = 1;
});
