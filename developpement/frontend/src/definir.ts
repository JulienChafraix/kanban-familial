/**
 * Définit un élément personnalisé une seule fois.
 *
 * HA peut réimporter le module après une mise à jour du panneau, et la future
 * carte Lovelace partagera le préfixe kf- : une seconde définition lèverait
 * NotSupportedError.
 */
export function definir(nom: string, classe: CustomElementConstructor): void {
  if (!customElements.get(nom)) {
    customElements.define(nom, classe);
  }
}
