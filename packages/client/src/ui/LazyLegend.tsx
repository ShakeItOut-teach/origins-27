import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { OnDemand } from "./OnDemand";
import type { ScreenLegend as ScreenLegendNow } from "./ScreenLegend";

const screenLegend = createPart(() =>
  import("./ScreenLegend").then((module) => module.ScreenLegend),
);

const nothing = (): null => null;

export function LazyLegend(props: ComponentProps<typeof ScreenLegendNow>) {
  return <OnDemand part={screenLegend} props={props} still={nothing} />;
}
