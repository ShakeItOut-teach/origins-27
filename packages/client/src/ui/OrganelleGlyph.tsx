import type { OrganelleId } from "@o27/data";
import { gravureUrl } from "../game/slideGravure";
import "./OrganelleGlyph.css";

export function OrganelleGlyph({ id }: { readonly id: OrganelleId }) {
  return (
    <span className="organelle-glyph" aria-hidden="true" data-glyph={`organelle-${id}`}>
      <img
        src={gravureUrl(id)}
        alt=""
        width="100%"
        height="100%"
        decoding="sync"
        draggable={false}
      />
    </span>
  );
}
