/**
 * P3-e : feuille « Ajouter depuis un modèle » (maquette ModelesMobile).
 *
 * Au téléphone, une feuille du bas sur un voile ; sur grand écran, le même
 * contenu dans un dialogue ancré sous le bouton « Modèles » (écart E1). Un
 * toucher sur une ligne crée tout de suite ; « Choisir… » remplace la liste,
 * dans la même feuille, par l'encadré qui change qui et quand.
 */
import { html, nothing } from "lit";
import type { EcheanceModele, Modele } from "../api/types.ts";
import { definir } from "../definir.ts";
import {
  echeancesChoisir,
  libelleCreerPour,
  memeEcheance,
  membresProposes,
  raisonInutilisable,
  remplacements,
  resumeCourt,
} from "../etat/modeles.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";
import { vignetteModele } from "./vignette-modele.ts";

/** Champs facultatifs de modele/appliquer (« Choisir… »). */
export interface Remplacements {
  membres?: string[];
  echeance?: EcheanceModele;
}

export class KfMenuModeles extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    modeles: { attribute: false },
    choisirInitial: { attribute: false },
    _choisi: { state: true },
    _membres: { state: true },
    _echeance: { state: true },
  };

  declare ctx: Contexte;
  /** Modèles actifs, dans leur ordre. */
  declare modeles: Modele[];
  /** Page de démonstration : « Choisir… » ouvert pour ce modèle. */
  declare choisirInitial: string | null;
  declare _choisi: string | null;
  declare _membres: string[];
  declare _echeance: EcheanceModele;
  surAppliquer: (modeleId: string, champs: Remplacements) => void = () => undefined;
  surGerer: () => void = () => undefined;
  surFermer: () => void = () => undefined;

  constructor() {
    super();
    this.modeles = [];
    this.choisirInitial = null;
    this._choisi = null;
    this._membres = [];
    this._echeance = { type: "aucune", jours: null };
  }

  protected override firstUpdated(): void {
    if (this.choisirInitial) {
      const modele = this.modeles.find((m) => m.id === this.choisirInitial);
      if (modele) this._ouvrirChoix(modele);
    }
    this._focusTitre();
  }

  private _focusTitre(): void {
    void this.updateComplete.then(() => {
      this.querySelector<HTMLElement>(this._choisi ? ".titre-choisir" : ".titre-feuille")?.focus();
    });
  }

  private _ouvrirChoix(m: Modele): void {
    this._choisi = m.id;
    this._membres = membresProposes(m, this.ctx.etat)
      .filter((p) => p.coche)
      .map((p) => p.membre.id);
    this._echeance = { ...m.echeance };
    this._focusTitre();
  }

  private _retour(): void {
    const id = this._choisi;
    this._choisi = null;
    void this.updateComplete.then(() => {
      this.querySelector<HTMLElement>(`[data-choisir="${id}"]`)?.focus();
    });
  }

  private _basculer(id: string): void {
    this._membres = this._membres.includes(id)
      ? this._membres.filter((x) => x !== id)
      : // Ordre des puces (celui des membres), pas celui des clics.
        [...this.ctx.etat.membres.keys()].filter((x) => x === id || this._membres.includes(x));
  }

  private _surTouche = (e: KeyboardEvent): void => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    this.surFermer();
  };

  private _ligne(m: Modele) {
    const { etat, actif } = this.ctx;
    const raison = raisonInutilisable(m, etat);
    const inactif = !actif || raison !== null;
    return html`<li class="ligne-modele ${raison ? "grisee" : ""}" data-modele=${m.id}>
      <button
        type="button"
        class="appliquer-modele"
        ?disabled=${inactif}
        @click=${() => this.surAppliquer(m.id, {})}
      >
        ${vignetteModele(m.contenu, etat, 42)}
        <span class="textes-modele">
          <span class="nom-modele">${m.nom}</span>
          <span class="resume-modele">${raison ?? resumeCourt(m, etat)}</span>
        </span>
      </button>
      <button
        type="button"
        class="choisir-modele"
        data-choisir=${m.id}
        aria-label=${textes.modeles.feuille.choisirAria(m.nom)}
        ?disabled=${inactif}
        @click=${() => this._ouvrirChoix(m)}
      >
        ${textes.modeles.feuille.choisir}
      </button>
    </li>`;
  }

  private _liste() {
    const t = textes.modeles.feuille;
    if (!this.modeles.length) {
      return html`<div class="feuille-vide">
        <p>${t.vide}</p>
        <button type="button" class="lien" @click=${() => this.surGerer()}>${t.creerUn}</button>
      </div>`;
    }
    return html`<p class="consigne-modeles">${t.consigne}</p>
      <ul class="liste-modeles">
        ${this.modeles.map((m) => this._ligne(m))}
      </ul>`;
  }

  private _choix(m: Modele) {
    const { etat, actif } = this.ctx;
    const t = textes.modeles.choisir;
    const groupe = m.pour === "groupe";
    const libelle = libelleCreerPour(m, this._membres, etat);
    const pret = actif && (groupe || this._membres.length > 0);
    return html`<div class="encadre-choisir">
      <h3 class="titre-choisir" tabindex="-1" id="titre-choisir">
        ${m.contenu.picto && !m.contenu.picto.startsWith("mdi:") ? html`<span aria-hidden="true">${m.contenu.picto}</span> ` : nothing}${m.nom}
      </h3>
      ${groupe
        ? html`<p class="pour-groupe">${t.pourGroupe(etat.groupes.get(m.contenu.groupe ?? "")?.nom ?? "")}</p>`
        : html`<span class="intitule-choisir">${m.pour === "ensemble" ? t.ensemble : t.pourChacun}</span>
            <div class="puces-membres">
              ${membresProposes(m, etat).map(({ membre }) => {
                const on = this._membres.includes(membre.id);
                return html`<button
                  type="button"
                  class="puce-membre"
                  data-membre=${membre.id}
                  aria-pressed=${on ? "true" : "false"}
                  style="--couleur-membre: ${membre.couleur}"
                  @click=${() => this._basculer(membre.id)}
                >
                  <kf-avatar .membre=${membre} .taille=${30}></kf-avatar>${membre.prenom}
                </button>`;
              })}
            </div>`}
      <span class="intitule-choisir" id="echeance-choisir">${t.echeance}</span>
      <div class="segments" role="radiogroup" aria-labelledby="echeance-choisir">
        ${echeancesChoisir(m).map((e) => {
          const on = memeEcheance(e, this._echeance);
          const libelleSegment =
            e.type === "dans_n_jours" ? t.segments.dans_n_jours(e.jours ?? 1) : t.segments[e.type];
          return html`<button
            type="button"
            role="radio"
            class="segment"
            data-echeance=${e.type}
            aria-checked=${on ? "true" : "false"}
            @click=${() => (this._echeance = { ...e })}
          >
            ${libelleSegment}
          </button>`;
        })}
      </div>
      <div class="actions-choisir">
        <button type="button" class="bouton retour-choisir" @click=${() => this._retour()}>${t.retour}</button>
        <button
          type="button"
          class="bouton primaire creer-choisi"
          aria-disabled=${pret ? "false" : "true"}
          @click=${() => {
            if (pret) this.surAppliquer(m.id, remplacements(m, this._membres, this._echeance));
          }}
        >
          ${libelle}
        </button>
      </div>
    </div>`;
  }

  override render() {
    const t = textes.modeles.feuille;
    const choisi = this._choisi ? this.modeles.find((m) => m.id === this._choisi) : undefined;
    const etroit = this.ctx.etroit;
    return html`<div class="voile-modeles ${etroit ? "" : "transparent"}" @click=${() => this.surFermer()}></div>
      <section
        class="feuille-modeles ${etroit ? "feuille-bas" : "dialogue-modeles"}"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-feuille-modeles"
        @keydown=${this._surTouche}
      >
        ${etroit ? html`<span class="poignee-feuille" aria-hidden="true"></span>` : nothing}
        <div class="tete-feuille">
          <h2 class="titre-feuille" id="titre-feuille-modeles" tabindex="-1">${t.titre}</h2>
          <button type="button" class="lien gerer-modeles" @click=${() => this.surGerer()}>${t.gerer}</button>
          <button type="button" class="fermer-invisible" aria-label=${t.fermer} @click=${() => this.surFermer()}>
            ${t.fermer}
          </button>
        </div>
        ${choisi ? this._choix(choisi) : this._liste()}
      </section>`;
  }
}

definir("kf-menu-modeles", KfMenuModeles);
