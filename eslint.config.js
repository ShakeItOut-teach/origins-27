// Règles de lint du dépôt. Zéro avertissement toléré (voir le script "lint").
// Ce fichier fait partie de la barrière du livre de règles (docs/regles) : le modifier demande
// un ADR. Les écarts d'avant les règles sont comptés dans eslint-suppressions.json, qui ne peut
// que diminuer.
import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const INTERDIT_DANS_CORE =
  "Interdit dans le moteur : il doit rester pur et déterministe. Passe le temps et la graine en paramètre (voir packages/core/CLAUDE.md).";

const HEURE_INJECTEE =
  "L'heure vient de l'horloge passée en paramètre, jamais de l'appareil (règles F-18 et B-19).";
const HASARD_INJECTE =
  "Le hasard vient d'une graine passée en paramètre ; dans l'interface, il ne sert qu'au décor, dans src/cell et src/sound (règles F-18 et B-19).";

/** Ni horloge de l'appareil ni hasard non semé : ce qui se calcule doit pouvoir se rejouer. */
const SANS_HORLOGE_NI_HASARD = [
  { object: "Date", property: "now", message: HEURE_INJECTEE },
  { object: "Math", property: "random", message: HASARD_INJECTE },
];
const DATE_DE_L_APPAREIL = {
  selector: "NewExpression[callee.name='Date'][arguments.length=0]",
  message: HEURE_INJECTEE,
};

const NON_CLIQUABLE =
  "div|span|p|li|ul|ol|section|article|header|footer|main|aside|figure|img|svg|g|path|circle|rect|label|h1|h2|h3|h4|strong|em|i|b";
// Tout ce qui, dans un style en ligne, relève d'un jeton : couleur, police, espacement, ombre.
const STYLE_A_JETON =
  "/color|background|font|margin|padding|gap|shadow|fill|stroke|lineHeight|border/i";

const LANCE_UN_TEST = "/^(it|test|describe|bench|suite)$/";
const SAUTE_OU_REJOUE = "/^(skip|only|todo|fails|retry|repeats)$/";
const OPTION_INTERDITE =
  "C-02 : un test ne se saute pas et ne se rejoue pas. S'il est instable, c'est un bug : on le répare ou on le supprime.";
/** `it("…", { skip: true }, …)`, `it.concurrent("…", { retry: 2 }, …)`, clé entre guillemets comprise. */
const OPTIONS_DE_TEST_INTERDITES = ["callee.name", "callee.object.name"].flatMap((appelant) =>
  ["key.name", "key.value"].map((cle) => ({
    selector: `CallExpression[${appelant}=${LANCE_UN_TEST}] > ObjectExpression > Property[${cle}=${SAUTE_OU_REJOUE}]`,
    message: OPTION_INTERDITE,
  })),
);

/** Ce qu'un écran ne fait jamais (cahier F du livre de règles). */
const INTERDITS_A_L_ECRAN = [
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message: "F-20 : aucun HTML injecté. Un texte s'affiche comme du texte.",
  },
  {
    selector: `JSXOpeningElement[name.name=/^(${NON_CLIQUABLE})$/] > JSXAttribute[name.name=/^on(Click|DoubleClick|KeyDown|KeyUp|KeyPress|MouseDown|MouseUp|PointerDown|PointerUp|TouchStart|TouchEnd)$/]`,
    message: "F-11 : ce qui se clique est un <button> ou un lien, jamais un élément sans rôle.",
  },
  {
    selector:
      "JSXOpeningElement:has(JSXAttribute[name.name='target'][value.value='_blank']):not(:has(JSXAttribute[name.name='rel']))",
    message: 'F-20 : un lien vers l\'extérieur porte rel="noopener noreferrer".',
  },
  {
    selector: "JSXOpeningElement[name.name='img']:not(:has(JSXAttribute[name.name='alt']))",
    message: "F-11 : une image a toujours un attribut alt (vide si elle est décorative).",
  },
  {
    selector: `JSXAttribute[name.name='style'] Property[key.name=${STYLE_A_JETON}], JSXAttribute[name.name='style'] Property[key.value=${STYLE_A_JETON}]`,
    message:
      "F-08 : couleurs, polices et espacements viennent des jetons de design. Un style en ligne ne porte qu'une valeur calculée (position, proportion, variable CSS).",
  },
];

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/*.cjs",
      "*.config.js",
      "*.config.ts",
      "supabase/**",
      // L'enveloppe des magasins : projets natifs et copies du jeu construit (ADR 0078).
      "mobile/**",
      // Fichiers servis tels quels (icônes, programme de mise en réserve) : ni TypeScript ni build.
      "packages/client/public/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    // C-02 : une règle ne se désactive pas dans un fichier. Un commentaire qui essaie est refusé.
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" },
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "no-console": "error",
      eqeqeq: ["error", "always"],
    },
  },
  {
    files: ["packages/core/src/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        ...[
          "Date",
          "performance",
          "fetch",
          "setTimeout",
          "setInterval",
          "window",
          "document",
          "process",
          "crypto",
          "localStorage",
        ].map((name) => ({ name, message: INTERDIT_DANS_CORE })),
      ],
      "no-restricted-properties": [
        "error",
        { object: "Math", property: "random", message: INTERDIT_DANS_CORE },
      ],
    },
  },
  {
    // B-19, B-26 : le serveur, les données et les robots reçoivent l'heure et la graine.
    files: ["packages/{server,data,bots}/src/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-properties": ["error", ...SANS_HORLOGE_NI_HASARD],
      "no-restricted-syntax": ["error", DATE_DE_L_APPAREIL],
    },
  },
  {
    // F-16, F-17 : les hooks dans les règles, leurs dépendances exactes.
    files: ["packages/client/src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
  {
    // Cahier F, pour TOUT le client, où que soit rangé le fichier : les interdits d'écran, et
    // l'heure et le hasard injectés (F-18).
    files: ["packages/client/src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-properties": ["error", ...SANS_HORLOGE_NI_HASARD],
      "no-restricted-syntax": ["error", DATE_DE_L_APPAREIL, ...INTERDITS_A_L_ECRAN],
    },
  },
  {
    // Deux exceptions, et deux seulement. Le dessin (src/cell) a droit au hasard, pour le
    // décor. main.tsx assemble l'application : c'est lui qui lit l'horloge de l'appareil et la
    // passe aux autres. Les interdits d'écran, eux, valent partout.
    files: ["packages/client/src/cell/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-properties": ["error", SANS_HORLOGE_NI_HASARD[0]],
    },
  },
  {
    files: ["packages/client/src/main.tsx"],
    rules: {
      "no-restricted-properties": ["error", SANS_HORLOGE_NI_HASARD[1]],
      "no-restricted-syntax": ["error", ...INTERDITS_A_L_ECRAN],
    },
  },
  {
    // C-02, C-12 : un test ne se saute pas et ne se rejoue pas par une option.
    files: ["**/*.test.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...OPTIONS_DE_TEST_INTERDITES] },
  },
);
