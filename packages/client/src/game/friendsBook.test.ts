import type { FriendsRequest } from "@o27/data";
import { describe, expect, it } from "vitest";
import { PAGE_FRESH_MS, createFriendsBook } from "./friendsBook";
import type { FriendsBook } from "./friendsBook";
import { answersIn } from "./liveHooks.fixture";

const FRIENDS = [
  { id: 4, name: "Vorticella", portrait: {}, counted: true },
  { id: 7, name: "Kraken", portrait: {} },
];
const PAGE = { code: "K7PM2Q", counted: 1, paid: 1, chests: 1, friends: FRIENDS, news: [] };
const news = (...seen: boolean[]) =>
  seen.map((one, index) => ({ id: index + 1, kind: "arrived", name: "Kraken", seen: one }));

const reply = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status });

function desk(answer: (request: FriendsRequest) => Promise<Response>) {
  const asked: FriendsRequest[] = [];
  let now = 1_000;
  const book = createFriendsBook(
    (request) => {
      asked.push(request);
      return answer(request);
    },
    () => now,
  );
  return { book, asked, later: (ms: number) => (now += ms) };
}
const seen = (book: FriendsBook): unknown => {
  const view = book.read();
  return view.status === "ready" ? view.page.news.map((one) => one.seen) : view.status;
};

const always = (body: unknown, status?: number) => () => Promise.resolve(reply(body, status));
const names = (book: FriendsBook): unknown => {
  const view = book.read();
  return view.status === "ready" ? view.page.friends.map(({ name }) => name) : view.status;
};

describe("la page des amis, demandée au serveur (F-04, F-05)", () => {
  it("attend, puis montre la page ; chaque changement est dit", async () => {
    const { book } = desk(always(PAGE));
    let told = 0;
    book.subscribe(() => told++);
    expect(book.read().status).toBe("waiting");
    await book.open();
    expect(names(book)).toEqual(["Vorticella", "Kraken"]);
    expect(told).toBe(1);
  });

  it.each([
    ["une panne du serveur", always(PAGE, 500)],
    ["une réponse illisible", always({ status: "done", code: null })],
    ["une page qui n'est pas du JSON", () => Promise.resolve(new Response("<html>"))],
    ["pas de réseau", () => Promise.reject(new TypeError("réseau"))],
  ] as const)("%s : la panne est dite, et on peut réessayer", async (_, broken) => {
    let up = false;
    const { book } = desk(() => (up ? always(PAGE)() : broken()));
    await book.open();
    expect(book.read()).toEqual({ status: "failed" });
    up = true;
    const again = book.open();
    expect(book.read()).toEqual({ status: "waiting" });
    await again;
    expect(names(book)).toEqual(["Vorticella", "Kraken"]);
  });

  it("une page déjà montrée reste, si la suivante n'arrive pas", async () => {
    let up = true;
    const { book } = desk(() => (up ? always(PAGE)() : always({}, 500)()));
    await book.open();
    up = false;
    await book.open();
    expect(names(book)).toEqual(["Vorticella", "Kraken"]);
  });

  it("deux demandes : la dernière partie l'emporte, même si la première répond après", async () => {
    const waits: ((response: Response) => void)[] = [];
    const { book } = desk(() => new Promise((done) => waits.push(done)));
    const first = book.open();
    const second = book.open();
    waits[1]?.(reply({ ...PAGE, friends: [FRIENDS[1]] }));
    await second;
    waits[0]?.(reply(PAGE));
    await first;
    expect(names(book)).toEqual(["Kraken"]);
  });
});

describe("ouvrir une fiche ou l'onglet : la page se relit une fois vieille (ADR 0226)", () => {
  const LISTS = { requests: [], sent: [] };
  const whole = { ...PAGE, ...LISTS };

  it("une fiche ouverte juste après une lecture ne relit pas la page ; une page trop vieille se relit", async () => {
    const { book, asked, later } = desk(always(whole));
    book.visit();
    book.visit();
    expect(asked).toEqual([{}]);
    await answersIn();
    later(PAGE_FRESH_MS - 1);
    book.visit();
    expect(asked).toEqual([{}]);
    later(1);
    book.visit();
    expect(book.read()).toEqual({ status: "waiting" });
    expect(asked).toEqual([{}, {}]);
    await answersIn();
    expect(names(book)).toEqual(["Vorticella", "Kraken"]);
    book.visit();
    expect(asked).toHaveLength(2);
  });

  it("l'heure de l'appareil recule : la page se relit", async () => {
    const { book, asked, later } = desk(always(whole));
    book.visit();
    await answersIn();
    later(-7_200_000);
    book.visit();
    expect(book.read()).toEqual({ status: "waiting" });
    expect(asked).toEqual([{}, {}]);
    await answersIn();
    book.visit();
    expect(asked).toHaveLength(2);
  });

  it("une panne ou une liste inconnue se relit tout de suite", async () => {
    for (const broken of [
      always({}, 500),
      always({ ...whole, requests: null }),
      always({ ...whole, sent: null }),
    ]) {
      let up = false;
      const { book, asked } = desk(() => (up ? always(whole) : broken)());
      book.visit();
      await answersIn();
      up = true;
      book.visit();
      expect(asked).toHaveLength(2);
      await answersIn();
      expect(names(book)).toEqual(["Vorticella", "Kraken"]);
    }
  });

  it("rouvert trop tard et hors réseau : la panne est dite", async () => {
    let up = true;
    const { book, later } = desk(() => (up ? always(whole) : always({}, 500))());
    await book.open();
    up = false;
    later(PAGE_FRESH_MS);
    book.visit();
    await answersIn();
    expect(book.read()).toEqual({ status: "failed" });
  });

  it("une lecture ancienne encore en route, dont la réponse ne comptera plus, n'empêche pas de relire", async () => {
    const waits: ((response: Response) => void)[] = [];
    const { book, asked, later } = desk(() => new Promise((done) => waits.push(done)));
    void book.open();
    void book.open();
    waits[1]?.(reply(whole));
    await answersIn();
    later(PAGE_FRESH_MS);
    book.visit();
    expect(asked).toHaveLength(3);
  });
});

describe("demander, répondre (ADR 0225)", () => {
  const REQUESTS = [
    { name: "Kraken", portrait: {}, slot: 12 },
    { name: "Otzi", portrait: {}, slot: 40 },
  ];
  const lists = (book: FriendsBook): unknown => {
    const view = book.read();
    return view.status === "ready"
      ? [view.page.requests?.map(({ slot }) => slot) ?? null, view.page.sent]
      : view.status;
  };
  const opened = async (word: object | "broken", page: object = {}) => {
    let up = true;
    const { book, asked } = desk((request) => {
      if ("demander" in request || "repondre" in request)
        return word === "broken" ? Promise.reject(new TypeError("réseau")) : always(word)();
      return up ? always({ ...PAGE, requests: REQUESTS, sent: [7], ...page })() : always({}, 500)();
    });
    await book.open();
    up = false;
    return { book, asked };
  };

  it("envoyée : la place s'ajoute aux demandes aussitôt, puis la page est relue", async () => {
    const { book, asked } = await opened({ asked: "sent" });
    expect(await book.ask(9)).toBe("sent");
    expect(lists(book)).toEqual([
      [12, 40],
      [7, 9],
    ]);
    expect(asked).toEqual([{}, { demander: 9 }, {}]);
  });

  it("croisée : la demande reçue s'en va", async () => {
    const { book } = await opened({ asked: "friend" });
    expect(await book.ask(12)).toBe("friend");
    expect(lists(book)).toEqual([[40], [7]]);
  });

  it.each([
    [true, "friend", [40]],
    [false, "refused", [40]],
    [true, "none", [40]],
    [true, "full", [12, 40]],
    [true, "theyAreFull", [12, 40]],
  ] as const)("répondre %s, « %s » : il reste %j", async (accept, answered, left) => {
    const { book, asked } = await opened({ answered });
    expect(await book.answer(12, accept)).toBe(answered);
    expect(lists(book)).toEqual([left, [7]]);
    expect(asked[1]).toEqual({ repondre: 12, accepte: accept });
  });

  it("sans réponse, ou avec un mot inconnu : rien n'est affirmé (C-16)", async () => {
    for (const word of ["broken", { asked: "moon", answered: "moon" }] as const) {
      const { book } = await opened(word);
      expect(await book.ask(9)).toBe("failed");
      expect(await book.answer(12, true)).toBe("failed");
      expect(lists(book)).toEqual([[12, 40], [7]]);
    }
  });

  it("une liste inconnue reste inconnue après une demande ou une réponse", async () => {
    const unknown = { requests: null, sent: null };
    const { book } = await opened({ answered: "friend", asked: "sent" }, unknown);
    await book.answer(12, true);
    await book.ask(9);
    expect(lists(book)).toEqual([null, null]);
  });
});

describe("les nouvelles et la fin d'une amitié", () => {
  it("les nouvelles montrées sont dites vues une fois, jusqu'à la plus récente", async () => {
    const { book, asked } = desk(always({ ...PAGE, news: news(true, false, false) }));
    book.newsShown();
    await book.open();
    book.newsShown();
    book.newsShown();
    expect(asked).toEqual([{}, { vues: 3 }]);
  });

  it("les nouvelles montrées sont vues dans la page gardée, même si une lecture plus ancienne arrive après", async () => {
    const waits: ((response: Response) => void)[] = [];
    const page = { ...PAGE, news: news(true, false, false) };
    const { book } = desk((request) =>
      "vues" in request
        ? always({})()
        : new Promise((done) => {
            waits.push(done);
          }),
    );
    const first = book.open();
    waits[0]?.(reply(page));
    await first;
    const older = book.open();
    book.newsShown();
    expect(seen(book)).toEqual([true, true, true]);
    waits[1]?.(reply({ ...page, news: news(true, false, false, false) }));
    await older;
    expect(seen(book)).toEqual([true, true, true, false]);
  });

  it.each([
    ["le serveur refuse", () => always({}, 500)()],
    ["pas de réseau", () => Promise.reject(new TypeError("réseau"))],
  ])(
    "%s : les nouvelles vues non reçues par le serveur repartent à l'affichage suivant",
    async (_, broken) => {
      let up = false;
      const { book, asked } = desk((request) =>
        "vues" in request && !up ? broken() : always({ ...PAGE, news: news(false, false) })(),
      );
      await book.open();
      book.newsShown();
      await answersIn();
      up = true;
      await book.open();
      expect(seen(book)).toEqual([false, false]);
      book.newsShown();
      expect(asked).toEqual([{}, { vues: 2 }, {}, { vues: 2 }]);
    },
  );

  it("les coffres pris quittent la page gardée, même si la relecture échoue", async () => {
    let up = true;
    const { book, asked } = desk(() => (up ? always(PAGE)() : always({}, 500)()));
    await book.open();
    up = false;
    book.taken();
    const chests = () => {
      const view = book.read();
      return view.status === "ready" ? view.page.chests : view.status;
    };
    expect(chests()).toBe(0);
    await answersIn();
    expect(chests()).toBe(0);
    expect(asked).toEqual([{}, {}]);
  });

  it("rien de neuf : rien ne part", async () => {
    const { book, asked } = desk(always({ ...PAGE, news: news(true) }));
    await book.open();
    book.newsShown();
    expect(asked).toEqual([{}]);
  });

  it("finie : l'ami part aussitôt, puis la page est relue", async () => {
    const { book, asked } = desk((request) => always("finir" in request ? {} : PAGE)());
    await book.open();
    const ending = book.end(4);
    expect(await ending).toBe(true);
    expect(names(book)).toEqual(["Kraken"]);
    expect(asked).toEqual([{}, { finir: 4 }, {}]);
  });

  it.each([
    ["le serveur refuse", always({}, 500)],
    ["pas de réseau", () => Promise.reject(new TypeError("réseau"))],
  ])("%s : rien n'est affirmé, la page est relue", async (_, broken) => {
    const { book, asked } = desk((request) => ("finir" in request ? broken() : always(PAGE)()));
    await book.open();
    expect(await book.end(4)).toBe(false);
    expect(names(book)).toEqual(["Vorticella", "Kraken"]);
    expect(asked).toEqual([{}, { finir: 4 }, {}]);
  });
});
