/**
 * Une réponse du chemin `tournoi` telle que le serveur l'envoie (spécification du tournoi,
 * partie 11), pour les tests et les captures : un monde de cinq APEX, dont un organisme de
 * l'océan, deux alliances, et le joueur (place 7) troisième. Le Hall of Fame est celui que le
 * moteur en tire (`tournamentFame`) : la bannière première et ses APEX humains, le meilleur APEX.
 */
const standing = (
  slot: number,
  name: string,
  lineage: string,
  banner: string | null,
  score: { readonly points: number; readonly won: number; readonly rank: number },
) => ({ slot, name, lineage, banner, human: true, ...score });

export const STANDINGS = [
  standing(3, "Velum gigas", "tyrannosaur", "aby", { points: 11, won: 4, rank: 1 }),
  standing(12, "Cornu lentus", "triceratops", "krk", { points: 7, won: 3, rank: 2 }),
  standing(7, "Lepto viridis", "ankylosaur", "aby", { points: 5, won: 2, rank: 3 }),
  {
    ...standing(41, "Ostra minor", "pterosaur", "krk", { points: 4, won: 1, rank: 4 }),
    human: false,
  },
  standing(9, "Pinna solitaria", "stegosaur", null, { points: 3, won: 0, rank: 5 }),
] as const;

const combat = (force: number, guard: number, won: boolean) => ({ force, guard, won });
const third = (mine: boolean, by: "left" | "landing" | "slot") => ({ mine, by });

export const MEETINGS = [
  {
    opponent: 3,
    points: [0, 3],
    left: [1_200, 4_800],
    combats: [combat(9_800, 12_300, false), combat(14_100, 11_000, false)],
    third: third(false, "left"),
  },
  {
    opponent: 9,
    points: [2, 1],
    left: [2_000, 2_000],
    combats: [combat(12_000, 6_400, true), combat(12_100, 11_000, false)],
    // Ce qui reste vaut autant des deux côtés : le joueur est sorti des eaux le premier.
    third: third(true, "landing"),
  },
  {
    opponent: 41,
    points: [2, 1],
    left: [3_400, 1_100],
    combats: [combat(8_000, 9_000, false), combat(5_000, 11_000, true)],
    third: third(true, "left"),
  },
  {
    opponent: 12,
    points: [1, 2],
    left: [900, 2_500],
    combats: [combat(10_500, 9_900, true), combat(12_600, 11_000, false)],
    third: third(false, "left"),
  },
] as const;

export const BANNERS = [
  { banner: "aby", points: 16, apexes: 2, best: 1, rank: 1 },
  { banner: "krk", points: 7, apexes: 1, best: 2, rank: 2 },
] as const;

const fameApex = ({ name, lineage, banner, points, won, rank }: (typeof STANDINGS)[number]) => ({
  name,
  lineage,
  banner,
  points,
  won,
  rank,
});

export const HALL_OF_FAME = {
  winner: { banner: "aby", points: 16, members: [fameApex(STANDINGS[0]), fameApex(STANDINGS[2])] },
  champion: fameApex(STANDINGS[0]),
  apexes: { humans: 4, simulated: 1 },
} as const;

/** Ce qui est entré au tournoi avec le joueur de la place 7, figé à la fermeture. */
export const ARMY = {
  lineage: "ankylosaur",
  cells: [
    { troop: "hunter", rank: 1, count: 1_200 },
    { troop: "armored", rank: 1, count: 800 },
    { troop: "toxic", rank: 2, count: 300 },
    { troop: "rotifer", rank: 3, count: 120 },
  ],
  companion: { form: { stage: 2, family: "predation", second: null, pure: false } },
} as const;

/** Le monde compté, vu par le joueur de la place 7. */
export const COUNTED_PAYLOAD = {
  status: "done",
  tournament: {
    world: 2,
    counted: true,
    simulated: true,
    standings: STANDINGS,
    banners: BANNERS,
    hallOfFame: HALL_OF_FAME,
    me: STANDINGS[2],
    army: ARMY,
    meetings: MEETINGS,
  },
} as const;

/** Le même monde, vu par un joueur qui n'est pas sorti des eaux. */
export const NOT_APEX_PAYLOAD = {
  status: "done",
  tournament: { ...COUNTED_PAYLOAD.tournament, me: null, army: null, meetings: [] },
} as const;

export const COUNTING_PAYLOAD = {
  status: "done",
  tournament: { world: 2, counted: false },
} as const;
