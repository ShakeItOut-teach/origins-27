import { elementTier, FRIENDS, UNLOCKS } from "@o27/data";
import type { FriendRead, FriendsPageRead } from "@o27/data/friends-page";
import { useMemo } from "react";
import type { LegendEntry } from "../game/facts";
import { friendLook } from "../game/friendCard";
import { friendPlaces } from "../game/friendPlaces";
import type { FriendPlace } from "../game/friendPlaces";
import { SOMEONE, friendsText } from "../game/friendsText";
import { capsuleImage } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { IconLegend, LegendButton } from "./IconLegend";
import { LineIcon } from "./LineIcon";
import { PlayerFace } from "./PlayerFace";
import { WaitBadge } from "./WaitBadge";
import "./FriendPlaces.css";

interface Props {
  readonly lang: Lang;
  readonly page: FriendsPageRead;
  readonly taking: boolean;
  readonly onTake: (count: number) => void;
  readonly onFriend: (friend: FriendRead) => void;
}

export function harvestsToCount(): number {
  const unlock = UNLOCKS.find(({ tier }) => tier === elementTier("friends"));
  const condition = unlock?.condition;
  return condition !== undefined && condition !== null && "atLeast" in condition
    ? condition.atLeast
    : 0;
}

export function friendsLegend(lang: Lang): LegendEntry[] {
  const n = harvestsToCount();
  const icon = (name: "done" | "clock") => ({ kind: "line", name }) as const;
  const { bonusAt: max, bonusChests } = FRIENDS;
  return [
    { id: "held", icon: icon("done"), text: friendsText(lang, "friends.help.held") },
    { id: "clock", icon: icon("clock"), text: friendsText(lang, "friends.help.waiting", { n }) },
    {
      id: "bonus",
      icon: null,
      mark: `+${String(bonusChests)}`,
      text: friendsText(lang, "friends.help.bonus", { n: bonusChests, max }),
    },
  ];
}

const HELP_LINES = [
  "friends.help.guest",
  "friends.help.newOnly",
  "friends.help.keep",
  "friends.help.phone",
] as const;

function Capsule() {
  return (
    <img
      className="friend-capsule"
      src={capsuleImage(false)}
      alt=""
      width={56}
      height={56}
      draggable={false}
    />
  );
}

function Taken({
  lang,
  taking,
  count,
  onTake,
}: Pick<Props, "lang" | "taking" | "onTake"> & {
  readonly count: number;
}) {
  const key = count > 1 ? "friends.takeMany" : "friends.take";
  return (
    <button
      type="button"
      className="friend-place"
      data-testid="friends-take"
      aria-disabled={taking}
      onClick={() => {
        if (!taking) onTake(count);
      }}
    >
      <span className="friend-place-image">
        <Capsule />
        <WaitBadge waiting={taking ? undefined : { count, tone: "reward" }} on="slot" />
      </span>
      {friendsText(lang, taking ? `${key}.wait` : key, { n: count })}
    </button>
  );
}

function PlaceView(props: Props & { readonly place: FriendPlace }) {
  const { place, lang } = props;
  if (place.kind === "take") return <Taken {...props} count={place.count} />;
  if (place.kind === "bonus") {
    const n = FRIENDS.bonusChests;
    return (
      <span className="friend-place" data-testid="friends-bonus">
        <span className="friend-place-image">
          <Capsule />
        </span>
        <b aria-hidden="true">{friendsText(lang, "friends.place.bonus", { n })}</b>
        <span className="voice-only">
          {friendsText(lang, "friends.place.bonusSaid", { n, max: FRIENDS.bonusAt })}
        </span>
      </span>
    );
  }
  if (place.kind === "empty" || place.kind === "held") {
    const held = place.kind === "held";
    return (
      <span className="friend-place">
        <span className={`friend-place-image friend-ring${held ? " is-held" : ""}`}>
          {held && <LineIcon name="won" />}
        </span>
        <span className="voice-only">{friendsText(lang, `friends.place.${place.kind}`)}</span>
      </span>
    );
  }
  const { friend } = place;
  const waits = place.kind === "waiting";
  const name = friend.name ?? translate(lang, SOMEONE);
  return (
    <button
      type="button"
      className={`friend-place${waits ? " is-waiting" : ""}`}
      aria-label={waits ? friendsText(lang, "friends.place.waiting", { name }) : name}
      data-testid={`friend-${String(friend.id)}`}
      onClick={() => {
        props.onFriend(friend);
      }}
    >
      <span className="friend-place-image">
        <span className="friend-place-face">
          <PlayerFace look={friendLook(friend)} size="case" />
        </span>
        {waits && <LineIcon name="clock" />}
      </span>
    </button>
  );
}

export function FriendPlaces(props: Props) {
  const { lang, page } = props;
  const legend = useLegend("legendFriends");
  const { done, of, places } = useMemo(() => friendPlaces(page), [page]);
  const entries = useMemo(() => (legend.open ? friendsLegend(lang) : []), [legend.open, lang]);
  const count = { n: done, max: of };
  return (
    <>
      <div className="friends-head">
        <strong data-testid="friends-count" aria-hidden="true">
          {`${String(done)}/${String(of)}`}
        </strong>
        <span className="voice-only">{friendsText(lang, "friends.places", count)}</span>
        <LegendButton legend={legend} label={translate(lang, "legend.open")} />
      </div>
      <IconLegend
        {...{ legend, entries }}
        label={translate(lang, "legend.title")}
        lead={
          <p className="friends-rule">
            {friendsText(lang, "friends.help.chest", { n: harvestsToCount() })}
          </p>
        }
      >
        <p>{friendsText(lang, "friends.help.season", { n: FRIENDS.paidPerSeason })}</p>
        {HELP_LINES.map((line) => (
          <p key={line}>{friendsText(lang, line)}</p>
        ))}
      </IconLegend>
      <ul className="friend-places" data-testid="friend-places">
        {places.map((place, index) => (
          <li key={index} data-place={place.kind}>
            <PlaceView {...props} place={place} />
          </li>
        ))}
      </ul>
    </>
  );
}
