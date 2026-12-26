import { FRIENDS, zoneNameKey } from "@o27/data";
import type { FriendRead, FriendsPageRead } from "@o27/data/friends-page";
import { useEffect, useState } from "react";
import { friendLook } from "../game/friendCard";
import { shownNews } from "../game/friendNews";
import { SOMEONE, friendsText } from "../game/friendsText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { PlayerFace } from "./PlayerFace";
import "./FriendList.css";

function Beside({ friend, lang }: { readonly friend: FriendRead; readonly lang: Lang }) {
  if (friend.counted === false)
    return (
      <>
        <LineIcon name="clock" />
        <span className="voice-only">{friendsText(lang, "friends.waiting")}</span>
      </>
    );
  if (friend.counted === undefined) return <span>{friendsText(lang, "friends.host")}</span>;
  return friend.zone === undefined ? null : (
    <span>{translate(lang, zoneNameKey(friend.zone))}</span>
  );
}

export function FriendList(props: {
  readonly lang: Lang;
  readonly page: FriendsPageRead;
  readonly onNews: (() => void) | undefined;
  readonly onFriend: (friend: FriendRead) => void;
}) {
  const { lang, page, onNews } = props;
  const [news] = useState(() => shownNews(page));
  const someone = translate(lang, SOMEONE);
  useEffect(() => {
    onNews?.();
  }, [onNews]);
  return (
    <>
      <h3 className="friends-title">
        {friendsText(lang, "friends.all")}{" "}
        <span className="friends-number" data-testid="friends-total">
          {`${String(page.friends.length)}/${String(FRIENDS.maxFriends)}`}
        </span>
      </h3>
      {news.length > 0 && (
        <ul className="friend-news" data-testid="friend-news">
          {news.map(({ id, kind, name, seen }) => (
            <li key={id} data-news={kind} data-seen={seen}>
              {friendsText(lang, `friends.news.${kind}`, { name: name ?? someone })}
            </li>
          ))}
        </ul>
      )}
      <ul className="friend-list" data-testid="friend-list">
        {page.friends.map((friend) => (
          <li key={friend.id}>
            <button
              type="button"
              className="friend-row"
              data-testid={`friend-row-${String(friend.id)}`}
              onClick={() => {
                props.onFriend(friend);
              }}
            >
              <span className="friend-row-face">
                <PlayerFace look={friendLook(friend)} size="icon" />
              </span>
              <span className="friend-row-name">{friend.name ?? someone}</span>
              <span className="friend-row-beside">
                <Beside {...{ friend, lang }} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
