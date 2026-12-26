import type { FriendHostRead } from "@o27/data/friends-page";
import { useEffect, useState } from "react";
import { faceLook } from "../game/friendCard";
import { INVITED_TEXT, askHost } from "../game/friendHost";
import type { AskFriends } from "../game/friendsBook";
import { SOMEONE, friendsText } from "../game/friendsText";
import type { Invited } from "../game/friendLink";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PlayerFace } from "./PlayerFace";
import "./InvitedBy.css";

export function InvitedBy(props: {
  readonly lang: Lang;
  readonly invited: Invited;
  readonly ask: AskFriends;
}) {
  const { lang, invited, ask } = props;
  const [host, setHost] = useState<FriendHostRead | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void askHost(ask, invited.code).then((read) => {
      if (alive) setHost(read);
    });
    return () => {
      alive = false;
    };
  }, [ask, invited.code]);
  if (host === undefined) return null;
  return (
    <div className="invited-by" role="status" data-testid="invited-by">
      {host !== null && (
        <span className="invited-face" aria-hidden="true">
          <PlayerFace look={faceLook(host, 0)} size="case" />
        </span>
      )}
      <p>
        <strong>{host?.name ?? translate(lang, SOMEONE)}</strong>{" "}
        <span>{friendsText(lang, INVITED_TEXT[invited.arrival])}</span>
      </p>
    </div>
  );
}
