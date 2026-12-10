/** P3-b : montage du panneau en mode enfants. */
import type { CompteEtoiles, EnvieProposee, Membre, Moi, Reglages, Ticket } from "../../src/api/types.ts";
import type { ChoixModeEnfants } from "../../src/etat/mode-enfants.ts";
import { ENFANT_1, ENFANT_2, instantane, MOI_ECRAN } from "./donnees.ts";
import { compte } from "./etoiles.ts";
import type { FausseConnexion } from "./fausse-connexion.ts";
import type { Monte } from "./monter.ts";
import { monterPanneau, stabiliser, stabiliserFaux } from "./monter.ts";

export interface OptionsEnfants {
  moi?: Moi;
  tickets?: Ticket[];
  reglages?: Partial<Reglages>;
  /** P3-g : membres (par défaut, ceux de donnees.ts). */
  membres?: Membre[];
  etoiles?: Record<string, CompteEtoiles> | null;
  /** Enfant choisi sur la tablette après le montage. */
  enfant?: string;
  narrow?: boolean;
  modeEnfants?: ChoixModeEnfants;
  fauxTemps?: boolean;
  connexion?: FausseConnexion;
  /** P3-h : envies proposées (absent : serveur d'avant P3-h). */
  enviesProposees?: EnvieProposee[];
}

/** Panneau monté en mode automatique (tablette par défaut), enfant choisi s'il est donné. */
export async function monterEnfants(options: OptionsEnfants = {}): Promise<Monte> {
  const etoiles =
    options.etoiles === null
      ? undefined
      : (options.etoiles ?? { [ENFANT_1]: compte(ENFANT_1), [ENFANT_2]: compte(ENFANT_2, { disponible: 3, semaine: 1 }) });
  const monte = await monterPanneau({
    instantane: {
      ...instantane({
        moi: options.moi ?? MOI_ECRAN,
        tickets: options.tickets ?? [],
        reglages: options.reglages,
        membres: options.membres,
        enviesProposees: options.enviesProposees,
      }),
      ...(etoiles ? { etoiles } : {}),
    },
    narrow: options.narrow,
    modeEnfants: options.modeEnfants ?? "auto",
    fauxTemps: options.fauxTemps,
    connexion: options.connexion,
  });
  if (options.enfant) {
    (monte.racine.querySelector(`kf-qui-es-tu [data-membre="${options.enfant}"]`) as HTMLButtonElement).click();
    await (options.fauxTemps ? stabiliserFaux : stabiliser)(monte.panneau);
  }
  return monte;
}

/** Carte du mode enfants d'un ticket, dans un couloir (ou « à prendre »). */
export function carteEnfant(racine: ParentNode, ticketId: string, couloir?: string): HTMLElement | null {
  const portee = couloir ? racine.querySelector(`.couloir-enfant[data-membre="${couloir}"]`) : racine;
  return portee?.querySelector<HTMLElement>(`[data-carte-enfant][data-ticket="${ticketId}"]`) ?? null;
}
