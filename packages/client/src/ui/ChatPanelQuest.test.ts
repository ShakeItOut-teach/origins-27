import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatRequest, ChatResult } from "../game/chat";
import type { Community } from "../game/community";
import { mountLive } from "../game/liveHooks.fixture";
import { ChatPanel } from "./ChatPanel";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

interface Named {
  readonly "data-testid"?: string;
  readonly className?: string;
  readonly onChange?: (event: { readonly target: { readonly value: string } }) => void;
  readonly onSubmit?: (event: { readonly preventDefault: () => void }) => void;
}

const settled = () => vi.advanceTimersByTimeAsync(0);

describe("la discussion finit une quête (ADR 0247)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("envoyer « bonjour » relit la discussion et prévient l'écran une fois", async () => {
    const asked: ChatRequest[] = [];
    let said = false;
    const chat = (request: ChatRequest): Promise<ChatResult> => {
      asked.push(request);
      const isRead = !("texte" in request);
      const quest = isRead && said ? { quest: true } : {};
      if (isRead) said = false;
      else said = true;
      return Promise.resolve({ status: "done", messages: [], hidden: [], ...quest });
    };
    const onQuest = vi.fn();
    const community = { chat } as unknown as Community;
    const live = mountLive(ChatPanel, { lang: "fr", community, now: 0, onQuest });
    const find = (test: (props: Named) => boolean): Named => {
      const found = (walk(live.tree()) as ReactElement<Named>[]).find(({ props }) => test(props));
      if (found === undefined) throw new Error("élément absent");
      return found.props;
    };
    await settled();
    find((props) => props["data-testid"] === "chat-input").onChange?.({
      target: { value: "bonjour" },
    });
    expect(onQuest).not.toHaveBeenCalled();
    find((props) => props.className === "chat-form").onSubmit?.({
      preventDefault: () => undefined,
    });
    await settled();
    expect(asked).toEqual([{}, { texte: "bonjour" }, {}]);
    expect(onQuest).toHaveBeenCalledTimes(1);
  });
});
