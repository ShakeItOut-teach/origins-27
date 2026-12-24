import type * as React from "react";
import { isValidElement } from "react";
import type { ComponentProps, ComponentType, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Part } from "../game/lazyPart";
import { SLIDE_LOOK_DEFAULT } from "../game/slideLook";
import { CrashScreen } from "./CrashScreen";
import { Dialog } from "./Dialog";
import { OnDemand } from "./OnDemand";
import { PigmentPicker } from "./PigmentPicker";
import { SlideTools } from "./SlideParts";

// Une petite mécanique des crochets : chaque rendu relit les mêmes cases, dans le même ordre.
const slots: unknown[] = [];
let at = 0;
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useState: (first: unknown) => {
    const key = at++;
    if (!(key in slots)) slots[key] = first;
    const set = (next: unknown): void => {
      slots[key] = next;
    };
    return [slots[key], set];
  },
  useEffect: () => undefined,
  useId: () => "part",
  useSyncExternalStore: (_: unknown, read: () => unknown) => read(),
}));

type ToolsProps = ComponentProps<typeof SlideTools>;

/** Un morceau qui n'est pas venu : le réseau est coupé. */
const missing: Part<ComponentType<ToolsProps>> = {
  read: () => ({ status: "failed", tries: 1 }),
  subscribe: () => () => undefined,
  start: () => Promise.resolve(),
};

interface PanelProps {
  readonly testId?: string;
  readonly close?: { readonly onClose: () => void };
  readonly returnFocus?: () => HTMLElement | null;
  readonly modal?: boolean;
}

/**
 * La fiche de la panne, telle qu'OnDemand la rend. Elle n'a pas de croix (ADR 0152, décision 18) :
 * elle reste modale, pour qu'un toucher sur le voile la ferme, et Échap aussi.
 */
function panne(rendered: unknown): ReactElement<PanelProps> | null {
  if (!isValidElement<PanelProps>(rendered)) return null;
  expect(rendered.props.testId).toBe("on-demand-failed");
  expect(rendered.props.modal).not.toBe(false);
  expect(rendered.props.close).toBeDefined();
  return rendered;
}

/** Rendu d'OnDemand, les crochets relus depuis le début. */
function render(props: ComponentProps<typeof OnDemand<ToolsProps>>): unknown {
  at = 0;
  return OnDemand(props);
}

const broken: Part<ComponentType<ToolsProps>> = {
  ...missing,
  read: () => ({ status: "ready", value: () => null }),
};

interface BoundaryProps {
  readonly fallback: ReactElement<PanelProps>;
}

describe("la panne d'une fiche chargée à la demande", () => {
  /*
   * Les réglages de la lame, hors ligne (revue du 22/12/2026, T4-2) : la fermeture de la panne
   * (Échap, le voile ; pas de croix, ADR 0152, décision 18) ferme aussi le réglage. Sinon la
   * lame resterait en choix des couleurs sans fiche, et la fiche reviendrait seule au retour du
   * réseau.
   */
  it("les réglages de la lame : la fermeture de la panne ferme le réglage, et le focus revient au noyau", () => {
    slots.length = 0;
    const nucleus = (): HTMLElement | null => null;
    const closed: string[] = [];
    const props: ToolsProps = {
      lang: "fr",
      look: SLIDE_LOOK_DEFAULT,
      panel: "colors",
      picked: null,
      onLook: () => undefined,
      onClose: () => {
        closed.push("réglage");
      },
      returnFocus: nucleus,
      Picker: PigmentPicker,
    };
    const element = SlideTools(props) as ReactElement<ComponentProps<typeof OnDemand<ToolsProps>>>;
    // Le même écran, rendu avec un morceau qui n'est pas venu.
    const failed = panne(render({ ...element.props, part: missing }));
    expect(failed).not.toBeNull();
    expect(failed?.props.returnFocus).toBe(nucleus);
    failed?.props.close?.onClose();
    expect(closed).toEqual(["réglage"]);
  });

  it("ailleurs, la fermeture de la panne ne ferme qu'elle : l'appelant ne l'apprend pas", () => {
    slots.length = 0;
    const props = { lang: "fr" } as unknown as ToolsProps;
    const failed = panne(render({ part: missing, props, sheet: true }));
    expect(failed?.props.returnFocus).toBeUndefined();
    failed?.props.close?.onClose();
    expect(render({ part: missing, props, sheet: true })).toBeNull();
  });

  it("une fiche à la demande qui casse se ferme et propose de recharger (F-05, F-12)", () => {
    slots.length = 0;
    const props = { lang: "fr" } as unknown as ToolsProps;
    const onDismiss = vi.fn();
    const shown = render({ part: broken, props, sheet: true, onDismiss });
    const { fallback } = (shown as ReactElement<BoundaryProps>).props;
    expect(fallback.type).toBe(Dialog);
    expect(fallback.props.modal).not.toBe(false);
    fallback.props.close?.onClose();
    expect(onDismiss).toHaveBeenCalledTimes(1);
    const html = renderToStaticMarkup(fallback);
    expect(html).toContain("L’affichage s’est interrompu</h2>");
    expect(html).toContain('data-testid="crash-reload">Recharger</button>');
  });

  it("une vue qui casse, sans fiche ou sans fermeture, garde son écran dans la page", () => {
    slots.length = 0;
    const props = { lang: "fr" } as unknown as ToolsProps;
    for (const sheet of [false, true]) {
      const shown = render({ part: broken, props, sheet }) as ReactElement<BoundaryProps>;
      expect(shown.props.fallback.type).toBe(CrashScreen);
    }
  });
});
