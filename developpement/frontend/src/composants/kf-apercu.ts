import { html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import type { ApercuRecurrence, Ticket } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import {
  peutEcarter,
  peutPrendre,
  peutRendre,
  peutValider,
  statutsAutorises,
} from "../etat/droits.ts";
import {
  estEnRetard,
  formaterDateCourte,
  formaterEcheance,
  formaterHorodatageLong,
  relanceEchue,
} from "../etat/temps.ts";
import { typePicto } from "../etat/picto.ts";
import { prochaineDeCarte } from "../etat/recurrence.ts";
import { textes } from "../textes.ts";
import { COULEURS_COLONNES, couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { clicHorsDialogue, ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";
import "./kf-icone.ts";
import "./kf-markdown.ts";
import { ICONE_REPETER } from "./kf-repeter.ts";

/** Aperçu en lecture d'un ticket (analyse, 4.10) : rien n'y est modifiable. */
export class KfApercu extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    ticket: { attribute: false },
    _regle: { state: true },
  };

  declare ctx: Contexte;
  declare ticket: Ticket;
  /** P3-a : prochaines cartes de la règle de ce ticket (lues à l'ouverture). */
  declare _regle: ApercuRecurrence | null;
  surFermer: () => void = () => undefined;
  /** P3-a : recurrence/apercu d'une règle (lecture, ouverte à tous). */
  lireRegle: ((id: string) => Promise<ApercuRecurrence>) | null = null;
  /**
   * P3-c : lien « Modifier dans le Kanban » (carte murale, acteur qui peut
   * éditer) : chemin du panneau, ou null (pas de lien, comme dans le panneau).
   */
  lienEdition: string | null = null;
  /** P3-c : navigation vers lienEdition (la carte suit la navigation de HA). */
  surLienEdition: (chemin: string) => void = () => undefined;

  constructor() {
    super();
    this._regle = null;
  }

  protected override firstUpdated(): void {
    ouvrirDialogue(this.querySelector("dialog"));
    this.querySelector<HTMLButtonElement>("button.fermer")?.focus();
    void this._lireRegle();
  }

  private async _lireRegle(): Promise<void> {
    const id = this.ticket.recurrence_id;
    if (!id || !this.lireRegle || !this.ctx.etat.recurrences.has(id)) return;
    try {
      const apercu = await this.lireRegle(id);
      if (this.isConnected) this._regle = apercu;
    } catch {
      // La ligne s'affiche sans « Prochaine ».
    }
  }

  /**
   * P3-a : « Ticket récurrent · carte n° 15 · Prochaine : jeu. 3 déc., Enfant 2 »
   * (ou « Répétition arrêtée », « Dernière fois »). Une lecture : l'aperçu
   * d'un enfant la montre aussi.
   */
  private _ligneRecurrence() {
    const t = this.ticket;
    const regle = t.recurrence_id ? this.ctx.etat.recurrences.get(t.recurrence_id) : undefined;
    if (!regle) return nothing;
    const r = textes.recurrence;
    const parties: string[] = [r.ticketRecurrent];
    if (t.occurrence) parties.push(r.carteNumeroCourt(t.occurrence));
    const apercu = this._regle;
    // « Prochaine » et « Dernière fois » ne valent que pour la carte ouverte
    // (P3-d : ou pour la dernière carte d'une règle qui attend sa carte).
    const ouverte = apercu?.carte_ouverte === t.id;
    const prochaine = prochaineDeCarte(regle, t, apercu, this.ctx.etat);
    if (!regle.active) {
      parties.push(regle.terminee_le ? r.terminee : r.arretee);
    } else if (prochaine) {
      parties.push(prochaine);
    } else if (ouverte && apercu?.terminee) {
      parties.push(r.derniereFois);
    }
    return html`<p class="ligne-recurrence">${ICONE_REPETER}<span>${parties.join(" · ")}</span></p>`;
  }

  private _fermer = (e?: Event): void => {
    e?.preventDefault();
    this.surFermer();
  };

  private _actions() {
    const { etat, acteur, actif, enEnvoi } = this.ctx;
    const t = this.ticket;
    if (!actif) return nothing;
    const desactive = enEnvoi.has(t.id);
    const vers = statutsAutorises(acteur, t, etat, STATUTS);
    const ecran = acteur.ecranPartage;
    const boutons = [];
    if (peutPrendre(acteur, t, etat)) {
      boutons.push(html`<button
        type="button"
        class="bouton primaire"
        ?disabled=${desactive}
        @click=${() => this.ctx.action({ type: "prendre", ticketId: t.id })}
      >
        ${ecran ? textes.actions.prendreEcran : textes.actions.prendre}
      </button>`);
    }
    if (peutRendre(acteur, t)) {
      boutons.push(html`<button
        type="button"
        class="bouton"
        ?disabled=${desactive}
        @click=${() => this.ctx.action({ type: "rendre", ticketId: t.id })}
      >
        ${ecran ? textes.actions.rendreEcran : textes.actions.rendre}
      </button>`);
    }
    if (peutValider(acteur, t)) {
      boutons.push(html`<button
        type="button"
        class="bouton succes"
        ?disabled=${desactive}
        @click=${() => this.ctx.action({ type: "valider", ticketId: t.id })}
      >
        ${textes.actions.valider}
      </button>`);
    }
    if (peutEcarter(acteur, t)) {
      boutons.push(html`<button
        type="button"
        class="bouton"
        ?disabled=${desactive}
        @click=${() => this.ctx.action({ type: "ecarter", ticketId: t.id })}
      >
        ${textes.actions.ecarter}
      </button>`);
    }
    return html`${vers.length
        ? html`<div role="group" aria-label=${textes.actions.deplacerVers} class="deplacer-vers">
            <span class="etiquette-filtre">${textes.actions.deplacerVers}</span>
            <div class="groupe-puces">
              ${vers.map(
                (s) => html`<button
                  type="button"
                  class="puce"
                  data-statut=${s}
                  ?disabled=${desactive}
                  @click=${() => this.ctx.action({ type: "deplacer", ticketId: t.id, statut: s })}
                >
                  <span class="pastille" style=${styleMap({ background: COULEURS_COLONNES[s] })}></span>${textes.colonnes[s]}
                </button>`,
              )}
            </div>
          </div>`
        : nothing}
      ${boutons.length ? html`<div class="boutons" style="justify-content:flex-start">${boutons}</div>` : nothing}`;
  }

  override render() {
    const { etat, maintenant } = this.ctx;
    const t = this.ticket;
    const projet = etat.projets.get(t.projet);
    const groupe = t.groupe ? etat.groupes.get(t.groupe) : undefined;
    const auteur = t.cree_par ? etat.membres.get(t.cree_par) : undefined;
    const enRetard = estEnRetard(t, maintenant);
    const type = typePicto(t.picto);
    const parent = this.ctx.acteur.profil === "parent";
    return html`<dialog
      class=${this.ctx.etroit ? "plein-ecran" : ""}
      aria-labelledby="kf-titre-apercu"
      @cancel=${this._fermer}
      @click=${(e: MouseEvent) => clicHorsDialogue(e) && this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-apercu">
          ${type === "emoji"
            ? html`<span class="picto" aria-hidden="true">${t.picto}</span>`
            : type === "mdi" && t.picto
              ? html`<kf-icone class="picto" .icone=${t.picto} .repli=${t.picto.slice(4)}></kf-icone>`
              : nothing}${t.titre}
        </h2>
        <dl class="champs-apercu">
          <dt>${textes.apercu.projet}</dt>
          <dd>
            <span class="pastille" style=${styleMap({ background: couleurSure(projet?.couleur) })}></span>
            ${projet?.nom ?? textes.carte.projetInconnu}
          </dd>
          <dt>${textes.apercu.statut}</dt>
          <dd>
            <span class="pastille" style=${styleMap({ background: COULEURS_COLONNES[t.statut] })}></span>
            ${textes.colonnes[t.statut]}
          </dd>
          <dt>${t.assignes.length || !groupe ? textes.apercu.assignes : textes.apercu.groupe}</dt>
          <dd class="assignes">
            ${t.assignes.length
              ? t.assignes.map((id) => {
                  const m = etat.membres.get(id);
                  return html`<span class="qui" style="font-size:14px"
                    ><kf-avatar .membre=${m} .taille=${24}></kf-avatar>${m?.prenom ?? "?"}</span
                  >`;
                })
              : t.groupe
                ? textes.apercu.groupeAPrendre(groupe?.nom ?? t.groupe)
                : textes.apercu.personne}
          </dd>
          <dt>${textes.fiche.nature}</dt>
          <dd class="nature-apercu">
            ${t.nature === "coup_de_main" ? textes.natures.coupDeMainEtoile : textes.natures.obligatoire}
            ${parent ? nothing : html`<span class="mention">· ${textes.natures.choisiParUnParent}</span>`}
          </dd>
          <dt>${textes.apercu.priorite}</dt>
          <dd>
            ${textes.apercu.priorites[t.priorite]}
            ${t.priorite === "haute" ? html`<span class="prioritaire">${textes.carte.prioritaire}</span>` : nothing}
          </dd>
          ${t.echeance
            ? html`<dt>${textes.apercu.echeance}</dt>
                <dd class=${enRetard ? "echeance en-retard" : ""}>
                  ${formaterEcheance(t.echeance, maintenant)}
                  ${enRetard ? html`· ${textes.carte.enRetard}` : nothing}
                </dd>`
            : nothing}
          ${t.attente
            ? html`<dt>${textes.apercu.attente}</dt>
                <dd>${t.attente.motif}</dd>
                ${t.attente.relance_le
                  ? html`<dt>${textes.apercu.relance}</dt>
                      <dd class=${relanceEchue(t, maintenant) ? "relance-echue" : ""}>
                        ${formaterDateCourte(t.attente.relance_le)}
                        ${relanceEchue(t, maintenant) ? html`· ${textes.apercu.aRelancer}` : nothing}
                      </dd>`
                  : nothing}`
            : nothing}
          ${t.etiquettes.length
            ? html`<dt>${textes.apercu.etiquettes}</dt>
                <dd>${t.etiquettes.map((e) => html`<span class="groupe-a-prendre">${e}</span>`)}</dd>`
            : nothing}
        </dl>
        ${this._ligneRecurrence()}
        ${t.description
          ? html`<div>
              <span class="etiquette-filtre">${textes.apercu.description}</span>
              <div class="description"><kf-markdown .texte=${t.description}></kf-markdown></div>
            </div>`
          : nothing}
        <div class="historique">
          ${auteur
            ? t.statut === "idee"
              ? html`${textes.carte.proposeePar(auteur.prenom)} · `
              : html`${textes.apercu.creePar(auteur.prenom)} · `
            : t.cree_par_systeme
              ? html`<span class="cree-par-automatisation"
                    >${t.recurrence_id
                      ? textes.recurrence.creeeParLaRepetition
                      : textes.apercu.creeParAutomatisation}</span
                  >
                  · `
              : nothing}
          ${textes.apercu.creeLe(formaterHorodatageLong(t.cree_le))} ·
          ${textes.apercu.majLe(formaterHorodatageLong(t.maj_le))}
          ${t.statut === "fait" && t.fait_le
            ? html` · ${textes.apercu.faitLe(formaterHorodatageLong(t.fait_le))}`
            : nothing}
        </div>
        ${this._actions()}
        <div class="boutons">
          ${this.lienEdition
            ? html`<a
                class="bouton primaire lien-edition"
                href=${this.lienEdition}
                @click=${(e: MouseEvent) => {
                  e.preventDefault();
                  if (this.lienEdition) this.surLienEdition(this.lienEdition);
                }}
                >${textes.carteMurale.modifierDansKanban}</a
              >`
            : nothing}
          <button type="button" class="bouton fermer" @click=${this._fermer}>${textes.actions.fermer}</button>
        </div>
      </div>
    </dialog>`;
  }
}

definir("kf-apercu", KfApercu);
