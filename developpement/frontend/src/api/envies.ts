/**
 * P3-h : commandes des envies proposées par les parents (analyse, 5.2).
 *
 * Une seule écriture de chaque commande, utilisée par le client et par les
 * écrans des Paramètres (qui reçoivent un « appel » générique). Le prix
 * d'une envie demandée n'est jamais envoyé : envie/proposer ne porte que
 * l'identifiant de l'envie proposée (le serveur prend titre, picto et prix).
 */
import type { EnvieProposee, PourEnvie } from "./types.ts";

/** Envoi d'une commande kanban_familial/<nom>. */
export type AppelEnvies = (nom: string, champs?: Record<string, unknown>) => Promise<unknown>;

/** Champs de envie_proposee/creer (et ceux que modifier peut changer). */
export interface ChampsEnvieProposee {
  titre: string;
  picto: string;
  prix: number;
  pour: PourEnvie;
  enfants: string[];
  une_seule_fois: boolean;
}

function envieDe(r: unknown): EnvieProposee {
  return (r as { envie_proposee: EnvieProposee } | null)?.envie_proposee as EnvieProposee;
}

export async function creerEnvieProposee(appel: AppelEnvies, champs: ChampsEnvieProposee): Promise<EnvieProposee> {
  return envieDe(await appel("envie_proposee/creer", { ...champs }));
}

export async function modifierEnvieProposee(
  appel: AppelEnvies,
  id: string,
  version: number,
  champs: Partial<ChampsEnvieProposee>,
): Promise<EnvieProposee> {
  return envieDe(await appel("envie_proposee/modifier", { envie_proposee_id: id, version, ...champs }));
}

/** « Retirer » (archive) ou « Annuler » (archive: false). */
export async function archiverEnvieProposee(
  appel: AppelEnvies,
  id: string,
  version: number,
  archive = true,
): Promise<EnvieProposee> {
  return envieDe(await appel("envie_proposee/archiver", { envie_proposee_id: id, version, archive }));
}

/** La liste complète des envies actives, dans l'ordre voulu. */
export async function ordonnerEnviesProposees(appel: AppelEnvies, ids: readonly string[]): Promise<EnvieProposee[]> {
  const r = (await appel("envie_proposee/ordonner", { ids: [...ids] })) as { envies_proposees?: EnvieProposee[] } | null;
  return r?.envies_proposees ?? [];
}
