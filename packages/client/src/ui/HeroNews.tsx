import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { isVisible } from "../game/unlock";
import type { HeroNewsBand } from "./HeroNewsBand";
import { OnDemand } from "./OnDemand";

const band = createPart(() => import("./HeroNewsBand").then((module) => module.HeroNewsBand));

export function HeroNews(props: ComponentProps<typeof HeroNewsBand>) {
  const { crowd, tier } = props.state;
  const isDue = crowd?.heroNews !== undefined || band.read().status === "ready";
  if (!isDue || !isVisible("heroes", tier)) return null;
  return <OnDemand part={band} props={props} still={() => null} />;
}
