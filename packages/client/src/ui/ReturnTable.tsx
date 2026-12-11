import type { ReactNode } from "react";
import "./ReturnTable.css";

/** Une case chiffrée ; un gain ou une perte prend sa teinte, en plus de son signe. */
export interface ReturnCell {
  readonly text: string;
  readonly tone?: "gain" | "loss";
}

export interface ReturnRow {
  readonly id: string;
  readonly testId: string;
  readonly name: ReactNode;
  readonly cells: readonly ReturnCell[];
}

/**
 * Un petit tableau d'atlas du bilan du retour (ui/ReturnSummary.tsx) : une colonne de noms, puis
 * des colonnes de chiffres, chacune sous son en-tête en petites capitales.
 */
export function ReturnTable({
  head,
  rows,
}: {
  readonly head: readonly string[];
  readonly rows: readonly ReturnRow[];
}) {
  return (
    <table className="return-table">
      <thead>
        <tr>
          {head.map((label) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} data-testid={row.testId}>
            <th scope="row">{row.name}</th>
            {row.cells.map((cell, index) => (
              <td
                // Les colonnes ne bougent pas : leur en-tête les nomme.
                key={head[index + 1] ?? String(index)}
                className={cell.tone === undefined ? undefined : `is-${cell.tone}`}
              >
                {cell.text}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
