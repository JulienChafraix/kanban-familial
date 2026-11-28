/**
 * Calcul de `ordre` au dépôt (analyse, 4.7, étape 2).
 *
 * @param voisins ordres des cartes visibles de la zone cible, triées, sans la
 *   carte déplacée.
 * @param index position de dépôt parmi ces voisins (0 = en tête).
 * @returns l'ordre à envoyer, ou undefined (zone vide : le serveur met le
 *   ticket en fin de colonne).
 */
export function calculerOrdre(voisins: readonly number[], index: number): number | undefined {
  if (voisins.length === 0) return undefined;
  const i = Math.max(0, Math.min(index, voisins.length));
  if (i === 0) return voisins[0] - 1;
  if (i === voisins.length) return voisins[voisins.length - 1] + 1;
  // Entre deux voisins ; en cas d'égalité, le départage par cree_le puis id
  // garde un affichage stable (R9).
  return (voisins[i - 1] + voisins[i]) / 2;
}
