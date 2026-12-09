import { LitElement } from "lit";
import { ecouterLangue } from "../i18n/langue.ts";

/**
 * Élément Lit sans racine d'ombre propre : il rend dans la racine d'ombre du
 * panneau, dont il reçoit les styles (theme.ts). Les zones de dépôt et les
 * cartes sont ainsi dans une seule racine, ce qui simplifie le
 * glisser-déposer (rectangles) et les tests.
 *
 * P3-f : il se redessine quand la langue change (analyse 3.2), même s'il
 * ne reçoit pas de nouvelles propriétés.
 */
export class ElementLeger extends LitElement {
  private _arreterLangue: (() => void) | undefined;

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._arreterLangue ??= ecouterLangue(() => this.requestUpdate());
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._arreterLangue?.();
    this._arreterLangue = undefined;
  }
}
