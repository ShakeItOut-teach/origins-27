import { describe, expect, it } from "vitest";
import { insulting } from "./nameInsults";

describe("les insultes d'un nom", () => {
  it.each([
    "Connard",
    "xxconnardxx",
    "LeConnard27",
    "Grosconnard",
    "C0nnard",
    "Coonnnnard",
    "Conard",
    "Le Con",
    "SaleCon",
    "c-o-n",
    "p u t e",
    "Pute69",
    "xXPuteXx",
    "BiteMe",
    "bigfucker",
    "Fuck3r",
    "J'encule",
    "Enculeur",
    "5al0pe",
    "Négresse Nègre",
    "Bullshit",
    "Nique ta mere",
    "niquetamere",
    "Hitler88",
    "nazi",
    "FDP",
  ])("%s est refusé", (name) => {
    expect(insulting(name)).toBe(true);
  });

  it.each([
    "Mirtal",
    "Concours",
    "Constance",
    "Connor",
    "Connie",
    "Conan",
    "Falcon",
    "Dominique",
    "Monique",
    "Véronique",
    "Dickens",
    "Bitencourt",
    "Arbitre",
    "Computer",
    "Dispute",
    "Député",
    "Scunthorpe",
    "Shitake",
    "Niger",
    "Nigeria",
    "Monténégro",
    "Mongolie",
    "Autrichienne",
    "Salopette",
    "Nazim",
    "Retardataire",
    "Pedro",
    "Cassandra",
    "Hancock",
    "Alexx 69",
    "Max",
    "Félix",
    "Anaconda",
  ])("%s est permis", (name) => {
    expect(insulting(name)).toBe(false);
  });
});
