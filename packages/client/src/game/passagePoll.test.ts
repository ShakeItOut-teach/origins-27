import { describe, expect, it } from "vitest";
import { openGate, slipIn } from "./passageServer.fixture";
import { codeOn, player, showCode, table, typeCode } from "./passageTable.fixture";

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
    here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
  });

  it("une attente fait une seule demande, refusée ou non", async () => {
    const { server, app } = table();
    const here = await showCode(server, app);
    const asked = () => server.sentTo("/passage").length;
    const before = asked();
    here.desk?.poll();
    await expect.poll(asked).toBe(before + 1);
    await new Promise((done) => setTimeout(done, 20));
    expect(asked()).toBe(before + 1);
    server.cuts.set("/passage", 429);
    here.desk?.poll();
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
    here.desk?.poll();
    await expect.poll(() => here.desk?.view()).toMatchObject({ kind: "code", until: row.until });
  });
});
