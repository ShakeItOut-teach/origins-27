/**
 * La discussion d'alliance : du texte libre entre espèces humaines du banc. Le serveur filtre
 * les grossièretés et les liens, limite le rythme, garde les messages une semaine et masque un
 * message signalé par plusieurs membres. Chacun peut répondre en citant, masquer un joueur pour
 * soi seul, retirer son message peu après l'avoir écrit (QV-14, QV-15). L'écran lit toutes les
 * quinze secondes quand il est ouvert.
 */
import { BALANCE, CHAT_COMFORT } from "@o27/data";
import type { ComfortGesture, TextKey } from "@o27/data";
import { useCallback, useEffect, useState } from "react";
import { quoteOf } from "../game/chat";
import type { ChatLine, ChatRequest, ChatResult, HiddenLine } from "../game/chat";
import { noteGesture } from "../game/gestures";
import { useUnnamed } from "../game/nameVeil";
import { ChatLineItem, HiddenList } from "./ChatLineItem";
import type { Community } from "../game/community";
import { countOf, translate } from "../game/text";
import type { Lang } from "../game/text";
import "./ChatForm.css";

const REFRESH_MS = 15_000;
const MAX = BALANCE.alliance.chat.maxLength;

interface Props {
  readonly lang: Lang;
  readonly community: Community | null;
  readonly now: number;
  readonly titled?: boolean | undefined;
  readonly onQuest?: () => void;
}

export function ChatPanel({ lang, community, now, titled = false, onQuest }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [read, setLines] = useState<readonly ChatLine[] | null>(null);
  const [masked, setHidden] = useState<readonly HiddenLine[]>([]);
  const lines = useUnnamed(read);
  const hidden = useUnnamed(masked);
  const [status, setStatus] = useState<ChatResult["status"] | "loading">("loading");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const take = useCallback(
    (result: ChatResult): void => {
      setStatus(result.status);
      if (result.status === "done" || result.status === "closed") {
        setLines(result.messages);
        setHidden(result.hidden);
        if (result.quest === true) onQuest?.();
      }
    },
    [onQuest],
  );

  useEffect(() => {
    if (community === null) return;
    let live = true;
    const read = (): void => {
      void community.chat({}).then((result) => {
        if (live) take(result);
      });
    };
    read();
    const timer = setInterval(read, REFRESH_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [community, take]);

  if (community === null) {
    return (
      <section className="chat" data-testid="chat">
        {titled && <h3 className="sheet-title">{t("chat.title")}</h3>}
        <p className="account-note">{t("chat.offline")}</p>
      </section>
    );
  }

  const send = (): void => {
    const text = draft.trim();
    if (text === "" || sending) return;
    setSending(true);
    void community.chat({ texte: text }).then((result) => {
      setSending(false);
      take(result);
      if (result.status !== "done") return;
      setDraft("");
      void community.chat({}).then(take);
    });
  };

  const ask = (request: ChatRequest): void => {
    const gesture: ComfortGesture | null =
      "masquer" in request ? "chatHide" : "retirer" in request ? "chatTakeBack" : null;
    if (gesture !== null) noteGesture(gesture);
    void community.chat(request).then(take);
  };
  const quote = (line: ChatLine): void => {
    noteGesture("chatQuote");
    setDraft((before) => (quoteOf(line, lang) + before).slice(0, MAX));
  };

  const notice =
    status === "tooMany"
      ? t("chat.tooMany")
      : status === "invalid"
        ? t("chat.invalid").replace("{n}", String(MAX))
        : status === "failed"
          ? t("chat.failed")
          : null;

  return (
    <section className="chat" data-testid="chat">
      {titled && <h3 className="sheet-title">{t("chat.title")}</h3>}
      <p className="account-note">{t("chat.text")}</p>
      {status === "closed" ? (
        <p className="sheet-building" data-testid="chat-closed">
          {t("chat.closed")}
        </p>
      ) : (
        <>
          {lines !== null && lines.length === 0 && (
            <p className="sheet-building">{t("chat.empty")}</p>
          )}
          <ol className="chat-list" data-testid="chat-list" aria-live="polite">
            {(lines ?? []).map((line) => (
              <ChatLineItem
                key={line.id}
                line={line}
                lang={lang}
                now={now}
                full={hidden.length >= CHAT_COMFORT.hideMax}
                onAsk={ask}
                onQuote={quote}
              />
            ))}
          </ol>
          <HiddenList hidden={hidden} lang={lang} onAsk={ask} />
          <form
            className="chat-form"
            data-draft={draft !== "" || sending ? "" : undefined}
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <textarea
              className="field field-area"
              value={draft}
              maxLength={MAX}
              rows={2}
              placeholder={t("chat.placeholder")}
              aria-label={t("chat.placeholder")}
              data-testid="chat-input"
              onChange={(event) => {
                setDraft(event.target.value);
              }}
            />
            <button
              type="submit"
              className="button button-small"
              disabled={draft.trim() === "" || sending}
              data-testid="chat-send"
            >
              {t("chat.send")}
            </button>
          </form>
          <p className="chat-count">{countOf(lang, draft.length, MAX)}</p>
          {notice !== null && (
            <p className="sheet-building is-warning" data-testid="chat-notice">
              {notice}
            </p>
          )}
        </>
      )}
    </section>
  );
}
