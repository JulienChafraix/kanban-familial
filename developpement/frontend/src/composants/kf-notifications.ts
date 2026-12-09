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
  /**
   * P3-e : message d'information (fond sombre de la maquette ModelesMobile),
   * annoncé poliment dans une région à part de celle des erreurs.
   */
  info?: boolean;
  /** P3-e : bouton d'action (« Annuler ») ; P3-f : libellé relu à chaque rendu s'il est une fonction. */
  action?: { libelle: string | (() => string); faire: () => void };
  /** P3-f : titre et texte recalculés à chaque rendu (la langue peut changer). */
  recalculer?: () => { titre: string; texte: string };
}

/** P3-f : titre et texte affichés, dans la langue courante si le message sait se recalculer. */
function contenu(n: Notification): { titre: string; texte: string } {
  return n.recalculer?.() ?? n;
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

  /** P3-e : minuterie suspendue tant que le pointeur ou le focus est dans le message. */
  surSuspendre: (id: number) => void = () => undefined;
  surReprendre: (id: number) => void = () => undefined;

  private _fermerBouton(n: Notification) {
    return html`<button
      type="button"
      class="bouton-icone"
      aria-label=${textes.notifications.fermer}
      @click=${() => this.surFermer(n.id)}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
      </svg>
    </button>`;
  }

  private _texte(n: Notification) {
    const { titre, texte } = contenu(n);
    return html`<span class="texte">${titre ? html`<strong>${titre}</strong>` : nothing}<span>${texte}</span></span>`;
  }

  private _info(n: Notification) {
    return html`<div
      class="notification info"
      data-notification=${n.id}
      @pointerenter=${() => this.surSuspendre(n.id)}
      @pointerleave=${() => this.surReprendre(n.id)}
      @focusin=${() => this.surSuspendre(n.id)}
      @focusout=${(e: FocusEvent) => {
        const vers = e.relatedTarget as Node | null;
        if (!vers || !(e.currentTarget as HTMLElement).contains(vers)) this.surReprendre(n.id);
      }}
    >
      ${this._texte(n)}
      ${n.action
        ? html`<button
            type="button"
            class="action-notification"
            @click=${() => {
              const action = n.action;
              this.surFermer(n.id);
              action?.faire();
            }}
          >
            ${typeof n.action.libelle === "function" ? n.action.libelle() : n.action.libelle}
          </button>`
        : this._fermerBouton(n)}
    </div>`;
  }

  override render() {
    const erreurs = this.notifications.filter((n) => !n.info);
    const infos = this.notifications.filter((n) => n.info);
    return html`<div class="notifications" role="alert" aria-live="assertive" aria-label=${textes.notifications.region}>
        ${repeat(
          erreurs,
          (n) => n.id,
          (n) => html`<div class="notification ${n.doux ? "douce" : ""}">
            ${n.doux ? JAUGE_PLEINE : nothing}
            ${this._texte(n)} ${this._fermerBouton(n)}
          </div>`,
        )}
      </div>
      <div class="notifications-info" role="status" aria-live="polite" aria-label=${textes.notifications.regionInfo}>
        ${repeat(
          infos,
          (n) => n.id,
          (n) => this._info(n),
        )}
      </div>`;
  }
}

definir("kf-notifications", KfNotifications);
