/**
 * Les libellés dans la langue courante (lot P3-f, analyse 3.2).
 *
 * `textes` est une liaison vivante : quand la langue change, ce module la
 * réaffecte et chaque `import { textes }` voit le nouveau dictionnaire
 * (sémantique des modules ES). Un composant lit donc toujours `textes.…`
 * au rendu, jamais dans une constante du module.
 */
import { dictionnaireCourant, ecouterLangue } from "./i18n/langue.ts";
import type { Textes } from "./textes/types.ts";

export type { Textes } from "./textes/types.ts";

// Réaffectée par l'écouteur ci-dessous.
export let textes: Textes = dictionnaireCourant();

ecouterLangue(() => {
  textes = dictionnaireCourant();
});
