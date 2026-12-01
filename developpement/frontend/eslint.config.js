// Configuration ESLint à plat : JavaScript, TypeScript et règles Lit.
import js from "@eslint/js";
import lit from "eslint-plugin-lit";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  // coverage/ : rapport de npm run test:couverture (lot P4).
  { ignores: ["node_modules/", "dist/", "captures/", "coverage/"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  lit.configs["flat/recommended"],
  {
    languageOptions: {
      globals: { ...globals.browser },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // Aucune insertion de HTML brut dans le panneau (analyse, 4.10).
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[property.name='innerHTML']",
          message: "innerHTML est interdit : Lit échappe le texte.",
        },
        {
          selector: "MemberExpression[property.name='outerHTML']",
          message: "outerHTML est interdit.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "lit/directives/unsafe-html.js",
              message: "unsafeHTML est interdit dans le panneau.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["vite.config.ts", "vite.chargeur.config.ts", "eslint.config.js"],
    languageOptions: { globals: { ...globals.node } },
  },
);
