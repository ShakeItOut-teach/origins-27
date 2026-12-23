import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { useShares } from "./geneShares";
import type { ShareSource } from "./geneShares";
import { mountLive } from "./liveHooks.fixture";
import type { MutationShares } from "./mutationShares";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

function server() {
  const answers: ((shares: MutationShares) => void)[] = [];
  const source: ShareSource = {
    mutationShares: () =>
      new Promise((resolve) => {
        answers.push(resolve);
      }),
  };
  return { answers, source };
}

const open = (source: ShareSource, wanted: boolean) =>
  mountLive((props: { readonly wanted: boolean }) => useShares(source, props.wanted), { wanted });

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("la part des espèces, demandée au serveur (QV-18)", () => {
  it("les parts ne se demandent que si une ligne est à choisir", async () => {
    const { answers, source } = server();
    const view = open(source, false);
    expect(answers).toHaveLength(0);
    view.set({ wanted: true });
    expect(answers).toHaveLength(1);
    answers[0]?.({ thickWall: 38 });
    await settled();
    expect(view.tree()).toEqual({ thickWall: 38 });
    expect(answers).toHaveLength(1);
  });

  it("une réponse arrivée après la fermeture de la page est ignorée", async () => {
    const { answers, source } = server();
    const view = open(source, true);
    view.unmount();
    answers[0]?.({ thickWall: 38 });
    await settled();
    expect(view.tree()).toEqual({});
  });

  it("la ligne prise, les parts lues avant le choix ne se montrent plus", async () => {
    const { answers, source } = server();
    const view = open(source, true);
    answers[0]?.({ thickWall: 38 });
    await settled();
    view.set({ wanted: false });
    expect(view.tree()).toEqual({});
  });
});
