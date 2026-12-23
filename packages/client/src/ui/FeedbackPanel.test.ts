import type * as React from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Community, FeedbackResult } from "../game/community";
import { mountLive } from "../game/liveHooks.fixture";
import { translate } from "../game/text";
import { FeedbackPanel } from "./FeedbackPanel";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

interface Named {
  readonly "data-testid"?: string;
  readonly ref?: { current: unknown };
}

function panel(answer: FeedbackResult) {
  const focused: string[] = [];
  const community = { sendFeedback: () => Promise.resolve(answer) } as unknown as Community;
  const live = mountLive(FeedbackPanel, { community, lang: "fr" }, (tree) => {
    for (const { props } of walk(tree) as ReactElement<Named>[]) {
      const name = props["data-testid"] ?? "sans nom";
      if (props.ref) props.ref.current = { focus: () => focused.push(name) };
    }
  });
  return {
    focused,
    html: () => renderToStaticMarkup(live.tree() as ReactNode),
    send: async () => {
      const form = live.tree() as ReactElement<{
        readonly onSubmit: (event: { readonly preventDefault: () => void }) => void;
      }>;
      form.props.onSubmit({ preventDefault: () => undefined });
      await Promise.resolve();
      live.tree();
    },
  };
}

describe("donner son avis", () => {
  it("l'avis envoyé : le focus va au merci (F-11), écrit une seule fois", async () => {
    const sent = panel("done");
    expect(sent.focused).toEqual([]);
    await sent.send();
    expect(sent.focused).toEqual(["feedback-done"]);
    expect(sent.html()).toMatch(/^<p[^>]* tabindex="-1"[^>]*data-testid="feedback-done"/i);
    expect(sent.html().split(translate("fr", "feedback.done"))).toHaveLength(2);
  });

  it("un avis refusé : le formulaire reste, le focus aussi", async () => {
    const refused = panel("failed");
    await refused.send();
    expect(refused.focused).toEqual([]);
    expect(refused.html()).toContain('data-testid="feedback-result"');
    expect(refused.html()).toContain('data-testid="feedback-text"');
  });
});
