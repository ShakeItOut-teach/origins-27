import { isValidElement } from "react";
import type * as React from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TroopSlider } from "./TroopSlider";

const slots: unknown[] = [];
let at = 0;
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useState: (first: unknown) => {
    const key = at++;
    if (!(key in slots)) slots[key] = first;
    return [slots[key], (next: unknown) => (slots[key] = next)];
  },
}));

type Props = Parameters<typeof TroopSlider>[0];
interface Part {
  readonly children?: ReactNode;
  readonly "data-testid"?: string;
  readonly value?: string | number;
  readonly onChange?: (event: { target: { value: string } }) => void;
  readonly onBlur?: () => void;
  readonly onKeyDown?: (event: unknown) => void;
  readonly onClick?: () => void;
  readonly onPointerDown?: () => void;
  readonly onPointerCancel?: () => void;
}

const heard: (readonly [number, string])[] = [];
const props = (more: Partial<Props> = {}): Props => ({
  ...{ lang: "fr", troop: "hunter", size: "large", value: 24, min: 1, max: 36 },
  label: "Combien",
  onValue: (value, by) => heard.push([value, by]),
  ...more,
});
const html = (more: Partial<Props> = {}): string => {
  at = 0;
  return renderToStaticMarkup(TroopSlider(props(more)));
};

function walk(node: ReactNode, found: ReactElement<Part>[] = []): ReactElement<Part>[] {
  if (Array.isArray(node)) for (const child of node as ReactNode[]) walk(child, found);
  else if (isValidElement<Part>(node)) {
    found.push(node);
    walk(node.props.children, found);
  }
  return found;
}

const part = (id: string, more: Partial<Props> = {}): Part => {
  at = 0;
  const node = walk(TroopSlider(props(more))).find((one) => one.props["data-testid"] === id);
  if (node === undefined) throw new Error(`absent : ${id}`);
  return node.props;
};
const type = (text: string, more: Partial<Props> = {}): void => {
  part("slider-field", more).onChange?.({ target: { value: text } });
};

beforeEach(() => {
  slots.length = 0;
  heard.length = 0;
});

describe("un nombre, réglé au doigt ou au clavier", () => {
  it("le curseur part de zéro, va d'un en un jusqu'au plus grand nombre, et dit « 24 sur 36 »", () => {
    const range = /<input[^>]*type="range"[^>]*>/.exec(html())?.[0] ?? "";
    for (const said of ['min="0"', 'max="36"', 'step="1"', 'value="24"', 'aria-label="Combien"'])
      expect(range).toContain(said);
    expect(range).toContain('aria-valuetext="24 sur 36"');
    expect(html({ lang: "en" })).toContain('aria-valuetext="24 of 36"');
  });

  it("un long nom s'écrit plus petit pour rester entier ; un court, non", () => {
    expect(html({ troop: "armored" })).toMatch(
      /<strong[^>]* data-long=""[^>]*>Dinoflagellé cuirassé</,
    );
    expect(html()).toMatch(/<strong(?![^>]*data-long)[^>]*>Phagocyte</);
  });

  it("le champ ouvre le clavier à chiffres et porte le même nombre", () => {
    const field = /<input[^>]*type="text"[^>]*>/.exec(html())?.[0] ?? "";
    expect(field).toContain('inputMode="numeric"');
    expect(field).toContain('value="24"');
    expect(field).toContain('aria-label="Combien"');
  });

  it("glisser donne le nombre, sans descendre sous le plus petit permis", () => {
    part("slider-range").onChange?.({ target: { value: "12" } });
    part("slider-range").onChange?.({ target: { value: "0" } });
    part("slider-range", { min: 0 }).onChange?.({ target: { value: "0" } });
    expect(heard).toEqual([
      [12, "slid"],
      [1, "slid"],
      [0, "slid"],
    ]);
  });

  it("Entrée sur le curseur valide le formulaire ; une flèche, non", () => {
    const requestSubmit = vi.fn();
    const press = (key: string): void => {
      const currentTarget = { form: { requestSubmit } };
      part("slider-range").onKeyDown?.({ key, preventDefault: () => undefined, currentTarget });
    };
    press("ArrowRight");
    expect(requestSubmit).not.toHaveBeenCalled();
    press("Enter");
    expect(requestSubmit).toHaveBeenCalledOnce();
  });

  it("Entrée maintenue n'envoie qu'une fois", () => {
    const requestSubmit = vi.fn();
    const preventDefault = vi.fn();
    for (const repeat of [false, true, true])
      part("slider-range").onKeyDown?.({
        ...{ key: "Enter", repeat, preventDefault },
        currentTarget: { form: { requestSubmit } },
      });
    expect(requestSubmit).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledTimes(3);
  });

  it("taper trop grand donne le plus grand nombre, dans le champ aussi", () => {
    type("999");
    expect(heard).toEqual([[36, "typed"]]);
    expect(part("slider-field", { value: 36 }).value).toBe("36");
  });

  it("le champ va jusqu'à sa borne, plus loin que « Max » ; le curseur reste au bout, sans « 10 sur 9 »", () => {
    type("999", { max: 9, limit: 10 });
    type("10", { max: 9, limit: 10 });
    expect(heard).toEqual([
      [10, "typed"],
      [10, "typed"],
    ]);
    const range = part("slider-range", { value: 10, max: 9, limit: 10 });
    expect(range.value).toBe(9);
    expect(html({ value: 10, max: 9, limit: 10 })).toContain('aria-valuetext="10"');
  });

  it("le champ vidé reste vide tant qu'on tape, puis reprend le nombre en le quittant", () => {
    type("");
    expect(heard).toEqual([[1, "typed"]]);
    expect(part("slider-field", { value: 1 }).value).toBe("");
    part("slider-field", { value: 1 }).onBlur?.();
    expect(part("slider-field", { value: 1 }).value).toBe("1");
  });

  it("ce qui était tapé ne suit ni une autre cellule fille ni un nombre changé ailleurs", () => {
    type("");
    expect(part("slider-field", { value: 1, troop: "swift" }).value).toBe("1");
    expect(part("slider-field", { value: 8 }).value).toBe("8");
  });

  it("« Max » dit combien, et le donne", () => {
    expect(html()).toContain(">Max 36<");
    part("slider-max").onClick?.();
    expect(heard).toEqual([[36, "max"]]);
  });
});

describe("ses deux tailles, et ce qui prend sa place", () => {
  it("en ligne : pas de bouton « Max », le plus grand nombre s'écrit à côté du champ", () => {
    const line = html({ size: "line" });
    expect(line).not.toContain("slider-max");
    expect(line).toContain(">/\u00A036<");
    expect(line).toContain('type="range"');
    expect(html()).not.toContain("/\u00A036");
  });

  it("en ligne : ce qui suit le nom s'écrit à côté de lui, et le nombre dit sa largeur", () => {
    const line = html({ size: "line", children: "×2", value: 24 });
    expect(line.replace(/<[^>]*>/g, "")).toContain("Phagocyte×2");
    expect(line).toContain("--digits:2");
    expect(html({ size: "line", value: 1340, max: 2000 })).toContain("--digits:4");
  });

  it("en ligne : une troupe à zéro se dit au dessin, une troupe qui part non", () => {
    expect(html({ size: "line", min: 0, value: 0 })).toContain('data-none=""');
    expect(html({ size: "line", min: 0, value: 1 })).not.toContain("data-none");
  });

  it("hors d'un formulaire, Entrée garde le nombre écrit et ferme le clavier, sans rien envoyer", () => {
    const blur = vi.fn();
    const press = (key: string, form: unknown): void => {
      part("slider-field", { size: "line" }).onKeyDown?.({ key, currentTarget: { form, blur } });
    };
    press("1", null);
    press("Enter", {});
    expect(blur).not.toHaveBeenCalled();
    press("Enter", null);
    expect(blur).toHaveBeenCalledOnce();
    expect(html({ size: "line" })).toContain('enterKeyHint="done"');
    expect(html()).toContain('enterKeyHint="go"');
  });

  it("un refus prend la place du curseur et de « Max » ; le nombre ne se change plus", () => {
    const refused = html({ instead: "Il manque", value: 1, max: 0 });
    expect(refused).toContain("Il manque");
    expect(refused).not.toContain('type="range"');
    expect(refused).not.toContain("slider-max");
    expect(refused).toMatch(
      /disabled=""[^>]*data-testid="slider-field"|data-testid="slider-field"[^>]*disabled=""/,
    );
  });
});

describe("poser le doigt sur la piste pour faire défiler la page", () => {
  it("le nombre d'avant revient quand le navigateur prend le geste pour lui", () => {
    part("slider-range", { value: 24 }).onPointerDown?.();
    part("slider-range", { value: 24 }).onChange?.({ target: { value: "9" } });
    part("slider-range", { value: 9 }).onPointerCancel?.();
    expect(heard).toEqual([
      [9, "slid"],
      [24, "undone"],
    ]);
  });
});
