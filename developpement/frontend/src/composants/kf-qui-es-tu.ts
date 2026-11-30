import { html } from "lit";
import { definir } from "../definir.ts";
import type { EtatTableau } from "../etat/tableau.ts";
import { nombreTaches } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";

/** Sélecteur « Qui es-tu ? » de l'écran partagé, sans l'habillage enfants (P3-b). */
export class KfQuiEsTu extends ElementLeger {
  static override properties = {
    etat: { attribute: false },
  };

  declare etat: EtatTableau;
  surChoisir: (membreId: string) => void = () => undefined;

  override render() {
    const enfants = [...this.etat.membres.values()].filter((m) => m.role === "enfant" && !m.archive);
    if (enfants.length === 0) {
      return html`<div class="bandeau alerte" role="status">${textes.ecran.aucunEnfant}</div>`;
    }
    return html`<section class="qui-es-tu" aria-labelledby="kf-titre-qui">
      <h1 id="kf-titre-qui">${textes.ecran.quiEsTu}</h1>
      <div class="enfants">
        ${enfants.map(
          (m) => html`<button type="button" class="bouton-enfant" data-membre=${m.id} @click=${() => this.surChoisir(m.id)}>
            <kf-avatar .membre=${m} .taille=${128}></kf-avatar>
            <span class="prenom">${m.prenom}</span>
            <span class="taches">${textes.ecran.taches(nombreTaches(this.etat, m.id))}</span>
          </button>`,
        )}
      </div>
      <span class="note-ecran">${textes.ecran.note}</span>
    </section>`;
  }
}

definir("kf-qui-es-tu", KfQuiEsTu);
