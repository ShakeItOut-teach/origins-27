// Le tournoi des APEX lu par l'appareil (ADR 0111 ; spécification du tournoi, partie 11) : la
// réponse relue champ par champ, redemandée tant que le monde se compte.
import { describe, expect, it } from "vitest";
import { pollServer } from "./serverPoll";
import type { ServerView } from "./serverPoll";
import { askTournament, readTournamentReply, tournamentPending } from "./tournament";
import type { TournamentReply } from "./tournament";
import { COUNTED_PAYLOAD, COUNTING_PAYLOAD, NOT_APEX_PAYLOAD } from "./tournament.fixture";

const counted = (payload: unknown) => {
  const reply = readTournamentReply(payload);
  if (reply?.kind !== "counted") throw new Error("le monde devrait être compté");
  return reply;
};

describe("la réponse du chemin tournoi", () => {
  it("le monde compté : le classement, les alliances, la ligne du joueur et ses rencontres", () => {
    const reply = counted(COUNTED_PAYLOAD);
    expect(reply.world).toBe(2);
    expect(reply.simulated).toBe(true);
    expect(reply.standings.map((row) => row.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(reply.standings[3]?.human).toBe(false);
    expect(reply.banners.map((row) => row.banner)).toEqual(["aby", "krk"]);
    expect(reply.me?.slot).toBe(7);
    expect(reply.army?.cells).toHaveLength(4);
    expect(reply.meetings).toHaveLength(4);
    expect(reply.meetings[1]).toEqual({
      opponent: 9,
      points: [2, 1],
      left: [2_000, 2_000],
      combats: [
        { force: 12_000, guard: 6_400, won: true },
        { force: 12_100, guard: 11_000, won: false },
      ],
      third: { mine: true, by: "landing" },
    });
  });

  it("le Hall of Fame du monde, tel que le serveur l'a gardé, relu par le moteur", () => {
    const fame = counted(COUNTED_PAYLOAD).fame;
    expect(fame?.winner?.banner).toBe("aby");
    expect(fame?.winner?.members.map((apex) => apex.name)).toEqual([
      "Velum gigas",
      "Lepto viridis",
    ]);
    expect(fame?.champion?.name).toBe("Velum gigas");
    expect(fame?.apexes).toEqual({ humans: 4, simulated: 1 });
    const tournament = COUNTED_PAYLOAD.tournament;
    // Compté sans tournoi, ou abîmé : pas de Hall of Fame, le reste se lit.
    const without = counted({ status: "done", tournament: { ...tournament, hallOfFame: null } });
    expect(without.fame).toBeNull();
    expect(without.standings).toHaveLength(5);
    const broken = { ...tournament.hallOfFame, champion: { name: "X", lineage: "dragon" } };
    expect(
      counted({ status: "done", tournament: { ...tournament, hallOfFame: broken } }).fame,
    ).toBe(null);
  });

  it("un joueur qui n'est pas APEX voit le tournoi, sans ligne ni rencontre à lui", () => {
    const reply = counted(NOT_APEX_PAYLOAD);
    expect(reply.me).toBeNull();
    expect(reply.army).toBeNull();
    expect(reply.meetings).toEqual([]);
    expect(reply.standings).toHaveLength(5);
  });

  it("le monde se compte, ou la partie n'est pas encore figée : on le dit, et on redemande", () => {
    const counting = readTournamentReply(COUNTING_PAYLOAD);
    expect(counting).toEqual({ kind: "counting", world: 2 });
    const waiting = readTournamentReply({ status: "done", tournament: null });
    expect(waiting).toEqual({ kind: "waiting" });
    if (counting === null || waiting === null) throw new Error("réponses attendues");
    expect(tournamentPending(counting)).toBe(true);
    expect(tournamentPending(waiting)).toBe(true);
    expect(tournamentPending(counted(COUNTED_PAYLOAD))).toBe(false);
  });

  it("rien n'est cru sur parole : une ligne abîmée part, une réponse d'une autre forme est nulle", () => {
    const tournament = COUNTED_PAYLOAD.tournament;
    const reply = counted({
      status: "done",
      tournament: {
        ...tournament,
        standings: [
          ...tournament.standings,
          { ...tournament.standings[0], lineage: "dragon" },
          { ...tournament.standings[0], banner: "atlantide" },
          { ...tournament.standings[0], rank: 0 },
          { ...tournament.standings[0], points: -1 },
          "pas une ligne",
        ],
        banners: [...tournament.banners, { banner: "aby", points: 1.5, apexes: 1, rank: 3 }],
        meetings: [
          ...tournament.meetings,
          { ...tournament.meetings[0], points: [3] },
          { ...tournament.meetings[0], third: { mine: true, by: "hasard" } },
          { ...tournament.meetings[0], third: { by: "left" } },
          { ...tournament.meetings[0], combats: [tournament.meetings[0].combats[0]] },
          {
            ...tournament.meetings[0],
            combats: [
              { force: 1, guard: 2 },
              { force: 1, guard: 2 },
            ],
          },
        ],
        me: "moi",
      },
    });
    expect(reply.standings).toHaveLength(5);
    expect(reply.banners).toHaveLength(2);
    expect(reply.meetings).toHaveLength(4);
    expect(reply.me).toBeNull();
    expect(readTournamentReply({ status: "done", tournament: { world: 0, counted: false } })).toBe(
      null,
    );
    expect(readTournamentReply({ status: "done", tournament: { world: 2 } })).toBeNull();
    expect(readTournamentReply({ status: "done", tournament: 3 })).toBeNull();
    expect(readTournamentReply({ status: "error" })).toBeNull();
    expect(readTournamentReply(null)).toBeNull();
  });
});

describe("demander le tournoi", () => {
  const reply = (body: unknown, status = 200): Promise<Response> =>
    Promise.resolve(new Response(JSON.stringify(body), { status }));

  it("le chemin tournoi, sans rien d'autre ; la réponse relue", async () => {
    const asked: string[] = [];
    const found = await askTournament((path, body) => {
      asked.push(path);
      expect(body).toEqual({});
      return reply(COUNTING_PAYLOAD);
    });
    expect(asked).toEqual(["tournoi"]);
    expect(found).toEqual({ kind: "counting", world: 2 });
  });

  it("un refus, une panne ou une réponse illisible : rien", async () => {
    expect(await askTournament(() => reply({}, 429))).toBeNull();
    expect(await askTournament(() => Promise.reject(new Error("réseau")))).toBeNull();
    expect(
      await askTournament(() => Promise.resolve(new Response("pas du json", { status: 200 }))),
    ).toBeNull();
  });

  it("tant que le monde se compte, l'écran redemande ; compté, il s'arrête", async () => {
    const answers: TournamentReply[] = [
      { kind: "waiting" },
      { kind: "counting", world: 2 },
      counted(COUNTED_PAYLOAD),
    ];
    const views: ServerView<TournamentReply>[] = [];
    const waits: number[] = [];
    const queue: (() => void)[] = [];
    pollServer({
      load: () => Promise.resolve(answers.shift() ?? null),
      pending: tournamentPending,
      onView: (view) => views.push(view),
      offsetSeconds: 0,
      later: (run, ms) => {
        waits.push(ms);
        queue.push(run);
        return () => undefined;
      },
    });
    for (let step = 0; step < 3; step += 1) {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      queue.shift()?.();
    }
    expect(views.map((view) => view.reply?.kind)).toEqual(["waiting", "counting", "counted"]);
    expect(waits).toHaveLength(2);
  });
});
