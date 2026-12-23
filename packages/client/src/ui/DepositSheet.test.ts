import { capacity, gatherOffer, reachableDeposits } from "@o27/core";
import type { Deposit, PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { sent, troopPlayer } from "../game/sorties.fixture";
import { formatSigned } from "../game/text";
import { DepositSheet } from "./DepositSheet";

const noop = (): void => undefined;
const sheet = (state: PlayerState, deposit: Deposit): string =>
  renderToStaticMarkup(
    createElement(DepositSheet, {
      state,
      deposit,
      lang: "fr",
      onClose: noop,
      onOrder: () => true,
    }),
  );

function twoDeposits(): readonly [Deposit, Deposit] {
  const state = troopPlayer();
  const [first, second] = reachableDeposits(state).filter(
    (deposit) => gatherOffer(state, deposit, state.now).resource === "sugar",
  );
  if (first === undefined || second === undefined) throw new Error("deux gisements attendus");
  return [first, second];
}

describe("la fiche d'un gisement", () => {
  it("prévient quand une récolte en route va remplir la réserve", () => {
    const base = troopPlayer();
    const [first, second] = twoDeposits();
    const loot = (deposit: Deposit): number => gatherOffer(base, deposit, base.now).loot;
    const room = Math.max(loot(first), loot(second));
    const home = {
      ...base,
      resources: { ...base.resources, sugar: capacity(base, "sugar") - room },
    };
    expect(sheet(home, second)).not.toContain('data-testid="deposit-warning"');
    const away = sent(home, { type: "gather", deposit: first.id });
    expect(sheet(away, second)).toContain('data-testid="deposit-warning"');
  });

  it("gisement vidé par votre récolte : la fiche dit ce qu'elle rapporte, pas zéro", () => {
    const base = troopPlayer();
    const [vein] = twoDeposits();
    const gain = formatSigned(gatherOffer(base, vein, base.now).loot, "fr");
    const away = sent(base, { type: "gather", deposit: vein.id });
    const html = sheet({ ...away, taken: { [vein.id]: vein.total } }, vein);
    expect(html).toContain(`${gain}</span>`);
    expect(html).toContain('data-testid="deposit-cancel"');
  });
});
