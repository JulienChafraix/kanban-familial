import { html, nothing } from "lit";
import type { LimiteEnvies, Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import { enfantsActifs } from "../etat/mode-enfants.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import "./kf-avatar.ts";

/** Plus grande limite acceptée par le serveur (const.py, LIMITE_ENVIES_MAX). */
export const LIMITE_ENVIES_MAX = 10;

type Choix = "famille" | LimiteEnvies;

/** Clé de la liste de la famille dans _envoi (les autres : l'id de l'enfant). */
const FAMILLE = "";

/**
 * P3-k : « Envies par jour et par enfant » dans Options › Étoiles (maquette
 * ParametresEnvies) : une liste déroulante pour la famille, une par enfant
 * actif, et l'encadré « En clair ». Chaque choix part tout de suite
 * (reglages/modifier ou membre/modifier) ; la valeur affichée vient toujours
 * de l'état, donc une liste refusée revient à la valeur du serveur.
 */
export class KfParamLimiteEnvies extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _envoi: { state: true },
    _erreur: { state: true },
  };

  declare ctx: Contexte;
  /** Listes qui attendent la réponse du serveur. */
  declare _envoi: ReadonlySet<string>;
  declare _erreur: string | null;
  appel: Appel = () => Promise.resolve();

  constructor() {
    super();
    this._envoi = new Set();
    this._erreur = null;
  }

  /** Remet chaque liste sur la valeur de l'état (après un refus surtout). */
  protected override updated(): void {
    for (const liste of this.querySelectorAll<HTMLSelectElement>("select[data-valeur]")) {
      if (!this._envoi.has(liste.dataset.cle ?? "")) liste.value = liste.dataset.valeur ?? "";
    }
  }

  private async _choisir(cle: string, brut: string): Promise<void> {
    if (this._envoi.has(cle)) return;
    const valeur: Choix = brut === "famille" || brut === "aucune" ? brut : Number(brut);
    this._envoi = new Set([...this._envoi, cle]);
    this._erreur = null;
    try {
      if (cle === FAMILLE) await this.appel("reglages/modifier", { limite_envies_jour: valeur });
      else await this.appel("membre/modifier", { membre_id: cle, limite_envies_jour: valeur });
    } catch (erreur) {
      this._erreur = erreursFormulaire(erreur, []).global ?? "";
    } finally {
      const reste = new Set(this._envoi);
      reste.delete(cle);
      this._envoi = reste;
    }
  }

  private _liste(cle: string, valeur: Choix, nom: string, famille: LimiteEnvies | null) {
    const l = textes.parametres.limiteEnvies;
    const nombres = Array.from({ length: LIMITE_ENVIES_MAX }, (_, i) => i + 1);
    // Une valeur au-delà de 10 (version plus récente) reste affichée.
    if (typeof valeur === "number" && !nombres.includes(valeur)) nombres.push(valeur);
    const choix: { valeur: Choix; texte: string }[] = [
      ...(famille === null ? [] : [{ valeur: "famille" as const, texte: l.commeFamille(famille) }]),
      { valeur: "aucune", texte: l.aucune },
      ...nombres.map((n) => ({ valeur: n, texte: l.parJour(n) })),
    ];
    return html`<select
      class="champ choix-limite"
      data-cle=${cle}
      data-valeur=${String(valeur)}
      aria-label=${nom}
      ?disabled=${!this.ctx.actif || this._envoi.has(cle)}
      @change=${(e: Event) => void this._choisir(cle, (e.target as HTMLSelectElement).value)}
    >
      ${choix.map((c) => html`<option value=${String(c.valeur)} ?selected=${c.valeur === valeur}>${c.texte}</option>`)}
    </select>`;
  }

  override render() {
    const l = textes.parametres.limiteEnvies;
    const famille = this.ctx.etat.reglages.limite_envies_jour ?? "aucune";
    const enfants = enfantsActifs(this.ctx.etat);
    const propre = (m: Membre): Choix => m.limite_envies_jour ?? "famille";
    const effective = (m: Membre): LimiteEnvies => {
      const p = propre(m);
      return p === "famille" ? famille : p;
    };
    return html`<div class="param-verification param-limite-envies" data-reglage="limite_envies_jour">
      <div class="ligne-limite">
        <h3 id="kf-titre-limite-envies">${l.titre}</h3>
        ${this._liste(FAMILLE, famille, l.titre, null)}
      </div>
      <p class="aide">${l.aide}</p>
      ${enfants.length
        ? html`<h4 id="kf-titre-limite-enfants">${l.parEnfant}</h4>
            <div class="limites-enfants" role="group" aria-labelledby="kf-titre-limite-enfants">
              ${enfants.map(
                (m) => html`<div class="ligne-limite" data-membre=${m.id}>
                  <span class="enfant-limite"><kf-avatar .membre=${m} .taille=${40}></kf-avatar><strong>${m.prenom}</strong></span>
                  ${this._liste(m.id, propre(m), l.pour(m.prenom), famille)}
                </div>`,
              )}
            </div>`
        : nothing}
      ${this._erreur ? html`<p class="erreur-champ" role="alert">${this._erreur}</p>` : nothing}
      ${enfants.length
        ? html`<div class="en-clair-limite" role="note" aria-labelledby="kf-en-clair-limite">
            <strong id="kf-en-clair-limite">${l.enClair}</strong>
            ${enfants.map((m) => html`<p>${l.clair(m.prenom, effective(m))}</p>`)}
          </div>`
        : nothing}
      <p class="aide bloquer-envies">${l.bloquer}</p>
    </div>`;
  }
}

definir("kf-param-limite-envies", KfParamLimiteEnvies);
