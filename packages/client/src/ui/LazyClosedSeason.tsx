import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { ClosedSeason as ClosedSeasonNow } from "./ClosedSeason";
import { OnDemand } from "./OnDemand";
import { StillPlate } from "./StillPlate";

export const closedSeason = createPart(() =>
  import("./ClosedSeason").then((module) => module.ClosedSeason),
);

export function ClosedSeason(props: ComponentProps<typeof ClosedSeasonNow>) {
  return (
    <OnDemand
      part={closedSeason}
      props={props}
      still={(gap) => (
        <main className="page page-closed" data-tier={props.state.tier}>
          {props.top}
          <section className="lens">
            <StillPlate gap={gap} lang={props.lang} />
          </section>
        </main>
      )}
    />
  );
}
