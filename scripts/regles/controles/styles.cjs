// Contrôles des feuilles de style : jetons de design (F-08), feuilles rangées (F-09).
// Ce qu'on lit ici, ce sont des lignes : une valeur coupée sur plusieurs lignes, un sélecteur
// défini deux fois ou une classe mal nommée restent au gardien (voir docs/regles/interface.md).

const PLAFOND = 400;
const FEUILLE = /^packages\/client\/src\/.*\.css$/;

const sansCommentaires = (texte) =>
  texte.replace(/\/\*[\s\S]*?\*\//g, (commentaire) => commentaire.replace(/[^\n]/g, " "));

/** Les noms de couleur de CSS. `transparent` et `currentcolor` n'en sont pas : ils sont permis. */
const NOMS_DE_COULEUR =
  "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet " +
  "brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan " +
  "darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta " +
  "darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue " +
  "darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey " +
  "dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray " +
  "green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush " +
  "lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen " +
  "lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey " +
  "lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue " +
  "mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise " +
  "mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive " +
  "olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred " +
  "papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue " +
  "saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray " +
  "slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white " +
  "whitesmoke yellow yellowgreen";

const COULEUR_ECRITE = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
/**
 * Un nom de couleur écrit seul. Collé à un tiret, un point, un dièse ou un guillemet, c'est un
 * nom de propriété (white-space), de classe (.red), de variable (--plate-gold) ou un texte.
 */
const COULEUR_NOMMEE = new RegExp(
  `(?<![\\w.#"'-])(?:${NOMS_DE_COULEUR.split(" ").join("|")})(?![\\w"'-])`,
  "i",
);
const POLICE = /(?:^|[\s;{])font(-family)?\s*:\s*([^;}]*)/i;
const JETON_DE_POLICE = "var\\(--font-[a-z0-9-]+\\)";
const SANS_POLICE = /^(?:inherit|unset|initial|revert)$/i;
const FORCE = /!\s*important/i;

/** Une adresse n'est pas une couleur : url(#fade), url(tan.png). */
const sansAdresse = (ligne) => ligne.replace(/\burl\([^)]*\)/gi, " ");
/**
 * Le nom d'une variable n'est pas une couleur (--plate-gold), mais sa valeur de repli en est
 * une : de var(--ink, red) on garde « var(, red) ».
 */
const sansNomDeVariable = (ligne) => ligne.replace(/var\(\s*--[a-z0-9_-]+/gi, "var(");

/** Une couleur écrite où que ce soit sur la ligne : valeur, repli, dégradé, suite d'une valeur. */
function aUneCouleur(ligne) {
  const nue = sansNomDeVariable(sansAdresse(ligne));
  return COULEUR_ECRITE.test(nue) || COULEUR_NOMMEE.test(nue);
}

/**
 * Une police écrite en dur. « font-family » vaut exactement un jeton ; le raccourci « font »
 * finit par un jeton. Une police de secours s'écrit dans le jeton, pas à côté.
 */
function aUnePoliceEnDur(ligne) {
  const trouve = POLICE.exec(ligne);
  if (trouve === null) return false;
  const valeur = trouve[2].trim();
  if (SANS_POLICE.test(valeur)) return false;
  const attendu = trouve[1] === undefined ? `${JETON_DE_POLICE}$` : `^${JETON_DE_POLICE}$`;
  return !new RegExp(attendu, "i").test(valeur);
}

function ecartsDUneLigne(chemin, ligne, numero) {
  const ou = { fichier: chemin, ligne: numero };
  const extrait = ligne.trim().slice(0, 60);
  const ecarts = [];
  // La seule feuille qui a droit à `!important` : celle qui coupe toutes les animations.
  if (FORCE.test(ligne) && !chemin.endsWith("/theme/motion.css")) {
    ecarts.push({ ...ou, regle: "F-09/important", message: "`!important`" });
  }
  // Les jetons sont le seul endroit où une couleur ou une police s'écrit. Et une ligne qui
  // ouvre un bloc est un sélecteur : « #face { » nomme un élément, pas une couleur.
  if (chemin.endsWith("/theme/tokens.css") || /\{\s*$/.test(ligne)) return ecarts;
  if (aUneCouleur(ligne)) {
    const message = `couleur écrite en dur : ${extrait}`;
    ecarts.push({ ...ou, regle: "F-08/couleur", detail: extrait, message });
  }
  if (aUnePoliceEnDur(ligne)) {
    const message = `police écrite en dur : ${extrait}`;
    ecarts.push({ ...ou, regle: "F-08/police", detail: extrait, message });
  }
  return ecarts;
}

/** F-08 : les jetons de design, et rien d'autre. F-09 : des feuilles de style rangées. */
function feuillesDeStyle(fichiers) {
  const ecarts = [];
  for (const { chemin, texte } of fichiers.filter((f) => FEUILLE.test(f.chemin))) {
    const lignes = sansCommentaires(texte).split("\n");
    const pleines = lignes.filter((ligne) => ligne.trim() !== "").length;
    if (pleines > PLAFOND) {
      ecarts.push({
        regle: "F-09/taille",
        fichier: chemin,
        ligne: 1,
        poids: pleines - PLAFOND,
        message: `lignes de la feuille de style : ${String(pleines)}, plafond ${String(PLAFOND)}`,
      });
    }
    lignes.forEach((ligne, index) => {
      ecarts.push(...ecartsDUneLigne(chemin, ligne, index + 1));
    });
  }
  return ecarts;
}

module.exports = { feuillesDeStyle };
