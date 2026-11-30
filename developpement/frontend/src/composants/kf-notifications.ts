import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import { ElementLeger } from "./element-leger.ts";

export interface Notification {
  id: number;
  titre: string;
  texte: string;
  /**
   * P3-b : message doux du mode enfants (limite d'en-cours) : fond jaune
   * pâle, jauge pleine, sans rouge ni mot « erreur ».
   */
  doux?: boolean;
}

const JAUGE_PLEINE = html`<span class="jauge-douce" aria-hidden="true"><span></span><span></span><span></span></span>`;

/** Durée d'affichage d'un message. */
export const DUREE_NOTIFICATION_MS = 8000;

/** Messages (refus, erreurs) : région aria-live, bouton Fermer. */
export class KfNotifications extends ElementLeger {
  static override properties = {
    notifications: { attribute: false },
  };

  declare notifications: Notification[];
  surFermer: (id: number) => void = () => undefined;

  constructor() {
    super();
    this.notifications = [];
  }

  override render() {
    return html`<div class="notifications" role="alert" aria-live="assertive" aria-label=${textes.notifications.region}>
      ${repeat(
        this.notifications,
        (n) => n.id,
        (n) => html`<div class="notification ${n.doux ? "douce" : ""}">
          ${n.doux ? JAUGE_PLEINE : nothing}
          <span class="texte">${n.titre ? html`<strong>${n.titre}</strong>` : nothing}<span>${n.texte}</span></span>
          <button
            type="button"
            class="bouton-icone"
            aria-label=${textes.notifications.fermer}
            @click=${() => this.surFermer(n.id)}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
            </svg>
          </button>
        </div>`,
      )}
    </div>`;
  }
}

definir("kf-notifications", KfNotifications);
