/**
 * La mise en place de la course des mondes (`globalSetup` de `vitest.mondes.config.ts`, une
 * seule fois pour les deux projets, ADR 0145) : un dossier neuf, donné aux mondes et aux
 * médianes, puis retiré à la fin de la course, quel que soit le sort des fichiers ou le filtre.
 * En mode watch, chaque nouvelle passe reçoit son propre dossier neuf : on ne lit jamais les
 * mesures d'une course d'avant.
 */
import type { TestProject } from "vitest/node";
import { freshMeasuresDir, removeMeasuresDir } from "./mesures.cjs";

export function setup(project: TestProject): () => void {
  let dir = freshMeasuresDir();
  project.provide("mondesMesures", dir);
  project.onTestsRerun(() => {
    removeMeasuresDir(dir);
    dir = freshMeasuresDir();
    project.provide("mondesMesures", dir);
  });
  return () => {
    removeMeasuresDir(dir);
  };
}
