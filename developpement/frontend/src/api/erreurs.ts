/** Traduction d'un refus du serveur en message pour l'utilisateur (4.8). */
import type { CodeLangue } from "../i18n/langue.ts";
import { langueCourante } from "../i18n/langue.ts";
import { textes } from "../textes.ts";
import { ERR_CONNECTION_LOST } from "./connexion.ts";

export interface MessageErreur {
  titre: string;
  texte: string;
}

/**
 * P3-f : message affiché qui se recalcule quand la langue change (le titre
 * et le texte sont relus par recalculer à chaque rendu des messages).
 */
export interface MessageVivant extends MessageErreur {
  recalculer?: () => MessageErreur;
}

/** Message calculé maintenant, et recalculé dans la nouvelle langue si elle change. */
export function vivant(calcul: () => MessageErreur): MessageVivant {
  return { ...calcul(), recalculer: calcul };
}

/**
 * P3-f, repli Q1 (analyse 3.8) : langue des messages d'erreur du serveur.
 * Dans une autre langue, le panneau ne les montre pas : il les remplace par
 * un texte du dictionnaire choisi par le code du refus.
 */
export const LANGUE_MESSAGES_SERVEUR: CodeLangue = "fr";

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
 * P3-f (analyse 3.8) : texte d'un refus du serveur dans la langue de l'écran.
 * Dans la langue des messages du serveur, son message tel quel ; sinon un
 * texte du dictionnaire choisi par le code (les étoiles qui manquent sont
 * reprises), jamais le message du serveur. undefined : rien à montrer.
 */
export function texteServeur(erreur: unknown): string | undefined {
  const message = messageServeur(erreur);
  if (langueCourante() === LANGUE_MESSAGES_SERVEUR) return message;
  const s = textes.erreurs.serveur;
  switch (codeErreur(erreur)) {
    case "unauthorized":
      return s.unauthorized;
    case "invalid_format":
      return s.invalid_format;
    case "conflict":
      return s.conflict;
    case "not_found":
      return s.not_found;
    case "limite_en_cours":
      return s.limite_en_cours;
    case "etoiles_insuffisantes": {
      const manque = manqueErreur(erreur);
      return manque === null ? s.autre : s.etoiles_insuffisantes(manque);
    }
    case "limite_envies":
      return s.limite_envies;
    default:
      return message === undefined ? undefined : s.autre;
  }
}

/**
 * @param deplacement vrai pour un déplacement (texte de la perte de connexion).
 */
export function traduireErreur(erreur: unknown, deplacement = true): MessageErreur {
  const code = codeErreur(erreur);
  const message = texteServeur(erreur);
  const t = textes.erreurs;
  switch (code) {
    case "unauthorized":
    case "invalid_format":
      return { titre: t.refusee, texte: message ?? t.inattendue };
    case "limite_en_cours":
    case "limite_envies":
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
