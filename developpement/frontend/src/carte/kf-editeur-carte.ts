/**
 * Éditeur visuel de la carte Lovelace (lot P3-c, analyse 3.5) : élément
 * `kanban-familial-card-editor`, défini par le bundle et créé par
 * `getConfigElement()` du chargeur.
 *
 * - En français, avec des contrôles HTML natifs stylés par les variables du
 *   thème de HA (aucun composant interne de HA, qui n'est pas un contrat
 *   public et peut ne pas être chargé).
 * - À la première réception de hass : lecture de kanban_familial/tableau
 *   (projets, membres, groupes actifs) et des vues enregistrées de ce compte.
 *   Une vue enregistrée choisie est recopiée (vue, projets, membres, groupe,
 *   regroupement) avec son nom : c'est une copie, pas une référence (les
 *   vues sont rangées par compte HA, la tablette ne les verrait pas).
 * - Chaque changement émet config-changed (bubbles, composed) avec la
 *   configuration complète : les clés de HA et les clés inconnues sont
 *   gardées telles quelles ; une valeur égale au défaut est retirée, sauf
 *   celles de getStubConfig.
 * - Un identifiant de la configuration absent des listes reste affiché et
 *   coché, avec « (introuvable) ».
 *
 * La carte, elle, s'affiche en aperçu à côté, en lecture seule (preview).
 */
import type { PropertyDeclarations } from "lit";
import { css, html, LitElement, nothing } from "lit";
import type { Connexion } from "../api/connexion.ts";
import type { Groupe, Instantane, Membre, Projet, Statut } from "../api/types.ts";
import { STATUTS } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { VueEnregistree } from "../etat/vues-enregistrees.ts";
import { StockageVues } from "../etat/vues-enregistrees.ts";
import { definirLangue, ecouterLangue, langueCourante, langueFixeeParReglage, resoudreLangue } from "../i18n/langue.ts";
import { textes } from "../textes.ts";
import type { ConfigCarte } from "./config.ts";
import {
  clesInconnues,
  CONFIG_PAR_DEFAUT,
  CONFIG_STUB,
  DISPOSITIONS_ENFANTS,
  MODES_ENFANTS_CARTE,
  MOTIF_IDENTIFIANT,
  REGROUPEMENTS_CARTE,
  RETOUR_AUTO_MAX,
  RETOUR_AUTO_MIN,
  TAILLES_CARTE,
  TITRE_MAX,
  validerConfig,
  VUE_ENREGISTREE_MAX,
  VUES_CARTE,
} from "./config.ts";

/** Élément de l'éditeur, attendu par le chargeur (ELEMENT_EDITEUR). */
export const ELEMENT_EDITEUR_CARTE = "kanban-familial-card-editor";

/** Listes lues au Kanban (éléments actifs seulement). */
export interface ListesEditeur {
  projets: Projet[];
  membres: Membre[];
  groupes: Groupe[];
}

type EtatListes = "attente" | "injoignable" | ListesEditeur;

interface HassEditeur {
  connection?: Connexion;
  /** Langue du profil de l'utilisateur (P3-f). */
  language?: string;
}

/** Clés qui décrivent la vue : les changer à la main oublie la vue enregistrée recopiée. */
const CLES_VUE = new Set(["vue", "projets", "membres", "groupe", "regroupement"]);

/** Textes de l'éditeur, lus à chaque rendu (P3-f : la langue peut changer). */
const T = () => textes.editeurCarte;

function stockageLocal(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Identifiants valides d'une vue enregistrée ; null si la liste est vide. */
function identifiants(liste: readonly string[] | null): string[] | null {
  const ids = (liste ?? []).filter((id) => MOTIF_IDENTIFIANT.test(id));
  return ids.length ? ids : null;
}

export class KfEditeurCarte extends LitElement {
  static override properties: PropertyDeclarations = {
    _brute: { state: true },
    _listes: { state: true },
    _vues: { state: true },
    _retourInvalide: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      color: var(--primary-text-color, #17212c);
      font-size: 14px;
    }
    * {
      box-sizing: border-box;
    }
    fieldset {
      margin: 0 0 12px;
      padding: 6px 12px 12px;
      border: 1px solid var(--divider-color, #dde3ea);
      border-radius: 8px;
    }
    fieldset fieldset {
      margin: 8px 0 0;
      padding: 4px 10px 8px;
    }
    legend {
      padding: 0 4px;
      font-weight: 600;
    }
    .champ {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 8px 0 0;
    }
    .choix {
      display: flex;
      flex-wrap: wrap;
      gap: 2px 16px;
    }
    label.case {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 32px;
    }
    input[type="text"],
    input[type="number"],
    select {
      min-height: 36px;
      padding: 6px 8px;
      border: 1px solid var(--divider-color, #dde3ea);
      border-radius: 6px;
      background: var(--card-background-color, #ffffff);
      color: inherit;
      font: inherit;
    }
    input[type="number"] {
      width: 7em;
    }
    input[aria-invalid="true"] {
      border-color: var(--error-color, #b0304f);
    }
    input[type="checkbox"][aria-disabled="true"] {
      opacity: 0.6;
    }
    .aide {
      color: var(--secondary-text-color, #566373);
      font-size: 12px;
    }
    .erreur,
    .introuvable {
      color: var(--error-color, #b0304f);
    }
    .avertissement {
      margin: 0 0 10px;
      padding: 8px 10px;
      border-radius: 6px;
      background: color-mix(in srgb, var(--warning-color, #b56f00) 14%, transparent);
    }
    .avertissement p {
      margin: 0;
    }
  `;

  declare _brute: Record<string, unknown>;
  declare _listes: EtatListes;
  /** Vues enregistrées du compte ; null tant qu'elles ne sont pas lues (ou illisibles). */
  declare _vues: VueEnregistree[] | null;
  declare _retourInvalide: boolean;

  private _config: ConfigCarte = validerConfig({});
  private _hass: HassEditeur | undefined;
  /** P3-f : réglage langue de la famille, lu dans l'instantané (absent : profil). */
  private _reglageLangue: string | undefined;
  /** P3-f : l'instantané de la connexion courante est-il arrivé ? */
  private _instantaneLu = false;
  private _arreterLangue: (() => void) | undefined;
  private _connexion: Connexion | null = null;

  constructor() {
    super();
    this._brute = {};
    this._listes = "attente";
    this._vues = null;
    this._retourInvalide = false;
  }

  /** Configuration actuelle (validée). */
  get config(): ConfigCarte {
    return this._config;
  }

  /**
   * HA passe la configuration de la carte. Invalide, elle lève l'erreur de
   * validation : HA propose alors l'éditeur YAML.
   */
  setConfig(brute: unknown): void {
    const config = validerConfig(brute);
    this._config = config;
    this._brute = { ...(brute as Record<string, unknown>) };
    this._retourInvalide = false;
  }

  get hass(): HassEditeur | undefined {
    return this._hass;
  }

  /** Les listes sont lues une fois par connexion (pas à chaque changement d'état de la maison). */
  set hass(hass: HassEditeur | undefined) {
    const langueAvant = this._hass?.language;
    this._hass = hass;
    if (hass?.language !== langueAvant) this._appliquerLangue();
    const connexion = hass?.connection ?? null;
    if (!connexion || connexion === this._connexion) return;
    this._connexion = connexion;
    void this._lire(connexion);
  }

  private async _lire(connexion: Connexion): Promise<void> {
    this._listes = "attente";
    this._instantaneLu = false;
    try {
      const r = await connexion.sendMessagePromise<Instantane>({ type: "kanban_familial/tableau" });
      if (connexion !== this._connexion) return;
      this._reglageLangue = r?.reglages?.langue;
      this._instantaneLu = true;
      this._appliquerLangue();
      this._listes = {
        projets: (r?.projets ?? []).filter((p) => !p.archive),
        membres: (r?.membres ?? []).filter((m) => !m.archive),
        groupes: (r?.groupes ?? []).filter((g) => !g.archive),
      };
    } catch {
      if (connexion === this._connexion) this._listes = "injoignable";
    }
    const vues = await new StockageVues(connexion, stockageLocal()).charger();
    if (connexion === this._connexion) this._vues = vues;
  }

  /**
   * P3-f : la langue de l'éditeur suit le réglage de la famille, sinon le
   * profil ; il suit aussi un changement fixé par une carte de la page.
   * Avant son instantané, il ne connaît que le profil : si une carte de la
   * page a déjà fixé la langue d'après le réglage, il la garde (sinon la
   * page basculerait un instant dans la langue du profil).
   */
  private _appliquerLangue(): void {
    if (!this._instantaneLu && langueFixeeParReglage()) {
      this.lang = langueCourante();
      return;
    }
    const langue = resoudreLangue(this._reglageLangue, this._hass?.language);
    this.lang = langue;
    definirLangue(langue, this._instantaneLu);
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

  // ------------------------------------------------------------------
  // Changements

  /**
   * Applique des valeurs et émet la configuration complète. Les autres clés
   * (HA, inconnues) sont gardées ; une valeur par défaut est retirée, sauf
   * celles de getStubConfig.
   */
  private _changer(valeurs: Partial<ConfigCarte>): void {
    const brute: Record<string, unknown> = { ...this._brute };
    const garderVue = "vue_enregistree" in valeurs;
    const entrees: [string, unknown][] = Object.entries(valeurs);
    if (!garderVue && entrees.some(([cle]) => CLES_VUE.has(cle))) entrees.push(["vue_enregistree", null]);
    for (const [cle, valeur] of entrees) {
      const defaut = (CONFIG_PAR_DEFAUT as unknown as Record<string, unknown>)[cle];
      const stub = cle in CONFIG_STUB;
      if (valeur === null || (!stub && JSON.stringify(valeur) === JSON.stringify(defaut))) delete brute[cle];
      else brute[cle] = valeur;
    }
    this._config = validerConfig(brute);
    this._brute = brute;
    this.dispatchEvent(
      new CustomEvent("config-changed", { detail: { config: { ...brute } }, bubbles: true, composed: true }),
    );
  }

  private _choisirVueEnregistree(id: string): void {
    const v = (this._vues ?? []).find((x) => x.id === id);
    if (!v) return;
    const groupe = v.groupe && MOTIF_IDENTIFIANT.test(v.groupe) ? v.groupe : null;
    this._changer({
      vue: v.type,
      projets: identifiants(v.projets),
      membres: identifiants(v.membres),
      groupe,
      regroupement: v.regroupement,
      vue_enregistree: [...v.nom].slice(0, VUE_ENREGISTREE_MAX).join("").trim() || null,
    });
  }

  private _basculer(cle: "projets" | "membres", id: string, coche: boolean, ordre: readonly string[]): void {
    const actuels = new Set(this._config[cle] ?? []);
    if (coche) actuels.add(id);
    else actuels.delete(id);
    const liste = ordre.filter((x) => actuels.has(x));
    this._changer({ [cle]: liste.length ? liste : null });
  }

  private _basculerColonne(e: Event, statut: Statut): void {
    const coches = new Set(this._config.colonnes);
    const coche = (e.target as HTMLInputElement).checked;
    if (coche) coches.add(statut);
    else coches.delete(statut);
    if (coches.size === 0) return;
    this._changer({ colonnes: STATUTS.filter((s) => coches.has(s)) });
  }

  /** La dernière colonne cochée ne se décoche pas. */
  private _garderDerniere(e: Event, statut: Statut): void {
    if (this._config.colonnes.length === 1 && this._config.colonnes[0] === statut) e.preventDefault();
  }

  private _changerRetour(e: Event): void {
    const champ = e.target as HTMLInputElement;
    const n = Number(champ.value);
    if (champ.value.trim() === "" || !Number.isInteger(n) || n < RETOUR_AUTO_MIN || n > RETOUR_AUTO_MAX) {
      this._retourInvalide = true;
      return;
    }
    this._retourInvalide = false;
    this._changer({ retour_auto: n });
  }

  // ------------------------------------------------------------------
  // Rendu

  private _radios<V extends string>(
    nom: string,
    valeurs: readonly V[],
    libelles: Record<V, string>,
    actuelle: V,
    surChoix: (v: V) => void,
    aides: Partial<Record<V, string>> = {},
  ) {
    return html`<div class="choix">
      ${valeurs.map(
        (v) => html`<label class="case">
          <input
            type="radio"
            name=${nom}
            value=${v}
            .checked=${v === actuelle}
            aria-describedby=${aides[v] ?? nothing}
            @change=${() => surChoix(v)}
          />${libelles[v]}
        </label>`,
      )}
    </div>`;
  }

  /** Cases d'une liste, plus les identifiants configurés introuvables. */
  private _cases(cle: "projets" | "membres", connus: { id: string; nom: string }[]) {
    const configures = this._config[cle] ?? [];
    const absents = configures.filter((id) => !connus.some((c) => c.id === id));
    const tous = [...connus, ...absents.map((id) => ({ id, nom: id, introuvable: true }))];
    const ordre = tous.map((x) => x.id);
    return html`<div class="choix">
      ${tous.map(
        (x) => html`<label class="case">
          <input
            type="checkbox"
            name=${cle}
            value=${x.id}
            .checked=${configures.includes(x.id)}
            @change=${(e: Event) => this._basculer(cle, x.id, (e.target as HTMLInputElement).checked, ordre)}
          />${x.nom}${"introuvable" in x
            ? html` <span class="introuvable">${T().introuvable}</span>`
            : nothing}
        </label>`,
      )}
    </div>`;
  }

  private _affichage() {
    const c = this._config;
    return html`<fieldset>
      <legend>${T().rubriques.affichage}</legend>
      <div class="champ">
        <label for="kf-ed-titre">${T().titreCarte}</label>
        <input
          id="kf-ed-titre"
          type="text"
          maxlength=${TITRE_MAX}
          .value=${c.titre}
          aria-describedby="kf-ed-titre-aide"
          @input=${(e: Event) => this._changer({ titre: (e.target as HTMLInputElement).value })}
        />
        <span id="kf-ed-titre-aide" class="aide">${T().titreAide}</span>
      </div>
      <fieldset>
        <legend>${T().taille}</legend>
        ${this._radios("taille", TAILLES_CARTE, T().tailles, c.taille, (taille) => this._changer({ taille }))}
      </fieldset>
    </fieldset>`;
  }

  private _vueDepart() {
    const c = this._config;
    const vues = this._vues;
    return html`<fieldset>
      <legend>${T().rubriques.vue}</legend>
      ${this._radios("vue", VUES_CARTE, T().vues, c.vue, (vue) => this._changer({ vue }), { depart: "kf-ed-vue-aide" })}
      <span id="kf-ed-vue-aide" class="aide">${T().departAide}</span>
      <div class="champ">
        <label for="kf-ed-vue-enregistree">${T().vueEnregistree}</label>
        ${vues && vues.length
          ? html`<select
              id="kf-ed-vue-enregistree"
              aria-describedby=${c.vue_enregistree ? "kf-ed-copiee" : nothing}
              @change=${(e: Event) => {
                const select = e.target as HTMLSelectElement;
                const id = select.value;
                select.value = "";
                this._choisirVueEnregistree(id);
              }}
            >
              <option value="" selected>${T().choisirVue}</option>
              ${vues.map((v) => html`<option value=${v.id}>${v.nom}</option>`)}
            </select>`
          : html`<select id="kf-ed-vue-enregistree" disabled aria-describedby="kf-ed-aucune-vue">
                <option>${T().choisirVue}</option>
              </select>
              <span id="kf-ed-aucune-vue" class="aide">${T().aucuneVue}</span>`}
        ${c.vue_enregistree
          ? html`<span id="kf-ed-copiee" class="aide">${T().copiee(c.vue_enregistree)}</span>`
          : nothing}
      </div>
    </fieldset>`;
  }

  private _filtres(listes: ListesEditeur | null) {
    const c = this._config;
    const projets = (listes?.projets ?? []).map((p) => ({ id: p.id, nom: p.nom }));
    const membres = (listes?.membres ?? []).map((m) => ({ id: m.id, nom: m.prenom }));
    const groupes = listes?.groupes ?? [];
    const groupeIntrouvable = c.groupe !== null && !groupes.some((g) => g.id === c.groupe);
    return html`<fieldset>
      <legend>${T().rubriques.filtres}</legend>
      <fieldset aria-describedby="kf-ed-projets-aide">
        <legend>${T().projets}</legend>
        ${this._cases("projets", projets)}
        <span id="kf-ed-projets-aide" class="aide">${T().projetsAide}</span>
      </fieldset>
      ${c.vue === "personne"
        ? html`<fieldset aria-describedby="kf-ed-personnes-aide">
              <legend>${T().personnes}</legend>
              ${this._cases("membres", membres)}
              <span id="kf-ed-personnes-aide" class="aide">${T().personnesAide}</span>
            </fieldset>
            <div class="champ">
              <label for="kf-ed-groupe">${T().groupe}</label>
              <select
                id="kf-ed-groupe"
                @change=${(e: Event) => this._changer({ groupe: (e.target as HTMLSelectElement).value || null })}
              >
                <option value="" ?selected=${c.groupe === null}>${T().aucunGroupe}</option>
                ${groupes.map((g) => html`<option value=${g.id} ?selected=${g.id === c.groupe}>${g.nom}</option>`)}
                ${groupeIntrouvable
                  ? html`<option value=${c.groupe as string} selected>${c.groupe} ${T().introuvable}</option>`
                  : nothing}
              </select>
            </div>`
        : nothing}
      ${c.vue === "globale"
        ? html`<fieldset>
            <legend>${T().regroupement}</legend>
            ${this._radios("regroupement", REGROUPEMENTS_CARTE, T().regroupements, c.regroupement, (regroupement) =>
              this._changer({ regroupement }),
            )}
          </fieldset>`
        : nothing}
    </fieldset>`;
  }

  private _colonnes() {
    const c = this._config;
    const derniere = c.colonnes.length === 1 ? c.colonnes[0] : null;
    return html`<fieldset aria-describedby="kf-ed-colonnes-aide">
      <legend>${T().rubriques.colonnes}</legend>
      <div class="choix">
        ${STATUTS.map(
          (s) => html`<label class="case">
            <input
              type="checkbox"
              name="colonnes"
              value=${s}
              .checked=${c.colonnes.includes(s)}
              aria-disabled=${s === derniere ? "true" : "false"}
              aria-describedby=${s === derniere ? "kf-ed-colonnes-aide" : nothing}
              @click=${(e: Event) => this._garderDerniere(e, s)}
              @change=${(e: Event) => this._basculerColonne(e, s)}
            />${textes.colonnes[s]}
          </label>`,
        )}
      </div>
      <span id="kf-ed-colonnes-aide" class="aide">${T().auMoinsUne}</span>
    </fieldset>`;
  }

  private _modeEnfants() {
    const c = this._config;
    return html`<fieldset>
      <legend>${T().rubriques.modeEnfants}</legend>
      ${this._radios(
        "mode_enfants",
        MODES_ENFANTS_CARTE,
        T().modes,
        c.mode_enfants,
        (mode_enfants) => this._changer({ mode_enfants }),
        { auto: "kf-ed-mode-aide" },
      )}
      <span id="kf-ed-mode-aide" class="aide">${T().modeAide}</span>
      ${c.mode_enfants === "non"
        ? nothing
        : html`<fieldset aria-describedby="kf-ed-disposition-aide">
            <legend>${T().disposition}</legend>
            ${this._radios("disposition_enfants", DISPOSITIONS_ENFANTS, T().dispositions, c.disposition_enfants, (d) =>
              this._changer({ disposition_enfants: d }),
            )}
            <span id="kf-ed-disposition-aide" class="aide">${T().dispositionAide}</span>
          </fieldset>`}
    </fieldset>`;
  }

  private _tablette() {
    const c = this._config;
    const decrit = this._retourInvalide ? "kf-ed-retour-aide kf-ed-retour-erreur" : "kf-ed-retour-aide";
    return html`<fieldset>
      <legend>${T().rubriques.tablette}</legend>
      <div class="champ">
        <label for="kf-ed-retour">${T().retour}</label>
        <input
          id="kf-ed-retour"
          type="number"
          inputmode="numeric"
          min=${RETOUR_AUTO_MIN}
          max=${RETOUR_AUTO_MAX}
          step="1"
          .value=${String(c.retour_auto)}
          aria-invalid=${this._retourInvalide ? "true" : "false"}
          aria-describedby=${decrit}
          @change=${(e: Event) => this._changerRetour(e)}
        />
        ${this._retourInvalide
          ? html`<span id="kf-ed-retour-erreur" class="erreur" role="alert">${T().retourInvalide}</span>`
          : nothing}
        <span id="kf-ed-retour-aide" class="aide">${T().retourAide}</span>
      </div>
    </fieldset>`;
  }

  override render() {
    const inconnues = clesInconnues(this._brute);
    const listes = typeof this._listes === "object" ? this._listes : null;
    return html`<form aria-label=${T().titre} @submit=${(e: Event) => e.preventDefault()}>
      ${inconnues.length
        ? html`<div class="avertissement" role="status">
            ${inconnues.map((k) => html`<p>${T().cleInconnue(k)}</p>`)}
          </div>`
        : nothing}
      ${this._listes === "injoignable"
        ? html`<div class="avertissement" role="status"><p>${T().injoignable}</p></div>`
        : this._listes === "attente" && this._connexion
          ? html`<p class="aide" role="status">${T().chargement}</p>`
          : nothing}
      ${this._affichage()} ${this._vueDepart()} ${this._filtres(listes)} ${this._colonnes()}
      ${this._modeEnfants()} ${this._tablette()}
    </form>`;
  }
}

definir(ELEMENT_EDITEUR_CARTE, KfEditeurCarte);

declare global {
  interface HTMLElementTagNameMap {
    "kanban-familial-card-editor": KfEditeurCarte;
  }
}
