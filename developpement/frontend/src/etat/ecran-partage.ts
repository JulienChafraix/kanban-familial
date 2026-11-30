/**
 * Écran partagé (la tablette) : enfant choisi et délai d'inactivité
 * (analyse, 4.6). Rien n'est mémorisé d'un chargement à l'autre.
 */
import type { Horloge } from "../api/connexion.ts";
import { HORLOGE_REELLE } from "../api/connexion.ts";
import type { EtatTableau } from "./tableau.ts";

/** Retour à « Qui es-tu ? » après 2 minutes sans interaction (Q1). */
export const DELAI_INACTIVITE_MS = 120_000;

export class EcranPartage {
  private _enfant: string | null = null;
  private _minuterie: unknown = null;

  constructor(
    private readonly surRetour: () => void,
    private readonly horloge: Horloge = HORLOGE_REELLE,
    /**
     * P3-c : null, pas de minuterie propre (la carte murale a son propre
     * retour automatique, qui oublie l'enfant choisi).
     */
    private readonly delai: number | null = DELAI_INACTIVITE_MS,
  ) {}

  get enfantChoisi(): string | null {
    return this._enfant;
  }

  choisir(enfantId: string): void {
    this._enfant = enfantId;
    this.activite();
  }

  /** « Ce n'est pas moi », ou fin du délai : retour à personne. */
  oublier(): void {
    this._arreterMinuterie();
    if (this._enfant === null) return;
    this._enfant = null;
    this.surRetour();
  }

  /** Une interaction relance le délai. */
  activite(): void {
    const delai = this.delai;
    if (this._enfant === null || delai === null) return;
    this._arreterMinuterie();
    this._minuterie = this.horloge.setTimeout(() => {
      this._minuterie = null;
      this.oublier();
    }, delai);
  }

  /**
   * L'enfant choisi a disparu, n'est plus un enfant ou a été archivé (P2-a) :
   * retour au sélecteur.
   */
  verifier(etat: EtatTableau): void {
    if (this._enfant === null) return;
    const membre = etat.membres.get(this._enfant);
    if (!membre || membre.role !== "enfant" || membre.archive) this.oublier();
  }

  arreter(): void {
    this._arreterMinuterie();
  }

  private _arreterMinuterie(): void {
    if (this._minuterie !== null) {
      this.horloge.clearTimeout(this._minuterie);
      this._minuterie = null;
    }
  }
}
