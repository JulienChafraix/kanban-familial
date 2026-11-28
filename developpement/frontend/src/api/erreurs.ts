/** Traduction d'un refus du serveur en message pour l'utilisateur (4.8). */
import { textes } from "../textes.ts";
import { ERR_CONNECTION_LOST } from "./connexion.ts";

export interface MessageErreur {
  titre: string;
  texte: string;
}

export function codeErreur(erreur: unknown): string | number | undefined {
  if (typeof erreur === "number") return erreur;
  if (erreur && typeof erreur === "object" && "code" in erreur) {
    const code = (erreur as { code: unknown }).code;
    if (typeof code === "string" || typeof code === "number") return code;
  }
  return undefined;
}

function messageServeur(erreur: unknown): string | undefined {
  if (erreur && typeof erreur === "object" && "message" in erreur) {
    const message = (erreur as { message: unknown }).message;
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
