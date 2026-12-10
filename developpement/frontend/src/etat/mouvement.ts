/** Préférence « réduire les animations » du système (faux si inconnue). */
export function mouvementReduit(): boolean {
  try {
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}
