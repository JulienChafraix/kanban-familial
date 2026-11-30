/** Traduction d'un refus du serveur en message pour l'utilisateur (4.8). */
import { textes } from "../textes.ts";
import { ERR_CONNECTION_LOST } from "./connexion.ts";

export interface MessageErreur {
  titre: string;
  texte: string;
}

function champ(objet: unknown, nom: "code" | "message" | "champs" | "manque"): unknown {
  if (objet && typeof objet === "object" && nom in objet) {
    return (objet as Record<string, unknown>)[nom];
  }
  return undefined;
}

/** Erreur imbriquée de home-assistant-js-websocket ({type, success, error}). */
function imbriquee(erreur: unknown): unknown {
  return erreur && typeof erreur === "object" && "error" in erreur
    ? (erreur as { error: unknown }).error
    : undefined;
}

/**
 * Code d'une erreur : nombre brut (ERR_CONNECTION_LOST levé hors ligne),
 * refus du serveur ({code, message}) ou commande perdue lors d'une coupure
 * ({type: "result", success: false, error: {code, message}}).
 */
export function codeErreur(erreur: unknown): string | number | undefined {
  if (typeof erreur === "number") return erreur;
  for (const source of [erreur, imbriquee(erreur)]) {
    const code = champ(source, "code");
    if (typeof code === "string" || typeof code === "number") return code;
  }
  return undefined;
}

/**
 * Champs fautifs d'un refus du serveur (P1-d) : clé champs de l'erreur, au
 * premier niveau ou dans la forme imbriquée. Liste vide sinon.
 */
export function champsErreur(erreur: unknown): string[] {
  for (const source of [erreur, imbriquee(erreur)]) {
    const champs = champ(source, "champs");
    if (Array.isArray(champs)) return champs.filter((c): c is string => typeof c === "string");
  }
  return [];
}

/**
 * P3-b : étoiles qui manquent (refus etoiles_insuffisantes, clé manque), ou
 * null pour un autre refus.
 */
export function manqueErreur(erreur: unknown): number | null {
  if (codeErreur(erreur) !== "etoiles_insuffisantes") return null;
  for (const source of [erreur, imbriquee(erreur)]) {
    const manque = champ(source, "manque");
    if (typeof manque === "number" && Number.isInteger(manque) && manque > 0) return manque;
  }
  return null;
}

/** Message du serveur, s'il y en a un. */
export function messageServeur(erreur: unknown): string | undefined {
  for (const source of [erreur, imbriquee(erreur)]) {
    const message = champ(source, "message");
    if (typeof message === "string" && message.trim()) return message;
  }
  return undefined;
}

/**
 * @param deplacement vrai pour un déplacement (texte de la perte de connexion).
 */
export function traduireErreur(erreur: unknown, deplacement = true): MessageErreur {
  const code = codeErreur(erreur);
  const message = messageServeur(erreur);
  const t = textes.erreurs;
  switch (code) {
    case "unauthorized":
    case "invalid_format":
      return { titre: t.refusee, texte: message ?? t.inattendue };
    case "limite_en_cours":
      return { titre: t.limite, texte: message ?? t.inattendue };
    case "version_conflict":
      return { titre: t.conflitVersion, texte: t.conflitVersionTexte };
    case "conflict":
      return { titre: t.impossible, texte: message ?? t.inattendue };
    case "not_found":
      return { titre: t.introuvable, texte: message ?? t.inattendue };
    case "not_loaded":
      return { titre: t.indisponible, texte: textes.etat.nonCharge };
    case ERR_CONNECTION_LOST:
      return {
        titre: t.connexionPerdue,
        texte: deplacement ? t.deplacementPerdu : t.actionPerdue,
      };
    default:
      return { titre: t.erreur, texte: message ?? t.inattendue };
  }
}
