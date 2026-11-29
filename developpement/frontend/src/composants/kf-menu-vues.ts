import { html, nothing } from "lit";
import { definir } from "../definir.ts";
import type { VueEnregistree } from "../etat/vues-enregistrees.ts";
import { NOM_MAX } from "../etat/vues-enregistrees.ts";
import { textes } from "../textes.ts";
import { clicHorsDialogue, ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";

/** Menu « Vues » : enregistrer la vue actuelle, ouvrir, épingler, supprimer. */
export class KfMenuVues extends ElementLeger {
  static override properties = {
    vues: { attribute: false },
    _nom: { state: true },
    _erreur: { state: true },
  };

  declare vues: VueEnregistree[];
  declare _nom: string;
  declare _erreur: string;
  /** Renvoie un message d'erreur, ou null si la vue est enregistrée. */
  surEnregistrer: (nom: string) => Promise<string | null> = async () => null;
  surOuvrir: (id: string) => void = () => undefined;
  /** Épingler et supprimer renvoient aussi un message d'erreur, ou null. */
  surEpingler: (id: string) => Promise<string | null> = async () => null;
  surSupprimer: (id: string) => Promise<string | null> = async () => null;
  surFermer: () => void = () => undefined;

  constructor() {
    super();
    this.vues = [];
    this._nom = "";
    this._erreur = "";
  }

  protected override firstUpdated(): void {
    ouvrirDialogue(this.querySelector("dialog"));
    this.querySelector<HTMLInputElement>("input[name=nom]")?.focus();
  }

  private _fermer = (e?: Event): void => {
    e?.preventDefault();
    this.surFermer();
  };

  private async _enregistrer(e: Event): Promise<void> {
    e.preventDefault();
    const erreur = await this.surEnregistrer(this._nom);
    this._erreur = erreur ?? "";
    if (!erreur) this._nom = "";
  }

  /** Épingler ou supprimer : l'erreur éventuelle s'affiche dans le menu. */
  private async _agir(action: (id: string) => Promise<string | null>, id: string): Promise<void> {
    const erreur = await action(id);
    this._erreur = erreur ?? "";
  }

  override render() {
    return html`<dialog
      aria-labelledby="kf-titre-vues"
      @cancel=${this._fermer}
      @click=${(e: MouseEvent) => clicHorsDialogue(e) && this._fermer()}
    >
      <div class="dialogue">
        <h2 id="kf-titre-vues">${textes.vues.menu}</h2>
        <form @submit=${this._enregistrer} style="display:flex;flex-direction:column;gap:8px">
          <label>
            ${textes.vues.enregistrer}
            <input
              name="nom"
              type="text"
              maxlength=${NOM_MAX + 10}
              placeholder=${textes.vues.nom}
              aria-label=${textes.vues.nom}
              .value=${this._nom}
              @input=${(e: Event) => (this._nom = (e.target as HTMLInputElement).value)}
            />
          </label>
          ${this._erreur ? html`<span class="erreur" role="alert">${this._erreur}</span>` : nothing}
          <div class="boutons">
            <button type="submit" class="bouton primaire">${textes.vues.valider}</button>
          </div>
        </form>
        ${this.vues.length === 0
          ? html`<p class="mention">${textes.vues.aucune}</p>`
          : html`<ul class="liste-vues-enregistrees">
              ${this.vues.map(
                (v) => html`<li data-vue=${v.id}>
                  <span class="nom">${v.nom}</span>
                  <button type="button" class="bouton petit ouvrir" @click=${() => this.surOuvrir(v.id)}>
                    ${textes.vues.ouvrir}
                  </button>
                  <button type="button" class="bouton petit epingler" @click=${() => this._agir(this.surEpingler, v.id)}>
                    ${v.epinglee ? textes.vues.desepingler : textes.vues.epingler}
                  </button>
                  <button type="button" class="bouton petit supprimer" @click=${() => this._agir(this.surSupprimer, v.id)}>
                    ${textes.vues.supprimer}
                  </button>
                </li>`,
              )}
            </ul>`}
        <div class="boutons">
          <button type="button" class="bouton fermer" @click=${this._fermer}>${textes.vues.fermer}</button>
        </div>
      </div>
    </dialog>`;
  }
}

definir("kf-menu-vues", KfMenuVues);
