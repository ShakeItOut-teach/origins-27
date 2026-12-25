import type { ComponentProps } from "react";
import { profileTab, settingsTab } from "../game/accountTabParts";
import { OnDemand } from "./OnDemand";
import type { ProfileTab as ProfileTabNow } from "./ProfileTab";
import type { SettingsTab as SettingsTabNow } from "./SettingsTab";

export function ProfileTab(props: ComponentProps<typeof ProfileTabNow>) {
  return <OnDemand part={profileTab} props={props} />;
}

export function SettingsTab(props: ComponentProps<typeof SettingsTabNow>) {
  return <OnDemand part={settingsTab} props={props} />;
}
