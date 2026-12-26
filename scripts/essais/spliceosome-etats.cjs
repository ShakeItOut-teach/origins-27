const { FROZEN } = require("./gestes.cjs");

const YOUNG = { hunter: 42, armored: 30, swift: 20 };
const ARMY = { ...YOUNG, toxic: 60, guardian: 24, scout: 18, rotifer: 36, tardigrade: 9 };

const lots = (list) => `${FROZEN}
  state.splicing = {
    nextAt: state.now + 60_000,
    lots: ${JSON.stringify(list)}.map(([troop, into, count]) => ({
      troop, into, count, remaining: count, at: state.now - 600_000,
      price: { sugar: 100_000_000, bricks: 60_000_000, proteins: 5_000_000 },
    })),
  };`;
const TWO = [
  ["hunter", "toxic", 25],
  ["armored", "tardigrade", 12],
];
const SIX = [...TWO, ...TWO, ...TWO];
const LONG = [
  ["hunter", "eurypterid", 98_700],
  ["armored", "trilobite", 1200],
  ["hunter", "toxic", 98_700],
];
const BIRTHS = `
  state.training = { troop: "swift", remaining: 8, nextAt: state.now + 60_000 };`;

const AWAY = `${FROZEN}
  const nobody = Object.fromEntries(Object.keys(state.troops).map((id) => [id, 0]));
  state.escort = {
    attack: "1", slot: 9, startedAt: state.now - 60_000, arrivesAt: state.now + 3_600_000,
    returnsAt: null, held: false, party: { ...nobody, hunter: 30 }, losses: nobody,
  };`;
const WORKS = `${FROZEN}
  state.construction = { organelle: "spliceosome", toLevel: 13, endsAt: state.now + 18_720_000 };`;
const CLOSED = `state.seasonStart = state.now - 28 * 86_400_000;`;

const SCENES = [
  { name: "choix", into: "toxic", rank: 3 },
  { name: "ouverture", into: "toxic", rank: 2, troops: YOUNG, lone: true },
  { name: "lvl-max", rank: 5, touch: "splice-top", into: "eurypterid" },
  { name: "ressources-manquantes", rank: 3, amounts: [165_000, 150_000, 0], why: "birth-missing" },
  { name: "file-en-cours", rank: 3, change: lots(TWO) },
  { name: "file-depliee", rank: 3, change: lots(TWO), touch: "births-line" },
  { name: "longue-file", rank: 5, change: lots(LONG) },
  { name: "longue-file-depliee", rank: 5, change: lots(LONG), touch: "births-line" },
  { name: "file-pleine", rank: 3, change: lots(SIX), why: "splice-why-busy" },
  {
    name: "toutes-enfermees",
    ...{ rank: 3, troops: { swift: 5 }, change: lots(TWO), touch: "troop-role-frappe" },
    why: "splice-why-locked",
  },
  { name: "toutes-en-route", rank: 3, troops: {}, change: AWAY, why: "splice-why-away" },
  {
    name: "enfermees-beaucoup",
    ...{ rank: 5, troops: { hunter: 42 }, change: lots([["hunter", "toxic", 98_700]]) },
    locked: { fr: "98,7k", en: "98.7k" },
  },
  { name: "aucune", rank: 3, troops: { swift: 0 }, why: "splice-why-none" },
  { name: "aide", rank: 3, touch: "legend-open", tall: true },
  { name: "chantier", rank: 3, change: WORKS, tall: true },
  {
    name: "immense",
    ...{ rank: 5, amounts: [90_000_000, 80_000_000, 9_000_000] },
    troops: { hunter: 1_234_567, toxic: 98_765, armored: 45_678, rotifer: 9_876 },
    change: lots([
      ["hunter", "eurypterid", 123_456],
      ["armored", "trilobite", 98_765],
    ]),
  },
];

module.exports = { ARMY, BIRTHS, CLOSED, SCENES, TWO, YOUNG, lots };
