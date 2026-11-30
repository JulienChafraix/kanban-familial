/**
 * Navigation à la manière du frontend de HA (src/common/navigate.ts) :
 * history.pushState, puis l'événement location-changed sur window, que le
 * frontend écoute pour changer de page sans recharger (lot P3-c, 3.12).
 */

/** Chemin du panneau Kanban. */
export const CHEMIN_PANNEAU = "/kanban-familial";

/** Chemin qui ouvre la fiche d'un ticket dans le panneau (l'aperçu pour qui ne peut pas éditer). */
export function cheminModifier(ticketId: string): string {
  return `${CHEMIN_PANNEAU}/ticket/${encodeURIComponent(ticketId)}/modifier`;
}

/** Va au chemin donné dans HA. */
export function naviguer(chemin: string, options: { remplacer?: boolean } = {}): void {
  const remplacer = options.remplacer ?? false;
  try {
    if (remplacer) history.replaceState(history.state, "", chemin);
    else history.pushState(null, "", chemin);
  } catch {
    // Page isolée (démonstration) : seul l'événement compte.
  }
  window.dispatchEvent(
    new CustomEvent("location-changed", { detail: { replace: remplacer }, bubbles: true, composed: true }),
  );
}
