// Les contrôles du livre de règles (docs/regles) qu'une machine sait faire, réunis.
// Chaque contrôle reçoit des textes et renvoie des écarts : il ne lit ni disque ni Git, ce qui
// permet de le tester seul (regles.test.cjs).
module.exports = {
  ...require("./controles/code.cjs"),
  ...require("./controles/styles.cjs"),
  ...require("./controles/base.cjs"),
  ...require("./controles/depot.cjs"),
  ...require("./controles/dette.cjs"),
  ...require("./controles/commentaires.cjs"),
  ...require("./controles/decisions.cjs"),
  ...require("./controles/charte.cjs"),
};
