/**
 * Lot P3-f (analyse 6.3) : chaque test part en français. La langue est un
 * état global de la page (i18n/langue.ts) : sans cette remise à zéro, un
 * test en anglais déteindrait sur les suivants. La page porte lang="fr",
 * comme le pose le frontend de HA pour un profil en français (le chargeur
 * de la carte et sa configuration la lisent).
 */
import { afterEach, beforeEach } from "vitest";
import { reinitialiserLangue } from "../../src/i18n/langue.ts";

// Dès l'import des modules du test (le chargeur enregistre la carte à l'import).
document.documentElement.lang = "fr";

beforeEach(() => {
  document.documentElement.lang = "fr";
  reinitialiserLangue();
});

afterEach(() => {
  reinitialiserLangue();
  document.documentElement.lang = "fr";
});
