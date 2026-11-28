/// <reference types="vitest/config" />
// Une seule configuration pour la construction du bundle (mode bibliothèque),
// les tests (Vitest, jsdom) et le serveur de la page de démonstration.
import { defineConfig } from "vite";

export default defineConfig({
  // Aucun dossier public copié dans le bundle.
  publicDir: false,
  build: {
    // Le bundle est commité dans l'intégration (installable telle quelle).
    // Chemins relatifs au dossier frontend/ (les scripts npm y sont lancés).
    outDir: "../custom_components/kanban_familial/frontend",
    // Le dossier contient aussi LICENCES-TIERS.txt, écrit à la main.
    emptyOutDir: false,
    target: "es2022",
    sourcemap: false,
    // Pas de rapport de taille compressée : sortie plus courte et identique.
    reportCompressedSize: false,
    lib: {
      entry: "src/kanban-familial-panel.ts",
      formats: ["es"],
      fileName: () => "kanban-familial-panel.js",
    },
    rolldownOptions: {
      output: {
        // Un seul fichier, sans morceau séparé ni import externe.
        codeSplitting: false,
        minify: true,
      },
    },
    minify: true,
  },
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    open: false,
  },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.ts"],
    restoreMocks: true,
  },
});
