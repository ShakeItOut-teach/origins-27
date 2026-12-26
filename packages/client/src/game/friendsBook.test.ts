import type { FriendsRequest } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFriendsBook } from "./friendsBook";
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
  const book = createFriendsBook((request) => {
    asked.push(request);
    return answer(request);
  });
  return { book, asked };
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
