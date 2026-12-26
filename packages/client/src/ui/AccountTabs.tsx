import type { ComponentProps } from "react";
import { profileTab, settingsTab } from "../game/accountTabParts";
import { capsuleOpening, friendsTab } from "../game/friendsTabParts";
import type { CapsuleOpening as CapsuleOpeningNow } from "./CapsuleOpening";
import type { FriendsTab as FriendsTabNow } from "./FriendsTab";
import { OnDemand } from "./OnDemand";
import type { ProfileTab as ProfileTabNow } from "./ProfileTab";
import type { SettingsTab as SettingsTabNow } from "./SettingsTab";

export function ProfileTab(props: ComponentProps<typeof ProfileTabNow>) {
  return <OnDemand part={profileTab} props={props} />;
}

export function FriendsTab(props: ComponentProps<typeof FriendsTabNow>) {
  return <OnDemand part={friendsTab} props={props} />;
}

export function FriendOpening(props: ComponentProps<typeof CapsuleOpeningNow>) {
  return <OnDemand part={capsuleOpening} props={props} sheet onDismiss={props.onClose} />;
}

export function SettingsTab(props: ComponentProps<typeof SettingsTabNow>) {
  return <OnDemand part={settingsTab} props={props} />;
}
