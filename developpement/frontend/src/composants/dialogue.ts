/**
 * Ouverture des <dialog> natifs. jsdom ne gère pas showModal() : repli par
 * l'attribut open (analyse, 4.9).
 */
export function ouvrirDialogue(dialogue: HTMLDialogElement | null): void {
  if (!dialogue || dialogue.open) return;
  if (typeof dialogue.showModal === "function") {
    try {
      dialogue.showModal();
      return;
    } catch {
      // repli ci-dessous
    }
  }
  dialogue.setAttribute("open", "");
}

/** Vrai si le clic a eu lieu sur le fond, hors du contenu du dialogue. */
export function clicHorsDialogue(e: MouseEvent): boolean {
  return e.target instanceof HTMLDialogElement;
}
