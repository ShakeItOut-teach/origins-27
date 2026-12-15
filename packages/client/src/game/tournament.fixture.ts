/**
 * Une réponse du chemin `tournoi` telle que le serveur l'envoie (spécification du tournoi,
 * partie 11), pour les tests et les captures : un monde de cinq APEX, dont un organisme de
 * l'océan, deux alliances, et le joueur (place 7) troisième.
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

export const MEETINGS = [
  {
    opponent: 3,
    points: [0, 3],
    left: [1_200, 4_800],
    combats: [combat(9_800, 12_300, false), combat(14_100, 11_000, false)],
  },
  {
    opponent: 9,
    points: [2, 1],
    left: [2_000, 2_000],
    combats: [combat(12_000, 6_400, true), combat(12_100, 11_000, false)],
  },
  {
    opponent: 41,
    points: [2, 1],
    left: [3_400, 1_100],
    combats: [combat(8_000, 9_000, false), combat(5_000, 11_000, true)],
  },
  {
    opponent: 12,
    points: [1, 2],
    left: [900, 2_500],
    combats: [combat(10_500, 9_900, true), combat(12_600, 11_000, false)],
  },
] as const;

export const BANNERS = [
  { banner: "aby", points: 16, apexes: 2, best: 1, rank: 1 },
  { banner: "krk", points: 7, apexes: 1, best: 2, rank: 2 },
] as const;

/** Le monde compté, vu par le joueur de la place 7. */
export const COUNTED_PAYLOAD = {
  status: "done",
  tournament: {
    world: 2,
    counted: true,
    simulated: true,
    standings: STANDINGS,
    banners: BANNERS,
    hallOfFame: null,
    me: STANDINGS[2],
    meetings: MEETINGS,
  },
} as const;

/** Le même monde, vu par un joueur qui n'est pas sorti des eaux. */
export const NOT_APEX_PAYLOAD = {
  status: "done",
  tournament: { ...COUNTED_PAYLOAD.tournament, me: null, meetings: [] },
} as const;

export const COUNTING_PAYLOAD = {
  status: "done",
  tournament: { world: 2, counted: false },
} as const;
