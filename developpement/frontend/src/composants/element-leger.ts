import { LitElement } from "lit";

/**
 * Élément Lit sans racine d'ombre propre : il rend dans la racine d'ombre du
 * panneau, dont il reçoit les styles (theme.ts). Les zones de dépôt et les
 * cartes sont ainsi dans une seule racine, ce qui simplifie le
 * glisser-déposer (rectangles) et les tests.
 */
export class ElementLeger extends LitElement {
  protected override createRenderRoot(): HTMLElement {
    return this;
  }
}
