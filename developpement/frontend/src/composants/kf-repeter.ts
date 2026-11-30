import { html, nothing } from "lit";
import type { PropertyValues, TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import type { ApercuRecurrence, BaseRecurrence, ModeQui, TypeFin } from "../api/types.ts";
import { definir } from "../definir.ts";
import type {
  BrouillonRecurrence,
  ChampRepeter,
  ErreursRepeter,
  Frequence,
} from "../etat/recurrence.ts";
import {
  BASES,
  basculerMembre,
  champsApercu,
  datePuce,
  DELAI_APERCU_MS,
  deplacerMembre,
  erreursRegleDepuisServeur,
  FINS,
  FOIS_MAX,
  FREQUENCES,
  INTERVALLE_MAX,
  JOUR_MOIS_MAX,
  MODES,
  quiPrevu,
  resumeEnClair,
  validerRecurrence,
} from "../etat/recurrence.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-avatar.ts";

/** Où se trouve la section : création, ticket rendu récurrent, carte récurrente. */
export type SituationRepeter = "creation" | "conversion" | "edition";

export const ICONE_REPETER = html`<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;

/**
 * Section « Répéter » de la fiche (lot P3-a, 3.10.1) : fréquence, base,
 * intervalle, jours, qui, fin, puis le résumé en clair et les prochaines
 * dates, lues au serveur (recurrence/apercu) 300 ms après le dernier
 * changement. Le composant ne fait que remonter le brouillon (surChanger).
 */
export class KfRepeter extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    brouillon: { attribute: false },
    situation: { type: String },
    erreurs: { attribute: false },
    desactive: { type: String },
    recurrenceId: { type: String },
    proposerRecalcul: { type: Boolean },
    recalculer: { type: Boolean },
    _apercu: { state: true },
    _calcul: { state: true },
    _erreursApercu: { state: true },
  };

  declare ctx: Contexte;
  declare brouillon: BrouillonRecurrence;
  declare situation: SituationRepeter;
  /** Erreurs données par la fiche (enregistrement refusé). */
  declare erreurs: ErreursRepeter;
  /** Raison qui empêche de répéter (idée, ticket fait) ; null : permis. */
  declare desactive: string | null;
  /** Règle éditée (édition) : le serveur en reprend les ancres. */
  declare recurrenceId: string | null;
  /** Édition : le rythme ou « qui » a changé, la case est proposée. */
  declare proposerRecalcul: boolean;
  declare recalculer: boolean;
  declare _apercu: ApercuRecurrence | null;
  declare _calcul: boolean;
  declare _erreursApercu: ErreursRepeter;

  /** recurrence/apercu (lecture). */
  apercu: (champs: Record<string, unknown>) => Promise<ApercuRecurrence> = () =>
    Promise.reject(new Error("aperçu indisponible"));
  surChanger: (b: BrouillonRecurrence) => void = () => undefined;
  surRecalculer: (valeur: boolean) => void = () => undefined;

  /** Numéro de la dernière demande d'aperçu : seule sa réponse compte. */
  private _numero = 0;
  private _minuterie: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    this.situation = "creation";
    this.erreurs = {};
    this.desactive = null;
    this.recurrenceId = null;
    this.proposerRecalcul = false;
    this.recalculer = false;
    this._apercu = null;
    this._calcul = false;
    this._erreursApercu = {};
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._annuler();
    // Une réponse tardive d'une fiche fermée est ignorée.
    this._numero += 1;
  }

  protected override updated(changes: PropertyValues<this>): void {
    if (changes.has("brouillon")) this._planifier();
  }

  private _annuler(): void {
    if (this._minuterie !== null) clearTimeout(this._minuterie);
    this._minuterie = null;
  }

  /** Relit l'aperçu 300 ms après le dernier changement (jamais à chaque frappe). */
  private _planifier(): void {
    this._annuler();
    const b = this.brouillon;
    if (!b || b.frequence === "une_fois") {
      this._numero += 1;
      this._apercu = null;
      this._calcul = false;
      return;
    }
    if (Object.keys(this._locales()).length) {
      // Contrôles évidents : aucun appel, pas de puces.
      this._numero += 1;
      this._apercu = null;
      this._calcul = false;
      this._erreursApercu = {};
      return;
    }
    this._minuterie = setTimeout(() => {
      this._minuterie = null;
      void this._lire();
    }, DELAI_APERCU_MS);
  }

  private async _lire(): Promise<void> {
    const numero = ++this._numero;
    this._calcul = true;
    try {
      const r = await this.apercu(champsApercu(this.brouillon, this.recurrenceId));
      if (numero !== this._numero || !this.isConnected) return;
      this._apercu = r;
      this._erreursApercu = {};
    } catch (erreur) {
      if (numero !== this._numero || !this.isConnected) return;
      this._apercu = null;
      const { repeter } = erreursRegleDepuisServeur(erreur);
      this._erreursApercu = Object.keys(repeter).length ? repeter : { rythme: textes.erreurs.inattendue };
    } finally {
      if (numero === this._numero) this._calcul = false;
    }
  }

  private _locales(): ErreursRepeter {
    return validerRecurrence(this.brouillon, this.situation !== "edition");
  }

  /**
   * Le brouillon est remplacé tout de suite (sans attendre le rendu de la
   * fiche) : deux gestes rapprochés ne s'écrasent pas.
   */
  private _maj(changements: Partial<BrouillonRecurrence>): void {
    const suivant = { ...this.brouillon, ...changements };
    this.brouillon = suivant;
    this.surChanger(suivant);
  }

  private _erreur(partie: ChampRepeter) {
    const message = this.erreurs[partie] ?? this._erreursApercu[partie];
    return message
      ? html`<span class="erreur-champ" id="kf-repeter-erreur-${partie}">${message}</span>`
      : nothing;
  }

  private _invalide(partie: ChampRepeter) {
    const message = this.erreurs[partie] ?? this._erreursApercu[partie];
    return {
      invalide: message ? "true" : "false",
      decrit: message ? `kf-repeter-erreur-${partie}` : undefined,
    };
  }

  private _segment<T extends string>(
    id: string,
    libelle: string | TemplateResult,
    valeurs: readonly T[],
    courante: T,
    rendu: (v: T) => unknown,
    choisir: (v: T) => void,
    options: { classe?: string; desactive?: (v: T) => boolean; partie?: ChampRepeter } = {},
  ): TemplateResult {
    const a = options.partie ? this._invalide(options.partie) : { invalide: "false", decrit: undefined };
    return html`<div class="champ-fiche">
      <span id=${id} class="etiquette-champ">${libelle}</span>
      <div
        class="segment-fiche ${options.classe ?? ""}"
        role="radiogroup"
        aria-labelledby=${id}
        aria-invalid=${a.invalide}
        aria-describedby=${a.decrit ?? nothing}
      >
        ${valeurs.map(
          (v, i) => html`<button
            type="button"
            role="radio"
            data-valeur=${v}
            data-champ=${i === 0 && options.partie ? `repeter-${options.partie}` : nothing}
            aria-checked=${v === courante ? "true" : "false"}
            ?disabled=${options.desactive?.(v) ?? false}
            @click=${() => choisir(v)}
          >
            ${rendu(v)}
          </button>`,
        )}
      </div>
    </div>`;
  }

  private _frequences(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    return html`${this._segment<Frequence>(
        "kf-fiche-lbl-repeter",
        html`${ICONE_REPETER} ${textes.fiche.repeter}`,
        FREQUENCES,
        b.frequence,
        (f) => t.frequences[f],
        (f) =>
          this._maj({
            frequence: f,
            intervalle: f === this.brouillon.frequence ? this.brouillon.intervalle : 1,
          }),
        {
          classe: "frequences",
          desactive: (f) =>
            this.desactive !== null || (this.situation === "edition" && f === "une_fois"),
        },
      )}
      ${this.desactive ? html`<span class="aide">${this.desactive}</span>` : nothing}`;
  }

  private _bases(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    return html`<div class="champ-fiche">
      <span id="kf-repeter-lbl-base" class="etiquette-champ">${t.elleRevient}</span>
      <div class="choix-bases" role="radiogroup" aria-labelledby="kf-repeter-lbl-base">
        ${BASES.map(
          (base: BaseRecurrence) => html`<button
            type="button"
            role="radio"
            class="choix-base"
            data-valeur=${base}
            aria-checked=${b.base === base ? "true" : "false"}
            @click=${() => this._maj({ base })}
          >
            <strong>${t.bases[base]}</strong>
            <span class="aide">${t.basesAide[base]}</span>
          </button>`,
        )}
      </div>
    </div>`;
  }

  private _intervalle(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    if (b.frequence === "une_fois") return html``;
    const freq = b.frequence;
    const a = this._invalide("rythme");
    return html`<div class="champ-fiche">
      <div class="ligne-intervalle" role="group" aria-label=${t.intervalle} aria-invalid=${a.invalide}
        aria-describedby=${a.decrit ?? nothing}>
        <span>${t.tousLes(freq)}</span>
        <button
          type="button"
          class="bouton-rond"
          data-champ="repeter-rythme"
          aria-label=${t.moins}
          ?disabled=${b.intervalle <= 1}
          @click=${() => this._maj({ intervalle: Math.max(1, this.brouillon.intervalle - 1) })}
        >
          −
        </button>
        <output class="valeur-intervalle" aria-live="polite">${b.intervalle}</output>
        <button
          type="button"
          class="bouton-rond"
          aria-label=${t.plus}
          ?disabled=${b.intervalle >= INTERVALLE_MAX}
          @click=${() => this._maj({ intervalle: Math.min(INTERVALLE_MAX, this.brouillon.intervalle + 1) })}
        >
          +
        </button>
        <span>${t.unite(freq, b.intervalle)}</span>
      </div>
      ${this._erreur("rythme")}
    </div>`;
  }

  private _jours(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    const a = this._invalide("jours");
    return html`<div class="champ-fiche">
      <span id="kf-repeter-lbl-jours" class="etiquette-champ">${t.jours}</span>
      <div
        class="jours-semaine"
        role="group"
        aria-labelledby="kf-repeter-lbl-jours"
        aria-invalid=${a.invalide}
        aria-describedby=${a.decrit ?? nothing}
      >
        ${t.joursCourts.map((court, i) => {
          const choisi = b.jours.includes(i);
          return html`<button
            type="button"
            class="jour"
            data-jour=${i}
            data-champ=${i === 0 ? "repeter-jours" : nothing}
            aria-pressed=${choisi ? "true" : "false"}
            aria-label=${t.joursLongs[i] ?? court}
            @click=${() => {
              const actuels = this.brouillon.jours;
              this._maj({
                jours: actuels.includes(i)
                  ? actuels.filter((j) => j !== i)
                  : [...actuels, i].sort((x, y) => x - y),
              });
            }}
          >
            ${court}
          </button>`;
        })}
      </div>
      ${this._erreur("jours")}
    </div>`;
  }

  private _jourDuMois(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    const valeurs = [...Array.from({ length: JOUR_MOIS_MAX }, (_, i) => i + 1), -1];
    // Une règle enregistrée avec 29, 30 ou 31 (API) reste affichée.
    if (!valeurs.includes(b.jourMois)) valeurs.splice(JOUR_MOIS_MAX, 0, b.jourMois);
    return html`<div class="champ-fiche">
      <label for="kf-repeter-jour-mois" class="etiquette-champ">${t.jourDuMois}</label>
      <div class="ligne-intervalle">
        <span>${t.le}</span>
        <select
          id="kf-repeter-jour-mois"
          class="champ court"
          .value=${live(String(b.jourMois))}
          @change=${(e: Event) => this._maj({ jourMois: Number((e.target as HTMLSelectElement).value) })}
        >
          ${valeurs.map(
            (v) => html`<option value=${String(v)} ?selected=${v === b.jourMois}>
              ${v === -1 ? t.dernierJour : String(v)}
            </option>`,
          )}
        </select>
        <span>${t.duMois}</span>
      </div>
    </div>`;
  }

  private _debutEtHeure(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    const debut = this._invalide("debut");
    const heure = this._invalide("heure");
    return html`<div class="rang-fiche deux-egaux">
      ${this.situation !== "edition"
        ? html`<div class="champ-fiche">
            <label for="kf-repeter-debut">${t.commenceLe}</label>
            <input
              id="kf-repeter-debut"
              data-champ="repeter-debut"
              class="champ"
              type="date"
              aria-invalid=${debut.invalide}
              aria-describedby=${debut.decrit ?? nothing}
              .value=${live(b.debut)}
              @input=${(e: Event) => this._maj({ debut: (e.target as HTMLInputElement).value })}
            />
            ${this._erreur("debut")}
          </div>`
        : nothing}
      <div class="champ-fiche">
        <label for="kf-repeter-heure">${t.aFaireAvant} <span class="aide">· ${t.aFaireAvantAide}</span></label>
        <input
          id="kf-repeter-heure"
          data-champ="repeter-heure"
          class="champ"
          type="time"
          aria-invalid=${heure.invalide}
          aria-describedby=${heure.decrit ?? nothing}
          .value=${live(b.heure)}
          @input=${(e: Event) => this._maj({ heure: (e.target as HTMLInputElement).value })}
        />
        ${this._erreur("heure")}
      </div>
    </div>`;
  }

  private _qui(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    const { etat } = this.ctx;
    const a = this._invalide("qui");
    const membres = [...etat.membres.values()].filter((m) => !m.archive || b.membres.includes(m.id));
    const groupes = [...etat.groupes.values()].filter((g) => !g.archive || b.groupe === g.id);
    return html`${this._segment<ModeQui>(
        "kf-repeter-lbl-qui",
        t.qui,
        MODES,
        b.mode,
        (m) => t.modes[m],
        (mode) => this._maj({ mode }),
        { classe: "modes-qui", partie: "qui" },
      )}
      ${b.mode === "premier"
        ? html`<div
            class="groupe-puces"
            role="group"
            aria-label=${t.groupe}
            aria-invalid=${a.invalide}
            aria-describedby=${a.decrit ?? nothing}
          >
            ${groupes.map(
              (g) => html`<button
                type="button"
                class="puce"
                data-groupe=${g.id}
                aria-pressed=${b.groupe === g.id ? "true" : "false"}
                @click=${() => this._maj({ groupe: this.brouillon.groupe === g.id ? null : g.id })}
              >
                ${g.archive ? textes.archives.mention(g.nom) : g.nom}
              </button>`,
            )}
          </div>`
        : html`<div
              class="groupe-puces"
              role="group"
              aria-label=${t.membres}
              aria-invalid=${a.invalide}
              aria-describedby=${a.decrit ?? nothing}
            >
              ${membres.map(
                (m) => html`<button
                  type="button"
                  class="puce membre"
                  data-membre=${m.id}
                  aria-pressed=${b.membres.includes(m.id) ? "true" : "false"}
                  @click=${() => this._maj({ membres: basculerMembre(this.brouillon.membres, m.id) })}
                >
                  <kf-avatar .membre=${m} .taille=${24}></kf-avatar>${m.archive
                    ? textes.archives.mention(m.prenom)
                    : m.prenom}
                </button>`,
              )}
            </div>
            ${b.mode === "tour_de_role" && b.membres.length > 1 ? this._ordre() : nothing}`}
      ${this._erreur("qui")}`;
  }

  /** Ordre de la rotation : flèches « Avancer » et « Reculer » (E3). */
  private _ordre(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    const { etat } = this.ctx;
    return html`<div class="ordre">
      <span class="aide" id="kf-repeter-lbl-ordre">${t.ordre}</span>
      <ol class="ordre-rotation" aria-labelledby="kf-repeter-lbl-ordre">
      ${b.membres.map((id, i) => {
        const m = etat.membres.get(id);
        const prenom = m?.prenom ?? id;
        return html`<li class="rang-rotation" data-membre=${id}>
          <button
            type="button"
            class="bouton-rond petit"
            aria-label=${t.reculer(prenom)}
            ?disabled=${i === 0}
            @click=${() => this._maj({ membres: deplacerMembre(this.brouillon.membres, id, -1) })}
          >
            ‹
          </button>
          <span class="qui"><kf-avatar .membre=${m} .taille=${22}></kf-avatar>${i + 1}. ${prenom}</span>
          <button
            type="button"
            class="bouton-rond petit"
            aria-label=${t.avancer(prenom)}
            ?disabled=${i === b.membres.length - 1}
            @click=${() => this._maj({ membres: deplacerMembre(this.brouillon.membres, id, 1) })}
          >
            ›
          </button>
        </li>`;
      })}
      </ol>
    </div>`;
  }

  private _fin(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    const a = this._invalide("fin");
    return html`${this._segment<TypeFin>(
        "kf-repeter-lbl-fin",
        t.sarrete,
        FINS,
        b.fin,
        (f) => t.fins[f],
        (fin) => this._maj({ fin }),
        { classe: "fins", partie: "fin" },
      )}
      ${b.fin === "le"
        ? html`<input
            class="champ court"
            type="date"
            data-champ="repeter-fin"
            aria-label=${t.dateFin}
            min=${b.debut || nothing}
            aria-invalid=${a.invalide}
            aria-describedby=${a.decrit ?? nothing}
            .value=${live(b.finDate)}
            @input=${(e: Event) => this._maj({ finDate: (e.target as HTMLInputElement).value })}
          />`
        : nothing}
      ${b.fin === "apres"
        ? html`<div class="ligne-intervalle">
            <input
              class="champ court"
              type="number"
              data-champ="repeter-fin"
              min="1"
              max=${FOIS_MAX}
              aria-label=${t.nombreFois}
              aria-invalid=${a.invalide}
              aria-describedby=${a.decrit ?? nothing}
              .value=${live(String(b.finNombre))}
              @input=${(e: Event) => this._maj({ finNombre: Number((e.target as HTMLInputElement).value) })}
            />
            <span>${t.fois}</span>
          </div>`
        : nothing}
      ${this._erreur("fin")}`;
  }

  /** Encadré : résumé en clair, 3 prochaines dates, ligne de règle (aria-live). */
  private _resume(): TemplateResult {
    const t = textes.recurrence;
    const b = this.brouillon;
    const { etat } = this.ctx;
    const locales = this._locales();
    const premiere = Object.values(locales)[0];
    const apercu = this._apercu;
    const exemple =
      b.base === "apres_fin" && apercu?.prochaines.length
        ? (this.situation === "edition" ? apercu.prochaines[0] : apercu.prochaines[1])
        : undefined;
    return html`<div class="resume-repeter" aria-live="polite" aria-label=${t.resume}>
      <p class="resume-en-clair">${resumeEnClair(b, etat)}</p>
      ${premiere
        ? html`<p class="erreur-champ">${premiere}</p>`
        : html`<ul class="prochaines ${this._calcul ? "calcul" : ""}" aria-busy=${this._calcul ? "true" : "false"}>
            ${(apercu?.prochaines ?? []).map((o) => {
              const quiTexte = quiPrevu(o, etat);
              const m = o.assignes.length === 1 ? etat.membres.get(o.assignes[0] as string) : undefined;
              return html`<li class="puce-date" data-date=${o.date}>
                ${m ? html`<kf-avatar .membre=${m} .taille=${22}></kf-avatar>` : nothing}
                <span>${datePuce(o.date)}${quiTexte ? ` · ${quiTexte}` : ""}</span>
              </li>`;
            })}
            ${apercu && !apercu.prochaines.length ? html`<li class="aide">${t.plusAucune}</li>` : nothing}
          </ul>`}
      ${b.base === "dates_fixes"
        ? html`<p class="aide ligne-regle">${t.ligneDatesFixes}</p>`
        : exemple
          ? html`<p class="aide ligne-regle exemple-apres-fin">${t.exempleApresFin(datePuce(exemple.date))}</p>`
          : nothing}
    </div>`;
  }

  override render() {
    const b = this.brouillon;
    if (!b) return nothing;
    const t = textes.recurrence;
    const repete = b.frequence !== "une_fois";
    return html`<div class="repeter ${repete ? "ouvert" : ""}">
      ${this._frequences()}
      ${repete
        ? html`<div class="section-repeter">
            ${this._bases()} ${this._intervalle()}
            ${b.frequence === "semaine" && b.base === "dates_fixes" ? this._jours() : nothing}
            ${b.frequence === "mois" && b.base === "dates_fixes" ? this._jourDuMois() : nothing}
            ${this._debutEtHeure()} ${this._qui()} ${this._fin()} ${this._resume()}
            ${this.situation === "edition" && this.proposerRecalcul
              ? html`<label class="case-recalcul">
                  <input
                    type="checkbox"
                    name="recalculer"
                    .checked=${live(this.recalculer)}
                    @change=${(e: Event) => this.surRecalculer((e.target as HTMLInputElement).checked)}
                  />
                  <span><strong>${t.recalculer}</strong> <span class="aide">${t.recalculerAide}</span></span>
                </label>`
              : nothing}
            ${this.situation === "edition" ? html`<p class="aide mention-partages">${t.mentionPartages}</p>` : nothing}
          </div>`
        : nothing}
    </div>`;
  }
}

definir("kf-repeter", KfRepeter);
