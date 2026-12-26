import { useEffect, useState } from "react";
import { friendUrl } from "../game/friendLink";
import { friendsText } from "../game/friendsText";
import { noteGesture } from "../game/gestures";
import { canShare, copyLink, shareLink } from "../game/shareLink";
import type { Lang } from "../game/text";
import { GlyphButton } from "./GlyphButton";
import { LineIcon } from "./LineIcon";
import { Voice } from "./Voice";
import "./FriendShare.css";

const COPIED_MS = 2500;

type Copy = "none" | "copied" | "refused";

export function FriendShare(props: {
  readonly lang: Lang;
  readonly code: string;
  readonly onQr: () => void;
}) {
  const { lang, code, onQr } = props;
  const [copy, setCopy] = useState<Copy>("none");
  const url = friendUrl(code);
  const shares = canShare(navigator);
  useEffect(() => {
    if (copy !== "copied") return undefined;
    const timer = setTimeout(setCopy, COPIED_MS, "none");
    return () => {
      clearTimeout(timer);
    };
  }, [copy]);
  const copied = (result: "copied" | "refused"): void => {
    if (result === "copied") noteGesture("friendLinkCopied");
    setCopy(result);
  };
  const onCopy = (): void => {
    void copyLink(navigator, url).then(copied);
  };
  const onShare = (): void => {
    const text = friendsText(lang, "friends.shareText");
    void shareLink(navigator, { url, text }).then((result) => {
      if (result === "shared") noteGesture("friendLinkShared");
      else if (result !== "closed") copied(result);
    });
  };
  return (
    <div className="friend-share">
      <button
        type="button"
        className="button"
        data-testid={shares ? "friends-share" : "friends-copy"}
        onClick={shares ? onShare : onCopy}
      >
        <LineIcon name={shares ? "sendLink" : "copy"} />
        {friendsText(lang, shares ? "friends.share" : "friends.copy")}
      </button>
      <button
        type="button"
        className="button button-quiet"
        data-testid="friends-qr-open"
        onClick={onQr}
      >
        <LineIcon name="qr" />
        {friendsText(lang, "friends.qr.show")}
      </button>
      <div className="friend-link">
        <span data-testid="friends-link">
          {copy === "copied" ? friendsText(lang, "friends.copied") : url.replace("https://", "")}
        </span>
        {shares && (
          <GlyphButton
            name={friendsText(lang, "friends.copy")}
            className="friend-link-copy"
            testId="friends-copy"
            onClick={onCopy}
          >
            <LineIcon name={copy === "copied" ? "done" : "copy"} />
          </GlyphButton>
        )}
      </div>
      {copy === "copied" && <Voice>{friendsText(lang, "friends.copied")}</Voice>}
      {copy === "refused" && (
        <p className="friend-share-note" role="alert" data-testid="friends-copy-refused">
          {friendsText(lang, "friends.copyFailed")}
        </p>
      )}
    </div>
  );
}
