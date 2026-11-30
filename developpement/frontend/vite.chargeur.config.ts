// Seconde passe de construction (lot P3-c) : le chargeur léger de la carte
// Lovelace, kanban-familial-carte.js, à côté du bundle du panneau. Il est
// importé sur chaque page de HA : un seul fichier, minifié, sans Lit ni
// source map ; il importe le bundle à la demande (import() dynamique).
import { defineConfig } from "vite";

export default defineConfig({
  publicDir: false,
  build: {
    outDir: "../custom_components/kanban_familial/frontend",
    // Le dossier contient le bundle du panneau (première passe) et les licences.
    emptyOutDir: false,
    target: "es2022",
    sourcemap: false,
    reportCompressedSize: false,
    lib: {
      entry: "src/carte/chargeur.ts",
      formats: ["es"],
      fileName: () => "kanban-familial-carte.js",
    },
    rolldownOptions: {
      output: {
        codeSplitting: false,
        minify: true,
      },
    },
    minify: true,
  },
});
