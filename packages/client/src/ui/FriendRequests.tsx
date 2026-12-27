import type { FriendRequestRead } from "@o27/data/friends-page";
import { friendLook } from "../game/friendCard";
import { SOMEONE, friendsText } from "../game/friendsText";
import { waitingLabel } from "../game/tabs";
import type { Waiting } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";
import { PlayerFace } from "./PlayerFace";
import { Voice } from "./Voice";
import { WaitBadge } from "./WaitBadge";
import "./FriendList.css";
import "./FriendRequests.css";

const SHOWN = 3;

interface Props {
  readonly lang: Lang;
  readonly requests: readonly FriendRequestRead[] | null;
  readonly seen: ReadonlySet<number>;
  readonly onRequest: (request: FriendRequestRead) => void;
}

interface ListProps extends Props {
  readonly isAsking: boolean;
  readonly onAll?: (() => void) | undefined;
  readonly onRetry: () => void;
}

const freshAmong = (requests: readonly FriendRequestRead[], seen: Props["seen"]): Waiting => ({
  count: requests.filter(({ slot }) => !seen.has(slot)).length,
  tone: "request",
});

function Row(props: Omit<Props, "requests"> & { readonly request: FriendRequestRead }) {
  const { lang, request, seen, onRequest } = props;
  const name = request.name ?? translate(lang, SOMEONE);
  const waiting = freshAmong([request], seen);
  return (
    <button
      type="button"
      className="friend-row"
      aria-label={waitingLabel(lang, name, waiting)}
      data-testid={`friend-request-${String(request.slot)}`}
      onClick={() => {
        onRequest(request);
      }}
    >
      <span className="friend-row-face">
        <PlayerFace look={friendLook(request)} size="icon" />
      </span>
      <span className="friend-row-name">{name}</span>
      <span className="friend-request-dot">
        <WaitBadge {...{ waiting }} on="button" />
      </span>
    </button>
  );
}

function Missing({ lang, isAsking, onRetry }: Pick<ListProps, "lang" | "isAsking" | "onRetry">) {
  const text = friendsText(lang, "friends.requests.unknown");
  return (
    <div className="friend-requests-unknown" data-testid="friend-requests-unknown">
      <p>{text}</p>
      <button
        type="button"
        className="button button-small button-quiet"
        aria-disabled={isAsking}
        data-testid="friend-requests-retry"
        onClick={onRetry}
      >
        {isAsking ? friendsText(lang, "friends.retry.wait") : translate(lang, "action.retry")}
      </button>
      <Voice>{!isAsking && text}</Voice>
    </div>
  );
}

export function FriendRequests(props: ListProps) {
  const { lang, requests, seen, isAsking, onAll, onRetry } = props;
  if (requests === null) return <Missing {...{ lang, isAsking, onRetry }} />;
  if (requests.length === 0) return null;
  const isCut = onAll !== undefined && requests.length > SHOWN;
  const shown = isCut ? requests.slice(0, SHOWN - 1) : requests;
  const all = friendsText(lang, "friends.requests.all");
  const waiting = freshAmong(requests.slice(shown.length), seen);
  return (
    <section className="friend-requests">
      <h3 className="friends-title">{friendsText(lang, "friends.requests")}</h3>
      <ul className="friend-list" data-testid="friend-requests">
        {shown.map((request) => (
          <li key={request.slot}>
            <Row {...props} request={request} />
          </li>
        ))}
      </ul>
      {isCut && (
        <button
          type="button"
          className="link-button friends-all"
          aria-label={waitingLabel(lang, `${all} ${String(requests.length)}`, waiting)}
          data-testid="friend-requests-all"
          onClick={onAll}
        >
          <span>
            {all} <span className="friends-number">{requests.length}</span>
          </span>
          <GoMark />
          <WaitBadge waiting={waiting} on="page" />
        </button>
      )}
    </section>
  );
}
