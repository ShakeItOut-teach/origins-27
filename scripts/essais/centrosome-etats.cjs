const { FROZEN } = require("./gestes.cjs");

const MICRO = 1_000_000;

const ARMY = {
  ...{ hunter: 40, armored: 25, swift: 12, toxic: 60, guardian: 30, rotifer: 36, tardigrade: 18 },
  ...{ copepod: 9, chaetognath: 48, ostracod: 16, larvacean: 10, eurypterid: 22, trilobite: 14 },
};
const YOUNG = { hunter: 45, armored: 30, swift: 12, toxic: 60, guardian: 30 };
const CALM = "eurypterid";
const NO_PRICE = `const paid = { sugar: 0, bricks: 0, proteins: 0 };`;
const lots = (first, others) => `${FROZEN} ${NO_PRICE}
  state.training = { troop: "${first[0]}", remaining: ${String(first[1])}, nextAt: state.now + 60_000 };
  state.trainingQueue = ${JSON.stringify(others)}.map(([troop, count]) => ({ troop, count, paid }));`;
const THREE = lots(
  ["trilobite", 12],
  [
    ["eurypterid", 20],
    ["nautiloid", 5],
  ],
);
const TWO_JUST_NOW = `${lots(["trilobite", 12], [["eurypterid", 20]])}
  state.undo = { target: "training", what: "eurypterid", level: 20, until: state.now + 600_000, paid };`;
const LONG = lots(
  ["trilobite", 98_700],
  [
    ["copepod", 1200],
    ["eurypterid", 98_700],
  ],
);
const LONG_JUST_NOW = `${LONG}
  state.undo = { target: "training", what: "eurypterid", level: 98_700, until: state.now + 600_000, paid };`;
const SIX = lots(
  ["copepod", 40],
  [
    ["conodont", 20],
    ["copepod", 1200],
    ["conodont", 20],
    ["copepod", 20],
    ["conodont", 20],
  ],
);

const stateOf = ({
  amounts = [165_000, 150_000, 4_900],
  troops = ARMY,
  rank = 5,
  organelles = {},
  change = "",
}) => `
  state.now = Date.now();
  state.seasonStart = state.now - 19 * 86_400_000;
  state.zone = 0;
  state.mutations = ["swiftCilia", "thickWall"];
  state.troopRank = ${String(rank)};
  Object.assign(state.organelles, {
    nucleus: 18, mitochondrion: 17, vacuole: 18, cilia: 16, ribosome: 17, nursery: 16, wall: 16,
    receptor: 14, plasmid: 16, reticulum: 16, symbiosome: 16,
  }, ${JSON.stringify(organelles)});
  for (const troop of Object.keys(state.troops)) state.troops[troop] = 0;
  Object.assign(state.troops, ${JSON.stringify(troops)});
  state.resources = {
    sugar: ${String(amounts[0] * MICRO)},
    bricks: ${String(amounts[1] * MICRO)},
    proteins: ${String(amounts[2] * MICRO)},
  };
  ${change}`;

const EARLY = { nucleus: 3, mitochondrion: 3, vacuole: 2, nursery: 1, wall: 0 };
const LOW = { nucleus: 7, mitochondrion: 7, ribosome: 6, nursery: 5, reticulum: 4, wall: 3 };
const FIRST_DAY = {
  ...{ tier: 4, last: "hunter", rank: 1, troops: { hunter: 45, armored: 30, swift: 12 } },
  organelles: { ...LOW, wall: 0, receptor: 0, plasmid: 0 },
  change: `state.seasonStart = state.now - 3_600_000; state.counters.huntsWon = 0;`,
  ...{ closed: true, waits: true },
};
const SCENES = [
  { name: "repos", last: CALM },
  {
    name: "debut",
    ...{ tier: 4, rank: 1, last: "hunter", troops: { hunter: 4, swift: 2 } },
    ...{ amounts: [620, 240, 8], organelles: EARLY },
  },
  { name: "sans-troupe", tier: 4, rank: 1, troops: {}, amounts: [620, 240, 8], organelles: EARLY },
  { name: "ouverture", rank: 2, last: "toxic", troops: { hunter: 45, armored: 30, toxic: 3 } },
  { name: "ancienne", last: "toxic" },
  {
    name: "branches",
    ...{ last: "volvox", troops: { ...ARMY, hunter: 2820, volvox: 12, foraminifer: 1240 } },
    change: `state.paths = {
      breath: { path: "chemosynthesis", at: state.now },
      sense: { path: "pseudopods", at: state.now },
      body: { path: "colony", at: state.now },
    };`,
  },
  {
    name: "ferme",
    ...{ last: "toxic", rank: 2, troops: YOUNG, touch: "troop-pick-rotifer", closed: true },
  },
  {
    name: "ferme-loin",
    ...{ last: "toxic", rank: 2, troops: YOUNG, touch: "troop-pick-rotifer", closed: true },
    organelles: LOW,
  },
  {
    name: "ferme-tout-au-bout",
    ...{ last: "hunter", rank: 1, troops: { hunter: 45, armored: 30, swift: 12 }, closed: true },
    touch: "troop-pick-eurypterid",
    organelles: LOW,
  },
  {
    name: "transport-ferme",
    ...{ last: "hunter", rank: 1, troops: { hunter: 45, armored: 30, swift: 12 }, closed: true },
    touch: "troop-role-porte",
  },
  { ...FIRST_DAY, name: "ferme-jour-1-un-organite", touch: "troop-pick-rotifer" },
  { ...FIRST_DAY, name: "ferme-jour-1-plusieurs", touch: "troop-pick-chaetognath" },
  { ...FIRST_DAY, name: "ferme-jour-1-anglais", touch: "troop-pick-eurypterid", lang: "en" },
  { name: "en-train-de-naitre", last: "trilobite", change: THREE },
  { name: "deux-lots-annuler", last: "trilobite", change: TWO_JUST_NOW },
  { name: "file-depliee", last: "trilobite", change: THREE, touch: "births-line" },
  { name: "file-pleine", last: CALM, change: SIX, path: "birth-full" },
  { name: "file-pleine-depliee", last: CALM, change: SIX, touch: "births-line" },
  { name: "manque", last: CALM, amounts: [165_000, 150_000, 6], path: "birth-path-hunt" },
  { name: "rien", last: CALM, amounts: [0, 0, 0] },
  {
    name: "affame",
    ...{ last: "rotifer", amounts: [0, 500, 500], troops: { rotifer: 9_000 } },
    path: "birth-path-eaten",
  },
  {
    name: "attente",
    ...{ last: "rotifer", amounts: [40, 9_000, 900], troops: { rotifer: 1 }, change: FROZEN },
    path: "birth-path-wait",
  },
  {
    name: "reserve-petite",
    ...{ last: CALM, amounts: [60, 60, 90], organelles: { vacuole: 0 } },
    path: "birth-path-store",
  },
  {
    name: "a-batir",
    ...{ last: CALM, organelles: { ribosome: 0 }, amounts: [60_000, 0, 2_400] },
    path: "birth-path-build",
  },
  {
    name: "immense",
    ...{ last: "rotifer", amounts: [90_000_000, 40_000_000, 9_000_000] },
    troops: { hunter: 98_765, rotifer: 1_234_567, copepod: 9_876, trilobite: 45_678 },
    change: lots(["rotifer", 123_456], [["copepod", 98_765]]),
  },
  { name: "longue-file", last: CALM, change: LONG },
  { name: "longue-file-depliee", last: CALM, change: LONG, touch: "births-line" },
  { name: "longue-file-annuler", last: CALM, change: LONG_JUST_NOW },
  { name: "longue-file-annuler-depliee", last: CALM, change: LONG_JUST_NOW, touch: "births-line" },
  {
    name: "chantier",
    last: CALM,
    change: `state.construction = { organelle: "nursery", toLevel: 17, endsAt: state.now + 18_720_000 };`,
  },
  { name: "aide", last: CALM, touch: "legend-open" },
  { name: "anglais", last: "chaetognath", lang: "en", change: THREE },
  { name: "mots-simples", last: CALM, terms: "simples", each: true },
  { name: "mots-simples-anglais", last: CALM, terms: "simples", lang: "en", each: true },
];

module.exports = { CALM, SCENES, stateOf };
