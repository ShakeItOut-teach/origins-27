import {
  DAY_MS,
  advance,
  oceanRivals,
  partyOf,
  recallOrder,
  rivalFace,
  sortieArrival,
  sortieAt,
  sortieRefusal,
  sortieSlots,
} from "@o27/core";
import type * as Core from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { humanCard } from "./human.fixture";
import * as list from "./marches";
import { marchCount, marchesLeft, marchLegend } from "./marches";
import { marchStatus } from "./cutText";
import { cutTargets, targetById } from "./cutTargets";
import type { CutShow } from "./cutTargets";
import { cutTrips } from "./cutTrips";
import { legendOf, line } from "./facts";
import { playerLook } from "./playerLook";
import {
  LEADER,
  PARTY,
  PLACES,
  PREYS,
  RIVALS,
  at,
  duel,
  hunt,
  raid,
  sent,
  trip,
  troopPlayer,
} from "./sorties.fixture";
import { sortieBlocked } from "./sortieText";
import { awayFact, awayText } from "./heroAway";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";

vi.mock("@o27/core", async (original) => {
  const real = await original<typeof Core>();
  return {
    ...real,
    sortieRefusal: vi.fn(real.sortieRefusal),
    sortieSlots: vi.fn(real.sortieSlots),
  };
});

const SHOW = { prey: true, world: true, predators: true };
const marches = (state: PlayerState, show: CutShow, lang: Lang) =>
  list.marches(state, (id) => targetById(state, show, id), lang);
const MIXED = [trip(0), hunt(0), raid(0)];

describe("mes marches : toutes les sorties en cours, dites une à une (ADR 0161)", () => {
  it("personne dehors : ni compte, ni ligne (F-03)", () => {
    expect(marchCount(troopPlayer(), "fr")).toBeNull();
    expect(marches(troopPlayer(), SHOW, "fr")).toEqual([]);
  });

  it("le compte dit les places prises et le total, lu dans BALANCE", () => {
    const places = String(BALANCE.sorties.places);
    expect(marchCount(sent(troopPlayer(), trip(0)), "fr")).toBe(`1/${places}`);
    expect(marchCount(sent(troopPlayer(), ...MIXED), "fr")).toBe(`3/${places}`);
  });

  it("une ligne par sortie, la première à rentrer en tête, chacune vers sa cible", () => {
    const state = sent(troopPlayer(), ...MIXED);
    const rows = marches(state, SHOW, "fr");
    expect(new Set(rows.map((row) => row.id))).toEqual(
      new Set([at(PLACES, 0), at(PREYS, 0), at(RIVALS, 0)]),
    );
    const times = rows.map((row) => row.backMs ?? 0);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    for (const row of rows) {
      expect(row.name).not.toBe("");
      expect(row.opens).toBe(true);
      expect(row.voice).toContain(row.name);
      expect(row.voice).toContain(formatDuration(row.backMs ?? 0, "fr"));
    }
  });

  it("rappeler vise la bonne sortie, même quand trois récoltes sont dehors", () => {
    const out = sent(troopPlayer(), trip(0), trip(1), trip(2));
    const state = advance(out, out.now + 5000).state;
    const rows = marches(state, SHOW, "fr");
    const second = rows.find((row) => row.id === at(PLACES, 1));
    if (second === undefined || second.recall === null) throw new Error("rappel attendu");
    const after = sent(state, second.recall);
    expect(sortieAt(after, "expedition", at(PLACES, 1))?.cancelled).toBe(true);
    expect(sortieAt(after, "expedition", at(PLACES, 0))?.cancelled).toBe(false);
    expect(sortieAt(after, "expedition", at(PLACES, 2))?.cancelled).toBe(false);
    const back = marches(after, SHOW, "fr").find((row) => row.id === at(PLACES, 1));
    expect(back?.recall).toBeNull();
    expect(back?.voice).toContain(translate("fr", "state.returning"));
  });

  it("au combat, la ligne le dit et ne se rappelle plus", () => {
    const state = sent(troopPlayer(), hunt(0));
    const arrives = sortieAt(state, "hunt", at(PREYS, 0))?.arrivesAt ?? 0;
    const [row] = marches(advance(state, arrives).state, SHOW, "fr");
    expect(row?.phase).toBe("fight");
    expect(row?.recall).toBeNull();
  });

  it("la fiche et la carte disent la même phase : duel en attente, proie frappée, récolte au retour", () => {
    const phases = (state: PlayerState) => ({
      list: marches(state, SHOW, "fr").map((row) => row.phase),
      cut: cutTrips(state).map((entry) => entry.phase),
    });
    const waiting = duel();
    const [attack] = waiting.sorties;
    if (attack?.type !== "raid") throw new Error("attaque attendue");
    const both = (phase: string) => ({ list: [phase], cut: [phase] });
    const late = attack.returnsAt + 1000;
    expect(phases({ ...waiting, now: attack.resolveAt + 1000 })).toEqual(both("fight"));
    expect(phases({ ...waiting, now: late })).toEqual(both("fight"));
    expect(cutTrips({ ...waiting, now: late })[0]?.reach).toBe(1);
    const chased = sent(troopPlayer(), hunt(0));
    const struck = {
      ...chased,
      sorties: chased.sorties.map((out) =>
        out.type === "hunt"
          ? { ...out, outcome: { won: true, struck: true, losses: partyOf() } }
          : out,
      ),
    };
    const landed = sortieAt(chased, "hunt", at(PREYS, 0))?.arrivesAt ?? 0;
    expect(phases({ ...struck, now: landed + 1000 })).toEqual(both("back"));
    const gone = sent(troopPlayer(), trip(0));
    const { startedAt = 0, returnsAt = 0 } = gone.sorties[0] ?? {};
    const half = (startedAt + returnsAt) / 2;
    expect(phases({ ...gone, now: half - 1000 })).toEqual(both("out"));
    expect(phases({ ...gone, now: half + 1000 })).toEqual(both("back"));
    const [home] = marches({ ...gone, now: half + 1000 }, SHOW, "fr");
    expect(home?.recall).not.toBeNull();
  });

  it("la récolte automatique se dit à voix haute, et tient une ligne", () => {
    const base = sent(troopPlayer(), trip(0));
    const auto = { ...base, sorties: base.sorties.map((out) => ({ ...out, auto: true as const })) };
    const [row] = marches(auto, SHOW, "fr");
    expect(row?.auto).toBe(true);
    expect(row?.voice).toContain(translate("fr", "autoHarvest.name"));
  });

  it("une cible que la carte ne montre pas garde son nom et sa ligne, sans fiche à ouvrir", () => {
    const base = sent(troopPlayer(), trip(0), hunt(0), raid(0));
    const lost = {
      ...base,
      sorties: base.sorties.map((out) => {
        if (out.type === "expedition")
          return { ...out, place: "d:99:99:1", kind: "debris" as const };
        return out.type === "hunt" ? { ...out, prey: "e:9:9:1" } : { ...out, rival: "o:99999" };
      }),
    };
    const rows = marches(lost, SHOW, "fr");
    expect(rows.map((row) => row.opens)).toEqual([false, false, false]);
    const names = rows.map((row) => row.name);
    expect(names).toContain(translate("fr", "deposit.debris.name"));
    expect(names).toContain(translate("fr", "event.leviathan.name"));
    expect(names).toContain(translate("fr", "battle.camp.unknown"));
  });

  it("un joueur sorti de portée garde le camp des autres joueurs", () => {
    const home = troopPlayer();
    const near = new Set(oceanRivals(home).map((rival) => rival.id));
    const slot = Array.from({ length: 200 }, (_, index) => index).find(
      (index) => index !== home.slot && !near.has(`o:${String(index)}`),
    );
    if (slot === undefined) throw new Error("aucune place hors de portée");
    const chasing = sent(home, raid(0));
    const away = {
      ...chasing,
      sorties: chasing.sorties.map((out) => ({ ...out, rival: `o:${String(slot)}` })),
    };
    expect(marches(away, SHOW, "fr")[0]?.side).toBe("pve");
    const cards = [humanCard(slot)];
    expect(marches({ ...away, crowd: { cards } }, SHOW, "fr")[0]?.side).toBe("pvp");
  });

  it("un joueur arrivé pendant le trajet : la ligne garde l'organisme visé, un duel garde le joueur", () => {
    const chasing = sent(troopPlayer(), raid(0));
    const slot = Number(at(RIVALS, 0).slice(2));
    const hue = (rivalFace(chasing, at(RIVALS, 0))?.hue ?? 0) + 1;
    const card = {
      ...humanCard(slot),
      name: "Nova recens",
      hue,
      zone: chasing.zone,
      since: chasing.now,
    };
    const row = (state: PlayerState) => marches(state, SHOW, "fr")[0];
    const known = row(chasing);
    const taken = { ...chasing, crowd: { cards: [card] } };
    expect(known).toMatchObject({ side: "pve", opens: true });
    expect(row(taken)).toEqual(known);
    const sorties = chasing.sorties.map((out) => ({ ...out, versus: slot }));
    const duelling = row({ ...taken, sorties });
    expect(duelling).toMatchObject({ name: "Nova recens", side: "pvp", opens: true });
    expect(duelling?.art).not.toEqual(known?.art);
  });

  it("un joueur parti pendant le trajet : la ligne dit « Un rival », au camp des joueurs", () => {
    const chasing = sent(troopPlayer(), raid(0));
    const versus = Number(at(RIVALS, 0).slice(2));
    const sorties = chasing.sorties.map((out) => ({ ...out, versus }));
    const [row] = marches({ ...chasing, sorties }, SHOW, "fr");
    expect(row).toMatchObject({ side: "pvp", name: "Un rival" });
    expect(row?.art).not.toEqual(marches(chasing, SHOW, "fr")[0]?.art);
  });

  it("un invité dont la vitrine a disparu garde le camp des joueurs, et se dit « Un rival »", () => {
    const chasing = sent(troopPlayer(), raid(0));
    const sorties = chasing.sorties.map((out) => ({ ...out, rival: "o:503" }));
    const state = { ...chasing, sorties };
    expect(marches(state, SHOW, "fr")[0]).toMatchObject({ side: "pvp", name: "Un rival" });
    expect(marches(state, SHOW, "en")[0]?.name).toBe("A rival");
  });

  it("un prédateur parti, un gisement vidé, un rival sorti de la liste gardent leur nom et leur gravure", () => {
    const home = troopPlayer();
    const targets = cutTargets(home, SHOW);
    const prowler = targets.find((target) => target.kind === "predator");
    const vein = targets.find(
      (target) => target.kind === "deposit" && target.deposit.kind !== "carcass",
    );
    if (prowler?.kind !== "predator" || vein?.kind !== "deposit") throw new Error("cibles");
    const away = sent(
      home,
      { type: "gather", deposit: vein.id },
      { type: "huntPredator", predator: prowler.id, party: PARTY },
    );
    const known = (state: PlayerState) =>
      marches(state, SHOW, "fr").map(({ id, name, art, opens }) => ({ id, name, art, opens }));
    const before = known(away);
    expect(before.map((row) => row.art).sort()).toEqual([vein.art, prowler.art].sort());
    const emptied = { ...away, taken: { [vein.id]: vein.deposit.total } };
    expect(known(emptied)).toEqual(before);
    const later = { ...emptied, now: emptied.now + DAY_MS };
    expect(known(later)).toEqual(expect.arrayContaining(before));
    const near = new Set(oceanRivals(home).map((rival) => rival.id));
    const high = Array.from({ length: 200 }, (_, slot) => `o:${String(slot)}`).filter(
      (id) => !near.has(id) && id !== `o:${String(home.slot)}`,
    );
    const arts = high.slice(0, 20).map((rival) => {
      const chasing = sent(home, raid(0));
      const sorties = chasing.sorties.map((out) => ({ ...out, rival }));
      const [row] = marches({ ...chasing, sorties }, SHOW, "fr");
      expect(row?.art).toEqual(playerLook(home, rival));
      return row?.art;
    });
    expect(new Set(arts.map((art) => JSON.stringify(art))).size).toBe(arts.length);
  });

  it("ce qui reste : le nombre au singulier, au pluriel, puis quand revient la prochaine", () => {
    const left = (n: number): string =>
      fillText(translate("fr", n === 1 ? "march.left.one" : "march.left.other"), { n });
    expect(marchesLeft(sent(troopPlayer(), trip(0)), "fr")).toBe(left(BALANCE.sorties.places - 1));
    expect(marchesLeft(sent(troopPlayer(), trip(0), trip(1)), "fr")).toBe(left(1));
    const full = sent(troopPlayer(), ...MIXED);
    const back = (sortieSlots(full).nextBackAt ?? 0) - full.now;
    expect(marchesLeft(full, "fr")).toBe(
      fillText(translate("fr", "state.sortiesFull"), {
        n: BALANCE.sorties.places,
        t: formatDuration(back, "fr"),
      }),
    );
  });

  it("la feuille des marches ne rejoue pas la partie à chaque rendu", () => {
    const full = sent(troopPlayer(), ...MIXED);
    const next = { ...full, now: full.now + 10_000 };
    const lines = (state: PlayerState): string[] =>
      [0, 250, 500, 750].map((ms) => marchesLeft({ ...state, now: state.now + ms }, "fr"));
    vi.mocked(sortieRefusal).mockClear();
    vi.mocked(sortieSlots).mockClear();
    expect(new Set(lines(next)).size).toBe(1);
    expect(sortieRefusal).toHaveBeenCalledTimes(1);
    lines({ ...next, sorties: next.sorties.slice(1) });
    expect(sortieSlots).not.toHaveBeenCalled();
  });

  it("un duel sans réponse après l'heure du retour : ni minuteur à zéro, ni retour promis", () => {
    const sent = duel({ leader: LEADER });
    const [attack] = sent.sorties;
    if (attack?.type !== "raid") throw new Error("attaque attendue");
    const others = [1, 2].map((index) => ({
      ...attack,
      rival: at(RIVALS, index),
      returnsAt: 9e15,
    }));
    const waits = translate("fr", "versus.waiting");
    const full = { ...sent, now: attack.returnsAt + 1000, sorties: [attack, ...others] };
    const [row] = marches(full, SHOW, "fr");
    expect(row?.backMs).toBeNull();
    expect(row?.phase).toBe("fight");
    expect(row?.voice).toContain(waits);
    const texts = [
      row?.voice,
      marchesLeft(full, "fr"),
      sortieBlocked(full, at(PLACES, 0), "fr"),
      sortieBlocked(full, attack.rival, "fr"),
      awayText("fr", full, LEADER),
      awayFact("fr", full, LEADER)?.label,
    ];
    for (const text of texts) {
      expect(text).toMatch(/résultat/);
      expect(text).not.toMatch(/\d s\b|[{}]/);
    }
    const soon = { ...full, now: attack.returnsAt - 60_000 };
    expect(marches(soon, SHOW, "fr")[0]?.backMs).toBe(60_000);
  });

  it("un héros sorti se dit à l'aller, au combat ou au retour, comme sur la fiche de la cible", () => {
    const away = sent(troopPlayer(), hunt(0));
    const [out] = away.sorties;
    if (out?.type !== "hunt") throw new Error("une chasse attendue");
    for (const [state, phase] of [
      [away, "out"],
      [{ ...away, now: sortieArrival(out) }, "fight"],
      [advance(away, out.returnsAt - 1000).state, "back"],
    ] as const)
      expect(awayFact("fr", state, LEADER)?.label).toBe(
        marchStatus("fr", phase, out.returnsAt - state.now),
      );
  });

  it("la légende ne nomme que ce que le palier montre (F-03)", () => {
    const icons = (tier: number): string[] => marchLegend("fr", tier).map((entry) => entry.id);
    expect(icons(3)).toEqual(["approach", "homeward", "march"]);
    expect(icons(12)).toEqual(["approach", "clash", "homeward", "cycle", "march"]);
  });

  it("le retour a le même nom sur la carte et dans les autres légendes (G-04)", () => {
    for (const lang of ["fr", "en"] as const) {
      const [story] = legendOf(lang, [line("homeward")]);
      const map = marchLegend(lang, 12).find((entry) => entry.id === "homeward");
      expect(map?.text).toBe(story?.text);
    }
  });

  it("rappelOrder du moteur : le même ordre que la ligne", () => {
    const state = sent(troopPlayer(), raid(0), raid(1));
    const out = sortieAt(state, "raid", at(RIVALS, 1));
    if (out === null) throw new Error("sortie attendue");
    const row = marches(state, SHOW, "fr").find((entry) => entry.id === at(RIVALS, 1));
    expect(row?.recall).toEqual(recallOrder(state, out));
  });
});
