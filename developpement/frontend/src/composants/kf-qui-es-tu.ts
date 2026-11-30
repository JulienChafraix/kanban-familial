import { html, nothing } from "lit";
import type { Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { EtatTableau } from "../etat/tableau.ts";
import { nombreTaches } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";

/**
 * Sélecteur « Qui es-tu ? » de l'écran partagé.
 *
 * P3-b : habillé en mode enfants (grands avatars, 200 px sur la tablette) ;
 * variante compacte dans le tableau des enfants (radiogroup d'avatars de
 * 92 px) : toucher un autre avatar change d'enfant ; on revient au
 * sélecteur par « Ce n'est pas moi » (E3).
 */
export class KfQuiEsTu extends ElementLeger {
  static override properties = {
    etat: { attribute: false },
    enfants: { type: Boolean },
    compact: { type: Boolean },
    etroit: { type: Boolean },
    choisi: { attribute: false },
    minutesRetour: { type: Number },
    tickets: { attribute: false },
  };

  declare etat: EtatTableau;
  /** Habillage du mode enfants. */
  declare enfants: boolean;
  /** Variante compacte (enfant déjà choisi). */
  declare compact: boolean;
  declare etroit: boolean;
  /** Enfant choisi (variante compacte). */
  declare choisi: string | null;
  /** P3-c : délai du retour à « personne », en minutes (aide de la variante compacte). */
  declare minutesRetour: number;
  /** P3-c : tickets comptés sous chaque avatar (la carte : ses projets) ; null : tous ceux de l'état. */
  declare tickets: readonly Ticket[] | null;
  surChoisir: (membreId: string) => void = () => undefined;

  constructor() {
    super();
    this.enfants = false;
    this.compact = false;
    this.etroit = false;
    this.choisi = null;
    this.minutesRetour = 2;
    this.tickets = null;
  }

  private _compact() {
    const enfants = [...this.etat.membres.values()].filter((m) => m.role === "enfant" && !m.archive);
    const choisi = this.choisi ? this.etat.membres.get(this.choisi) : undefined;
    return html`<section class="qui-compact" aria-labelledby="kf-titre-qui-compact">
      <h2 id="kf-titre-qui-compact">${textes.ecran.quiEsTu}</h2>
      <div class="rangee-qui" role="radiogroup" aria-labelledby="kf-titre-qui-compact">
        ${enfants.map(
          (m) => html`<button
            type="button"
            role="radio"
            class="enfant-compact"
            data-membre=${m.id}
            aria-checked=${m.id === this.choisi ? "true" : "false"}
            @click=${() => {
              if (m.id !== this.choisi) this.surChoisir(m.id);
            }}
          >
            <kf-avatar .membre=${m} .taille=${this.etroit ? 60 : 92}></kf-avatar>
            <span class="prenom">${m.prenom}</span>
          </button>`,
        )}
        ${choisi && !this.etroit
          ? html`<span class="aide-qui">${textes.enfants.quiEsTuAide(choisi.prenom, this.minutesRetour)}</span>`
          : nothing}
      </div>
    </section>`;
  }

  override render() {
    if (this.compact) return this._compact();
    const enfants = [...this.etat.membres.values()].filter((m) => m.role === "enfant" && !m.archive);
    if (enfants.length === 0) {
      return html`<div class="bandeau alerte" role="status">${textes.ecran.aucunEnfant}</div>`;
    }
    const taille = this.enfants ? (this.etroit ? 140 : 200) : 128;
    return html`<section class="qui-es-tu ${this.enfants ? "habille" : ""}" aria-labelledby="kf-titre-qui">
      <h1 id="kf-titre-qui">${textes.ecran.quiEsTu}</h1>
      <div class="enfants">
        ${enfants.map(
          (m) => html`<button type="button" class="bouton-enfant" data-membre=${m.id} @click=${() => this.surChoisir(m.id)}>
            <kf-avatar .membre=${m} .taille=${taille}></kf-avatar>
            <span class="prenom">${m.prenom}</span>
            <span class="taches">${textes.ecran.taches(nombreTaches(this.etat, m.id, this.tickets ?? undefined))}</span>
          </button>`,
        )}
      </div>
      <span class="note-ecran">${textes.ecran.note}</span>
    </section>`;
  }
}

definir("kf-qui-es-tu", KfQuiEsTu);
