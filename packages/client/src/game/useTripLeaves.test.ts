import { advance } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { cutTrips } from "./cutTrips";
import type { CutTrip } from "./cutTrips";
import { at, duel, hunt, PREYS, raid, sent, trip, troopPlayer } from "./sorties.fixture";
import { isFighting, TripPoser } from "./tripPose";
import type { Pose, RoadShift } from "./tripPose";
import { BEATS, dropLay, momentAt, swimTo, TALL } from "./tripSwim.fixture";
import { settledTrips } from "./useTripLeaves";
import type { LeaveNotes } from "./useTripLeaves";

const LAY = dropLay(4, TALL);
const SPOT = LAY.placed.get(at(PREYS, 0)) ?? { x: 0, y: 0 };
const BEAT = 250;

interface Sight {
  readonly trip: CutTrip;
  readonly poses: readonly Pose[];
  readonly isBack: boolean;
  readonly isFight: boolean;
}

function watch() {
  const poser = new TripPoser(BEATS);
  let notes: LeaveNotes = new Map();
  let way: RoadShift | null = null;
  return (state: PlayerState, now = state.now): Sight => {
    const seen = settledTrips(cutTrips(state), state.now, notes);
    ({ notes } = seen);
    const [only] = seen.trips;
    if (only === undefined) throw new Error("trajet attendu");
    const swim = swimTo({ ...LAY, placed: new Map([[only.target, SPOT]]) }, only);
    way ??= { road: swim.road, before: null, part: 1, links: [], isFresh: false };
    poser.pose({ room: null, trips: [swim] }, swim, way, momentAt(now));
    return {
      trip: only,
      poses: poser.poses.slice(0, poser.count).map((pose) => ({ ...pose })),
      isBack: poser.trail.isBack && poser.trail.to > poser.trail.from,
      isFight: isFighting(swim, now),
    };
  };
}

function hours(state: PlayerState): { readonly arrivesAt: number; readonly resolveAt: number } {
  const [out] = state.sorties;
  if (out === undefined || out.type === "expedition") throw new Error("groupe attendu");
  return out;
}

const later = (state: PlayerState, now: number): PlayerState => advance(state, now).state;

function lost(state: PlayerState): PlayerState {
  return {
    ...state,
    sorties: state.sorties.map((out) =>
      out.type === "expedition"
        ? out
        : { ...out, outcome: { won: true, struck: true, losses: { ...out.party, hunter: 0 } } },
    ),
  };
}

function steady(before: readonly Pose[], after: readonly Pose[]): void {
  const next = new Map(after.map((pose) => [pose.rank, pose]));
  for (const pose of before) {
    const found = next.get(pose.rank);
    if (found === undefined) throw new Error(`cellule ${String(pose.rank)} disparue`);
    expect(Math.hypot(found.x - pose.x, found.y - pose.y)).toBeLessThan(6);
  }
}

describe("l'heure où le groupe repart", () => {
  it("touchée tôt, la proie n'est plus bousculée et le groupe rentre", () => {
    for (const [order, strike] of [
      [hunt(0), { type: "strikeHunt" }],
      [raid(0), { type: "strikeRaid" }],
    ] as const) {
      const see = watch();
      const out = sent(troopPlayer(), order);
      const there = later(out, hours(out).arrivesAt + 1000);
      const fight = see(there);
      expect(fight.isFight).toBe(true);
      const struck = sent(there, strike);
      const touched = see(struck, struck.now + 1);
      steady(fight.poses, touched.poses);
      const [first] = struck.sorties;
      const soon = see(later(struck, struck.now + BEAT));
      expect(soon.isFight).toBe(false);
      expect(soon.isBack).toBe(true);
      expect(soon.trip.times.leavesAt).toBe(struck.now);
      expect(soon.trip.times.returnsAt).toBe(first?.returnsAt);
    }
  });

  it("un duel sans résultat ne commence pas à rentrer", () => {
    const see = watch();
    const state = duel();
    const { resolveAt } = hours(state);
    const before = see({ ...state, now: resolveAt - 100 });
    const after = see({ ...state, now: resolveAt - 100 }, resolveAt + 140);
    expect(after.isFight).toBe(true);
    expect(after.isBack).toBe(false);
    expect(after.trip.reach).toBe(1);
    steady(before.poses, after.poses);
    expect(see({ ...state, now: resolveAt + 60_000 }).isFight).toBe(true);
  });

  it("une chasse sans résultat ne commence pas à rentrer", () => {
    const see = watch();
    const state = sent(troopPlayer(), hunt(0));
    const { resolveAt } = hours(state);
    const between = see(later(state, resolveAt - 10), resolveAt + 230);
    expect(between.isFight).toBe(true);
    expect(between.isBack).toBe(false);
  });

  it("un résultat en retard ne fait pas sauter le groupe", () => {
    const see = watch();
    const state = duel();
    const known = hours(state).resolveAt + 5000;
    let was = see({ ...state, now: known - BEAT }, known - 16).poses;
    const done = lost({ ...state, now: known });
    const alphas = new Set<number>();
    for (let now = known; now < known + 1500; now += 16) {
      const { poses } = see({ ...done, now });
      const seen = new Set(poses.map(({ rank }) => rank));
      steady(
        was.filter(({ rank, alpha }) => seen.has(rank) || alpha > 0.05),
        poses,
      );
      for (const { alpha } of poses) alphas.add(alpha);
      was = poses;
    }
    expect([...alphas].filter((alpha) => alpha > 0 && alpha < 1).length).toBeGreaterThan(20);
  });

  it("une carte rouverte longtemps après ne date pas le départ de la réouverture", () => {
    const see = watch();
    const state = duel();
    const { resolveAt } = hours(state);
    see({ ...state, now: resolveAt - 1000 });
    const shown = see(lost({ ...state, now: resolveAt + 5000 }));
    expect(shown.trip.times.leavesAt).toBe(resolveAt);
    expect(see(lost({ ...state, now: resolveAt + 5250 })).trip.times.leavesAt).toBe(resolveAt);
  });

  it("une récolte et une sortie rappelée gardent les heures du moteur", () => {
    const state = sent(troopPlayer(), trip(0), hunt(0));
    const sorties = state.sorties.map((out) => ({ ...out, cancelled: out.type === "hunt" }));
    const trips = cutTrips({ ...state, sorties });
    expect(settledTrips(trips, state.now, new Map()).trips).toEqual(trips);
  });
});
