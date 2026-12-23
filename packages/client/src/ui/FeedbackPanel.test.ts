import type * as React from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Community, FeedbackResult } from "../game/community";
import { mountLive } from "../game/liveHooks.fixture";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FeedbackPanel } from "./FeedbackPanel";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

interface Named {
  readonly "data-testid"?: string;
  readonly "aria-label"?: string;
  readonly ref?: { current: unknown };
  readonly onClick?: () => void;
  readonly onChange?: (event: { readonly target: { readonly value: string } }) => void;
}

function panel(answer: FeedbackResult, lang: Lang = "fr") {
  const focused: string[] = [];
  const community = { sendFeedback: () => Promise.resolve(answer) } as unknown as Community;
  const live = mountLive(FeedbackPanel, { community, lang }, (tree) => {
    for (const { props } of walk(tree) as ReactElement<Named>[]) {
      const name = props["data-testid"] ?? "sans nom";
      if (props.ref) props.ref.current = { focus: () => focused.push(name) };
    }
  });
  const named = (test: (props: Named) => boolean): Named => {
    const found = (walk(live.tree()) as ReactElement<Named>[]).find((one) => test(one.props));
    if (found === undefined) throw new Error("élément absent");
    return found.props;
  };
  return {
    rate: (stars: number) => {
      const name = translate(lang, "feedback.star").replace("{n}", String(stars));
      named((props) => props["aria-label"] === name).onClick?.();
    },
    write: (value: string) => {
      named((props) => props["data-testid"] === "feedback-text").onChange?.({ target: { value } });
    },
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
  it("un avis vide : Envoyer est éteint et dit ce qui manque (G-13) ; une note ou un mot suffit", () => {
    for (const lang of ["fr", "en"] as const) {
      const missing = `</button><p class="account-note" data-testid="feedback-missing">${translate(lang, "feedback.missing")}</p>`;
      const off = /<button type="submit"[^>]* disabled=""/;
      const press = panel("done", lang);
      expect(press.html()).toMatch(off);
      expect(press.html()).toContain(missing);
      press.rate(4);
      expect(press.html()).not.toMatch(off);
      expect(press.html()).not.toContain("feedback-missing");
      const written = panel("done", lang);
      written.write("  ");
      expect(written.html()).toContain(missing);
      written.write("Bravo");
      expect(written.html()).not.toMatch(off);
      expect(written.html()).not.toContain("feedback-missing");
    }
  });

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
