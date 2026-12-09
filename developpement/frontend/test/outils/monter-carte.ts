/**
 * P3-c : montage de la carte murale (kf-carte-murale) dans jsdom, avec la
 * fausse connexion, une configuration et preview. Le bundle est importé tel
 * quel (il définit la carte).
 */
import type { CompteEtoiles, Instantane, Moi, Reglages, Ticket } from "../../src/api/types.ts";
import "../../src/kanban-familial-panel.ts";
import type { KfCarteMurale } from "../../src/carte/kf-carte-murale.ts";
import { ENFANT_1, ENFANT_2, instantane } from "./donnees.ts";
import { compte } from "./etoiles.ts";
import { FausseConnexion } from "./fausse-connexion.ts";
import { stabiliser, stabiliserFaux } from "./monter.ts";

export interface CarteMontee {
  carte: KfCarteMurale;
  connexion: FausseConnexion;
  racine: ShadowRoot;
}

export interface OptionsCarte {
  config?: Record<string, unknown>;
  instantane?: Instantane;
  /** Raccourcis pour construire l'instantané (si instantane est absent). */
  moi?: Moi;
  tickets?: Ticket[];
  reglages?: Partial<Reglages>;
  /** Comptes d'étoiles (null : aucun). Par défaut, ceux des deux enfants. */
  etoiles?: Record<string, CompteEtoiles> | null;
  preview?: boolean;
  connexion?: FausseConnexion;
  fauxTemps?: boolean;
  /** Largeur étroite (disposition téléphone), comme le ResizeObserver. */
  etroit?: boolean;
  /** Enfant choisi sur la tablette après le montage. */
  enfant?: string;
  /** hass.panels (bandeau de version). */
  panels?: Record<string, { config?: { version?: string } }>;
  versionModule?: string | null;
  /** P3-f : langue du profil HA (hass.language), "fr" par défaut. */
  langue?: string;
}

export async function monterCarte(options: OptionsCarte = {}): Promise<CarteMontee> {
  const connexion = options.connexion ?? new FausseConnexion();
  const carte = document.createElement("kf-carte-murale");
  carte.setConfig({ type: "custom:kanban-familial-card", ...options.config });
  carte.preview = Boolean(options.preview);
  carte.versionModule = options.versionModule === undefined ? "essai" : options.versionModule;
  carte.hass = {
    connection: connexion,
    language: options.langue ?? "fr",
    ...(options.panels ? { panels: options.panels } : {}),
  };
  document.body.appendChild(carte);
  const attendre = options.fauxTemps ? stabiliserFaux : stabiliser;
  await attendre(carte);
  if (options.etroit) {
    carte._largeurEtroite = true;
    await attendre(carte);
  }
  const etoiles =
    options.etoiles === null
      ? undefined
      : (options.etoiles ?? { [ENFANT_1]: compte(ENFANT_1), [ENFANT_2]: compte(ENFANT_2, { disponible: 3, semaine: 1 }) });
  const i =
    options.instantane ??
    (options.moi || options.tickets || options.reglages || options.etoiles !== undefined
      ? { ...instantane({ moi: options.moi, tickets: options.tickets, reglages: options.reglages }), ...(etoiles ? { etoiles } : {}) }
      : undefined);
  if (i) {
    connexion.emettreInstantane(i);
    await attendre(carte);
  }
  const racine = carte.shadowRoot as ShadowRoot;
  if (options.enfant) {
    (racine.querySelector(`kf-qui-es-tu [data-membre="${options.enfant}"]`) as HTMLButtonElement).click();
    await attendre(carte);
  }
  return { carte, connexion, racine };
}
