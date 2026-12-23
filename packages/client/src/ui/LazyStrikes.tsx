import { groupsOut } from "@o27/core";
import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { OnDemand } from "./OnDemand";
import type { Strikes as StrikesNow } from "./Strikes";

const strikes = createPart(() => import("./Strikes").then((module) => module.Strikes));

const nothing = (): null => null;

export function LazyStrikes(props: ComponentProps<typeof StrikesNow>) {
  if (groupsOut(props.state).length === 0) return null;
  return <OnDemand part={strikes} props={props} still={nothing} />;
}
