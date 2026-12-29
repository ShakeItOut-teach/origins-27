import { useEffect, useRef, useState } from "react";
import { friendsText } from "../game/friendsText";
import { useBackKey } from "../game/useBackKey";
import type { Lang } from "../game/text";
import "../theme/buttons.css";
import "./EndFriendship.css";

type Step = "idle" | "asked" | "sending" | "failed";

export function EndFriendship(props: {
  readonly lang: Lang;
  readonly name: string;
  readonly onAsk?: (asked: boolean) => void;
  readonly onEnd: () => Promise<boolean>;
  readonly onEnded: () => void;
}) {
  const { lang, name, onAsk, onEnd, onEnded } = props;
  const [step, setStep] = useState<Step>("idle");
  const box = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  useEffect(() => {
    if (!moved.current || step === "sending") return;
    if (step !== "failed") first.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "nearest" });
  }, [step]);
  useEffect(
    () => () => {
      onAsk?.(false);
    },
    [onAsk],
  );
  const ask = (asked: boolean): void => {
    moved.current = true;
    setStep(asked ? "asked" : "idle");
    onAsk?.(asked);
  };
  useBackKey(
    () => {
      ask(false);
    },
    Number(step === "asked" || step === "failed"),
  );
  const end = (): void => {
    if (step === "sending") return;
    setStep("sending");
    void onEnd().then((ended) => {
      if (!here.current) return;
      if (ended) onEnded();
      else setStep("failed");
    });
  };
  if (step === "idle")
    return (
      <button
        ref={first}
        type="button"
        className="button button-quiet"
        data-testid="friend-end"
        onClick={() => {
          ask(true);
        }}
      >
        {friendsText(lang, "friends.end")}
      </button>
    );
  return (
    <div
      ref={box}
      className="friend-end"
      role="group"
      aria-label={friendsText(lang, "friends.end")}
    >
      <p role="status">{friendsText(lang, "friends.end.text", { name })}</p>
      {step === "failed" && (
        <p className="friend-end-note" role="alert" data-testid="friend-end-failed">
          {friendsText(lang, "friends.end.failed")}
        </p>
      )}
      <button
        ref={first}
        type="button"
        className="button"
        disabled={step === "sending"}
        data-testid="friend-end-keep"
        onClick={() => {
          ask(false);
        }}
      >
        {friendsText(lang, "friends.end.keep")}
      </button>
      <button
        type="button"
        className="button button-danger"
        disabled={step === "sending"}
        data-testid="friend-end-confirm"
        onClick={end}
      >
        {friendsText(lang, step === "sending" ? "friends.end.wait" : "friends.end")}
      </button>
    </div>
  );
}
