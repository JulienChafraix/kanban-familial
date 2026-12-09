import { html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import type { Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import { AVATARS_KAWAII, avatarKawaii, libelleAvatar, urlAvatarKawaii } from "../donnees/avatars.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";

/** Avatar choisi : l'image ou l'icône (avatar), et l'avatar kawaii (P3-b). */
export interface ChoixAvatar {
  avatar: string | null;
  avatar_kawaii: string | null;
}

/**
 * Choix de l'avatar d'un membre (P3-b, analyse 3.8.1 et 3.10) : un seul
 * radiogroup, « Initiales », « Avatar actuel » s'il existe, puis les douze
 * avatars kawaii, sur un cercle de la couleur du membre.
 *
 * - Initiales : avatar et avatar_kawaii à null ;
 * - Avatar actuel : l'avatar d'origine, avatar_kawaii à null ;
 * - un avatar kawaii : avatar_kawaii = son identifiant (avatar gardé, en repli).
 */
export class KfChoixAvatar extends ElementLeger {
  static override properties = {
    apercu: { attribute: false },
    actuel: { attribute: false },
    valeur: { attribute: false },
    etiquette: { type: String },
  };

  /** Membre affiché (prénom et couleur du formulaire). */
  declare apercu: Membre;
  /** Avatar image ou icône du membre enregistré (null : aucun). */
  declare actuel: string | null;
  declare valeur: ChoixAvatar;
  /** Identifiant de l'étiquette du groupe (aria-labelledby). */
  declare etiquette: string;
  surChoisir: (choix: ChoixAvatar) => void = () => undefined;

  constructor() {
    super();
    this.actuel = null;
    this.valeur = { avatar: null, avatar_kawaii: null };
    this.etiquette = "";
  }

  override render() {
    const t = textes.parametres.membres;
    const { avatar } = this.valeur;
    // Un identifiant inconnu du catalogue ne coche aucun avatar kawaii.
    const kawaii = avatarKawaii(this.valeur.avatar_kawaii)?.id ?? null;
    const couleur = couleurSure(this.apercu.couleur);
    const sans = { ...this.apercu, avatar: null, avatar_kawaii: null };
    return html`<div class="choix-avatar" role="radiogroup" aria-labelledby=${this.etiquette || nothing}>
        <button
          type="button"
          role="radio"
          class="avatar-choix"
          data-choix="initiales"
          aria-checked=${!kawaii && avatar === null ? "true" : "false"}
          @click=${() => this.surChoisir({ avatar: null, avatar_kawaii: null })}
        >
          <kf-avatar .membre=${sans} .taille=${40}></kf-avatar>${t.initiales}
        </button>
        ${this.actuel
          ? html`<button
              type="button"
              role="radio"
              class="avatar-choix"
              data-choix="actuel"
              aria-checked=${!kawaii && avatar === this.actuel ? "true" : "false"}
              @click=${() => this.surChoisir({ avatar: this.actuel, avatar_kawaii: null })}
            >
              <kf-avatar .membre=${{ ...sans, avatar: this.actuel }} .taille=${40}></kf-avatar>${t.avatarActuel}
            </button>`
          : nothing}
        <div class="grille-kawaii">
        ${AVATARS_KAWAII.map((a) => {
          const coche = kawaii === a.id;
          return html`<button
            type="button"
            role="radio"
            class="kawaii-choix"
            data-kawaii=${a.id}
            aria-checked=${coche ? "true" : "false"}
            aria-label=${libelleAvatar(a)}
            title=${libelleAvatar(a)}
            style=${styleMap({
              background: `color-mix(in srgb, ${couleur} 22%, var(--kf-surface))`,
              boxShadow: coche ? `0 0 0 3px ${couleur}` : "none",
            })}
            @click=${() => this.surChoisir({ avatar, avatar_kawaii: a.id })}
          >
            <img src=${urlAvatarKawaii(a.id) ?? ""} alt="" />
            ${coche
              ? html`<span class="coche-kawaii" aria-hidden="true" style=${styleMap({ background: couleur })}>✓</span>`
              : nothing}
          </button>`;
        })}
        </div>
      </div>
      <span class="aide">${t.kawaiiAide}</span>`;
  }
}

definir("kf-choix-avatar", KfChoixAvatar);
