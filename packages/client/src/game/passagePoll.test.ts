import { describe, expect, it } from "vitest";
import { openGate, slipIn } from "./passageServer.fixture";
import { codeOn, player, showCode, table, typeCode, until } from "./passageTable.fixture";

describe("attendre avec un code affiché (ADR 0237)", () => {
  it("une partie donnée pendant la réponse à l'attente arrive quand même", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    await typeCode(server, browser, codeOn(await showCode(server, app)));
    const [row] = server.rows;
    if (row === undefined) throw new Error("pas de ligne");
    row.state = "open";
    const slipped = slipIn(server, "attendre", () => {
      row.state = "ready";
    });
    const here = openGate(slipped, app);
    expect(await here.rest()).toBe("code");
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
  });

  it("une attente fait une seule demande, refusée ou non", async () => {
    const { server, app } = table();
    const here = await showCode(server, app);
    const asked = () => server.sentTo("/passage").length;
    const before = asked();
    void here.desk?.poll();
    await expect.poll(asked).toBe(before + 1);
    await new Promise((done) => setTimeout(done, 20));
    expect(asked()).toBe(before + 1);
    server.cuts.set("/passage", 429);
    void here.desk?.poll();
    await expect.poll(asked).toBe(before + 2);
    await new Promise((done) => setTimeout(done, 20));
    expect(asked()).toBe(before + 2);
    expect(here.desk?.view().kind).toBe("code");
  });

  it("le temps qui reste suit le serveur", async () => {
    const { server, app } = table();
    const here = await showCode(server, app);
    const row = server.rows[0];
    if (row === undefined) throw new Error("pas de ligne");
    row.until -= 60_000;
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view()).toMatchObject({ kind: "code", until: row.until });
  });
});

const waits = () => new Promise((done) => setTimeout(done, 20));

describe("les demandes ne s'empilent pas (F-04)", () => {
  it("tant que le serveur ne répond pas, aucune autre ne part", async () => {
    const { server, app } = table();
    const { desk } = await showCode(server, app);
    if (desk === null) throw new Error("pas d'écran");
    const before = server.sentTo("/passage").length;
    const release = server.hold("attendre");
    const asked = [desk.poll(), desk.poll(), desk.poll()];
    await waits();
    release();
    await Promise.all(asked);
    await waits();
    expect(server.sentTo("/passage")).toHaveLength(before + 1);
    await desk.poll();
    expect(server.sentTo("/passage")).toHaveLength(before + 2);
  });

  it("une panne se rend, et l'écran du code reste", async () => {
    const { server, app } = table();
    const here = await showCode(server, app);
    server.cuts.set("/passage", 500);
    expect(await here.desk?.poll()).toBeNull();
    expect(here.desk?.view().kind).toBe("code");
    server.cuts.clear();
    expect(await here.desk?.poll()).toMatchObject({ kind: "code" });
  });

  it("devant le choix, plus rien ne se redemande ; un don repris entre-temps n'efface rien", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const here = await showCode(server, app);
    const there = await typeCode(server, browser, codeOn(here));
    await here.desk?.poll();
    expect(here.desk?.view().kind).toBe("choice");
    const before = server.sentTo("/passage").length;
    await here.desk?.poll();
    await waits();
    expect(server.sentTo("/passage")).toHaveLength(before);
    await until(there, (desk) => {
      desk.cancel();
    });
    await until(here, (desk) => {
      desk.pick("coming");
    });
    expect(
      await until(here, (desk) => {
        desk.erase();
      }),
    ).toBe("expired");
    expect(server.erased).toEqual([]);
    expect(player(server, browser)).toBe("NAVIGATEUR");
  });

  it("effacer pendant une attente lente finit sur « Votre partie est ici »", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    await here.desk?.poll();
    const release = server.hold("attendre");
    void here.desk?.poll();
    void here.desk?.poll();
    await until(here, (desk) => {
      desk.pick("coming");
    });
    here.desk?.erase();
    release();
    expect(await here.rest()).toBe("done");
    expect(server.erased).toEqual(["APPLI"]);
  });
});
