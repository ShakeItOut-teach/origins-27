import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { OnDemand } from "./OnDemand";
import type { ProfileTab as ProfileTabNow } from "./ProfileTab";
import type { SettingsTab as SettingsTabNow } from "./SettingsTab";

const profileTab = createPart(() => import("./ProfileTab").then((module) => module.ProfileTab));

export const settingsTab = createPart(() =>
  import("./SettingsTab").then((module) => module.SettingsTab),
);

export function ProfileTab(props: ComponentProps<typeof ProfileTabNow>) {
  return <OnDemand part={profileTab} props={props} />;
}

export function SettingsTab(props: ComponentProps<typeof SettingsTabNow>) {
  return <OnDemand part={settingsTab} props={props} />;
}
