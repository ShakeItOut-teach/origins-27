import { BALANCE, RANKING_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  WORLD_PLACES,
  ZONE_COUNT,
  advance,
  applyOrder,
  bannerOf,
  cellDistance,
  cellIn,
  contestBoard,
  createPlayer,
  humanCard,
  nearestBanner,
  oceanOrganisms,
  oceanRivals,
  partyOf,
  playerCell,
  rankOf,
  ranking,
  reinforcements,
  ringCells,
  rivalName,
  seenOrganisms,
  serializeState,
  slotBanner,
  withCrowd,
  zoneAt,
} from "./index";
import type { PlayerState } from "./index";
import { rivalFace } from "./rivals";
import { LATE, living, rivalOf, seenBy } from "./true-cell.fixture";

const { organisms: ORGANISMS, guests: GUESTS } = BALANCE.world;
const WORLDS = [1, 11, 22, 27, 88, 4242];
const ZONES = Array.from({ length: ZONE_COUNT }, (_, zone) => zone);
const GUEST_SLOTS = Array.from({ length: GUESTS }, (_, index) => ORGANISMS + index);

function guest(slot: number, zone = 0, patch: Partial<PlayerState> = {}): PlayerState {
  return { ...living(slot, zone), ...patch };
}

function allied(state: PlayerState, banner = bannerOf(state.worldSeed, 503)): PlayerState {
  const settled = advance(state, state.now + DAY_MS).state;
  if (settled.alliance === null) throw new Error("alliance attendue");
  return { ...settled, alliance: { ...settled.alliance, banner } };
}

describe("dix places d'invités à côté des cinq cents", () => {
  it("un océan compte dix places de plus que d'organismes", () => {
    expect([ORGANISMS, GUESTS, WORLD_PLACES]).toEqual([500, 10, 510]);
  });

  it("dans chaque zone de chaque monde, les dix cases sont à elles et assez écartées", () => {
    for (const world of WORLDS) {
      for (const zone of ZONES) {
        const cells = Array.from({ length: WORLD_PLACES }, (_, slot) => cellIn(world, slot, zone));
        expect(new Set(cells.map(({ x, y }) => `${String(x)}:${String(y)}`)).size).toBe(510);
        for (const slot of GUEST_SLOTS) {
          const cell = cellIn(world, slot, zone);
          expect(zoneAt(cell.x, cell.y)).toBe(zone);
          for (const [other, taken] of cells.entries()) {
            if (other === slot) continue;
            expect(Math.hypot(cell.x - taken.x, cell.y - taken.y)).toBeGreaterThanOrEqual(
              BALANCE.ocean.move.clearance,
            );
          }
        }
      }
    }
  });

  it("les cinq cents autres gardent la case de leur rang", () => {
    for (const world of WORLDS) {
      for (const zone of ZONES) {
        const cells = ringCells(world, zone);
        for (let slot = 0; slot < ORGANISMS; slot += 1) {
          const rank = rankOf(world, slot);
          if (rank < cells.length) expect(cellIn(world, slot, zone)).toEqual(cells[rank]);
        }
      }
    }
  });

  it("une partie au numéro hors de l'océan garde une case dans chaque zone, sans erreur (B-31)", () => {
    for (const zone of ZONES) {
      for (const slot of [WORLD_PLACES, 600, 9999]) {
        expect(cellIn(27, slot, zone)).toEqual(cellIn(27, slot % ORGANISMS, zone));
      }
    }
  });

  it("la mémoire vidée, un invité retrouve sa case au bord de la surface (B-30)", () => {
    const surface = ZONE_COUNT - 1;
    const first = cellIn(27, 509, surface);
    for (let world = 2000; world < 2080; world += 1) cellIn(world, 0, surface);
    expect(cellIn(27, 509, surface)).toEqual(first);
  });
});

describe("un invité absent n'existe pas", () => {
  const alone = allied(living(4, 0));

  it("l'océan garde ses cinq cents habitants", () => {
    const met = seenBy(alone, living(9, 0));
    expect(oceanOrganisms(27, LATE)).toHaveLength(ORGANISMS);
    expect(seenOrganisms(met, LATE)).toHaveLength(ORGANISMS);
    expect(ranking(met, "power").rows).toHaveLength(ORGANISMS);
  });

  it("ni nom, ni visage, ni bannière, ni attaque possible", () => {
    expect(rivalName(alone, "o:503")).toBe("");
    expect(rivalFace(alone, "o:503")).toBeNull();
    expect(slotBanner(alone, 503)).toBeNull();
    const party = partyOf({ hunter: 1 });
    const ready = { ...alone, troops: party };
    expect(applyOrder(ready, { type: "sendRaid", rival: "o:503", party }, ready.now)).toMatchObject(
      { ok: false, error: "unknownRival" },
    );
  });
});

describe("un invité présent se voit comme un vrai joueur", () => {
  const host = allied(living(4, 1));

  it("sur la carte, à la zone et à la case de sa vitrine", () => {
    for (const zone of ZONES) {
      const friend = guest(503, zone);
      const viewer = living(4, zone);
      const shown = rivalOf(oceanRivals(seenBy(viewer, friend)), friend);
      expect(shown).toMatchObject({
        human: true,
        name: humanCard(friend).name,
        ...playerCell(friend),
      });
    }
    const moved = guest(503, 1, { place: cellIn(27, 508, 1) });
    expect(rivalOf(oceanRivals(seenBy(host, moved)), moved)).toMatchObject(cellIn(27, 508, 1));
  });

  it("une vitrine d'une zone inconnue reste hors de l'océan, sans erreur", () => {
    const card = { ...humanCard(guest(503)), zone: ZONE_COUNT };
    const viewer = withCrowd(host, { cards: [card] });
    expect(seenOrganisms(viewer, LATE)).toHaveLength(ORGANISMS);
  });

  it("dans chaque classement : 501, puis 510", () => {
    for (const count of [1, GUESTS]) {
      const viewer = seenBy(host, ...GUEST_SLOTS.slice(0, count).map((slot) => guest(slot)));
      for (const id of RANKING_IDS) {
        const { rows } = ranking(viewer, id);
        expect(rows).toHaveLength(ORGANISMS + count);
        expect(rows.filter((row) => row.human && !row.me)).toHaveLength(count);
      }
    }
  });

  it("au concours de la semaine, jusqu'au dernier des dix", () => {
    const week = contestBoard(host)?.week;
    if (week === undefined) throw new Error("concours attendu");
    const cards = GUEST_SLOTS.map((slot) => ({ ...humanCard(guest(slot)), week, contest: 1e12 }));
    const rows = contestBoard(withCrowd(host, { cards }))?.rows ?? [];
    expect(rows.slice(0, GUESTS).map((row) => row.name)).toEqual(cards.map((card) => card.name));
    expect(rows[GUESTS]?.score).toBeLessThan(1e12);
    const seated = contestBoard(withCrowd(host, { cards: [] }));
    expect(seated?.rows.every((row) => row.name !== "" || row.me)).toBe(true);
  });

  it("l'invité voit les cinq cents, son hôte à sa vraie case, et se classe 501 avec eux", () => {
    const me = seenBy(guest(503, 1), host);
    expect(seenOrganisms(me, LATE)).toHaveLength(ORGANISMS);
    expect(rivalOf(oceanRivals(me), host)).toMatchObject({ human: true, ...playerCell(host) });
    expect(ranking(me, "power").rows).toHaveLength(ORGANISMS + 1);
    expect(playerCell(me)).toEqual(cellIn(27, 503, 1));
  });

  it("sa bannière est la sienne, ou aucune", () => {
    const free = guest(503);
    const card = humanCard(free);
    const viewer = (banner: typeof card.banner) =>
      withCrowd(host, { cards: [{ ...card, banner }] });
    expect(slotBanner(viewer(null), 503)).toBeNull();
    expect(slotBanner(viewer("krk"), 503)).toBe("krk");
  });

  it("une place d'invité vide ne prend aucun rang au concours", () => {
    const later = advance(host, host.now + 3 * DAY_MS).state;
    const week = contestBoard(later)?.week ?? 0;
    const cards = Array.from({ length: ORGANISMS }, (_, slot) => slot)
      .filter((slot) => slot !== host.slot)
      .map((slot) => ({ ...humanCard(living(slot, 0)), week, contest: 1e12 }));
    expect(contestBoard(withCrowd(later, { cards }))?.mine.rank).toBe(ORGANISMS);
  });

  it("à côté d'un joueur, il ne change pas la bannière qui le recrute", () => {
    for (let slot = 0; slot < 60; slot += 1) {
      const home = living(slot, 1);
      const { x, y } = playerCell(home);
      const near = GUEST_SLOTS.map((other, index) =>
        guest(other, 1, { place: { x: x + 2 + index, y } }),
      );
      expect(nearestBanner(seenBy(home, ...near))).toBe(nearestBanner(home));
    }
  });

  it("à côté d'un joueur, il n'ajoute aucun renfort : aucun organisme n'est dessous", () => {
    const home = host;
    const near = GUEST_SLOTS.map((slot, index) =>
      guest(slot, 1, { place: { x: playerCell(home).x + 2 + index, y: playerCell(home).y } }),
    );
    const before = reinforcements(seenBy(home), home.now);
    reinforcements({ ...seenBy(home), slot: 5 }, home.now);
    expect(reinforcements(seenBy(home, ...near), home.now)).toBe(before);
  });
});

describe("un océan sans invité se joue comme avant", () => {
  it("une partie avance pareil, qu'un invité soit là ou non", () => {
    const start = createPlayer(7, 1_800_000_000_000, 1_800_000_000_000, {
      worldSeed: 27,
      slot: 4,
    });
    const later = start.now + 3 * DAY_MS;
    const alone = advance(start, later).state;
    const beside = advance(seenBy(start, guest(503)), later).state;
    expect(serializeState(withCrowd(beside, { cards: [] }))).toBe(
      serializeState(withCrowd(alone, { cards: [] })),
    );
  });

  it("aucun organisme simulé ne change de case quand les dix sont là", () => {
    const viewer = living(4, 0);
    const before = oceanRivals(seenBy(viewer, living(9, 0)));
    const after = oceanRivals(seenBy(viewer, living(9, 0), ...GUEST_SLOTS.map((s) => guest(s))));
    const taken = new Set(GUEST_SLOTS.map((slot) => `o:${String(slot)}`));
    expect(after.filter((rival) => !taken.has(rival.id))).toEqual(before);
    expect(after).toHaveLength(before.length + GUESTS);
    expect(cellDistance(playerCell(viewer), cellIn(27, 4, 0))).toBe(0);
  });
});
