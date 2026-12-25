import { expect, it } from "vitest";
import { subscriber } from "./subscriber";

it("s'abonner ajoute, et rend de quoi retirer, soi seul", () => {
  const set = new Set<string>();
  const subscribe = subscriber(set);
  const leave = subscribe("un");
  subscribe("deux");
  expect([...set]).toEqual(["un", "deux"]);
  leave();
  expect([...set]).toEqual(["deux"]);
});
